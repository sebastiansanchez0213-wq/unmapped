// DERMA'S STORY (derma.js): something lives under the skin. It stings you, and from then on a patch of skin grows on your suit, one
// stage for every tunnel you shut. Follow the lump, shut its four tunnels, stir the cure, pour it into the navel, and beat THE PARASITE
// (parasite.js). Everything is shared by the whole crew and lies in ws.tale. No drawing, no input.
//   stage 1  you see where the lump runs; run too close and it feels you
//         2  you climb over folds and scars; your breath is shorter
//         3  you can pull skin shut with your hands; the hunters smell you from farther off
//         4  E on open skin: you sink in and come up a little way on; with the lump close by it has you by the foot

import * as Worm from './parasite.js';

export const NAVEL = { x: 12000, y: 15800 };
const ZIP = { x: 19800, y: 12400 };
/** Its four tunnels: where the mouth is, the biome, what lies in it. */
export const TUNNELS = [
  { x: 16900, y: 4700, name: 'THE FAIR SKIN', got: 'BITTER SWEAT' },
  { x: 7200, y: 6370, name: 'THE SCALP', got: 'HAIR OIL' },
  { x: 2700, y: 7700, name: 'THE CREASED SKIN', got: 'DRY FLAKES' },
  { x: ZIP.x + 180, y: ZIP.y, name: 'THE SCARS', got: 'OLD THREAD' },
];
export const VALVE_AT = { x: 7200, y: 6200 };
export const PORES = [[-190, -30], [0, -150], [190, -30], [0, 130]], POKES = 5, PORE_FOR = 150;
export const TURNS = 3, GREEN = [0.58, 0.84];
export const RING = [330, 236], FLAKES = [[-190, 70], [200, 40], [20, -140]];
/** How far round the ring of folds a spot is: 1 is its crest. */
export const ringAt = (x, y) => Math.hypot((x - TUNNELS[2].x) / RING[0], (y - TUNNELS[2].y) / RING[1]);
export const zipX = z => ZIP.x + 12 + z * 276;
export const STIR = 130, SINK = 28, SINK_STEP = 8;
export const CLIMB = new Set(['rolls', 'keloid', 'staple', 'loop', 'curl', 'bump', 'bumps', 'knot']);

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const all = (out, text) => { for (const p of out) say(p, text); };
const tell = (out, ...lines) => { for (const p of out) p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = l => l.filter(Boolean).length;

export const make = () => ({ stage: 0, wait: 0, shut: [false, false, false, false], pore: { k: 0, t: 0, n: 0 }, turn: { p: 0, n: 0 }, flakes: FLAKES.map(([x, y]) => [TUNNELS[2].x + x, TUNNELS[2].y + y, 0]), zip: 0, stir: 0, cure: false, poured: false, lump: null });
/** The tale of this world. One saved before there was a tale: what was done then counts. */
export function taleOf(ws, finished = false) {
  if (ws.tale) return ws.tale;
  const t = make(), n = count(ws.odd ?? []);
  if (finished) { ws.tale = Object.assign(t, { old: true, shut: [true, true, true, true], cure: true, poured: true }); return t; }
  if (n >= 6) t.shut[0] = true; if (ws.valve) t.shut[1] = true; if (ws.listened) t.shut[2] = true;
  return (ws.tale = t);
}
export const shuts = ws => count(ws.tale?.shut ?? []);
export const beaten = ws => !!ws.parasiteBeaten;
/** How much skin is on you: 0 to 4. */
export const stage = ws => (beaten(ws) || ws.tale?.old ? 0 : ws.tale?.stage ?? 0);
export const climbs = ws => stage(ws) >= 2 || beaten(ws); // (the one thing you keep)

const GROWN = [null,
  ['SOMETHING STUNG YOU. A PATCH OF SKIN IS ON YOUR SUIT', 'It will not come off. It is warm.', 'You can feel the thing down there now. The ground shows you where it runs.', 'It can feel you, too. Do not RUN close to it. Follow it: it must live somewhere.'],
  ['THE SKIN GROWS: YOU CAN CLIMB', 'It is down your legs. Your boots hold on to folds and scars: walk right over them.', 'But it is heavy. Your breath is shorter when you run.'],
  ['THE SKIN GROWS: YOUR HANDS', 'It is on your hands. They stick to the ground\'s own skin, and can pull it shut.', 'But you smell of it. What hunts here finds you from farther off.'],
  ['THE SKIN GROWS: YOU CAN SINK', 'It is up to your helmet. The ground does not know you from itself any more.', 'Press E on open skin: you sink in, and come up a little way on.', 'Not with the thing close by. Down there, it is stronger.']];
function grow(ws, out, to) {
  const t = ws.tale; to = Math.min(4, to); if (to <= t.stage) return; t.stage = to; t.grew = 1;
  all(out, GROWN[to][0]); tell(out, ...GROWN[to].slice(1));
  for (const p of out) { p.zapped = (p.zapped ?? 0) + 1; p.frozen = Math.max(p.frozen ?? 0, 24); }
}
function shut(ws, out, k) {
  const t = ws.tale; if (t.shut[k]) return; t.shut[k] = true; if (k === 1) ws.valve = true;
  const n = count(t.shut); if (t.lump) { t.lump.k = -1; t.lump.st = 'away'; t.lump.t = 0; }
  if (n < 4) grow(ws, out, n + 1);
  all(out, `TUNNEL SHUT (${n}/4)   + ${TUNNELS[k].got}`);
  if (n === 4) tell(out, 'The last tunnel is shut. You have all four: bitter sweat, hair oil, dry flakes, old thread.', 'They want stirring. Any pool of sweat will do.');
  else for (const p of out) p.talk.lines = [`In the tunnel lay something it could not stand: ${TUNNELS[k].got.toLowerCase()}. You take it.`, ...p.talk.lines];
}
/** Can this tunnel be shut yet? */
export const ready = (t, k) => t.stage >= [1, 1, 2, 3][k];

// ---- the lump: it runs ahead of you to one of its tunnels, and waits for you when you fall behind
function lumpTick(state, ws, out) {
  const t = ws.tale, cast = out.filter(p => !p.hover?.on); if (!cast.length) return;
  if (!t.stage) { // the first time: straight at you
    if (!t.lump) { const p = cast[0]; if (++t.wait < 200) return; t.lump = { x: p.x + 620, y: p.y + 260, st: 'come', t: 0, k: -1, trail: [] }; all(out, 'THE GROUND MOVES'); }
    const l = t.lump, p = cast.reduce((a, b) => (dist(a, l) < dist(b, l) ? a : b)); go(l, p.x, p.y, 7.5);
    if (dist(p, l) < 14) { l.st = 'away'; l.t = -60; grow(ws, out, 1 + Math.min(3, count(t.shut))); }
    return;
  }
  if (count(t.shut) === 4) { t.lump = null; return; }
  const l = (t.lump ??= { x: cast[0].x, y: cast[0].y, st: 'away', t: 0, k: -1, trail: [] }), near = cast.reduce((a, b) => (dist(a, l) < dist(b, l) ? a : b)), d = dist(near, l);
  const best = () => TUNNELS.map((q, k) => k).filter(k => !t.shut[k] && ready(t, k)).sort((a, b) => dist(near, TUNNELS[a]) - dist(near, TUNNELS[b]))[0] ?? -1;
  if (l.cool > 0) l.cool--;
  if (l.k < 0 || t.shut[l.k]) l.k = best(); if (l.k < 0) return;
  const home = TUNNELS[l.k], here = best(); if (here !== l.k && dist(near, TUNNELS[here]) < 1000) { l.k = here; return; } // (you found another one of them)
  if (l.st === 'away') { // under, and gone; then up again a little way ahead of you
    l.t++; if (l.t < 0) { go(l, l.x + 60, l.y + 20, 7); return; } if (l.t < 150) { l.trail = []; return; }
    const D = dist(near, home); if (D < 520) { Object.assign(l, { x: home.x, y: home.y, st: 'in', trail: [] }); return; }
    Object.assign(l, { st: 'go', t: 0, trail: [], x: Math.round(near.x + (home.x - near.x) / D * 330), y: Math.round(near.y + (home.y - near.y) / D * 250) }); return;
  }
  if (l.st === 'in') { if (dist(near, home) > 1500) { l.st = 'away'; l.t = 60; } return; }
  l.t++; if (d > 1300) { l.st = 'away'; l.t = 90; l.k = -1; return; }
  if (near.moving && near.keys?.shift && !near.winded && d < 130 && !(l.cool > 0) && !near.untouched) { // it feels you run
    l.cool = 420; near.frozen = 40; near.zapped = (near.zapped ?? 0) + 1; say(near, 'IT FELT YOU RUN, AND TRIPPED YOU'); return;
  }
  if (d > 560) return; // it waits
  const a = Math.atan2(home.y - l.y, home.x - l.x) + Math.sin(l.t * 0.021) * 0.95, D = dist(l, home), v = d < 220 ? 4.4 : 3;
  if (D < 260) go(l, home.x, home.y, v); else go(l, l.x + Math.cos(a) * 99, l.y + Math.sin(a) * 99, v);
  if (D < 24) { l.st = 'in'; l.trail = []; all(out.filter(p => dist(p, l) < 900), 'IT WENT DOWN THERE. SHUT THAT HOLE'); }
}
function go(l, x, y, v) {
  const d = Math.hypot(x - l.x, y - l.y) || 1, g = Math.min(v, d); l.x = Math.round((l.x + (x - l.x) / d * g) * 10) / 10; l.y = Math.round((l.y + (y - l.y) / d * g) * 10) / 10;
  const q = l.trail.at(-1); if (!q || Math.hypot(q[0] - l.x, q[1] - l.y) > 34) { l.trail.push([Math.round(l.x), Math.round(l.y)]); if (l.trail.length > 16) l.trail.shift(); }
}

// ---- the four tunnels, each shut in its own way
function tunnelTick(ws, out) {
  const t = ws.tale, near = (k, r) => out.filter(p => Math.hypot(p.x - TUNNELS[k].x, p.y - TUNNELS[k].y) < r);
  const first = (k, text) => { if ((t.said ??= {})[k]) return; const l = near(parseInt(k), 330); if (l.length) { t.said[k] = 1; all(l, text); } };
  if (!t.shut[0]) { // it pushes up under one of four pores: press it down again
    if (near(0, 420).length) { first(0, 'IT PUSHES UP UNDER THE PORES. PRESS IT DOWN (E)'); if (++t.pore.t > PORE_FOR) { t.pore.t = 0; t.pore.k = (t.pore.k + 1 + (t.pore.n % 2)) % 4; } }
  }
  if (!t.shut[1]) { // the old valve: hold E, and let go in the green
    const hand = out.find(p => p.keys?.e && dist(p, VALVE_AT) < 170), q = t.turn; first(1, 'THE OLD VALVE. HOLD E, AND LET GO IN THE GREEN');
    if (hand) { q.on = 1; q.p = Math.min(1.04, q.p + 0.0085); if (q.p > 1) { q.p = 0; q.on = 0; q.hiss = 40; say(hand, 'TOO FAR! IT HISSES OUT'); } }
    else if (q.on) { q.on = 0; if (q.p >= GREEN[0] && q.p <= GREEN[1]) { q.n++; all(near(1, 420), `THE HOLE SQUEEZES IN (${Math.min(TURNS, q.n)}/${TURNS})`); if (q.n >= TURNS) shut(ws, out, 1); } else if (q.p > 0.1) all(near(1, 420), q.p < GREEN[0] ? 'NOT ENOUGH. HOLD IT LONGER' : 'A LITTLE TOO FAR'); q.p = 0; }
    if (q.hiss > 0) q.hiss--;
  }
  if (!t.shut[2]) { // three great flakes: shove them down it
    if (t.stage < 2) { if (near(2, 460).length) first('2a', 'A RING OF FOLDS. YOU CANNOT GET OVER IT YET'); } else {
      first(2, 'PUSH THE DRY FLAKES INTO THE HOLE');
      for (const q of t.flakes) if (!q[2]) {
        for (const p of out) { const d = Math.hypot(q[0] - p.x, (q[1] - p.y - 14) * 1.2) || 1; if (d < 62) { q[0] = Math.round((q[0] + (q[0] - p.x) / d * (62 - d)) * 10) / 10; q[1] = Math.round((q[1] + (q[1] - p.y - 14) / d * (62 - d)) * 10) / 10; } }
        const e = ringAt(q[0], q[1]); if (e > 0.78) { q[0] = TUNNELS[2].x + (q[0] - TUNNELS[2].x) * 0.78 / e; q[1] = TUNNELS[2].y + (q[1] - TUNNELS[2].y) * 0.78 / e; }
        if (Math.hypot(q[0] - TUNNELS[2].x, q[1] - TUNNELS[2].y) < 56) { q[2] = 1; const n = t.flakes.filter(o => o[2]).length; all(near(2, 420), `IN IT GOES (${n}/3)`); if (n === 3) shut(ws, out, 2); }
      }
    }
  }
  if (!t.shut[3]) { // a scar with a zip: take the slider and pull it shut
    first(3, t.stage < 3 ? 'A ZIP IN A SCAR. YOUR GLOVES SLIP OFF IT' : 'A ZIP IN A SCAR. HOLD E AND WALK: PULL IT SHUT');
    const x = zipX(t.zip), hand = t.stage >= 3 && out.find(p => p.keys?.e && Math.abs(p.x - x) < 74 && Math.abs(p.y - TUNNELS[3].y) < 86); t.grip = hand ? hand.id : 0;
    if (hand) { if (hand.x > x - 10) t.zip = Math.min(1, t.zip + 0.0042); if (t.zip >= 1) shut(ws, out, 3); } else if (t.zip > 0 && t.zip < 1) t.zip = Math.max(0, t.zip - 0.0006);
  }
}

/** What E would do here: { d, x, y, tale } or null. `pool`: the sweat pool you stand at, if any. */
export function reach(ws, p, pool) {
  const t = ws.tale; if (!t) return null; const at = (what, x, y, r) => { const d = Math.hypot(p.x - x, p.y - y); return d <= r ? { tale: what, d, x, y } : null; };
  if (beaten(ws)) return null;
  if (t.stage && !t.shut[0]) { const [a, b] = PORES[t.pore.k], h = at('pore', TUNNELS[0].x + a, TUNNELS[0].y + b, 96); if (h) return h; }
  if (t.stage && !t.shut[1]) { const h = at('valve', VALVE_AT.x, VALVE_AT.y, 170); if (h) return h; }
  if (t.stage && !t.shut[3]) { const h = at('zip', zipX(t.zip), TUNNELS[3].y, 84); if (h) return h; }
  if (t.stage && !t.cure && count(t.shut) === 4 && pool) return { tale: 'stir', d: 0, x: pool.x, y: pool.y };
  return at('navel', NAVEL.x, NAVEL.y - 160, 190) ?? at('navel', NAVEL.x, NAVEL.y + 150, 150) ?? at('navel', NAVEL.x - 190, NAVEL.y, 90) ?? at('navel', NAVEL.x + 190, NAVEL.y, 90);
}
export function use(state, ws, p, hit) {
  const t = ws.tale, out = Object.values(state.players).filter(q => q.area === 'planet');
  if (hit.tale === 'pore') {
    t.pore.n++; t.pore.t = 0; t.pore.k = (t.pore.k + 1 + (t.pore.n % 3 ? 0 : 1)) % 4; p.zapped = (p.zapped ?? 0) + 1;
    if (t.pore.n >= POKES) shut(ws, out, 0); else all(out.filter(q => dist(q, p) < 700), `DOWN IT GOES (${t.pore.n}/${POKES})`);
  } else if (hit.tale === 'zip') { if (t.stage < 3) say(p, 'YOUR GLOVES SLIP OFF. IT WANTS HANDS OF SKIN'); }
  else if (hit.tale === 'navel') {
    if (!t.old && !t.stage) return say(p, 'THE NAVEL. SOMETHING BREATHES DOWN THERE');
    const n = count(t.shut); if (n < 4) return say(p, `IT WOULD ONLY RUN. SHUT ITS TUNNELS FIRST (${n}/4)`);
    if (!t.cure) return say(p, 'YOU HAVE NOTHING TO POUR IN YET. STIR THE CURE IN A POOL OF SWEAT');
    t.poured = true; begin(ws, out);
  }
}
export function begin(ws, out) { for (const p of out) { delete p.sink; p.talk = null; } Worm.begin(ws, out); }

/** E on open skin, stage four. */
export function sink(ws, p, solid) {
  const t = ws.tale; if (stage(ws) < 4 || p.sink || p.fling || p.frozen > 0 || p.hover?.on) return false;
  if (ws.worm && !Worm.maySink(ws.worm, p)) return false;
  const k = p.keys ?? {}, f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.face] ?? [0, 1], x = k.x || (k.y ? 0 : f[0]), y = k.y || (k.x ? 0 : f[1]), d = Math.hypot(x, y) || 1;
  if (!ws.worm && t.lump && t.lump.st !== 'away' && dist(t.lump, p) < 260) { p.frozen = 60; p.zapped = (p.zapped ?? 0) + 1; say(p, 'IT HAS YOU BY THE FOOT! NOT SO CLOSE TO IT'); return true; }
  p.sink = { t: 0, x: x / d, y: y / d, from: [p.x, p.y] }; delete p.drift; return true;
}
function sinkTick(ws, p, solid) {
  const s = p.sink; if (!s) return; p.frozen = 2; p.lift = 6000; s.t++; const x = p.x + s.x * SINK_STEP, y = p.y + s.y * SINK_STEP;
  if (ws.worm ? !Worm.walled(x, y) : x > 80 && y > 80 && x < 23920 && y < 17920) { p.x = x; p.y = y; }
  if (s.t < SINK || (s.t < 90 && solid(ws, p.x, p.y, p))) return;
  if (solid(ws, p.x, p.y, p)) [p.x, p.y] = s.from;
  delete p.sink; p.lift = 0; if (p.worm) { p.worm.sunk = 70; p.worm.inv = Math.max(p.worm.inv, 14); }
}

