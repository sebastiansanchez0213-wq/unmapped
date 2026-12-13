// FLESHENG (Flesheng.java): the world of living flesh. Take white tissue from the grove's trees, blood from the sea,
// and the meat of a shok that has thrown itself onto dry land. The living ground eats whoever stands on it, the sea
// burns, and the Wrangler guards the white trees. No drawing, no input.

import { gain } from './bag.js';
import * as L from './fleshland.js';
import * as M from './mites.js';
import * as King from './shokking.js';
import { nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';

const HOLD = 150, REACH = 90, FEET = 14;
export const EAT_AFTER = 105, WARN_FROM = 37, SWALLOW = 125, BURN = 30;
const STRAND = 420, CUT = 65;
export const EMERGE = 150, DIVE = 120;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const tenth = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const reset = player => Object.assign(player, { sink: 0, off: 0, eaten: null, burn: 0, hold: 0, holdOn: null, biome: -2 });

function create(state) {
  return {
    up: farSideUp(airlockRoom(state.aboard.layout)), clock: 0, tissue: 0, blood: 0, meat: 0, sap: 0, cut: {},
    shok: null, wait: 600, wr: { state: 'hidden', t: 0, wounds: 0, angry: false, x: 0, y: 0, mx: 0, my: 0, cool: 0 }, blob: null,
  };
}

function die(state, ws, player, how) {
  if ((player.hover?.on || player.untouched)) { player.eaten = null; return; }
  Object.assign(player, { x: ws.home.x, y: ws.home.y, frozen: 60 });
  reset(player);
  player.zapped = (player.zapped ?? 0) + 1;
  ws.cut = {};
  ws.shok = null;
  ws.king = null;
  ws.wait = 600;
  ws.pests = [];
  ws.grovePests = 0;
  Object.assign(ws.wr, { state: 'hidden', angry: false, t: 0 });
  ws.blob = null;
  say(player, `${how}. YOU WAKE BESIDE THE ROCKET`);
}

/** Shoved along (dx, dy), stopping short of anything solid. */
function shove(ws, player, dx, dy, far, stun) {
  const d = Math.hypot(dx, dy) || 1;
  for (let k = 0; k < far / 5; k++) {
    const x = player.x + dx / d * 5, y = player.y + dy / d * 5;
    if (solid(ws, x, y) || L.isSea(x, y)) break;
    player.x = x;
    player.y = y;
  }
  player.frozen = Math.max(player.frozen, stun);
}

function solid(ws, x, y) {
  if (x < 20 || y < 20 || x > L.MW - 20 || y > L.MH - 20) return true;
  return L.treesIn(ws.up, x - 50, y - 20, x + 50, y + 175).some(t => Math.abs(x - t.x) < L.treeHalf(t) * 0.35 + 12 && y > t.y - t.h * 0.9 + 14 && y < t.y + 8);
}

// ---- harvesting ----

function ocean(px, py) {
  let best = null, bd = REACH + 1;
  for (let dy = -90; dy <= 90; dy += 6) {
    for (let dx = -90; dx <= 90; dx += 6) {
      const d = Math.hypot(dx, dy);
      if (d <= REACH && d < bd && L.isSea(px + dx, py + dy)) { bd = d; best = [px + dx, py + dy]; }
    }
  }
  return best;
}

/** What holding E would work on: {kind, key, x, y}. */
function inReach(state, ws, player) {
  const px = player.x, py = player.y, s = ws.shok, w = ws.wr;
  if (player.eaten) return null;
  const k = ws.king;
  if (k?.state === 'stranded' && Math.hypot(px - k.x, py - k.y) <= King.REACH) return { kind: 'king', key: 'king', x: px, y: py - 50 };
  if (King.atStake(ws, player)) return { kind: 'stake', key: 'stake', x: ws.stake[0], y: ws.stake[1] - 96 };
  if (s?.state === 'stranded' && Math.hypot(px - s.x, py - s.y) < 170) return { kind: 'shok', key: 'shok', x: s.x, y: s.y - 60 };
  if (w.state === 'sprawled' && Math.hypot(px - w.x, py - w.y) < 80) return { kind: 'wrangler', key: 'wr', x: w.x, y: w.y - 100 };
  let tree = null, td = REACH;
  for (const t of L.treesIn(ws.up, px - 100, py - 100, px + 100, py + 100)) {
    const d = Math.hypot(t.x - px, t.y - py);
    if (d <= td && !ws.cut[t.id]) { td = d; tree = t; }
  }
  if (tree) return { kind: 'tree', key: `t${tree.id}`, tree, x: tree.x, y: tree.y - 40 };
  const treat = M.treatsNear(ws, px, py, 45)[0];
  if (treat) return { kind: 'treat', key: treat.id, treat, x: treat.x, y: treat.y - 24 };
  const mite = M.miteInReach(ws, px, py, 50);
  if (mite) return { kind: 'mite', key: `m${mite.id}`, mite: mite.id, x: mite.m.x, y: mite.m.y - 34 };
  const water = ocean(px, py);
  return water ? { kind: 'sea', key: 'sea', x: water[0], y: water[1] - 10 } : null;
}

function harvest(state, ws, player) {
  const t = player.keys?.e && !(player.frozen > 0) ? inReach(state, ws, player) : null;
  if (!t || !['tree', 'sea', 'mite'].includes(t.kind)) { player.hold = 0; player.holdOn = null; return; }
  if (player.holdOn !== t.key) { player.holdOn = t.key; player.hold = 0; }
  player.hold += 1 / HOLD;
  if (player.hold < 1) return;
  player.hold = 0;
  if (t.kind === 'sea') {
    ws.blood++;
    gain(state, player, 'ocean_blood');
    say(player, `+1 OCEAN BLOOD (${ws.blood})`);
    return;
  }
  if (t.kind === 'mite') {
    state.primer.drops.push({ type: 'mite_meat', on: 'Flesheng', x: Math.round(player.x), y: Math.round(player.y + 16) });
    M.harvestMite(ws, t.mite);
    say(player, 'THE MITE LEFT ITS MEAT (E TAKES IT)');
    return;
  }
  ws.cut[t.tree.id] = 1;
  M.pestFromTree(state, ws, t.tree.x, t.tree.y, t.tree.kind === 'white');
  if (t.tree.kind === 'white') {
    ws.tissue++;
    gain(state, player, 'white_tissue');
    say(player, `+1 WHITE TISSUE (${ws.tissue})`);
    ws.wr.angry = true; // the Wrangler guards them
  } else {
    ws.sap++;
    gain(state, player, 'tree_blood');
    say(player, '+1 TREE BLOOD');
  }
  const s = ws.shok; // the shok hears it
  if (s && (s.state === 'hunting' || s.state === 'charging') && Math.hypot(t.tree.x - s.x, t.tree.y - s.y) < 1200) s.heading = tenth(Math.atan2(t.tree.y - s.y, t.tree.x - s.x));
}

// ---- the shok ----

const turn = (from, to, most) => from + clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -most, most);

