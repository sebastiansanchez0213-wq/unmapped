// How Corona looks: puts together the ground (coronaground.js), what grows (coronaplants.js), the big things
// (coronagiants.js) and the living (coronalifeart.js), and draws the deep and the veinstrider's map.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as M from '../sim/coronamap.js';
import { snailIn, SNAIL_CELL } from '../sim/herd.js';
import * as C from '../sim/corona.js';
import { rgb } from './g.js';
import * as life from './coronalifeart.js';
import { apart } from './apart.js';
import { stamp } from './dots.js';
import { ground, ahead, windows, beat, beating } from './coronaground.js';
import { growth, pulse, shade, lit } from './coronaplants.js';
import { giant, SHADE } from './coronagiants.js';
import { plate, spark, swimmer } from './coronabeasts.js';

const FOOT = 12; // the pictures have three dots of room below the foot
const tops = new WeakMap();
/** How far down the first dot of a picture is. */
function topOf(c) {
  let t = tops.get(c);
  if (t === undefined) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    t = 0;
    while (t < c.height - 1 && !d.subarray(t * c.width * 4, (t + 1) * c.width * 4).some(v => v)) t++;
    tops.set(c, t);
  }
  return t;
}
const growthImage = it => growth(it.kind, M.cell(it.x | 0, it.y | 0, 71) % 4, it.biome % 4);

// ---- creatures and things ----

const COUNTRY_RGB = [[214, 70, 70], [132, 84, 190], [226, 164, 156], [150, 146, 76], [230, 170, 90]]; // on the map
const SEGMENT = 44, PLATES = 20;

/** A veinstrider from head to tail: at(d) gives [x, y, heading] that far behind the head. */
function worm(g, at, hue, camX, camY, head = true) {
  for (let k = PLATES - 1; k >= (head ? 0 : 1); k--) {
    const [x, y, a] = at(k * SEGMENT);
    if (x - camX < -90 || x - camX > VIEW_W + 90 || y - camY < -90 || y - camY > VIEW_H + 90) continue;
    stamp(g.ctx, plate(k === 0 ? 0 : k === PLATES - 1 ? 2 : 1, a, hue % 4, (Math.floor(last.clock / 5) + k) % 2), x, y + 78, camX, camY, 3);
  }
}/** A veinstrider with its head at route distance d: it takes the colour of the country it is heading for. */
function strider(g, r, d, camX, camY) {
  const [hx, hy] = C.onRoute(r, d);
  if (hx < camX - 1100 || hx > camX + VIEW_W + 1100 || hy < camY - 1100 || hy > camY + VIEW_H + 1100) return;
  const [nx, ny] = C.onRoute(r, d + 900);
  worm(g, back => C.onRoute(r, d - back), M.biome(nx, ny), camX, camY);
}

function snails(ws, camX, camY, viewer, clock, put, ctx) {
  const S = SNAIL_CELL;
  for (let gy = Math.floor((camY - 60) / S); gy <= Math.floor((camY + VIEW_H + 60) / S); gy++) {
    for (let gx = Math.floor((camX - 60) / S); gx <= Math.floor((camX + VIEW_W + 60) / S); gx++) {
      const s = snailIn(gx, gy);
      if (!s) continue;
      const h = s.h, cut = ws.snails?.[s.key], wx = s.x + Math.sin(clock * 0.003 + h) * 30;
      // lub-dub, on its own heartbeat (faster when you are close)
      const near = !cut && viewer && Math.hypot(viewer.x - wx, viewer.y - s.y) < 150, period = near ? 60 : 120, at = (clock + h % period) % period;
      put(s.y, wx, 40, 60, `snail ${s.key}`, () => life.snail(ctx, wx, s.y, camX, camY, at < 12 || (at > 18 && at < 26), Math.cos(clock * 0.003 + h) < 0, !!cut));
    }
  }
}