/** One tick. True while the fight is on (nothing else on the planet moves then). */
export function tick(state, ws, out, { solid, pool }) {
  const t = taleOf(ws, state.progress?.done?.includes('Derma') && (ws.listened || count(ws.odd) >= 6));
  for (const p of out) sinkTick(ws, p, solid);
  if (ws.worm || out.some(p => p.worm)) {
    if (ws.worm) for (const p of out) if (!p.worm) { p.worm = { hp: Worm.HEARTS, inv: 90 }; delete p.fling; Object.assign(p, { x: Worm.ARENA.x + 40, y: Worm.ARENA.y + 210, lift: 0 }); }
    const end = Worm.tick(ws, out);
    if (end) {
      for (const p of out) { delete p.worm; delete p.sink; delete p.drift; Object.assign(p, { lift: 0, frozen: 40 }); }
      out.forEach((p, k) => { p.x = NAVEL.x + (k - (out.length - 1) / 2) * 60; p.y = NAVEL.y + 170; });
      if (end === 'won') { ws.parasiteBeaten = true; t.fell = 1; ws.listened = true; tell(out, 'The hooks let go, one after the other. It slides back into the navel, and the navel closes over it.', 'Your suit itches. Then the skin comes off you, all of it, like a wet coat.', 'Your boots still know how to climb a fold. That is all it left you.', 'The ground is warm and flat. Nothing moves in it.'); all(out, 'THE PARASITE IS BEATEN'); }
      else { tell(out, 'It spits you out at the edge of the navel. The cure is still down there.', 'It cannot stay down either. Press E when you are ready.'); all(out, 'IT SPAT YOU OUT. E AT THE NAVEL: TRY AGAIN'); }
    }
    return !!ws.worm;
  }
  if (t.fell > 0 && t.fell < 400) t.fell++; if (t.grew > 0 && t.grew < 90) t.grew++;
  if (beaten(ws) || t.old) return false;
  if (state.auto && !state.auto.extras && !t.stage && out.length) t.wait += 3;
  lumpTick(state, ws, out);
  if (t.stage) tunnelTick(ws, out);
  if (t.stage >= 2) for (const p of out) if (p.moving && p.keys?.shift && !p.winded && !p.hover?.on) p.stamina = Math.max(0.01, p.stamina - 1 / 900);
  if (t.stage && !t.cure && count(t.shut) === 4) {
    const hand = out.find(p => p.keys?.e && pool(p));
    if (hand) { hand.stir = t.stir; if (++t.stir >= STIR) { t.cure = true; all(out, 'THE CURE IS READY. IT STINKS'); tell(out, 'Four things nobody would drink, stirred into one.', 'Now to pour it where it lives. All its tunnels run to the NAVEL, far in the SOUTH.'); } } else if (t.stir > 0) t.stir--;
  }
  return false;
}
/** How fast you go: slow with the zip in your hand. */
export const speed = (ws, p) => (p.worm ? 1.12 : ws.tale?.grip === p.id && p.keys?.e ? 0.45 : 1);

