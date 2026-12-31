// What there is to do in the Puppet City before anyone will fight you: in each district somebody is waiting, some of
// their neighbours are still hung up by their strings, and something of theirs is scattered through the streets.
// No drawing, no input.

import * as City from './puppetcity.js';

export const DOWN_TICKS = 55;
export const DISTRICTS = [
  { npc: 'WICKA THE LAMPLIGHTER', item: 'LAMP WICKS', ask: ['They strung my neighbours up over the street, and the lamps have gone dark.', 'Cut the hung ones down (hold E) and bring me five LAMP WICKS.'], thanks: ['Light again! The Hinge guards the gate. It will look at you now.'] },
  { npc: 'OLD PLANE THE CARPENTER', item: 'WOODEN HANDS', ask: ['The Long Mask takes hands. My whole street is out of them.', 'Cut my neighbours down and bring back five WOODEN HANDS.'], thanks: ['Good work, clever hands. Go and see the Long Mask at the gate.'] },
  { npc: 'CINDERWIFE BRANN', item: 'LIVE EMBERS', ask: ['My forges are cold and half the market is dangling.', 'Get them down, and carry five LIVE EMBERS back to me.'], thanks: ['That is a fire fit for scissors. The Old Marionette waits by the last gate.'] },
  { npc: 'THE USHER', item: 'TORN TICKETS', ask: ['No one walks into the Grand Theatre without a ticket.', 'Cut down my stagehands and find five TORN TICKETS.'], thanks: ['Your seat is ready. The doors of the Grand Theatre are open to you.'] },
];

// ---- each district's own thing to do ----

export const BELLS = [2, 0, 3, 1, 2]; // the tune the Usher's bells are rung in
export const KEEPERS = ['THE SOUP COOK', 'THE COAL PORTER', 'THE BELLOWS SMITH'];
export const GAMES = [
  { title: 'LIGHT ALL FIVE STREET LAMPS', ask: 'And light my five street lamps. Each one you touch turns its neighbours too.' },
  { title: 'CATCH THE RUNAWAY HEAD', ask: 'And my apprentice has lost their head. It hops. Chase it until it tires, then grab it.' },
  { title: 'TRADE ROUND THE MARKET', ask: 'And the market has stopped trading. Start with the Soup Cook and get it moving again.' },
  { title: 'RING THE CURTAIN BELLS IN TUNE', ask: 'And ring the curtain bells. Watch which light up, and ring them in that order.' },
];
// lamps start with some out, in a way that can always be put right
const lamps = () => { const l = [true, true, true, true, true]; for (const k of [1, 3, 4]) flip(l, k); return l; };
const flip = (l, k) => { for (const n of [k - 1, k, k + 1]) if (n >= 0 && n < 5) l[n] = !l[n]; };
const newGame = i => (i === 0 ? { lit: lamps() } : i === 1 ? { hop: 0, t: 0, caught: false } : i === 2 ? { has: 0 } : { n: 0 });
export const solved = (ws, i) => { const g = ws.tasks?.[i]?.g; return !!g && (i === 0 ? g.lit.every(Boolean) : i === 1 ? g.caught : i === 2 ? g.has === 3 : g.n === BELLS.length); };

/** E at the district's own thing; false if it is not one. */
function play(ws, player, i, k) {
  const g = ws.tasks[i].g;
  if (solved(ws, i)) return false;
  if (i === 0) {
    flip(g.lit, k);
    say(player, g.lit.every(Boolean) ? 'ALL FIVE LAMPS ARE LIT' : `LAMPS LIT: ${count(g.lit)} OF 5`);
  } else if (i === 1) {
    if (g.hop < 4) return false;
    g.caught = true;
    tell(player, 'THE RUNAWAY HEAD', 'All right, all right. Put me back on. Tell the Carpenter I only wanted to see the gate.');
  } else if (i === 2) {
    const trade = [
      ['Hot soup! But nobody has coal to buy it with. Take this bowl to the Porter before it goes cold.', 'Run along, the soup is cooling.'],
      ['Soup! I have not eaten since they strung me up. Here, a sack of coal. The Smith is waiting on it.', 'No soup, no coal. My back will not bend on an empty belly.'],
      ['Coal! Now the bellows breathe and the whole market can trade again.', 'These bellows want coal. Ask the Porter.'],
    ];
    if (g.has === k) { g.has++; tell(player, KEEPERS[k], trade[k][0]); }
    else tell(player, KEEPERS[k], g.has > k ? 'Good trading with you.' : trade[k][1]);
  } else {
    if (BELLS[g.n] === k) { g.n++; say(player, g.n === BELLS.length ? 'THE CURTAIN BELLS PLAY TRUE' : `RUNG TRUE: ${g.n} OF ${BELLS.length}`); }
    else { g.n = 0; say(player, 'A SOUR NOTE. WATCH THE BELLS AND START AGAIN'); }
    g.rung = [k, ws.clock];
  }
  return true;
}

/** Where the head is, or is hopping to. */
export const headAt = ws => City.TASKS[1].game[Math.min(4, ws.tasks?.[1]?.g.hop ?? 0)];

const spots = i => City.TASKS[i];
const fresh = (done, i) => ({ met: done, free: [0, 1, 2, 3].map(() => done), got: [0, 1, 2, 3, 4].map(() => done), done, g: newGame(i) });
export function fill(ws) {
  City.fill(ws);
  ws.tasks ??= [0, 1, 2, 3].map(i => fresh(!!ws.won || !!ws.gates[i], i));
  ws.tasks.forEach((t, i) => { t.g ??= newGame(i); });
}
/** The district whose people you are helping now: the first not finished (3 is the theatre's). */
export const current = ws => { const i = [0, 1, 2, 3].find(k => !ws.tasks?.[k]?.done && !(k < 3 && ws.gates?.[k])); return i ?? null; };
export const ready = (ws, i) => !!ws.tasks?.[i]?.done;
export const theatreShut = ws => !ws.tasks?.[3]?.done;
const count = l => l.filter(Boolean).length;

