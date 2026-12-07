// The pixel-art picture of every planet as seen from space (PlanetArt.java), and each planet's colours
// (PlanetStyle.java). Drawn pixel by pixel into small buffers so the squares stay hard-edged.

import { JavaRandom, javaHash } from '../sim/rng.js';

const N = 48;
const T = 96;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const c = (r, g, b, a = 255) => [r, g, b, a];
const WHITE = c(255, 255, 255);

// name: [main colour, second colour, a short line about it]
const STYLE = {
  Primer: [c(86, 176, 132), c(52, 44, 94), 'A TRAINING GROUND'],
  Vigil: [c(158, 116, 196), c(84, 132, 84), 'THE WATCHING STORM'],
  Doodlum: [c(236, 232, 214), c(90, 130, 200), 'A DRAWN WORLD'],
  Hollowhall: [c(84, 46, 124), c(54, 28, 86), 'THE UNLIT MANOR'],
  Flesheng: [c(170, 44, 73), c(92, 20, 40), 'THE LIVING GROUND'],
  Corona: [c(200, 60, 60), c(110, 30, 60), 'INSIDE THE GIANT'],
  Tesseron: [c(52, 140, 136), c(86, 176, 124), 'FOUR DIMENSIONS'],
  Gambit: [c(232, 224, 200), c(28, 26, 30), 'THE CHESS WORLD'],
  Circuitra: [c(24, 52, 40), c(10, 18, 16), 'THE MACHINE WORLD'],
  Osseon: [c(0, 140, 186), c(52, 36, 28), 'THE BONE WORLD'],
  Tempus: [c(214, 184, 128), c(86, 102, 88), 'THE TIME WORLD'],
  Null: [c(60, 60, 72), c(14, 12, 20), 'BEING DELETED'],
  Corridor: [c(206, 184, 140), c(80, 120, 110), 'ENDLESS SCHOOL HALLS'],
  Mire: [c(116, 84, 52), c(64, 46, 30), 'NEVER STAND STILL'],
  Midden: [c(128, 120, 100), c(78, 110, 60), 'JUST TRASH. IT STINKS'],
  Derma: [c(220, 166, 140), c(180, 110, 96), 'IT LOOKS AT YOU'],
  Lethe: [c(122, 16, 40), c(70, 6, 24), 'YOU WILL FORGET'],
  Empyrean: [c(250, 240, 214), c(120, 24, 14), 'WHAT YOU DID'],
  Loom: [c(196, 168, 128), c(150, 80, 72), 'THE WOVEN WORLD'],
  Murmur: [c(54, 62, 84), c(16, 18, 30), 'BE VERY QUIET'],
  Swarm: [c(24, 26, 36), c(6, 7, 11), 'IT NEVER KEEPS STILL'], Slant: [c(110, 84, 70), c(40, 36, 78), 'DOWN IS SIDEWAYS'], Foldrock: [c(238, 230, 208), c(120, 150, 190), 'PAPER THIN'],
};
const UNKNOWN = [c(66, 104, 224), c(40, 40, 80), ''];

export const css = ([r, g, b, a = 255], alpha = a) => `rgba(${r},${g},${b},${alpha / 255})`;
export const mainColor = name => (STYLE[name] || UNKNOWN)[0];
export const blurb = name => (STYLE[name] || UNKNOWN)[2];

/** A planet's colour, lifted if it is too dark to read against space. */
export function brightColor(name) {
  let [r, g, b] = mainColor(name);
  for (let i = 0; i < 4 && r * 3 + g * 6 + b < 1300; i++) {
    r += Math.trunc((255 - r) / 4);
    g += Math.trunc((255 - g) / 4);
    b += Math.trunc((255 - b) / 4);
  }
  return c(r, g, b);
}