export function rows(ws) {
  const t = ws.tale ?? taleOf({ ...ws }), n = count(t.shut), done = beaten(ws) || t.old;
  const open = k => done || t.shut[k];
  return [
    [t.stage || done ? 'STUNG: SKIN GROWS ON YOUR SUIT' : 'LOOK ABOUT. SOMETHING RUNS UNDER THE SKIN', !!t.stage || done],
    ...TUNNELS.map((q, k) => [open(k) ? `TUNNEL SHUT: ${q.name}` : t.stage ? `FOLLOW THE LUMP. SHUT THE TUNNEL IN ${q.name}` : `A TUNNEL IN ${q.name}`, open(k)]),
    [t.cure || done ? 'THE CURE: STIRRED' : n < 4 ? `STIR THE CURE. EVERY TUNNEL HIDES A PART (${n}/4)` : 'STIR THE CURE IN A POOL OF SWEAT (HOLD E)', t.cure || done],
    beaten(ws) || !t.old ? [beaten(ws) ? 'THE PARASITE: BEATEN' : t.cure ? 'BEAT THE PARASITE: POUR THE CURE INTO THE NAVEL (SOUTH)' : 'BEAT THE PARASITE: THE CURE FIRST', beaten(ws)] : ['SOMETHING STILL LIVES IN THE NAVEL (E)', false, true, 'haul'],
  ];
}
/** The boss jump: everything before it done. */
export function toBoss(state, ws, out, end) {
  ws.parasiteBeaten = false; ws.valve = true; ws.tale = Object.assign(make(), { stage: 4, shut: [true, true, true, true], zip: 1, cure: true, poured: true }); for (const q of ws.tale.flakes) q[2] = 1;
  for (const p of out) { delete p.worm; delete p.sink; Object.assign(p, { lift: 0, dazed: 0, talk: null }); }
  (end ? Worm.lastStep : Worm.begin)(ws, out);
}