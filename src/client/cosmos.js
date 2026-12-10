// BEYOND: eight galaxies run by civilisations far up the Kardashev scale, each full of solar systems with a megastructure
// round the star, and every planet in them somewhere you can land and walk. Nothing is locked. It is a screen of its
// own, on this machine only: the ship and its game wait where they were.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PAD, blocked, layout } from '../sim/earths.js';
import { hash } from '../sim/smallplanet.js';
import { paintEarth, standingEarth } from './earthart.js';
import { drawCrewMember } from './outfitart.js';
import { CULTURES } from './cultures.js';
const cultureOf = (galaxy, people) => (galaxy * 2 + people) % CULTURES.length;
import { politics, borders, standing, front, master } from './factions.js';
import { G } from './g.js';
import { drawText, drawShadowed, textWidth } from './pixeltext.js';

// [name, who runs it, Kardashev rating, shape, arm colour, core colour, what they have built]
const GALAXIES = [
  ['THE LATTICE', 'THE VEYRIM', 3.2, 'spiral', [110, 200, 255], [255, 240, 200], 'Every star is caged and wired to every other. The whole galaxy is one machine.'],
  ['HALO OF NINE', 'THE NINEFOLD COURT', 3.6, 'ring', [255, 170, 90], [160, 220, 255], 'They moved four billion suns into a perfect ring, because a spiral was untidy.'],
  ['THE FURNACE', 'ORUN FOUNDRIES', 3.0, 'barred', [255, 110, 80], [255, 220, 120], 'Its central black hole is a power station. They feed it a sun a week.'],
  ['GLASSMIND', 'THE STILL THINKERS', 4.1, 'ellipse', [200, 150, 255], [240, 230, 255], 'Dead stars rebuilt into one brain. A single thought takes eighty thousand years to cross it.'],
  ['VERDANCE', 'THE GARDENERS', 3.4, 'spiral', [110, 235, 150], [230, 255, 200], 'They grow planets. Two hundred billion of them have good weather, on purpose.'],
  ['THE WEAVE', 'THE THREADWRIGHTS', 3.8, 'barred', [255, 130, 220], [255, 220, 250], 'Bridges of solid light between stars. You can walk from one sun to the next.'],
  ['AFTERGLOW', 'THE LAST ARCHIVE', 4.4, 'irregular', [255, 225, 120], [255, 255, 230], 'They have saved a copy of every galaxy that ever burned out, and run them.'],
  ['THE CROWNING', 'NO NAME SURVIVES TRANSLATION', 5.0, 'ring', [255, 255, 255], [180, 250, 255], 'They are rewriting the laws of physics from the middle outward. You are standing in the old draft.'],
];
const HUMANITY = 0.73;
/** Roughly how many times the power of all humanity: each whole step on the scale is ten billion times more. */
const times = k => `1 WITH ${Math.round(10 * (k - HUMANITY))} ZEROS`;
const watts = k => `1 WITH ${Math.round(10 * k + 6)} ZEROS WATTS`;

const MEGA = [
  ['dyson', 'DYSON SWARM', 'A hundred trillion collectors, each the size of a continent, drinking the whole star.'],
  ['sphere', 'DYSON SPHERE', 'One shell round the entire sun. Inside is the surface area of six hundred million Earths.'],
  ['ringworld', 'RINGWORLD', 'A single band all the way round the star, a million miles wide, with oceans on it.'],
  ['engine', 'STELLAR ENGINE', 'They are steering the sun. The planets come along.'],
  ['hole', 'BLACK HOLE HARVESTER', 'Mirrors round a black hole, wringing power out of its spin.'],
  ['brain', 'MATRIOSHKA BRAIN', 'Seven shells nested round the star, all of it thinking.'],
];
const START = ['VEL', 'ORU', 'THA', 'KES', 'IM', 'ZAN', 'QUOR', 'AE', 'NY', 'SOL', 'HEX', 'MIR', 'CAE', 'DRA'];
const END = ['ARA', 'ON', 'IX', 'EUM', 'ISTA', 'OR', 'ENNE', 'UX', 'IA', 'OTH', 'YR', 'ADIS'];
const word = (a, b, s) => START[Math.floor(hash(a, b, s) * START.length)] + END[Math.floor(hash(b, a, s + 1) * END.length)];
const LOOKS = [
  ['GARDEN CITY WORLD', [92, 168, 96], [64, 134, 82], [44, 128, 196], 'round', 0.34],
  ['OCEAN ARCOLOGY', [110, 180, 130], [80, 150, 110], [30, 110, 170], 'palm', 0.47],
  ['GOLDEN CAPITAL', [200, 170, 80], [170, 140, 62], [60, 130, 180], 'round', 0.3],
  ['BLOSSOM METROPOLIS', [130, 178, 118], [108, 154, 102], [90, 140, 200], 'blossom', 0.35],
  ['DESERT FORGE WORLD', [200, 148, 96], [178, 126, 82], [60, 150, 160], 'cactus', 0.24],
  ['NORTHERN SPIRE WORLD', [150, 172, 160], [104, 136, 120], [50, 100, 150], 'pine', 0.37],
];
const WONDERS = [
  ['arch', 'THE GATE TO ELSEWHERE', 'Step through and you are in another galaxy. They use it to fetch lunch.'],
  ['tower', 'THE SKY HOOK', 'The cable goes up forty thousand kilometres. The lift takes nine seconds.'],
  ['tree', 'THE PLANET TREE', 'Its roots run to the core. It is how they steer the continents.'],
  ['probe', 'A MUSEUM PIECE: VOYAGER', 'Your oldest probe, on a plinth. The sign says: "Early tool. Made by a very small civilisation."'],
  ['stones', 'THE WEATHER KEYS', 'Press one and it rains on the other side of the world.'],
];

