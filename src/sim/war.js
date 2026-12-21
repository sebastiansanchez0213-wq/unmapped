// THE WAR on Empyrean. Aurelia (up, the light) and Cinderhold (down, the fire) have fought over the line for ever. You are dragged in:
// pick a side, take the three banners on the front, break the ward engines at their gate, tear down the standards inside, and beat
// their marshal in the citadel. One soldier is left to them after that: the Puppet Master, on the great stage (puppet.js), and the
// side you fought for is how your story ends. Everybody present fights the same war. No drawing, no input.
//
// ws.war: { side, stage: 'choose' | 'front' | 'gate' | 'streets' | 'marshal' | 'done', men, shots, marks, fronts, engines, standards, boss, hp }

import { ask } from './choice.js';
import { CITIES, GATE, COURT, ENGINES, STANDARD_COUNT, town, at, cityAt, other, solid as built } from './warcity.js';

export const FRONTS = [8100, 9800, 11500]; // where the banners stand along the line
export const HEARTS = 6, RAISE = 90, ENGINE_HP = 45, STANDARD_HP = 36, MARSHAL_HP = 260;
const FAR = 1400; // how near you must be for a fight to be going on
export const KINDS = { // the soldiers: health, speed, reach, ticks of warning before a blow, and what it does to another soldier
  foot: { hp: 12, speed: 2.1, reach: 46, wind: 18, rest: 34, dmg: 3, r: 24 },
  bow: { hp: 8, speed: 1.8, reach: 330, wind: 26, rest: 70, dmg: 3, r: 22 },
  brute: { hp: 30, speed: 1.35, reach: 70, wind: 32, rest: 50, dmg: 7, r: 36 },
};
export const MARSHAL = { up: 'ORIEL, MARSHAL OF AURELIA', down: 'GORMAW, MARSHAL OF CINDERHOLD' };

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const r1 = v => Math.round(v * 10) / 10;
const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }; // the same for everybody

/** The war as it stands. A game won before there was a war has it behind it. */
export function war(ws) {
  if (ws.won && ws.war && ws.war.stage !== 'done') Object.assign(ws.war, { stage: 'done', men: [], shots: [], marks: [] }); // (hovermode's skip to the end)
  return (ws.war ??= {
    side: ws.won ? (ws.took === 'mask' ? 'down' : 'up') : null, stage: ws.won ? 'done' : 'choose', t: 0, n: 0, men: [], shots: [], marks: [],
    fronts: FRONTS.map((x, i) => ({ own: null, left: 7 + i * 2, up: 0 })), engines: [ENGINE_HP, ENGINE_HP], standards: Array(STANDARD_COUNT).fill(STANDARD_HP), boss: null, hp: {}, asked: {},
  });
}
export const won = ws => ws.war?.stage === 'done';
export const foe = ws => (ws.war?.side ? other(ws.war.side) : null);
export const NAME = side => CITIES[side].name;

/** Which gates are barred: theirs until the engines fall, and their citadel until the standards do. */
export const shut = ws => (side, gate) => {
  const w = ws.war;
  if (!w?.side || side === w.side || w.stage === 'done') return false;
  return gate === 'citadel' ? w.stage !== 'marshal' : w.stage === 'front' || w.stage === 'gate';
};
export const solid = (ws, x, y) => built(x, y, shut(ws));

/** The heralds stand either side of the line, by where you land. */
export const heralds = edge => ({ up: [7420, edge(7420) - 130], down: [7420, edge(7420) + 170] });

const flags = w => town(other(w.side)).standards; // theirs
const place = (w, i) => at(other(w.side), ...i);
/** Where you wake when you fall: at the nearest thing your side has won. */
function camp(ws, edge) {
  const w = ws.war, d = CITIES[w.side].dir;
  if (w.stage === 'marshal') return place(w, [0, 5060]);
  if (w.stage === 'streets') { // the last standard you took, or their broken gate
    const last = (w.hits2 ?? []).reduce((a, t, i) => (w.standards[i] <= 0 && t > (w.hits2[a] ?? -1) ? i : a), -1);
    return place(w, last < 0 ? [0, -110] : [flags(w)[last][0], flags(w)[last][1] + 60]);
  }
  if (w.stage === 'gate') return [FRONTS[1], edge(FRONTS[1]) + d * 150];
  return at(w.side, 0, -130);
}

