// Fathom as you see it: the floor, everything standing on it in order, the light, the dark and the signs. The pictures
// themselves are in fathomhouse.js, fathomwild.js and fathomfolk.js; the water in fathomsea.js. Drawing only.

import { stamp, picture, poly, rect, dot, tone, rough } from './dots.js';
import * as F from '../sim/fathom.js';
import { house, KINDS as HOUSE_KINDS } from './fathomhouse.js';
import { wild, FRAMES, lure, beacon, fallen, bridge } from './fathomwild.js';
import * as P from './fathomfolk.js';
import * as S from './fathomsea.js';
import * as Rm from './fathomroomart.js';
import * as Bs from './fathombossart.js';
import * as Sw from './fathomswim.js';
import * as Fl from './fathomflow.js';
import * as Tn from './fathomtown.js';
import * as Fo from './fathomfoeart.js';
import { sfx, voiced } from './audio.js';

const L = F.Lay, R = F.Rooms, FEET = L.FEET, flo = Math.floor, snap = v => Math.round(v / 4) * 4;
const SH = 'rgba(14,14,40,0.36)';
/** The flat strip of shadow under something, w wide. */
const under = (ctx, x, y, w, cx, cy) => { const X = snap(x - w / 2) - cx, Y = snap(y) - cy, W = snap(w); if (X > 960 || X + W < 0 || Y > 650 || Y < -20) return; ctx.fillStyle = SH; ctx.fillRect(X + 4, Y - 4, W - 8, 4); ctx.fillRect(X, Y, W, 4); ctx.fillRect(X + 8, Y + 4, W - 16, 4); };
const SHADOW = { tall: 90, arch: 0, kelp: 90, grass: 90, weed: 0, pen: 30, staghorn: 130, fanweed: 60, tubes: 110, brain: 140, anemone: 60, shelf: 70, barrel: 104, rock: 150, boulder: 250, posts: 180, vent: 120, ribcage: 0, skull: 380, vertebra: 60, tooth: 116, lamp: 36, baskets: 120, urns: 100, crates: 130, rack: 180, stall: 190, bench: 130, bed: 156, shrine: 90, sign: 24, netstair: 170, rocketshell: 180, clam: 110 };
const inView = (x, y, cx, cy, m = 200) => x > cx - m && x < cx + 960 + m && y > cy - m && y < cy + 640 + m + 200;
const STILL = new Set(['rib', 'loft', 'lamp']);
// three depths: what only stands about is dark and flat, the ground is calm, and what matters keeps its own light
const NEAR = { lamp: 0, clam: 0, shrine: 0.35, netstair: 0.3, stall: 0.3, rocketshell: 0.1, tooth: 0.2, skull: 0.2, boulder: 0.35, ribcage: 0.3, arch: 0.24, tall: 0.42 };
const home = (h, on) => S.back(house(h.k, h.d, h.v), on ? 0.08 : 0.5), grown = (k, v, f) => { const p = wild(k, v, f), b = NEAR[k] ?? 0.5; return b ? S.back(p, b) : p; };

// ---- people
// Everybody hovers and sways, and talks with light that runs over the skin: whoever a player speaks to, one after another in
// a group, and, as long as the false light is on, all of them now and then, when its one word goes through the town.
let eyes = null; const fright = new Map();
const saying = (q, x, t, ws) => { const f = eyes?.fa; if (q.talk || f?.with === q.n && q.say != null && t - f.withT < 170) return [flo(t / 5) % 6, null]; if (!ws?.won && x < 9400) { const u = (t * 6 + x) % 7200; if (u < 420) return [flo(u / 70), 'home']; } const r = flo(t / 130 + (q.n ?? 0) * 0.37); return q.say != null && (r * 7 + q.n * 3) % 5 === 0 && t % 130 < 100 ? [flo(t / 7) % 6, null] : [null, null]; };
function folk(ctx, q, x, y, cx, cy, t, o = {}) { // feet at (x, y)
  let dx = 0; if (eyes && q.say != null && !o.lift) { const a = x - eyes.x, d = Math.hypot(a, y - 60 - eyes.y); if (d < 120 && (eyes.hop?.kind === 'dash' || eyes.keys?.shift && eyes.moving) && !(t - (fright.get(q.n)?.t ?? -999) < 90)) fright.set(q.n, { t, s: Math.sign(a) || 1 }); const s = fright.get(q.n), u = s ? (t - s.t) / 70 : 2; if (u < 1) dx = s.s * snap(Math.sin(u ** 0.6 * Math.PI) * 44); } // (they jet away from a kick, and come back)
  const [n, word] = saying(q, x, t, folk.ws), h = Fl.hang(q, t, !!o.walk || !!dx, n, word), up = o.lift ?? 0; if (!o.bare) { ctx.globalAlpha = up ? 0.5 : 0.75; under(ctx, x + dx, y + 6, 46, cx, cy); ctx.globalAlpha = 1; } const Y = y + 3 - up - h.up; stamp(ctx, h.pic, x + dx, Y, cx, cy, 3, o.flip); if (h.lit) stamp(ctx, h.lit, x + dx, Y, cx, cy, 3, o.flip);
}
/** The five singers of the court. Whoever sings rises, and lights up in the colour of their bell. */
function singers(ctx, ws, cx, cy, t) {
  const { x, y } = F.CHOIR, c = ws.choir, sing = c?.st === 'show' && c.t >= 0 && c.t < F.NOTE - 8 ? F.TUNES[c.round][c.i] : ws.won || (ws.step > 2 && t % 400 < 200) ? flo(t / 24) % 5 : -1, rung = ws.rung && ws.t - ws.rung[1] < 24 ? ws.rung[0] : -1;
  for (let i = 0; i < 5; i++) { const on = i === sing || i === rung, X = x - 136 + i * 68, Y = y - [0, 8, 12, 8, 0][i], h = Fl.hang({ k: `voice${i}`, n: i * 5 }, t, false, on ? flo(t / 4) % 6 : null), up = h.up + (on ? 46 : 0); under(ctx, X, Y + 6, 46, cx, cy); if (on) S.glow(ctx, X - cx, Y - 90 - up - cy, 24, GLOWS[i], 0.32); stamp(ctx, h.pic, X, Y + 3 - up, cx, cy, 3); if (h.lit) stamp(ctx, h.lit, X, Y + 3 - up, cx, cy, 3); if (on) note(ctx, X + 26 - cx, Y - 176 - up - cy, t, P.VOICES[i]); }
}
const GLOWS = P.VOICES.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const note = (ctx, x, y, t, col) => { const Y = snap(y - (t % 40) * 0.5); ctx.fillStyle = '#101428'; ctx.fillRect(snap(x) - 4, Y - 4, 24, 28); ctx.fillStyle = col; ctx.fillRect(snap(x) + 8, Y, 4, 20); ctx.fillRect(snap(x), Y + 12, 12, 8); ctx.fillRect(snap(x) + 8, Y, 8, 4); };