const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;
const S = 4, LW = W / S, LH = H / S;
const BACK = [14, 14, 110, 34];
const GX = 600;
const inside = (p, [x, y, w, h]) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;

const galaxyAt = i => ({ x: 130 + (i % 4) * 232 + (i > 3 ? 20 : -10), y: 165 + Math.floor(i / 4) * 200 + (i % 2) * 28 });

/** A dot of a galaxy `n` of `of`, as [x, y] from its middle, in -1..1. */
function armDot(shape, i, n, of) {
  const a = hash(n, i, 3), b = hash(i, n, 4), c = hash(n + 7, i, 5);
  if (shape === 'ring') { const t = a * 6.283, r = 0.74 + (b - 0.5) * 0.28 + (c > 0.9 ? -0.45 * c : 0); return [Math.cos(t) * r, Math.sin(t) * r]; }
  if (shape === 'ellipse') { const t = a * 6.283, r = b ** 1.4; return [Math.cos(t) * r, Math.sin(t) * r * 0.75]; }
  if (shape === 'irregular') { const k = Math.floor(c * 5), t = a * 6.283, r = b * 0.42; return [Math.cos(k * 2.4 + i) * 0.55 + Math.cos(t) * r, Math.sin(k * 1.7) * 0.5 + Math.sin(t) * r]; }
  const r = 0.08 + (n / of) * 0.92, arm = (n % (shape === 'barred' ? 2 : 4)) * (shape === 'barred' ? 3.1416 : 1.5708);
  const t = arm + r * (shape === 'barred' ? 4.2 : 3.6) + (a - 0.5) * 0.75 * (1 - r * 0.5);
  if (shape === 'barred' && n % 7 === 0) return [(a - 0.5) * 0.7, (b - 0.5) * 0.14];
  return [Math.cos(t) * r + (b - 0.5) * 0.08, Math.sin(t) * r + (c - 0.5) * 0.08];
}

function starsOf(i) {
  return Array.from({ length: 80 }, (_, n) => {
    const [dx, dy] = armDot(GALAXIES[i][3], i + 20, n, 80);
    return { n, x: GX + dx * 318 + (hash(n, i, 11) - 0.5) * 26, y: 302 + dy * 196 + (hash(i, n, 12) - 0.5) * 22, name: `${word(n, i, 40)} ${1 + Math.floor(hash(n, i, 13) * 899)}`, mega: MEGA[Math.floor(hash(n, i, 14) * MEGA.length)], hue: [[255, 224, 130], [160, 210, 255], [255, 150, 110], [255, 255, 255]][Math.floor(hash(n, i, 15) * 4)] };
  });
}

function planetsOf(g, star) {
  const count = 3 + Math.floor(hash(star.n, g, 50) * 5);
  return Array.from({ length: count }, (_, k) => {
    const look = LOOKS[Math.floor(hash(star.n * 9 + k, g, 51) * LOOKS.length)];
    return { k, orbit: 26 + k * (86 / count) + 8, speed: 0.012 / (1 + k * 0.6), at: hash(k, star.n, g + 52) * 6.283, size: 3 + Math.floor(hash(k, g, star.n + 53) * 4), look, rings: hash(k, star.n, g + 54) > 0.6, name: `${star.name.split(' ')[0]} ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][k]}` };
  });
}

function worldOf(g, star, p) {
  const [kind, grass, forest, water, tree, wet] = p.look, [, , , , arm] = GALAXIES[g];
  return {
    name: `beyond ${g} ${star.n} ${p.k}`, seed: 1000 + g * 977 + star.n * 31 + p.k, tree, wet, high: 0.74, woods: 0.5, advanced: true,
    water, sand: [200, 200, 190], grass, forest, rock: [140, 140, 150], leaf: forest.map(v => v * 0.8), roof: arm, glow: arm.map(v => Math.max(90, v)), sights: WONDERS, kind,
  };
}

