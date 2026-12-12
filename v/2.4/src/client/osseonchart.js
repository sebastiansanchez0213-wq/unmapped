// The finer detail on Osseon's map (the M key): hills and dunes, deeper and shallower sea, the old bones and rocks lying
// about, the roads between places, the names of the country and a compass. Painted once, in square dots.

import * as O from '../sim/osseon.js';
import * as Towns from '../sim/towns.js';
import { fbm, hash } from '../sim/smallplanet.js';

const SEA = 0, BLUE = 1;

/** Shade one spot of the chart: land rises in banded hills lit from the north west; the sea pales over the shallows. */
export function landColour(kinds, cols, rows, i, j, base) {
  const kind = kinds[j * cols + i];
  const at = (x, y) => kinds[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))];
  if (kind === SEA) {
    const shallow = [4, 9].find(r => at(i - r, j) !== SEA || at(i + r, j) !== SEA || at(i, j - r) !== SEA || at(i, j + r) !== SEA);
    const add = shallow === 4 ? 38 : shallow === 9 ? 18 : Math.floor(fbm(i, j, 60, 5) * 4) * 8 - 18;
    return base.map(v => Math.max(0, Math.min(255, v + add)));
  }
  const high = fbm(i, j, 34, 11), before = fbm(i - 3, j - 3, 34, 11);
  const light = Math.max(-18, Math.min(22, (high - before) * 380)) + (Math.floor(high * 6) - 3) * 5;
  const contour = Math.floor(high * 9) !== Math.floor(before * 9) ? -9 : 0;
  return base.map(v => Math.max(0, Math.min(255, v + light + contour)));
}

export function decorate(m, kinds, cols, rows, k) {
  const R = (x, y, w, h, c) => { m.fillStyle = c; m.fillRect(Math.round(x), Math.round(y), w, h); };
  const kindAt = (px, py) => kinds[Math.max(0, Math.min(rows - 1, py >> 1)) * cols + Math.max(0, Math.min(cols - 1, px >> 1))];
  const busy = (px, py) => O.cityAt(px / k, py / k) || Towns.bay(px / k, py / k) > 0.2;
  const w = cols * 2, h = rows * 2;
  for (let gy = 10; gy < h - 10; gy += 34) for (let gx = 10; gx < w - 10; gx += 38) {
    const x = gx + Math.floor(hash(gx, gy, 1) * 24), y = gy + Math.floor(hash(gy, gx, 2) * 22), r = hash(gx, gy, 3), kind = kindAt(x, y);
    if (busy(x, y) || [[-10, 0], [10, 0], [0, -8], [0, 8]].some(([dx, dy]) => kindAt(x + dx, y + dy) !== kind)) continue;
    if (kind === SEA) {
      if (r < 0.4) for (const dx of [0, 10]) { R(x + dx, y, 3, 2, '#5cd0e8'); R(x + dx + 3, y - 2, 4, 2, '#5cd0e8'); R(x + dx + 7, y, 3, 2, '#5cd0e8'); }
    } else if (kind === BLUE) {
      if (r < 0.5) { R(x, y - 6, 2, 8, '#c8dcff'); R(x - 4, y - 4, 2, 4, '#c8dcff'); R(x + 4, y - 8, 2, 6, '#c8dcff'); R(x - 4, y - 1, 10, 2, '#9cb4f0'); }
    } else if (r < 0.13) { // a ribcage in the sand
      R(x - 8, y, 18, 2, '#d8c8a4');
      for (const dx of [-6, -1, 4]) { R(x + dx, y - 6, 2, 6, '#d8c8a4'); R(x + dx + 2, y - 8, 2, 2, '#d8c8a4'); R(x + dx, y + 2, 2, 4, '#8c7458'); }
      R(x + 10, y - 3, 6, 6, '#d8c8a4'); R(x + 12, y - 1, 2, 2, '#281c18');
    } else if (r < 0.4) { // a ridge of dunes
      for (let n = 0; n < 7; n++) { R(x + n * 2, y - n, 2, 2, '#8c6c50'); R(x + 14 + n * 2, y - 7 + n, 2, 2, '#1c120e'); }
    } else if (r < 0.52) { // rocks
      R(x, y - 4, 8, 6, '#7c6458'); R(x + 2, y - 6, 4, 2, '#a88c78'); R(x + 8, y - 1, 5, 4, '#5c483c'); R(x, y + 2, 14, 2, '#1c120e');
    } else if (r < 0.6) { // soul flames
      R(x, y - 5, 2, 6, '#50d8ff'); R(x - 2, y - 2, 6, 3, '#50d8ff'); R(x, y - 1, 2, 2, '#e0ffff');
    }
  }
  // the roads people have worn between places (dashed), and the ferry lanes over water (pale)
  const road = (a, b, bend) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.floor(len * k / 3);
    for (let n = 0; n <= steps; n++) {
      const t = n / steps, s = Math.sin(t * Math.PI), x = (a[0] + (b[0] - a[0]) * t + s * bend + Math.sin(t * 23) * 350) * k, y = (a[1] + (b[1] - a[1]) * t - s * bend * 0.6 + Math.cos(t * 17) * 300) * k;
      if (n % 5 > 2 || busy(x, y)) continue;
      R(x - 2, y - 2, 4, 4, kindAt(x | 0, y | 0) === SEA ? '#d0f4ff' : '#e0b884');
    }
  };
  const [gloam, teal] = Towns.TOWNS, pad = [O.PAD.x, O.PAD.y];
  road(pad, O.ASHWRIGHT, 1500);
  road([gloam.x + 3000, gloam.y + 800], O.RING, 2500);
  road(O.RING, pad, -2200);
  road(pad, O.DESK, 2600);
  road(O.DESK, [teal.x - 2000, teal.y + 2200], -1800);
  road(O.RING, O.ASHWRIGHT, -2800);
  // the names of the country
  const name = (text, x, y, colour) => {
    m.font = 'bold 19px monospace';
    m.textAlign = 'center';
    m.fillStyle = 'rgba(10,8,16,0.7)';
    m.fillText(text, x * k + 2, y * k + 2);
    m.fillStyle = colour;
    m.fillText(text, x * k, y * k);
  };
  name('T H E   A C I D   S E A', 52000, 9000, '#b8f0ff');
  name('SOUL SAND VALLEY', 20000, 40000, '#d8b898');
  name('THE BLUESAND SHORE', 58000, 39000, '#dce8ff');
  name('THE BONE FLATS', 40000, 21000, '#d8b898');
  name('THE FAR SHOALS', 82000, 18000, '#b8f0ff');
  // a compass in the corner
  const cx = w - 70, cy = 80;
  for (let n = 0; n < 34; n += 2) { const half = Math.max(2, 10 - n * 0.28); R(cx - half / 2, cy - n - 2, half, 2, '#f0d890'); R(cx - half / 2, cy + n, half, 2, '#a89060'); R(cx + n, cy - half / 2, 2, half, '#a89060'); R(cx - n - 2, cy - half / 2, 2, half, '#a89060'); }
  R(cx - 6, cy - 6, 12, 12, '#382818'); R(cx - 3, cy - 3, 6, 6, '#f0d890');
  m.font = 'bold 20px monospace'; m.fillStyle = '#fff'; m.fillText('N', cx, cy - 44);
}