/** The gold string, from the lamp house to the light, on little bone pegs. */
function string(ctx, cx, cy, t) { const y = 5486 - cy; if (y < -80 || y > 700) return; const a = Math.max(cx - 8, 8010), b = Math.min(cx + 968, L.LIGHT.x - 90); if (b < a) return; for (let x = snap(a); x < b; x += 4) { const u = ((x - 8010) % 480) / 480, s = snap(Math.sin(u * Math.PI) * 18), g = (x + t * 5) % 900 < 24; ctx.fillStyle = g ? '#fff8d0' : '#f0b840'; ctx.fillRect(x - cx, snap(y - 46 + s), 4, 4); ctx.fillStyle = '#8a5418'; ctx.fillRect(x - cx, snap(y - 46 + s) + 4, 4, 4); } for (let x = 8010 + Math.max(0, flo((a - 8010) / 480)) * 480; x < b; x += 480) { ctx.fillStyle = '#1a2d47'; ctx.fillRect(snap(x) - 8 - cx, snap(y - 56), 20, 60); ctx.fillStyle = '#4471c9'; ctx.fillRect(snap(x) - 4 - cx, snap(y - 52), 8, 52); ctx.fillStyle = '#365591'; ctx.fillRect(snap(x) + 4 - cx, snap(y - 52), 4, 52); } }
/** Water going somewhere in a hurry. */
function current(ctx, f, on, t, cx, cy) { const n = L.lengths(f.p).at(-1); for (let d = 0; d < n; d += 8) { const [x, y] = L.along(f.p, d); if (!inView(x, y, cx, cy, 60)) continue; if (on) { const h = flo((d - t * 5) / 24), k = ((h % 4) + 4) % 4; ctx.fillStyle = k === 0 ? '#d0eaff' : k === 1 ? '#3f9cf0' : 'rgba(58,120,214,0.45)'; for (const o of [-28, -14, 0, 14, 28]) { const w = k === 0 && (o / 14 + h) % 2 === 0 ? 0 : 4; if (w || k > 1) ctx.fillRect(snap(x + Math.sin(d / 40) * 5) - cx, snap(y + o + Math.cos(d / 30) * 4) - cy, 8, k > 1 ? 12 : 4); } } else if ((d + flo(t / 3)) % 96 < 8) { ctx.fillStyle = '#3f9cf0'; ctx.fillRect(snap(x) - cx, snap(y) - cy, 4, 4); } } }

