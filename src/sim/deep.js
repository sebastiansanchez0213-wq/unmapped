// DEEP: the long quest chain laid over Flesheng, Corona, Vigil and Null. Each planet hands in a table (cfg): named
// places and people scattered over its map, a chain of steps (talk, gather, read, visit, pylons, hunt, fight) grouped
// into acts that show up on the notepad, and the creatures that make the walk dangerous (lurkers that stalk and lunge,
// guardians that also shoot). Where everything stands is made from fixed numbers the first time a planet is visited
// and kept in ws.deep (so old saves get it too). No drawing, no input.

const NOBODY = { x: -9999, y: -9999 };
const TAU = Math.PI * 2;
export const CFG = {};

export const hs = (a, b, c) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const kh = key => [...key].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = v => Math.round(v * 10) / 10;

export const TYPES = {
  lurker: { hp: 1, speed: 2.1, wake: 520, leash: 1300, strike: 150, wind: 30, lungeT: 15, lungeV: 9, sprawl: 85, cut: 26, shots: 0 },
  guardian: { hp: 4, speed: 1.9, wake: 1000, leash: 2600, strike: 190, wind: 30, lungeT: 20, lungeV: 10, sprawl: 95, cut: 32, shots: 3, volley: 230 },
};
export const FAINT = 4, RELIC_HOLD = 90, REACH = 90;

export function compass(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 200) return 'RIGHT HERE';
  const a = Math.atan2(dy, dx) / (Math.PI / 4);
  return ['EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST', 'NORTH', 'NORTH-EAST'][((Math.round(a) % 8) + 8) % 8];
}

export const deepOf = ws => (ws.deep ??= { sites: null, i: 0, n: 0, taken: {}, seen: {}, foes: {}, shots: [], kills: 0, talked: {}, clock: 0, ord: 0 });

// ---- where everything stands ----

/** A flood of open ground from the ship, on the same 32 px grid auto play walks, inside a box: so nothing is put in a shut courtyard. */
function floodFrom(spec, ws, pad, box, cell = 32) {
  const W = Math.ceil((box.x1 - box.x0) / cell), H = Math.ceil((box.y1 - box.y0) / cell), seen = new Uint8Array(W * H), open = (i, j) => !spec.solid(ws, box.x0 + (i + 0.5) * cell, box.y0 + (j + 0.5) * cell, NOBODY);
  let si = Math.floor((pad.x - box.x0) / cell), sj = Math.floor((pad.y - box.y0) / cell);
  for (let r = 0; r < 40 && !(si >= 0 && sj >= 0 && si < W && sj < H && open(si, sj)); r++) { si += r % 2 ? 1 : -1; sj += r % 3 ? 1 : 0; }
  const stack = [si + sj * W];
  while (stack.length) {
    const k = stack.pop(), i = k % W, j = (k - i) / W;
    if (i < 0 || j < 0 || i >= W || j >= H || seen[k] || !open(i, j)) continue;
    seen[k] = 1;
    if (i + 1 < W) stack.push(k + 1);
    if (i > 0) stack.push(k - 1);
    if (j + 1 < H) stack.push(k + W);
    if (j > 0) stack.push(k - W);
  }
  return (x, y) => { const i = Math.floor((x - box.x0) / cell), j = Math.floor((y - box.y0) / cell); return i >= 0 && j >= 0 && i < W && j < H && !!seen[i + j * W]; };
}

