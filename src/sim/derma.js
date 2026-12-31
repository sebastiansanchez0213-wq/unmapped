// DERMA (Derma.java): one endless stretch of skin. Find 6 of the 9 oddities, open the pressure valve, listen at
// the navel. The crew share what has been found. Four things in the skin hunt whoever walks on it (dermabeasts.js).
// No drawing, no input; the state is plain data.

import { noise, nearest } from './smallplanet.js';
import * as Beasts from './dermabeasts.js';
import * as Brutes from './dermabrutes.js';
import { inVillage } from './villages.js';

export const MW = 24000, MH = 18000;
export const PAD = { x: 12000, y: 9000, down: 10200 }; // `down`: where the ship's edge goes when it lies to the north
export const ODD = [[6400, 4600], [17200, 3800], [9800, 13600], [19800, 12400], [4200, 11800], [14200, 6000], [21400, 7600], [8000, 8200], [15600, 15200]]
  .map(([x, y]) => ({ x, y }));
export const NAVEL = { x: 12000, y: 15800 }, VALVE = { x: 7200, y: 6200 };
const LISTEN = { x: NAVEL.x, y: NAVEL.y - 160 };
// the game's other three songs here are mp3s
const MUSIC = ['flesheng', 'mellow_atmosphere', 'corridor_veil', 'atmospheric_piano'];
const ODD_NAME = ['A FINGERPRINT WHORL', 'AN ANCHOR TATTOO', 'A LOST BUTTON', 'A ZIPPER SCAR', 'A STITCHED CUT',
  'A FRECKLE CONSTELLATION', 'A LOOSE TOOTH', 'A BAND-AID', 'A RING ON A HAIR'];
const ODD_TEXT = [
  'The ridges spiral down to a point. Somebody, somewhere, is pressing a very big thumb.',
  "Blue ink, faded and wobbly: an anchor, and a name you can't read under it.",
  'A shirt button the size of a pond. Four holes. Thread still in one of them.',
  'A scar with teeth. It is half undone, and warm air leaks from the gap.',
  'Black thread, neat knots. Whoever sewed this was careful, and in a hurry.',
  'The freckles make the shape of a ladle. Look up: the stars in the sky make the same shape.',
  'A single white tooth lies in a shallow depression.',
  'Peeling at one corner. Underneath, the skin is new and very pink.',
  'A gold ring has slipped down one giant hair. Engraved inside: ALWAYS.'];

// ---- THE PARASITE: Derma's boss story ----

// A lump moves under the skin between four tunnels. You track it, close each tunnel, take a cure ingredient.
// With all four ingredients you pour the cure into the navel and the Parasite bursts out.

const STAGE_NAME = [
  'THE LUMP HAS YOU',
  'THE SKIN SPREADS',
  'IT FEELS YOU TOO',
  'YOU CAN SINK INTO IT',
  'THE PARASITE IS AWAKE',
];

// four tunnels in four biomes, fixed so the lump is always findable
export const PARASITE_TUNNELS = [
  { x: 7000, y: 4200 },   // muscle flats near the rocket
  { x: 18500, y: 4600 },  // far east ridge
  { x: 5200, y: 14800 },  // south-west hollow
  { x: 19800, y: 14600 }, // south-east scar
];

const PARASITE_BOSS_HP = 12;
const GRAB_TICKS = 200;

function parasiteCreate() {
  const tunnels = PARASITE_TUNNELS.map(t => ({ x: t.x, y: t.y, closed: false, ingredient: false }));
  return {
    infected: false,
    stage: 0,
    tunnels,
    cure: 0,
    lump: null,
    boss: null,
  };
}

function parasiteSpawnLump(ws) {
  const open = ws.parasite.tunnels.filter(t => !t.closed);
  const t = open.length ? open[Math.floor(Math.random() * open.length)] : ws.parasite.tunnels[0];
  ws.parasite.lump = { x: t.x, y: t.y, target: t, hp: 6, dead: false, mode: 'dwelling', dwell: 120 };
}