/** What is on the ground, under everything. */
let last = { x: 0, y: 0 }, soon = [];
function paint(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, t = ws.t ?? clock, vx = cx - last.x, vy = cy - last.y; last = { x: cx, y: cy };
  if (viewer?.fa?.mouth || cx > 18000 && cy > 6800) return Bs.paint(ctx, ws, cx, cy, t); if (cx > 15600) return Rm.paint(ctx, ws, cx, cy, t);
  S.floor(ctx, cx, cy); if ((turn ^= 1)) warmUp(cx, cy, vx, vy); S.patches(ctx, cx, cy, t, 0.09); if (viewer && viewer.x < 16000) S.glow(ctx, viewer.x - cx, viewer.y + 20 - cy, 26, [110, 180, 255], 0.13);
  if (inView(L.BRIDGE[0], 5600, cx, cy, 540)) { ctx.fillStyle = 'rgba(6,10,28,0.5)'; ctx.fillRect(snap(9330) - cx, snap(5680) - cy, 950, 40); stamp(ctx, bridge(), L.BRIDGE[0], 5724, cx, cy); }
  Tn.lights(ctx, ws, cx, cy, t, viewer, S.glow); Fl.walls(ctx, ws, cx, cy, t); L.FLOWS.forEach((f, i) => { if (inView(f.p[0][0], f.p[0][1], cx, cy, 500) && !(i === 4 && ws.step < 2)) current(ctx, f, f.on(ws.gates), t, cx, cy); });
  for (const v of L.VENTS) if (inView(v.x, v.y, cx, cy, 100)) { const ph = (t + v.ph) % L.BEAT, s = ph >= L.BLOW && ph < L.BLOW + 16 ? 2 : ph > L.BLOW - 50 && ph < L.BLOW ? 1 : 0; stamp(ctx, S.mouth(s && (s === 2 || ph % 12 < 8) ? s : 0), v.x, v.y + 42, cx, cy); }
  if (F.lightOn(ws) || ws.show?.k === 'light') S.shades(ctx, cx, cy, 0.34);
  if (ws.heave) { const u = ws.t - ws.heave[0]; if (u < 240) for (let i = 0; i < 9; i++) { const x = ws.heave[1] + 180 + i * 70 - u * 0.4, y = ws.heave[2] + 150 + Math.sin(i * 0.5) * 60, h = Math.max(0, Math.min(1, (u - i * 9) / 30, (240 - u) / 60)); mound(ctx, x - cx, y - cy, h); } }
  if (F.lightOn(ws) && viewer) for (let i = 0; i < 3; i++) { const x = viewer.x + 130 + Math.sin(t / 60 + i * 2) * 90 + i * 60, y = viewer.y + 90 + i * 50; if (L.inPlain(x - 200, y) && L.rim(x + 60, y) > 40 && !L.stands(x, y)) mound(ctx, x - cx, y - cy, 0.45 + Math.sin(t / 24 + i * 1.7) * 0.3); }
}
/** The sand going up over something long. */
function mound(ctx, x, y, h) { if (h <= 0.1) return; const w = snap(34 * h + 14), X = snap(x), Y = snap(y); ctx.fillStyle = '#8cb0ec'; ctx.fillRect(X - w, Y - snap(12 * h) - 4, w * 2 - 8, 4); ctx.fillStyle = '#5a86d0'; ctx.fillRect(X - w - 4, Y - snap(12 * h), w * 2, snap(12 * h) + 4); ctx.fillStyle = '#2c4c90'; ctx.fillRect(X - w, Y + 4, w * 2, 4); }
function warmUp(cx, cy, vx, vy) { // pictures that will be needed soon, made one at a time
  soon.length = 0; if (first < FIRST.length) soon.push(FIRST[first++]); for (const d of R.DOORS) if (Math.abs(d.x - cx - 480) < 420 && Math.abs(d.y - cy - 320) < 360) for (const k of [d.id, d.id + '2']) if (R.ROOMS[k]) soon.push(() => Rm.ready(k)); const n = L.near(cx + Math.sign(vx) * 420, cy + Math.sign(vy) * 380, 960, 640, 260); for (const h of n.houses) if (!seen.has(h)) soon.push(() => { seen.add(h); home(h, true); home(h, false); }); for (const t of n.things) { const k = t.k + t.v; if (!seen.has(k)) soon.push(() => { seen.add(k); for (let f = 0; f < FRAMES(t.k); f++) grown(t.k, t.v, f); }); } for (const q of n.folk) if (!seen.has(q.k)) soon.push(() => { seen.add(q.k); Fl.ready(q.k); }); S.ahead(cx, cy, vx, vy, soon);
}
const seen = new Set(); let first = 0, turn = 0; // (only every other frame paints ahead)
const FIRST = [0, 1, 2, 3].flatMap(i => [() => P.fish(i, 0), () => P.fish(i, 1), () => wild('gate', 0, i % 3), () => S.mouth(i % 3)]).concat(Tn.FIRST, Fo.FIRST, Fo.LATER, [bridge, () => lure(0), () => lure(1), fallen, () => beacon(0), () => beacon(1)], [0, 1, 2, 3, 4].flatMap(i => [() => wild(`bell${i}`), () => wild(`bell${i}`, 0, 1)]), P.PEOPLE_KINDS.flatMap(k => [() => Fl.ready(k), () => Fl.ready(k, 1)]));