export class Cosmos {
  constructor() {
    this.up = false;
    this.view = 'universe';
    this.mouse = { x: 0, y: 0 };
    this.t = 0;
    this.low = Object.assign(document.createElement('canvas'), { width: LW, height: LH });
    this.sky = Array.from({ length: 170 }, (_, i) => [Math.floor(hash(i, 1, 2) * LW), Math.floor(hash(i, 3, 4) * LH), hash(i, 5, 6)]);
    this.keys = new Set();
  }

  open(outfit = 0) {
    this.outfit = outfit;
    this.up = true;
    this.view = 'universe';
    this.fade = 20;
  }

  back() {
    this.fade = 14;
    if (this.view === 'surface') this.view = 'system';
    else if (this.view === 'system') this.view = 'galaxy';
    else if (this.view === 'galaxy') this.view = 'universe';
    else this.up = false;
  }

  go(view) { this.view = view; this.fade = 20; }

  update(input) {
    this.t++;
    if (this.fade) this.fade--;
    this.mouse = input.mouse;
    this.keys = input.held;
    if (input.pressed.has('escape') || input.clicks.some(p => inside(p, BACK))) return this.back();
    if (this.view === 'surface') return this.walk(input);
    const click = input.clicks[0];
    if (!click) return;
    if (this.view === 'universe') {
      const i = GALAXIES.findIndex((_, n) => Math.hypot(click.x - galaxyAt(n).x, click.y - galaxyAt(n).y) < 82);
      if (i >= 0) { this.galaxy = i; this.stars = starsOf(i); this.politics = politics(i, this.stars); this.go('galaxy'); }
    } else if (this.view === 'galaxy') {
      const s = this.nearest(this.stars, click, s => [s.x, s.y], 20);
      if (s) {
        const p = this.politics;
        this.star = s;
        this.owner = p.owner[s.n];
        this.foe = front(p, this.stars, s.n); // a system on a front is split between the two
        this.planets = planetsOf(this.galaxy, s).map((w, k) => ({ ...w, held: this.foe !== null && k % 2 ? this.foe : this.owner }));
        this.go('system');
      }
    } else {
      const p = this.nearest(this.planets, click, p => this.planetAt(p), 30);
      if (p) {
        this.planet = p;
        this.world = worldOf(this.galaxy, this.star, p);
        this.you = { x: PAD.x, y: PAD.y + 60, face: 'down', step: 0 };
        this.said = null;
        this.go('surface');
      }
    }
  }

  nearest(list, at, where, reach) {
    let best = null, far = reach;
    for (const item of list) {
      const [x, y] = where(item), d = Math.hypot(at.x - x, at.y - y);
      if (d < far) { far = d; best = item; }
    }
    return best;
  }

  planetAt(p) {
    const a = p.at + this.t * p.speed * 0.5;
    return [480 + Math.cos(a) * p.orbit * S, 300 + Math.sin(a) * p.orbit * S * 0.5];
  }

  walk(input) {
    const k = input.held, you = this.you, fast = k.has('shift') ? 11 : 5;
    let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
    if (dx || dy) {
      const n = Math.hypot(dx, dy);
      dx *= fast / n; dy *= fast / n;
      if (!blocked(this.world, you.x + dx, you.y)) you.x += dx;
      if (!blocked(this.world, you.x, you.y + dy)) you.y += dy;
      you.face = dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      you.step++;
    }
    const sight = layout(this.world).sights.find(s => Math.hypot(you.x - s.x, you.y - s.y) < 200);
    this.near = sight ?? null;
    if (sight && input.pressed.has('e')) this.said = this.said === sight ? null : sight;
    if (!sight) this.said = null;
  }

  // ---- drawing ----

  space(c, tint) {
    c.fillStyle = '#05040e';
    c.fillRect(0, 0, LW, LH);
    for (const [x, y, k] of this.sky) {
      c.fillStyle = k > 0.92 ? css(tint, 0.9) : `rgba(255,255,255,${0.2 + k * 0.6 * (0.7 + 0.3 * Math.sin(this.t * 0.05 + k * 40))})`;
      c.fillRect(x, y, 1, 1);
    }
  }

  /** A galaxy of square dots, `r` of them across to each side, slowly turning. */
  drawGalaxy(c, i, x, y, r, dots, alpha = 1) {
    const [, , , shape, arm, core] = GALAXIES[i], turn = this.t * 0.0025 * (i % 2 ? 1 : -1);
    for (let n = 0; n < dots; n++) {
      const [dx, dy] = armDot(shape, i, n, dots), d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + turn;
      c.fillStyle = css(d < 0.28 && shape !== 'ring' ? core : arm, alpha * Math.max(0.25, 1 - d * 0.6));
      const s = hash(n, i, 9) > 0.93 ? 2 : 1;
      c.fillRect(Math.round(x + Math.cos(a) * d * r), Math.round(y + Math.sin(a) * d * r * 0.62), s, s);
    }
    for (const [k, a] of [[0.24, 0.18], [0.14, 0.35], [0.07, 0.9]]) {
      c.fillStyle = css(core, a * alpha);
      const w = Math.max(1, Math.round(r * k));
      c.fillRect(Math.round(x - w), Math.round(y - w * 0.5), w * 2, w);
      c.fillRect(Math.round(x - w * 0.6), Math.round(y - w * 0.75), Math.round(w * 1.2), Math.round(w * 1.5));
    }
  }