function parasiteLumpSpeed(stage) { return 2.0 + (stage - 1) * 0.5; }

function parasiteLumpTick(state, ws) {
  const p = ws.parasite;
  const l = p.lump;
  if (!l || l.dead) return;
  const cast = Object.values(state.players).filter(pl => pl.area === 'planet' && !(pl.skin?.down));
  const prey = cast.reduce((best, pl) => {
    const d = Math.hypot(pl.x - l.x, pl.y - l.y);
    return !best || d < best.d ? { p: pl, d } : best;
  }, null);
  if (l.mode === 'dwelling') {
    l.dwell--;
    if (l.dwell <= 0) {
      const open = p.tunnels.filter(t => !t.closed);
      if (open.length) {
        const nt = open[Math.floor(Math.random() * open.length)];
        l.target = nt;
        l.mode = 'travel';
      } else {
        l.dwell = 120;
      }
    }
    return;
  }
  const pstage = p.stage;
  let tx = l.target.x, ty = l.target.y;
  if (pstage >= 1 && prey && prey.d < 2600) { tx = prey.p.x; ty = prey.p.y; }
  const sp = parasiteLumpSpeed(pstage);
  const d = Math.hypot(tx - l.x, ty - l.y);
  if (d < 0.5) {
    l.x = tx; l.y = ty;
    if (pstage >= 1 && prey && prey.d < 2600) {
      // keep hunting you
    } else {
      l.mode = 'dwelling';
      l.dwell = 200;
    }
    return;
  }
  const go = Math.min(sp, d);
  l.x += (tx - l.x) / d * go;
  l.y += (ty - l.y) / d * go;
}

function parasiteStage(ws) { return 1 + ws.parasite.tunnels.filter(t => t.closed).length; }

function parasiteCloseTunnel(state, ws, player, t) {
  if (t.closed) return false;
  const l = ws.parasite.lump;
  const near = l && Math.hypot(l.x - t.x, l.y - t.y) < 140;
  if (!near) {
    say(player, 'THE LUMP IS NOT HERE. IT MOVES UNDER THE SKIN.');
    return false;
  }
  t.closed = true;
  if (!t.ingredient) { t.ingredient = true; ws.parasite.cure++; say(player, `CURE INGREDIENT (${ws.parasite.cure}/4)`); }
  const st = parasiteStage(ws);
  ws.parasite.stage = st;
  if (st <= 4) say(player, `STAGE ${st}: ${STAGE_NAME[st]}`);
  if (ws.parasite.cure >= 4) {
    say(player, 'ALL FOUR INGREDIENTS. THE CURE IS COMPLETE. POUR IT INTO THE NAVEL.');
  } else {
    say(player, 'TUNNEL SEALED. THE LUMP WILL MOVE TO ANOTHER.');
    l.mode = 'travel';
    l.dwell = 0;
  }
  return true;
}

function parasiteAim(ws, viewer) {
  const p = ws.parasite;
  if (!p.infected || !viewer) return null;
  const l = p.lump;
  if (!l || l.dead) return null;
  const d = Math.hypot(l.x - viewer.x, l.y - viewer.y);
  const way = ['E','SE','S','SW','W','NW','N','NE'][((Math.round(Math.atan2(l.y - viewer.y, l.x - viewer.x) / (Math.PI / 4)) % 8) + 8) % 8];
  return { d, way };
}

// ---- Parasite boss fight ----

const BOSS_HOLES = [
  { x: 11500, y: 15300 }, { x: 12500, y: 15300 },
  { x: 11500, y: 16300 }, { x: 12500, y: 16300 },
];

