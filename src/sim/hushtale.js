// Hush: the story. The ship came down hard and lost four parts. An old radio plays a tune with four notes missing; the
// animals beside each part still know one note each. Every part makes a noise when it is taken, and IT hunts by ear.
// No drawing, no input.

import { TRUNKS, TALLS, FRUIT_TREES, wet } from './hushmap.js';
import { FOOT, S, say, me, people, sound, heard, freeNear } from './hushcore.js';

export const RADIO = [2130, 7760]; // where it lies, beside the ship, and where the whole song is played
export const PART_TREE = 3; // the first part hangs in this fruit tree
export const PART = [[FRUIT_TREES[3][0] - 40, FRUIT_TREES[3][1] + 44], [12240, 1150], [TRUNKS[1][0] - 110, TRUNKS[1][1] + 90], [TALLS[1][0] - 90, TALLS[1][1] + 80]];
export const PART_NAME = ['TAIL FIN', 'FUEL PUMP', 'ENGINE COIL', 'SHIP HORN'];
const FROM = [4600, 10500, 12500, 9500]; // how far off the next part is when the radio starts on it
/** The tune: eight notes, by their place in the scale. Every second one is missing until an animal gives it. */
export const TUNE = [0, 3, 5, 4, 2, 1, 0, 3], STEP_T = 24, REST_T = 230;
export const noteAt = i => (i % 2 ? (i - 1) / 2 : -1); // which of the four notes this place needs, or -1
export const SONG_T = STEP_T * 8 + 20;
const GOT = ['THE LONGNECK HUMS A NOTE. THE RADIO HAS IT NOW.', 'THE BURL BELLOWS. THAT WAS A NOTE, TOO.', 'THEY STAMP, AND HUM. THAT NOTE WAS MISSING.', 'THE SMALL SLEEPER SINGS THE LAST NOTE.'];
const TOOK = ['THE TAIL FIN. IT CLANGS LIKE A DROPPED PAN.', 'THE FUEL PUMP. IT COUGHS, VERY LOUDLY.', 'THE ENGINE COIL. IT SCREECHES.', 'THE SHIP HORN. IT WILL NOT STOP BLARING.'];
const STUCK = ['IT HANGS TOO HIGH. A LONGNECK COULD REACH IT.', '', 'STUCK IN THE LOG. A WHOLE HERD COULD SHAKE IT OUT.', 'STUCK UP ON THE REED. IF ALL THREE SANG, IT WOULD SHAKE LOOSE.'];

export const newIt = () => ({ s: 'far', x: 20700, y: 3990, t: 0, face: -1, go: 0, loud: 0, cool: 0 });
export const taken = ws => ws.parts.filter(Boolean).length;
export const sung = ws => ws.notes.filter(Boolean).length;
const all = (players, text) => { for (const p of people(players)) say(p, text); };
const later = (ws, n, text) => (ws.later = [...(ws.later ?? []), { b: ws.beat + n, text }]);
const quake = (ws, n = 90, k = 1) => { ws.quake = { b: ws.beat, n, k }; };
const gap = (it, p) => Math.hypot(p.x - it.x, p.y + FOOT - it.y);