export function hurt(ws, p, edge, n = 1) {
  const w = ws.war;
  if (p.hover?.on || p.puppet || !w.side || w.t < (w.hp[p.id]?.safe ?? 0)) return;
  const h = (w.hp[p.id] ??= { hp: HEARTS, safe: 0, last: 0 });
  h.hp -= n;
  h.safe = w.t + 50;
  h.last = w.t;
  p.zapped = (p.zapped ?? 0) + 1;
  if (h.hp > 0) return;
  const [x, y] = camp(ws, edge);
  Object.assign(p, { x, y, frozen: 30 });
  Object.assign(h, { hp: HEARTS, safe: w.t + 130 });
  say(p, 'YOU FALL. YOUR SIDE CARRIES YOU BACK.');
}

// ---- choosing ----
const PITCH = {
  up: 'THE HERALD OF AURELIA: CINDERHOLD BURNS EVERYTHING IT CAN REACH. FIGHT FOR THE LIGHT? (THIS DECIDES YOUR ENDING)',
  down: 'THE HERALD OF CINDERHOLD: AURELIA WANTS EVERY WORLD TIDY AND KNEELING. FIGHT FOR THE FIRE? (THIS DECIDES YOUR ENDING)',
};
const offer = (p, side) => ask(p, `war_${side}`, PITCH[side], `FIGHT FOR ${NAME(side)}`, 'NOT YET');

/** The answer. True if it was this question. */
export function choose(state, ws, p, k) {
  const id = p.choice?.id;
  if (!id?.startsWith('war_')) return false;
  p.choice = null;
  const w = war(ws), side = id.slice(4);
  if (k !== 0 || w.side || !CITIES[side]) return true;
  Object.assign(w, { side, stage: 'front', men: [], shots: [] });
  for (const q of Object.values(state.players)) if (q.area === 'planet') {
    say(q, `YOU FIGHT FOR ${NAME(side)}`);
    tell(q, `You are a soldier of ${NAME(side)} now. There is no taking it back.`,
      'Three banners stand along the line. Beat the soldiers round each one, then hold E beside it to raise your own.',
      `If you fall, your side carries you home. The great fountains of ${NAME(side)} heal you.`);
  }
  return true;
}

// ---- soldiers ----
function recruit(w, team, kind, x, y, f = -1) {
  const k = KINDS[kind];
  w.men.push({ n: ++w.n, team, kind, x: r1(x), y: r1(y), hp: k.hp, s: 'go', t: 0, cool: 20, face: 1, hurt: 0, f, vx: 0, vy: 0 });
}
const kindOf = n => (n % 6 === 5 ? 'brute' : n % 3 === 1 ? 'bow' : 'foot');
const open = (blocked, x, y) => !blocked(x, y) && !blocked(x - 20, y) && !blocked(x + 20, y);

/** Keeps up to `cap` of a team near (x, y), coming in from the places given, one every `every` ticks. True if one came. */
function reinforce(w, team, cap, every, spots, blocked, f = -1) {
  if (w.t % every || w.men.filter(m => m.team === team && (f < 0 || m.f === f)).length >= cap) return false;
  const [x, y] = spots[Math.floor(dice(w.n, w.t) * spots.length)] ?? [];
  if (x === undefined) return false;
  const a = x + (dice(w.t, 3) - 0.5) * 160, b = y + (dice(w.t, 7) - 0.5) * 60;
  const spot = open(blocked, a, b) ? [a, b] : open(blocked, x, y) ? [x, y] : null;
  if (spot) recruit(w, team, kindOf(w.n + (team === 'up' ? 0 : 2)), ...spot, f);
  return !!spot;
}

function walk(m, dx, dy, speed, blocked) {
  const d = Math.hypot(dx, dy) || 1, vx = dx / d * speed, vy = dy / d * speed;
  if (Math.abs(dx) > 4) m.face = dx < 0 ? -1 : 1;
  if (!blocked(m.x + vx, m.y + vy)) { m.x += vx; m.y += vy; return; }
  const way = m.n % 2 ? 1 : -1; // along the wall, then: whichever way it is open
  for (const [a, b] of [[Math.sign(vx || way) * speed, 0], [0, Math.sign(vy || way) * speed], [way * speed, 0], [0, way * speed]]) if (!blocked(m.x + a, m.y + b)) { m.x += a; m.y += b; return; }
}

