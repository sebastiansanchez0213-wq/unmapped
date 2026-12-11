// Soulreach under siege. Hollows have crept in from the ring of bones and put its soul braziers out. Warden Ysol, in the
// lamp ward by the Ashwright, asks for help: drive them off, relight the five braziers, kill the three brutes, and then
// face the Lampless. E swings your blade; when one rears back, step out of its way.

export const BLADE = 105, MAXHP = 6, HOLLOWS_WANTED = 10;
const KINDS = {
  hollow: { name: 'HOLLOW', hp: 3, speed: 2.8, wake: 480, strike: 110, wind: 28, lunge: 14, rush: 9, rest: 40, size: 40 },
  brute: { name: 'BONE BRUTE', hp: 10, speed: 2.2, wake: 560, strike: 150, wind: 40, lunge: 16, rush: 11, rest: 55, size: 62 },
  lampless: { name: 'THE LAMPLESS', hp: 45, speed: 2.6, wake: 900, strike: 230, wind: 36, lunge: 20, rush: 13, rest: 45, size: 90 },
};

const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const lot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + 5.7) * 43758.5453; return v - Math.floor(v); };

let places = null;
/** Where everything stands, worked out once from the Ashwright's door: always out in the open, never in a house. */
export function layout(at, solid) {
  if (places) return places;
  const open = (x, y) => [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]].every(([dx, dy]) => !solid(x + dx, y + dy));
  const near = (x, y) => {
    for (let r = 0; r < 900; r += 40) for (let k = 0; k < 16; k++) {
      const px = Math.round(x + Math.cos(k * Math.PI / 8) * r), py = Math.round(y + Math.sin(k * Math.PI / 8) * r);
      if (open(px, py)) return [px, py];
    }
    return [x, y];
  };
  const spot = (dx, dy) => near(at[0] + dx, at[1] + dy);
  places = {
    ward: [at[0], at[1]],
    warden: spot(230, 110),
    braziers: [spot(-1500, -500), spot(1500, -700), spot(-1100, 1100), spot(1300, 1200), spot(100, -1700)],
    brutes: [spot(-2300, 300), spot(2400, 200), spot(300, 2200)],
    hollows: Array.from({ length: 18 }, (_, i) => {
      const a = i * Math.PI * 2 / 18 + lot(i, 1), r = 900 + lot(i, 2) * 1500;
      return spot(Math.cos(a) * r, Math.sin(a) * r * 0.8);
    }),
    lair: spot(0, -850),
  };
  return places;
}

const SAFE = 520; // the warden's lamps: nothing of theirs comes this close to the Ashwright

const foe = (id, kind, [x, y], extra = {}) => ({ id, kind, x, y, hx: x, hy: y, hp: KINDS[kind].hp, st: 'idle', t: 0, dx: 0, dy: 0, flash: 0, dead: 0, ...extra });

export function ensure(ws, P) {
  ws.sr ??= {
    met: false, kills: 0, lit: [false, false, false, false, false], boss: false, won: false, paid: false, next: 1, shots: [],
    foes: [...P.hollows.map((at, i) => foe(`h${i}`, 'hollow', at)), ...P.brutes.map((at, i) => foe(`b${i}`, 'brute', at))],
  };
  return ws.sr;
}

const brutesDown = sr => sr.foes.filter(f => f.kind === 'brute' && f.dead).length;
const litCount = sr => sr.lit.filter(Boolean).length;

function faint(sr, p, P) {
  [p.x, p.y] = [P.warden[0] - 90, P.warden[1] + 30];
  p.srhp = MAXHP;
  p.safe = 100;
  sr.shots = [];
  for (const f of sr.foes) if (!f.dead) Object.assign(f, { st: 'idle', x: f.hx, y: f.hy, hp: KINDS[f.kind].hp });
  tell(p, 'The world goes grey. You wake under the warden\'s lamps with all your pieces still on.');
}

function hurt(sr, p, dx, dy, P, solid) {
  if (p.safe > 0 || p.hover?.on) return;
  p.srhp = (p.srhp ?? MAXHP) - 1;
  p.safe = 55;
  p.srhurt = 0;
  const x = p.x + dx * 60, y = p.y + dy * 60;
  if (!solid(x, y)) { p.x = x; p.y = y; }
  if (p.srhp <= 0) return faint(sr, p, P);
  say(p, 'HIT!');
}

