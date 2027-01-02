// Abilities. Everyone starts with a SLASH and a DASH, in two slots (keys Z and C). Beating a boss lays out its planet's powers
// beside you to choose one; a planet with no boss hides one somewhere. BLINK turns up once the lessons are over. Press 1 or 2 to swap it for one of yours, and the one you gave up stays lying there. They are aimed with the mouse; click a creature to
// lock on to it. Plain state, no drawing.

import { WORLDS } from './worlds.js';
import { targets } from './movehits.js';
import { register, propsTick } from './props.js';
import { groundAt } from './stormloom.js';
import { inSewer } from './works.js';
import { BADGES } from './badges.js';
import { NEW_MOVES, STEPS, castNew, pressAgain, tidy, shed, iceDash, bellHears, givenAway, rushHit } from './movesnew.js';

// id: [name, what it does, ticks before it can be used again, colour, the magic item it comes from]
export const MOVES = {
  slash: ['SLASH', 'A quick cut toward where you aim.', 12, [235, 244, 255]],
  dash: ['DASH', 'Burst forward the way you are moving.', 25, [150, 215, 255]],
  float: ['SKY WALK', 'Stand on a cloud and fly over anything. Click to zap from it. Press again to land.', 15, [180, 235, 255], 'THE SKY FEATHER'],
  thunder: ['THUNDER', 'Lightning falls, then leaps on.', 45, [255, 236, 90], 'THE STORM BOTTLE'],
  pulse: ['BOOMERANG', 'Throw a rib that cuts going out and coming back.', 45, [255, 92, 120], 'THE BENT RIB'], // (once the Heartbeat: the id is kept for old saves)
  blink: ['BLINK', 'Vanish and appear where you aim.', 40, [190, 150, 255], 'THE SPLIT EYE'],
  grapple: ['SINEW GRAPPLE', 'Hook a creature and drag it to you.', 20, [235, 150, 130], 'THE LIVING CORD'],
  spikes: ['BONE ROW', 'Ribs burst up in a line.', 35, [236, 224, 196], 'THE OLD KNUCKLE'],
  wisps: ['SOUL LIGHTS', 'Three ghost flames that fight for you. Press: on or off.', 15, [120, 255, 214], 'THE SOUL LANTERN'],
  homing: ['SEEKERS', 'Three drones curve in on a target.', 50, [120, 255, 160], 'THE SEEKER CHIP'],
  beam: ['ARC BEAM', 'A hard line of current.', 55, [90, 255, 150], 'THE SPARK COIL'],
  echo: ['ECHO', 'Shout. It rings out wider and wider.', 40, [200, 235, 255], 'THE HOLLOW BELL'],
  fire: ['HELLFIRE', 'Lob fire. The ground burns on.', 90, [255, 130, 40], 'THE EMBER COAL'],
  halo: ['PILLAR OF LIGHT', 'Heaven strikes where you aim.', 75, [255, 244, 190], 'THE WHITE RING'],
  echodash: ['ECHO DASH', 'Dash, and a moment later your purple echo dashes back along the same path.', 40, [196, 140, 255], 'THE REPEATING BELL'],
  slashdash: ['SLASH DASH', 'Dash in a red blur, and cut everything you pass through.', 28, [255, 110, 120], 'THE RAZOR WIND'],
  whip: ['ARTERY WHIP', 'A long red whip. It cracks hardest at the tip.', 30, [255, 110, 130], 'THE ARTERY'],
  pendulum: ['PENDULUM', 'A brass weight swings a half circle across the front of you. Click again while it swings to stack: it goes faster, hits harder and keeps going round.', 8, [190, 160, 255], 'THE BRASS BOB'],
  cog: ['COG TOSS', 'Throw a brass cog out in front of you. It spins, cuts what it passes, and comes back to you, cutting on the way home too.', 44, [236, 200, 110], 'THE LOOSE COG'],
  gustdash: ['GUST DASH', 'Dash, and throw everything near you aside.', 30, [200, 235, 255], 'THE WINDCALLER'],
  springdash: ['SPRING DASH', 'Bounce forward. Press again in the air: two more bounces, each one farther.', 30, [200, 255, 190], 'THE COILED STEM'],
  rod: ['CLOUD SHOT', 'A little piece of cloud, thrown where you aim. It hurts what it hits.', 20, [196, 232, 255], 'NIMBUS\'S CLOUD'], // (lent in the Works, and sold there afterwards)
  // two for each of the newest places (movesnew.js)
  riptide: ['RIPTIDE', 'A current carries you. Steer with your keys; step back in at either end.', 120, [104, 176, 250], 'THE TIDE SHELL'],
  geyser: ['GEYSER', 'The sea hurls you the way you hold, or what you point at. Three in a row.', 130, [150, 214, 250], 'THE WHALE\'S BREATH'],
  snowball: ['SNOWBALL', 'It rolls, grows and picks things up. Press again and it bursts.', 46, [201, 217, 249], 'THE COLD MARBLE'],
  iceslide: ['ICE SLIDE', 'A dash that leaves a road of ice. Nobody but you can stand up on it.', 44, [127, 186, 232], 'THE KING\'S SKATE'],
  quiet: ['BOTTLED QUIET', 'Nobody can see you. On Hush, nobody can hear you. Hit something and it wears off.', 170, [205, 184, 232], 'THE STOPPERED JAR'],
  bell: ['BELL DROP', 'A huge bell falls on them and shuts them in. Hit it: every ring hurts all around. The fourth cracks it.', 170, [236, 178, 84], 'THE BELL ROPE'], // (this was the Tuning Fork once)
  strings: ['PUPPET STRINGS', 'Gold strings hold you up, and you go nearly twice as fast.', 110, [255, 200, 60], 'THE GOLD NEEDLE'],
  magnet: ['MAGNET BURST', 'Drags everything near a spot into one knot, then slams it.', 110, [238, 92, 80], 'THE IRON HEART'],
  shards: ['SHARD STORM', 'Sharp metal circles you and cuts what comes close.', 150, [172, 208, 244], 'THE BROKEN DISH'],
  spores: ['SPORE BLOOM', 'A glowing cloud that slows them and eats at them.', 110, [206, 230, 118], 'THE CURING POUCH'],
  roots: ['ROOT SNARE', 'Roots burst up and hold them where they stand.', 120, [204, 154, 100], 'THE ELDER ROOT'],
  burrow: ['BURROW', 'Dive under the ground, where nothing can touch you, and burst up.', 150, [236, 164, 138], 'THE SOFT SHELL'],
  doll: ['DOLL DOUBLE', 'A rag doll of you takes the blows. Press again to change places with it.', 60, [226, 152, 128], 'THE BUTTON DOLL'],
  grafts: ['GRAFTS', 'Lumps of living skin. They cling to what would harm you, and mend you if you are hurt and touch one.', 200, [238, 172, 150], 'THE SEWN POUCH'],
  scrap: ['SCRAP ARMOR', 'Plates snap onto you and take the blows. Press again and they all fly off.', 300, [158, 178, 198], 'THE DENTED PLATE'],
  bloodrush: ['BLOOD RUSH', 'Your heart pounds: run and cut much faster. What you hit floats off in a blood bubble, and they all burst at the end.', 300, [235, 58, 74], 'THE LIVE HEART'],
  strider: ['MINI VEINSTRIDER', 'A small purple one to ride. Fast, and it bites. Press again to get down.', 150, [178, 112, 230], 'THE REIN BONE'],
};
/** Still being worked on: kept out of the game (and its hidden spots) until the pictures are right. */
export const HELD_BACK = {};
for (const id of ['whip', 'thunder', 'pulse', 'cog', 'bell', 'magnet', 'roots']) { HELD_BACK[id] = MOVES[id]; delete MOVES[id]; } // (and the ones taken out since: old saves get a slash or dash back)
export const MOVE_IDS = Object.keys(MOVES);
/** A dash that does something more. They all burst forward like a dash first. */
export const DASHES = new Set(['dash', 'slashdash', 'gustdash', 'springdash', 'echodash', 'iceslide']);
/** These are held and let go: the longer the hold, the more of it. */
export const CHARGED = new Set(); // (none for now: the charge dash, the slam and the old held greatsword were taken out; the echo dash stayed)
/** Pressed once they are on, pressed again they are off. Two of them run down a meter while on, which fills again. */
export const TOGGLES = new Set(['float', 'veil', 'wisps']);
export const JUICE = 240, JUICE_MIN = 60; // (four seconds of it; this much before it will start again)
export const juice = (player, id) => (player.kit?.juice?.[id] ?? JUICE);
export const toggledOn = (state, p, id) => (id === 'float' || id === 'veil' ? p.power?.kind === id : id === 'wisps' ? p.kit?.ghosts !== false
  : id === 'stop' ? !!state.moveFx?.some(f => f.kind === 'stop' && f.who === p.id && f.life > 1e8) : false);