function soldiers(ws, out, blocked, edge) {
  const w = ws.war, mine = w.side;
  for (const m of w.men) {
    const K = KINDS[m.kind];
    m.t++;
    if (m.hurt) m.hurt--;
    if (m.cool > 0) m.cool--;
    if (m.vx || m.vy) { // knocked back
      if (!blocked(m.x + m.vx, m.y + m.vy)) { m.x += m.vx; m.y += m.vy; }
      m.vx *= 0.8; m.vy *= 0.8;
      if (Math.abs(m.vx) + Math.abs(m.vy) < 0.4) m.vx = m.vy = 0;
    }
    if (m.held > 0) { m.held--; continue; }
    let to = null, best = 640, body = null; // the nearest of the other side: soldiers, you, and your friends
    for (const q of w.men) if (q.team !== m.team) { const d = dist(m, q.x, q.y); if (d < best) { best = d; to = q; body = 'man'; } }
    if (mine && m.team !== mine) for (const p of out) { const d = dist(m, p.x, p.y) * 0.85; if (d < best) { best = d; to = p; body = 'you'; } }
    if (mine && m.team === mine && w.boss && !w.boss.dead && dist(m, w.boss.x, w.boss.y) < best) { to = w.boss; body = 'boss'; best = dist(m, to.x, to.y); }
    if (m.s === 'wind') {
      if (m.t < K.wind) continue;
      Object.assign(m, { s: 'go', t: 0, cool: K.rest });
      if (!to) continue;
      const d = dist(m, to.x, to.y);
      if (m.kind === 'bow') w.shots.push({ n: ++w.n, team: m.team, x: r1(m.x), y: r1(m.y - 24), vx: r1((to.x - m.x) / (d || 1) * 6.5), vy: r1((to.y - m.y) / (d || 1) * 6.5), t: 0 });
      else if (d < K.reach + 16) {
        if (body === 'you') hurt(ws, to, edge);
        else if (body === 'man') { to.hp -= K.dmg; to.hurt = 8; }
        else to.hp -= 1;
      }
      continue;
    }
    if (to) {
      const d = dist(m, to.x, to.y);
      if (Math.abs(to.x - m.x) > 4) m.face = to.x < m.x ? -1 : 1;
      if (d < K.reach) { if (m.cool <= 0) Object.assign(m, { s: 'wind', t: 0 }); else if (m.kind === 'bow' && d < 150) walk(m, m.x - to.x, m.y - to.y, K.speed * 0.8, blocked); } else walk(m, to.x - m.x, to.y - m.y, K.speed, blocked);
    } else if (mine && m.team === mine && out.length) { // nobody to fight: with you
      const p = out[m.n % out.length], d = dist(m, p.x, p.y);
      if (d > 110) walk(m, p.x - m.x, p.y - m.y, Math.min(5, K.speed + d / 220), blocked);
    } else if (m.f >= 0) { const x = FRONTS[m.f], y = edge(x); if (dist(m, x, y) > 160) walk(m, x - m.x, y - m.y, K.speed, blocked); }
    for (const q of w.men) if (q !== m) { const d = dist(m, q.x, q.y); if (d < 30 && d > 0.1) { const a = (m.x - q.x) / d, b = (m.y - q.y) / d; if (!blocked(m.x + a, m.y + b)) { m.x += a; m.y += b; } } }
  }
  for (const m of w.men) { m.x = r1(m.x); m.y = r1(m.y); }
  // the lost, and the left behind
  w.men = w.men.filter(m => m.hp > 0 && out.some(p => dist(m, p.x, p.y) < (m.team === mine ? 950 : FAR + 300)));
}