/** One tick for everything within sight of somebody. `quiet` players (auto play, bots) are left alone. */
export function tick(state, ws, out, P, solid) {
  const sr = ensure(ws, P);
  const here = out.filter(p => Math.hypot(p.x - P.ward[0], p.y - P.ward[1]) < 6000);
  for (const p of out) {
    if (p.safe > 0) p.safe--;
    if ((p.srhp ?? MAXHP) < MAXHP && ++p.srhurt >= 220) { p.srhp++; p.srhurt = 0; }
  }
  if (!here.length) { sr.shots = []; return; }
  const targets = here.filter(p => !p.bot && !state.auto?.on && !p.hover?.on && Math.hypot(p.x - P.ward[0], p.y - P.ward[1]) > SAFE);

  if (!sr.boss && !sr.won && litCount(sr) === 5 && brutesDown(sr) === 3) {
    sr.boss = true;
    sr.foes.push(foe('boss', 'lampless', P.lair));
    for (const p of here) tell(p, 'Every lamp in Soulreach gutters at once. Something tall is standing up, just north of the ward.', 'THE LAMPLESS HAS COME.');
  }

  for (const f of sr.foes) {
    if (f.dead) {
      if (f.kind === 'hollow' && !f.temp && --f.dead <= 0) Object.assign(f, { dead: 0, st: 'idle', x: f.hx, y: f.hy, hp: KINDS.hollow.hp });
      continue;
    }
    if (f.flash > 0) f.flash--;
    const K = KINDS[f.kind];
    let tgt = null, td = Infinity;
    for (const p of targets) {
      const d = Math.hypot(p.x - f.x, p.y - f.y);
      if (d < td) { td = d; tgt = p; }
    }
    f.t++;
    const go = st => { f.st = st; f.t = 0; };
    const move = (ax, ay, v) => {
      const x = f.x + ax * v, y = f.y + ay * v;
      if (Math.hypot(x - P.ward[0], y - P.ward[1]) < SAFE) return;
      if (!solid(x, f.y)) f.x = Math.round(x * 10) / 10;
      if (!solid(f.x, y)) f.y = Math.round(y * 10) / 10;
    };
    if (f.st === 'idle' || !tgt || td > K.wake * 2) {
      if (tgt && td < K.wake) go('chase');
      else { // drifting home
        const d = Math.hypot(f.hx - f.x, f.hy - f.y);
        if (d > 8) move((f.hx - f.x) / d, (f.hy - f.y) / d, 1.5);
        if (f.st !== 'idle') go('idle');
      }
      continue;
    }
    const ux = (tgt.x - f.x) / (td || 1), uy = (tgt.y - f.y) / (td || 1);
    if (f.st === 'chase') {
      if (td < K.strike) { f.dx = ux; f.dy = uy; go('wind'); }
      else move(ux, uy, K.speed);
      // the Lampless also throws rings of cold fire
      if (f.kind === 'lampless' && (state.tick + 90) % 190 === 0) {
        const n = f.hp < K.hp / 2 ? 16 : 10;
        for (let k = 0; k < n; k++) sr.shots.push({ x: f.x, y: f.y, vx: Math.cos(k * 6.283 / n + state.tick) * 4.2, vy: Math.sin(k * 6.283 / n + state.tick) * 4.2, t: 0 });
      }
      if (f.kind === 'lampless' && state.tick % 420 === 0 && sr.foes.filter(g => g.temp && !g.dead).length < 3) {
        sr.foes.push(foe(`t${sr.next++}`, 'hollow', [f.x + 90, f.y + 40], { temp: true, st: 'chase' }));
      }
    } else if (f.st === 'wind') {
      if (f.t >= K.wind) go('lunge');
    } else if (f.st === 'lunge') {
      move(f.dx, f.dy, K.rush);
      for (const p of targets) if (Math.hypot(p.x - f.x, p.y - f.y) < K.size) hurt(sr, p, f.dx, f.dy, P, solid);
      if (f.t >= K.lunge) go('rest');
    } else if (f.t >= K.rest) go('chase');
  }
  sr.foes = sr.foes.filter(f => !(f.temp && f.dead));

  sr.shots = sr.shots.filter(s => {
    s.x += s.vx; s.y += s.vy;
    const p = targets.find(q => Math.hypot(q.x - s.x, q.y - s.y) < 26);
    if (p) { hurt(sr, p, s.vx / 5, s.vy / 5, P, solid); return false; }
    return ++s.t < 130;
  });
}

/** What E would do here: swing at something close, talk to the warden, or relight a brazier. */
export function reach(state, ws, player, P) {
  const sr = ensure(ws, P);
  const near = (x, y, r) => Math.hypot(player.x - x, player.y - y) < r;
  const f = sr.foes.find(g => !g.dead && near(g.x, g.y, BLADE + KINDS[g.kind].size * 0.6));
  if (f) return { what: 'sr', act: 'swing', x: f.x, y: f.y };
  if (near(P.warden[0], P.warden[1], 90)) return { what: 'sr', act: 'warden', x: P.warden[0], y: P.warden[1] };
  const b = P.braziers.findIndex(([x, y], i) => !sr.lit[i] && near(x, y, 100));
  if (b >= 0 && sr.met) return { what: 'sr', act: 'light', i: b, x: P.braziers[b][0], y: P.braziers[b][1] };
  return null;
}

