// SaveGame.java: AUTO and two slots of your own, kept in this browser, each locked with a password you make; and
// save files, to keep or carry to another computer. A save is the whole single-player state, which is plain data.
// Saves are the only thing that outlasts the page: a reload starts you new until you load one.

import { WORLDS } from '../sim/worlds.js';
import { visit } from './visit.js';

export const SLOTS = ['auto', 'auto_previous', '1', '2']; // (the autosaves are only written for you)
const ENDINGS = 'unmapped.endings';
const key = slot => `unmapped.save.${slot}`;

/** Why the game cannot be saved just now, or null. */
export function cannotSave(state) {
  if (!state || state.phase === 'lobby') return 'START A GAME FIRST.';
  if (state.school) return 'NOT DURING FLIGHT SCHOOL.';
  if (state.dead) return 'THE CREW IS LOST.';
  const world = state.worlds?.[state.landed];
  if (world?.fight || world?.freeze || world?.battle) return 'NOT IN THE MIDDLE OF A FIGHT.';
  if (Object.values(state.players).some(p => p.mini?.id)) return 'FINISH WHAT YOU ARE DOING FIRST.';
  return null;
}

export function info(slot) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(slot)));
    return saved?.state ? saved : null;
  } catch { return null; }
}

// A slot's password is kept only as a salted scramble of it. This keeps others who share the browser from loading or
// writing over your slot; it is a lock on the door, not a safe (the save itself is not encrypted).
function scramble(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let round = 0; round < 3000; round++) {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i) + round;
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  }
  return `${(a >>> 0).toString(16)}.${(b >>> 0).toString(16)}`;
}

export function lockFor(pass) {
  const salt = Math.random().toString(36).slice(2, 10);
  return { salt, hash: scramble(salt + pass) };
}
export const opens = (lock, pass) => scramble(lock.salt + pass) === lock.hash;
export const erase = slot => localStorage.removeItem(key(slot));

const record = state => ({ where: state.landed ?? 'SPACE', when: Date.now(), state, endings: visit.getItem(ENDINGS) ?? undefined });
/** A save brings back the endings seen when it was made. */
const recall = saved => { if (typeof saved?.endings === 'string' && !visit.getItem(ENDINGS)) visit.setItem(ENDINGS, saved.endings); };

export function write(slot, state, lock) {
  try {
    localStorage.setItem(key(slot), JSON.stringify({ ...record(state), ...(lock ? { lock } : {}) }));
    return true;
  } catch { return false; }
}

/** A saved state, made ready to play. */
function ready(state) {
  delete state.dead;
  state.asteroid ??= { at: (state.timeMs ?? 0) + 150000, impactAt: 0, warning: false }; // (games saved on 6.16 have none)
  delete state.sky;
  // a loaded game gets the whole of every clock back, so it cannot open straight onto the end
  state.aboard?.age?.fill(0);
  state.aboard?.jobAge?.fill(0);
  if (state.aboard) state.aboard.fireAge = 0;
  if (state.systems) state.systems.crewHealth = Math.max(25, state.systems.crewHealth);
  for (const player of Object.values(state.players)) {
    player.keys = { x: 0, y: 0, e: false, shift: false };
    delete player.holding;
    for (const k of ['marks', 'buffs', 'gear', 'hop', 'book', 'bindery', 'parcel']) delete player[k]; // (the Auction Moon was taken out, and what it sold with it)
  }
  for (const list of ['bag', 'cargo', 'tools']) if (state.primer?.[list]) state.primer[list] = state.primer[list].filter(id => !String(id).startsWith('au_'));
  if (state.primer?.drops) state.primer.drops = state.primer.drops.filter(d => !String(d.type).startsWith('au_'));
  const left = id => id === 'mite_meat' || id === 'meatmite_treat'; // (Flesheng's meat mites were taken out, and these with them)
  for (const list of ['bag', 'cargo', 'tools']) if (state.primer?.[list]) state.primer[list] = state.primer[list].filter(id => !left(id));
  if (state.primer?.drops) state.primer.drops = state.primer.drops.filter(d => !left(d.type));
  if (state.landed && !WORLDS[state.landed] && (state.landed !== 'Primer' || !state.school)) { // (Primer is only in the tutorial now) // saved on a planet that was taken out: lifted off
    state.landed = null; state.airlock = null; state.hatch = false;
    for (const player of Object.values(state.players)) if (player.area === 'planet' || player.area === 'ashore') player.area = 'deck';
  }
  if (state.progress?.done) state.progress.done = state.progress.done.filter(n => n === 'Primer' || WORLDS[n]); // planets that were taken out (Corridor, Loom, Slant) no longer count
  // a save from before a planet gained something new still opens
  for (const [name, ws] of Object.entries(state.worlds ?? {})) {
    if (!WORLDS[name]) { delete state.worlds[name]; continue; } // a planet that was taken out (Foldrock): its saved state is dropped
    const fresh = WORLDS[name]?.create(structuredClone({ ...state, worlds: {} }));
    if (fresh?.ver && ws.ver !== fresh.ver) for (const k of Object.keys(ws)) delete ws[k]; // a planet that was rebuilt (Slant): start it again
    if (fresh) for (const k of Object.keys(fresh)) if (!(k in ws)) ws[k] = fresh[k];
  }
  return state;
}

/** The state in a slot, ready to play, or null. */
export function load(slot) {
  const saved = info(slot);
  recall(saved);
  return saved ? ready(saved.state) : null;
}

/** Hands you the game as a file. */
export function download(state) {
  const text = JSON.stringify({ game: 'unmapped', ...record(state) });
  const link = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([text], { type: 'application/json' })),
    download: `unmapped-save-${new Date().toISOString().slice(0, 10)}.json`,
  });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

/** Opens the browser's file box; `then` gets the state in the file you pick, or null if it is not a save. */
export function chooseFile(then) {
  const picker = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  picker.onchange = async () => {
    if (!picker.files[0]) return;
    try {
      const saved = JSON.parse(await picker.files[0].text());
      const players = saved?.game === 'unmapped' ? saved.state?.players : null;
      const good = players && Object.keys(players).length;
      if (good) recall(saved);
      then(good ? ready(saved.state) : null);
    } catch { then(null); }
  };
  picker.click();
}
/** The autosave: a few seconds after you arrive somewhere, then every minute and a half. */
export class Autosave {
  constructor() { this.where = undefined; this.at = 0; }

  tick(state, allowed) {
    const now = performance.now(), where = state.landed ?? 'SPACE';
    if (state.landed === 'Test') return false; // (only looking round: your real autosave is left alone)
    // a new game that has not been anywhere yet leaves the last visit's autosave alone
    if (!state.landed && !Object.keys(state.worlds ?? {}).length) return false;
    if (where !== this.where) { this.where = where; this.at = now + 6000; return false; }
    if (now < this.at) return false;
    // (never in the middle of an emergency: AUTO should be somewhere safe to come back to)
    const alarm = !state.landed && (state.aboard.fault.some(f => f) || Object.keys(state.aboard.fire).length > 0);
    if (!allowed || alarm || cannotSave(state)) { this.at = now + 3000; return false; }
    this.at = now + 90000;
    if (!this.kept) { // the last visit's autosave is kept once, as OLDER, so a new game cannot wipe it
      this.kept = true;
      const old = localStorage.getItem(key('auto'));
      if (old) try { localStorage.setItem(key('auto_previous'), old); } catch { /* full */ }
    }
    return write('auto', state);
  }
}