function shots(ws, out, blocked, edge) {
  const w = ws.war;
  for (const s of w.shots) {
    s.t++;
    s.x = r1(s.x + s.vx); s.y = r1(s.y + s.vy);
    if (s.t > 110 || (s.t > 4 && blocked(s.x, s.y + 24))) { s.t = 999; continue; }
    if (w.side && s.team !== w.side) for (const p of out) if (Math.hypot(p.x - s.x, p.y - 24 - s.y) < 24) { hurt(ws, p, edge); s.t = 999; }
    if (s.t < 999) for (const m of w.men) if (m.team !== s.team && Math.hypot(m.x - s.x, m.y - 24 - s.y) < 24) { m.hp -= 3; m.hurt = 8; s.t = 999; break; }
  }
  w.shots = w.shots.filter(s => s.t < 999);
  for (const k of w.marks) if (++k.t === k.at) for (const p of out) if (Math.hypot(p.x - k.x, (p.y - k.y) * 1.5) < k.r) hurt(ws, p, edge);
  w.marks = w.marks.filter(k => k.t < k.at + 16);
}
const mark = (w, x, y, r, wait) => w.marks.push({ n: ++w.n, x: Math.round(x), y: Math.round(y), r, t: 0, at: wait });

// ---- the marshal ----
function marshal(ws, out, blocked, edge) {
  const w = ws.war, side = foe(ws), inside = out.filter(p => { const c = cityAt(p.x, p.y); return c && c.side === side && Math.abs(c.u) < COURT.u + 80 && c.v > COURT.v0 && c.v < COURT.v1 + 150; });
  if (!w.boss) {
    const [x, y] = at(side, 0, 5900);
    w.boss = { x, y, hp: MARSHAL_HP, max: MARSHAL_HP, s: 'wait', t: 0, n: 0, hurt: 0, dx: 0, dy: 1 };
  }
  const b = w.boss;
  b.t++;
  if (b.hurt) b.hurt--;
  if (b.dead) { if (b.t > 110) victory(ws, out); return; }
  if (b.s === 'wait') {
    if (!inside.length) return;
    const crew = Math.max(1, out.length);
    Object.assign(b, { s: 'rise', t: 0, hp: MARSHAL_HP + 110 * (crew - 1), max: MARSHAL_HP + 110 * (crew - 1) });
    w.men = w.men.filter(m => m.team === w.side);
    for (const p of out) say(p, MARSHAL[side]);
    return;
  }
  if (b.hp <= 0) { Object.assign(b, { dead: true, t: 0, s: 'fall' }); w.marks = []; w.shots = []; w.men = w.men.filter(m => m.team === w.side); return; }
  const p = inside.sort((a, c) => dist(b, a.x, a.y) - dist(b, c.x, c.y))[0], angry = b.hp < b.max / 2;
  if (!p) { if (b.s !== 'walk') Object.assign(b, { s: 'walk', t: 0 }); return; } // he does not leave his court
  const go = (s, more) => Object.assign(b, { s, t: 0, ...more }), d = dist(b, p.x, p.y) || 1;
  const wall = blocked;
  blocked = (x, y) => { const c = cityAt(x, y); return wall(x, y) || !c || c.v > COURT.v1 || c.v < COURT.v0 + 30 || Math.abs(c.u) > COURT.u; };
  const step = v => { if (!blocked(b.x + b.dx * v, b.y) && !blocked(b.x + b.dx * v * 1.5, b.y)) b.x += b.dx * v; else if (b.s === 'charge') b.t = 99; if (!blocked(b.x, b.y + b.dy * v)) b.y += b.dy * v; else if (b.s === 'charge') b.t = 99; };
  if (b.s === 'rise' && b.t > 70) go('walk');
  else if (b.s === 'walk') {
    Object.assign(b, { dx: (p.x - b.x) / d, dy: (p.y - b.y) / d });
    if (d > 80) step(angry ? 2.7 : 2.1);
    if (b.t > (angry ? 40 : 62)) { b.n++; go(['aim', 'gather', 'call'][b.n % 3]); }
  } else if (b.s === 'aim') { // a line on the ground, then down it
    if (b.t < 24) Object.assign(b, { dx: (p.x - b.x) / d, dy: (p.y - b.y) / d });
    if (b.t > 38) go('charge');
  } else if (b.s === 'charge') {
    step(14);
    for (const q of inside) if (dist(b, q.x, q.y) < 62) hurt(ws, q, edge);
    if (b.t > 26) go('rest');
  } else if (b.s === 'gather') { // a ring of shots, and when he is angry a second between the first
    const ring = off => { const many = 14; for (let i = 0; i < many; i++) { const a = (i + off) / many * Math.PI * 2; w.shots.push({ n: ++w.n, team: side, big: 1, x: r1(b.x), y: r1(b.y - 30), vx: r1(Math.cos(a) * 4.2), vy: r1(Math.sin(a) * 4.2), t: 0 }); } };
    if (b.t === 34) ring(0);
    if (b.t === 56 && angry) ring(0.5);
    if (b.t > 62) go('rest');
  } else if (b.s === 'call') { // it falls out of the sky, where you are and round you
    if (b.t % 12 === 6 && b.t < (angry ? 90 : 66)) for (const q of inside) { mark(w, q.x, q.y, 66, 44); mark(w, q.x + (dice(w.n, 1) - 0.5) * 420, q.y + (dice(w.n, 2) - 0.5) * 300, 66, 50); }
    if (b.t > (angry ? 96 : 74)) go('rest');
  } else if (b.s === 'rest' && b.t > (angry ? 34 : 52)) go('walk');
  if (angry && b.n % 4 === 3 && b.s === 'walk' && b.t === 1 && w.men.filter(m => m.team === side).length < 2) for (const u of [-200, 200]) recruit(w, side, 'foot', ...at(side, u, 6100)); // two of his guard
  b.x = r1(b.x); b.y = r1(b.y);
}