/** An animal has given its note, and the part beside it comes loose. */
export function giveNote(ws, k, players) {
  if (ws.notes[k]) return; ws.notes[k] = 1; ws.freed = [k, ws.beat]; ws.gave = [k, ws.beat]; sound(ws, PART[k][0], PART[k][1], 200, 'note', { n: k }); if (k === 0) ws.taught |= 6; if (k === 1) later(ws, 80, GOT[k]); else all(players, GOT[k]);
}
/** The part that can be reached for now: its number, or -1. */
export const loosePart = ws => ws.parts.findIndex((v, k) => !v && ws.notes[k]);
export function takePart(ws, p, k, players) {
  ws.parts[k] = 1; ws.took = [k, ws.beat]; const [x, y] = PART[k], it = ws.it; sound(ws, x, y, 1700, 'part'); all(players, TOOK[k]); it.loud = 0; it.cool = ws.beat + 900;
  ws.step = [S.RIVER, S.BURL, S.GLASS, S.RUN][k]; if (k === 1) ws.step = S.MUTE;
  if (k === 0) { quake(ws, 120); later(ws, 110, 'THE GROUND SHAKES. FAR OFF, SOMETHING HUGE TURNED OVER.'); later(ws, 330, 'THE RADIO PULLS EAST, OVER THE RIVER.'); }
  if (k === 1) { ws.great.s = 'gone'; quake(ws, 130, 1.5); later(ws, 100, 'IT IS UP. STAND STILL WHEN IT IS NEAR.'); it.plan = { b: ws.beat + 170, s: 'pass' }; }
  if (k === 2) { quake(ws, 130, 2); later(ws, 80, 'IT IS COMING HERE. GET AWAY FROM THE LOG, QUIETLY.'); Object.assign(it, { s: 'hunt', t: 0, x: 18900, y: 8650, tx: x, ty: y, then: 'guard' }); }
  if (k === 3) { quake(ws, 160, 2); Object.assign(it, { s: 'rise', t: 0, x: 21500, y: 2650, face: -1, path: [], check: 0, tight: [], stuck: 0, caught: 0, who: p.id }); ws.foes = {}; ws.screams = []; ws.taught |= 256 | 4096; for (const c of ['shore', 'marsh', 'high', 'glass', 'violet', 'strand']) ws.seen[c] = 1; later(ws, 70, 'IT HEARD. RUN. FOLLOW THE GOLD STRING HOME.'); }
}

// ---- the chase: the way home, where you are put back, and where it is too tight for something that size
export const CHECK = [[20640, 1800], [19200, 2250], [17000, 2350], [15400, 2740], [13000, 2300], [12300, 1130], [10650, 1200], [10450, 2600], [8500, 2720], [6960, 3000], [5880, 2950], [4780, 2960], [3300, 3200], [2480, 4400], [2560, 6000], [2850, 6900]];
export const TIGHT = [[16160, 2560], [11900, 1070], [10450, 1940], [9100, 2720], [6960, 3000], [4250, 2990], [2390, 5160]];
const PUT = 330; // how close to the ship it comes while the song plays
const playing = p => p.keys?.e && Math.hypot(p.x - RADIO[0], p.y + FOOT - RADIO[1]) < 130;
export const canPlay = (ws, p) => ws.step === S.RUN && !ws.finale && !ws.won && taken(ws) === 4 && Math.hypot(p.x - RADIO[0], p.y + FOOT - RADIO[1]) < 130;

/** It has you. No harm done: it sets you down somewhere quiet, as if you were an egg. */
function catchUp(ws, p, words, to) {
  const h = me(p); if (h.out > 0 || p.hop || h.pan != null || h.ride || p.hover?.on || p.untouched) return false;
  h.out = 50; h.outTo = to ?? h.calm ?? null; p.frozen = 50; sound(ws, p.x, p.y + FOOT, 300, 'grab'); say(p, words); return true;
}
/** One step to (x, y): nothing on the ground stops it. True when it is there. */
function lumber(ws, it, x, y, v) {
  const d = Math.hypot(x - it.x, y - it.y); it.go = 1; if (Math.abs(x - it.x) > 30) it.face = x < it.x ? -1 : 1; if (it.t % 26 === 0) sound(ws, it.x, it.y, 280, 'tread');
  if (d <= v + 1) { it.x = x; it.y = y; return true; } it.x += (x - it.x) / d * v; it.y += (y - it.y) / d * v; return false;
}
const WALKS = ['step', 'run', 'pod', 'knock', 'glass', 'slash', 'copy', 'howl', 'clang', 'spring', 'bell', 'chime'];
const covered = ws => ws.glass.sing.some(b => ws.beat - b < 900); // while a reed sings, nobody hears feet
/** What it heard just now, if anything: its ears are nearly twice as good as anybody's. */
function hears(ws, it, fresh) { let best = null; for (const s of fresh) if (!s.lost && WALKS.includes(s.k) && !(covered(ws) && ['step', 'run', 'glass'].includes(s.k)) && Math.hypot(s.x - it.x, s.y - it.y) < s.r * 1.8 && (!best || s.r > best.r)) best = s; if (best) best.h = 1; return best; }
const leave = it => { it.s = 'leave'; it.t = 0; };
const GAP = [[20130, 3560], [21270, 3560]];
const SAFE = p => (p.x > 7150 && p.x < 16500 && p.y > 4300) || p.hu?.pan != null || p.hu?.ride || p.hop; // down in the hollow, in the valley, or on somebody's back