/** Everything that stands, with where its feet are, so that it can be sorted with the players. */
function standing(g, ws, cx, cy, clock, viewer, keep, state) {
  const ctx = g.ctx, t = ws.t ?? clock, out = [], add = (y, draw) => out.push({ y: y - FEET, draw });
  if (viewer?.fa?.mouth || cx > 18000 && cy > 6800) return Bs.standing(ctx, ws, cx, cy, t, viewer); if (cx > 15600) return Rm.standing(ctx, ws, cx, cy, t, folk);
  const n = L.near(cx, cy); eyes = viewer; folk.ws = ws;
  for (const h of n.houses) if (h.x + h.hw + 90 > cx && h.x - h.hw - 90 < cx + 960 && h.y > cy && h.y - h.h - 40 < cy + 640) add(h.y, () => { const on = F.glows(ws, h.d) || h.id === 'empty' && ws.window; if (on) S.glow(ctx, h.x - cx, h.y - h.h * 0.36 - cy, 58, [120, 190, 255], 0.16); stamp(ctx, home(h, on), h.x, h.y + 32, cx, cy); if (on && !STILL.has(h.id)) S.bubbles(ctx, h.x + 30 - cx, h.y - h.h + 20 - cy, t, h.x, 3, 110); });
  for (const o of n.things) { if (o.y < cy - 10 || o.x < cx - 330 || o.x > cx + 1290) continue; const fr = FRAMES(o.k), f = fr > 1 ? (o.id === 'clam' ? (ws.spat && t - ws.spat[0] < 40 ? 1 : 0) : flo((t + o.x) / (o.k === 'vent' ? 12 : 26)) % fr) : 0; add(o.y, () => { let ox = o.x; if (o.k === 'lamp') { const on = F.glows(ws, o.q), p = wild('lamp', 0, 0); if (on) S.glow(ctx, o.x - cx, o.y - 150 - cy, 34, [130, 200, 255], 0.34); under(ctx, o.x, o.y, 36, cx, cy); return stamp(ctx, on ? p : S.back(p, 0.62), o.x, o.y + 4, cx, cy); } if ((o.k === 'kelp' || o.k === 'tall') && viewer) { const far = o.k === 'tall' ? 640 : 190, dx = o.x - viewer.x, dy = o.y - viewer.y - FEET, W = o.k === 'tall' ? 104 : 84; if (Math.abs(dx) < W && dy > -30 && dy < far) ox += (dx < 0 ? -1 : 1) * snap((W - Math.abs(dx)) * (dy < far - 50 ? 1 : (far - dy) / 50)); } if (SHADOW[o.k]) under(ctx, ox, o.y, SHADOW[o.k], cx, cy); stamp(ctx, grown(o.k, o.v, f), ox, o.y + 4, cx, cy); if (o.k === 'vent' && o.x % 2) S.bubbles(ctx, o.x - 10 - cx, o.y - 220 - cy, t, o.x, 4, 130, '#ffd8a8'); if (o.id === 'clam' && ws.spat && t - ws.spat[0] < 60) { const u = (t - ws.spat[0]) / 60; ctx.fillStyle = ['#3659ae', '#4471c9', '#ffffff', '#58c0ff'][ws.spat[1]]; ctx.fillRect(snap(o.x + u * 90) - cx, snap(o.y - 40 - Math.sin(u * Math.PI) * 60) - cy, 12, 12); } }); }

  for (const q of n.folk) { if (!inView(q.x, q.y, cx, cy, 60) || !F.about(ws, q)) continue; if (ws.won && F.swims(q) && q.say != null) { const a = t / 150 + q.n * 1.9, x = q.x + Math.sin(a) * 260, y = q.y + Math.cos(a * 0.7) * 60; add(y + 260, () => folk(ctx, q, x, y, cx, cy, t, { walk: true, lift: 150 + (q.n % 5) * 26 + Math.sin(t / 30 + q.n) * 8, flip: Math.cos(a) < 0 })); } else add(q.y, () => { const flip = F.glows(ws, q.q) && q.say != null && q.n % 2 === 1; folk(ctx, q, q.x, q.y, cx, cy, t, { flip }); }); }
  Tn.works(ctx, ws, cx, cy, t, add, folk, S.glow, S.bubbles); if (cy < 3200) Tn.buds(ctx, cx, cy, t, add);
  const gl = Tn.guide(ws, viewer, t); if (gl) add(gl.y, () => { S.glow(ctx, gl.x - cx, gl.y - 70 - cy, 20, [150, 220, 255], 0.26); folk(ctx, { k: 'glim', n: 2, talk: gl.talk }, gl.x, gl.y, cx, cy, t, { walk: gl.walk, flip: gl.flip, bare: true }); });
  // the line that never stops
  if (!ws.won) for (const w of F.walkers(ws)) if (inView(w.x, w.y, cx, cy, 60)) add(w.y, () => folk(ctx, { k: `m${w.i * 5 % P.MANY}`, n: w.i }, w.x, w.y, cx, cy, t, { walk: true }));
  if (ws.won) for (let i = 0; i < 40; i++) { const d = 40 + ws.after * 2.2 - i * 34 + (i % 5) * 9, x = L.LIGHT.x - d, y = 5600 + Math.sin(i * 2.7) * 90 + Math.sin(d / 190 + i) * 26; if (x > 7600 && d > 90 && inView(x, y, cx, cy, 60)) add(y, () => folk(ctx, { k: `m${i * 9 % P.MANY}`, n: i }, x, y, cx, cy, t, { walk: true, flip: true })); }
  const o = ws.ollo; if (o && inView(o.x, 5712, cx, cy, 80)) add(5712, () => folk(ctx, { k: 'ollo', n: 3 }, o.x, 5712, cx, cy, t, { walk: ws.step === 0 && !o.sh && o.x < 2030, flip: ws.step > 0 }));
  // the three big shells
  L.SHELLS.forEach((s, i) => { if (inView(s.x, s.y, cx, cy, 160)) add(s.y, () => { const u = ws.turned?.[0] === i ? t - ws.turned[1] : 99, f = u < 10 ? 1 : ws.gates[i] ? 2 : 0; under(ctx, s.x, s.y, 210, cx, cy); stamp(ctx, wild('gate', 0, f), s.x, s.y + 4, cx, cy); if (ws.gates[i]) S.bubbles(ctx, s.x - cx, s.y - 60 - cy, t, i, 5, 120); }); });
  if (inView(...[F.CHOIR.x, F.CHOIR.y], cx, cy, 200)) { add(F.CHOIR.y, () => singers(ctx, ws, cx, cy, t)); F.BELLS.forEach((b, i) => add(b.y, () => { const u = ws.rung?.[0] === i ? t - ws.rung[1] : 99; under(ctx, b.x, b.y, 90 - i * 8, cx, cy); stamp(ctx, wild(`bell${i}`, 0, u < 24 && u % 8 < 4 ? 1 : 0), b.x, b.y + 4, cx, cy); if (u < 24) note(ctx, b.x + 24 - cx, b.y - 150 + i * 16 - cy, t, P.VOICES[i]); })); }
  if (inView(L.GLADE[0], L.GLADE[1], cx, cy, 500)) add(1290, () => { under(ctx, 7960, 1290, 540, cx, cy); stamp(ctx, fallen(), 7960, 1294, cx, cy); });
  const s = ws.glim; if (ws.step === 3 && s && s.x && inView(s.x, s.y, cx, cy, 100)) add(s.y + 30, () => { under(ctx, s.x, s.y + 34, 44, cx, cy); folk(ctx, { k: s.glow < 0.5 ? 'glim2' : 'glim', n: 2, talk: s.glow > 0.8 && t % 200 < 90 }, s.x, s.y + 30, cx, cy, t, { walk: s.d < F.TRAIL_END, bare: true }); if (s.shy > 60 || s.still > 100) { ctx.fillStyle = '#dcf0ff'; ctx.fillRect(snap(s.x) + 32 - cx, snap(s.y) - 112 - cy, 4, 16); ctx.fillRect(snap(s.x) + 32 - cx, snap(s.y) - 92 - cy, 4, 4); } });
  if (inView(L.FIRE.x, L.FIRE.y, cx, cy, 80)) add(L.FIRE.y, () => stamp(ctx, S.fire(flo(t / 8) % 2), L.FIRE.x, L.FIRE.y + 4, cx, cy));
  for (const v of L.VENTS) { const ph = (t + v.ph) % L.BEAT; if (inView(v.x, v.y, cx, cy, 200) && ph >= L.BLOW - 30 && ph < L.BLOW + 26) add(v.y + 4, () => burst(ctx, v.x - cx, v.y - cy, ph - L.BLOW)); }

  if (inView(L.HOLE.x, L.HOLE.y, cx, cy, 100)) add(L.HOLE.y - 30, () => { const u = ws.knock ? 1 : 0; stamp(ctx, HOLE_ART(u), L.HOLE.x + 4, L.HOLE.y + 24, cx, cy); if (u) stamp(ctx, P.person('hatch', flo(t / 9) % 4), L.HOLE.x + 4, L.HOLE.y + 12, cx, cy, 3); });
  if (ws.step < 6 && inView(9290, 5600, cx, cy, 100)) add(5640, () => stamp(ctx, BAR(), 9290, 5664, cx, cy));

  if (inView(L.LIGHT.x, 5600, cx, cy, 460)) lighthouse(ctx, ws, cx, cy, t, add);
  if (!ws.won) add(5490, () => string(ctx, cx, cy, t)); S.shoals(ctx, cx, cy, t, viewer, add); Fo.draw(ctx, ws, cx, cy, t, add);
  if (ws.won && inView(L.LIGHT.x - 200, 5700, cx, cy, 700)) add(5560, () => Bs.chin(ctx, cx, cy, t, ws));
  return out;
}