function layout(spec, ws, cfg) {
  const D = deepOf(ws), sites = {}, list = [], pad = { x: spec.pad.x, y: spec.pad.down ?? spec.pad.y };
  const flood = cfg.flood ? floodFrom(spec, ws, pad, cfg.flood(ws, pad)) : null;
  const M = cfg.margin ?? 500, ring = [[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70], [50, 50], [-50, -50], [50, -50], [-50, 50]];
  const okay = (x, y, sep, keepOut, def) => {
    if (x < M || y < M || x > (cfg.mapW ?? spec.mapW) - M || y > (cfg.mapH ?? spec.mapH) - M) return false;
    if (cfg.reach && !cfg.reach(x, y)) return false;
    if (flood && !flood(x, y)) return false;
    for (const [dx, dy] of ring) if (spec.solid(ws, x + dx, y + dy, NOBODY)) return false;
    if (cfg.ok && !cfg.ok(ws, x, y, def)) return false;
    if (Math.hypot(x - pad.x, y - pad.y) < (cfg.keep ?? 1400)) return false;
    return !list.some(s => Math.hypot(s.x - x, s.y - y) < Math.min(sep, s.sep ?? sep) + keepOut);
  };
  const put = (key, kind, def, idx, first) => {
    const sep = def.sep ?? 900;
    for (let t = 0; t < 900; t++) {
      let x, y;
      if (first && idx > 0) {
        const a = hs(cfg.seed, kh(key) * 31 + idx, t * 3 + 1) * TAU, d = 250 + hs(cfg.seed, idx * 17, t * 3 + 2) * (def.spread ?? 1800);
        x = first.x + Math.cos(a) * d; y = first.y + Math.sin(a) * d;
      } else {
        const a = def.ang !== undefined ? def.ang + (hs(cfg.seed, kh(key), t * 5 + 3) - 0.5) * (def.arc ?? 0.5) : hs(cfg.seed, kh(key) * 7 + idx, t * 5 + 4) * TAU;
        const d = def.d0 + hs(cfg.seed, kh(key) + idx * 3, t * 5 + 5) * (def.d1 - def.d0);
        x = pad.x + Math.cos(a) * d; y = pad.y + Math.sin(a) * d;
      }
      x = Math.round(x); y = Math.round(y);
      if (!okay(x, y, t > 600 ? sep / 3 : sep, 0, def)) continue;
      const s = { key, kind, x, y, name: def.name, r: def.r ?? 0, sep };
      list.push(s);
      return s;
    }
    // nowhere good: any open spot a walk from the ship
    for (let t = 0; t < 4000; t++) {
      const a = hs(cfg.seed, 99, t) * TAU, d = 1800 + hs(cfg.seed, 98, t) * 5000, x = Math.round(pad.x + Math.cos(a) * d), y = Math.round(pad.y + Math.sin(a) * d);
      if (okay(x, y, 200, 0)) { const s = { key, kind, x, y, name: def.name, r: def.r ?? 0, sep }; list.push(s); return s; }
    }
    const s = { key, kind, x: pad.x + 1800, y: pad.y, name: def.name, r: 0, sep };
    list.push(s);
    return s;
  };
  for (const def of cfg.sites) {
    const n = def.n ?? 1;
    let first = def.near ? list.find(s => s.key === def.near) : null;
    const nearOne = !!def.near;
    for (let k = 0; k < n; k++) {
      const key = n > 1 ? `${def.key}#${k}` : def.key, s = put(key, def.kind, nearOne ? { ...def, spread: def.nd ?? 400 } : def, nearOne ? k + 1 : k, first);
      if (!first) first = s;
      sites[key] = { x: s.x, y: s.y, kind: s.kind, name: n > 1 ? `${def.name}` : def.name, r: s.r, grp: n > 1 ? def.key : undefined, look: def.look ?? 0, i: k };
    }
  }
  D.sites = sites;
  D.foes = {};
  for (const def of cfg.foes) {
    if (def.at) { const s = sites[def.at]; D.foes[def.key] = newFoe(def.key, def, s.x, s.y); continue; }
    for (let k = 0; k < def.n; k++) {
      const s = put(`${def.key}.${k}`, 'den', { ...def, sep: def.sep ?? 700 }, k, null);
      D.foes[`${def.key}.${k}`] = newFoe(`${def.key}.${k}`, def, s.x, s.y);
    }
  }
}

function newFoe(key, def, x, y) {
  const T = { ...TYPES[def.type], ...def.stats };
  return { key, def: def.key, x, y, hx: x, hy: y, hp: T.hp, st: 'idle', t: 0, dx: 0, dy: 0, hold: 0, cool: 60, dead: 0 };
}
const foeDef = (cfg, f) => { const d = cfg.foes.find(q => q.key === f.def); return { ...TYPES[d.type], ...d.stats, def: d }; };
export const foeInfo = (name, f) => foeDef(CFG[name], f);

// ---- the chain ----