function victory(ws, out) {
  const w = ws.war, lost = NAME(foe(ws));
  Object.assign(w, { stage: 'done', men: [], shots: [], marks: [] });
  for (const p of out) {
    say(p, `${lost} HAS FALLEN`);
    tell(p, `${lost} has fallen, and ${NAME(w.side)} has won the war.`,
      `But one soldier is left to them. He has been standing on the great stage, to the east, the whole time, and his strings run into every soldier you fought.`,
      w.side === 'up' ? 'They say he put on horns to lead them. Go and end it.' : 'They say he put on a halo to lead them. Go and end it.');
  }
}

// ---- a tick of it ----
export function tick(state, ws, out, edge, wall) {
  const w = war(ws);
  if (w.stage === 'done') return;
  w.t++;
  const blocked = wall, mine = w.side, d = mine ? CITIES[mine].dir : 1;
  for (const p of out) { const h = w.hp[p.id]; if (h && h.hp < HEARTS && w.t - h.last > 300) { h.hp++; h.last = w.t - 150; } } // left alone, you mend
  if (w.stage === 'choose' || w.stage === 'front') {
    FRONTS.forEach((x, i) => {
      const f = w.fronts[i], y = edge(x);
      if (f.own || !out.some(p => dist(p, x, y) < FAR)) return;
      const from = side => [-260, 0, 260].map(u => [x + u, y + CITIES[side].dir * 470]);
      if (!mine) { // it goes on without you
        reinforce(w, 'up', 4, 46, from('up'), blocked, i);
        reinforce(w, 'down', 4, 50, from('down'), blocked, i);
        for (const p of out) if (!p.choice && !w.asked[p.id] && dist(p, x, y) < 620) { // and then it does not
          w.asked[p.id] = 1;
          say(p, 'BOTH ARMIES TURN TO LOOK AT YOU');
          offer(p, p.y < y ? 'up' : 'down');
        }
        return;
      }
      if (f.left > 0 && reinforce(w, other(mine), 4 + out.length, 40, from(other(mine)), blocked, i)) f.left--;
      reinforce(w, mine, 4, 80, from(mine), blocked, i);
      const near = f.left <= 0 && !w.men.some(m => m.team !== mine && m.f === i), hand = near && out.find(p => p.keys?.e && dist(p, x, y) < 110);
      f.clear = near;
      f.up = hand ? f.up + 1 : Math.max(0, f.up - 2);
      if (f.up >= RAISE) {
        Object.assign(f, { own: mine, up: 0 });
        const left = w.fronts.filter(q => !q.own).length;
        for (const p of out) say(p, left ? `YOUR BANNER FLIES. ${left} LEFT` : 'THE FRONT IS YOURS');
        if (!left) {
          w.stage = 'gate';
          for (const p of out) tell(p, `The whole line is yours. ${NAME(other(mine))} has shut its gates.`, 'Two ward engines stand before the main gate and hold it shut. Break them both. They spit fire: keep moving.');
        }
      }
    });
  }
  if (mine && w.stage === 'gate') {
    const g = place(w, [0, -80]);
    if (out.some(p => dist(p, ...g) < FAR)) {
      reinforce(w, other(mine), 3 + out.length, 90, [[-120, -60], [120, -60], [0, -60]].map(q => place(w, q)), blocked);
      ENGINES.forEach((q, i) => { // they mark where you stand
        if (w.engines[i] <= 0 || (w.t + i * 45) % 90) return;
        const [x, y] = place(w, q), p = out.filter(o => dist(o, x, y) < 620).sort((a, b) => dist(a, x, y) - dist(b, x, y))[0];
        if (p) mark(w, p.x, p.y, 72, 46);
      });
    }
  }
  if (mine && w.stage === 'streets') {
    const spots = w.t % 60 ? [] : town(other(mine)).streets.map(q => place(w, q)).filter(([x, y]) => out.every(p => dist(p, x, y) > 330) && out.some(p => dist(p, x, y) < 900));
    if (out.some(p => cityAt(p.x, p.y, 200)?.side === other(mine))) { // a few on patrol, and more of them round a standard
      const guarded = flags(w).some((q, i) => w.standards[i] > 0 && out.some(p => dist(p, ...place(w, q)) < 800));
      reinforce(w, other(mine), (guarded ? 4 : 1) + out.length, guarded ? 60 : 180, spots, blocked);
    }
  }
  if (mine && w.stage === 'marshal') marshal(ws, out, blocked, edge);
  if (w.stage === 'done') return;
  if (mine && w.stage !== 'front') { // your own come up behind you
    if (w.t % 20 === 0) for (const p of out) { const tr = ((w.trail ??= {})[p.id] ??= []); if (!tr.length || dist(p, ...tr.at(-1)) > 60) tr.push([Math.round(p.x), Math.round(p.y)]); if (tr.length > 7) tr.shift(); }
    const p = out[w.t % out.length], tr = w.trail?.[p.id];
    if (tr?.length > 4) reinforce(w, mine, 4, 100, [tr[0]], blocked);
  }
  soldiers(ws, out, blocked, edge);
  shots(ws, out, blocked, edge);
}