function spawnShok(state, ws, out) {
  const p = out[Math.floor(nextRandom(state) * out.length)];
  for (let k = 0; k < 30; k++) {
    const x = p.x + nextRandom(state) * 840 - 420, y = p.y + nextRandom(state) * 480 - 240;
    if (Math.hypot(x - p.x, y - p.y) < 120 || !L.isSea(x, y) || !L.isSea(x - 100, y) || !L.isSea(x + 100, y)) continue;
    return { state: 'emerging', t: 0, x: Math.round(x), y: Math.round(y), heading: tenth(Math.atan2(p.y - y, p.x - x)), speed: 0, cool: 50, chase: 400 + Math.floor(nextRandom(state) * 600), alt: 0, cuts: 0, cut: 0, lash: 0 };
  }
  return null;
}

function shok(state, ws, out) {
  let s = ws.shok;
  if (!s) {
    if (out.length === 0 || --ws.wait > 0) return;
    ws.shok = spawnShok(state, ws, out);
    ws.wait = ws.shok ? 50 + Math.floor(nextRandom(state) * 2900) : 50;
    return;
  }
  if (out.length === 0) { ws.shok = null; return; }
  const target = out.reduce((a, b) => (Math.hypot(a.x - s.x, a.y - s.y) <= Math.hypot(b.x - s.x, b.y - s.y) ? a : b));
  const d = Math.hypot(target.x - s.x, target.y - s.y);
  if (d > 2600) { ws.shok = null; return; }
  s.t++;
  const move = v => { s.x = tenth(s.x + Math.cos(s.heading) * v); s.y = tenth(s.y + Math.sin(s.heading) * v); };
  const toward = Math.atan2(target.y - s.y, target.x - s.x);
  const go = next => { s.state = next; s.t = 0; };
  if (s.state === 'emerging') {
    if (s.t >= EMERGE) go('hunting');
  } else if (s.state === 'hunting') {
    s.heading = Math.round(turn(s.heading, toward + Math.sin(s.t * 0.075) * 0.14 * clamp((d - 250) / 400, 0, 1), 0.061) * 1000) / 1000;
    s.speed = Math.min(0.8, s.speed + 0.01);
    move(s.speed);
    s.chase--;
    if (s.chase <= 0 && d > 350) go('diving');
    else if (--s.cool <= 0) go('charging');
  } else if (s.state === 'charging') {
    s.speed = Math.min(1.5, s.speed + 0.01);
    move(s.speed);
    if (s.t >= 12) {
      const range = 300 + nextRandom(state) * 200;
      s.heading = Math.round(toward * 1000) / 1000;
      Object.assign(s, { fx: s.x, fy: s.y, tx: Math.round(s.x + Math.cos(toward) * range), ty: Math.round(s.y + Math.sin(toward) * range), long: clamp(Math.floor(range / 3.4), 100, 140) });
      go('leaping');
    }
  } else if (s.state === 'leaping') {
    // a lunge along the ground: it gathers speed, shoots forward and slows (the state keeps its old name)
    const k = Math.min(1, s.t / s.long), e = k * k * (3 - 2 * k);
    s.x = tenth(s.fx + (s.tx - s.fx) * e);
    s.y = tenth(s.fy + (s.ty - s.fy) * e);
    if (s.t < s.long) return;
    Object.assign(s, { x: s.tx, y: s.ty });
    const victim = out.find(p => !p.eaten && Math.hypot(p.x - s.x, p.y - s.y) <= 150);
    if (victim) return die(state, ws, victim, 'THE SHOK SWALLOWED YOU');
    if (!L.isSea(s.x, s.y)) {
      Object.assign(s, { cuts: 0, cut: 0, lash: 0 });
      go('stranded');
      for (const p of out) say(p, 'THE SHOK IS STRANDED! CUT IT (HOLD E). BACK OFF WHEN IT SHAKES');
    } else {
      s.cool = 35 + Math.floor(nextRandom(state) * 30);
      s.speed = 0.8;
      go('hunting');
    }
  } else if (s.state === 'stranded') {
    s.lash++;
    const calm = Math.max(30, 70 - s.cuts * 15), ph = s.lash % (calm + 30 + 24), lashing = ph >= calm + 30;
    s.mood = lashing ? 2 : ph >= calm ? 1 : 0;
    let cutter = null;
    for (const p of out) {
      const near = Math.hypot(p.x - s.x, p.y - s.y);
      if (lashing && near < 200 && !(p.frozen > 0)) { shove(ws, p, p.x - s.x, p.y - s.y, 130, 20); s.cut = 0; }
      else if (!lashing && near < 170 && p.keys?.e) cutter = p;
    }
    s.cut = cutter ? s.cut + 1 : Math.max(0, s.cut - 3);
    if (s.cut >= CUT) {
      s.cut = 0;
      s.t = Math.max(0, s.t - 90);
      if (++s.cuts >= 3) {
        ws.meat++;
        gain(state, cutter, 'shok_meat');
        say(cutter, '+1 SHOK MEAT');
        ws.shok = null;
        ws.wait = 1500;
        return;
      }
    }
    if (s.t >= STRAND) {
      // back to the nearest blood
      for (let r = 24; r <= 900 && !s.back; r += 24) {
        for (let k = 0; k < 32; k++) {
          const x = s.x + Math.cos(k * Math.PI / 16) * r, y = s.y + Math.sin(k * Math.PI / 16) * r;
          if (L.isSea(x, y) && L.isSea(x - 80, y) && L.isSea(x + 80, y)) { s.back = [Math.round(x), Math.round(y)]; break; }
        }
      }
      go('returning');
    }
  } else if (s.state === 'returning') {
    const [bx, by] = s.back ?? [s.x, s.y], left = Math.hypot(bx - s.x, by - s.y);
    if (left <= 1.2 || s.t > 900) return go('diving');
    s.heading = Math.round(Math.atan2(by - s.y, bx - s.x) * 1000) / 1000;
    move(1.2);
  } else if (s.state === 'diving' && s.t >= DIVE) {
    ws.shok = null;
    ws.wait = 600 + Math.floor(nextRandom(state) * 2400);
  }
}

