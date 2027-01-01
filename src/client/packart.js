// The pack, the analysis bay and the rocket detector: one ship's console look, in the game's own square lettering.
// Each draws in its panel's own coordinates. The clicks are here too, so that a button and its picture stay together.

import * as P from '../sim/primer.js';
import { itemName, itemText, bagLimit, kinds, LAB } from '../sim/bag.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

export const SIZES = { bag: [640, 408], lab: [640, 420], detector: [360, 330] };

const nameOf = t => (P.isTool(t) ? P.TOOL_NAME[t] : itemName(t));
const many = (p, t) => p.bag.filter(q => q === t).length;
const inBox = (x, y, bx, by, bw, bh) => x >= bx && y >= by && x < bx + bw && y < by + bh;
const mmss = ticks => { const s = Math.ceil(ticks / 50); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fill = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

const HULL = '#161d34', DEEP = '#0b0f1e', EDGE = '#04050b', LIT = '#6d7fb4', DIM = '#2a3358', PALE = '#dbe6ff', FAINT = '#7b89b8';
const AMBER = '#ffb84a', CYAN = '#6fe3ff', GREEN = '#7dff9e', RED = '#ff6a4e';

/** The casing: cut corners, a lit top edge, rivets, a title strip with a lamp. */
function hull(ctx, W, H, title, accent, tick) {
  fill(ctx, EDGE, 8, -4, W - 16, H + 8); fill(ctx, EDGE, -4, 8, W + 8, H - 16); fill(ctx, EDGE, 2, 2, W - 4, H - 4);
  fill(ctx, HULL, 10, 0, W - 20, H); fill(ctx, HULL, 0, 10, W, H - 20); fill(ctx, HULL, 5, 5, W - 10, H - 10);
  fill(ctx, LIT, 10, 0, W - 20, 3); fill(ctx, LIT, 0, 10, 3, H - 20); fill(ctx, DIM, 10, H - 3, W - 20, 3); fill(ctx, DIM, W - 3, 10, 3, H - 20);
  fill(ctx, DEEP, 6, 5, W - 12, 31); fill(ctx, accent, 6, 36, W - 12, 2);
  const vx = Math.max(46 + textWidth(title, 3), W - 210);
  for (let x = vx; x < vx + 30; x += 8) fill(ctx, accent, x, 14, 4, 12); // vents, clear of the name
  for (const [x, y] of [[6, H - 12], [W - 12, H - 12]]) { fill(ctx, EDGE, x, y, 6, 6); fill(ctx, LIT, x, y, 4, 4); }
  fill(ctx, Math.floor(tick / 22) % 2 ? accent : DIM, 14, 15, 8, 8);
  drawText(ctx, title, 30, 11, 3, PALE);
}

/** A recess: dark, shaded from above, lit from below. */
function well(ctx, x, y, w, h, back = DEEP) {
  fill(ctx, EDGE, x, y, w, h); fill(ctx, back, x + 2, y + 2, w - 4, h - 4);
  fill(ctx, DIM, x + 2, y + h - 3, w - 4, 2); fill(ctx, DIM, x + w - 3, y + 2, 2, h - 4);
}

/** A raised key. */
function key(ctx, x, y, w, h, label, tone, on = true, scale = 1) {
  fill(ctx, EDGE, x, y, w, h);
  fill(ctx, on ? tone : '#2b3152', x + 2, y + 2, w - 4, h - 6);
  fill(ctx, 'rgba(255,255,255,0.35)', x + 2, y + 2, w - 4, 3);
  fill(ctx, 'rgba(0,0,0,0.4)', x + 2, y + h - 6, w - 4, 4);
  drawText(ctx, label, x + Math.round((w - textWidth(label, scale)) / 2), y + Math.round((h - 4 - 7 * scale) / 2), scale, on ? '#fff' : FAINT);
}

/** Words wrapped to a width; returns the height used. */
function words(ctx, text, x, y, wide, color, scale = 1, most = 99) {
  const lines = [''];
  for (const word of String(text).split(' ')) {
    const now = lines[lines.length - 1], next = now ? `${now} ${word}` : word;
    if (now && textWidth(next, scale) > wide) lines.push(word); else lines[lines.length - 1] = next;
  }
  lines.slice(0, most).forEach((line, i) => drawText(ctx, line, x, y + i * (scale * 7 + 5), scale, color));
  return Math.min(most, lines.length) * (scale * 7 + 5);
}

/** A place for a thing. */
function cell(ctx, x, y, s, on, tone = AMBER) {
  well(ctx, x, y, s, s, '#1d2746');
  if (on) for (const [cx, cy, dx, dy] of [[x - 2, y - 2, 1, 1], [x + s + 2, y - 2, -1, 1], [x - 2, y + s + 2, 1, -1], [x + s + 2, y + s + 2, -1, -1]]) {
    fill(ctx, tone, Math.min(cx, cx + dx * 12), Math.min(cy, cy + dy * 3), 12, 3); fill(ctx, tone, Math.min(cx, cx + dx * 3), Math.min(cy, cy + dy * 12), 3, 12);
  }
}

/** What all the finds have earned. */
function rewards(ctx, p, x, y, w) {
  const n = p.known.length, next = LAB.find(([at]) => n < at), most = LAB[LAB.length - 1][0];
  drawText(ctx, `FINDS ANALYSED: ${n}`, x, y, 1, PALE);
  const word = next ? `AT ${next[0]}: ${next[2]}` : 'EVERY REWARD EARNED';
  drawText(ctx, word, x + w - textWidth(word, 1), y, 1, AMBER);
  well(ctx, x, y + 12, w, 14);
  for (let i = 0; i < Math.round((w - 8) * Math.min(1, n / most)); i += 6) fill(ctx, AMBER, x + 4 + i, y + 16, 4, 6);
  for (const [at] of LAB) {
    const mx = Math.min(x + w - 4, Math.round(x + w * at / most) - 2);
    fill(ctx, n >= at ? GREEN : FAINT, mx, y + 10, 3, 18);
    drawText(ctx, String(at), mx - (at > 9 ? 5 : 2), y + 31, 1, n >= at ? GREEN : FAINT);
  }
}

/** The one shown in the bay: what was chosen, or the first that nobody knows yet. */
const shownIn = (inv, p) => { const list = kinds(p); return list.includes(inv.labPick) ? inv.labPick : list.find(t => !p.known.includes(t)) ?? list[0] ?? null; };
const BAY_CELL = n => [16 + n % 4 * 44, 64 + Math.floor(n / 4) * 44];

export const CONSOLES = {
  // ---- the pack ----
  bagDraw(ctx, p, state) {
    const [W, H] = SIZES.bag, tick = state.tick;
    hull(ctx, W, H, 'PACK', AMBER, tick);
    key(ctx, 470, 8, 124, 24, 'NOTEPAD (J)', '#3f63b0');
    key(ctx, 606, 8, 26, 24, 'X', '#a8384a');
    drawText(ctx, `TOOLS ${p.tools.length}/${P.TOOL_LIMIT}`, 16, 43, 1, FAINT);
    for (let i = 0; i < P.TOOL_LIMIT; i++) {
      const [x, y] = this.toolBox(i), t = p.tools[i];
      cell(ctx, x, y, 56, t && t === this.equipped);
      if (t) this.icon(ctx, t, x + 8, y + 8, 40);
    }
    const limit = bagLimit(p), list = kinds(p);
    this.selected = Math.max(0, Math.min(this.selected ?? 0, limit - 1));
    drawText(ctx, `BAG ${list.length}/${limit}`, 16, 140, 1, FAINT);
    for (let n = 0; n < 21; n++) {
      const [x, y] = this.bagBox(n), t = list[n];
      if (n >= limit) { well(ctx, x, y, 40, 40, '#10152a'); for (let k = 0; k < 24; k += 6) fill(ctx, DIM, x + 8 + k, y + 30 - k, 5, 5); continue; } // not earned yet
      cell(ctx, x, y, 40, n === this.selected);
      if (!t) continue;
      this.icon(ctx, t, x + 5, y + 5, 30);
      const c = many(p, t);
      if (!p.known.includes(t)) { fill(ctx, AMBER, x + 28, y + 3, 9, 11); drawText(ctx, '?', x + 30, y + 5, 1, EDGE); }
      if (c > 1) { const s = `X${c}`, w = textWidth(s, 1) + 4; fill(ctx, EDGE, x + 38 - w, y + 27, w, 11); drawText(ctx, s, x + 40 - w, y + 29, 1, '#fff'); }
    }
    const o = state.worlds?.Osseon;
    const kept = !o ? [] : [o.halves > 0 && `TIDE COINS X${o.halves / 2}`, o.rod && 'FISHING ROD', o.sieve && 'SIFTER', o.horn && 'GRAVE HORN'].filter(Boolean);
    if (kept.length) words(ctx, `ALSO: ${kept.join(', ')}`, 16, 292, 310, PALE, 1, 2);
    if (this.message) words(ctx, this.message, 16, 322, 310, AMBER, 1, 2);
    // what is picked out
    const type = list[this.selected], known = type && p.known.includes(type);
    well(ctx, 344, 44, 280, 232, '#0f1a30');
    for (let y = 48; y < 272; y += 4) fill(ctx, 'rgba(110,160,255,0.05)', 346, y, 276, 2);
    if (!type) words(ctx, 'PICK THINGS UP OUT THERE AND THEY LAND IN HERE.', 360, 62, 250, FAINT, 2);
    else {
      cell(ctx, 356, 56, 84, true);
      this.icon(ctx, type, 364, 64, 68);
      const h = words(ctx, nameOf(type), 452, 60, 164, '#fff', 2, 3);
      drawText(ctx, known ? 'ANALYSED' : 'UNKNOWN', 452, 66 + h, 1, known ? GREEN : AMBER);
      words(ctx, known ? itemText(type) : 'NOBODY KNOWS WHAT THIS IS YET. PICK YOUR ANALYSIS TOOL AND SCAN IT.', 356, 152, 258, PALE, 1, 10);
    }
    const toolSlot = p.tools.indexOf('liquiddetector');
    if (toolSlot >= 0 && p.bag.some(t => !p.known.includes(t))) { // where to go for it: the tool itself, marked
      const [x, y] = this.toolBox(toolSlot);
      if (Math.floor(tick / 20) % 2) { fill(ctx, CYAN, x, y - 6, 56, 3); fill(ctx, CYAN, x, y + 59, 56, 3); }
      drawText(ctx, 'THE ANALYSIS TOOL SCANS', 206, 72, 1, CYAN);
    }
    key(ctx, 344, 318, 88, 28, 'DROP', '#8a5a2c', !!type);
    key(ctx, 438, 318, 90, 28, 'NOTES', '#3f63b0');
    key(ctx, 534, 318, 90, 28, 'CRAFT', '#3f8a6a');
    rewards(ctx, p, 16, 358, W - 32);
  },

  bagClick(x, y, p, commands) {
    if (inBox(x, y, 606, 8, 26, 24)) { this.open(null, commands); return; }
    if (inBox(x, y, 470, 8, 124, 24)) { this.open(null, commands); this.wantNotes = true; return; }
    for (let i = 0; i < p.tools.length; i++) {
      const [bx, by] = this.toolBox(i), t = p.tools[i];
      if (!inBox(x, y, bx, by, 56, 56)) continue;
      if (t === 'bag') return;
      this.equipped = t;
      if (t === 'rocketfinder') this.open('detector', commands);
      else if (t === 'liquiddetector') { sfx('open'); this.open('lab', commands); }
      else { this.open(null, commands); this.research(0, p); }
      return;
    }
    const list = kinds(p);
    for (let n = 0; n < bagLimit(p); n++) {
      const [bx, by] = this.bagBox(n);
      if (inBox(x, y, bx, by, 40, 40)) { this.selected = n; this.message = list[n] ? '' : 'Empty place.'; }
    }
    const type = list[this.selected];
    if (type && inBox(x, y, 344, 318, 88, 28)) {
      this.message = `Dropped ${nameOf(type)}.`;
      sfx('close');
      commands.push({ type: 'drop', i: p.bag.indexOf(type) });
    } else if (inBox(x, y, 438, 318, 90, 28)) { this.open(null, commands); this.research(1, p); }
    else if (inBox(x, y, 534, 318, 90, 28)) { this.open(null, commands); this.research(2, p); }
  },

  // ---- the analysis bay: only the analysis tool opens it ----
  labDraw(ctx, p, state) {
    const [W, H] = SIZES.lab, tick = state.tick, list = kinds(p), type = shownIn(this, p), known = type && p.known.includes(type);
    const busy = p.analysing > 0, here = busy && p.analysingItem === type, done = here ? 1 - p.analysing / p.analyseOf : 0;
    hull(ctx, W, H, 'ANALYSIS BAY', CYAN, tick);
    key(ctx, 606, 8, 26, 24, 'X', '#a8384a');
    drawText(ctx, 'SPECIMENS', 16, 47, 1, FAINT);
    for (let n = 0; n < 24; n++) {
      const [x, y] = BAY_CELL(n), t = list[n];
      if (n >= bagLimit(p)) continue;
      cell(ctx, x, y, 40, !!t && t === type, CYAN);
      if (!t) continue;
      this.icon(ctx, t, x + 5, y + 5, 30);
      if (p.known.includes(t)) { fill(ctx, GREEN, x + 29, y + 6, 3, 3); fill(ctx, GREEN, x + 32, y + 3, 3, 3); fill(ctx, GREEN, x + 26, y + 3, 3, 3); }
      else { fill(ctx, AMBER, x + 28, y + 3, 9, 11); drawText(ctx, '?', x + 30, y + 5, 1, EDGE); }
    }
    // the glass chamber: a lamp above, a stand below, and the thing hanging between them
    const X = 204, Y = 46, CW = 212, CH = 284, mid = X + CW / 2;
    well(ctx, X, Y, CW, CH, '#08162a');
    for (let x = X + 22; x < X + CW - 6; x += 24) fill(ctx, 'rgba(111,227,255,0.07)', x, Y + 4, 2, CH - 8);
    for (let y = Y + 24; y < Y + CH - 6; y += 24) fill(ctx, 'rgba(111,227,255,0.07)', X + 4, y, CW - 8, 2);
    for (let j = 0; j < 46; j++) { const half = 26 + j * 1.3; fill(ctx, `rgba(111,227,255,${(here ? 0.12 : 0.05) * (1 - j / 60)})`, mid - half, Y + 30 + j * 4, half * 2, 4); }
    fill(ctx, LIT, mid - 38, Y + 8, 76, 10); fill(ctx, DIM, mid - 30, Y + 18, 60, 6); fill(ctx, here ? '#fff' : CYAN, mid - 24, Y + 24, 48, 4);
    fill(ctx, DIM, mid - 60, Y + 218, 120, 10); fill(ctx, LIT, mid - 50, Y + 210, 100, 8); fill(ctx, CYAN, mid - 40, Y + 210, 80, 3); fill(ctx, DEEP, mid - 44, Y + 228, 88, 8);
    for (const side of [-1, 1]) { fill(ctx, DIM, mid + side * 92 - 5, Y + 20, 10, 210); fill(ctx, LIT, mid + side * 92 - 5, Y + 20, 3, 210); for (let k = 0; k < 5; k++) fill(ctx, here && (Math.floor(tick / 6) + k) % 3 === 0 ? CYAN : DEEP, mid + side * 92 - 3, Y + 40 + k * 38, 6, 12); }
    if (type) {
      const bob = Math.round(Math.sin(tick * 0.05) * 5);
      fill(ctx, 'rgba(0,0,0,0.45)', mid - 34 + Math.abs(bob), Y + 196, 68 - Math.abs(bob) * 2, 6);
      this.icon(ctx, type, mid - 52, Y + 74 + bob, 104);
      if (here) { // the beam goes over it, up and down
        const s = (tick % 90) / 90, by = Y + 50 + Math.round((s < 0.5 ? s * 2 : 2 - s * 2) * 150);
        fill(ctx, 'rgba(111,227,255,0.22)', X + 14, by - 8, CW - 28, 16); fill(ctx, '#e8fcff', X + 14, by, CW - 28, 2);
        for (let i = 0; i < 14; i++) fill(ctx, CYAN, mid - 60 + rnd(i, Math.floor(tick / 4)) * 120, by - 16 + rnd(i + 9, Math.floor(tick / 4)) * 32, 3, 3);
      }
    } else words(ctx, 'NOTHING TO SCAN. BRING THINGS BACK IN YOUR BAG.', X + 24, Y + 110, CW - 48, FAINT, 2);
    well(ctx, X + 12, Y + CH - 34, CW - 24, 22);
    for (let i = 0; i < Math.round((CW - 34) * done); i += 7) fill(ctx, CYAN, X + 17 + i, Y + CH - 29, 5, 12);
    const note = here ? mmss(p.analysing) : busy ? `SCANNING ${nameOf(p.analysingItem)}` : known ? 'KNOWN' : type ? 'READY' : '';
    drawText(ctx, note, mid - Math.round(textWidth(note, 1) / 2), Y + CH - 26, 1, '#fff');
    // the readout
    well(ctx, 428, 46, 196, 234, '#0f1a30');
    for (let y = 50; y < 276; y += 4) fill(ctx, 'rgba(110,200,255,0.05)', 430, y, 192, 2);
    if (type) {
      const h = words(ctx, nameOf(type), 438, 56, 178, '#fff', 2, 3);
      drawText(ctx, known ? 'ANALYSED' : 'UNKNOWN', 438, 60 + h, 1, known ? GREEN : AMBER);
      words(ctx, known ? itemText(type) : '???  ???  ???', 438, 80 + h, 176, known ? PALE : FAINT, 1, 14);
    } else words(ctx, 'NO READING.', 438, 56, 178, FAINT, 2);
    key(ctx, 428, 288, 196, 40, here ? 'SCANNING...' : 'SCAN', '#1f7fa8', !!type && !known && !busy, 2);
    key(ctx, 428, 332, 196, 26, p.analyseAll ? 'DOING ALL' : 'SCAN EVERYTHING', '#3f63b0', p.bag.some(t => !p.known.includes(t)) && !p.analyseAll);
    if (this.message) words(ctx, this.message, 16, 342, 400, AMBER, 1, 1);
    rewards(ctx, p, 16, 368, W - 32);
  },

  labClick(x, y, p, commands) {
    if (inBox(x, y, 606, 8, 26, 24)) { sfx('close'); this.open(null, commands); return; }
    const list = kinds(p);
    for (let n = 0; n < list.length; n++) if (inBox(x, y, ...BAY_CELL(n), 40, 40)) { this.labPick = list[n]; this.message = ''; sfx('select', 50); return; }
    const type = shownIn(this, p);
    if (inBox(x, y, 428, 288, 196, 40)) {
      if (!type) this.message = 'Nothing to scan.';
      else if (p.known.includes(type)) this.message = 'Already analysed.';
      else if (p.analysing) this.message = `Already analysing ${nameOf(p.analysingItem)}.`;
      else { this.message = ''; this.labPick = type; commands.push({ type: 'analyze', i: p.bag.indexOf(type) }); sfx('glint', 60); }
    } else if (inBox(x, y, 428, 332, 196, 26)) {
      if (p.bag.every(t => p.known.includes(t))) this.message = 'Everything in here is analysed.';
      else { this.message = ''; commands.push({ type: 'analyze', all: true }); sfx('glint', 60); }
    }
  },

  // ---- the rocket detector: a radar, square like everything else ----
  detectorDraw(ctx, p, state, player) {
    const [W, H] = SIZES.detector, tick = state.tick;
    hull(ctx, W, H, 'ROCKET FINDER', GREEN, tick);
    const X = 20, Y = 48, RW = 320, RH = 220, cx = X + RW / 2, cy = Y + RH / 2, R = 100;
    well(ctx, X, Y, RW, RH, '#06180f');
    for (let x = cx % 20; x < RW; x += 20) if (x > 4) fill(ctx, 'rgba(90,255,150,0.08)', X + x, Y + 3, 1, RH - 6);
    for (let y = 10; y < RH; y += 20) fill(ctx, 'rgba(90,255,150,0.08)', X + 3, Y + y, RW - 6, 1);
    for (const r of [34, 67, 100]) for (let k = -r; k < r; k += 8) for (const [a, b] of [[k, -r], [k, r], [-r, k], [r, k]]) fill(ctx, 'rgba(90,255,150,0.35)', cx + a, cy + b, 3, 3);
    const spin = tick * 0.045; // the sweep, and what it leaves behind
    for (let trail = 0; trail < 8; trail++) {
      const a = spin - trail * 0.07, c = Math.cos(a), s = Math.sin(a), far = R / Math.max(Math.abs(c), Math.abs(s));
      for (let r = 6; r < far; r += 5) fill(ctx, `rgba(125,255,158,${0.75 - trail * 0.09})`, cx + c * r - 2, cy + s * r - 2, 4, 4);
    }
    const { console: ship } = P.shipPlace(state), dx = ship.x - player.x, dy = ship.y - player.y, d = Math.hypot(dx, dy) || 1;
    const m = Math.max(Math.abs(dx), Math.abs(dy)) || 1, out = R * Math.min(1, Math.sqrt(d / 5000)); // (near things are spread out)
    const bx = cx + dx / m * out, by = cy + dy / m * out;
    fill(ctx, '#fff', cx - 3, cy - 3, 7, 7);
    if (Math.floor(tick / 12) % 3) { // the rocket
      fill(ctx, EDGE, bx - 6, by - 10, 13, 20); fill(ctx, RED, bx - 2, by - 8, 5, 4); fill(ctx, '#fff', bx - 4, by - 4, 9, 9); fill(ctx, RED, bx - 6, by + 3, 3, 6); fill(ctx, RED, bx + 4, by + 3, 3, 6); fill(ctx, AMBER, bx - 2, by + 5, 5, 4);
    }
    const way = d < 120 ? 'RIGHT HERE' : [dy < -d * 0.38 ? 'NORTH' : dy > d * 0.38 ? 'SOUTH' : '', dx < -d * 0.38 ? 'WEST' : dx > d * 0.38 ? 'EAST' : ''].filter(Boolean).join('-');
    drawText(ctx, way, W / 2 - Math.round(textWidth(way, 2) / 2), 278, 2, GREEN);
    const far = `${Math.floor(d / 10)} PACES     CLICK TO CLOSE`;
    drawText(ctx, far, W / 2 - Math.round(textWidth(far, 1) / 2), 304, 1, FAINT);
  },
};