const STEPS = cfg => cfg.steps;
export const stepOf = (cfg, D) => cfg.steps[D.i] ?? null;

/** The place the current step wants you to go: {x, y} or null. */
export function goal(cfg, D) {
  const st = stepOf(cfg, D);
  if (!st || !D.sites) return null;
  const S = D.sites;
  if (st.t === 'talk' || st.t === 'visit') return S[st.at ?? st.who] ?? null;
  if (st.t === 'gather' || st.t === 'read') {
    let best = null;
    for (let k = 0; k < st.n; k++) {
      const s = S[`${st.grp}#${k}`];
      if (s && !D.taken[`${st.grp}#${k}`]) best = best ?? s;
    }
    return best;
  }
  if (st.t === 'pylons') return S[st.keys[Math.min(D.n, st.keys.length - 1)]];
  if (st.t === 'fight') return D.foes[st.foe];
  if (st.t === 'hunt') {
    let best = null;
    for (const f of Object.values(D.foes)) if (f.def === st.den && !f.dead && (!best || f.t < best.t)) best = f;
    return best ?? S[`${st.den}.0`] ?? null;
  }
  return null;
}

function progressText(st, D) {
  if (st.t === 'gather' || st.t === 'read') return ` (${Math.min(D.n, st.n)}/${st.n})`;
  if (st.t === 'hunt') return ` (${Math.min(D.n, st.total)}/${st.total})`;
  if (st.t === 'pylons') return ` (${D.n}/${st.keys.length})`;
  return '';
}

function advance(state, ws, cfg, players, line) {
  const D = deepOf(ws), st = stepOf(cfg, D);
  D.i++;
  D.n = 0;
  const done = stepOf(cfg, D) === null;
  for (const p of players) say(p, line ?? (done ? cfg.end : `${st.act ?? ''} STEP DONE`.trim()));
  return st;
}

// ---- creatures ----

function shove(spec, ws, cfg, p, dx, dy, far) {
  const d = Math.hypot(dx, dy) || 1;
  for (let k = 0; k < far / 5; k++) {
    const x = p.x + dx / d * 5, y = p.y + dy / d * 5;
    if (spec.solid(ws, x, y, p) || cfg.deadly?.(ws, x, y)) break;
    p.x = x; p.y = y;
  }
}

function faint(spec, ws, cfg, D, p) {
  const home = ws.home ?? { x: spec.pad.x, y: spec.pad.down ?? spec.pad.y };
  Object.assign(p, { x: home.x, y: home.y, frozen: 60, dhp: 0 });
  p.zapped = (p.zapped ?? 0) + 1;
  for (const f of Object.values(D.foes)) if (f.st !== 'idle' && !f.dead) Object.assign(f, { st: 'idle', hp: foeDef(cfg, f).hp, x: f.hx, y: f.hy, t: 0, hold: 0 });
  D.shots = [];
  say(p, `${cfg.faint ?? 'YOU BLACK OUT'}. YOU WAKE BESIDE THE ROCKET`);
}

function hurt(spec, ws, cfg, D, p, dx, dy) {
  if (p.hover?.on || p.untouched || p.frozen > 20) return;
  p.dhp = (p.dhp ?? 0) + 1;
  p.dhpT = 0;
  shove(spec, ws, cfg, p, dx, dy, 90);
  p.frozen = Math.max(p.frozen ?? 0, 24);
  if (p.dhp >= FAINT) return faint(spec, ws, cfg, D, p);
  say(p, `HIT! (${p.dhp}/${FAINT}) KEEP MOVING`);
}

