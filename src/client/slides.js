// The slideshow of the Test world: one picture fills the screen, and an arrow goes to the next. Nobody walks about in it.
// It shows what was drawn again (votes.js). The other sets, biomes, animals and everything, are there for the tests. testart.js lends it its painters.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PLOTS, PIECES, ROWS } from '../sim/testworld.js';
import { piecesOf, pictureOf, groupOf, lie, tidy } from './gallery/kit.js';
import { shade } from './bonelandart.js';
import { G } from './g.js';
import { vote, voteOf, voteState, copyVotes, cameIn, drawnAgain } from './votes.js';

/** The groups of each planet's list (client/gallery) that hold what is alive. */
export const ALIVE = {
  Primer: ['PIP AND FRIENDS'],
  Stormloom: ['MARSH ANIMALS', 'GLASS ANIMALS', 'CLOUD ANIMALS', 'MYTOCHORPSIS', 'CLOUD FOLK', 'STORY PEOPLE', 'STILLERS', 'VESPER AND THE CROWD'],
  Flesheng: ['SMALL LIFE', 'THE SHOK', 'THE SHOKKING'],
  Corona: ['ANIMALS', 'VEIN AND BRUISE BEASTS', 'VEINSTRIDERS', 'CLOTLINGS AND MARKERS'],
  Hush: ['SMALL ANIMALS', 'THE CUB', 'THE BIG ANIMALS', 'THE BITING KIND', 'THE MOTHER', 'THE EAST: ANIMALS'],
  Derma: ['THE PARASITE', 'THE FOUR IN THE SKIN', 'LITTLE CREATURES'],
  Circuitra: ['ANIMALS AND FOES', 'THE BUG IN THE VAULT'],
  Fathom: ['THE MURRIN, NAMED', 'SINGERS AND TOWNSFOLK', 'FISH AND SMALL LIGHTS', 'THE THREADER AND LID', 'THE DEAF ONE, GLASS'],
  Osseon: ['ANIMALS', 'RAYS', 'THE SOULMAW', 'CAPTAIN INKBEARD', 'LACUNARI', 'RAYFOLK'],
  Tempus: ['ANIMALS', 'THE PAUSE', 'WHO LIVES IN YSMERE'],
  Coldcourt: ['CREATURES', 'LOST THINGS', 'THE CROWN', 'THE LITTLE HELPERS', 'HELPERS AT WORK'],
  Empyrean: ['ANIMALS', 'DOLLS AT WORK', 'DOLLS WALKING', 'DOLL LOOKS', 'DOLL GUARDS', 'THE PUPPET MASTER'],
};
const NEW = 3, GOLD = '#ffd65a', PALE = '#e8e0f4', FOOT = 92;
const SAY = [['yes', 'Y   YES, KEEP IT', '#2f7a46'], ['change', 'C   CHANGE IT', '#a8762a'], ['no', 'N   NO, TAKE IT OUT', '#9a3440']], say = i => [W / 2 - 261 + i * 176, H - 36, 170, 28], COPY = [W - 92, H - 34, 84, 24];
const OUT = [W - 92, 6, 84, 24], inside = (c, [x, y, w, h]) => c.x >= x && c.x < x + w && c.y >= y && c.y < y + h;

let on = false, set = NEW, at = [0, 0, 0, 0], lists = [null, null, null, null], heldFor = 0, sheet = null, seen = false;
export const slidesUp = () => on;
export function openSlides(which = NEW) { on = true; set = which; heldFor = 0; }