const HOLE_ART = open => picture(`fathom:hole${open}`, 26, 22, () => { poly([[2, 21], [2, 8], [7, 2], [19, 2], [24, 8], [24, 21]], '#2a4b70', (x, y, c) => (y % 5 === 0 ? tone(c, -0.3) : c)); rect(6, 6, 14, 14, open ? '#0e253c' : '#0a1527'); if (!open) { rect(6, 6, 14, 14, '#273e6c'); for (let x = 6; x < 20; x += 4) rect(x, 6, 1, 14, '#192944'); rect(16, 12, 2, 2, '#f0b840'); } });
const BAR = () => picture('fathom:bar', 26, 34, () => { rect(2, 4, 4, 30, '#1a2d47'); rect(3, 5, 2, 28, '#4471c9'); rect(20, 4, 4, 30, '#1a2d47'); rect(21, 5, 2, 28, '#4471c9'); for (const y of [9, 20]) { rect(0, y, 26, 5, '#1a2d47'); rect(1, y + 1, 24, 3, '#8c6ae6'); for (let x = 3; x < 24; x += 8) rect(x, y + 1, 4, 3, '#4e7bd4'); } });
/** The puff of a chimney: first a few bubbles, then a leaning column. */
function burst(ctx, x, y, u) { const n = u < 0 ? 6 : 46; for (let i = 0; i < n; i++) { const h = ((i * 61) % 100) / 100, k = u < 0 ? ((i * 17 + u + 60) % 30) / 30 * 44 : h * 250 * Math.min(1, (u + 4) / 12), w = u < 0 ? 8 : (i % 3 + 1) * 4, X = snap(x + ((i * 37) % 9 - 4) * (3 + k * 0.045) + Math.sin(k / 26 + u / 5) * 6), Y = snap(y - k - 6); if (u > 14 && h < (u - 14) / 12) continue; ctx.fillStyle = ['#ffe8b0', '#dff4ff', '#a8dcff', '#ff9a4a'][i % 4]; ctx.fillRect(X, Y, w, w); if (w > 8) { ctx.fillStyle = i % 4 === 3 ? '#ffe8b0' : '#6cb0ec'; ctx.fillRect(X + 4, Y + 4, 4, 4); } } }