class Pixels {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
    this.color = WHITE;
  }

  plot(x, y, color = this.color) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.data;
    const a = color[3] / 255, under = d[i + 3] / 255, out = a + under * (1 - a);
    if (out === 0) return;
    for (let k = 0; k < 3; k++) d[i + k] = (color[k] * a + d[i + k] * under * (1 - a)) / out;
    d[i + 3] = out * 255;
  }

  get(x, y) {
    const i = (y * this.w + x) * 4;
    return this.data.subarray(i, i + 4);
  }

  rect(x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.plot(i, j);
  }

  oval(x, y, w, h) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const dx = (i + 0.5) / (w / 2) - 1, dy = (j + 0.5) / (h / 2) - 1;
        if (dx * dx + dy * dy <= 1) this.plot(x + i, y + j);
      }
    }
  }

  line(x0, y0, x1, y1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) this.plot(Math.round(x0 + (x1 - x0) * i / steps), Math.round(y0 + (y1 - y0) * i / steps));
  }

  polygon(xs, ys) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
        let inside = false;
        for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) {
          if ((ys[i] > y) !== (ys[j] > y) && x < (xs[j] - xs[i]) * (y - ys[i]) / (ys[j] - ys[i]) + xs[i]) inside = !inside;
        }
        if (inside) this.plot(x, y);
      }
    }
  }

  toCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    canvas.getContext('2d').putImageData(new ImageData(this.data, this.w, this.h), 0, 0);
    return canvas;
  }
}

const idiv = (a, b) => Math.trunc(a / b);

function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) & 0xffff) / 65536;
}

function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), d = hash(xi, yi + 1, s), e = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy;
}

const fbm = (x, y, s) => noise(x / 18, y / 18, s) * 0.6 + noise(x / 8, y / 8, s + 1) * 0.3 + noise(x / 4, y / 4, s + 2) * 0.1;

function fill(at) {
  const g = new Pixels(T, T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) g.plot(x, y, at(x, y));
  return g;
}

/** Little bones at the given (x, y) pairs. */
function bones(g, color, ...at) {
  g.color = color;
  for (let i = 0; i + 1 < at.length; i += 2) {
    const x = at[i], y = at[i + 1];
    g.rect(x, y, 12, 2);
    g.rect(x - 2, y - 2, 3, 3); g.rect(x - 2, y + 1, 3, 3);
    g.rect(x + 11, y - 2, 3, 3); g.rect(x + 11, y + 1, 3, 3);
  }
}

