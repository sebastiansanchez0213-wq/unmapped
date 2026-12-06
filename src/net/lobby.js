// This player's connection to a lobby (see server/Server.java).

async function post(path, body) {
  let response;
  try {
    response = await fetch(path, { method: 'POST', body });
  } catch {
    throw new Error('Cannot reach the game server');
  }
  let reply = null;
  try {
    reply = await response.json();
  } catch {
    // a plain file server answers with something else
  }
  if (!response.ok || !reply) {
    throw new Error(reply?.error || 'Lobbies need the game server: run web/start.cmd');
  }
  return reply;
}

export class Lobby {
  static async create() {
    return new Lobby(await post('api/create'), true);
  }

  static async join(code) {
    return new Lobby(await post(`api/join?code=${encodeURIComponent(code)}`), false);
  }

  constructor({ code, token, id }, isHost) {
    this.code = code;
    this.token = token;
    this.id = id;
    this.isHost = isHost;
    this.players = 1;
    this.ids = [id]; // who is in the lobby
    this.open = true;
    this.onMessage = () => {}; // (data from the other side, the sending guest's id)
    this.onPlayers = () => {};
    this.onClosed = () => {};
    this.sending = false;
    this.abort = new AbortController();
    this.listen();
  }

  /**
   * Asks the server for messages again and again; it holds each request until there is something to say.
   * (Plain requests get through tunnels and proxies that hold back a never-ending stream.)
   */
  async listen() {
    let failures = 0;
    while (this.open) {
      try {
        const response = await fetch(`api/events?token=${this.token}`, { cache: 'no-store', signal: this.abort.signal });
        if (response.status === 410) break; // the server no longer knows us
        if (!response.ok) throw new Error('bad answer');
        const text = await response.text();
        failures = 0;
        // one message to a line, so one player's nonsense cannot spoil the others
        for (const line of text.split('\n')) if (line && this.open) this.receive(line);
      } catch {
        if (!this.open || ++failures > 5) break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    this.end('Lost the connection to the lobby.');
  }

  receive(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    if (message.kind === 'players') {
      this.players = message.count;
      this.ids = message.ids;
      this.onPlayers();
    } else if (message.kind === 'closed') {
      this.end('The host left, so the lobby closed.');
    } else if (message.data) {
      this.onMessage(message.data, message.from);
    }
  }

  /** True when the last message has left, so the next one can go without piling up. */
  get ready() {
    return this.open && !this.sending;
  }

  /** The host's messages go to every guest; a guest's go to the host. */
  async send(data) {
    if (!this.ready) return;
    this.sending = true;
    try {
      await post(`api/send?token=${this.token}`, JSON.stringify(data));
    } catch (error) {
      this.end(error.message);
    }
    this.sending = false;
  }

  leave() {
    if (!this.open) return;
    this.open = false;
    this.abort.abort();
    navigator.sendBeacon(`api/leave?token=${this.token}`);
  }

  end(reason) {
    if (!this.open) return;
    this.leave();
    this.onClosed(reason);
  }
}
