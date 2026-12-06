// The frontier planets as worlds (see specs.js and modules.js). Each one is a 6400 by 4800 map: the ship at the bottom,
// the altar at the top, a free strip down the middle with four stones to read, and up to four patches of ground at the
// sides, each holding one module. The altar wakes when every module is done. No drawing, no input.

import { hash } from '../smallplanet.js';
import { javaHash } from '../rng.js';
import { gain } from '../bag.js';
import { ITEMS } from '../items.js';
import { MODULES } from './modules.js';
import { FRONTIER, galaxyOf } from './specs.js';

export const MW = 6400, MH = 4800;
export const PAD = { x: 3200, y: 4100, down: 4500 };
export const ALTAR = { x: 3200, y: 650 };
export const SLOTS = [[1500, 1500], [4900, 1500], [1500, 3000], [4900, 3000]];
export const LORE_AT = [[2900, 1400], [3500, 1900], [2900, 2500], [3500, 3000]];
const REACH = 80;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const API = { say, tell };

export const slug = name => name.toLowerCase().replace(/[^a-z]/g, '');
export const relicId = spec => `relic_${slug(spec.name)}`;
export const songsOf = spec => [[`${spec.voice}_${slug(spec.name)}`, `${spec.name} Under Its Own Sky`], [`${spec.voice}_${slug(spec.name)}w`, `${spec.name}, Lit`]];

/** Which slot each module takes: the same for everyone, from the planet's name. */
export const slotsFor = spec => {
  const order = [0, 1, 2, 3].sort((a, b) => hash(a, 3, javaHash(spec.name)) - hash(b, 3, javaHash(spec.name)));
  return spec.mods.map((_, i) => SLOTS[order[i]]);
};

export const loreOf = spec => {
  const g = galaxyOf(spec.name), seed = Math.abs(javaHash(spec.name));
  const pool = [...g.lore].sort((a, b) => hash(a.length, seed % 977, 5) - hash(b.length, seed % 977, 5));
  return pool.slice(0, 4);
};

function build(spec) {
  const seed = Math.abs(javaHash(spec.name)) % 90000 + 1, slots = slotsFor(spec);
  ITEMS[relicId(spec)] = spec.relic;

  const mods = ws => ws.mods;
  /** Everything E could do from here, nearest first. */
  const reach = (ws, player) => {
    const list = [];
    const add = (t, extra) => { const d = dist(player, t); if (d <= REACH) list.push({ ...t, ...extra, d }); };
    ws.mods.forEach((m, mi) => { for (const t of MODULES[m.kind].things?.(m, ws) ?? []) add(t, { mi }); });
    add(ALTAR, { id: 'altar' });
    LORE_AT.forEach(([x, y], k) => add({ x, y }, { id: `l${k}`, lore: k }));
    return list.sort((a, b) => a.d - b.d);
  };
  const allDone = ws => ws.mods.every(m => MODULES[m.kind].done(m));

  return {
    name: spec.name,
    mapW: MW,
    mapH: MH,
    pad: PAD,
    create() {
      const ws = { t: 0, held: {}, lore: [false, false, false, false], won: false, pad: PAD, mods: [] };
      spec.mods.forEach((s, i) => {
        const m = { kind: s.kind, i, at: { x: slots[i][0], y: slots[i][1] }, seed: seed + i * 17, name: s.name, n: s.n };
        MODULES[s.kind].make(m, spec);
        ws.mods.push(m);
      });
      return ws;
    },

    solid(ws, x, y) {
      if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
      for (const m of ws.mods) if (MODULES[m.kind].solid?.(m, ws, x, y)) return true;
      return false;
    },

    arrive(state, ws, player) {
      tell(player, spec.intro, `Your notepad lists what this world needs. ${spec.mods.length} things stand between you and the altar at the north end.`);
    },

    walked() {},

    tick(state, ws, out) {
      ws.t++;
      for (const m of ws.mods) MODULES[m.kind].tick?.(m, ws, out, API);
      const holding = new Set();
      for (const p of out) {
        if (!p.keys?.e || p.hover?.on) continue;
        const t = reach(ws, p)[0];
        if (!t?.hold) continue;
        const key = `${t.mi}:${t.id}`;
        holding.add(key);
        ws.held[key] = (ws.held[key] ?? 0) + 1;
        if (ws.held[key] >= t.hold) { ws.held[key] = 0; MODULES[ws.mods[t.mi].kind].use(ws.mods[t.mi], ws, p, t, API); }
      }
      for (const k of Object.keys(ws.held)) if (!holding.has(k)) delete ws.held[k];
    },

    target(state, ws, player) { return reach(ws, player)[0] ?? null; },

    use(state, ws, player) {
      const t = reach(ws, player)[0];
      if (!t || t.hold) return;
      if (t.lore !== undefined) { ws.lore[t.lore] = true; return tell(player, loreOf(spec)[t.lore]); }
      if (t.id === 'altar') {
        if (ws.won) return tell(player, 'The altar is warm. Whatever it was waiting for, it has had it.');
        if (!allDone(ws)) return tell(player, 'THE ALTAR: cold, and carved with the shapes of what it wants. It is not ready yet. See your notepad.');
        ws.won = true;
        gain(state, player, relicId(spec));
        say(player, `YOU TAKE THE ${spec.relic[0].toUpperCase()}`);
        return tell(player, spec.end, `You carry away: ${spec.relic[0]}.`);
      }
      MODULES[ws.mods[t.mi].kind].use(ws.mods[t.mi], ws, player, t, API);
    },

    objectives(ws) {
      const read = ws.lore.filter(Boolean).length;
      return [
        ...ws.mods.map(m => [MODULES[m.kind].obj(m), MODULES[m.kind].done(m)]),
        [ws.won ? 'THE ALTAR: WOKEN' : 'WAKE THE ALTAR AT THE NORTH END (E)', ws.won],
        [read >= 4 ? 'EVERY STONE READ' : `READ THE FOUR STONES (${read}/4)`, read >= 4, true],
      ];
    },

    music: ws => songsOf(spec)[ws.won ? 1 : 0][0],
  };
}

export const FRONTIER_WORLDS = Object.fromEntries(FRONTIER.map(spec => [spec.name, build(spec)]));
void FRONTIER;