function foeTick(spec, ws, cfg, D, f, out) {
  if (f.dead) { if (--f.dead <= 0 && foeDef(cfg, f).def.type === 'lurker') Object.assign(f, { dead: 0, hp: foeDef(cfg, f).hp, st: 'idle', x: f.hx, y: f.hy }); return; }
  const T = foeDef(cfg, f);
  let tgt = null, td = Infinity;
  for (const p of out) {
    if (p.hover?.on || p.untouched || p.area !== 'planet') continue;
    const d = Math.hypot(p.x - f.x, p.y - f.y);
    if (d < td) { td = d; tgt = p; }
  }
  if (!tgt || td > 3600) { if (f.st !== 'idle' && f.st !== 'home') f.st = 'home'; if (f.st !== 'home') return; }
  f.t++;
  if (f.cool > 0) f.cool--;
  const go = st => { f.st = st; f.t = 0; };
  const rage = f.hp <= T.hp / 2 && T.hp > 1 ? 1.25 : 1;
  const move = (ax, ay, v) => {
    const x = f.x + ax * v, y = f.y + ay * v;
    if (!spec.solid(ws, x, y, NOBODY) && !(cfg.deadly?.(ws, x, y))) { f.x = r1(x); f.y = r1(y); }
  };
  const near = (tgt && td > 0) ? [(tgt.x - f.x) / td, (tgt.y - f.y) / td] : [0, 0];
  if (f.st === 'home') {
    const d = Math.hypot(f.hx - f.x, f.hy - f.y);
    if (d < 6) { f.hp = T.hp; f.x = f.hx; f.y = f.hy; return go('idle'); }
    move((f.hx - f.x) / d, (f.hy - f.y) / d, 3);
    if (tgt && td < T.wake * 0.7) go('stalk');
    return;
  }
  if (f.st === 'idle') {
    if (td < T.wake) { go('stalk'); if (td < T.wake * 0.7) say(tgt, `${f.name ?? T.def.name} WAKES`); }
    return;
  }
  if (f.st === 'stalk') {
    if (td > T.leash) return go('home');
    if (td > T.strike * 0.8) move(near[0], near[1], T.speed * rage);
    if (f.cool <= 0 && td < T.strike) { f.dx = r1(near[0]); f.dy = r1(near[1]); return go('wind'); }
    if (T.shots && f.cool <= 0 && td > 280 && td < 760) { f.dx = r1(near[0]); f.dy = r1(near[1]); return go('aim'); }
    return;
  }
  if (f.st === 'aim') {
    if (f.t >= 26 / rage) {
      const n = T.shots + (rage > 1 ? 2 : 0), base = Math.atan2(f.dy, f.dx);
      for (let k = 0; k < n; k++) {
        const a = base + (k - (n - 1) / 2) * 0.28;
        D.shots.push({ x: f.x, y: f.y - 20, vx: r1(Math.cos(a) * 4.6), vy: r1(Math.sin(a) * 4.6), t: 0 });
      }
      f.cool = Math.round(T.volley / rage);
      go('recover');
    }
    return;
  }
  if (f.st === 'wind') {
    if (f.t >= Math.round(T.wind / rage)) go('lunge');
    return;
  }
  if (f.st === 'lunge') {
    move(f.dx, f.dy, T.lungeV * rage);
    for (const p of out) if (!p.hover?.on && p.area === 'planet' && Math.hypot(p.x - f.x, p.y - f.y) < 40) { hurt(spec, ws, cfg, D, p, f.dx, f.dy); f.t = T.lungeT; }
    if (f.t >= T.lungeT) { f.cool = 70; const hit = out.some(p => Math.hypot(p.x - f.x, p.y - f.y) < 60 && (p.frozen ?? 0) > 18); go(hit ? 'recover' : 'sprawl'); }
    return;
  }
  if (f.st === 'recover') { if (f.t >= 45) go('stalk'); return; }
  if (f.st === 'sprawl') {
    const cutter = out.find(p => p.keys?.e && !(p.frozen > 0) && Math.hypot(p.x - f.x, p.y - f.y) < 90);
    f.hold = cutter ? f.hold + 1 : Math.max(0, f.hold - 1);
    if (f.hold >= T.cut) {
      f.hold = 0;
      if (--f.hp <= 0) {
        f.dead = T.def.type === 'lurker' ? 4200 : -1;
        if (T.def.type === 'lurker') { D.kills++; if (stepOf(cfg, D)?.t === 'hunt') D.n++; }
        for (const p of out) say(p, T.def.type === 'lurker' ? `${T.def.name} DOWN (${D.n})` : `${T.def.name} IS BEATEN`);
        D.beaten ??= {};
        D.beaten[f.def] = 1;
        return;
      }
      say(cutter, `WOUNDED IT (${T.hp - f.hp}/${T.hp})`);
      go('recover');
    } else if (f.t >= T.sprawl) go('stalk');
  }
}