function parasiteBossTick(state, ws) {
  const b = ws.parasite.boss;
  if (!b) return;
  const cast = Object.values(state.players).filter(pl => pl.area === 'planet' && !(pl.skin?.down));
  if (b.phase === 'burst') {
    b.phase = 'hole';
    b.hole = BOSS_HOLES[Math.floor(Math.random() * BOSS_HOLES.length)];
    for (const p of cast) say(p, 'THE PARASITE BURSTS FROM THE NAVEL — IT WILL COME UP THROUGH A HOLE.');
  } else if (b.phase === 'hole') {
    if (!b.timer) b.timer = 120;
    b.timer--;
    if (b.timer <= 0) {
      b.hole = BOSS_HOLES[Math.floor(Math.random() * BOSS_HOLES.length)];
      b.timer = 120;
      for (const p of cast) say(p, 'THE LUMP SHIFTS UNDER THE SKIN — ANOTHER HOLE.');
    }
    const d = cast.length ? Math.min(...cast.map(p => Math.hypot(p.x - b.hole.x, p.y - b.hole.y))) : 9999;
    if (d < 60) {
      for (const p of cast) if (Math.hypot(p.x - b.hole.x, p.y - b.hole.y) < 60) {
        const me = p.parasite;
        if (me && me.patch > 0 && b.hp > 1) {
          b.hp--;
          me.grabbed = GRAB_TICKS;
          say(p, 'IT GRABS THE SKIN ON YOUR SUIT — TEAR FREE (E).');
          if (b.hp <= 1) b.phase = 'final';
        } else if (me && me.patch === 0) {
          say(p, 'IT SNAPS AT YOU BUT THERE IS NO SKIN TO HOLD.');
        }
      }
    }
  } else if (b.phase === 'final') {
    const d = cast.length ? Math.min(...cast.map(p => Math.hypot(p.x - b.hole.x, p.y - b.hole.y))) : 9999;
    if (d < 80) {
      for (const p of cast) if (Math.hypot(p.x - b.hole.x, p.y - b.hole.y) < 80) {
        const me = p.parasite;
        if (me) { me.grabbed = GRAB_TICKS; say(p, 'IT HAS YOU — TEAR FREE!'); }
      }
    }
  }
}

function parasiteBossUse(state, ws, player) {
  const b = ws.parasite.boss;
  const me = player.parasite;
  if (!me || me.grabbed <= 0) return;
  const d = Math.hypot(player.x - b.hole.x, player.y - b.hole.y);
  if (d < 100) {
    me.grabbed = 0;
    b.hp--;
    say(player, 'YOU TEAR FREE.');
    if (b.hp <= 0) {
      b.phase = 'dead';
      for (const p of Object.values(state.players)) {
        const m = p.parasite;
        if (m) { m.patch = 0; m.stage = 0; say(p, 'THE SKIN FALLS OFF YOU. THE PLANET GOES QUIET.'); }
      }
      ws.parasite.boss = null;
      ws.listened = true;
      say(player, 'THE PARASITE IS DEAD. DERMA IS QUIET.');
    }
  }
}

/** 0 smooth skin, 1 a hairy stretch, 2 fingerprint ridges, 3 freckled. */
export function region(x, y) {
  if (Math.hypot(x - ODD[0].x, y - ODD[0].y) < 1700) return 2;
  const h = noise(x / 3800, y / 3800, 61);
  return h > 0.62 ? 1 : h < 0.3 ? 3 : 0;
}

export const nearPad = (x, y) => Math.hypot(x - PAD.x, y - PAD.y) <= 300 || Math.hypot(x - PAD.x, y - PAD.down) <= 300;

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (Math.hypot(x - NAVEL.x, (y - NAVEL.y) * 1.4) < 150) return true; // the navel's pit
  const m = nearest(900, 71, 0.16, x, y); // moles
  return !!m && Math.hypot(x - m[0], (y - m[1]) * 1.3) < 60 + m[2] * 50 && !nearPad(m[0], m[1]) && !inVillage('Derma', m[0], m[1], 120);
}

