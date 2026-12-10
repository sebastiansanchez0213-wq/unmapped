// Who holds what out in the galaxies (cosmos.js): many peoples, their borders, and how they stand with each other.

import { hash, fbm } from '../sim/smallplanet.js';

const C = (name, r, g, b) => ({ name, colour: [r, g, b] });
// per galaxy: the peoples, then how they stand: ['war' | 'enslaves' | 'rules' | 'peace', a, b]
const GALAXY = [
  { // THE LATTICE
    who: [C('VEYRIM', 80, 190, 255), C('SKARN HOLD', 255, 80, 70), C('OOLU', 120, 240, 150), C('THE TESSIK', 255, 200, 70), C('MOTH CHOIR', 200, 120, 255), C('HUUN', 255, 140, 200)],
    ties: [['war', 0, 1], ['enslaves', 1, 3], ['rules', 0, 2], ['peace', 2, 4], ['war', 1, 5], ['peace', 0, 4]],
  },
  { // HALO OF NINE
    who: [C('NINEFOLD COURT', 255, 170, 60), C('IXA SWARM', 130, 255, 90), C('CORAL KINGS', 255, 100, 140), C('VOSS', 90, 160, 255), C('THE UNHATCHED', 235, 235, 120), C('GLEIR', 100, 240, 230), C('PALE ORDER', 220, 220, 240)],
    ties: [['rules', 0, 3], ['rules', 0, 5], ['war', 0, 1], ['enslaves', 1, 4], ['war', 2, 1], ['peace', 0, 2], ['enslaves', 6, 4], ['war', 6, 3]],
  },
  { // THE FURNACE
    who: [C('ORUN', 255, 120, 40), C('KRAAL', 220, 40, 60), C('SLAG TYRANTS', 190, 90, 255), C('EMBERLINGS', 255, 220, 90), C('TIDE EXILES', 60, 170, 255), C('RUST SAINTS', 190, 130, 80), C('NHEM', 110, 230, 120)],
    ties: [['war', 0, 1], ['war', 1, 2], ['war', 0, 2], ['enslaves', 0, 3], ['enslaves', 1, 5], ['enslaves', 2, 6], ['war', 4, 1], ['peace', 4, 3]],
  },
  { // GLASSMIND: one mind, and the few it keeps
    who: [C('THE STILL THINKERS', 200, 150, 255), C('DREAMKEPT', 130, 220, 255), C('OUTSIDERS', 255, 130, 100)],
    ties: [['rules', 0, 1], ['war', 0, 2]],
  },
  { // VERDANCE: all at peace
    who: [C('GARDENERS', 110, 235, 140), C('POLLEN FOLK', 255, 220, 100), C('ROOT SENATE', 190, 150, 90), C('MIRLO', 100, 200, 255), C('SOFT CHORUS', 255, 150, 210)],
    ties: [['peace', 0, 1], ['peace', 0, 2], ['peace', 1, 3], ['peace', 2, 4], ['peace', 3, 4]],
  },
  { // THE WEAVE
    who: [C('THREADWRIGHTS', 255, 120, 220), C('SHEAR CULT', 255, 70, 70), C('LOOMBORN', 150, 130, 255), C('KNOT TRADERS', 255, 200, 80), C('FRAYED', 130, 240, 200), C('SILK EMPIRE', 230, 230, 255)],
    ties: [['war', 0, 1], ['war', 5, 1], ['peace', 0, 5], ['rules', 0, 2], ['enslaves', 1, 4], ['peace', 3, 0], ['peace', 3, 5]],
  },
  { // AFTERGLOW
    who: [C('THE ARCHIVE', 255, 225, 110), C('REMEMBERED', 150, 230, 255), C('DELETERS', 255, 80, 130), C('ECHO CLANS', 160, 255, 140)],
    ties: [['rules', 0, 1], ['war', 0, 2], ['war', 3, 2], ['peace', 0, 3]],
  },
  { // THE CROWNING: one people owns the rest
    who: [C('THE UNNAMED', 255, 255, 255), C('HERALDS', 120, 230, 255), C('BUILDERS', 255, 190, 90), C('SINGERS', 255, 130, 220), C('THE LAST FREE', 120, 255, 130)],
    ties: [['rules', 0, 1], ['enslaves', 0, 2], ['enslaves', 0, 3], ['war', 0, 4]],
  },
];

const cache = new Map();

