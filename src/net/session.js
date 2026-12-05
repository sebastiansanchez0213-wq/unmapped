// Who runs the simulation. A session takes this player's commands each tick and keeps `state` current.
// `me` is this player's id in the state.
//
//   single player  steps its own state
//   hosting        steps its own state with everyone's commands and sends the result out
//   guest          sends commands to the host and shows the state the host sends back

import { HOST_ID, step, addPlayer, removePlayer, introduce } from '../sim/space.js';

const SNAPSHOT_TICKS = 3; // the host sends the state about 17 times a second
const MAX_COMMANDS = 20; // taken from one guest message

export class LocalSession {
  constructor(state) {
    this.state = state;
    this.me = HOST_ID;
  }

  tick(commands) {
    return step(this.state, commands.map(c => ({ ...c, player: this.me })));
  }
}

// A planet may keep an ever-growing list (`ws.log`, like Doodlum's brush strokes). Only what is new in it is sent;
// the guest puts it back together.
function withNewLogOnly(state, sent) {
  const worlds = { ...state.worlds };
  for (const [name, ws] of Object.entries(worlds)) {
    if (!ws.log) continue;
    const from = sent.get(name)?.id === ws.logId ? sent.get(name).length : 0;
    sent.set(name, { id: ws.logId, length: ws.log.length });
    worlds[name] = { ...ws, log: ws.log.slice(from), logFrom: from };
  }
  return { ...state, worlds };
}

function joinLogs(state, before) {
  for (const [name, ws] of Object.entries(state.worlds ?? {})) {
    if (ws.logFrom === undefined) continue;
    const old = before?.worlds?.[name];
    if (ws.logFrom > 0 && old?.logId === ws.logId) ws.log = old.log.slice(0, ws.logFrom).concat(ws.log);
    delete ws.logFrom;
  }
}

export class HostSession {
  constructor(state, lobby) {
    this.state = state;
    this.me = HOST_ID;
    this.lobby = lobby;
    this.fromGuests = [];
    this.arrivals = new Map(); // what each guest asked to be called and to wear
    this.events = []; // not yet sent out
    this.since = 0;
    this.sent = new Map(); // how much of each planet's log the guests already have
    this.crowd = '';
    state.phase = 'lobby'; // everyone gathers before setting off
    lobby.onMessage = (data, from) => {
      if (Number.isInteger(data.hello)) this.arrivals.set(from, { outfit: data.hello, name: data.name });
      if (!Array.isArray(data.commands) || this.fromGuests.length > 200) return;
      for (const c of data.commands.slice(0, MAX_COMMANDS)) {
        // the sender is whoever the server says it is, never what the message claims
        if (c && typeof c === 'object') this.fromGuests.push({ ...c, player: from });
      }
    };
  }

  /** Keep the state's players the same as the lobby's. */
  syncPlayers() {
    for (const id of this.lobby.ids) {
      addPlayer(this.state, id, 0);
      const arrival = this.arrivals.get(id);
      if (arrival) {
        introduce(this.state, id, arrival.outfit, arrival.name);
        this.arrivals.delete(id);
      }
    }
    for (const player of Object.values(this.state.players)) {
      if (!this.lobby.ids.includes(player.id)) removePlayer(this.state, player.id);
    }
  }

  tick(commands) {
    this.syncPlayers();
    const events = step(this.state, commands.map(c => ({ ...c, player: this.me })).concat(this.fromGuests));
    this.fromGuests = [];
    if (this.lobby.players > 1) this.events.push(...events);
    if (++this.since >= SNAPSHOT_TICKS && this.lobby.players > 1 && this.lobby.ready) {
      this.since = 0;
      const crowd = this.lobby.ids.join();
      if (crowd !== this.crowd) this.sent.clear(); // a newcomer needs all of it
      this.crowd = crowd;
      this.lobby.send({ state: withNewLogOnly(this.state, this.sent), events: this.events });
      this.events = [];
    }
    return events;
  }

  /** Back to flying alone. */
  close() {
    for (const player of Object.values(this.state.players)) {
      if (player.id !== HOST_ID) removePlayer(this.state, player.id);
    }
    this.state.phase = 'playing';
    this.state.chat = [];
  }
}

export class GuestSession {
  constructor(lobby, outfit, name) {
    this.state = null; // until the host's first message
    this.me = lobby.id;
    this.lobby = lobby;
    this.hello = { hello: outfit, name };
    this.waiting = []; // commands not yet sent
    this.events = []; // received, not yet shown
    lobby.onMessage = data => {
      if (!data.state?.players?.[this.me]) return;
      joinLogs(data.state, this.state);
      this.state = data.state;
      this.events.push(...(data.events || []));
    };
  }

  tick(commands) {
    // Only the newest dial position and walking direction matter.
    for (const c of commands) {
      if (c.type === 'setThrottle') this.waiting = this.waiting.filter(w => w.type !== c.type);
      this.waiting.push(c);
    }
    if (this.lobby.ready && this.hello !== null) {
      this.lobby.send(this.hello);
      this.hello = null;
    } else if (this.waiting.length > 0 && this.lobby.ready) {
      this.lobby.send({ commands: this.waiting.slice(0, MAX_COMMANDS) });
      this.waiting = this.waiting.slice(MAX_COMMANDS);
    }
    // Carry things on between the host's messages, so the picture stays smooth.
    if (this.state) step(this.state, []);
    const events = this.events;
    this.events = [];
    return events;
  }
}
