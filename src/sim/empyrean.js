// EMPYREAN (Empyrean.java), the FINAL world: built from what you did. Heaven lies to the north and hell to the south,
// and the line between them gives the light as much of the land as you helped. Read the records of help and review
// the records of harm (amending them if you like), then wake the Puppet Master on his great stage. Beating him beats
// the whole game and opens heaven. (The web game has no Weigher's scales.) No drawing, no input.

import { noise, nearest } from './smallplanet.js';
import { PLANETS } from './starchart.js';
import { shipPlace, inHull } from './primer.js';
import * as Boss from './puppet.js';
import * as Sky from './heaven.js';
import * as Story from './story.js';
import * as War from './war.js';
import { indoors, solidIn, doorAt, useDoor, roomAt } from './warrooms.js';
import { cityAt, CITIES, HALF, SIZE } from './warcity.js';

// the line is always at LINE (under the rocket); how far the land reaches above and below it comes from your deeds
const LINE = 15000, DEEP = 25000;
export const MW = 24000, MH = 30000;
export const WX = Boss.CURTAIN.x; // the great stage stands here
export const PAD = { x: 7000, y: LINE, down: LINE };
// the stage: its curtained back wall is solid, the boards in front of it are walked on
export const STAGE = { x0: WX - 560, x1: WX + 560, top: LINE - 640, lip: LINE - 90, front: LINE + 300 };
export const HEAVEN = { x: WX, y: LINE - 2600 }; // the gates
export const ATONE = 300;

// Deeds.LIST: only ever add to the end
export const DEEDS = [
  ['derma_tick', 'THE SKIN'],
  ['lethe_stranger', 'THE FORGETFUL ONE'], ['null_world', 'NULL'], ['pause_spider', 'THE PAUSE'], ['gambit_king', 'THE BLACK KING'],
  ['circuit_root', 'ROOT'], ['hollow_souls', 'THE CANDLE SOULS'],
  ['lethe_bird', 'THE BONE BIRD'],
];
export const NONE = 0, HELPED = 1, HURT = 2;
const N = DEEDS.length;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const all = (list, ...lines) => { for (const p of list) tell(p, ...lines); };

function readDeeds(state, ws) {
  if (ws.won) return;
  ws.deed = DEEDS.map(([id]) => (state.deeds?.[id] === 'helped' ? HELPED : state.deeds?.[id] === 'hurt' ? HURT : NONE));
  const h = ws.deed.filter(d => d === HELPED).length, b = ws.deed.filter(d => d === HURT).length;
  ws.share = 0.42 + 0.16 * (h + b === 0 ? 0.5 : h / (h + b)); // how much of the land is light
}

export const top = ws => LINE - DEEP * ws.share;
export const bottom = ws => top(ws) + DEEP;
export const edge = x => LINE + Math.sin(x / 1400) * 500 + (noise(x / 900, 0.5, 601) - 0.5) * 600;
export const heaven = (ws, x, y) => y < edge(x) || (ws.won && ws.after >= 1);
export const unatoned = ws => ws.deed.filter((d, i) => d === HURT && !ws.atoned[i]).length;
export const unread = ws => ws.deed.filter((d, i) => d === HELPED && !ws.met[i]).length;
export const unfaced = ws => ws.deed.filter((d, i) => d === HURT && !ws.faced[i]).length;
/** The stage stays shut until the war is won: he is the last soldier of the side that lost. */
export const locked = ws => !War.won(ws);
/** No fire vents, pillars or trees here: the cities, and the ground they fight over. */
export const cleared = (x, y) => !!cityAt(x, y, 150) || (Math.abs(x - CITIES.up.x) < 620 && y > 13000 && y < 17000) || (Math.abs(x - 7420) < 230 && Math.abs(y - edge(x)) < 330) || (x > 7700 && x < 12000 && y > 13000 && y < 17000 && Math.abs(y - edge(x)) < 520);
const nearStage = (x, y) => Math.abs(x - WX) < 750 && Math.abs(y - LINE) < 800;

const mod = (a, n) => ((a % n) + n) % n;
/** Where each engraved record stands: help in the light, harm in the fire. */
export function spot(ws, i) {
  const up = ws.deed[i] === HELPED || ws.atoned[i];
  const x = 2600 + mod(i * 5300 + 1800, 12400), base = edge(x);
  let y = up ? base - 900 - (i % 3) * 1100 : base + 900 + (i % 3) * 1100;
  y = Math.max(top(ws) + 900, Math.min(bottom(ws) - 900, y));
  const town = cityAt(x, y, 120); // nor inside a city's walls: it stands to the west of them
  if (town) return [CITIES.up.x - HALF * SIZE - 260 - i * 60, y];
  const ship = ws.ship; // a record under the parked ship could never be reached: it stands clear of the hull instead
  if (ship && x > ship.x0 - 100 && x < ship.x1 + 100 && y > ship.y0 - 100 && y < ship.y1 + 100) return [x, up ? ship.y0 - 150 : ship.y1 + 150];
  return [x, y];
}