/** The light at the end: a tower, as far as anybody knows. */
export const ghost = { x: 0 };
function lighthouse(ctx, ws, cx, cy, t, add) {
  const { x, y } = L.LIGHT, sh = ws.show; if (ws.won) { add(y + 4, () => { under(ctx, x, y, 230, cx, cy); S.glow(ctx, x - cx, y - 330 - cy, 74, [255, 190, 90], 0.22); stamp(ctx, beacon(flo(t / 20) % 2), x, y + 8, cx, cy); }); return; }
  const u = sh?.k === 'open' ? Math.min(1, sh.t / (sh.quick ? 60 : 170)) : 0, lean = u > 0.55 ? snap((u - 0.55) * -190) : snap(Math.sin(t / 130) * 5), shake = u ? (flo(t / 3) % 2) * 4 : 0; if (u) Bs.jaws(ctx, cx, cy, u, t, add);
  add(y, () => { under(ctx, x, y, 230, cx, cy); S.glow(ctx, x + lean - cx, y - 470 - cy, 90, [255, 170, 80], 0.2); const p = lure(flo(t / 16) % 2), h = p.height, X = snap(x - p.width * 2) - cx + shake, Y = snap(y - h * 4 + 8) - cy; ctx.imageSmoothingEnabled = false; for (let k = 0; k < h; k += 7) { const off = snap(lean * ((h - k) / h) ** 2), dip = u > 0.55 ? snap((u - 0.55) * 150 * ((h - k) / h) ** 2) : 0; ctx.drawImage(p, 0, k, p.width, 7, X + off, Y + k * 4 + dip, p.width * 4, 28); } });
}

// ---- over the top: dark, beam, words
const lampR = ws => (ws.fire ? 28 : 20);
function shade(g, ws, px, py, clock, p, state) {
  const ctx = g.ctx, c = art.camera(ws, p), cx = Math.round((c?.x ?? p.x) - 480), cy = Math.round((c?.y ?? p.y) - 320), t = ws.t ?? clock, X = p.x - cx, Y = p.y - cy; sound(ws, p); if (p.fa?.mouth || cx > 18000 && cy > 6800) { Sw.rising(ctx, ws, cx, cy); Bs.over(g, ws, p, cx, cy, t); for (const o of Object.values(state?.players ?? {})) if (o.fa?.mouth && self(o) && !o.deep) Sw.again(ctx, ws, o, Math.round(o.x - cx), Math.round(o.y - cy)); return; } overhead(ctx, ws, state, cx, cy); if (cx > 15600) return Rm.over(g, ws, p, cx, cy, t);
  const plain = cx + 480 > 9700 ? Math.min(1, (cx + 480 - 9700) / 900) : 0, wood = F.dimAt(ws, p) ? 1 : 0, f = p.fa ?? {}; shade.wood = (shade.wood ?? 0) + Math.sign(wood - (shade.wood ?? 0)) * Math.min(0.04, Math.abs(wood - (shade.wood ?? 0)));
  const dawn = ws.show?.k === 'home' ? 1 - flo(Math.max(0, Math.min(1, (ws.show.t - 170) / 190)) * 8) / 8 : 0;
  if (plain && (!ws.won || dawn > 0) || ws.show?.k === 'light') { const lights = [[X, Y + 6, lampR(ws)]]; if (!ws.won) for (const w of F.walkers(ws)) if (inView(w.x, w.y, cx, cy, 60)) lights.push([w.x - cx, w.y - 40 - cy, 13, 0.6, [214, 226, 236]]); if (inView(L.LIGHT.x, 5130, cx, cy, 460)) lights.push([L.LIGHT.x - cx, 5140 - cy, 118, 0.5, [255, 190, 110]], [L.LIGHT.x - cx, 5130 - cy, 62, 1, [255, 232, 180]], [L.LIGHT.x - cx, 5560 - cy, 46, 0.7, [255, 214, 150]]); const on = F.lightOn(ws) || ws.show?.k === 'light', w = on ? S.wedge(ws, cx, cy) : null; S.dark(ctx, ws.show?.k === 'light' ? 1 : dawn || plain, lights, cx, cy, w); if (w) S.showWedge(ctx, w, cx, cy, 0.12); }
  else if (shade.wood > 0.02) { const lights = [[X, Y - 6, 17, 1, [206, 226, 255]]], s = ws.glim; if (ws.step === 3 && s?.x) { const r = Math.round((14 + 34 * s.glow) / 2) * 2; lights.push([s.x - cx, s.y - 24 - cy, r, 1, [214, 255, 240]]); } lights.push(...Tn.budLights(cx, cy, t)); if (inView(L.GLADE[0], L.GLADE[1], cx, cy, 400)) lights.push([8010 - cx, 1300 - cy, 56]); S.dark(ctx, shade.wood, lights, cx, cy, null, [84, 112, 188]); if (ws.step === 3 && s?.x) S.glow(ctx, s.x - cx, s.y - 24 - cy, Math.round((14 + 34 * s.glow) / 2) * 2, [150, 255, 230], 0.12 * s.glow); }
  if (!plain && !wood) Tn.beam(ctx, ws, cx, cy, t); S.depth(ctx, 1); S.specks(ctx, cx, cy, t); if (!ws.show) Fo.over(g, ws, p, cx, cy, t); Tn.words(g, ws, p, cx, cy, t);
  if (ws.show) return shows(g, ws, cx, cy, t);
  if (f.lure) pulled(ctx, g, ws, p, X, Y, t); if (f.dark > 60) { const k = Math.min(1, (f.dark - 60) / 150); ctx.fillStyle = `rgba(6,12,24,${flo(k * 5) / 6})`; ctx.fillRect(0, 0, 960, 640); }
  if (f.warp) curtain(ctx, f.warp.t < 14 ? f.warp.t / 14 : (28 - f.warp.t) / 14); if (ws.step === 4 && !ws.fire && f.work) bar(ctx, X, Y - 60, f.work / 60, '#ff9a4a');
  if (ws.step === 0 && ws.ollo?.sh) bar(ctx, ws.ollo.x - cx, 5590 - cy, ws.ollo.sh / F.WAKE, '#dcf0ff');
}
const bar = (ctx, x, y, k, col) => { const X = snap(x) - 36, Y = snap(y); ctx.fillStyle = '#101428'; ctx.fillRect(X - 4, Y - 4, 80, 16); ctx.fillStyle = '#1c3a78'; ctx.fillRect(X, Y, 72, 8); ctx.fillStyle = col; ctx.fillRect(X, Y, snap(72 * Math.min(1, k)), 8); };
/** A shutter of square steps, k closed. */
export function curtain(ctx, k) { ctx.fillStyle = '#0a1020'; for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i++) if (((i * 7 + j * 13) % 17) / 17 < k * 1.1) ctx.fillRect(i * 40, j * 40, 40, 40); }
function pulled(ctx, g, ws, p, x, y, t) { const k = Math.min(1, p.fa.lure / 200), w = S.dawn(), off = snap((1 - k) * 200); ctx.globalAlpha = 0.55 + flo(k * 4) * 0.1; ctx.imageSmoothingEnabled = false; ctx.drawImage(w, off + (flo(t / 6) % 2) * 4, 0, 960, 640); ctx.globalAlpha = 1; for (let i = 0; i < 6; i++) { ctx.fillStyle = '#f0b840'; ctx.fillRect(snap(x + 30 + i * 22 + (t * 2) % 22), snap(y + 8), 12, 4); } bar(ctx, x, y - 64, (p.fa.tug ?? 0) / F.HARD, '#ffd070'); const s = 'HOLD LEFT!'; g.shadowed(s, snap(x) - 60, snap(y) - 96, 2, '#ffe08a'); }