const count = list => list.filter(Boolean).length;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => {
    const d = Math.hypot(player.x - thing.x, player.y - thing.y);
    if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y });
  };
  ODD.forEach((o, i) => { if (!ws.odd[i]) add(o, 140, { odd: i }); });
  if (!ws.valve) add(VALVE, 170, { valve: true });
  if (ws.parasite.cure >= 4 && !ws.parasite.boss) add(LISTEN, 190, { navel: true });
  else if (!ws.listened) add(LISTEN, 190, { navel: true });
  return list.sort((a, b) => a.d - b.d);
}

export const derma = {
  name: 'Derma',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ odd: ODD.map(() => false), valve: false, listened: false, beasts: Beasts.make(), brutes: [], slain: {}, parasite: parasiteCreate() }),
  solid,

  arrive(state, ws, player) {
    if (!ws.parasite.infected) {
      ws.parasite.infected = true;
      player.parasite = { patch: 0, stage: 0, sink: 0, grabbed: 0 };
      parasiteSpawnLump(ws);
      tell(player, 'DERMA: warm, soft, faintly pink, as far as you can see. The ground is skin.',
        'Something stings you as you step out — a lump under the skin has taken you.', 'It is growing on you, and you on it.',
        'Odd things are lost in it. Find six, then open the old pressure valve.',
        'The lump moves between four tunnels. Track it, close each tunnel, take a cure ingredient.');
    } else {
      tell(player, 'DERMA: warm, soft, faintly pink, as far as you can see. The ground is skin.',
        'Odd things are lost in it. Find six, then open the old pressure valve.',
        'Something has been living in it, too. Four somethings. If one finds you, E strikes, but only where it is soft.',
        'Out past the rocket there are bigger brutes as well. Each warns you before it strikes. Move, then hit back.');
    }
    if (ws.parasite.cure >= 4 && ws.parasite.lump) {
      tell(player, 'The cure is complete. Pour it into the navel to draw the Parasite out.');
    }
  },

  walked() {},
  tick(state, ws, out) {
    ws.parasite ??= parasiteCreate();
    Beasts.tick(state, ws, out);
    Brutes.tick(state, ws, out);
    if (ws.parasite.infected) {
      parasiteLumpTick(state, ws);
      parasiteBossTick(state, ws);
      for (const p of out) {
        const me = p.parasite;
        if (!me) continue;
        if (me.grabbed > 0) {
          p.frozen = 2;
          if (--me.grabbed === 0) { say(p, 'YOU TEAR FREE OF THE SKIN.'); }
        }
        const l = ws.parasite.lump;
        if (l && !l.dead && Math.hypot(p.x - l.x, p.y - l.y) < 80 && ws.parasite.stage < 4) {
          me.stage = ws.parasite.stage;
          say(p, `THE LUMP IS NEAR. SKIN STAGE ${ws.parasite.stage}: ${STAGE_NAME[ws.parasite.stage]}.`);
        }
      }
    }
  },

  target(state, ws, player) {
    if (ws.parasite.infected && ws.parasite.lump && !ws.parasite.lump.dead && ws.parasite.stage < 4) {
      const l = ws.parasite.lump;
      const d = Math.hypot(player.x - l.x, player.y - l.y);
      if (d < 120) return { x: l.x, y: l.y, d, what: 'lump', reach: 100 };
    }
    return Beasts.strikable(ws, player) ?? Brutes.strikable(ws, player) ?? (player.skin?.down ? null : inReach(ws, player)[0] ?? null);
  },

  use(state, ws, player) {
    if (ws.parasite.boss) return parasiteBossUse(state, ws, player);
    if (Beasts.strike(state, ws, player)) return;
    const t = inReach(ws, player)[0];
    if ((Brutes.strikable(ws, player) || !t) && Brutes.strike(state, ws, player)) return;
    if (!t) return;
    if (t.what === 'lump') {
      const l = ws.parasite.lump;
      const tunnel = ws.parasite.tunnels.find(tu => Math.hypot(l.x - tu.x, l.y - tu.y) < 140);
      if (tunnel) { parasiteCloseTunnel(state, ws, player, tunnel); return; }
      say(player, 'THE LUMP IS BETWEEN TUNNELS. FOLLOW IT TO ONE.');
      return;
    }
    if (t.odd !== undefined) {
      ws.odd[t.odd] = true;
      say(player, `${ODD_NAME[t.odd]} (${count(ws.odd)} OF 9)`);
      tell(player, `${ODD_NAME[t.odd]}.`, ODD_TEXT[t.odd]);
    } else if (t.valve) {
      ws.valve = true;
      say(player, 'PRESSURE VALVE OPEN');
      tell(player, 'The corroded valve turns with a dry squeal. Pressure evens out through the old pipes.', 'The redness around the seam fades.');
    } else if (count(ws.odd) < 6 || !ws.valve) {
      tell(player, 'THE NAVEL: a deep, dark, round pit, and a faint vibration beneath it.', 'Find 6 oddities and open the pressure valve, then come back and listen.');
    } else if (ws.parasite.cure >= 4 && !ws.parasite.boss) {
      ws.parasite.boss = { hp: PARASITE_BOSS_HP, hole: null, grabbed: 0, phase: 'burst' };
      ws.parasite.lump = null;
      say(player, 'YOU POUR THE CURE INTO THE NAVEL.');
      tell(player, 'The cure sinks into the dark pit. The skin shudders.', 'Something rises from below — the Parasite has nowhere left to hide.');
    } else {
      ws.listened = true;
      say(player, 'THE NAVEL: PRESSURE STEADIED');
      tell(player, 'The vibration settles into a low, even hum. The old pipes are flowing again.', 'Nothing answers. The skin is quiet.');
    }
  },

  objectives(ws) {
    const n = count(ws.odd);
    const p = ws.parasite;
    const rows = [ // the EXTRA line of the game is not needed to leave, so it only shows once it is done
      [n >= 6 ? `ODDITIES: ${n} FOUND` : `FIND 6 ODDITIES LOST IN THE SKIN (${n}/6)`, n >= 6],
      [ws.valve ? 'PRESSURE VALVE: OPEN' : 'OPEN THE PRESSURE VALVE', ws.valve],
      [ws.listened ? 'THE NAVEL: HEARD' : 'LISTEN AT THE NAVEL (SOUTH)', ws.listened],
      [n >= 9 ? 'EVERY ODDITY FOUND' : `FIND ALL 9 ODDITIES (${n}/9)`, n >= 9, true],
      [Beasts.dead(ws) >= 4 ? 'THE SKIN IS STILL' : `KILL THE FOUR THINGS IN THE SKIN (${Beasts.dead(ws)}/4)`, Beasts.dead(ws) >= 4, true],
    ];
    if (p.infected) {
      const closed = p.tunnels.filter(t => t.closed).length;
      rows.push([
        p.cure >= 4 ? 'PARASITE: POUR THE CURE INTO THE NAVEL'
          : `PARASITE: CLOSE THE TUNNELS (${closed}/4, CURE ${p.cure}/4)`,
        p.cure >= 4 && p.boss ? true : closed >= 4,
        true,
      ]);
      if (p.boss) rows.push([p.boss.hp > 0 ? `PARASITE BOSS: ${p.boss.hp} CHUNKS LEFT` : 'PARASITE BOSS: DEAD', !!p.boss && p.boss.hp <= 0, true]);
    }
    return rows;
  },
  music(ws, player) {
    // one of the things in the skin is up and close
    if ((ws.beasts ?? []).some(b => !b.dead && b.awake && Math.hypot(player.x - b.x, player.y - b.y) < 900)
      || (ws.brutes ?? []).some(b => Brutes.hunting(b) && Math.hypot(player.x - b.x, player.y - b.y) < 600)) return 'flesheng_boss';
    return MUSIC[(player.x >= MW / 2 ? 1 : 0) + (player.y >= MH / 2 ? 2 : 0)];
  },
};
