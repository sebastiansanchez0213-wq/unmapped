// Everything else there is: whatever the planet's picture draws as a thing of its own (client/apart.js) can be aimed at,
// knocked, hooked and broken by your powers. The screen sends up what it sees; where a thing has been put is kept in
// state.moved, the same as the mask's strings use, and it finds its way back after a while.

import { below, inRing, RING } from './works.js';

// In the sewer the shots, puffs and Stillers are drawn as things too, and are soon gone: only what is built there counts.
const gone = (landed, id, y) => landed === 'Stormloom' && (below(y) || inRing(RING.x, y)) && !/^(reactor|gen\d|ladder\d|console)$/.test(id);
/** What a story or a journey needs: it feels every blow and can be knocked about, but it is never broken away. */
const ESSENTIAL = new RegExp('^(pip|sparkbot|friend|person|pacemaker|valve|the spire|stone|core|echo|kin|hushed|shrine|candle|bone|scrap|bell|mask|world star|record|great stage|gates|time switch|time ghost|clock|landmark|ruin|ray hall|exchange sign|terminal|jump pad|memory pad|tool|hoard|crate|flag|ring|cube|sign|reactor|gen\\d|ladder\\d|console|nimbus|dock|post|oddity|node|pickup|dropped|stall|house|city|lot|washing|street lamp|remains|listener|wrangler|shok|gambit .*(king|queen|map|knight|rook|bishop|table|chest|beacon|stable|cathedral|mansion|castle|board|guard|bell))\\b', 'i');
const BACK = 1200, GONE = 1800, LIFE = 12; // ticks a moved thing stays put; ticks a broken one is away; what it takes to break

/** [[id, footX, footY, width, height], ...] as seen on screen. */
export function register(state, things) {
  if (!Array.isArray(things) || !state.landed) return;
  const reg = (((state.things ??= {})[state.landed]) ??= {}), moved = state.moved?.[state.landed] ?? {};
  for (const [id, fx, fy, w, h] of things.slice(0, 160)) {
    if (typeof id !== 'string' || id === 'rocket' || ![fx, fy, w, h].every(Number.isFinite)) continue;
    if (gone(state.landed, id, fy)) { delete reg[id]; continue; }
    if (moved[id] && reg[id]) continue; // (what is seen then is where it was put)
    const old = reg[id];
    reg[id] = { x: fx, y: fy, w, h, pts: old?.pts, most: old?.most };
  }
  const keys = Object.keys(reg);
  for (let i = 0; i < keys.length - 500; i++) delete reg[keys[i]];
}

/** Adds them to the list of what can be hit, leaving out any that a creature in the list already stands for. */
export function addProps(state, list) {
  const reg = state.things?.[state.landed];
  if (!reg) return list;
  const near = Object.values(state.players).filter(p => p.area === 'planet'), real = list.slice();
  for (const [id, o] of Object.entries(reg)) {
    const m = state.moved?.[state.landed]?.[id];
    const x = m ? m.fx + m.dx : o.x, y = m ? m.fy + m.dy : o.y;
    if (gone(state.landed, id, o.y)) continue;
    if (!near.some(p => Math.hypot(p.x - x, p.y - y) < 900) || real.some(t => Math.hypot(t.x - x, t.y - y) < 46)) continue;
    const big = o.w > 180 || o.h > 230; // a thing the size of a house: it feels the blow, but stays where it is
    const hides = state.hidden?.[state.landed]?.find(s => s.on === id && !s.open); // something is behind this one
    const put = (px, py) => {
      if (hides) hides.open = true; (((state.moved ??= {})[state.landed]) ??= {})[id] = { fx: o.x, fy: o.y, dx: Math.round(px - o.x), dy: Math.round(py - o.y), until: state.tick + BACK }; };
    list.push({
      x, y, r: Math.min(60, Math.max(12, Math.min(o.w, o.h) / 2)), key: 'p:' + id, tame: true, prop: true,
      hp: ESSENTIAL.test(id) ? LIFE : LIFE - (o.pts ?? 0), max: LIFE,
      pull: big ? undefined : put,
      push: big ? undefined : (dx, dy) => { const now = state.moved?.[state.landed]?.[id]; put((now ? now.fx + now.dx : o.x) + dx * 0.6, (now ? now.fy + now.dy : o.y) + dy * 0.6); },
      hit: (p, out, dmg) => {
        if (hides && ++hides.hits >= 3) hides.open = true;
        if (big || ESSENTIAL.test(id)) return; // (it shakes, and stays)
        o.pts = (o.pts ?? 0) + dmg;
        if (o.pts < LIFE) return;
        o.pts = 0;
        put(o.x, o.y - 99999); // broken: it is back in half a minute
        state.moved[state.landed][id].until = state.tick + GONE;
      },
    });
  }
  return list;
}

/** Once a tick: what was moved goes home in its time. */
export function propsTick(state) {
  if (state.tick % 20) return;
  const moved = state.moved?.[state.landed];
  if (moved) for (const [id, m] of Object.entries(moved)) if (m.until !== undefined && state.tick >= m.until) delete moved[id];
}