const PACE = [14, 22, 7, 16];
/** One of the things in the blood, its middle at (x, y) on the screen. */
function beast(g, type, x, y, left, clock, camX, camY) {
  const c = swimmer(type, Math.floor(clock / PACE[type]) % 2);
  stamp(g.ctx, c, x + camX, y + camY + c.height * 1.5, camX, camY, 3, left);
}
// the glittering marker over a growth that holds a piece you still need (CoronaLife.Glint)
const STAR = [[5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [5, 7], [2, 4], [3, 4], [4, 4], [6, 4], [7, 4], [8, 4], [4, 3], [6, 3], [4, 5], [6, 5]];
const HEADING = [[204, 68, 86], [89, 34, 62], [209, 148, 173], [89, 34, 47]];
function glint(g, piece, x, y, clock) {
  const b = Math.floor(clock / 8) % 2, B = 3, left = Math.round(x - 16), top = Math.round(y - 22);
  const cc = HEADING[piece].map((v, k) => Math.trunc((v + [255, 235, 235][k] * 4) / 5));
  const box = (px, py, w, h) => g.fill(left + px, top + py, w, h);
  g.color(20, 4, 10);
  for (const [px, py] of STAR) box((px - 1) * B, (py - 1 - b) * B + B, B * 3, B * 3);
  g.color(...cc);
  for (const [px, py] of STAR) box(px * B, (py - b) * B + B, B, B);
  g.color(255, 250, 240);
  box(5 * B, (4 - b) * B + B, B, B);
  if (b === 0) { box(5 * B, 2 * B, B, B); box(8 * B, 5 * B, B, B); }
  g.color(20, 4, 10);
  for (let k = 0; k < 3; k++) box((4 - k) * B - 2 + k * B, (11 + k + b) * B - 2, (3 - k) * B + 4, B + 4);
  g.color(...cc);
  for (let k = 0; k < 3; k++) box((4 + k) * B, (11 + k + b) * B, (3 - 2 * k > 0 ? 3 - 2 * k : 1) * B, B);
}
// ---- the world ----

let last = { ws: null, clock: 0, viewer: null, camX: 0, camY: 0, list: [] };
const trails = new Map();

export function paintCorona(g, ws, camX, camY, clock, viewer) {
  last = { ws, clock, viewer, camX, camY, list: [] };
  const ctx = g.ctx, smooth = ctx.imageSmoothingEnabled;
  ground(ctx, camX, camY);
  ahead(camX, camY);

  if (camY > C.DY - 2000) { // the deep
    for (const m of M.mouths) { // light from the way up
      const x = m[0] - camX, y = m[1] + C.DY - camY;
      if (x < -150 || y < -150 || x > VIEW_W + 150 || y > VIEW_H + 150) continue;
      life.wayUp(ctx, x + camX, y + camY, camX, camY);
      g.label('E  SWIM UP', x, y - 70, 1, '#fff');
    }
    life.cells(g, camX, camY, clock);
    if (!ws.core) apart('pacemaker', () => { const on = Math.sin(clock * 0.09) > 0.3; life.wayUp(ctx, C.PACEMAKER[0], C.PACEMAKER[1] + C.DY, camX, camY, on ? 1.25 : 1, '255,206,130'); stamp(ctx, spark(on ? 1 : 0), C.PACEMAKER[0], C.PACEMAKER[1] + C.DY + 72, camX, camY); });
    life.deepPlants(g, camX, camY);
    ws.beasts.forEach(([type, bx, by], i) => apart(`blood ${i}`, () => beast(g, type, bx - camX, by + C.DY - camY, !!viewer && viewer.x < bx, clock, camX, camY)));
    ctx.imageSmoothingEnabled = smooth;
    return;
  }

  windows(ctx, camX, camY, clock);
  beat(ctx, camX, camY, clock);
  for (const m of M.mouths) {
    const x = m[0] - camX, y = m[1] - camY;
    if (x < -150 || y < -150 || x > VIEW_W + 150 || y > VIEW_H + 150) continue;
    g.label(m[2] === 0 ? 'E  DOWN THE ARTERY' : 'E  DOWN THE VEIN', x, y - 150, 1, '#fff');
  }

  // everything that stands: its foot, middle, half its width and its height; drawn back to front, the shadows first
  const list = last.list, glints = [], put = (y, x, w, h, id, draw) => list.push({ y, x, w, h, id, draw });
  const thing = (c, x, y, sh, id, dim = 0) => {
    if (x + c.width * 2 < camX || x - c.width * 2 > camX + VIEW_W || y + FOOT < camY || y - c.height * 4 > camY + VIEW_H) return false;
    if (sh) shade(ctx, x + 4, y + 8, sh, camX, camY);
    put(y, x, c.width * 2, c.height * 4, id, () => { const over = viewer && !viewer.layer && c.height > 22 && viewer.y + 26 < y + FOOT && viewer.y + 26 > y + FOOT - c.height * 4 + 24 && Math.abs(viewer.x - x) < c.width * 2 - 6; if (over) ctx.globalAlpha = 0.38; stamp(ctx, dim ? lit(c, dim) : c, x, y + FOOT, camX, camY); if (over) ctx.globalAlpha = 1; }); // (you can be seen behind it)
    return true;
  };
  for (const l of C.landmarksIn(camX - 220, camY - 20, camX + VIEW_W + 220, camY + VIEW_H + 480)) {
    const c = giant(l);
    if (c) thing(c, l.x, l.y, SHADE[l.k], `land ${l.x},${l.y}`, beating(l.x, l.y, clock) ? 0.1 : 0);
  }
  for (const p of life.plantsIn(camX, camY)) thing(p.image, p.x, p.y, p.wide, `plant ${p.x},${p.y}`);
  for (const what of [2, 1, 0]) {
    for (const it of C.growthsIn(ws.up, what, camX - 120, camY - 40, camX + VIEW_W + 120, camY + VIEW_H + 280)) {
      const spent = ws.cut[it.key] > clock, image = growthImage(it);
      if (!thing(image, it.x, it.y, [26, 18, 0][what], `growth ${it.key}`, spent ? -0.45 : beating(it.x, it.y, clock) ? 0.12 : 0)) continue;
      if (what === 0 && !ws.armor && it.kind < 4 && !ws.piece[it.kind] && !spent) glints.push([it.kind, it.x, it.y + FOOT - (image.height - topOf(image)) * 4 - 26]);
    }
  }
  for (const t of C.trees(ws.up)) {
    if (t[0] < camX - 110 || t[0] > camX + VIEW_W + 110 || t[1] < camY - 20 || t[1] > camY + VIEW_H + 240) continue;
    thing(pulse(3 - (ws.picked[t[3]]?.[0] ?? 0), (clock + t[3] * 7) % 60 < 12 ? 1 : 0, t[2] % 4, t[3] & 1), t[0], t[1], 22, `tree ${t[3]}`);
  }
  life.animals(g, camX, camY, ws.herd ?? [], put, clock);
  snails(ws, camX, camY, viewer, clock, put, ctx);
  C.striderHeads(clock).forEach(([r, d], i) => {
    const [hx, hy] = C.onRoute(r, d);
    if (hx > camX - 1100 && hx < camX + VIEW_W + 1100 && hy > camY - 1100 && hy < camY + VIEW_H + 1100) put(hy + 100, 0, 0, 0, `strider ${i}`, () => strider(g, r, d, camX, camY));
  });
  if (viewer?.call?.here) put(viewer.call.y + 100, 0, 0, 0, 'strider here', () => strider(g, viewer.call.r, viewer.call.d, camX, camY));
  list.sort((a, b) => a.y - b.y);
  for (const s of list) apart(s.id, s.draw);
  for (const [kind, x, y] of glints) glint(g, kind, x - camX, y - camY, clock); // over the pieces still needed
  ctx.imageSmoothingEnabled = smooth;
}

/** Under each of the crew: the veinstrider they are riding, trailing the way it came. */
export function underCorona(g, o, x, y) {
  if (!o.vride) { trails.delete(o.id); return; }
  let trail = trails.get(o.id);
  if (!trail || Math.hypot(trail[0][0] - o.x, trail[0][1] - o.y) > 100) trails.set(o.id, trail = [[o.x, o.y]]);
  if (Math.hypot(trail[0][0] - o.x, trail[0][1] - o.y) >= 4) trail.unshift([o.x, o.y]);
  if (trail.length > 240) trail.length = 240;
  const camX = o.x - x, camY = o.y - y;
  worm(g, back => {
    let left = back;
    for (let i = 1; i < trail.length; i++) {
      const [ax, ay] = trail[i - 1], [bx, by] = trail[i], d = Math.hypot(ax - bx, ay - by);
      if (left <= d) return [ax + (bx - ax) * left / d, ay + (by - ay) * left / d, Math.atan2(ay - by, ax - bx)];
      left -= d;
    }
    const [ex, ey] = trail[trail.length - 1];
    return [ex - left, ey, 0];
  }, M.biome(o.x, o.y), camX, camY);
}

/** After each of the crew: whatever stands in front of them once more, and their platelet swarm. */
export function overCorona(g, o, x, y, ws) {
  if (!o.coronaDeep && !o.vride) {
    const near = last.list.filter(s => s.h && s.y > o.y + 6 && Math.abs(s.x - o.x) < s.w + 34 && s.y - s.h < o.y + 34);
    if (near.length) {
      const c = g.ctx;
      c.save();
      c.beginPath();
      c.rect(x - 34, y - 60, 68, 96);
      c.clip();
      for (const s of near) s.draw();
      c.restore();
    }
  }
  if (ws.armor) life.swarm(g, o, x, y, last.clock);
}

// ---- the veinstrider's map ----

const MAP_W = 780, MAP_H = 520, MAP_X = (VIEW_W - MAP_W) / 2, MAP_Y = (VIEW_H - MAP_H) / 2;
let mapOpen = false, mapPicture = null;
function picture() {
  if (mapPicture) return mapPicture;
  mapPicture = document.createElement('canvas');
  mapPicture.width = MAP_W;
  mapPicture.height = MAP_H;
  const m = mapPicture.getContext('2d');
  for (let y = 0; y < MAP_H; y += 4) {
    for (let x = 0; x < MAP_W; x += 4) {
      m.fillStyle = rgb(...COUNTRY_RGB[M.biome((x + 2) * M.MW / MAP_W, (y + 2) * M.MH / MAP_H)].map(v => v * 0.55));
      m.fillRect(x, y, 4, 4);
    }
  }
  m.strokeStyle = 'rgb(200,150,220)';
  m.lineWidth = 2;
  for (const route of M.routes) {
    m.beginPath();
    route.forEach(([x, y], k) => (k === 0 ? m.moveTo(x * MAP_W / M.MW, y * MAP_H / M.MH) : m.lineTo(x * MAP_W / M.MW, y * MAP_H / M.MH)));
    m.stroke();
  }
  return mapPicture;
}

export const mapUp = () => mapOpen;

export function inputCorona({ input, player, commands, busy }) {
  if (!player.vride) { mapOpen = false; return; }
  if (!busy && input.pressed.has('m')) mapOpen = !mapOpen;
  else if (input.pressed.has('escape')) mapOpen = false;
  if (!mapOpen) return;
  for (const c of input.clicks) {
    if (c.x < MAP_X || c.y < MAP_Y || c.x > MAP_X + MAP_W || c.y > MAP_Y + MAP_H) continue;
    commands.push({ type: 'rideTo', x: Math.round((c.x - MAP_X) * M.MW / MAP_W), y: Math.round((c.y - MAP_Y) * M.MH / MAP_H) });
    mapOpen = false;
  }
}

export function hudCorona(g, ws) {
  const v = last.viewer;
  if (!mapOpen || !v) return;
  g.color(20, 0, 6, 220);
  g.fill(MAP_X - 8, MAP_Y - 28, MAP_W + 16, MAP_H + 36);
  g.image(picture(), MAP_X, MAP_Y);
  g.label('CLICK WHERE TO GO   (M CLOSES)', VIEW_W / 2, MAP_Y - 20, 2, '#fff');
  const dot = (x, y, colour, name) => {
    const px = MAP_X + x * MAP_W / M.MW, py = MAP_Y + y * MAP_H / M.MH;
    g.color(...colour);
    g.fill(px - 4, py - 4, 9, 9);
    if (name) g.label(name, px, py - 16, 1, '#fff');
  };
  for (const m of M.mouths) dot(m[0], m[1], [20, 0, 4]);
  dot(C.corona.pad.x, C.corona.pad.y, [255, 214, 90], 'ROCKET');
  if (!v.coronaDeep) dot(v.x, v.y, [255, 255, 255], 'YOU');
}
