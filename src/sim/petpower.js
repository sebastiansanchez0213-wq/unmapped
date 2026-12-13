// THE PET AT YOUR SIDE (web only). One at a time (P swaps), and each has two powers on R: one while you wander and
// another while a boss is on you. In a boss fight it is a second player: it goes in at the boss by itself and bites.
// State: player.pet (which), petCool, petAt (where it fights), petFx (its last strike), petHaste, petBreath,
// petShield, petMark (the jelly's spot), petBites (a power still biting).
// No drawing, no input.

import { PALS } from './pals.js';
import { GOODS } from './auctionstock.js';
import { WORLDS } from './worlds.js';
import { enemies, targets } from './movehits.js';
import * as Puppet from './puppet.js';

const power = (name, cool, about) => ({ name, cool, about });
const pet = (name, ink, out, fight) => ({ name, ink, out, fight });
// on stilts you lurch: nearly stopped as a foot plants, then swinging far out on the next
export const STRIDE = 0.15; // how fast the legs swing
export const onStilts = p => !!p.petStilts && p.area === 'planet' && !p.deep;
export const stiltPace = p => (onStilts(p) ? 1.75 * (0.5 + 0.78 * Math.abs(Math.sin((p.stiltT ?? 0) * STRIDE))) : 1);
/** How high off the ground they hold you: it dips a little in the middle of each step. */
export const stiltLift = p => (onStilts(p) ? 48 - Math.round(Math.abs(Math.sin((p.stiltT ?? 0) * STRIDE)) * 7) : 0);

export const PETS = {
  stride: pet('STILTON', [230, 170, 110], power('STILTS', 20, 'Up on long legs, and stride. R again to step down.'), power('STOMP', 600, 'One great kick at the boss.')),
  swim: pet('ACID RAY', [110, 220, 250], power('GLIDE', 720, 'You rise and drift over anything.'), power('ACID SPIT', 720, 'The boss burns for a while.')),
  glow: pet('VESPER', [250, 160, 225], power('SEEK', 600, 'Lays bare what is hidden near you.'), power('WARD', 1080, 'Nothing can touch you for 4 seconds.')),
  float: pet('NEEDLEFIN', [205, 150, 255], power('QUILL BURST', 420, 'Strikes everything small around you.'), power('VOLLEY', 540, 'Five quills into the boss.')),
  smash: pet('TONGUE SLUG', [255, 130, 170], power('BIG LICK', 480, 'Fetches everything lying about.'), power('TONGUE SLAM', 900, 'The hardest single blow there is.')),
  pull: pet('HAND SPIDER', [240, 205, 110], power('SILK SNARE', 600, 'Every creature near you stands stuck.'), power('REEL OUT', 360, 'Yanks you far from the boss.')),
  climb: pet('SKITTERLEG', [180, 235, 255], power('CARRY HOME', 1200, 'Runs you back to your ship.'), power('SCURRY', 720, 'You dodge at double pace.')),
  gnaw: pet('MEATMITE', [255, 130, 115], power('SECOND WIND', 900, 'Your sprint never tires for a while.'), power('FRENZY', 1080, 'It bites three times as fast.')),
  unlock: pet('CURSOR MOUSE', [120, 250, 180], power('CLICK WARP', 420, 'Jump to where the mouse points.'), power('REBOOT', 1200, 'Both your moves are ready again.')),
  au_puff: pet('MOSS PUFF', [150, 230, 130], power('BOUNCE', 300, 'A great hop the way you face.'), power('SPORE CUSHION', 900, 'A soft cloud: unharmed for 3 seconds.')),
  au_jelly: pet('LAMP JELLY', [130, 225, 250], power('LAMP POST', 180, 'Marks this spot. R again brings you back.'), power('JOLT', 720, 'Shocks the boss and shields you a moment.')),
  au_mimi: pet('MIMIKYU', [190, 120, 255], power('SHADOW CLAW', 45, 'Its dark hands tear at whatever you point at.'), power('DARK SLAM', 600, 'Both hands crash down on the boss.')),
};

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Every pet you could have out: the creatures you have won and the ones in the bag. */
export function owned(state, player) {
  const list = (state.pals?.got ?? []).filter(k => PALS[k]);
  for (const id of [...state.primer?.bag ?? [], player.gear?.pet]) if (id && GOODS[id]?.kind === 'pet' && !list.includes(id)) list.push(id);
  return list;
}
/** The one out now, or null. ('' is: you have put it away.) */
export function activePet(state, player) {
  if (player.pet === '') return null;
  const list = owned(state, player);
  return list.includes(player.pet) ? player.pet : list[0] ?? null;
}