/** The slides of a set in the order of the planets, or null while a planet's list is still coming. */
export function slidesOf(k) {
  if (lists[k]) return lists[k];
  const all = ROWS.map(([planet]) => piecesOf(planet)); if (k && all.some(l => !l)) return null;
  const out = ROWS.flatMap(([planet], r) => {
    const biomes = k === 1 ? [] : PLOTS.filter(p => p.planet === planet).map(p => ({ planet, name: p.name, plot: p }));
    if (!k) return biomes;
    const pieces = PIECES.filter(p => p.planet === planet).flatMap(p => p.put.map(e => ({ planet, plot: p, put: e, piece: all[r][e[0]] }))).filter(s => s.piece).sort((a, b) => a.put[0] - b.put[0]).map(s => ({ ...s, name: s.piece[0], group: groupOf(s.piece) }));
    return [...biomes, ...(k === 1 ? pieces.filter(s => ALIVE[planet]?.includes(s.group)) : pieces)];
  });
  return (lists[k] = k === NEW ? out.filter(drawnAgain) : out);
}

const step = d => { const l = slidesOf(set); if (l?.length) at[set] = (at[set] + d + l.length) % l.length; };
/** To the first slide of the next planet, or of the one before. */
function planet(d) {
  const l = slidesOf(set); if (!l?.length) return; const names = [...new Set(l.map(s => s.planet))], k = names.indexOf(l[at[set]].planet);
  at[set] = l.findIndex(s => s.planet === names[(k + d + names.length) % names.length]);
}

/** To the first slide without an answer, from here on. */
function unanswered(from = at[set]) { const l = slidesOf(set); if (!l?.length) return; for (let i = 0; i < l.length; i++) { const k = (from + i) % l.length; if (!voteOf(l[k])) { at[set] = k; return; } } }
function answer(word) { const l = slidesOf(set), s = l?.[at[set]]; if (!s) return; vote(s, word); if (at[set] + 1 < l.length && !voteOf(l[at[set] + 1])) step(1); else unanswered(at[set] + 1); }

/** The keys and clicks of a tick: everything goes to the slides while they are up. */
export function slidesInput(input) {
  const hit = (...names) => names.some(n => input.pressed.has(n)), down = input.held?.has('arrowright') || input.held?.has('d') ? 1 : input.held?.has('arrowleft') || input.held?.has('a') ? -1 : 0;
  if (hit('escape', 'm')) { on = false; return; }
  if (cameIn()) seen = false; if (!seen && slidesOf(set)) { seen = true; unanswered(0); } // (you go on where you stopped)
  if (hit('y')) answer('yes'); else if (hit('c')) answer('change'); else if (hit('n')) answer('no'); else if (hit('p')) copyVotes(); else if (hit('u')) unanswered();
  if (hit('arrowright', 'd', ' ')) step(1); else if (hit('arrowleft', 'a')) step(-1);
  heldFor = down ? heldFor + 1 : 0; if (heldFor > 30 && heldFor % 7 === 0) step(down); // (held down: it runs on)
  if (hit('arrowdown', 's')) planet(1); if (hit('arrowup', 'w')) planet(-1);
  for (const c of input.clicks) { if (inside(c, OUT)) on = false; else if (inside(c, COPY)) copyVotes(); else if (SAY.some((_, i) => inside(c, say(i)))) answer(SAY[SAY.findIndex((_, i) => inside(c, say(i)))][0]); else step(c.x < W / 2 ? -1 : 1); }
}

