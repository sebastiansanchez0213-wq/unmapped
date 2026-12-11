// Soulreach has gone dark. Warden Ysol, in the lamp ward by the Ashwright, asks you to relight the city's five soul
// braziers and then come back. Nothing here can hurt you.

const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };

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
  };
  return places;
}

export function ensure(ws) {
  ws.sr ??= { met: false, lit: [false, false, false, false, false], paid: false };
  return ws.sr;
}

const litCount = sr => sr.lit.filter(Boolean).length;

/** What E would do here: talk to the warden, or relight a brazier. */
export function reach(ws, player, P) {
  const sr = ensure(ws);
  const near = (x, y, r) => Math.hypot(player.x - x, player.y - y) < r;
  if (near(P.warden[0], P.warden[1], 90)) return { what: 'sr', act: 'warden', x: P.warden[0], y: P.warden[1] };
  const b = P.braziers.findIndex(([x, y], i) => !sr.lit[i] && near(x, y, 100));
  if (b >= 0 && sr.met) return { what: 'sr', act: 'light', i: b, x: P.braziers[b][0], y: P.braziers[b][1] };
  return null;
}

/** `pay(coins)` hands the player money for the Ashwright. */
export function use(ws, player, t, pay) {
  const sr = ensure(ws);
  if (t.act === 'light') {
    sr.lit[t.i] = true;
    pay(3);
    say(player, `THE BRAZIER ROARS UP (${litCount(sr)}/5)  +3 COINS`);
  } else if (!sr.met) {
    sr.met = true;
    tell(player, 'WARDEN YSOL: A traveller! Good. Our five soul braziers have gone cold and the city is dim.',
      'Walk up to each one and press E to light it. Your map shows where they are. Then come back to me.');
  } else if (litCount(sr) === 5 && !sr.paid) {
    sr.paid = true;
    pay(40);
    tell(player, 'WARDEN YSOL: I can see every street from here.', 'Forty coins, which is all we have, and the thanks of the whole city, which is worth less but lasts longer.');
  } else if (sr.paid) {
    tell(player, 'WARDEN YSOL: Still burning. Stay as long as you like.');
  } else {
    tell(player, `WARDEN YSOL: Braziers ${litCount(sr)} of 5. Your map shows the cold ones.`);
  }
}

/** The notepad's Soulreach lines (all extra: they never keep your ship on the ground). */
export function rows(ws, where) {
  const sr = ws.sr;
  if (!sr?.met) return [[`EXTRA: SOULREACH NEEDS HELP: TALK TO WARDEN YSOL${where}`, false, true]];
  return [
    [`EXTRA: RELIGHT THE SOUL BRAZIERS (${litCount(sr)}/5)`, litCount(sr) === 5, true],
    ['EXTRA: REPORT BACK TO THE WARDEN', sr.paid, true],
  ];
}