const unaura = (state, p) => { if (state.moveFx?.some(f => f.kind === 'aura' && f.who === p.id)) state.moveFx = state.moveFx.filter(f => !(f.kind === 'aura' && f.who === p.id)); };
const tell = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
/** These take no slot: once found they are with you always. */
export const PASSIVE = new Set();
/** The powers that belong to each planet. */
export const HIDDEN = {
  Primer: ['blink'], Stormloom: ['float', 'gustdash'], Corona: ['bloodrush', 'strider'], Flesheng: ['grapple', 'slashdash'], Osseon: ['spikes', 'wisps'],
  Tempus: ['pendulum', 'echodash'], Circuitra: ['homing', 'beam'], Derma: ['burrow', 'grafts'], Lodestone: ['shards', 'scrap'], Mossvale: ['spores', 'springdash'], Empyrean: ['fire', 'halo', 'strings', 'doll'],
  Fathom: ['riptide', 'geyser'], Coldcourt: ['snowball', 'iceslide'], Hush: ['quiet', 'echo'],
};
/** Places kept free for some of them by the planets themselves: { planet: { id: [x, y] } }. The rest are found by spots(). */
export const KEPT = { Fathom: { riptide: [1800, 9150], geyser: [9060, 9240] }, Coldcourt: { snowball: [17620, 1560], iceslide: [4850, 5630] }, Hush: { echo: [23150, 1180], quiet: [15820, 11480] }, Empyrean: { strings: [22764, 16400], doll: [26290, 15610] } };
export const RANGE = 460;
/** Blink: your eyes shut, and at `jump` ticks, in the dark, you are there. */
export const BLINK = { jump: 7, life: 24 };
export function kit(player) {
  const k = (player.kit ??= { slots: ['slash', 'dash'], cool: [0, 0, 0], n: 0 });
  for (const i of [0, 1]) if (k.slots[i] === 'fork') k.slots[i] = 'bell'; // (what became of the Tuning Fork)
  for (const i of [0, 1]) if (!MOVES[k.slots[i]]) k.slots[i] = i ? 'dash' : 'slash'; // (an ability that has since been taken out)
  if (k.tog && (!TOGGLES.has(k.tog) || !MOVES[k.tog])) delete k.tog; // (a power that has since been taken out)
  if (k.tog) { if (!k.slots.includes(k.tog)) k.slots[1] = k.tog; delete k.tog; } // (the old third button is gone: two powers at most, an on-and-off one takes one of the two)
  k.cool[2] ??= 0;
  return k;
}
/** Everything you are carrying: the two attacks and the one on TAB. */
export const carried = k => [...k.slots, ...(k.tog ? [k.tog] : [])];

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const world = state => WORLDS[state.landed];
const free = (state, x, y, player) => !world(state)?.solid?.(state.worlds[state.landed], x, y, player);
/** Move as far that way as the ground allows. */
function slide(state, p, dx, dy, far) {
  for (let i = 0; i < far; i += 8) {
    if (free(state, p.x + dx * 8, p.y, p)) p.x += dx * 8;
    if (free(state, p.x, p.y + dy * 8, p)) p.y += dy * 8;
  }
}

/** The things that walk about, or are picked up: nothing is hidden behind these. */
const MOVES_ABOUT = /snake|moth|herd|bat|snail|mite|pest|beast|drifting|strider|treat|pickup|cell|blood|tool|shok|listener|remains|jump|memory|rocket|pip|^~/;
/** A hidden item goes behind a real thing of the planet, the nearest to its place, once someone is near enough to see one. */
function tuck(state, p) {
  const list = spots(state), reg = state.things?.[state.landed];
  for (const s of list ?? []) {
    if (s.open || s.on || Math.hypot(s.x - p.x, s.y - p.y) > 900) continue;
    const near = Object.entries(reg ?? {}).filter(([id, o]) => !MOVES_ABOUT.test(id) && o.w >= 16 && o.h >= 16 && Math.hypot(o.x - s.x, o.y - s.y) < 700 && !list.some(q => q.on === id))
      .sort((a, b) => Math.hypot(a[1].x - s.x, a[1].y - s.y) - Math.hypot(b[1].x - s.x, b[1].y - s.y))[0];
    if (near) Object.assign(s, { on: near[0], x: near[1].x, y: near[1].y });
  }
}
/** The bosses of a planet: the ones its badges are for. */
const bossesOf = name => BADGES.filter(b => b.planet === name && b.foe.startsWith('BOSS:'));
/** A planet with a boss gives one of its powers for each boss beaten; one without hides a single power somewhere. */
export function spots(state) {
  const name = state.landed, ids = HIDDEN[name];
  if (!ids) return null;
  const all = (state.hidden ??= {});
  let list = (all[name] ??= []);
  // (an older save: what you already swapped at stays, what still lay hidden goes, and so does anything since taken out or moved)
  const stale = s => !MOVES[s.holds ?? s.id] || (s.holds === undefined && (s.v !== 2 || (s.boss && !s.pick) || (!s.gift && (s.id === 'blink' || !ids.includes(s.id)))));
  if (list.some(stale)) list = all[name] = list.filter(s => !stale(s));
  const p = Object.values(state.players).find(q => q.area === 'planet');
  if (!p || (name !== 'Primer' && !world(state))) return list;
  const made = (id, x, y, more) => ({ id, x, y, v: 2, hits: 0, open: false, taken: false, ...more });
  if (state.progress?.done.includes('Primer') && !p.puppet && !p.deep && !p.mini?.id) list = gift(state, p, list, made);
  if (name === 'Primer') return list;
  const bosses = bossesOf(name);
  if (bosses.length) {
    if (p.puppet || p.deep || p.mini?.id) return list; // (it waits till the fight is over and you are back on your feet)
    for (const boss of bosses) {
      if (list.some(s => s.boss === boss.name) || !boss.has(state)) continue;
      if (state.tick < ((state.dropDue ??= {})[boss.name] ??= state.tick + 300)) continue; // (once the new badge has had its say)
      const had = new Set([...Object.values(state.players).flatMap(q => (q.kit ? carried(q.kit) : [])), ...list.flatMap(s => [s.id, s.holds])]);
      const left = ids.filter(id => !had.has(id));
      if (!left.length) continue;
      // all of them are laid out round you, far enough apart to choose one
      const at = [];
      for (const [dx, dy] of [[-110, 80], [110, 80], [0, -130], [0, 200], [-240, 0], [240, 0], [-180, 200], [180, 200], [-180, -130], [180, -130]]) {
        const q = { x: Math.round(p.x + dx), y: Math.round(p.y + dy) };
        if (at.length < left.length && footing(state, { ...p, ...q })) at.push(q);
      }
      if (at.length < left.length) continue;
      left.forEach((id, i) => list.push(made(id, at[i].x, at[i].y, { boss: boss.name, pick: true, open: true, on: 'boss' })));
      tell(p, left.length > 1 ? `THE BOSS LEFT ${left.length} POWERS. TAKE ONE (1 OR 2); THE REST WILL FADE.` : `THE BOSS LEFT A POWER BEHIND: ${MOVES[left[0]][0]}. STAND BY IT AND PRESS 1 OR 2.`);
    }
    return list;
  }
  if (list.some(s => !s.gift)) return list;
  const had = list.length, id = ids[Math.floor(Math.random() * ids.length)];
  if (KEPT[name]?.[id]) list.push(made(id, ...KEPT[name][id]));
  else {
    const from = Math.random() * 6.283, out = 1800 + Math.random() * 2400;
    for (let n = 0; n < 240 && list.length === had; n++) { // somewhere far from where you came down
      const a = from + n * 0.83, r = out + (n % 7) * 130 - Math.floor(n / 30) * 260, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
      if (name === 'Stormloom' && !groundAt(x, y, 70)) continue;
      if ([[0, 0], [44, 0], [-44, 0], [0, 44], [0, -44]].every(([dx, dy]) => free(state, x + dx, y + dy, p))) list.push(made(id, x, y));
    }
    if (list.length === had) list.push(made(id, Math.round(p.x + 80), Math.round(p.y + 90)));
  }
  return list;
}
/** BLINK is yours to take once the lessons are over: it waits beside you, and comes along until you have taken it. */
function gift(state, p, list, made) {
  const all = state.hidden;
  if (Object.values(state.players).some(q => q.kit && carried(q.kit).includes('blink'))) return list;
  if (Object.values(all).some(l => l.some(s => s.holds === 'blink' || (s.id === 'blink' && s.holds !== undefined)))) return list; // (taken once, and set down somewhere)
  if (list.some(s => s.gift)) return list;
  if (state.tick < ((state.dropDue ??= {}).blink ??= state.tick + 300)) return list;
  for (const [dx, dy] of [[0, 110], [120, 40], [-120, 40], [0, -130], [180, 120], [-180, 120]]) {
    const q = { x: Math.round(p.x + dx), y: Math.round(p.y + dy) };
    if (state.landed !== 'Primer' && !footing(state, { ...p, ...q })) continue;
    for (const [planet, l] of Object.entries(all)) if (l.some(s => s.gift && s.holds === undefined)) all[planet] = l.filter(s => !(s.gift && s.holds === undefined));
    list = all[state.landed];
    list.push(made('blink', q.x, q.y, { gift: true, open: true, on: 'gift' }));
    tell(p, 'YOU CAN BLINK NOW. STAND BY IT AND PRESS 1 OR 2.');
    break;
  }
  return list;
}
/** An uncovered item within reach. */
export const nearSpot = (state, p) => (p.area === 'planet' && !p.puppet ? spots(state)?.find(s => s.open && Math.hypot(s.x - p.x, s.y - p.y) < 75) : null);
export function add(state, o) {
  const f = { t: 0, on: state.landed, n: (state.moveN = (state.moveN ?? 0) + 1), ...o };
  (state.moveFx ??= []).push(f);
  if (state.moveFx.length > 160) state.moveFx.splice(Math.max(0, state.moveFx.findIndex(q => q.life < 1e8)), 1); // (bolts still flying and your companions are kept)
  return f;
}