// ---- the Wrangler ----

const inGrove = p => Math.hypot(p.x - L.grove.x, p.y - L.grove.y) <= L.WHITE_R;

function trap(ws, player, dx, dy) {
  shove(ws, player, dx, dy, 95, 150); // pinned for three seconds: if it is on living ground, that is the end of you
  say(player, 'THE WRANGLER HAS PINNED YOU');
}

function wrangler(state, ws, out) {
  const w = ws.wr, here = out.filter(inGrove);
  w.t++;
  if (w.cool > 0) w.cool--;
  const go = next => { w.state = next; w.t = 0; };
  const target = here[0] ?? null;
  if (ws.blob) {
    const b = ws.blob;
    b[0] = tenth(b[0] + b[2]);
    b[1] = tenth(b[1] + b[3]);
    const hit = out.find(p => !(p.frozen > 0) && Math.hypot(p.x - b[0], p.y - b[1]) < 22);
    if (hit) trap(ws, hit, b[2], b[3]);
    if (hit || ++b[4] > 90) ws.blob = null;
  }
  if (w.state === 'hidden') {
    if (w.angry && target) { // it opens a mouth in the white ground near you
      const spots = L.patchesIn(ws.up, L.grove.x - 1300, L.grove.y - 1300, L.grove.x + 1300, L.grove.y + 1300).filter(p => p.shape >= 8);
      const spot = spots.sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))[0] ?? L.grove;
      Object.assign(w, { x: spot.x, y: spot.y, mx: spot.x, my: spot.y, cool: 40 });
      go('opening');
    }
    return;
  }
  if (w.state === 'opening') { if (w.t >= 25) go('emerging'); return; }
  if (w.state === 'emerging') { if (w.t >= 52) go('hunting'); return; }
  if (w.state === 'sinking') { if (w.t >= 42) go('hidden'); return; }
  if (!target || w.state === 'returning') { // nobody to chase: back down its mouth
    if (w.state !== 'returning') go('returning');
    const d = Math.hypot(w.mx - w.x, w.my - w.y);
    if (d < 4) go('sinking');
    else { w.x = tenth(w.x + (w.mx - w.x) / d * 2); w.y = tenth(w.y + (w.my - w.y) / d * 2); }
    if (target && w.angry && w.state === 'returning') go('hunting');
    return;
  }
  const dx = target.x - w.x, dy = target.y - w.y, d = Math.hypot(dx, dy) || 1, rage = 1 + 0.25 * w.wounds;
  if (w.state === 'hunting') {
    w.dx = Math.round(dx / d * 1000) / 1000;
    w.dy = Math.round(dy / d * 1000) / 1000;
    if (target.frozen > 0) return;
    if (d < 165) go('windup');
    else if (d <= 340 && w.cool <= 0) go('shooting');
    else { w.x = tenth(w.x + w.dx * 1.8 * rage); w.y = tenth(w.y + w.dy * 1.8 * rage); }
  } else if (w.state === 'windup') {
    if (w.t >= Math.max(15, 33 - 6 * w.wounds)) go('lunging');
  } else if (w.state === 'shooting') {
    if (w.t >= 28) {
      ws.blob = [w.x, w.y - 20, Math.round(dx / d * 50) / 10, Math.round((dy + 20) / d * 50) / 10, 0];
      w.cool = 270; // (longer than the pin, so you get a moment to move)
      go('recovering');
    }
  } else if (w.state === 'lunging') {
    w.x = tenth(w.x + w.dx * 7.8);
    w.y = tenth(w.y + w.dy * 7.8);
    const hit = out.find(p => !(p.frozen > 0) && Math.hypot(p.x - w.x, p.y - w.y) <= 40);
    if (hit) { trap(ws, hit, hit.x - w.x || w.dx, hit.y - w.y || w.dy); go('recovering'); }
    else if (w.t >= 21) { w.hold = 0; go('sprawled'); } // missed: now you can wound it
  } else if (w.state === 'recovering') {
    if (w.t >= 60) go('hunting');
  } else if (w.state === 'sprawled') {
    const cutter = out.find(p => p.keys?.e && Math.hypot(p.x - w.x, p.y - w.y) < 80);
    w.hold = cutter ? w.hold + 1 : Math.max(0, w.hold - 1);
    if (w.hold >= 35) {
      w.hold = 0;
      if (++w.wounds >= 3) {
        w.angry = false;
        say(cutter, 'THE WRANGLER IS BEATEN');
        ws.wranglerBeaten = true;
        w.x = w.mx;
        w.y = w.my;
        go('sinking');
      } else { say(cutter, `WOUNDED IT ${w.wounds}/3`); go('hunting'); }
    } else if (w.t >= 90) go('hunting');
  }
}