/** The boss that is on you, if one is: { x, y, r, hit(dmg) }. The Puppet Master counts, though only his helpers can be hit. */
export function bossNear(state, player) {
  if (player.area !== 'planet' || player.deep) return null;
  const ws = state.worlds?.[state.landed];
  if (player.puppet && ws?.puppet?.state === 'fight') {
    const b = ws.puppet, k = b.helpers?.findIndex(h => h.hp > 0) ?? -1;
    const h = k >= 0 ? b.helpers[k] : null;
    return { x: Puppet.ARENA.x + (h?.x ?? 0), y: Puppet.ARENA.y + (h?.y ?? -60), r: 80, puppet: true, hit: null };
  }
  let best = null, bd = 800;
  for (const t of enemies(state)) {
    if (!t.boss && !t.fight) continue;
    const d = Math.hypot(t.x - player.x, t.y - player.y) - t.r;
    if (d < bd) { bd = d; best = t; }
  }
  return best && { x: best.x, y: best.y, r: best.r, hit: dmg => best.hit(player, [player], dmg) };
}

const clearAt = (state, player, x, y) => {
  const world = WORLDS[state.landed];
  return !world?.solid?.(state.worlds[state.landed], x, y, player);
};
/** As far along the way from you to (x, y) as there is ground to stand on. */
function toward(state, player, x, y) {
  for (let f = 1; f > 0.05; f -= 0.05) {
    const px = player.x + (x - player.x) * f, py = player.y + (y - player.y) * f;
    if (clearAt(state, player, px, py)) return [Math.round(px), Math.round(py)];
  }
  return [player.x, player.y];
}
const move = (player, [x, y]) => { Object.assign(player, { x, y, drift: undefined, fly: undefined }); };
const fx = (state, player, kind, tx, ty, life = 24) => { player.petFx = { kind, at: state.tick, life, tx: Math.round(tx), ty: Math.round(ty) }; };
const shield = (player, ticks) => { player.petShield = Math.max(player.petShield ?? 0, ticks); };
/** `n` blows of `dmg`, one every `gap` ticks. */
const bites = (player, n, dmg, gap) => { player.petBites = { n, dmg, gap, t: 0 }; };