/** What each kind of blow takes off a health bar. */
const DAMAGE = { stone1: 3, stone2: 5, stone3: 8, slash: 3, cloud: 3, fog: 1, arc: 2, bolt: 2, hook: 2, fire: 4, spark: 5, blood: 3, bone: 4, soul: 2, light: 4 };
export const crew = state => Object.values(state.players).filter(q => q.area === 'planet' && !q.deep);
/** A blow on one creature: it is shoved away from (x, y), hurt, and a burst marks the spot. */
export function strike(state, p, t, x, y, push, col, dmg) {
  if (p.jar) givenAway(state, p, t);
  const d = Math.hypot(t.x - x, t.y - y) || 1;
  t.push?.((t.x - x) / d * push * 0.4, (t.y - y) / d * push * 0.4);
  t.hit?.(p, crew(state), dmg ?? DAMAGE[col] ?? 3);
  add(state, { kind: 'impact', x: t.x, y: t.y - 14, life: 16, col, lift: p.lift ?? 0, on: state.landed });
  if (col !== 'hum') bellHears(state, t.x, t.y); // (a bell beside it rings)
  if (p.rush && col !== 'hum') rushHit(state, p, t);
}
/** Everything within r of (x, y). */
function blast(state, p, x, y, r, push, col) {
  if (p.area !== 'planet') return;
  for (const t of targets(state)) if (Math.hypot(t.x - x, t.y - y) <= r + t.r) strike(state, p, t, x, y, push, col);
}

/** What and where this cast is aimed: the locked creature, or the one under the mouse, or the mouse itself. */
function aim(state, p, c) {
  const all = p.area === 'planet' ? targets(state) : [], k = kit(p);
  let t = all.find(q => q.key === k.lock && Math.hypot(q.x - p.x, q.y - p.y) < 700);
  const mouse = Number.isFinite(c.ax) && Number.isFinite(c.ay);
  if (!t) {
    let best = mouse ? 60 : 420;
    for (const q of all) {
      const d = mouse ? Math.hypot(q.x - c.ax, q.y - 14 - c.ay) - q.r : Math.hypot(q.x - p.x, q.y - p.y);
      if (d < best && Math.hypot(q.x - p.x, q.y - p.y) < RANGE + 80) { best = d; t = q; }
    }
  }
  const face = DIRS[p.face] ?? [0, 1];
  let x = t ? t.x : mouse ? c.ax : p.x + face[0] * 220, y = t ? t.y : mouse ? c.ay : p.y + face[1] * 220;
  const far = Math.hypot(x - p.x, y - p.y);
  if (!t && far > RANGE) { x = p.x + (x - p.x) / far * RANGE; y = p.y + (y - p.y) / far * RANGE; }
  const d = Math.hypot(x - p.x, y - p.y), dx = d > 8 ? (x - p.x) / d : face[0], dy = d > 8 ? (y - p.y) / d : face[1];
  return { t, x, y, dx, dy };
}