/** The flat map of each planet's ground. `r` calls are kept in the Java order so the details match. */
const GROUND = {
  Loom() {
    return fill((x, y) => {
      const over = (idiv(x, 3) + idiv(y, 3)) & 1, band = idiv(over ? y : x, 14);
      if (hash(band, over, 71) > 0.8) return hash(band, over, 72) > 0.5 ? c(150, 80, 72) : c(78, 110, 128);
      return ((over ? x : y) & 1) ? c(176, 148, 110) : c(204, 178, 138);
    });
  },
  Murmur() {
    return fill((x, y) => {
      for (const [mx, my] of [[34, 38], [64, 60]]) { // two noises ringing in the dark
        const dx = Math.abs(x - mx), dy = Math.abs(y - my), d = Math.max(dx, dy, (dx + dy) * 0.72);
        if (d < 22 && idiv(d, 4) % 2 === 1) return c(150, 206, 232);
        if (d < 22) return c(62, 70, 90);
      }
      return hash(x, y, 73) > 0.9 ? c(26, 30, 46) : c(14, 16, 28);
    });
  },
  Osseon(r) {
    const g = fill((x, y) => {
      const h = fbm(x, y, 41) + 0.12 - Math.hypot(x - 44, y - 48) / 260;
      if (h > 0.52) return x > 52 && y > 40 && fbm(x, y, 9) > 0.46 ? (hash(x, y, 3) > 0.8 ? c(130, 160, 232) : c(74, 98, 196)) : hash(x, y, 4) > 0.72 ? c(86, 64, 50) : fbm(x, y, 7) > 0.5 ? c(64, 46, 36) : c(40, 28, 23);
      if (h > 0.49) return c(214, 255, 255);
      if (h > 0.43) return c(52, 224, 240);
      return fbm(x, y, 55) > 0.55 ? c(0, 140, 186) : c(0, 112, 160);
    });
    bones(g, c(232, 220, 190), 34, 36, 62, 60, 46, 66);
    g.color = c(220, 208, 178); g.rect(30, 28, 12, 8); g.rect(48, 60, 14, 7);
    g.color = c(140, 128, 104);
    for (let k = 0; k < 14; k++) {
      const x1 = 31 + r.nextInt(10), y1 = 29 + r.nextInt(6); g.rect(x1, y1, 2, 2);
      const x2 = 49 + r.nextInt(12), y2 = 61 + r.nextInt(5); g.rect(x2, y2, 2, 2);
    }
    return g;
  },
  Tempus() {
    return fill((x, y) => {
      const w = (fbm(x, y, 12) - 0.5) * 40;
      let col = x + w > 36 - (y - 48) * 0.1 ? c(214, 184, 128) : y + w > 50 ? c(86, 102, 88) : c(234, 234, 240);
      if (y + w > 82) col = c(92, 92, 100);
      if (hash(x, y, 2) > 0.965) col = c(idiv(col[0] * 3, 4), idiv(col[1] * 3, 4), idiv(col[2] * 3, 4));
      return col;
    });
  },
  Vigil() {
    const g = fill((x, y) => {
      const d = Math.hypot(x - 48, y - 48) + (fbm(x, y, 5) - 0.5) * 18;
      if (d < 29) return fbm(x, y, 8) > 0.52 ? c(112, 160, 108) : c(84, 132, 84);
      if (d < 31.5) return c(140, 240, 190);
      const blue = fbm(x, y, 21) > 0.5;
      return Math.abs(fbm(x, y, 21) - 0.5) < 0.02 ? c(150, 170, 255) : blue ? c(88, 134, 196) : fbm(x, y, 4) > 0.55 ? c(196, 150, 224) : c(158, 116, 196);
    });
    g.color = c(60, 30, 70); g.oval(34, 34, 28, 28);
    g.color = c(168, 112, 160); g.oval(36, 36, 24, 24);
    g.color = c(206, 160, 214);
    for (let k = 0; k < 16; k++) g.line(48, 48, 48 + Math.trunc(Math.cos(k * 0.39) * 11), 48 + Math.trunc(Math.sin(k * 0.39) * 11));
    g.color = c(12, 8, 20); g.oval(41, 41, 14, 14);
    g.color = WHITE; g.rect(43, 43, 3, 3);
    return g;
  },
  Flesheng() {
    return fill((x, y) => {
      const h = fbm(x, y, 77);
      if (h < 0.40) return c(168, 4, 14);
      if (h < 0.455) return c(238, 38, 38);
      if (h < 0.47) return c(255, 130, 120);
      if (Math.abs(noise(x / 11, y / 11, 3) - 0.5) < 0.025) return c(214, 60, 70);
      return hash(idiv(x, 2), idiv(y, 2), 6) > 0.7 ? c(92, 8, 18) : fbm(x, y, 2) > 0.6 ? c(110, 20, 34) : c(44, 3, 9);
    });
  },
  Corona() {
    return fill((x, y) => {
      if (Math.abs(noise(x / 13 + fbm(x, y, 1), y / 13, 15) - 0.5) < 0.05 || Math.abs(noise(x / 19, y / 19 + fbm(x, y, 2), 16) - 0.5) < 0.04) return c(70, 28, 140);
      const h = fbm(x * 1.4, y * 0.7, 33);
      return h > 0.62 ? c(224, 136, 128) : h > 0.5 ? c(168, 46, 52) : h > 0.4 ? c(132, 40, 74) : c(96, 24, 50);
    });
  },
  Tesseron(r) {
    const g = fill((x, y) => {
      if (x % 16 === 0 || y % 16 === 0) return c(110, 200, 180);
      const h = fbm(x, y, 61);
      if (h > 0.58) return hash(idiv(x, 4), idiv(y, 4), 1) > 0.5 ? c(86, 176, 124) : c(66, 150, 104);
      return hash(idiv(x, 4), idiv(y, 4), 2) > 0.8 ? c(70, 132, 146) : h > 0.46 ? c(48, 120, 126) : c(36, 92, 108);
    });
    for (let k = 0; k < 16; k++) {
      const x = 12 + r.nextInt(68), y = 12 + r.nextInt(68), w = 5 + r.nextInt(6);
      g.color = c(58, 168, 146); g.rect(x, y, w, w);
      g.color = c(140, 240, 200); g.rect(x, y, w, 2); g.rect(x, y, 2, idiv(w, 2) + 1);
    }
    return g;
  },
  Hollowhall() {
    const g = fill((x, y) => {
      const h = fbm(x, y, 90);
      return h > 0.6 ? c(96, 56, 140) : h > 0.44 ? c(74, 38, 112) : hash(x, y, 5) > 0.9 ? c(78, 44, 116) : c(54, 28, 86);
    });
    for (const x of [22, 38, 70]) {
      g.color = c(176, 164, 232, 110); g.rect(x, 8, 3, 44);
      g.color = c(32, 22, 52); g.rect(x - 4, 52, 11, 3); g.rect(x, 54, 3, 8);
    }
    g.color = c(26, 16, 40); g.rect(42, 52, 28, 18); g.polygon([40, 56, 72], [52, 40, 52]);
    g.color = c(255, 182, 72);
    for (let x = 45; x < 68; x += 6) for (let y = 55; y < 66; y += 6) g.rect(x, y, 3, 3);
    return g;
  },
  Gambit() {
    return fill((x, y) => {
      const cream = (idiv(x, 12) + idiv(y, 12)) % 2 === 0, crack = hash(idiv(x, 2), idiv(y, 2), 8) > 0.94, edge = x % 12 === 0 || y % 12 === 0;
      return cream ? (crack || edge ? c(200, 190, 164) : c(236, 226, 198)) : (crack || edge ? c(66, 62, 70) : c(34, 32, 38));
    });
  },
  Circuitra(r) {
    const g = fill((x, y) => hash(idiv(x, 3), idiv(y, 3), 11) > 0.86 ? c(24, 66, 42) : fbm(x, y, 3) > 0.55 ? c(18, 30, 24) : c(9, 12, 12));
    for (let k = 0; k < 26; k++) {
      const x = 8 + r.nextInt(80), y = 8 + r.nextInt(80), len = 8 + r.nextInt(30);
      g.color = k % 3 === 0 ? c(72, 214, 120) : c(46, 112, 74);
      g.rect(x, y, len, 2); g.rect(x + len - 2, y, 2, 4 + r.nextInt(16));
      g.color = c(150, 255, 190); g.rect(x - 1, y - 1, 3, 3);
    }
    return g;
  },
  Doodlum(r) {
    const g = fill((x, y) => x === 20 ? c(224, 120, 120) : y % 9 === 0 ? c(156, 194, 232) : c(244, 238, 222));
    g.color = c(70, 110, 200);
    for (let x = 0; x < T; x++) g.rect(x, 56 + Math.trunc(Math.sin(x * 0.12) * 9), 1, 6);
    const paint = [c(222, 70, 70), c(240, 190, 50), c(70, 150, 80), c(150, 90, 190)];
    for (let k = 0; k < 9; k++) {
      const x = 14 + r.nextInt(66), y = 12 + r.nextInt(66);
      g.color = paint[k % 4]; g.oval(x, y, 9, 8);
      for (let i = 0; i < 6; i++) { const dx = r.nextInt(15), dy = r.nextInt(14); g.rect(x - 3 + dx, y - 3 + dy, 2, 2); }
    }
    g.color = c(30, 28, 36); g.oval(52, 28, 15, 14);
    g.color = c(222, 70, 70); g.rect(54, 26, 11, 4);
    g.color = WHITE; g.rect(56, 33, 2, 3); g.rect(62, 33, 2, 3);
    return g;
  },
  Primer(r) {
    const g = fill((x, y) => {
      const a = (idiv(x, 6) + idiv(y, 6)) % 2 === 0;
      if (Math.abs(y - 48 - Math.sin(x * 0.07) * 7) < 6) return a ? c(200, 174, 122) : c(186, 160, 112);
      if (fbm(x, y, 14) < 0.34) return a ? c(46, 40, 86) : c(54, 46, 96);
      return a ? c(104, 172, 100) : c(92, 158, 92);
    });
    g.color = c(122, 122, 130); g.rect(56, 24, 18, 14);
    for (let k = 0; k < 30; k++) {
      g.color = k % 2 === 0 ? c(255, 226, 110) : c(244, 180, 220);
      const x = 10 + r.nextInt(76), y = 10 + r.nextInt(76);
      g.rect(x, y, 2, 2);
    }
    return g;
  },
  Null(r) {
    const g = fill((x, y) => hash(x, y, 70) > 0.9 ? c(76, 74, 84) : fbm(x, y, 71) > 0.55 ? c(48, 46, 54) : c(30, 29, 35));
    for (let k = 0; k < 20; k++) {
      g.color = k % 5 === 0 ? c(200, 80, 220) : k % 4 === 0 ? c(236, 232, 244) : c(4, 4, 8);
      const w = 3 + r.nextInt(7), x = 10 + r.nextInt(70), y = 10 + r.nextInt(70);
      g.rect(x, y, w, w);
    }
    return g;
  },
  Corridor() {
    return fill((x, y) => {
      const a = x % 24, b = y % 24;
      if ((a > 8 && a < 16) || (b > 8 && b < 16)) return (idiv(x, 3) + idiv(y, 3)) % 2 === 0 ? c(214, 198, 164) : c(196, 180, 146);
      return x % 4 === 0 ? c(52, 94, 88) : (b > 5 && b <= 8) || b > 21 ? c(80, 134, 122) : c(64, 78, 88);
    });
  },
  Mire(r) {
    const g = fill((x, y) => {
      const h = fbm(x, y, 24);
      return h > 0.6 ? c(48, 56, 28) : h < 0.42 ? (hash(x, y, 26) > 0.93 ? c(70, 78, 56) : c(30, 34, 22)) : fbm(x, y, 25) > 0.55 ? c(66, 46, 28) : c(54, 38, 22);
    });
    for (let k = 0; k < 12; k++) {
      const x = 10 + r.nextInt(72), y = 10 + r.nextInt(72);
      g.color = c(70, 54, 40); g.rect(x, y, 1, 7); g.rect(x - 2, y + 1, 5, 1);
    }
    g.color = c(220, 255, 130);
    for (let k = 0; k < 9; k++) { const x = 12 + r.nextInt(70), y = 12 + r.nextInt(70); g.rect(x, y, 2, 2); }
    return g;
  },
  Midden(r) {
    const junk = [c(80, 66, 50), c(50, 74, 80), c(98, 100, 80), c(60, 86, 50)];
    const g = fill((x, y) => {
      const h = fbm(x, y, 30);
      if (hash(idiv(x, 2), idiv(y, 2), 31) > 0.86) return junk[Math.trunc(hash(x, y, 32) * 4)];
      return h > 0.6 ? c(66, 82, 48) : h > 0.5 ? c(46, 60, 36) : c(54, 62, 40);
    });
    g.color = c(40, 70, 24, 120);
    for (let k = 0; k < 11; k++) {
      const x = r.nextInt(76), y = r.nextInt(80), w = 20 + r.nextInt(14), h = 9 + r.nextInt(6);
      g.oval(x, y, w, h);
    }
    return g;
  },
  Derma(r) {
    const g = fill((x, y) => Math.abs(noise(x / 14, y / 14, 52) - 0.5) < 0.012 ? c(204, 150, 126) : c(222, 168, 142));
    for (let k = 0; k < 6; k++) {
      const x = 10 + r.nextInt(72), y = 10 + r.nextInt(72);
      g.color = c(110, 66, 50); g.oval(x, y, 6, 5);
    }
    g.color = c(70, 46, 36);
    for (let k = 0; k < 14; k++) { const x = 8 + r.nextInt(80), y = 8 + r.nextInt(80); g.rect(x, y, 1, 5); }
    return g;
  },
  Lethe() {
    const g = fill((x, y) => hash(idiv(x, 2), y, 40) > 0.82 ? c(140, 24, 50) : fbm(x, y, 41) > 0.52 ? c(122, 14, 38) : c(96, 8, 28));
    bones(g, c(244, 238, 224), 18, 30, 52, 22, 60, 52, 28, 62, 48, 72);
    g.color = c(244, 238, 224); g.oval(38, 36, 15, 13); g.rect(42, 46, 8, 6);
    g.color = c(96, 8, 28); g.rect(41, 41, 4, 4); g.rect(48, 41, 4, 4);
    return g;
  },
  Slant() {
    const g = fill((x, y) => (y % 14 < 7 ? (fbm(x, y, 95) > 0.5 ? c(120, 92, 76) : c(92, 70, 62)) : (hash(idiv(x, 2), idiv(y, 2), 96) > 0.9 ? c(200, 160, 110) : c(74, 56, 52))));
    g.color = c(40, 36, 78); g.rect(44, 0, 20, T);
    for (let k = 0; k < 5; k++) { g.color = c(255, 196, 96); g.rect(40, 8 + k * 11, 4, 4); }
    return g;
  },
  Foldrock() {
    const g = fill((x, y) => ((x + y) % 16 < 1 || Math.abs(x - y * 0.6 - 18) < 1 ? c(150, 170, 200) : fbm(x, y, 97) > 0.55 ? c(246, 240, 224) : c(232, 222, 196)));
    for (let k = 0; k < 4; k++) { g.color = c(120, 150, 190); g.rect(0, 10 + k * 14, T, 1); }
    return g;
  },
  Swarm() {
    const g = fill((x, y) => hash(idiv(x, 2), idiv(y, 2), 90) > 0.93 ? c(70, 170, 220) : fbm(x + 20, y, 91) > 0.55 ? c(34, 38, 52) : c(14, 15, 22));
    g.color = c(4, 5, 9); g.rect(0, 40, T, 7);
    for (let k = 0; k < 6; k++) { g.color = c(44, 50, 70); g.rect(10 + k * 14, 52 - (k % 3) * 6, 5, 6 + (k % 3) * 6); }
    return g;
  },
  Empyrean() {
    return fill((x, y) => {
      const edge = 52 + Math.sin(x * 0.09) * 5;
      if (y < edge - 1) return fbm(x * 1.5, y * 2.2, 67) > 0.56 ? c(255, 252, 236) : c(240, 224, 180);
      if (y < edge + 1) return c(255, 200, 60);
      const h = Math.abs(noise(x / 9, y / 9, 68) - 0.5);
      return h < 0.03 ? c(255, 140, 30) : fbm(x, y, 69) > 0.55 ? c(80, 26, 18) : c(54, 14, 10);
    });
  },
};