const OUT = {
  stride: (state, p) => {
    if (p.petStilts) { delete p.petStilts; say(p, 'YOU STEP DOWN'); }
    else { Object.assign(p, { petStilts: true, stiltT: 0 }); say(p, 'STILTON LENDS YOU ITS LEGS'); }
    return true;
  },
  swim: (state, p) => {
    if (p.power?.kind === 'float') p.power.t = 0; // (already up: stay up)
    else p.power = { kind: 'float', t: 0, life: 300, safe: [p.x, p.y], hid: !p.untouched };
  },
  glow: (state, p) => {
    let n = 0;
    for (const s of state.hidden?.[state.landed] ?? []) if (!s.open && !s.on && Math.hypot(s.x - p.x, s.y - p.y) < 900) { s.open = true; n++; fx(state, p, 'spark', s.x, s.y, 60); }
    say(p, n ? `VESPER LIGHTS UP ${n} HIDDEN THING${n > 1 ? 'S' : ''}` : 'VESPER FINDS NOTHING HIDDEN NEAR HERE');
    return true;
  },
  float: (state, p) => {
    for (const t of targets(state)) if (!t.boss && Math.hypot(t.x - p.x, t.y - p.y) < 260) t.hit(p, [p], 30);
    fx(state, p, 'burst', p.x, p.y, 30);
  },
  smash: (state, p) => {
    let n = 0;
    for (const d of state.primer?.drops ?? []) if (d.on === state.landed && Math.hypot(d.x - p.x, d.y - p.y) < 900) { fx(state, p, 'lash', d.x, d.y); d.x = Math.round(p.x + (n % 5) * 14 - 28); d.y = Math.round(p.y + 20); n++; }
    say(p, n ? `THE SLUG FETCHES ${n} THING${n > 1 ? 'S' : ''}` : 'NOTHING LYING ABOUT TO FETCH');
    if (!n) return false;
  },
  pull: (state, p) => {
    let n = 0;
    for (const t of targets(state)) if (!t.boss && t.hold && Math.hypot(t.x - p.x, t.y - p.y) < 420) { t.hold(420); n++; }
    fx(state, p, 'web', p.x, p.y, 420);
  },
  climb: (state, p) => {
    const home = state.worlds[state.landed]?.home ?? WORLDS[state.landed]?.pad;
    if (!home) return false;
    move(p, [home.x, home.y]);
    say(p, 'IT RUNS YOU HOME');
  },
  gnaw: (state, p) => { p.petBreath = 900; },
  unlock: (state, p, aim) => {
    const [fx0, fy0] = DIRS[p.face] ?? [0, 1];
    let [x, y] = aim ?? [p.x + fx0 * 320, p.y + fy0 * 320];
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > 460) { x = p.x + (x - p.x) / d * 460; y = p.y + (y - p.y) / d * 460; }
    fx(state, p, 'spark', p.x, p.y, 30);
    move(p, toward(state, p, x, y));
  },
  au_puff: (state, p) => {
    const [dx, dy] = DIRS[p.face] ?? [0, 1];
    fx(state, p, 'burst', p.x, p.y, 24);
    move(p, toward(state, p, p.x + dx * 260, p.y + dy * 260));
  },
  au_jelly: (state, p) => {
    const m = p.petMark;
    if (!m || m.on !== state.landed) { p.petMark = { on: state.landed, x: p.x, y: p.y }; say(p, 'THE JELLY HANGS A LAMP HERE. R AGAIN TO COME BACK'); }
    else { move(p, [m.x, m.y]); delete p.petMark; say(p, 'BACK TO YOUR LAMP'); }
  },
  au_mimi: (state, p, aim) => {
    const [dx, dy] = DIRS[p.face] ?? [0, 1];
    let [x, y] = aim ?? [p.x + dx * 240, p.y + dy * 240];
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > 460) { x = p.x + (x - p.x) / d * 460; y = p.y + (y - p.y) / d * 460; }
    fx(state, p, 'swipe', x, y, 24);
    for (const t of targets(state)) if (!t.boss && Math.hypot(t.x - x, t.y - 16 - y) <= t.r + 90) t.hit(p, [p], 30);
  },
};

const FIGHT = {
  stride: (state, p, boss) => { boss.hit?.(45); fx(state, p, 'slam', boss.x, boss.y); },
  swim: (state, p) => { bites(p, 10, 6, 30); },
  glow: (state, p) => { shield(p, 240); fx(state, p, 'burst', p.x, p.y, 30); },
  float: (state, p) => { bites(p, 5, 9, 9); },
  smash: (state, p, boss) => { boss.hit?.(70); fx(state, p, 'lash', boss.x, boss.y); },
  pull: (state, p, boss) => {
    const d = Math.hypot(p.x - boss.x, p.y - boss.y) || 1;
    fx(state, p, 'spark', p.x, p.y, 30);
    move(p, toward(state, p, p.x + (p.x - boss.x) / d * 340, p.y + (p.y - boss.y) / d * 340));
    shield(p, 30);
  },
  climb: (state, p) => { p.petHaste = 300; },
  gnaw: (state, p) => { p.petFrenzy = 360; },
  unlock: (state, p) => { if (p.kit?.cool) p.kit.cool = p.kit.cool.map(() => 0); fx(state, p, 'burst', p.x, p.y, 30); },
  au_puff: (state, p) => { shield(p, 180); fx(state, p, 'burst', p.x, p.y, 30); },
  au_jelly: (state, p, boss) => { boss.hit?.(24); shield(p, 90); fx(state, p, 'zap', boss.x, boss.y, 30); },
  au_mimi: (state, p, boss) => { boss.hit?.(60); fx(state, p, 'slam', boss.x, boss.y, 36); },
};