function use(state, p, c) {
  const k = kit(p), slot = c.slot === 2 ? 2 : c.slot ? 1 : 0, id = slot === 2 ? k.tog : k.slots[slot];
  if (!id) return;
  if (CHARGED.has(id) && !c.release) return; // held ones go off when the key is let go
  if (id === 'float' && p.power?.kind === 'float' && p.area === 'planet') return land(state, p); // the same key brings you down
  if (id === 'veil' && p.power?.kind === 'veil') { p.power.life = p.power.t + 1; return; }
  if (id === 'stop') { const on = state.moveFx?.find(f => f.kind === 'stop' && f.who === p.id && f.life > 1e8); if (on) { on.life = on.t + 24; return; } }
  if (NEW_MOVES.has(id)) { // (these may mean something else when pressed again; aboard, only the slide)
    if (id !== 'iceslide' && p.area !== 'planet') return;
    if (pressAgain(state, p, id, aim(state, p, c), c, slot)) return;
  }
  const springOpen = id === 'springdash' && k.spring && k.spring.n > 0 && state.tick <= k.spring.until, bounceNo = springOpen ? 3 - k.spring.n : 0;
  const q = CHARGED.has(id) ? Math.min(1, (k.charging?.slot === slot ? k.charging.t : 0) / 60) : 0;
  if (CHARGED.has(id)) delete k.charging;
  if ((k.cool[slot] > 0 && !springOpen) || (p.area !== 'planet' && p.area !== 'deck') || p.deep || p.mini?.id) return;  if (p.engrave) return;
  if (PASSIVE.has(id)) return; // (it works by itself)
  if ((id === 'veil' || id === 'stop') && juice(p, id) < JUICE_MIN) return tell(p, `${MOVES[id][0]} IS STILL FILLING UP`);
  if (id === 'veil' && p.power?.kind === 'float' && p.area === 'planet' && !footing(state, p)) return tell(p, 'LAND FIRST');
  if (p.puppet) { p.notice = 'THE PUPPET MASTER HAS YOUR POWERS'; p.noticeId = (p.noticeId ?? 0) + 1; return; }
  if (id === 'springdash') { // two more bounces within a moment, then the wait
    if (springOpen) { k.spring.n--; k.spring.until = state.tick + 50; k.cool[slot] = k.spring.n > 0 ? 0 : MOVES[id][2]; if (k.spring.n <= 0) delete k.spring; }
    else { k.spring = { n: 2, until: state.tick + 50 }; k.cool[slot] = 0; }
  } else k.cool[slot] = MOVES[id][2];
  if (p.rush && (id === 'slash' || DASHES.has(id))) k.cool[slot] = Math.ceil(MOVES[id][2] * 0.4); // (Blood Rush)
  k.n++;
  const a = aim(state, p, c), deck = p.area === 'deck';
  const base = { x: p.x, y: p.y, who: p.id, lift: deck ? 0 : p.lift ?? 0, on: deck ? 'deck' : state.landed };
  const face = () => { p.face = Math.abs(a.dx) > Math.abs(a.dy) ? (a.dx < 0 ? 'left' : 'right') : a.dy < 0 ? 'up' : 'down'; };
  if (DASHES.has(id)) { // the way you are walking; standing still, toward the mouse (the better dashes do more on the way)
    const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, d = Math.hypot(kx, ky);
    const dx = d ? kx / d : a.dx, dy = d ? ky / d : a.dy;
    add(state, { ...base, kind: 'dash', variant: id, m: id === 'iceslide' ? 1.3 : id === 'chargedash' ? 1 + 2.2 * q : id === 'springdash' ? 1 + 0.3 * bounceNo : 1, cut: {}, dx, dy, face: p.face, life: 26, trail: [[p.x, p.y]] });
    if (deck) { p.vx = dx * 9; p.vy = dy * 9; }
    return;
  }
  face();
  if (NEW_MOVES.has(id)) return castNew(state, p, id, a, base, k, slot);
  if (id === 'slingshot') { // a stone, lobbed as far as you held
    const far = 150 + 430 * q, d = Math.hypot(a.x - p.x, a.y - p.y) || 1, reach = a.t || Number.isFinite(c.ax) ? Math.min(far, d) : far, tx = p.x + a.dx * reach, ty = p.y + a.dy * reach, dur = 14 + Math.round(reach / 30);
    add(state, { ...base, kind: 'fireball', stone: q < 0.34 ? 'stone1' : q < 0.75 ? 'stone2' : 'stone3', q, sx: p.x, sy: p.y, tx, ty, z: 20, dur, life: dur, trail: [] });
    return;
  }
  const at = (kind, more) => add(state, { ...base, kind, ...more });
  const tx = a.x, ty = a.y, off = { who: p.id };
  if (id === 'float' || id === 'veil') { // powers you wear for a while
    if (deck) return;
    const life = 1e9; // until you say otherwise (or the skin's meter runs out)
    unaura(state, p);
    if (p.power?.kind === 'veil' && p.power.hid) delete p.untouched; // (one worn power at a time)
    delete p.floatY;
    p.power = { kind: id, t: 0, life, safe: [p.x, p.y], hid: !p.untouched, own: true };
    if (id === 'veil') p.untouched = true;
    at('aura', { power: id, life });
    at('bump', { x: p.x, y: p.y, life: 20 });
  } else if (id === 'blink') { // as far toward the aim as there is ground to stand on
    if (deck) return;
    const sx = p.x, sy = p.y, to = Number.isFinite(c.ax) ? [c.ax, c.ay] : [sx + a.dx * 260, sy + a.dy * 260];
    const d = Math.hypot(to[0] - sx, to[1] - sy) || 1;
    for (let far = Math.min(d, 340); far > 0; far -= 16) {
      const x = sx + (to[0] - sx) / d * far, y = sy + (to[1] - sy) / d * far;
      if (free(state, x, y, p)) { to[0] = Math.round(x); to[1] = Math.round(y); break; }
      if (far <= 16) { to[0] = sx; to[1] = sy; }
    }
    at('blink', { sx, sy, tx: Math.round(to[0]), ty: Math.round(to[1]), life: BLINK.life }); // (you arrive in the dark: step())
  } else if (id === 'whip') at('whip', { angle: Math.atan2(a.dy, a.dx), dx: a.dx, dy: a.dy, life: 20, hit: {} });
  else if (id === 'pendulum') { // one half turn (pi radians) across the front of you; click again while it swings and it stacks: faster, harder, and it keeps going round
    const ex = state.moveFx?.find(o => o.kind === 'pendulum' && o.who === p.id && o.left > 0);
    if (ex) { ex.left += Math.PI; ex.stack = Math.min(5, ex.stack + 1); }
    else at('pendulum', { life: 1e9, ang: Math.atan2(a.dy, a.dx) - Math.PI / 2, left: Math.PI, stack: 1, hits: {} });
  }
  else if (id === 'cog') at('cog', { dx: a.dx, dy: a.dy, life: 64, hits: {} }); // out and back
  else if (id === 'pulse') at('pulse', { sx: p.x, sy: p.y, dx: a.dx, dy: a.dy, life: 46, hit: [] });
  else if (id === 'rod') { // a bit of cloud, thrown straight
    const pw = p.kit?.cloud ? [p.kit.cloud] : [], speed = pw.includes('squall') ? 16 : 11, small = pw.includes('haze');
    const tint = { squall: '#a8f0d8', haze: '#d8d8f4', cirra: '#a8e8ff', volta: '#fff0a0', vesper: '#d0a0ff' }[pw[pw.length - 1]];
    for (const off of small ? [-0.22, 0, 0.22] : [0]) {
      const c = Math.cos(off), s = Math.sin(off);
      add(state, { ...base, kind: 'cloudshot', y: p.y - 24, vx: (a.dx * c - a.dy * s) * speed, vy: (a.dx * s + a.dy * c) * speed, life: pw.includes('squall') ? 90 : 70, trail: [], hits: {}, pw, small, tint });
    }
  } else if (id === 'thunder') at('thunder', { x: tx, y: ty, key: a.t?.key, life: 34, chain: [] });
  else if (id === 'spikes') at('spikes', { dx: a.dx, dy: a.dy, life: 70 });
  else if (id === 'beam') at('beam', { dx: a.dx, dy: a.dy, life: 30 });
  else if (id === 'echo') at('echo', { life: 40, done: [] });
  else if (id === 'halo') at('halo', { x: tx, y: ty, key: a.t?.key, life: 60 });
  else if (id === 'slash') {
    add(state, { ...base, kind: 'slash', angle: Math.atan2(a.dy, a.dx), flip: k.n % 2 ? 1 : -1, life: 16 });
    at('bump', { x: p.x + a.dx * 72, y: p.y + a.dy * 56, life: 18 });
    if (!deck) {
      slide(state, p, a.dx, a.dy, 24);
      for (const t of targets(state)) {
        const d = Math.hypot(t.x - p.x, t.y - p.y);
        if (d <= 100 + t.r && (d < 50 || ((t.x - p.x) * a.dx + (t.y - p.y) * a.dy) / d > 0.2)) strike(state, p, t, p.x, p.y, 46, 'slash');
      }
    }
  } else if (id === 'wisps') { // out, or away
    k.ghosts = k.ghosts === false;
  } else if (id === 'homing') { // they go after the mouse (or the creature locked on to) and do not stop until they are there
    const mouse = Number.isFinite(c.ax) && Number.isFinite(c.ay), lock = a.t && a.t.key === k.lock ? k.lock : null;
    k.aim = mouse ? [c.ax, c.ay] : [a.x, a.y - (a.t ? 14 : 0)];
    [-1, 0.15, 1].forEach((side, i) => add(state, {
      ...base, kind: 'bolt', key: lock, y: p.y - 24, life: 1e9, trail: [], hits: {},
      vx: (a.dx * 0.5 - a.dy * side) * 10, vy: (a.dy * 0.5 + a.dx * side) * 10 - 4 + i,
    }));  } else if (id === 'grapple') {
    add(state, { ...base, kind: 'hook', key: a.t?.key, tx: a.x, ty: a.y - 14, hx: p.x, hy: p.y - 20, s: 'out', life: 400 });
  } else if (id === 'fire') {
    const dur = 24 + Math.round(Math.hypot(a.x - p.x, a.y - p.y) / 40);
    add(state, { ...base, kind: 'fireball', key: a.t?.key, sx: p.x, sy: p.y, tx: a.x, ty: a.y, z: 26, dur, life: dur, trail: [] });
  }
}