// ---- the world ----

const placeName = (x, y) => { const b = L.biomeAt(x, y); return b < 0 ? null : L.BIOME_NAME[b].toUpperCase(); };

export const flesheng = {
  name: 'Flesheng',
  mapW: L.MW,
  mapH: L.MH,
  pad: L.PAD,
  create,
  solid,

  arrive(state, ws, player) {
    reset(player);
    tell(player, 'FLESHENG: the ground here is alive. Where it is raw and breathing it will swallow whoever stands still, and the red sea burns.',
      'You need white tissue from the white grove, blood from the sea, and the meat of a shok. Press M for a map.');
  },

  speed(ws, player) {
    const p = L.patchAt(ws.up, player.x, player.y + FEET);
    return !p ? 1 : L.SHAPES[p.shape][2] ? 0.4 : 0.6;
  },

  wet: (ws, x, y) => L.isSea(x, y), // (flying, you may cross it but not land on it)
  walked(state, ws, player) {
    if (player.eaten) { // being swallowed
      player.frozen = 2;
      if (++player.eaten.t >= SWALLOW) die(state, ws, player, 'THE GROUND SWALLOWED YOU');
      return;
    }
    // the living ground
    const patch = player.untouched ? null : L.patchAt(ws.up, player.x, player.y + FEET);
    if (patch) {
      player.off = 0;
      player.sink = (player.sink ?? 0) + (L.SHAPES[patch.shape][2] && player.moving ? 0.5 : 1);
      if (player.sink >= EAT_AFTER) { player.eaten = { t: 0, x: Math.round(player.x), y: Math.round(player.y) }; return; }
    } else if (player.sink > 0 && ++player.off > 22) player.sink = 0;
    // the sea burns
    if (L.isSea(player.x, player.y) && !player.untouched) {
      if (player.burn === 0 || !player.burn) say(player, 'THE BLOOD SEA BURNS! GET OUT');
      player.burn = (player.burn ?? 0) + 1;
      if (player.burn >= BURN) return die(state, ws, player, 'THE SEA BURNED YOU ALIVE');
    } else if (player.burn > 0) player.burn = Math.max(0, player.burn - 2);
    harvest(state, ws, player);
    const name = state.tick % 15 === 0 ? placeName(player.x, player.y) : undefined;
    if (name !== undefined && name !== player.biome) {
      if (player.biome !== -2 && name) say(player, name);
      player.biome = name;
    }
  },

  tick(state, ws, out) {
    if (out.length) ws.clock++;
    const standing = out.filter(p => !p.eaten);
    M.smallLife(state, ws, standing, (x, y) => solid(ws, x, y));
    King.stakeOf(ws);
    if (ws.king) King.tickKing(state, ws, standing, (p, how) => die(state, ws, p, how), (p, dx, dy, far = 170, stun = 24) => shove(ws, p, dx, dy, far, stun));
    else shok(state, ws, standing);
    wrangler(state, ws, standing);
  },

  target(state, ws, player) {
    return inReach(state, ws, player);
  },

  use(state, ws, player) { // a tap picks up a treat; harvesting is held
    const t = inReach(state, ws, player);
    if (t?.kind === 'stake') return King.summon(ws, player, Object.values(state.players).filter(p => p.area === 'planet'));
    if (t?.kind !== 'treat') return;
    M.takeTreat(ws, t.treat.id);
    gain(state, player, 'meatmite_treat');
    say(player, '+1 MEATMITE TREAT (DROP IT NEAR A MITE)');
  },

  command(state, ws, player, c) {
    if (c.type !== 'swat') return false;
    M.swat(ws, c.n, player);
    return true;
  },

  objectives(ws) {
    return [
      [ws.tissue >= 3 ? 'WHITE TISSUE: 3 HARVESTED' : `HARVEST 3 WHITE TISSUE (${ws.tissue}/3)`, ws.tissue >= 3],
      [ws.blood >= 5 ? 'OCEAN BLOOD: 5 HARVESTED' : `HARVEST 5 OCEAN BLOOD (${ws.blood}/5)`, ws.blood >= 5],
      [ws.meat >= 1 ? 'SHOK MEAT: HARVESTED' : 'HARVEST 1 SHOK MEAT: DODGE A SHOK\'S LUNGE ON DRY FLESH, THEN CUT IT 3 TIMES (HOLD E); BACK OFF WHEN IT SHAKES', ws.meat >= 1],
      [ws.shokkingBeaten ? 'THE SHOKKING: BEATEN' : 'EXTRA: RAP THE BAIT STAKE ON THE SHORE AND BEAT THE SHOKKING', !!ws.shokkingBeaten, true],
    ];
  },

  music(ws, player) {
    if (!player) return 'flesheng';
    if (ws.king && ws.king.state !== 'death') return 'flesheng_boss';
    // something large has noticed you
    const after = (h, states) => h && states.includes(h.state) && Math.hypot(player.x - h.x, player.y - h.y) < 900;
    if (after(ws.shok, ['emerging', 'hunting', 'charging']) || after(ws.wr, ['emerging', 'hunting'])) return 'flesheng_boss';
    const b = L.biomeAt(player.x, player.y);
    if (b === L.GROVE) return 'flesheng_groves';
    if (b === L.FIELD) return 'flesheng_fields';
    return [[300, 0], [-300, 0], [0, 300], [0, -300]].some(([i, j]) => L.isSea(player.x + i, player.y + j)) ? 'flesheng_shore' : 'flesheng';
  },
};