/** `pay(coins)` hands the player money for the Ashwright. */
export function use(state, ws, player, t, P, pay) {
  const sr = ensure(ws, P);
  if (t.act === 'swing') {
    if (ws.clock - (player.swing?.at ?? -99) < 16 && ws.clock >= (player.swing?.at ?? 0)) return;
    player.swing = { at: ws.clock, a: Math.atan2(t.y - player.y, t.x - player.x) };
    for (const f of sr.foes) {
      const K = KINDS[f.kind], d = Math.hypot(f.x - player.x, f.y - player.y);
      if (f.dead || d > BLADE + K.size * 0.6) continue;
      f.hp--;
      f.flash = 8;
      if (f.kind === 'hollow') { // light enough to knock back, and it loses its nerve
        f.x += (f.x - player.x) / (d || 1) * 55;
        f.y += (f.y - player.y) / (d || 1) * 55;
        f.st = 'rest';
        f.t = 15;
      }
      if (f.hp > 0) continue;
      f.dead = 1800;
      if (f.kind === 'hollow') {
        sr.kills++;
        pay(1);
        say(player, `HOLLOW DOWN  +1 COIN${sr.kills <= HOLLOWS_WANTED ? `  (${sr.kills}/${HOLLOWS_WANTED})` : ''}`);
      } else if (f.kind === 'brute') {
        pay(5);
        say(player, `BONE BRUTE DOWN  +5 COINS  (${brutesDown(sr)}/3)`);
      } else {
        sr.won = true;
        sr.shots = [];
        for (const g of sr.foes) if (g.temp) g.dead = 1;
        pay(15);
        tell(player, 'The Lampless folds up like wet paper, and every lamp in the city catches again.', 'Go and tell Warden Ysol.');
      }
    }
  } else if (t.act === 'light') {
    sr.lit[t.i] = true;
    const [x, y] = P.braziers[t.i];
    for (const side of [-1, 1]) sr.foes.push(foe(`t${sr.next++}`, 'hollow', [x + side * 170, y + 60], { temp: true, st: 'chase' }));
    say(player, `THE BRAZIER ROARS UP (${litCount(sr)}/5). THEY DO NOT LIKE THAT!`);
  } else if (!sr.met) {
    sr.met = true;
    tell(player, 'WARDEN YSOL: A traveller, with arms still attached. Good. Soulreach is full of Hollows and our lamps are out.',
      'Take this blade. E swings it. When one rears back, get out of its way, then hit it while it catches its breath.',
      'Cut down ten of them, relight the five soul braziers and kill the three Bone Brutes. Whatever sent them will come to see why.');
  } else if (sr.won && !sr.paid) {
    sr.paid = true;
    pay(40);
    tell(player, 'WARDEN YSOL: It is over. I can see every street from here.', 'Forty coins, which is all we have, and the thanks of the whole city, which is worth less but lasts longer.');
  } else if (sr.won) {
    tell(player, 'WARDEN YSOL: A few Hollows still wander in. Keep your arm in practice; I will keep paying a coin a head.');
  } else if (sr.boss) {
    tell(player, 'WARDEN YSOL: The Lampless is just north of us. Watch its rings of fire and stay moving.');
  } else {
    tell(player, `WARDEN YSOL: Hollows ${Math.min(sr.kills, HOLLOWS_WANTED)} of ${HOLLOWS_WANTED}, braziers ${litCount(sr)} of 5, brutes ${brutesDown(sr)} of 3. The map shows where they are.`);
  }
}

/** The notepad's Soulreach lines (all extra: they never keep your ship on the ground). */
export function rows(ws, where) {
  const sr = ws.sr;
  if (!sr?.met) return [[`EXTRA: SOULREACH NEEDS HELP: TALK TO WARDEN YSOL${where}`, false, true]];
  return [
    [`EXTRA: CUT DOWN HOLLOWS (${Math.min(sr.kills, HOLLOWS_WANTED)}/${HOLLOWS_WANTED})`, sr.kills >= HOLLOWS_WANTED, true],
    [`EXTRA: RELIGHT THE SOUL BRAZIERS (${litCount(sr)}/5)`, litCount(sr) === 5, true],
    [`EXTRA: KILL THE BONE BRUTES (${brutesDown(sr)}/3)`, brutesDown(sr) === 3, true],
    [sr.won ? 'EXTRA: THE LAMPLESS IS BEATEN' : sr.boss ? 'EXTRA: DEFEAT THE LAMPLESS, NORTH OF THE WARD' : 'EXTRA: ???', sr.won, true],
    [`EXTRA: REPORT BACK TO THE WARDEN`, sr.paid, true],
  ];
}

export const stats = f => KINDS[f.kind];