/** True if the command was about abilities. */
export function movesCommand(state, player, c) {
  if (player.area === 'planet' && (c.type === 'move' || c.type === 'moveLock' || c.type === 'moveSee') && c.things) { register(state, c.things); tuck(state, player); }
  if (c.type === 'moveSee') return true;
  if (c.type === 'moveZap') { zap(state, player, c); return true; }
  if (c.type === 'move') { use(state, player, c); return true; }
  if (c.type === 'moveHold') { const k = kit(player), s = c.slot ? 1 : 0; if (CHARGED.has(k.slots[s]) && k.cool[s] <= 0 && player.area === 'planet' && !player.puppet) k.charging = { slot: s, t: 0 }; return true; }
  if (c.type === 'moveAim') { if (Number.isFinite(c.ax) && Number.isFinite(c.ay)) kit(player).aim = [c.ax, c.ay]; return true; } // the mouse, while shots are out
  if (c.type === 'moveLock') { kit(player).lock = c.key ?? null; return true; }
  if (c.type === 'moveTake') { // put what lies here in place of one of your two; what comes out is left lying in its place
    const s = nearSpot(state, player), k = kit(player), slot = c.slot ? 1 : 0, id = s && (s.holds ?? s.id);
    if (s && !player.engrave && !player.deep && !carried(k).includes(id)) player.engrave = { id, slot, t: 0, at: [state.landed, s.id] };
    return true;
  }
  if (c.type === 'moveAdmin' && MOVES[c.id]) { // the admin's I menu
    const k = kit(player), slot = c.slot ? 1 : 0, other = 1 - slot;
    if (k.slots[other] === c.id) k.slots[other] = k.slots[slot];
    k.slots[slot] = c.id; k.cool[slot] = 0;
    return true;
  }
  if (c.type === 'wispSend') { sendWisps(state, player, c); return true; }
  return false;
}

/** Standing on your cloud, a click drops lightning from it: on what you clicked, and one leap on. */
export const ZAP = { wait: 22, reach: 430 };
function zap(state, p, c) {
  if (p.area !== 'planet' || p.power?.kind !== 'float' || p.power.tide || p.puppet || p.deep || p.mini?.id || p.engrave) return;
  if (state.tick - (p.zapAt ?? -999) < ZAP.wait || !Number.isFinite(c.ax) || !Number.isFinite(c.ay)) return;
  p.zapAt = state.tick;
  const all = targets(state), off = q => Math.hypot(q.x - c.ax, q.y - 14 - c.ay) - q.r;
  const hit = all.filter(q => off(q) < 50 && Math.hypot(q.x - p.x, q.y - p.y) < ZAP.reach + 80).sort((a, b) => off(a) - off(b))[0];
  const far = Math.hypot(c.ax - p.x, c.ay - p.y), k = Math.min(1, ZAP.reach / (far || 1));
  const x = hit ? hit.x : p.x + (c.ax - p.x) * k, y = hit ? hit.y : p.y + (c.ay - p.y) * k;
  const f = add(state, { kind: 'zap', x: Math.round(x), y: Math.round(y), who: p.id, lift: p.lift ?? 0, life: 18 });
  blast(state, p, x, y, 34, 20, 'spark');
  const next = targets(state).filter(q => (!hit || q.key !== hit.key) && Math.hypot(q.x - x, q.y - y) > 34 + q.r && Math.hypot(q.x - x, q.y - y) < 220).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (next) { f.leap = [Math.round(next.x), Math.round(next.y)]; strike(state, p, next, x, y, 14, 'bolt'); }
}

/** SPACE with the soul lights out: all three go for what you point at (or whatever is nearest); in the sewer, one a press. */
function sendWisps(state, p, c) {
  const k = kit(p);
  if (!k.slots.includes('wisps') || k.ghosts === false || p.area !== 'planet' || p.deep || p.puppet || p.mini?.id) return;
  const mine = (state.moveFx ?? []).filter(f => f.pet && f.who === p.id && f.on === state.landed);
  const sewer = inSewer(state, p);
  const left = (k.rest ?? 0) - state.tick; // (in the sewer: all three, as fast as you press, then two seconds)
  if (!mine.length || (sewer ? left > 0 && left <= 100 : mine.some(f => f.go))) return;
  const a = aim(state, p, c);
  if (!sewer) { for (const f of mine) f.go = { key: a.t?.key ?? null, x: a.x, y: a.y - (a.t ? 14 : 0), t: 40 }; return; }
  const f = mine.find(o => !o.used) ?? mine[0];
  delete f.prey;
  f.used = true;
  f.go = { key: a.t?.key ?? null, x: a.x, y: a.y - (a.t ? 14 : 0), t: 40 };
  if (mine.every(o => o.used)) { for (const o of mine) delete o.used; k.rest = state.tick + 100; }
}

/** A knock on the world itself: whatever is drawn there shakes and sheds bits of itself (moveart.js). */
export const bump = (state, f, x, y) => add(state, { kind: 'bump', x, y, life: 20, lift: f.lift, on: f.on, who: f.who });

/** Ground you could stand on under you: no wall, and no sea that would have you. */
const footing = (state, p) => free(state, p.x, p.y, p) && !world(state)?.wet?.(state.worlds[state.landed], p.x, p.y);
/** Sky Walk's key again: down you come, if there is anything under you; again on the way down, and up you stay. */
function land(state, p) {
  const w = p.power;
  if (w.life - w.t <= 20) w.life = 1e9;
  else if (footing(state, p)) w.life = w.t + 20;
  else { p.notice = 'NO GROUND BELOW: FLY ON, THEN LAND'; p.noticeId = (p.noticeId ?? 0) + 1; }
}

/** The powers you wear: floating, the rush, burrowing. */
function wear(state, p) {
  const w = p.power;
  p.past ??= [];
  if (state.tick % 3 === 0 && p.area === 'planet') { p.past.push([p.x, p.y]); if (p.past.length > 60) p.past.shift(); } // the last 3 seconds
  if (!w) return;
  w.t++;
  if (w.kind === 'veil' && w.own) { // (the skin runs down while it is on)
    const k = kit(p), left = juice(p, 'veil') - 1;
    (k.juice ??= {}).veil = Math.max(0, left);
    if (left <= 0) w.life = Math.min(w.life, w.t);
  }
  const solid = p.area === 'planet' && !footing(state, p);
  if (w.own && !carried(kit(p)).includes(w.kind)) w.life = Math.min(w.life, w.t + 20); // (you swapped that move away: down you come)
  if (p.area === 'planet' && !solid) w.safe = [p.x, p.y];
  if (w.kind === 'float') p.floatY = Math.round(Math.min(1, w.t / 20, (w.life - w.t) / 20) * 46 + Math.sin(w.t * 0.11) * 5);
  if (w.t < w.life && p.area === 'planet') return;
  if (w.kind === 'float' && p.area === 'planet' && solid) { w.life = w.t + 2; return; } // over a wall or the sea: you keep flying until there is ground, never sent back
  if (p.area === 'planet' && solid) [p.x, p.y] = w.safe; // never left inside a wall, or over nothing
  if (w.kind === 'veil' && w.hid) delete p.untouched;
  delete p.power;
  delete p.floatY;
  unaura(state, p);
}