// ---- what your blows land on ----
export function targets(ws) {
  const w = ws.war, list = [];
  if (!w?.side || w.stage === 'done') return list;
  const them = foe(ws), add = (x, y, r, key, hp, max, hit, more) => list.push({ x, y, r, key, hp, max, fight: true, hit, ...more });
  for (const m of w.men) if (m.team === them) add(m.x, m.y, KINDS[m.kind].r, `w${m.n}`, m.hp, KINDS[m.kind].hp, (p, out, dmg) => { m.hp -= dmg; m.hurt = 8; if (m.s === 'wind' && m.kind !== 'brute') Object.assign(m, { s: 'go', t: 0, cool: 16 }); }, // (a brute does not flinch)
    { push: (dx, dy) => { const k = m.kind === 'brute' ? 0.08 : 0.2; m.vx = Math.max(-14, Math.min(14, m.vx + dx * k)); m.vy = Math.max(-14, Math.min(14, m.vy + dy * k)); }, pull: (x, y) => { m.x = x; m.y = y; }, hold: n => { m.held = Math.max(m.held ?? 0, n); } });
  if (w.stage === 'gate') ENGINES.forEach((q, i) => {
    if (w.engines[i] <= 0) return;
    add(...place(w, q), 46, `we${i}`, w.engines[i], ENGINE_HP, (p, out, dmg) => {
      w.engines[i] -= dmg;
      (w.hits ??= [0, 0])[i] = w.t;
      if (w.engines[i] > 0) return;
      const left = w.engines.filter(h => h > 0).length;
      for (const o of out) say(o, left ? 'ONE ENGINE DOWN' : 'THE GATE IS OPEN');
      if (left) return;
      w.stage = 'streets';
      for (const o of out) tell(o, `${NAME(them)} is open. It is a big city. Five standards fly inside: at the great market, the library, the temple, the foundry and the arena.`, 'Follow the arrow. Cut all five down and the citadel will have nothing left to hold its doors.');
    });
  });
  if (w.stage === 'streets') flags(w).forEach(([u, v, where], i) => {
    if (w.standards[i] <= 0) return;
    add(...place(w, [u, v]), 34, `ws${i}`, w.standards[i], STANDARD_HP, (p, out, dmg) => {
      w.standards[i] -= dmg;
      (w.hits2 ??= [0, 0, 0, 0, 0])[i] = w.t;
      if (w.standards[i] > 0) return;
      const left = w.standards.filter(h => h > 0).length;
      for (const o of out) say(o, left ? `${where}: TAKEN. ${left} LEFT` : 'THE CITADEL DOORS BREAK OPEN');
      if (!left) { w.stage = 'marshal'; for (const o of out) tell(o, `Nothing holds the citadel now. ${MARSHAL[them]}, is waiting in the court at the head of the avenue.`); }
    });
  });
  const b = w.boss;
  if (w.stage === 'marshal' && b && !b.dead && b.s !== 'wait' && b.s !== 'rise') add(b.x, b.y, 58, 'wm', b.hp, b.max, (p, out, dmg) => { b.hp -= b.s === 'rest' ? dmg * 1.5 : dmg; b.hurt = 8; }, { boss: true });
  return list;
}