function shotTick(spec, ws, cfg, D, out) {
  const keep = [];
  for (const s of D.shots) {
    s.x = r1(s.x + s.vx); s.y = r1(s.y + s.vy);
    if (++s.t > 110 || spec.solid(ws, s.x, s.y, NOBODY)) continue;
    const p = out.find(q => !q.hover?.on && q.area === 'planet' && Math.hypot(q.x - s.x, q.y - 14 - s.y) < 24);
    if (p) { hurt(spec, ws, cfg, D, p, s.vx, s.vy); continue; }
    keep.push(s);
  }
  D.shots = keep;
}

// ---- what you can use ----

/** The site (or sprawled thing) E would work on near a player: {kind, key, x, y, hold}. */
function reach(ws, cfg, p) {
  const D = deepOf(ws);
  if (!D.sites || p.eaten || (cfg.inside && !cfg.inside(p))) return null;
  const st = stepOf(cfg, D);
  let best = null, bd = REACH;
  for (const [key, s] of Object.entries(D.sites)) {
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d > bd) continue;
    let kind = null;
    if (s.kind === 'npc') kind = 'talk';
    else if (s.kind === 'lore') kind = 'lore';
    else if (s.kind === 'pylon' && st?.t === 'pylons') kind = 'pylon';
    else if ((s.kind === 'relic' || s.kind === 'cache') && !D.taken[key] && st && (st.t === 'gather' || st.t === 'read') && s.grp === st.grp) kind = s.kind === 'relic' ? 'relic' : 'cache';
    if (!kind) continue;
    bd = d; best = { kind: `deep-${kind}`, key, x: s.x, y: s.y - 60, hold: kind === 'relic' || kind === 'cache', site: key };
  }
  return best;
}

function talk(state, ws, cfg, D, p, key) {
  const st = stepOf(cfg, D), who = cfg.people[key] ?? { name: 'SOMEONE', idle: ['...'] };
  if (st?.t === 'talk' && (st.who === key)) {
    tell(p, ...st.lines);
    advance(state, ws, cfg, [p], st.done ?? 'IT IS NOTED');
    return;
  }
  const n = D.talked[key] = (D.talked[key] ?? 0) + 1, lines = who.idle[(n - 1) % who.idle.length];
  const g = goal(cfg, D);
  tell(p, ...(Array.isArray(lines) ? lines : [lines]), g ? `${who.name}: "${stepOf(cfg, D).hint ?? 'The next thing you want lies'} ${compass(p, g)}, about ${Math.max(1, Math.round(dist(p, g) / 600))} screens' walk."` : `${who.name}: "That is everything I know."`);
}

function lore(ws, cfg, D, p, key) {
  const s = D.sites[key], lines = cfg.lore[((s.i ?? 0) + (s.look ?? 0)) % cfg.lore.length];
  tell(p, ...lines);
  const st = stepOf(cfg, D);
  if (st?.t === 'read' && s.grp === st.grp && !D.taken[key]) {
    D.taken[key] = 1;
    if (++D.n >= st.n) return advance(null, ws, cfg, [p], st.done ?? 'YOU HAVE READ THEM ALL');
    say(p, `READ (${D.n}/${st.n})`);
  }
}