/** One tick of one thing in the air. */
function step(state, f) {
  f.t++;
  const p = state.players[f.who];
  if (!p) return;
  if (STEPS[f.kind]) { if (f.on === state.landed) STEPS[f.kind](state, f, p); return; }
  const found = () => (f.key && f.on === state.landed ? targets(state).find(t => t.key === f.key) : null);
  if (f.kind === 'blink') {
    if (f.t === BLINK.jump && p.area === 'planet' && f.on === state.landed) { p.x = f.tx; p.y = f.ty; }
  } else if (f.kind === 'dash') {
    if (f.t <= 12) {
      if (p.area === 'planet') slide(state, p, f.dx, f.dy, 16 * (f.m ?? 1));
      f.trail.push([p.x, f.variant === 'springdash' ? p.y - Math.sin(f.t / 12 * Math.PI) * (40 + 16 * (f.m - 1) * 3) : p.y]);
      const v = f.variant;
      if (v === 'echodash') { if (f.t === 1) f.from = [f.x, f.y]; if (f.t === 12) add(state, { kind: 'echoghost', who: f.who, x: p.x, y: p.y, ex: p.x, ey: p.y, sx: f.from[0], sy: f.from[1], face: f.face, life: 46, cut: {}, lift: f.lift, on: f.on }); }
      if (v === 'springdash' && f.t === 12) add(state, { kind: 'impact', x: p.x, y: p.y, life: 14, col: 'cloud', lift: f.lift, on: f.on });
      if (v === 'iceslide' && p.area === 'planet') iceDash(state, f, p);
      if (p.area === 'planet' && v && v !== 'dash') {
        if (v === 'slashdash') { for (const q of targets(state)) if (!f.cut[q.key] && Math.hypot(q.x - p.x, q.y - p.y) < q.r + 64) { f.cut[q.key] = 1; strike(state, p, q, p.x, p.y, 50, 'slash'); } } // cuts whatever you pass, once each
        else if ((v === 'firedash' || v === 'frostdash') && f.t % 2 === 0) add(state, { kind: 'burn', x: p.x, y: p.y + 10, life: 120, s: 0.55, ice: v === 'frostdash', lift: f.lift, on: f.on, who: f.who }); // a trail that stays
        else if (v === 'gustdash') { for (const q of targets(state)) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > 96 + q.r) continue; const k = 24 / (d || 1); q.push?.((q.x - p.x) * k, (q.y - p.y) * k); /* the wind keeps shoving, every tick */ if (!f.cut[q.key]) { f.cut[q.key] = 1; strike(state, p, q, p.x, p.y, 60, 'fog', 0.3); } } } // a shove all the way, hardly a hurt (once each)
        else if (v === 'thunderdash' && f.t === 12) { add(state, { kind: 'impact', x: p.x, y: p.y - 14, life: 18, col: 'bolt', lift: f.lift, on: f.on }); add(state, { kind: 'scorch', x: p.x, y: p.y + 14, life: 90, lift: f.lift, on: f.on, col: 'bolt' }); blast(state, p, p.x, p.y, 110, 60, 'bolt'); }
      }
    }
  } else if (f.kind === 'bolt') {
    const lock = found(), [gx, gy] = lock ? [lock.x, lock.y - 14] : kit(p).aim ?? [f.x, f.y];
    const d = Math.hypot(gx - f.x, gy - f.y), want = Math.min(12, 4 + d * 0.12), turn = f.t < 10 ? 0.05 : 0.17; // they fan out first, then bear in
    f.trail.push([f.x, f.y]);
    if (f.trail.length > 11) f.trail.shift();
    if (d > 0) { f.vx += ((gx - f.x) / d * want - f.vx) * turn; f.vy += ((gy - f.y) / d * want - f.vy) * turn; }
    f.x += f.vx; f.y += f.vy;
    if (p.area === 'planet') for (const q of targets(state)) { // what they pass through is hurt on the way
      if (state.tick < (f.hits[q.key] ?? 0) || Math.hypot(q.x - f.x, q.y - 14 - f.y) > q.r) continue;
      f.hits[q.key] = state.tick + 30;
      strike(state, p, q, f.x, f.y + 14, 14, 'bolt');
    }
    if (f.t > 16 && Math.hypot(gx - f.x, gy - f.y) < 20) { // arrived
      add(state, { kind: 'impact', x: f.x, y: f.y, life: 16, col: 'bolt', lift: f.lift, on: f.on });
      add(state, { kind: 'scorch', x: f.x, y: f.y + 14, life: 90, lift: f.lift, on: f.on, col: 'bolt' });
      bump(state, f, f.x, f.y + 14);
      f.life = f.t;
    }  } else if (f.kind === 'cloudshot') { // it flies straight, puffs out a little, and bursts on the first thing it hits
    f.trail.push([f.x, f.y]);
    if (f.trail.length > 8) f.trail.shift();
    f.x += f.vx; f.y += f.vy;
    const works = state.worlds?.Stormloom?.works;
    for (const sh of works?.shots ?? []) { // a cloud stops what is thrown at you
      if (sh.t < 190 && Math.hypot(sh.x - f.x, sh.y - f.y) < 40) {
        sh.t = 999;
        add(state, { kind: 'impact', x: sh.x, y: sh.y, life: 16, col: 'cloud', lift: f.lift, on: f.on });
        if (!f.pw.includes('cirra')) f.life = f.t;
        break;
      }
    }
    for (const q of works?.twisters ?? []) { // a cloud can break a small twister, and wears a big one down
      if (Math.hypot(q.x - f.x, q.y - f.y - 24) < q.r + 24) {
        if (q.big) q.t += 120; else q.t = 99999;
        add(state, { kind: 'impact', x: q.x, y: q.y - 20, life: 16, col: 'cloud', lift: f.lift, on: f.on });
        f.life = f.t;
        break;
      }
    }
    if (p.area === 'planet' && f.life > f.t) {
      const q = targets(state).find(q => state.tick >= (f.hits[q.key] ?? 0) && Math.hypot(q.x - f.x, q.y - 14 - f.y) <= q.r + 6);
      if (q) {
        const col = f.small ? 'fog' : 'cloud';
        f.hits[q.key] = state.tick + 20;
        strike(state, p, q, f.x, f.y + 14, f.pw.includes('squall') ? 44 : 22, col);
        if (f.pw.includes('volta')) { // it arcs on
          const next = targets(state).filter(o => o.key !== q.key && Math.hypot(o.x - q.x, o.y - q.y) < 300).sort((m, n) => Math.hypot(m.x - q.x, m.y - q.y) - Math.hypot(n.x - q.x, n.y - q.y))[0];
          if (next) { strike(state, p, next, q.x, q.y, 14, 'arc'); add(state, { kind: 'impact', x: next.x, y: next.y, life: 16, col: 'bolt', lift: f.lift, on: f.on }); }
        }
        if (f.pw.includes('vesper')) blast(state, p, f.x, f.y, 80, 26, 'cloud');
        add(state, { kind: 'impact', x: f.x, y: f.y, life: 16, col: 'cloud', lift: f.lift, on: f.on });
        if (!f.pw.includes('cirra')) f.life = f.t;
      }
    }
  } else if (f.kind === 'blister') { // it waits; something comes near; it goes
    if (f.t > 20 && f.t < f.life && targets(state).some(q => q.max && Math.hypot(q.x - f.x, q.y - f.y) < q.r + 55)) {
      blast(state, p, f.x, f.y, 100, 30, 'blood');
      add(state, { kind: 'pop', x: f.x, y: f.y, life: 18, lift: f.lift, on: f.on });
      bump(state, f, f.x, f.y);
      f.life = f.t;
    }
  } else if (f.kind === 'hook') {
    const hx = p.x, hy = p.y - 20, t = found();
    if (f.s === 'out') {
      if (t) { f.tx = t.x; f.ty = t.y - 14; }
      const d = Math.hypot(f.tx - f.hx, f.ty - f.hy);
      if (d <= 30) {
        f.st = 0;
        if (t?.pull) { f.s = 'reel'; add(state, { kind: 'impact', x: f.tx, y: f.ty, life: 14, col: 'hook', lift: f.lift, on: f.on }); }
        else { f.s = 'back'; if (t) strike(state, p, t, p.x, p.y, 0, 'hook'); else add(state, { kind: 'dust', x: f.tx, y: f.ty + 14, life: 20, lift: f.lift, on: f.on }); }
      } else { f.hx += (f.tx - f.hx) / d * 30; f.hy += (f.ty - f.hy) / d * 30; }
      if (f.t > 40) f.s = 'back';
    } else if (f.s === 'reel') {
      if (!t) { f.s = 'back'; return; }
      p.frozen = Math.max(p.frozen ?? 0, 2); // you stand your ground; it is the other one that comes
      f.st++;
      const d = Math.hypot(t.x - p.x, t.y - p.y), go = Math.min(3 + f.st * 1.3, 17); // the line takes up, then yanks
      if (d <= 66 || f.st > 80) { strike(state, p, t, p.x, p.y, 16, 'hook'); add(state, { kind: 'dust', x: t.x, y: t.y, life: 20, lift: f.lift, on: f.on }); f.t = f.life; return; }
      const x = t.x + (p.x - t.x) / d * go, y = t.y + (p.y - t.y) / d * go;
      t.pull(x, y);
      t.hold?.(30);
      f.hx = x; f.hy = y - 14;
      if (f.st % 4 === 0) add(state, { kind: 'dust', x, y, life: 14, lift: f.lift, on: f.on });
    } else {
      const d = Math.hypot(hx - f.hx, hy - f.hy);
      if (d <= 40) f.t = f.life;
      else { f.hx += (hx - f.hx) / d * 38; f.hy += (hy - f.hy) / d * 38; }
    }
  } else if (f.kind === 'echoghost') { // the echo: after a beat, it runs the dash backwards and cuts what is in the way
    if (f.t > 22) {
      const u = Math.min(1, (f.t - 22) / 18); f.x = f.ex + (f.sx - f.ex) * u; f.y = f.ey + (f.sy - f.ey) * u;
      if (p.area === 'planet') for (const q of targets(state)) if (!f.cut[q.key] && Math.hypot(q.x - f.x, q.y - f.y) < q.r + 56) { f.cut[q.key] = 1; strike(state, p, q, f.x, f.y, 50, 'slash'); }
    }
  } else if (f.kind === 'sweep') { // one wide cut, in an arc in front of you
    f.x = p.x; f.y = p.y;
    if (f.t === 3 && p.area === 'planet') for (const q of targets(state)) {
      const dx = q.x - f.x, dy = q.y - f.y, d = Math.hypot(dx, dy); if (d > f.r + q.r) continue;
      let da = Math.atan2(dy, dx) - f.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < (f.arc ?? 1.35)) strike(state, p, q, f.x, f.y, f.push ?? 70, f.col ?? 'slash', f.dmg);
    }
  } else if (f.kind === 'fireball') {
    const t = found();
    if (t) { f.tx = t.x; f.ty = t.y; }
    const u = Math.min(1, f.t / f.dur);
    f.trail.push([f.x, f.y - f.z]);
    if (f.trail.length > 10) f.trail.shift();
    f.x = f.sx + (f.tx - f.sx) * u;
    f.y = f.sy + (f.ty - f.sy) * u;
    f.z = 26 * (1 - u) + Math.sin(u * Math.PI) * 120;
    if (f.t >= f.dur && f.stone) {
      add(state, { kind: 'impact', x: f.tx, y: f.ty - 8, life: 16, col: 'slash', lift: f.lift, on: f.on });
      blast(state, p, f.tx, f.ty, 34 + 30 * f.q, 40 + 40 * f.q, f.stone);
      f.life = f.t;
    } else if (f.t >= f.dur) {
      add(state, { kind: 'boom', x: f.tx, y: f.ty, life: 34, lift: f.lift, on: f.on });
      add(state, { kind: 'burn', x: f.tx, y: f.ty, life: 160, lift: f.lift, on: f.on, who: f.who });
      blast(state, p, f.tx, f.ty, 80, 70, 'fire');
      bump(state, f, f.tx - 30, f.ty); bump(state, f, f.tx + 30, f.ty - 20);
    }
  } else if (f.kind === 'burn') {
    if (f.t % 36 === 0 && f.t < 100) blast(state, p, f.x, f.y, 62 * (f.s ?? 1), 0, f.ice ? 'fog' : 'fire');
  } else if (f.kind === 'thunder') {
    const t = found();
    if (t && f.t < 10) { f.x = t.x; f.y = t.y; }
    if (f.t === 10) { // it lands, then leaps to the two nearest
      blast(state, p, f.x, f.y, 50, 30, 'spark');
      bump(state, f, f.x, f.y);
      let [x, y] = [f.x, f.y];
      const seen = new Set(t ? [t.key] : []);
      f.chain = [[x, y]];
      for (let i = 0; i < 2 && p.area === 'planet'; i++) {
        const next = targets(state).filter(q => !seen.has(q.key) && Math.hypot(q.x - x, q.y - y) < 280).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (!next) break;
        seen.add(next.key);
        [x, y] = [next.x, next.y];
        f.chain.push([x, y]);
        strike(state, p, next, f.chain[i][0], f.chain[i][1], 20, 'spark');
      }
    }
  } else if (f.kind === 'pulse') { // the thrown rib: out in a curve, and back to wherever you have got to
    const u = f.t / f.life, out = Math.sin(u * Math.PI) * 360, wide = Math.sin(u * Math.PI * 2) * 70, back = Math.max(0, u - 0.5) * 2;
    f.x = f.sx + (p.x - f.sx) * back + f.dx * out - f.dy * wide;
    f.y = f.sy + (p.y - f.sy) * back + f.dy * out + f.dx * wide;
    if (f.t === Math.floor(f.life / 2)) f.hit = []; // (it may bite the same one again on the way home)
    if (p.area === 'planet') for (const t of targets(state)) if (!f.hit.includes(t.key) && Math.hypot(t.x - f.x, t.y - f.y) <= 46 + t.r) { f.hit.push(t.key); strike(state, p, t, f.x - f.dx * 40, f.y - f.dy * 40, 40, 'bone'); }
  } else if (f.kind === 'lash') {
    f.x = p.x; f.y = p.y;
    if (f.t === 10) { blast(state, p, p.x, p.y, 130, 60, 'blood'); for (let i = 0; i < 6; i++) bump(state, f, p.x + Math.cos(i * 1.05) * 120, p.y + Math.sin(i * 1.05) * 76); }
  } else if (f.kind === 'whip') { // the crack lands at the tip: the body of the cord hurts a little, the end a lot
    f.x = p.x; f.y = p.y;
    if (f.t === 6 && p.area === 'planet') for (const q of targets(state)) {
      const rx = q.x - p.x, ry = q.y - p.y, u = rx * f.dx + ry * f.dy, side = Math.abs(-rx * f.dy + ry * f.dx);
      if (u > 10 && u < 330 + q.r && side < 34 + q.r) strike(state, p, q, p.x, p.y, 50, 'blood', u > 210 ? 7 : 3);
    }
  } else if (f.kind === 'pendulum') { // the bob goes round you, and hurts what it passes
    f.x = p.x; f.y = p.y;
    const adv = Math.min(f.left, 0.15 * (1 + 0.4 * (f.stack - 1))); f.ang += adv; f.left -= adv; // each click adds a half turn, and speed
    const a = f.ang, bx = p.x + Math.cos(a) * 120, by = p.y - 22 + Math.sin(a) * 76;
    if (p.area !== 'planet' || f.left <= 0) { f.life = f.t; return; }
    for (const q of targets(state)) if (state.tick >= (f.hits[q.key] ?? 0) && Math.hypot(q.x - bx, q.y - 14 - by) <= q.r + 34) { f.hits[q.key] = state.tick + Math.max(6, 20 - f.stack * 3); strike(state, p, q, p.x, p.y, 60 + f.stack * 10, 'bone', 3 + f.stack * 2); }
  } else if (f.kind === 'cog') { // the cog flies out and comes home, and cuts what it passes on the way each way
    f.x = p.x; f.y = p.y;
    if (p.area !== 'planet') { f.life = f.t; return; }
    const d = 330 * Math.sin(Math.PI * f.t / f.life), bx = p.x + f.dx * d, by = p.y - 22 + f.dy * d * 0.8, leg = f.t < f.life / 2 ? 'o' : 'r';
    for (const q of targets(state)) if (!f.hits[q.key + leg] && Math.hypot(q.x - bx, q.y - 14 - by) <= q.r + 38) { f.hits[q.key + leg] = 1; strike(state, p, q, bx, by, 50, 'bone', 4); }
  } else if (f.kind === 'sand') { // an hourglass on the ground: what is in the sand is held, and wears down
    const r = 130 * Math.min(1, f.t / 12);
    if (p.area === 'planet') for (const q of targets(state)) if (!q.boss && Math.hypot(q.x - f.x, (q.y - f.y) * 1.4) <= r + q.r) { q.hold?.(6); if (f.t % 40 === 0) q.hit?.(p, crew(state), 1); }
  } else if (f.kind === 'spikes') {
    if (f.t % 4 === 0 && f.t <= 28) {
      const d = 30 + f.t / 4 * 58, x = f.x + f.dx * d, y = f.y + f.dy * d;
      blast(state, p, x, y, 40, 46, 'bone');
      bump(state, f, x, y);
    }
  } else if (f.kind === 'wisp' && f.go) { // sent: straight there, strike, and home again
    const q = f.go.key ? targets(state).find(o => o.key === f.go.key) : null, gx = q ? q.x : f.go.x, gy = q ? q.y - 14 : f.go.y;
    const d = Math.hypot(gx - f.x, gy - f.y) || 1, v = Math.min(d, 24);
    f.trail.push([f.x, f.y]);
    if (f.trail.length > 8) f.trail.shift();
    f.x += (gx - f.x) / d * v; f.y += (gy - f.y) / d * v;
    if (d < 30 || --f.go.t <= 0) {
      if (q) { strike(state, p, q, p.x, p.y, 30, 'soul'); q.hit?.(p, crew(state), 2); } else blast(state, p, f.x, f.y + 14, 34, 30, 'soul'); // (sent, they hit twice as hard)
      delete f.go;
    }
  } else if (f.kind === 'wisp') {
    if (f.pet && Math.hypot(f.x - p.x, f.y - p.y) > 600) { Object.assign(f, { x: p.x, y: p.y - 30, trail: [] }); delete f.prey; } // (you were carried off: they are with you still)
    const near = p.area === 'planet' ? targets(state).filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 320 && (!f.pet || q.max && !q.tame)) : []; // (yours that stay only go for what would hurt you)
    f.cool = Math.max(0, (f.cool ?? 30 + f.i * 14) - 1);
    let prey = f.cool === 0 ? near[f.i % Math.max(1, near.length)] : null;
    if (f.pet && inSewer(state, p)) { // in the sewer yours go in turn: one out at a time, the others waiting at your side
      const mates = state.moveFx.filter(o => o.pet && o.who === f.who);
      if (!f.prey && prey && !mates.some(o => o.prey || o.go)) f.prey = prey.key;
      prey = f.prey ? near.find(q => q.key === f.prey) ?? null : null;
      if (!prey) delete f.prey;
    }
    const an = f.t * 0.07 + f.i * 2.09, gx = prey ? prey.x : p.x + Math.cos(an) * 74, gy = prey ? prey.y - 14 : p.y - 30 + Math.sin(an) * 40;
    const d = Math.hypot(gx - f.x, gy - f.y) || 1, v = Math.min(d, prey ? 13 : 9);
    f.trail.push([f.x, f.y]);
    if (f.trail.length > 8) f.trail.shift();
    f.x += (gx - f.x) / d * v; f.y += (gy - f.y) / d * v;
    if (prey && d < 24) {
      strike(state, p, prey, p.x, p.y, 30, 'soul');
      const turns = f.pet && inSewer(state, p);
      f.cool = turns ? 250 : f.pet ? 150 : 55;
      if (turns) { delete f.prey; for (const o of state.moveFx) if (o !== f && o.pet && o.who === f.who) o.cool = Math.max(o.cool ?? 0, 125); } // a good while before the next
    }
  } else if (f.kind === 'stop') {
    if (f.life < 1e8) return; // (letting go)
    const k = kit(p), left = juice(p, 'stop') - 1;
    (k.juice ??= {}).stop = Math.max(0, left);
    if (left <= 0 || p.area !== 'planet' || f.on !== state.landed || !carried(k).includes('stop')) { f.life = f.t + 24; return; }
    f.x = p.x; f.y = p.y; f.lift = p.lift ?? 0;
    const list = targets(state), near = list.filter(t => t.pull && Math.hypot(t.x - p.x, t.y - p.y) < 520);
    f.held = near.map(t => f.held.find(h => h[0] === t.key) ?? [t.key, t.x, t.y]);
    for (const [key, x, y] of f.held) { const t = near.find(q => q.key === key); t.pull(x, y); t.hold?.(4); }
  } else if (f.kind === 'rewind') {
    if (f.t <= 14 && p.area === 'planet') { const u = f.t / 14; p.x = f.sx + (f.tx - f.sx) * u; p.y = f.sy + (f.ty - f.sy) * u; p.frozen = Math.max(p.frozen ?? 0, 2); }
  } else if (f.kind === 'beam') {
    f.x = p.x; f.y = p.y;
    if (f.t === 8 || f.t === 18) for (let d = 60; d <= RANGE; d += 80) { blast(state, p, f.x + f.dx * d, f.y + f.dy * d, 42, 24, 'spark'); if (f.t === 8) bump(state, f, f.x + f.dx * d, f.y + f.dy * d); }
  } else if (f.kind === 'echo') {
    const r = 30 + f.t * 8 * (f.sc ?? 1);
    if (p.area === 'planet') for (const t of targets(state)) if (!f.done.includes(t.key) && Math.abs(Math.hypot(t.x - f.x, t.y - f.y) - r) < 34 * Math.max(1, f.sc ?? 1)) { f.done.push(t.key); strike(state, p, t, f.x, f.y, 64, 'bone'); }
    if (f.t % 7 === 0) for (let i = 0; i < 7; i++) bump(state, f, f.x + Math.cos(i * 0.9 + f.t) * r, f.y + Math.sin(i * 0.9 + f.t) * r * 0.6);
  } else if (f.kind === 'halo') {
    const t = found();
    if (t && f.t < 20) { f.x = t.x; f.y = t.y; }
    if (f.t === 20 || f.t === 34 || f.t === 48) { blast(state, p, f.x, f.y, 70, 16, 'light'); if (f.t === 20) { bump(state, f, f.x - 36, f.y); bump(state, f, f.x + 36, f.y); } }
  }
}