/** Once a tick. */
export function taleTick(ws, players, fresh) {
  const it = ws.it, here = people(players).filter(p => !p.hover?.on); it.t++; it.go = 0;
  for (const o of [...(ws.later ?? [])]) if (ws.beat >= o.b) { ws.later.splice(ws.later.indexOf(o), 1); all(players, o.text); }
  if (!ws.notes[1] && ws.walls.every(Boolean)) giveNote(ws, 1, players);
  if (!ws.notes[2] && ws.step >= S.VIOLET && ws.thuds.at >= 1) giveNote(ws, 2, players);
  const k = ws.parts.indexOf(0); if (k >= 0 && !ws.notes[k] && STUCK[k] && ws.beat % 40 === 0) for (const p of here) if (Math.hypot(p.x - PART[k][0], p.y + FOOT - PART[k][1]) < 190 && !(ws.told?.[k] > ws.beat)) { (ws.told ??= [])[k] = ws.beat + 900; say(p, STUCK[k]); }
  if (!ws.radio && ws.beat % 60 === 0 && !(ws.taught & 65536)) for (const p of here) if (Math.hypot(p.x - RADIO[0], p.y - RADIO[1]) < 420) { ws.taught |= 65536; say(p, 'FOUR PARTS OF THE SHIP ARE GONE. AN OLD RADIO IS PLAYING BESIDE IT.'); }
  if (ws.finale) return finaleTick(ws, players);
  if (ws.won || !here.length) return;
  if (ws.step === S.RUN) return chase(ws, here, fresh);
  const n = taken(ws); if (!n) return;
  // running about is heard, far off, and it adds up
  it.loud = Math.max(0, it.loud - 0.25); for (const s of fresh) if (!s.lost && !covered(ws) && ['run', 'slash', 'glass'].includes(s.k)) it.loud += 6;
  if (it.s === 'far') {
    const p = here.find(q => !SAFE(q) && !(me(q).out > 0)); if (!p) return;
    if (it.plan && ws.beat >= it.plan.b) { it.plan = null; return pass(ws, p); }
    if (it.loud > 240 && ws.beat > it.cool) { it.loud = 0; it.cool = ws.beat + 1500; quake(ws, 70, n); if (n === 1) all(players, 'THE GROUND SHAKES. SOMETHING FAR OFF HEARD YOU RUN.'); else pass(ws, p); }
    return;
  }
  const s = it.s === 'leave' ? null : hears(ws, it, fresh); let d = 1e9; for (const p of here) d = Math.min(d, gap(it, p));
  if (d < 1100) ws.itNear = ws.beat;
  if (s && s.k !== 'step' || (s && it.s !== 'hunt')) { if (it.s === 'guard' || it.s === 'back') it.then = 'guard'; it.s = 'hunt'; it.t = 0; it.tx = s.x; it.ty = s.y; if (ws.beat > (it.told ?? 0) && here.some(p => Math.hypot(p.x - s.x, p.y + FOOT - s.y) < 420)) { it.told = ws.beat + 500; for (const p of here) if (gap(it, p) < 1000) say(p, s.k === 'pod' ? 'IT GOES TO THE POD.' : 'IT HEARD THAT.'); } }
  if (it.s === 'pass') { if (lumber(ws, it, it.tx, it.ty, 4)) leave(it); }
  else if (it.s === 'hunt') { if (lumber(ws, it, it.tx, it.ty, 3.4)) { it.s = 'sniff'; it.t = 0; } }
  else if (it.s === 'sniff') { if (it.t % 60 === 30) it.face = -it.face; if (it.t > 170) { if (it.then === 'guard' && ws.step === S.GLASS) { it.s = 'back'; it.t = 0; } else leave(it); } }
  else if (it.s === 'back') { if (d > 1300) { [it.x, it.y] = GAP[0]; it.s = 'guard'; it.t = 0; it.i = 1; } else if (lumber(ws, it, ...GAP[0], 3)) { it.s = 'guard'; it.t = 0; it.i = 1; } }
  else if (it.s === 'guard') { // up and down before the gap in the ledge, listening
    if (it.rest > 0) it.rest--; else if (lumber(ws, it, ...GAP[it.i ?? 1], 1.9)) { it.i = 1 - (it.i ?? 1); it.rest = 130; }
    if (d < 1000 && !(ws.taught & 131072)) { ws.taught |= 131072; for (const p of here) if (gap(it, p) < 1000) say(p, 'IT LISTENS AT THE GAP. WALK PAST BEHIND IT, OR THROW A POD.'); }
    if (here.some(p => p.x > 19000 && p.y < 2850)) { it.then = null; leave(it); }
  } else if (it.s === 'leave') { const far = here.reduce((a, b) => (gap(it, a) < gap(it, b) ? a : b)); lumber(ws, it, it.x + (it.x < far.x ? -300 : 300), it.y, 4.2); if (d > 1250) { it.s = 'far'; it.t = 0; it.loud = 0; } return; }
  for (const p of here) if (Math.abs(p.x - it.x) < 170 && Math.abs(p.y + FOOT - it.y) < 74 && me(p).still < 8 && !SAFE(p) && catchUp(ws, p, 'IT PICKED YOU UP. IT PUT YOU DOWN AGAIN, SOFTLY.')) leave(it);
}
/** It goes by, low on the screen: only its back shows. */
function pass(ws, p) {
  const it = ws.it, dir = p.x > 12000 ? 1 : -1, y = Math.round(p.y + FOOT + 440); Object.assign(it, { s: 'pass', t: 0, x: Math.round(p.x - dir * 1000), y, tx: Math.round(p.x + dir * 1100), ty: y, face: dir, then: null });
  if (!(ws.taught & 262144)) { ws.taught |= 262144; later(ws, 60, 'STAND STILL.'); }
}
function chase(ws, here, fresh) {
  const it = ws.it; ws.itNear = ws.beat;
  const free = here.filter(p => !(me(p).out > 0)), p = free.length ? free.reduce((a, b) => (gap(it, a) < gap(it, b) ? a : b)) : null;
  if (ws.beat % 48 === 0 && p && !ws.song) sound(ws, p.x, p.y + FOOT, 460, 'horn');
  // the song: somebody holds E beside the radio, and it stands and listens
  const singer = here.find(q => canPlay(ws, q) && playing(q)); if (singer) { ws.song = (ws.song ?? 0) + 1; singer.frozen = 2; me(singer).still = 9; } else if (ws.song > 0) ws.song = Math.max(0, ws.song - 3);
  if (ws.song >= SONG_T) { ws.finale = { t: 0, x: Math.round(it.x), y: Math.round(it.y) }; ws.song = 0; return; }
  if (it.s === 'rise') { if (it.t > 80) { it.s = 'chase'; it.t = 0; } return; }
  if (it.s === 'lose') { if (it.t > 130) { it.s = 'chase'; it.t = 0; if (p) { const a = CHECK[it.check], b = CHECK[Math.max(0, it.check - 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = d ? 780 / d : 0; it.x = d ? Math.round(p.x + (b[0] - a[0]) * u) : p.x + 780; it.y = d ? Math.round(p.y + FOOT + (b[1] - a[1]) * u) : p.y + 500; it.path = []; } } return; }
  if (!p) return;
  for (const q of free) CHECK.forEach(([x, y], i) => { if (i > it.check && Math.hypot(q.x - x, q.y + FOOT - y) < 300) it.check = i; });
  // it goes where you went
  const path = it.path, fx = Math.round(p.x), fy = Math.round(p.y + FOOT), last = path.at(-1); if (it.who !== p.id) { it.who = p.id; path.length = 0; } if (!last || Math.hypot(last[0] - fx, last[1] - fy) > 40) path.push([fx, fy]); if (path.length > 90) path.shift();
  const pod = fresh.find(s => ['pod', 'bell'].includes(s.k) && Math.hypot(s.x - it.x, s.y - it.y) < 1500); if (pod && !(it.fooled > 0)) { pod.h = 1; it.fooled = 170; it.tx = pod.x; it.ty = pod.y; say(p, 'IT TURNS TO THE BANG. GO.'); }
  const d = gap(it, p);
  if (it.fooled > 0) { it.fooled--; if (Math.hypot(it.tx - it.x, it.ty - it.y) > 60) lumber(ws, it, it.tx, it.ty, 4); return; }
  const i = TIGHT.findIndex(([x, y], q) => !it.tight.includes(q) && Math.hypot(it.x - x, it.y - y) < 150); if (i >= 0) { it.tight.push(i); it.stuck = i === 4 ? 200 : 110; /* longest before the river, where you wait for a back to step on */ quake(ws, 60, 1.5); sound(ws, it.x, it.y, 500, 'burl'); if (it.tight.length === 1) say(p, 'TOO TIGHT FOR IT. THAT WILL HOLD IT A MOMENT.'); }
  if (it.stuck > 0) { it.stuck--; return; }
  const far = Math.max(d, path.length * 34) * (1 + (p.y < 6500 ? 0.45 : 0) * Math.max(0, p.y + FOOT - it.y) / Math.max(1, d)), /* the view is lower than it is wide: from the north it follows closer */ home = Math.hypot(it.x - RADIO[0], it.y - RADIO[1]);
  // near you it only lumbers; the farther back it is, the faster it comes
  let v = 2.8 + Math.max(0, Math.min(1, (far - 360) / 290)) * 2.35 + Math.max(0, Math.min(1, (far - 650) / 350)) * 4.8 - Math.min(0.9, it.caught * 0.3); if (wet(it.x, it.y) < 10) v *= 0.8; if (d < 460 && wet(p.x, p.y + FOOT) < 260) v = Math.min(v, 0.7); // the water is loud: beside it, it has to feel its way
  if (ws.song > 0 && home < PUT + 40) return; // it has stopped, and turns its head
  if (ws.song > 0) v = Math.min(v, 2.6);
  if (d < 260 || !path.length) lumber(ws, it, fx, fy, v); else if (lumber(ws, it, ...path[0], v) || Math.hypot(path[0][0] - it.x, path[0][1] - it.y) < 24) path.shift();
  if (d < 118 && !singer) for (const q of free) if (gap(it, q) < 118 && catchUp(ws, q, 'CAUGHT. IT CARRIED YOU BACK A LITTLE, AND LET GO.', CHECK[it.check])) { it.caught++; it.s = 'lose'; it.t = 0; it.tight = it.tight.filter(j => Math.hypot(TIGHT[j][0] - it.x, TIGHT[j][1] - it.y) > 900); break; }
}

// ---- the end: it answers
export const REST = [2500, 7560], ANSWER = 80, LOW_T = 42, LIE = ANSWER + LOW_T * 8 + 30, END_T = LIE + 260;
/** Which note of the answer sounds at this tick, or -1. */
export const lowNote = t => (t >= ANSWER && t < ANSWER + LOW_T * 8 ? Math.floor((t - ANSWER) / LOW_T) : -1);
function finaleTick(ws, players) {
  const f = ws.finale, it = ws.it; f.t++; it.s = 'answer';
  if (f.t < LIE) for (const p of people(players)) if (Math.hypot(p.x - RADIO[0], p.y - RADIO[1]) < 900) { p.frozen = 2; me(p).still = 9; }
  const u = Math.min(1, f.t / 70); it.go = u < 1 ? 1 : 0; it.x = Math.round(f.x + (REST[0] - f.x) * u); it.y = Math.round(f.y + (REST[1] - f.y) * u); it.face = -1;
  if (f.t === 72) all(players, 'IT STOPS, RIGHT OVER YOU. ITS WHOLE EDGE HOLDS STILL.');
  if (lowNote(f.t) >= 0 && (f.t - ANSWER) % LOW_T === 0) sound(ws, it.x - 260, it.y - 30, 1500, 'low', { n: lowNote(f.t) });
  if (f.t === ANSWER + LOW_T * 3) all(players, 'THE SAME SONG, VERY LOW.');
  if (f.t === LIE - 20) all(players, 'IT WAS CALLING ALL ALONG. NOBODY EVER ANSWERED.');
  if (f.t === LIE) quake(ws, 40, 1);
  if (f.t > LIE && f.t % 22 === 0) { const a = f.t * 1.7; sound(ws, RADIO[0] + Math.cos(a) * 420, RADIO[1] + Math.sin(a) * 260, 260, 'note', { n: Math.floor(f.t / 22) % 4 }); }
  if (f.t < END_T) return;
  ws.finale = null; ws.won = true; ws.wonAt = ws.beat; ws.step = S.END; ws.quake = null; Object.assign(it, { s: 'rest', x: REST[0], y: REST[1], go: 0 });
  for (const p of people(players)) { const [x, y] = freeNear(p.x, p.y + FOOT); if (Math.abs(p.x - REST[0]) < 350 && p.y + FOOT > REST[1] - 60 && p.y + FOOT < REST[1] + 10) { p.x = x; p.y = REST[1] + 40 - FOOT; } }
  all(players, 'EVERYTHING SINGS NOW. HUSH IS NOT SILENT ANY MORE.');
}
/** Where it lies once it has been answered. */
export const itShut = (ws, x, y) => ws.it?.s === 'rest' && Math.abs(x - ws.it.x) < 320 && y > ws.it.y - 54 && y < ws.it.y + 8;

// ---- the radio: how clear it is here, and whether you face the right way
export function signal(ws, p, to) {
  const k = ws.parts.indexOf(0); if (k < 0) return { near: 1, face: 1, k };
  const [x, y] = PART[k], d = Math.hypot(x - p.x, y - p.y - FOOT), near = Math.max(0.1, Math.min(1, 1 - d / FROM[k])), g = to ?? { x, y }, a = g.x - p.x, b = g.y - p.y - FOOT, e = Math.hypot(a, b) || 1, [u, v] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.face] ?? [0, 1];
  return { near, face: e < 160 ? 1 : Math.max(0, (a * u + b * v) / e), k };
}

/** The notepad. */
export function rows(ws, count) {
  const row = (text, done) => Object.assign([text, !!done], { text, done: !!done }), k = ws.parts.indexOf(0), n = taken(ws), out = [row('TAKE THE OLD RADIO BESIDE YOUR SHIP', ws.radio || ws.won)];
  if (n || ws.won) out.push(row(`SHIP PARTS FOUND: ${ws.won ? 4 : n}/4`, ws.won || n === 4));
  if (k >= 0 && !ws.won) out.push(row(`PART ${k + 1}, ` + (ws.notes[k] ? `THE ${PART_NAME[k]}: IT IS LOOSE. TAKE IT` : { [S.FRUIT]: 'IN THE WOODS UP NORTH: WALK BESIDE A LONGNECK UNTIL IT REACHES FOR THE TREE', [S.RIVER]: 'EAST: HOP OVER THE RIVER ON THE SWIMMERS',
    [S.BURL]: `EAST, UP THE RAMP: MAKE NOISE SO THAT THE BURL RUNS INTO THE THORNS ${count.walls}/3`, [S.MUTE]: 'FAR EAST, THEN SOUTH THROUGH THE GAP AND THE OLD FELT', [S.VIOLET]: `IN THE VIOLET WOOD: FOUR EVEN KNOCKS ON THE HOLLOW LOGS ${Math.min(2, count.beats)}/2`,
    [S.GLASS]: `BACK NORTH IN THE GLASS: MAKE THE THREE GREAT REEDS SING AT ONCE ${count.sing}/3` }[ws.step] ?? 'FOLLOW THE RADIO'), false));
  out.push(row(ws.won || k < 0 ? 'RUN BACK TO YOUR SHIP AND HOLD E TO PLAY THE WHOLE SONG' : `PLAY THE WHOLE SONG AT YOUR SHIP: ${4 - n} PARTS AND ${4 - sung(ws)} NOTES TO GO`, ws.won)); return out;
}

/** A save from before this story: what was done counts. (The steps then: cub, fruit, river, burl, glass, felt, violet, and what lies west of it.) */
export function fromBefore(ws) {
  const o = ws.won ? 10 : ws.step ?? 0; ws.v = 3; ws.deep = o >= 7 ? o : 0; ws.it = newIt(); ws.radio = o > 0 ? 1 : 0;
  ws.parts = [o >= 2, o >= 4, o >= 7, false].map(Number); ws.notes = [o >= 2, o >= 4, o >= 7, o >= 5].map(Number);
  if (ws.won) { ws.parts = [1, 1, 1, 1]; ws.notes = [1, 1, 1, 1]; ws.step = S.END; return; }
  ws.step = [S.FRUIT, S.FRUIT, S.RIVER, S.BURL, S.MUTE, S.MUTE, S.VIOLET][o] ?? S.GLASS;
  if (o >= 4) { ws.great.s = 'gone'; if (o >= 5) Object.assign(ws.glass, { s: 'home', x: 20700, y: 1930 }); }
  if (ws.step === S.GLASS) Object.assign(ws.it, { s: 'guard', x: GAP[0][0], y: GAP[0][1], i: 1 });
}