export function withDeep(name, spec, cfg) {
  CFG[name] = cfg;
  const target = (state, ws, p) => reach(ws, cfg, p) ?? spec.target(state, ws, p);
  return {
    ...spec,
    target,
    use(state, ws, p) {
      const t = reach(ws, cfg, p), D = deepOf(ws);
      if (!t) return spec.use(state, ws, p);
      if (t.kind === 'deep-talk') return talk(state, ws, cfg, D, p, t.site);
      if (t.kind === 'deep-lore') return lore(ws, cfg, D, p, t.site);
      if (t.kind === 'deep-pylon') {
        const st = stepOf(cfg, D);
        if (st.keys[D.n] === t.site) {
          D.n++;
          if (D.n >= st.keys.length) { advance(state, ws, cfg, [p], st.done); return; }
          return say(p, `THE PYLON WAKES (${D.n}/${st.keys.length})`);
        }
        if (st.keys.slice(0, D.n).includes(t.site)) return say(p, 'THAT ONE IS ALREADY LIT');
        D.n = 0;
        shove(spec, ws, cfg, p, p.x - D.sites[t.site].x, p.y - D.sites[t.site].y, 120);
        p.frozen = Math.max(p.frozen ?? 0, 30);
        return say(p, 'WRONG ONE! THE PYLONS GO DARK. START AGAIN');
      }
      say(p, 'HOLD E');
    },
    tick(state, ws, out) {
      spec.tick?.(state, ws, out);
      const D = deepOf(ws);
      if (!out.length) return;
      if (!D.sites) layout(spec, ws, cfg);
      D.clock++;
      const here = out.filter(p => (p.area === 'planet' || p.area === undefined) && (!cfg.inside || cfg.inside(p)));
      // the creatures only think when someone is within a few screens
      for (const f of Object.values(D.foes)) {
        if (f.dead < 0) continue;
        if (f.st === 'idle' && !here.some(p => Math.abs(p.x - f.x) < 3700 && Math.abs(p.y - f.y) < 3700)) continue;
        foeTick(spec, ws, cfg, D, f, here);
      }
      if (D.shots.length) shotTick(spec, ws, cfg, D, here);
      const st = stepOf(cfg, D);
      for (const p of here) {
        if (p.dhp > 0 && ++p.dhpT >= 700) { p.dhp--; p.dhpT = 0; }
        // holding E on a relic or a cache
        const t = p.keys?.e && !(p.frozen > 0) ? reach(ws, cfg, p) : null;
        if (t?.hold) {
          if (p.dholdOn !== t.key) { p.dholdOn = t.key; p.dhold = 0; }
          p.dhold += 1 / (t.kind === 'deep-cache' ? 60 : RELIC_HOLD);
          if (p.dhold >= 1) {
            p.dhold = 0; p.dholdOn = null;
            D.taken[t.site] = 1;
            if (++D.n >= st.n) advance(state, ws, cfg, [p], st.done ?? `${st.what ?? 'IT'}: ALL GATHERED`);
            else say(p, `${st.what ?? 'FOUND'} (${D.n}/${st.n})`);
          }
        } else if (p.dhold) { p.dhold = 0; p.dholdOn = null; }
        // places announce themselves
        if (state.tick % 15 === 0) {
          for (const [key, s] of Object.entries(D.sites)) {
            if (s.kind !== 'land') continue;
            const inside = Math.hypot(p.x - s.x, p.y - s.y) < s.r;
            if (inside && p.dland !== key) { p.dland = key; say(p, s.name); D.seen[key] = 1; }
            else if (!inside && p.dland === key) p.dland = null;
          }
        }
      }
      // exploring and the like finish by themselves
      const cur = stepOf(cfg, D);
      if (cur?.t === 'visit' && D.seen[cur.at]) advance(state, ws, cfg, here, cur.done);
      else if (cur?.t === 'hunt' && D.n >= cur.total) advance(state, ws, cfg, here, cur.done);
      else if (cur?.t === 'fight' && D.beaten?.[cur.foe]) advance(state, ws, cfg, here, cur.done);
    },
    objectives(ws, viewer, clock) {
      const rows = spec.objectives(ws, viewer, clock), D = deepOf(ws), out = [];
      let last = '';
      for (const act of cfg.acts) {
        const idx = cfg.steps.map((s, i) => (s.act === act.id ? i : -1)).filter(i => i >= 0), end = Math.max(...idx);
        const done = D.i > end, mine = idx.includes(D.i);
        let text;
        if (done) text = `${act.name}: DONE`;
        else if (mine) {
          const st = cfg.steps[D.i], g = viewer && typeof viewer.x === 'number' ? goal(cfg, D) : null;
          text = `${act.name}: ${st.text}${progressText(st, D)}${g ? `  ${compass(viewer, g)} ${Math.max(1, Math.round(dist(viewer, g) / 600))} SCREENS` : ''}`;
        } else text = `${act.name}: AFTER ${last}`;
        out.push([text, done]);
        last = act.name;
      }
      return [...rows, ...out];
    },
  };
}