// ---- E, the notepad and the arrow ----
export function target(ws, p, edge) {
  const w = war(ws);
  if (w.stage === 'choose') {
    for (const [side, [x, y]] of Object.entries(heralds(edge))) { const d = dist(p, x, y); if (d < 90) return { herald: side, d, x, y }; }
    return null;
  }
  if (w.stage === 'front') for (const [i, x] of FRONTS.entries()) { const y = edge(x), d = dist(p, x, y); if (w.fronts[i].clear && !w.fronts[i].own && d < 110) return { banner: i, d, x, y }; }
  if ((w.hp[p.id]?.hp ?? HEARTS) < HEARTS) for (const q of town(w.side).fountains) { const [x, y] = at(w.side, ...q), d = dist(p, x, y); if (d < 150) return { fountain: true, d, x, y }; }
  return null;
}
/** True if E did something here. */
export function use(ws, p, edge) {
  const t = target(ws, p, edge);
  if (!t) return false;
  if (t.herald) offer(p, t.herald);
  if (t.fountain) { ws.war.hp[p.id].hp = HEARTS; say(p, 'WHOLE AGAIN'); }
  return true;
}

export function objectives(ws) {
  const w = war(ws);
  if (!w.side) return [['TWO CITIES ARE AT WAR. TALK TO A HERALD AND PICK A SIDE', false]];
  const held = w.fronts.filter(f => f.own).length, order = ['front', 'gate', 'streets', 'marshal', 'done'], now = order.indexOf(w.stage), them = NAME(foe(ws));
  const rows = [[`FIGHTING FOR ${NAME(w.side)}`, true], [now > 0 ? 'THE FRONT IS YOURS' : `TAKE THE BANNERS ON THE LINE (${held}/3)`, now > 0]];
  if (now >= 1) rows.push([now > 1 ? `${them}: THE GATE IS BROKEN` : `BREAK THE WARD ENGINES (${w.engines.filter(h => h <= 0).length}/2)`, now > 1]);
  if (now >= 2) rows.push([now > 2 ? 'THE STANDARDS ARE DOWN' : `CUT DOWN THE STANDARDS (${w.standards.filter(h => h <= 0).length}/5)`, now > 2]);
  if (now >= 3) rows.push([now > 3 ? `${them} HAS FALLEN` : 'BEAT THE MARSHAL IN THE CITADEL', now > 3]);
  return rows;
}
/** The next place to go, or null once the war is over. */
export function next(ws, edge, from) {
  const w = war(ws), near = list => (from ? list.sort((a, b) => dist(from, ...a) - dist(from, ...b)) : list)[0];
  if (w.stage === 'choose') return near(Object.values(heralds(edge)));
  if (w.stage === 'front') return near(FRONTS.filter((x, i) => !w.fronts[i].own).map(x => [x, edge(x)]));
  if (w.stage === 'gate') return near(ENGINES.filter((q, i) => w.engines[i] > 0).map(q => place(w, q)));
  if (w.stage === 'streets') return near(flags(w).filter((q, i) => w.standards[i] > 0).map(([u, v]) => place(w, [u, v])));
  if (w.stage === 'marshal') return place(w, [0, 5800]);
  return null;
}