/** What stays with you: the soul lights circle. */
function companions(state, p) {
  const has = carried(p.kit).filter(id => (id === 'wisps' && p.kit.ghosts !== false) || PASSIVE.has(id)); // (they are there for as long as they hold a slot)
  if (!has.includes('wisps') && state.moveFx?.some(f => f.pet && f.who === p.id)) state.moveFx = state.moveFx.filter(f => !(f.pet && f.who === p.id));
  if (!has.length || p.area !== 'planet' || p.deep) return;
  if (has.includes('wisps') && !state.moveFx?.some(f => f.pet && f.who === p.id && f.on === state.landed)) for (let i = 0; i < 3; i++) add(state, { kind: 'wisp', pet: true, i, x: p.x, y: p.y - 30, who: p.id, lift: p.lift ?? 0, life: 1e9, trail: [] });
}

export const ENGRAVE = 150, LEARNED = 240;
function showing(p) {
  const g = p.got;
  if (!g) return;
  if (g.t < 50) p.frozen = Math.max(p.frozen ?? 0, 2);
  if (++g.t >= LEARNED) delete p.got;
}
/** The item goes into you; what it pushes out of your two slots comes back to the satchel. */
function engraving(state, p) {
  const e = p.engrave;
  if (!e) return;
  const k = p.kit;
  if (p.puppet) { delete p.engrave; return; }
  p.frozen = Math.max(p.frozen ?? 0, 2);
  if (++e.t < ENGRAVE) return;
  delete p.engrave;
  const s = state.hidden?.[e.at?.[0]]?.find(q => q.id === e.at[1]), old = e.slot === 2 ? k.tog : k.slots[e.slot];
  if (!s || (s.holds ?? s.id) !== e.id || carried(k).includes(e.id)) return; // (somebody else had it first)
  s.holds = old ?? e.id;
  if (s.boss) state.hidden[e.at[0]] = state.hidden[e.at[0]].filter(q => q === s || q.boss !== s.boss || q.holds !== undefined); // (the ones not chosen fade)
  if (e.slot === 2) k.tog = e.id;
  else k.slots[e.slot] = e.id;
  k.cool[e.slot] = 0;
  p.got = { id: e.id, t: 0, learned: true, slot: e.slot }; // (the showing of it: moveart.js)
}