function shows(g, ws, cx, cy, t) { const s = ws.show, ctx = g.ctx, bars = n => { ctx.fillStyle = '#080c18'; ctx.fillRect(0, 0, 960, n); ctx.fillRect(0, 640 - n, 960, n); }, words = (x, a, b, y = 580) => { if (s.t > a && s.t < b) g.shadowed(x, 480 - x.length * 6, y - 4, 2, '#ffe9b8'); };
  if (s.k === 'look') { bars(56); if (s.t < 16) curtain(ctx, 1 - s.t / 16); if (s.t > 154) curtain(ctx, (s.t - 154) / 16); words(s.words[0], 18, s.words[1] ? 84 : 150, 600); if (s.words[1]) words(s.words[1], 88, 150, 600); }
  else if (s.k === 'light') { bars(56); if (s.t < 20) curtain(ctx, 1 - s.t / 20); if (s.t > 310) curtain(ctx, (s.t - 310) / 20); words('THE LIGHT.', 50, 140, 600); words('EVERYBODY WHO SEES IT THINKS OF HOME.', 160, 300, 600); }
  else if (s.k === 'open') { bars(s.quick ? 28 : 56); Bs.swallow(ctx, s, cx, cy); if (!s.quick) { words('IT STOPS TURNING.', 14, 70, 600); words('IT BENDS DOWN TO LOOK AT YOU.', 90, 190, 600); } }
  else if (s.k === 'home') { bars(56); if (s.t < 24) curtain(ctx, 1 - s.t / 24); if (s.t > 396) curtain(ctx, (s.t - 396) / 24); words('THE MOUTH SHUTS, VERY GENTLY.', 40, 150, 600); words('EVERYBODY COMES OUT.', 190, 380, 600); } }

// ---- a few sounds of its own
const heard = { rung: 0, ch: '', gate: 0, spat: 0, vent: -1, show: '', cut: 0, st: '' };
const tone5 = [196, 246.9, 293.7, 392, 493.9], ring = i => voiced(`fathom bell ${i}`, rate => { const n = Math.floor(rate * 1.1), a = new Float32Array(n), f = tone5[i]; for (let k = 0; k < n; k++) { const s = k / rate, e = Math.exp(-s * 3.4); a[k] = (Math.sin(6.283 * f * s) + 0.45 * Math.sin(6.283 * f * 2.76 * s) * Math.exp(-s * 5) + 0.2 * Math.sin(6.283 * f * 5.4 * s) * Math.exp(-s * 9)) * e * 0.4; } return a; }, 0.5);
function sound(ws, p) {
  try { if (ws.rung && ws.rung[2] !== heard.rung) { heard.rung = ws.rung[2]; ring(ws.rung[0]); } const c = ws.choir, k = c?.st === 'show' && c.t >= 0 ? `${c.round}${c.i}${c.wrong}` : ''; if (k && k !== heard.ch) ring(F.TUNES[c.round][c.i]); heard.ch = k;
    if (ws.turned && ws.turned[1] !== heard.gate) { heard.gate = ws.turned[1]; sfx('swing'); } if (ws.spat && ws.spat[0] !== heard.spat) { heard.spat = ws.spat[0]; sfx('eat'); } if (ws.show?.k !== heard.show) { heard.show = ws.show?.k; if (heard.show === 'light') sfx('glint'); if (heard.show === 'open') sfx('horn'); if (heard.show === 'home') sfx('victory'); }
    const f = ws.fight, st = f && p.fa?.mouth ? f.st : ''; if (st !== heard.st) { heard.st = st; if (st === 'aim') sfx('warn'); if (st === 'snap') sfx('slam'); if (st === 'breath') sfx('reel'); if (st === 'sweep') sfx('glint'); if (st === 'close') sfx('close'); } const n = f ? f.cuts.filter(Boolean).length : 0; if (n > heard.cut) sfx('bosshit'); heard.cut = n;
    for (const v of L.VENTS) if ((ws.t + v.ph) % L.BEAT === L.BLOW && heard.vent !== ws.t && Math.hypot(p.x - v.x, p.y - v.y) < 500) { heard.vent = ws.t; sfx('launch'); } } catch { /* no sound here */ }
}