/** A thin glow round some planets. */
const AIR = {
  Midden: c(130, 220, 60, 170),
  Osseon: c(120, 240, 250, 140),
  Vigil: c(190, 130, 240, 150),
  Flesheng: c(255, 80, 80, 120),
};

/** Wrap the flat map round a ball, lit from the upper left in four dithered steps. */
function ball(map, name) {
  const g = new Pixels(N, N);
  const mid = (N - 1) / 2, r = N / 2 - 1.5;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const nx = (x - mid) / r, ny = (y - mid) / r, d = Math.hypot(nx, ny);
      if (d > 1) {
        if (AIR[name] && d <= 1.07) g.plot(x, y, AIR[name]);
        continue;
      }
      const lat = Math.asin(ny), cos = Math.max(0.05, Math.cos(lat)), lon = Math.asin(Math.max(-1, Math.min(1, nx / cos)));
      const tx = Math.trunc(T / 2 + lon / (Math.PI / 2) * 42), ty = Math.trunc(T / 2 + lat / (Math.PI / 2) * 42);
      const col = map.get(Math.max(0, Math.min(T - 1, tx)), Math.max(0, Math.min(T - 1, ty)));
      const light = 1 - Math.max(0, Math.hypot(nx + 0.4, ny + 0.45) - 0.35) * 0.55;
      const stepped = Math.floor(light * 4 + (BAYER[(y % 4) * 4 + x % 4] / 16 - 0.5)) / 4;
      let k = Math.max(0.3, Math.min(1.15, stepped + 0.1));
      if (d > 0.95) k *= 0.62;
      g.plot(x, y, c(Math.trunc(Math.min(255, col[0] * k)), Math.trunc(Math.min(255, col[1] * k)), Math.trunc(Math.min(255, col[2] * k))));
    }
  }
  return g;
}

const made = new Map();

/** The 48 x 48 picture of a planet. Draw it with image smoothing off. */
export function globe(name) {
  let picture = made.get(name);
  if (!picture) {
    const ground = GROUND[name] || (() => fill((x, y) => fbm(x, y, 1) > 0.52 ? mainColor(name) : (STYLE[name] || UNKNOWN)[1]));
    picture = ball(ground(new JavaRandom(javaHash(name) & 0xffff)), name).toCanvas();
    made.set(name, picture);
  }
  return picture;
}