/** A piece on its own ground, as large as its dots allow. Painted at its real size first, then enlarged whole. */
function portrait(g, s, clock, under) {
  const ctx = g.ctx, o = s.piece[2] ?? {}, [, x, y, , , dark] = s.put, c = pictureOf(s.piece, (o.n ?? 1) > 1 ? Math.floor(clock / (o.every ?? 10)) % o.n : 0);
  if (!c) { ctx.fillStyle = '#0e0c16'; ctx.fillRect(0, 0, W, H); g.label('ONE MOMENT', W / 2, H / 2, 2, PALE); return; }
  const [l, up, w, h] = lie(c, o), fit = Math.min(620 / w, 400 / h), z = fit >= 1 ? Math.min(3, Math.floor(fit)) : 1, k = Math.min(1, 900 / w, 480 / h);
  if (!sheet) { const one = Object.assign(document.createElement('canvas'), { width: W, height: H }); sheet = { one, g: new G(one.getContext('2d')) }; }
  const q = sheet.g.ctx, mid = 292, fx = Math.round(W / 2 + (l - w / 2) * k), fy = Math.round(mid + (up - h / 2) * k);
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.imageSmoothingEnabled = false; q.fillStyle = '#0e0c16'; q.fillRect(0, 0, W, H);
  q.save(); under(sheet.g, s.plot, W / 2 - x, fy - y, clock); q.restore();
  if (dark && k === 1) shade(q, fx, fy, dark, 0, 0);
  q.imageSmoothingEnabled = k < 1; q.drawImage(c, Math.round(fx - l * k), Math.round(fy - up * k), Math.round(w * k), Math.round(h * k)); q.imageSmoothingEnabled = false;
  ctx.imageSmoothingEnabled = false; ctx.drawImage(sheet.one, Math.round(W / 2 - W / 2 / z), Math.round(mid - mid / z), W / z, H / z, 0, 0, W, H);
}

const tip = (ctx, x, y, way) => { ctx.fillStyle = GOLD; for (let i = 0; i < 5; i++) ctx.fillRect(x + way * -i * 4, y - 2 - i * 4, 4, 4 + i * 8); };
/** The whole screen. `biome(g, plot, clock)` and `under(g, plot, X, Y, clock)` are testart.js's painters. */
export function drawSlides(g, clock, { biome, under }) {
  const ctx = g.ctx, l = slidesOf(set), s = l?.[at[set]]; tidy(); ctx.save();
  ctx.fillStyle = '#0e0c16'; ctx.fillRect(0, 0, W, H);
  if (s) { if (s.piece) portrait(g, s, clock, under); else biome(g, s.plot, clock); } else g.label('ONE MOMENT', W / 2, H / 2, 2, PALE);
  ctx.restore(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(14,12,22,0.88)'; ctx.fillRect(0, 0, W, 36); ctx.fillRect(0, H - FOOT, W, FOOT); ctx.fillStyle = '#6e6884'; ctx.fillRect(0, 36, W, 2); ctx.fillRect(0, H - FOOT, W, 2);
  g.label('DRAWN AGAIN FOR YOU', W / 2, 15, 1, '#fff2d0');
  ctx.fillStyle = '#241f30'; ctx.fillRect(...OUT); g.label('ESC: OUT', OUT[0] + OUT[2] / 2, OUT[1] + 9, 1, '#9a92b0');
  if (s) { const was = voteOf(s), done = l.reduce((n, q) => n + (voteOf(q) ? 1 : 0), 0);
    g.label(s.name, W / 2, H - FOOT + 11, s.name.length > 44 ? 1 : 2, '#fff'); g.label(`${s.planet.toUpperCase()}    ${at[set] + 1} OF ${l.length}    ANSWERED ${done}`, W / 2, H - FOOT + 34, 1, GOLD);
    SAY.forEach(([word, text, c], i) => { const [x, y, w, h] = say(i), mine = was === word; ctx.fillStyle = mine ? '#ffffff' : '#0e0c16'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = was && !mine ? '#2c2838' : c; ctx.fillRect(x, y, w, h); g.label(text, x + w / 2, y + 11, 1, was && !mine ? '#8a84a0' : '#fff'); });
  }
  g.label('ARROWS: NEXT, PLANET', 100, H - 78, 1, '#9a92b0'); g.label('U: NEXT UNANSWERED', 100, H - 64, 1, '#9a92b0'); if (voteState()) g.label(voteState(), W - 110, H - 78, 1, '#9a92b0');
  ctx.fillStyle = '#241f30'; ctx.fillRect(...COPY); g.label('P: COPY LIST', COPY[0] + COPY[2] / 2, COPY[1] + 9, 1, '#9a92b0'); tip(ctx, 34, H - 28, -1); tip(ctx, 160, H - 28, 1);
}