/** The ground the parked ship covers. */
function shipBox(state) {
  const place = shipPlace(state), box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (let y = LINE - 4000; y <= LINE + 4000; y += 40) {
    for (let x = PAD.x - 6000; x <= PAD.x + 6000; x += 40) {
      if (!inHull(state, place, x, y)) continue;
      Object.assign(box, { x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), y0: Math.min(box.y0, y), y1: Math.max(box.y1, y) });
    }
  }
  return box.x0 < box.x1 ? box : null;
}

/** How high a fire vent is burning, 0 to 1. */
export const vent = (h, clock) => Math.max(0, Math.sin(clock * 0.02 + h * 30));

function solid(ws, x, y, player) {
  if (indoors(x)) return solidIn(x, y);
  if (player?.puppet && Boss.walled(x, y, ws)) return true;
  if (x < 40 || y < top(ws) + 40 || x > MW - 40 || y > bottom(ws) - 40) return true;
  if (War.solid(ws, x, y)) return true;
  return x > STAGE.x0 && x < STAGE.x1 && y > STAGE.top && y < STAGE.lip; // the back of the stage
}

function sendBack(player, why) {
  if (player.hover?.on) return;
  const [x, y] = player.safe;
  Object.assign(player, { x, y, frozen: 20 });
  player.zapped = (player.zapped ?? 0) + 1;
  say(player, why);
}

/** What E would do here. */
function inReach(ws, player) {
  const list = [];
  const add = (x, y, reach, what) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d <= reach) list.push({ ...what, d, x, y });
  };
  for (let i = 0; i < N; i++) {
    if (ws.deed[i] === NONE) continue;
    const [x, y] = spot(ws, i);
    if (ws.deed[i] === HELPED) { if (!ws.met[i]) add(x, y, 130, { record: i }); }
    else if (!ws.faced[i]) add(x, y, 130, { record: i });
    else if (!ws.atoned[i]) add(x, y, 140, { amend: i });
  }
  return list.sort((a, b) => a.d - b.d)[0] ?? null;
}

/** He is beaten: the whole game is, too. Light floods down, and you are lifted to heaven's gates. */
function finish(state, ws, out) {
  const side = ws.war?.side;
  Object.assign(ws, { won: true, after: 0, wonT: 0, beatenOnce: true });
  for (const name of PLANETS) if (!state.progress.done.includes(name)) state.progress.done.push(name);
  state.progress.beaten = true;
  for (const p of out) {
    Object.assign(p, { x: HEAVEN.x, y: HEAVEN.y + 170, safe: [HEAVEN.x, HEAVEN.y + 170], frozen: 60 });
    say(p, 'YOU BEAT THE GAME');
    if (side) tell(p, ...(p.talk?.lines ?? []), side === 'up' ? 'The fire goes out, field by field, and the light runs down to fill it. Aurelia rings every bell it has.' : 'Cinderhold roars. The gold gates of heaven are thrown down, and the chair above them is empty. It is yours: you won it.',
      'UNMAPPED+ is open too: press U. Freeze one of every item and every living thing, on every world, into the Ark.');
    else tell(p, ...(p.talk?.lines ?? []), 'The fire goes out, field by field, and the light runs down to fill it.',
      'Gold gates stand open in front of you. This is heaven.',
      'Below the gates lie his mask and hat, and beside them a pair of wings. Take one. Which you take is how your story ends.',
      'UNMAPPED+ is open too: press U. Freeze one of every item and every living thing, on every world, into the Ark.');
  }
  if (side && out[0] && !ws.took) { // the side you fought for is your ending
    out[0].choice = { id: side === 'up' ? 'take_wings' : 'take_mask' };
    const words = out[0].talk?.lines ?? [];
    Story.takeChoose(state, ws, out[0], 0);
    tell(out[0], ...words, ...out[0].talk.lines);
  }
}