/** The Puppet Master takes it all: nothing worn, nothing still in the air. */
function strip(state, p) {
  if (p.power?.kind === 'veil' && p.power.hid) delete p.untouched;
  delete p.power;
  delete p.floatY;
  shed(p);
  if (state.moveFx?.some(f => f.who === p.id)) state.moveFx = state.moveFx.filter(f => f.who !== p.id);
}

/** Once a tick: cooldowns, and everything still in the air. */
export function movesTick(state) {
  for (const p of Object.values(state.players)) if (p.kit) { p.kit.cool = p.kit.cool.map(c => Math.max(0, c - 1));
    if (p.kit.charging) { if (p.area !== 'planet') delete p.kit.charging; else p.kit.charging.t = Math.min(90, p.kit.charging.t + 1); }
    if (p.kit.spring && state.tick > p.kit.spring.until) { const s = p.kit.slots.indexOf('springdash'); if (s >= 0) p.kit.cool[s] = Math.max(p.kit.cool[s], MOVES.springdash[2]); delete p.kit.spring; } if (p.puppet) strip(state, p); else companions(state, p); engraving(state, p); showing(p); wear(state, p);
    for (const id of ['veil', 'stop']) if (p.kit.juice?.[id] < JUICE && !toggledOn(state, p, id)) p.kit.juice[id] = Math.min(JUICE, p.kit.juice[id] + 0.34); }
  spots(state);
  propsTick(state);
  tidy(state);
  if (!state.moveFx?.length) return;
  for (const f of [...state.moveFx]) step(state, f);
  state.moveFx = state.moveFx.filter(f => f.t < f.life && (f.on === state.landed || f.on === 'deck'));
}
