// FLESHENG (Flesheng.java): the world of living flesh. The bait stake on the shore is bare, and the Shokking comes to
// nothing but bait: white tissue (a white tree opens once it has drunk from the sea), the heart of a great clot (thick
// tree blood softens it), the thread of a sinew harp (untie both ends) and the meat of a shok that has thrown itself
// onto dry land, worked together at the rocket. The living ground eats whoever stands on it, and the sea burns.
// No drawing, no input.

import { gain, spend } from './bag.js';
import * as L from './fleshland.js';
import * as M from './mites.js';
import * as King from './shokking.js';
import { nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';

const HOLD = 150, REACH = 90, FEET = 14;
export const EAT_AFTER = 105, WARN_FROM = 37, SWALLOW = 125, BURN = 30;
const STRAND = 420, CUT = 65;
/** Clots and harps this near the pad were cooked hard when the ship came down. */
export const SCORCH = 7300;
const scorched = t => Math.hypot(t.x - L.PAD.x, t.y - L.PAD.y) < SCORCH;
/** The ship's outside console, where the bait is made. */
export const consoleAt = ws => ({ x: L.PAD.x + 130, y: L.PAD.y + (ws.up ? -40 : 40) });
/** What the bait is made of: [the field that counts it, its name, the thing in the bag]. */
export const PARTS = [['tissue', 'WHITE TISSUE', 'white_tissue'], ['clot', 'CLOT HEART', 'sample_clot_chunk'], ['sinew', 'SINEW THREAD', 'sample_suture_thread'], ['meat', 'SHOK MEAT', 'shok_meat']];
const missing = ws => PARTS.filter(([k]) => !(ws[k] >= 1)).map(p => p[1]);
const wants = (ws, k) => !(ws[k] >= 1) && !ws.made && !ws.hung;
export const EMERGE = 150, DIVE = 120;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const tenth = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const reset = player => Object.assign(player, { sink: 0, off: 0, eaten: null, burn: 0, hold: 0, holdOn: null, biome: -2 });

function create(state) {
  return {
    up: farSideUp(airlockRoom(state.aboard.layout)), clock: 0, tissue: 0, blood: 0, meat: 0, sap: 0, cut: {},
    thick: 0, clot: 0, sinew: 0, fed: null, soft: null, loose: null, made: false, hung: false, // (the bait: see PARTS)
    shok: null, wait: 600,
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
  ws.dens = {};
  ws.grovePests = 0;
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
  return L.blocked(x, y);
}

/** To the nearest open, dry spot. */
function stepOut(ws, player) {
  for (let r = 16; r < 700; r += 16) for (let k = 0; k < 16; k++) {
    const x = Math.round(player.x + Math.cos(k * 0.3927) * r), y = Math.round(player.y + Math.sin(k * 0.3927) * r);
    if (!solid(ws, x, y) && !L.isSea(x, y) && !L.patchAt(ws.up, x, y + FEET)) return Object.assign(player, { x, y });
  }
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

/** A great clot or one end of a sinew harp, while the bait still wants it. */
function bigThing(ws, px, py) {
  const clot = wants(ws, 'clot'), harp = wants(ws, 'sinew');
  if (!clot && !harp) return null;
  const f = py + L.FOOT;
  for (const t of L.thingsIn(px - 280, f - 80, px + 280, f + 140)) {
    const dx = px - t.x;
    if (clot && t.k === 'clot' && Math.abs(dx) < t.hw + 60 && f > t.y - t.d - 60 && f < t.y + 70) return { kind: ws.soft?.id === t.id ? 'heart' : 'clot', key: `c${t.id}`, thing: t, x: t.x, y: t.y - 110 };
    if (harp && t.k === 'harp' && Math.abs(Math.abs(dx) - t.hw) < 80 && Math.abs(f - t.y) < 80) {
      const side = dx < 0 ? -1 : 1;
      if (ws.loose?.id === t.id && ws.loose.side === side) continue; // (that end hangs free already)
      return { kind: 'harp', key: `h${t.id}`, side, thing: t, x: t.x + side * t.hw, y: t.y - 60 };
    }
  }
  return null;
}

/** A tap of E on something that has to be made ready first, or made. */
function prepare(state, ws, player, t) {
  const at = t.tree ?? t.thing;
  if (t.kind === 'feed') {
    if (!(ws.blood >= 1)) return say(player, 'THE WHITE TREE IS CLENCHED SHUT AND DRY. IT WOULD DRINK OCEAN BLOOD');
    ws.blood--;
    spend(state, 'ocean_blood');
    ws.fed = { id: at.id, x: at.x, y: at.y };
    say(player, 'IT DRINKS THE BLOOD, AND OPENS. NOW CUT IT (HOLD E)');
  } else if (t.kind === 'clot') {
    if (scorched(at)) return say(player, 'YOUR LANDING BAKED THIS CLOT RIGHT THROUGH. LOOK FARTHER FROM THE SHIP');
    if (!(ws.thick >= 1)) return say(player, 'HARD AS HORN. THICK TREE BLOOD FROM THE FLESH FOREST WOULD SOFTEN IT');
    ws.thick--;
    spend(state, 'tree_blood');
    ws.soft = { id: at.id, x: at.x, y: at.y };
    say(player, 'THE THICK BLOOD SOAKS IN AND THE CLOT GOES SOFT. DIG OUT ITS HEART (HOLD E)');
  } else if (t.kind === 'harp') {
    if (scorched(at)) return say(player, 'YOUR LANDING DRIED THESE STRINGS. THEY SNAP. LOOK FARTHER FROM THE SHIP');
    if (ws.loose?.id !== at.id) {
      ws.loose = { id: at.id, x: at.x - t.side * at.hw, y: at.y, side: t.side };
      return say(player, 'THIS END OF THE STRING IS LOOSE. NOW UNTIE THE OTHER END');
    }
    ws.loose = null;
    ws.sinew = 1;
    gain(state, player, 'sample_suture_thread');
    say(player, found(ws, 'THE LAST NOTE DIES AWAY. +1 SINEW THREAD'));
  } else if (t.kind === 'craft') {
    ws.made = true;
    for (const [, , id] of PARTS) spend(state, id);
    say(player, 'THE BAIT IS MADE!');
    tell(player, 'The rocket winds the white tissue round the clot heart, packs it with shok meat and ties it all up in sinew thread. It drips, and it smells dreadful.',
      'THE BAIT IS READY. HANG IT ON THE BARE STAKE ON THE NORTH SHORE. SOMETHING VERY LARGE WILL COME.');
  }
}
/** What to say about a find, and that it was the last one. */
const found = (ws, text) => (missing(ws).length ? text : `${text}. THAT IS EVERYTHING: MAKE THE BAIT AT YOUR ROCKET`);

/** What holding E would work on: {kind, key, x, y}. */
function inReach(state, ws, player) {
  const px = player.x, py = player.y, s = ws.shok;
  if (player.eaten) return null;
  const k = ws.king;
  if (k?.state === 'stranded' && Math.hypot(px - k.x, py - k.y) <= King.REACH) return { kind: 'king', key: 'king', x: px, y: py - 50 };
  if (King.atStake(ws, player)) return { kind: 'stake', key: 'stake', x: ws.stake[0], y: ws.stake[1] - 96 };
  if (s?.state === 'stranded' && Math.hypot(px - s.x, py - s.y) < 170) return { kind: 'shok', key: 'shok', x: s.x, y: s.y - 60 };
  const c = consoleAt(ws);
  if (!ws.made && !ws.hung && !ws.shokkingBeaten && !missing(ws).length && Math.hypot(px - c.x, py - c.y) < 90) return { kind: 'craft', key: 'craft', x: c.x, y: c.y - 60 };
  const big = bigThing(ws, px, py);
  if (big) return big;
  let tree = null, td = REACH;
  for (const t of L.treesIn(ws.up, px - 100, py - 100, px + 100, py + 100)) {
    const d = Math.hypot(t.x - px, t.y - py);
    if (d <= td && !ws.cut[t.id]) { td = d; tree = t; }
  }
  if (tree?.kind === 'white' && ws.fed?.id !== tree.id) return { kind: 'feed', key: `f${tree.id}`, tree, x: tree.x, y: tree.y - 40 };
  if (tree) return { kind: 'tree', key: `t${tree.id}`, tree, x: tree.x, y: tree.y - 40 };
  const water = ocean(px, py);
  return water ? { kind: 'sea', key: 'sea', x: water[0], y: water[1] - 10 } : null;
}

function harvest(state, ws, player) {
  const t = player.keys?.e && !(player.frozen > 0) ? inReach(state, ws, player) : null;
  if (!t || !['tree', 'sea', 'heart'].includes(t.kind)) { player.hold = 0; player.holdOn = null; return; }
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
  if (t.kind === 'heart') {
    ws.soft = null;
    ws.clot = 1;
    gain(state, player, 'sample_clot_chunk');
    return say(player, found(ws, '+1 CLOT HEART, STILL WARM'));
  }
  ws.cut[t.tree.id] = 1;
  M.pestFromTree(state, ws, t.tree.x, t.tree.y, t.tree.kind === 'white');
  if (t.tree.kind === 'white') {
    ws.tissue++;
    ws.fed = null;
    gain(state, player, 'white_tissue');
    say(player, found(ws, `+1 WHITE TISSUE (${ws.tissue})`));
  } else {
    ws.sap++;
    gain(state, player, 'tree_blood');
    const thick = L.landAt(t.tree.x, t.tree.y) === L.FOREST;
    if (thick) ws.thick++;
    say(player, thick ? '+1 TREE BLOOD, DARK AND THICK' : wants(ws, 'clot') ? '+1 TREE BLOOD, BUT THIN. IT RUNS THICK IN THE FLESH FOREST' : '+1 TREE BLOOD');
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
        say(cutter, found(ws, '+1 SHOK MEAT'));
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

// ---- the world ----

/** A voyage saved before there was a bait to make: whatever it had gathered counts. */
function older(ws) {
  Object.assign(ws, { thick: ws.sap >= 1 ? 1 : 0, clot: 0, sinew: 0, fed: null, soft: null, loose: null, made: !!ws.shokkingBeaten, hung: !!(ws.shokkingBeaten || ws.king) });
}

const placeName = (x, y) => { return L.BIOME_NAME[L.landAt(x, y)]?.toUpperCase() ?? null; };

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
      'A bare stake stands on the north shore. Whatever rules this sea comes to bait, so you must make some: the notepad says what goes in it. Press M for a map.');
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
    if (state.tick % 15 === 0 && !player.fly && !player.hover?.on && solid(ws, player.x, player.y)) stepOut(ws, player); // (saved where something stands now)
    const name = state.tick % 15 === 0 ? placeName(player.x, player.y) : undefined;
    if (name !== undefined && name !== player.biome) {
      if (player.biome !== -2 && name) say(player, name);
      player.biome = name;
    }
  },

  tick(state, ws, out) {
    if (ws.thick === undefined) older(ws);
    if (out.length) ws.clock++;
    const standing = out.filter(p => !p.eaten);
    M.smallLife(state, ws, standing, (x, y) => solid(ws, x, y));
    King.stakeOf(ws);
    if (ws.king) King.tickKing(state, ws, standing, (p, how) => die(state, ws, p, how), (p, dx, dy, far = 170, stun = 24) => shove(ws, p, dx, dy, far, stun));
    else shok(state, ws, standing);
  },

  target(state, ws, player) {
    return inReach(state, ws, player);
  },

  use(state, ws, player) { // a tap makes things ready, makes the bait and hangs it; harvesting is held
    const t = inReach(state, ws, player);
    if (!t) return;
    if (t.kind !== 'stake') return prepare(state, ws, player, t);
    if (!ws.hung && !ws.made && !player.hover?.on) {
      const left = missing(ws);
      return say(player, left.length ? `THE STAKE IS BARE. THE BAIT STILL WANTS ${left.join(', ')}` : 'THE STAKE IS BARE. YOU HAVE IT ALL: MAKE THE BAIT AT YOUR ROCKET');
    }
    const first = !ws.hung && ws.made;
    if (first) ws.hung = true; // (it hangs there from now on: lose, and you only have to rap the stake again)
    King.summon(ws, player, Object.values(state.players).filter(p => p.area === 'planet'), first);
  },

  command(state, ws, player, c) {
    if (c.type !== 'swat') return false;
    M.swat(ws, c.n, player);
    return true;
  },

  objectives(ws) {
    const all = !!(ws.shokkingBeaten || ws.hung || ws.made), beaten = !!ws.shokkingBeaten, left = missing(ws);
    const part = (k, done, todo) => [all || ws[k] >= 1 ? `${done}: FOUND` : todo, all || ws[k] >= 1];
    return [
      part('tissue', 'WHITE TISSUE', ws.fed ? 'WHITE TISSUE: CUT THE WHITE TREE THAT OPENED (HOLD E)' : ws.blood >= 1 ? 'WHITE TISSUE: GIVE YOUR OCEAN BLOOD TO A TREE IN THE MIDDLE OF THE WHITE GROVE'
        : 'WHITE TISSUE: A WHITE TREE ONLY OPENS FOR OCEAN BLOOD. TAKE SOME AT THE SHORE (HOLD E)'),
      part('clot', 'CLOT HEART', ws.soft ? 'CLOT HEART: DIG IT OUT OF THE CLOT YOU SOFTENED (HOLD E)' : ws.thick >= 1 ? 'CLOT HEART: POUR YOUR THICK TREE BLOOD ON A GREAT CLOT IN A CLOT MARSH'
        : 'CLOT HEART: TREE BLOOD SOFTENS A CLOT. DRAIN A RED TREE IN THE FLESH FOREST (HOLD E)'),
      part('sinew', 'SINEW THREAD', ws.loose ? 'SINEW THREAD: UNTIE THE OTHER END OF THE HARP' : 'SINEW THREAD: UNTIE BOTH ENDS OF A HARP IN A SINEW THICKET'),
      part('meat', 'SHOK MEAT', 'SHOK MEAT: WAIT BY THE SEA, DODGE A SHOK\'S LUNGE ON DRY FLESH, THEN CUT IT 3 TIMES (HOLD E). BACK OFF WHEN IT SHAKES'),
      [all ? 'THE BAIT: MADE' : left.length ? `MAKE THE BAIT AT YOUR ROCKET (${4 - left.length}/4 FOUND)` : 'MAKE THE BAIT AT YOUR ROCKET\'S CONSOLE (E)', all],
      [beaten ? 'THE SHOKKING: BEATEN' : ws.hung ? 'BEAT THE SHOKKING: THE BAIT HANGS. RAP THE STAKE ON THE NORTH SHORE (E)' : ws.made ? 'BEAT THE SHOKKING: HANG THE BAIT ON THE STAKE ON THE NORTH SHORE (E)' : 'BEAT THE SHOKKING (IT ONLY COMES FOR BAIT)', beaten],
    ];
  },
  music(ws, player) {
    if (!player) return 'flesheng';
    if (ws.king && ws.king.state !== 'death') return 'flesheng_boss';
    // something large has noticed you
    const after = (h, states) => h && states.includes(h.state) && Math.hypot(player.x - h.x, player.y - h.y) < 900;
    if (after(ws.shok, ['emerging', 'hunting', 'charging'])) return 'flesheng_boss';
    const b = L.landAt(player.x, player.y);
    if (b === L.GROVE) return 'flesheng_groves';
    if (b === L.FIELD) return 'flesheng_fields';
    return [[300, 0], [-300, 0], [0, 300], [0, -300]].some(([i, j]) => L.isSea(player.x + i, player.y + j)) ? 'flesheng_shore' : 'flesheng';
  },
};