const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const say = (player, text) => { player.notice = text; player.noticeId++; };
const near = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) < r;

/** What E would do about the city's people from here, or null. */
export function target(ws, player) {
  if (!ws.tasks) return null;
  for (let i = 0; i < 4; i++) {
    const t = ws.tasks[i], s = spots(i);
    if (near(player, s.npc, 100)) return { npc: i, x: s.npc.x, y: s.npc.y };
    if (i < 3 ? ws.gates[i] : t.done) continue;
    const k = s.free.findIndex((q, n) => !t.free[n] && near(player, q, 90));
    if (k >= 0) return { hung: i, k, ...s.free[k] };
    const m = s.items.findIndex((q, n) => !t.got[n] && near(player, q, 80));
    if (m >= 0) return { item: i, k: m, ...s.items[m] };
    if (!solved(ws, i)) {
      if (i === 1) { const q = headAt(ws); if (ws.tasks[1].g.hop >= 4 && near(player, q, 90)) return { game: 1, k: 0, ...q }; }
      else { const n = s.game.findIndex(q => near(player, q, 80)); if (n >= 0) return { game: i, k: n, ...s.game[n] }; }
    }
  }
  return null;
}

export function use(ws, player) {
  const at = target(ws, player);
  if (!at) return false;
  if (at.game !== undefined) return play(ws, player, at.game, at.k);
  if (at.item !== undefined) {
    const t = ws.tasks[at.item];
    t.got[at.k] = true;
    say(player, `${DISTRICTS[at.item].item}: ${count(t.got)} OF 5`);
    return true;
  }
  if (at.npc !== undefined) {
    const i = at.npc, t = ws.tasks[i], d = DISTRICTS[i], earlier = [0, 1, 2].filter(k => k < i && !ws.gates[k]);
    if (t.done) tell(player, d.npc, ...d.thanks);
    else if (earlier.length) tell(player, d.npc, 'Not yet. The gates before this one are still shut.');
    else if (t.free.every(Boolean) && t.got.every(Boolean) && solved(ws, i)) { t.done = true; tell(player, d.npc, ...d.thanks); }
    else {
      tell(player, d.npc, ...(t.met ? [`Still to do: ${4 - count(t.free)} neighbours to cut down, ${5 - count(t.got)} ${d.item} to find.`, ...(solved(ws, i) ? [] : [GAMES[i].ask])] : [...d.ask, GAMES[i].ask]));
      t.met = true;
    }
    return true;
  }
  return true; // (a hung one: it takes a held E)
}

/** One tick: held E cuts somebody down. */
export function tick(ws, out) {
  fill(ws);
  const head = ws.tasks[1].g;
  if (head.t > 0) head.t--;
  else if (head.hop < 4 && ws.gates[0] && !ws.gates[1] && out.some(p => !p.gate && near(p, headAt(ws), 130))) { head.hop++; head.t = 30; }
  let holding = null;
  for (const p of out) {
    if (!p.keys?.e || p.gate || p.puppet) continue;
    const at = target(ws, p);
    if (at?.hung !== undefined) { holding = [p, at]; break; }
  }
  if (!holding) { ws.cutting = null; return; }
  const [p, at] = holding;
  ws.cutting = ws.cutting?.i === at.hung && ws.cutting.k === at.k ? { i: at.hung, k: at.k, t: ws.cutting.t + 1 } : { i: at.hung, k: at.k, t: 1 };
  if (ws.cutting.t < DOWN_TICKS) return;
  const t = ws.tasks[at.hung];
  t.free[at.k] = true;
  ws.cutting = null;
  say(p, `CUT DOWN: ${count(t.free)} OF 4`);
}

/** Where the arrow should point in the city. */
export function next(ws) {
  const i = current(ws), k = City.nextGuard(ws);
  if (i === null || (k !== null && k < i)) return k === null ? null : [City.GUARDS[k].x, City.GUARDS[k].y];
  const t = ws.tasks[i], s = spots(i);
  const left = [...s.free.filter((q, n) => !t.free[n]), ...s.items.filter((q, n) => !t.got[n])];
  if (!solved(ws, i)) left.push(i === 1 ? headAt(ws) : i === 2 ? s.game[t.g.has] : s.game[0]);
  const to = !t.met || !left.length ? s.npc : left[0];
  return [to.x, to.y];
}

export function objectives(ws) {
  const i = current(ws), k = City.nextGuard(ws), rows = [];
  if (k !== null && (i === null || k < i)) rows.push([`FACE ${City.GUARDS[k].name} AT ITS GATE`, false]);
  else if (i !== null) {
    const t = ws.tasks[i], d = DISTRICTS[i];
    rows.push([t.met ? `${City.NAMES[i]}: CUT THE HUNG DOWN ${count(t.free)}/4` : `${City.NAMES[i]}: FIND ${d.npc}`, t.free.every(Boolean)]);
    if (t.met) rows.push([`${d.item} ${count(t.got)}/5`, t.got.every(Boolean)], [GAMES[i].title, solved(ws, i)], [`THEN GO BACK TO ${d.npc}`, false]);
  }
  rows.push([`GATE PUPPETS BEATEN: ${[0, 1, 2].filter(n => ws.gates?.[n]).length}/3`, !City.gatesShut(ws)]);
  return rows;
}