// ---- you: the astronaut that walks is not shown here (it is drawn into nothing); a swimmer is, over nearly everything
let hid = null;
const self = o => !o.bot && !o.fly && !o.worn && !o.floatY && !o.hold_ && !(o.hover?.on && o.hover.size !== 3), above = o => !o.fa?.mouth && !L.inForest(o.x, o.y);
/** At the start your shadow reaches back over Ollo. */
function olloShade(g, o, x, y, ws) { if (ws.step !== 0 || !ws.ollo || o.x < ws.ollo.x + 8 || o.x > ws.ollo.x + 240) return; g.ctx.fillStyle = SH; const X = snap(x), Y = snap(y + 30), n = Math.min(150, o.x - ws.ollo.x + 34); g.ctx.fillRect(X - n, Y - 8, n, 4); g.ctx.fillRect(X - n - 8, Y - 4, n + 12, 8); g.ctx.fillRect(X - n, Y + 4, n, 4); }
const hide = (g, o) => { if (!self(o)) return; const c = g.ctx; c.save(); c.beginPath(); c.rect(-9999, -9999, 1, 1); c.clip(); hid = c; };
function swims(ctx, ws, o, x, y) {
  const [X, Y] = Sw.swimmer(ctx, ws, o, x, y); if (o.fa?.mouth) return Bs.carry(ctx, ws, o, X, Y);
  if (o.fa?.shell != null) Rm.held(ctx, o.fa.shell, X, Y); else if (ws.fire && !ws.won) { const c = P.lampling(flo(ws.t / 9) % 2), s = o.face === 'left' ? -1 : 1; ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(X + s * 18) - 10, Math.round(Y + 2), c.width * 3, c.height * 3); }
}
/** Everybody who swims above the roofs, on top of what stands, and all the bubbles. */
function overhead(ctx, ws, state, cx, cy) { if (cx < 15600) { Fl.streams(ctx, ws, cx, cy, ws.t ?? 0); Tn.cargo(ctx, ws, cx, cy, ws.t ?? 0, S.glow); } for (const o of Object.values(state?.players ?? {})) if (o.area === 'planet' && !o.deep && self(o) && above(o) && o.x > cx - 200 && o.x < cx + 1160 && o.y > cy - 200 && o.y < cy + 900) S.glow(ctx, o.x - cx, o.y - (o.lift ?? 0) - cy, 22, [190, 224, 255], 0.2), (o.jar && (ctx.globalAlpha = o.jar.late && (ws.t ?? 0) % 10 < 5 ? 0.7 : 0.3), swims(ctx, ws, o, Math.round(o.x - cx), Math.round(o.y - cy)), ctx.globalAlpha = 1); Sw.rising(ctx, ws, cx, cy); }

export const artFathom = {
  paint, standing, shade,
  under(g, o, x, y, ws) { if (!(o.fa?.mouth || o.x > 16000)) olloShade(g, o, x, y, ws); hide(g, o); },

  over(g, o, x, y, ws) { if (hid) { hid.restore(); hid = null; if (!above(o)) swims(g.ctx, ws, o, x, y); } else if (o.fa?.mouth) Bs.carry(g.ctx, ws, o, x, y); },
  riding: (ws, o) => !!o.hop,
  camera(ws, p) {
    if (p.fa?.mouth) return Bs.view(ws); const s = ws.show, room = p.x > 16000 && p.y < 6000 && (!s || s.k === 'open') ? R.roomAt(p.x, p.y) : null; if (room) return Rm.middle(room); if (!s) return null; if (s.k === 'look') return { x: Math.max(480, s.at[0]), y: Math.max(320, s.at[1]) }; if (s.k === 'light') return { x: 13900 + (1 - (1 - Math.min(1, s.t / 260)) ** 2) * 860, y: 5344 }; if (s.k === 'open') { const c = v => Math.max(0, Math.min(1, v)), up = s.quick ? 0 : c((s.t - 85) / 50) - c((s.t - 225) / 45); return p.fa?.pulled ? { x: L.LIGHT.x - 60 - up * 40, y: Math.round(5470 - up * 135) } : null; } const u = Math.max(0, Math.min(1, (s.t - 150) / 70)); return { x: L.LIGHT.x - 340 + u * 90, y: 5740 - u * 250 };
  },
  hud(g, ws) { return Bs.hud?.(g, ws); },
};
const art = artFathom;
void HOUSE_KINDS; void dot;