/** 'petNext' swaps (P), 'petUse' is R: { ax, ay } where the mouse points. True if it was about the pet. */
export function petCommand(state, player, c) {
  if (c.type === 'petNext') {
    const list = owned(state, player);
    if (!list.length) { say(player, 'YOU HAVE NO PET YET. WIN A CREATURE, OR BUY ONE AT THE AUCTION'); return true; }
    const id = list[(list.indexOf(activePet(state, player)) + 1) % list.length], info = PETS[id];
    Object.assign(player, { pet: id, petCool: { out: 0, fight: 0 }, petBites: undefined, petAt: undefined });
    say(player, `${info.name}   R: ${info.out.name}   IN A BOSS FIGHT: ${info.fight.name}`);
    return true;
  }
  if (c.type !== 'petUse') return false;
  const id = activePet(state, player);
  if (!id || player.area !== 'planet' || player.deep || player.frozen > 2) return true;
  const boss = bossNear(state, player), way = boss ? 'fight' : 'out', info = PETS[id][way];
  const cool = (player.petCool ??= { out: 0, fight: 0 });
  if (cool[way] > 0) return true;
  const aim = Number.isFinite(c.ax) && Number.isFinite(c.ay) ? [c.ax, c.ay] : null;
  const done = (boss ? FIGHT : OUT)[id](state, player, boss ?? aim, aim);
  if (done === false) return true;
  cool[way] = info.cool;
  if (done !== true) say(player, `${PETS[id].name}: ${info.name}!`);
  return true;
}

/** The Puppet Master's helpers take the pet's bites too (the dolls on strings are all of him that can be bitten). */
function biteHelper(state, player) {
  const ws = state.worlds[state.landed], k = ws.puppet?.helpers?.findIndex(h => h.hp > 0) ?? -1;
  if (k < 0) return;
  const h = ws.puppet.helpers[k];
  h.hurt = 12;
  if ((player.petGnawed = (player.petGnawed ?? 0) + 1) < 8 || h.hp <= 1) return; // (a pet never finishes one off)
  player.petGnawed = 0;
  h.hp--;
  ws.puppet.hp--;
}

const RATE = 100, BITE = 5;
/** Once a tick for each player on a planet, after they have walked. */
export function tickPet(state, player) {
  if (player.petCool) for (const way of ['out', 'fight']) if (player.petCool[way] > 0) player.petCool[way]--;
  if (player.petHaste > 0) player.petHaste--;
  if (player.petFrenzy > 0) player.petFrenzy--;
  if (player.petStilts) {
    if (activePet(state, player) !== 'stride') delete player.petStilts;
    else if (player.moving) player.stiltT = (player.stiltT ?? 0) + 1;
    else player.stiltT = 0; // standing: both feet down
  }
  if (player.petBreath > 0) { player.petBreath--; player.stamina = 1; player.winded = false; }
  if (player.petShield > 0) {
    if (!player.untouched) { player.untouched = true; player.petMade = true; }
    if (player.puppet) player.puppet.inv = Math.max(player.puppet.inv ?? 0, 2);
    if (--player.petShield <= 0 && player.petMade) { delete player.petMade; if (!state.auto?.extras) delete player.untouched; }
  }
  const id = activePet(state, player), boss = id ? bossNear(state, player) : null;
  if (!boss) { delete player.petAt; delete player.petBites; return; }
  // a second player: round the boss on its own side of it, then in for a bite
  const seed = player.id * 2.3, a = state.tick * 0.012 + seed, keep = boss.r + 70;
  const gx = boss.x + Math.cos(a) * keep, gy = boss.y + Math.sin(a) * keep * 0.6 + 20;
  const at = player.petAt ??= { x: player.x, y: player.y };
  const dx = gx - at.x, dy = gy - at.y, d = Math.hypot(dx, dy), step = Math.min(d, 3 + d * 0.06);
  if (d > 1) { at.x += dx / d * step; at.y += dy / d * step; }
  at.left = boss.x < at.x;
  const near = Math.hypot(at.x - boss.x, at.y - boss.y) < boss.r + 180;
  const bite = dmg => { if (boss.puppet) biteHelper(state, player); else boss.hit(dmg); };
  const b = player.petBites;
  if (b && --b.t <= 0) {
    b.t = b.gap;
    bite(b.dmg);
    fx(state, player, id === 'swim' ? 'spit' : 'quill', boss.x + (b.n % 3 - 1) * 30, boss.y + (b.n % 2) * 24 - 12, 14);
    if (--b.n <= 0) delete player.petBites;
  } else if (!b && near && state.tick % (player.petFrenzy > 0 ? Math.floor(RATE / 3) : RATE) === 0) {
    bite(BITE);
    fx(state, player, id === 'au_mimi' ? 'swipe' : 'bite', boss.x, boss.y, 18);
  }
}