/** Galaxy `g`'s politics over its stars: { who, ties, owner[star], seat[people] }. */
export function politics(g, stars) {
  let p = cache.get(g);
  if (p) return p;
  const { who, ties } = GALAXY[g];
  // capitals spread out: each new one is the star farthest from those already taken
  const seat = [Math.floor(hash(g, 1, 90) * stars.length)];
  while (seat.length < who.length) {
    let best = 0, far = -1;
    stars.forEach((s, n) => {
      const d = Math.min(...seat.map(k => Math.hypot(s.x - stars[k].x, (s.y - stars[k].y) * 1.5)));
      if (d > far) { far = d; best = n; }
    });
    seat.push(best);
  }
  // the strong reach farther
  const strength = who.map((_, i) => 0.8 + hash(g, i, 91) * 0.4 + ties.filter(t => (t[0] === 'enslaves' || t[0] === 'rules') && t[1] === i).length * 0.25);
  const owner = stars.map(s => {
    let best = 0, near = 1e9;
    seat.forEach((k, i) => { const d = Math.hypot(s.x - stars[k].x, (s.y - stars[k].y) * 1.5) / strength[i]; if (d < near) { near = d; best = i; } });
    return best;
  });
  cache.set(g, p = { who, ties, owner, seat });
  return p;
}

export const tie = (p, a, b) => p.ties.find(t => (t[1] === a && t[2] === b) || (t[1] === b && t[2] === a));
export const enemies = (p, a) => p.ties.filter(t => t[0] === 'war' && (t[1] === a || t[2] === a)).map(t => (t[1] === a ? t[2] : t[1]));
export const master = (p, a) => p.ties.find(t => (t[0] === 'enslaves' || t[0] === 'rules') && t[2] === a);

/** How people `a` stand, one short line for each kind of tie. */
export function standing(p, a) {
  const name = i => p.who[i].name, out = [];
  const m = master(p, a);
  if (m) out.push(m[0] === 'enslaves' ? `ENSLAVED BY ${name(m[1])}` : `RULED BY ${name(m[1])}`);
  for (const [word, kind] of [['ENSLAVES', 'enslaves'], ['RULES', 'rules']]) {
    const under = p.ties.filter(t => t[0] === kind && t[1] === a).map(t => name(t[2]));
    if (under.length) out.push(`${word} ${under.join(', ')}`);
  }
  const foes = enemies(p, a).map(name);
  if (foes.length) out.push(`AT WAR: ${foes.join(', ')}`);
  const friends = p.ties.filter(t => t[0] === 'peace' && (t[1] === a || t[2] === a)).map(t => name(t[1] === a ? t[2] : t[1]));
  if (friends.length) out.push(`AT PEACE: ${friends.join(', ')}`);
  return out;
}

/** The enemy pressing on star `n`, if any: the nearest star within reach held by a people its owner is at war with. */
export function front(p, stars, n) {
  const mine = p.owner[n], foes = enemies(p, mine);
  let best = null, near = 120;
  stars.forEach((s, k) => {
    const d = Math.hypot(s.x - stars[n].x, s.y - stars[n].y);
    if (foes.includes(p.owner[k]) && d < near) { near = d; best = p.owner[k]; }
  });
  return best;
}

const maps = new Map();
/** The borders as a picture `w` by `h`, one dot to `s` screen pixels: soft fills, bright edges, stripes on the
 *  conquered. Also where the fighting is. */
export function borders(g, stars, p, w, h, s) {
  let m = maps.get(g);
  if (m) return m;
  const image = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = image.getContext('2d'), out = ctx.createImageData(w, h), at = new Int8Array(w * h).fill(-1), fade = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i * s + (fbm(i, j, 14, g + 1) - 0.5) * 70, y = j * s + (fbm(i, j, 14, g + 30) - 0.5) * 70; // so no border runs straight
    let near = 1e9, who = -1;
    stars.forEach((st, n) => { const d = Math.hypot(st.x - x, (st.y - y) * 1.25); if (d < near) { near = d; who = p.owner[n]; } });
    if (near < 54) { at[j * w + i] = who; fade[j * w + i] = Math.min(1, (54 - near) / 18); }
  }
  const fighting = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, a = at[k];
    if (a < 0) continue;
    let edge = false, war = -1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + dx, y = j + dy, b = x >= 0 && y >= 0 && x < w && y < h ? at[y * w + x] : -1;
      if (b === a) continue;
      edge = true;
      if (b >= 0 && tie(p, a, b)?.[0] === 'war') war = b;
    }
    const m2 = master(p, a);
    let col = p.who[a].colour, alpha = edge ? 215 : 62;
    if (!edge && m2 && (i + j) % 6 < (m2[0] === 'enslaves' ? 3 : 1)) { col = p.who[m2[1]].colour; alpha = 105; }
    if (war >= 0) { col = [255, 235, 200]; alpha = 230; if (hash(i, j, 92) > 0.8) fighting.push([i, j, a, war]); }
    out.data[k * 4] = col[0]; out.data[k * 4 + 1] = col[1]; out.data[k * 4 + 2] = col[2]; out.data[k * 4 + 3] = alpha * Math.max(0.25, fade[k]);
  }
  ctx.putImageData(out, 0, 0);
  maps.set(g, m = { image, fighting });
  return m;
}