  disc(c, x, y, r, col, shaded = true) {
    for (let j = -r; j <= r; j++) {
      const half = Math.round(Math.sqrt(r * r - j * j + r * 0.8));
      c.fillStyle = css(col);
      c.fillRect(Math.round(x - half), Math.round(y + j), half * 2, 1);
      if (shaded) { c.fillStyle = 'rgba(0,0,0,0.4)'; const cut = Math.round(half * 0.7); c.fillRect(Math.round(x + half - cut), Math.round(y + j), cut, 1); }
    }
  }

  /** A line of square dots round an ellipse; `front` draws only the half nearer to you (or farther). */
  loop(c, x, y, rx, ry, col, size = 1, front = null, gap = 0) {
    const n = Math.ceil(rx * 5);
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283;
      if ((front === true && Math.sin(a) < 0) || (front === false && Math.sin(a) >= 0) || (gap && (k + Math.floor(this.t / 3)) % gap === 0)) continue;
      c.fillStyle = col;
      c.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), size, size);
    }
  }

  drawMega(c, x, y) {
    const kind = this.star.mega[0], hue = this.star.hue, t = this.t, arm = GALAXIES[this.galaxy][4];
    const glow = r => { for (const [k, a] of [[2, 0.07], [1.5, 0.12], [1.18, 0.22]]) this.disc2(c, x, y, Math.round(r * k), css(hue, a)); };
    if (kind === 'hole') {
      glow(13);
      this.loop(c, x, y, 25, 7, css([255, 170, 80]), 2, false);
      this.loop(c, x, y, 20, 5, css([255, 230, 160]), 2, false);
      this.disc(c, x, y, 10, [0, 0, 0], false);
      this.loop(c, x, y, 11, 11, css([255, 190, 100]));
      this.loop(c, x, y, 25, 7, css([255, 170, 80]), 2, true);
      this.loop(c, x, y, 20, 5, css([255, 230, 160]), 2, true);
      for (let k = 0; k < 10; k++) { const a = k * 0.628 + t * 0.01; c.fillStyle = css(arm); c.fillRect(Math.round(x + Math.cos(a) * 21) - 2, Math.round(y + Math.sin(a) * 21) - 1, 4, 2); }
      return;
    }
    glow(13);
    this.disc(c, x, y, 13, hue, false);
    this.disc2(c, x - 3, y - 3, 6, 'rgba(255,255,255,0.45)');
    if (kind === 'dyson') for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 22; k++) {
      const a = k / 22 * 6.283 + t * 0.008 * (ring % 2 ? 1 : -1), tilt = ring * 0.8, px = Math.cos(a) * (17 + ring * 2), py = Math.sin(a) * (6 + ring);
      c.fillStyle = css(arm, Math.sin(a) > 0 ? 1 : 0.5);
      c.fillRect(Math.round(x + px * Math.cos(tilt) - py * Math.sin(tilt)), Math.round(y + px * Math.sin(tilt) + py * Math.cos(tilt)), 2, 2);
    }
    if (kind === 'sphere') {
      this.disc(c, x, y, 18, [58, 62, 84]);
      for (let k = 1; k < 4; k++) { this.loop(c, x, y, 18, k * 4.5, 'rgba(0,0,0,0.6)'); this.loop(c, x, y, k * 4.5, 18, 'rgba(0,0,0,0.6)'); }
      for (let k = 0; k < 26; k++) if ((k + Math.floor(t / 8)) % 5) { c.fillStyle = css(hue); c.fillRect(Math.round(x + (hash(k, 1, 60) - 0.5) * 26), Math.round(y + (hash(k, 2, 60) - 0.5) * 26), 2, 1); }
      this.loop(c, x, y, 19, 19, css(arm));
    }
    if (kind === 'ringworld') for (let j = 0; j < 4; j++) this.loop(c, x, y + j - 2, 23, 8, j === 0 ? css(arm) : j === 3 ? '#26304a' : css([90, 160, 120]), 2, null, j === 1 ? 9 : 0);
    if (kind === 'engine') {
      for (let k = 0; k < 46; k++) { const run = (t + k * 7) % 46; c.fillStyle = css(k % 3 ? hue : arm, 1 - run / 50); c.fillRect(Math.round(x - 13 - run), Math.round(y + Math.sin(k) * run * 0.2), 3, 1); }
      for (let j = -17; j <= 17; j++) { c.fillStyle = Math.abs(j) % 6 < 3 ? '#c8d4f0' : '#6a76a4'; c.fillRect(Math.round(x + 15 + Math.cos(j / 12) * 7), Math.round(y + j), 3, 1); }
    }
    if (kind === 'brain') for (let k = 0; k < 5; k++) this.loop(c, x, y, 16 + k * 2.4, 16 + k * 2.4, css(arm, 0.95 - k * 0.15), 1, null, 5 + k);
  }

  disc2(c, x, y, r, col) {
    c.fillStyle = col;
    for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(Math.round(x - half), Math.round(y + j), half * 2, 1); }
  }

  draw(ctx) {
    if (this.view === 'surface') this.drawSurface(ctx);
    else {
      const c = this.low.getContext('2d');
      if (this.view === 'universe') this.lowUniverse(c);
      else if (this.view === 'galaxy') this.lowGalaxy(c);
      else this.lowSystem(c);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.low, 0, 0, W, H);
      if (this.view === 'universe') this.textUniverse(ctx);
      else if (this.view === 'galaxy') this.textGalaxy(ctx);
      else this.textSystem(ctx);
    }
    ctx.fillStyle = inside(this.mouse, BACK) ? '#3a4a8a' : '#1c2248';
    ctx.fillRect(...BACK);
    ctx.fillStyle = '#8aa0ff';
    ctx.fillRect(BACK[0], BACK[1] + BACK[3] - 3, BACK[2], 3);
    const back = this.view === 'universe' ? 'EXIT' : 'BACK';
    drawText(ctx, back, BACK[0] + (BACK[2] - textWidth(back, 2)) / 2, BACK[1] + 10, 2, '#fff');
    if (this.fade) { ctx.fillStyle = `rgba(0,0,0,${this.fade / 20})`; ctx.fillRect(0, 0, W, H); }
  }

  centre(ctx, text, y, scale, colour, x = W / 2) { drawShadowed(ctx, text, Math.round(x - textWidth(text, scale) / 2), y, scale, colour); }

  /** A strip along the bottom, with the Kardashev meter when `k` is given. */
  panel(ctx, title, lines, k) {
    ctx.fillStyle = 'rgba(8,8,22,0.9)';
    ctx.fillRect(0, H - 104, W, 104);
    ctx.fillStyle = '#6a80e0';
    ctx.fillRect(0, H - 104, W, 3);
    drawText(ctx, title, 20, H - 90, 2, '#ffe6a0');
    lines.forEach((l, i) => drawText(ctx, l.toUpperCase(), 20, H - 64 + i * 14, 1, '#d8e0ff'));
    if (k === undefined) return;
    const x = 520, y = H - 30, w = 420, at = v => x + w * v / 5;
    ctx.fillStyle = '#20264a'; ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = '#7ae0ff'; ctx.fillRect(x, y, at(k) - x, 10);
    ctx.fillStyle = '#ff7a6a'; ctx.fillRect(x, y - 3, at(HUMANITY) - x, 16);
    for (let n = 1; n <= 5; n++) { ctx.fillStyle = '#fff'; ctx.fillRect(at(n) - 2, y - 4, 2, 18); drawText(ctx, `${n}`, at(n) - 5, y + 16, 1, '#aab6e8'); }
    drawText(ctx, `THEM: TYPE ${k.toFixed(1)}  -  ${watts(k)}`, x, y - 36, 1, '#7ae0ff');
    drawText(ctx, `HUMANITY: ${HUMANITY}  -  THEY HAVE OUR POWER TIMES ${times(k)}`, x, y - 20, 1, '#ff9a8a');
  }

  hoveredGalaxy() { return GALAXIES.findIndex((_, n) => Math.hypot(this.mouse.x - galaxyAt(n).x, this.mouse.y - galaxyAt(n).y) < 82); }

  lowUniverse(c) {
    this.space(c, [150, 180, 255]);
    const over = this.hoveredGalaxy();
    GALAXIES.forEach((_, i) => { const at = galaxyAt(i); this.drawGalaxy(c, i, at.x / S, at.y / S, i === over ? 27 : 22, 420); });
  }

  textUniverse(ctx) {
    this.centre(ctx, 'THE UNIVERSE', 22, 4, '#ffffff');
    this.centre(ctx, 'CLICK ANY GALAXY. NOTHING IS LOCKED.', 62, 1, '#aab6e8');
    GALAXIES.forEach(([name, , k], i) => { const at = galaxyAt(i); this.centre(ctx, name, at.y + 64, 2, '#ffffff', at.x); this.centre(ctx, `TYPE ${k.toFixed(1)}`, at.y + 84, 1, '#7ae0ff', at.x); });
    const i = this.hoveredGalaxy();
    if (i >= 0) { const [name, who, k, , , , text] = GALAXIES[i]; this.panel(ctx, name, [`RUN BY ${who}`, ...fold(text, 460)], k); }
  }

  lowGalaxy(c) {
    const [, , , , arm] = GALAXIES[this.galaxy];
    this.space(c, arm);
    this.drawGalaxy(c, this.galaxy, GX / S, 302 / S, 82, 2400, 0.7);
    const p = this.politics, land = borders(this.galaxy, this.stars, p, LW, LH, S);
    c.drawImage(land.image, 0, 0);
    land.fighting.forEach(([x, y, a, b], n) => { // shells going off along the fronts
      const phase = (this.t + n * 17) % 60;
      if (phase > 14) return;
      c.fillStyle = phase < 5 ? '#ffffff' : css(p.who[phase < 10 ? a : b].colour);
      const r = 1 + Math.floor(phase / 5);
      c.fillRect(x - r, y, r * 2 + 1, 1); c.fillRect(x, y - r, 1, r * 2 + 1);
    });
    for (const [a, b] of p.ties.filter(t => t[0] === 'war').map(t => [t[1], t[2]])) { // fleets crossing between capitals at war
      const from = this.stars[p.seat[a]], to = this.stars[p.seat[b]];
      for (let k = 0; k < 8; k++) {
        const go = (this.t * 0.003 + k / 8 + a * 0.13) % 1, mine = k % 2 === 0, u = mine ? go : 1 - go;
        c.fillStyle = css(p.who[mine ? a : b].colour);
        c.fillRect(Math.round((from.x + (to.x - from.x) * u) / S) - 1, Math.round((from.y + (to.y - from.y) * u + Math.sin(u * 3.14) * (mine ? -34 : 34)) / S), 3, 1);
      }
    }
    // their roads between the stars, with traffic on them
    this.stars.forEach((s, n) => {
      for (const m of [this.stars[n + 4], this.stars[(n * 7 + 3) % this.stars.length]]) {
        if (!m || Math.hypot(m.x - s.x, m.y - s.y) > 190) continue;
        const steps = Math.ceil(Math.hypot(m.x - s.x, m.y - s.y) / S);
        for (let k = 0; k < steps; k++) {
          const ship = (k + Math.floor(this.t / 3) + n * 5) % 23 === 0;
          c.fillStyle = ship ? '#ffffff' : css(arm, 0.28);
          c.fillRect(Math.round((s.x + (m.x - s.x) * k / steps) / S), Math.round((s.y + (m.y - s.y) * k / steps) / S), 1, 1);
        }
      }
    });
    const over = this.nearest(this.stars, this.mouse, s => [s.x, s.y], 20);
    for (const s of this.stars) {
      const x = Math.round(s.x / S), y = Math.round(s.y / S);
      c.fillStyle = css(p.who[p.owner[s.n]].colour, 0.55); c.fillRect(x - 2, y - 1, 5, 3); c.fillRect(x - 1, y - 2, 3, 5);
      c.fillStyle = css(s.hue); c.fillRect(x - 1, y - 1, 3, 3);
      if (p.seat.includes(s.n)) { c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 4, 1, 3); c.fillRect(x, y - 5, 1, 4); c.fillRect(x + 3, y - 4, 1, 3); c.fillRect(x - 3, y - 2, 7, 1); } // a capital wears a crown
      if (s === over) this.loop(c, x, y, 7, 7, '#fff', 1, null, 4);
    }
  }

  textGalaxy(ctx) {
    const [name, who, k, , , , text] = GALAXIES[this.galaxy], p = this.politics;
    this.centre(ctx, name, 14, 3, '#ffffff', GX);
    this.centre(ctx, 'CLICK A STAR', 42, 1, '#aab6e8', GX);
    p.seat.forEach((n, i) => this.centre(ctx, p.who[i].name, Math.round(this.stars[n].y) + 9, 1, css(p.who[i].colour.map(v => Math.min(255, v + 60))), this.stars[n].x));
    // the list of peoples, and how they stand
    let y = 60;
    const rows = p.who.map((w, i) => ({ w, lines: standing(p, i).flatMap(l => fold(l, 200)).slice(0, p.who.length > 5 ? 2 : 3) }));
    ctx.fillStyle = 'rgba(8,8,22,0.82)';
    ctx.fillRect(10, 54, 232, rows.reduce((sum, r) => sum + 18 + r.lines.length * 11, 8));
    for (const { w, lines } of rows) {
      ctx.fillStyle = css(w.colour);
      ctx.fillRect(18, y + 1, 9, 9);
      drawText(ctx, w.name, 33, y + 2, 1, '#ffffff');
      lines.forEach((l, i) => drawText(ctx, l, 33, y + 14 + i * 11, 1, l.startsWith('AT WAR') ? '#ff9a8a' : l.startsWith('ENSLAVE') ? '#ffc070' : l.startsWith('AT PEACE') ? '#9affb0' : '#c0ccff'));
      y += 18 + lines.length * 11;
    }
    const s = this.nearest(this.stars, this.mouse, s => [s.x, s.y], 20);
    if (s) {
      const own = p.owner[s.n], foe = front(p, this.stars, s.n);
      this.panel(ctx, `${s.name}: ${s.mega[1]}`, [`HELD BY ${p.who[own].name}`, foe === null ? 'QUIET HERE.' : `UNDER ATTACK BY ${p.who[foe].name}!`, ...fold(s.mega[2], 460)], k);
    } else this.panel(ctx, `RUN BY ${who}`, fold(text, 460), k);
  }
  lowSystem(c) {
    const arm = GALAXIES[this.galaxy][4];
    this.space(c, arm);
    this.drawGalaxy(c, this.galaxy, LW - 26, 18, 18, 160, 0.5);
    const cx = 480 / S, cy = 300 / S;
    for (const p of this.planets) this.loop(c, cx, cy, p.orbit, p.orbit * 0.5, css(arm, 0.3), 1);
    const where = this.planets.map(p => ({ p, at: this.planetAt(p).map(v => Math.round(v / S)) }));
    const body = ({ p, at: [x, y] }) => {
      if (p.rings) this.loop(c, x, y, p.size + 4, (p.size + 4) * 0.35, css(arm), 1, false);
      this.disc(c, x, y, p.size, p.look[3]);
      for (let k = 0; k < p.size * 3; k++) { const dx = (hash(k, p.k, 70) - 0.5) * p.size * 1.6, dy = (hash(p.k, k, 71) - 0.5) * p.size * 1.6; if (Math.hypot(dx, dy) < p.size - 0.5) { c.fillStyle = css(p.look[1], dx > p.size * 0.3 ? 0.55 : 1); c.fillRect(Math.round(x + dx), Math.round(y + dy), 2, 1); } }
      for (let k = 0; k < p.size; k++) if ((k + p.k) % 2) { c.fillStyle = css(arm); c.fillRect(Math.round(x + p.size * 0.5 - (hash(k, 1, 72) * p.size) * 0.4), Math.round(y - p.size * 0.6 + k * 1.2), 1, 1); } // city lights
      if (p.rings) this.loop(c, x, y, p.size + 4, (p.size + 4) * 0.35, css(arm), 1, true);
      const flag = this.politics.who[p.held].colour;
      this.loop(c, x, y, p.size + 2, p.size + 2, css(flag, 0.9), 1, null, 3);
      c.fillStyle = css(flag); c.fillRect(x - 1, y - p.size - 8, 1, 6); c.fillRect(x, y - p.size - 8, 4, 3);
      const moon = this.t * 0.03 + p.k; c.fillStyle = '#d8e0f0'; c.fillRect(Math.round(x + Math.cos(moon) * (p.size + 6)), Math.round(y + Math.sin(moon) * (p.size + 3)), 1, 1);
    };
    where.filter(w => w.at[1] < cy).sort((a, b) => a.at[1] - b.at[1]).forEach(body);
    this.drawMega(c, cx, cy);
    where.filter(w => w.at[1] >= cy).sort((a, b) => a.at[1] - b.at[1]).forEach(body);
    if (this.foe !== null) this.battle(c);
    for (let k = 0; k < 16; k++) { // ships going about
      const run = (this.t * (0.4 + hash(k, 1, 80) * 0.7) + hash(k, 2, 80) * 400) % 280 - 20, y = 20 + hash(k, 3, 80) * 120, way = k % 2 ? 1 : -1;
      c.fillStyle = '#ffffff'; c.fillRect(Math.round(way > 0 ? run : LW - run), Math.round(y), 2, 1);
      c.fillStyle = css(arm, 0.5); c.fillRect(Math.round(way > 0 ? run - 6 : LW - run + 2), Math.round(y), 6, 1);
    }
  }

  /** Two fleets trading fire across the system. */
  battle(c) {
    const sides = [this.owner, this.foe].map(i => this.politics.who[i].colour);
    const ship = (side, k) => [side ? LW - 14 - (k % 3) * 9 + Math.sin(this.t * 0.03 + k) * 3 : 14 + (k % 3) * 9 + Math.sin(this.t * 0.03 + k * 2) * 3, 26 + k * 11 + Math.cos(this.t * 0.025 + k * 3 + side) * 3];
    for (const side of [0, 1]) for (let k = 0; k < 9; k++) {
      const [x, y] = ship(side, k).map(Math.round), way = side ? -1 : 1;
      c.fillStyle = css(sides[side]); c.fillRect(x - 3, y, 7, 2); c.fillRect(x + way * 3, y - 1, 2, 4); c.fillRect(x - way * 3, y - 2, 2, 6);
      const beat = (this.t + k * 13 + side * 31) % 70;
      if (beat > 22) continue;
      const [tx, ty] = ship(1 - side, (k * 4 + 3) % 9), u = beat / 18;
      if (u < 1) for (let n = 0; n < 7; n++) { const v = Math.max(0, u - n * 0.018); c.fillStyle = n ? css(sides[side], 1 - n * 0.13) : '#ffffff'; c.fillRect(Math.round(x + (tx - x) * v), Math.round(y + (ty - y) * v), 2, 1); }
      else for (let n = 0; n < 9; n++) { const r = (beat - 17) * 1.2; c.fillStyle = n % 2 ? '#ffd060' : '#ffffff'; c.fillRect(Math.round(tx + Math.cos(n * 0.7) * r), Math.round(ty + Math.sin(n * 0.7) * r), 1, 1); }
    }
  }

  textSystem(ctx) {
    const who = i => this.politics.who[i], under = master(this.politics, this.owner);
    const rule = this.foe !== null ? `WAR ZONE: ${who(this.owner).name} AGAINST ${who(this.foe).name}`
      : under ? `HELD BY ${who(this.owner).name}, WHO ARE ${under[0] === 'enslaves' ? 'ENSLAVED BY' : 'RULED BY'} ${who(under[1]).name}` : `HELD BY ${who(this.owner).name}`;
    this.centre(ctx, rule, 68, 2, css(who(this.owner).colour.map(v => Math.min(255, v + 70))));
    this.centre(ctx, `THE ${this.star.name} SYSTEM`, 22, 3, '#ffffff');
    this.centre(ctx, 'CLICK A PLANET TO LAND', 52, 1, '#aab6e8');
    const p = this.nearest(this.planets, this.mouse, p => this.planetAt(p), 30);
    if (p) {
      const [x, y] = this.planetAt(p);
      this.centre(ctx, p.name, Math.round(y - p.size * S - 18), 2, '#ffffff', x);
      this.panel(ctx, `${p.name}: ${p.look[0]}`, [`HELD BY ${who(p.held).name}`, ...standing(this.politics, p.held).slice(0, 1), 'Click to land and walk around.'], GALAXIES[this.galaxy][2]);
    } else this.panel(ctx, this.star.mega[1], fold(this.star.mega[2], 460), GALAXIES[this.galaxy][2]);
  }

  drawSurface(ctx) {
    const d = { ...this.world, glow: this.politics.who[this.planet.held].colour.map(v => Math.max(80, v)), name: `${this.world.name} ${this.planet.held}`, culture: cultureOf(this.galaxy, this.planet.held), cseed: this.galaxy * 10 + this.planet.held }, you = this.you, g = new G(ctx);
    const cx = Math.round((you.x - W / 2) / S) * S, cy = Math.round((you.y - H / 2) / S) * S;
    paintEarth(d, g, cx, cy);
    const walking = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].some(k => this.keys.has(k));
    const me = { y: you.y, draw: () => {
      const x = Math.round(you.x - cx), y = Math.round(you.y - cy);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 20, y - 4, 40, 12);
      drawCrewMember(ctx, this.outfit ?? 0, x, y - 24, 60, you.face, false, walking ? Math.floor(you.step / 15) % 2 : 0);
    } };
    [...standingEarth(d, g, cx, cy, this.t), me].sort((a, b) => a.y - b.y).forEach(s => s.draw());
    this.centre(ctx, `${this.planet.name}  -  ${d.kind}`, 22, 2, '#ffffff');
    const holder = this.politics.who[this.planet.held], lines = standing(this.politics, this.planet.held);
    this.centre(ctx, `TERRITORY OF ${holder.name}, ${CULTURES[d.culture].name}${lines[0] ? `  -  ${lines[0]}` : ''}`, 44, 1, css(holder.colour.map(v => Math.min(255, v + 70))));
    this.centre(ctx, 'WASD OR ARROWS TO WALK, SHIFT TO RUN', 58, 1, '#e0e8ff');
    if (this.foe !== null) { // the war overhead
      for (let k = 0; k < 4; k++) {
        const beat = (this.t + k * 47) % 150;
        if (beat > 30) continue;
        const x = hash(k, Math.floor((this.t + k * 47) / 150), 95) * W, y = 80 + hash(Math.floor((this.t + k * 47) / 150), k, 96) * 420;
        ctx.fillStyle = css(this.politics.who[k % 2 ? this.foe : this.owner].colour, 1 - beat / 30);
        if (beat < 10) for (let n = 0; n < 24; n++) ctx.fillRect(Math.round((x + (24 - n) * 14) / 4) * 4, Math.round((y - (24 - n) * 18 * (1 - beat / 10) - n) / 4) * 4, 8, 12);
        else for (let n = 0; n < 16; n++) { const r = (beat - 8) * 5; ctx.fillRect(Math.round((x + Math.cos(n * 0.39) * r) / 4) * 4, Math.round((y + Math.sin(n * 0.39) * r * 0.6) / 4) * 4, 8, 8); }
      }
    }
    if (this.said) this.panel(ctx, this.said.name, fold(this.said.text, 900));
    else if (this.near) this.centre(ctx, `E: LOOK AT ${this.near.name}`, H - 60, 2, '#fff0a0');
  }
}

function fold(text, wide) {
  const lines = [''];
  for (const w of text.toUpperCase().split(' ')) {
    const now = lines[lines.length - 1], next = now ? `${now} ${w}` : w;
    if (textWidth(next, 1) > wide && now) lines.push(w);
    else lines[lines.length - 1] = next;
  }
  return lines;
}