export const empyrean = {
  name: 'Empyrean',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create(state) {
    const none = () => DEEDS.map(() => false);
    const ws = {
      deed: DEEDS.map(() => NONE), share: 0.5, met: none(), faced: none(), atoned: none(),
      won: false, after: 0, wonT: 0, atoneT: 0, atoneWho: -1, clock: 0,
    };
    readDeeds(state, ws);
    return ws;
  },
  solid,

  command(state, ws, player, c) {
    if (c.type === 'choose') return War.choose(state, ws, player, c.k) || Story.takeChoose(state, ws, player, c.k);
    if (c.type === 'miniDone' && player.mini?.id === 'bug' && player.puppet) { // the Bug's desktop, remembered
      player.mini = { n: player.mini.n, id: null };
      Boss.bugDone(ws, player, !!c.won, Object.values(state.players).filter(p => p.area === 'planet'));
      return true;
    }
    if (c.type !== 'miniDone' || player.mini?.id !== 'chess') return false; // the chess in the Puppet Master's memory
    player.mini = { n: player.mini.n, id: null };
    Boss.duelDone(ws, player, c.won === 1 ? 1 : c.won === 2 ? 2 : -1, Object.values(state.players).filter(p => p.area === 'planet'));
    return true;
  },

  arrive(state, ws, player) {
    delete player.puppet; // landing anew: the fight (if any) starts from the curtain
    if (player.mini?.id === 'chess') player.mini = { n: player.mini.n, id: null };
    if (Boss.beaten(ws)) ws.beatenOnce = true;
    if (ws.won && !ws.beatenOnce) Object.assign(ws, { won: false, after: 0 }); // saved back when the scales won it
    readDeeds(state, ws);
    ws.ship = shipBox(state);
    player.safe = [PAD.x + 60, PAD.y - 24];
    const h = ws.deed.filter(d => d === HELPED).length, b = ws.deed.filter(d => d === HURT).length;
    if (ws.won) return tell(player, 'HEAVEN. The fire is out for good.', 'North of the great stage the gates stand open, and Pip is waiting there. There is still plenty to see.');
    if (ws.war?.side) return tell(player, 'EMPYREAN. The war is where you left it.');
    tell(player, 'EMPYREAN. Above you, gold light and soft white ground. Below, fire. The line between them runs right under your rocket, and two armies are fighting over it.',
      'North-east stands AURELIA, the city of light. South-east stands CINDERHOLD, the city of fire. A herald of each is waiting for you just east of here.',
      h + b === 0 ? 'Far to the east stands a great stage, its curtain shut.'
        : `${h} records of help are set in the light; ${b} records of harm are set in the fire. Far to the east stands a great stage, shut.`);
  },

  walked(state, ws, player) {
    if (indoors(player.x)) return;
    player.safe ??= [PAD.x + 60, PAD.y - 24];
    if (Boss.fighting(ws) && player.puppet) return;
    if (!heaven(ws, player.x, player.y)) {
      if (!ws.won) { // fire vents in hell
        const v = nearest(700, 611, 0.4, player.x, player.y);
        if (v && v[3] < 60 && vent(v[2], ws.clock) > 0.6 && Math.hypot(v[0] - PAD.x, v[1] - PAD.y) > 500 && !nearStage(v[0], v[1]) && !cleared(v[0], v[1])) ws.war?.side ? War.hurt(ws, player, edge) : sendBack(player, 'THE FIRE TAKES YOU BACK');
      }
    } else if (Math.hypot(player.x - player.safe[0], player.y - player.safe[1]) > 500) player.safe = [Math.round(player.x), Math.round(player.y)];
  },

  tick(state, ws, out) {
    if (!out.length) return;
    ws.clock++;
    Boss.puppetTick(state, ws, out);
    if (Boss.beaten(ws) && ws.encore) { // beaten again: what you took lies there to be chosen once more
      ws.encore = false;
      ws.encored = true; // the encore row of the notepad is done
      delete ws.took;
      delete state.progress.took;
      for (const p of Object.values(state.players)) p.worn = false;
      for (const p of out) say(p, 'HIS MASK AND THE WINGS LIE BY THE GATES AGAIN');
    }
    if (Boss.beaten(ws) && !ws.won) finish(state, ws, out); // once his death has played out
    if (ws.won) {
      if (Sky.open(ws)) Sky.tick(state, ws, out);
      ws.wonT = (ws.wonT ?? 0) + 1;
      if (ws.after < 1) ws.after = Math.min(1, ws.after + 0.004);
      return;
    }
    if (!Boss.fighting(ws)) War.tick(state, ws, out.filter(p => !p.puppet && !indoors(p.x)), edge, (x, y) => solid(ws, x, y));
    // amending a record: hold E beside it
    let amending = null;
    for (const p of out) {
      if (!p.keys?.e) continue;
      const t = inReach(ws, p);
      if (t?.amend !== undefined && (ws.atoneWho < 0 || ws.atoneWho === t.amend)) { amending = [p, t.amend]; break; }
    }
    if (amending) {
      const [p, i] = amending;
      if (ws.atoneWho !== i) { ws.atoneWho = i; ws.atoneT = 0; say(p, 'I WILL MAKE THIS RIGHT.'); }
      if (++ws.atoneT >= ATONE) {
        ws.atoned[i] = true;
        ws.atoneWho = -1;
        say(p, 'MADE RIGHT');
        tell(p, `The ash-dark record for ${DEEDS[i][1]} changes to gold.`);
      }
    } else if (ws.atoneWho >= 0) {
      ws.atoneT = Math.max(0, ws.atoneT - 3);
      if (ws.atoneT === 0) ws.atoneWho = -1;
    }
  },

  target(state, ws, player) {
    if (indoors(player.x)) return doorAt(player);
    return Boss.puppetTarget(ws, player) ?? (Sky.open(ws) ? Story.takeTarget(ws, player) ?? Sky.target(ws, player, DEEDS) : War.target(ws, player, edge) ?? doorAt(player) ?? inReach(ws, player));
  },

  use(state, ws, player) {
    if (indoors(player.x)) return void useDoor(player);
    const out = Object.values(state.players).filter(p => p.area === 'planet');
    if (Boss.puppetTarget(ws, player)?.curtain && !ws.won && locked(ws)) {
      return tell(player, 'THE GREAT STAGE is shut.', ws.war?.side ? 'Somebody behind the curtain is waiting to see who wins the war.' : 'Behind the curtain somebody is laughing. Nothing here opens until the war is over, and the war needs you to pick a side.');
    }
    if (Boss.puppetUse(state, ws, player, out)) return;
    if (Sky.open(ws)) return void (Story.takeUse(state, ws, player) || Sky.use(state, ws, player, DEEDS));
    if (War.use(ws, player, edge) || useDoor(player)) return;
    const t = inReach(ws, player);
    if (t?.record === undefined) return;
    const i = t.record, name = DEEDS[i][1];
    if (ws.deed[i] === HELPED) {
      ws.met[i] = true;
      say(player, 'A RECORD OF HELP');
      tell(player, `The record for ${name} brightens.`);
    } else {
      ws.faced[i] = true;
      tell(player, `The record for ${name} is marked in ash.`, 'If you want to make amends, stay by the marker and hold E.');
    }
  },

  /** The next thing to walk to, for the arrow. */
  next(ws, from) {
    if (Boss.fighting(ws)) return null;
    if (ws.won) return !ws.took ? [(Story.TAKES.mask[0] + Story.TAKES.wings[0]) / 2, Story.TAKES.mask[1]] : !ws.sky?.pip ? Sky.PIP : null;
    return War.next(ws, edge, from) ?? [Boss.CURTAIN.x, Boss.CURTAIN.y];
  },


  // the feathers' wings, in heaven, until you have taken one thing or the other from him (then see sim/worn.js)
  wings: ws => ws.won && !ws.took && Sky.winged(ws) && !Boss.fighting(ws),

  objectives(ws) {
    if (ws.won && !Boss.fighting(ws)) {
      return [ws.took ? [ws.took === 'mask' ? 'YOUR ENDING: THE EVIL GOD' : 'YOUR ENDING: THE GOOD GOD', true, true] : ['BY THE GATES: TAKE HIS MASK AND HAT, OR THE WINGS', false], ...Sky.objectives(ws, DEEDS)];
    }
    const h = unread(ws), b = unfaced(ws), left = unatoned(ws);
    return [
      ...War.objectives(ws),
      [Boss.beaten(ws) ? 'THE PUPPET MASTER: DEFEATED. YOU BEAT THE GAME'
        : locked(ws) ? 'THEN: THE GREAT STAGE (EAST)' : 'THE LAST SOLDIER: THE GREAT STAGE (EAST), PRESS E', Boss.beaten(ws)],
      [h === 0 ? 'RECORDS OF HELP: READ' : `READ THE RECORDS OF HELP (${h} LEFT)`, h === 0, true],
      [b === 0 ? 'RECORDS OF HARM: REVIEWED' : `REVIEW THE RECORDS OF HARM (${b} LEFT)`, b === 0, true],
      [left === 0 ? 'NOTHING LEFT UNAMENDED' : `AMEND THE RECORDS (HOLD E): ${left} LEFT`, left === 0, true],
    ];
  },

  // (the game's other songs here are mp3s)
  music: (ws, player) => (Boss.fighting(ws) ? (ws.puppet.dying !== undefined ? 'puppet_dying' : 'puppet') : ws.won ? 'empyrean_dawn' // one song to each quarter of the world
    : ['empyrean_dawn', 'atmospheric_piano', 'mellow_atmosphere', 'horizon'][player ? (player.x >= MW / 2 ? 1 : 0) + (player.y >= MH / 2 ? 2 : 0) : 0]),
};
