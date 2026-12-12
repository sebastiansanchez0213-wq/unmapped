// THE FOLK of Midden, Derma and Lethe (web only): a people on each world who talk, trade and need things, their two
// villages, wildlife, things lying about to pick up, crack open or break, and six sights to use. None of it is needed
// to leave a world. No drawing, no input. Scattered things follow from fixed numbers; only what has changed is kept, in
// ws.folk, which is made when first needed (so older saves get it too).

import { spot, hash } from './smallplanet.js';
import { shipKeep } from './shipzone.js';
import { ask } from './choice.js';
import { PLACES, inVillage } from './villages.js';

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---- the peoples ----

const life = (name, shape, colour, move, pettable = false) => ({ name, shape, colour, move, pettable });
const sight = (name, text, does = null) => ({ name, text, does });

export const FOLK = {
  Midden: {
    people: 'SIFTER', coin: 'CAPS', part: 'COG WHEEL', villages: ['LIDTOWN', 'KETTLE ROW'], light: 'LANTERN CAN',
    greet: 'Somebody lives in all this. A signpost by the ship points the way to LIDTOWN.',
    wares: [{ id: 'mask', name: 'FILTER MASK', price: 20, about: 'The stink creeps up half as fast.' }, { id: 'boots', name: 'TIN STILTS', price: 25, about: 'You walk faster out here.' }],
    names: [['TINKER BRISKET', 'MOTHER RIVET', 'OLD SPOKE', 'PELLET THE TRADER'], ['AUNTIE LADLE', 'GRUB', 'THE LAMPWARDEN', 'SOOT']],
    talk: [
      ['We do not call it rubbish. We call it not yet used.', 'The mountains move when the big pile settles. Learn the passes.', 'My grandmother lived in a washing machine. Round door. Very smart.'],
      ['Never sit still on the wet stuff.', 'The fans were ours once. We forgot which way the handles go.', 'If the fog smells sweet, walk the other way.'],
      ['I have counted every spoon on this heap. Then it rained spoons.', 'Gulls here are mostly can. Do not feed them a can.', 'South west of here is Kettle Row. They think they are better than us.'],
      ['Lidtown people! All lids, no pots.', 'We keep the lamps. Somebody has to.', 'The crabs will love you if you are gentle.'],
    ],
    riddle: { ask: 'SOOT: What gets bigger the more you take from it?', options: ['A HOLE', 'A HEAP'], right: 0 },
    errand: 'My press is dead for want of cog wheels. Five of them. They are scattered all over the heap.',
    child: { name: 'NIB', plea: 'My Nib went off after a shiny thing, far to the north east. Please, bring Nib home.', found: 'NIB: I found a really good spoon! ...Are we going home?' },
    lights: 'Our three lantern cans have gone out. Light them for us, would you?',
    beasts: [life('CAN GULL', 'fly', [196, 200, 190], 'fly'), life('TRASH CRAB', 'scuttle', [190, 120, 60], 'crawl', true), life('TIN HOPPER', 'hop', [150, 170, 110], 'flee'), life('SLUDGE SLUG', 'snail', [120, 160, 70], 'crawl', true)],
    caches: 'A SEALED PAINT TIN', heap: 'A JUNK HEAP',
    sights: [
      sight('THE GREAT HEAD', 'A statue\'s head the size of a house, lying on one ear. It looks pleased to have a rest.'),
      sight('THE UPSIDE-DOWN BUS', 'Every seat is still bolted in, above you. Something rattles down from one.', 'coins'),
      sight('MOUNT ONE SHOE', 'Thousands of shoes, and not a single pair among them.'),
      sight('THE KEYLESS PIANO', 'Nine keys still work. You play all nine. A gull applauds, or coughs.', 'tune'),
      sight('THE LAST HORSE', 'A carousel horse, bright paint under the grime. You climb on, and for a moment the heap goes round.', 'spin'),
      sight('SHRINE OF REMOTES', 'Hundreds of remote controls, stacked with great care. You press one. Far off, something beeps.', 'tune'),
    ],
  },
  Derma: {
    people: 'PORELING', coin: 'SALT', part: 'HAIR SEED', villages: ['FOLLICLE', 'THE HEEL'], light: 'OIL LAMP',
    greet: 'Little domes, and smoke: somebody lives on the skin. A signpost by the ship points to FOLLICLE.',
    wares: [{ id: 'hide', name: 'PADDED HIDE', price: 25, about: 'Two more bites before they have you.' }, { id: 'soles', name: 'SPRING SOLES', price: 20, about: 'You walk faster out here.' }],
    names: [['ELDER SEBUM', 'MA DIMPLE', 'WHORLA', 'CRUMB THE TRADER'], ['CALLUS', 'LITTLE-BIG PEEL', 'THE LAMP KEEPER', 'GNARL']],
    talk: [
      ['The ground is kind if you are. Stamp, and it remembers.', 'When the four hunt, we hold very still and think of nothing.', 'Our houses are warm because the floor is.'],
      ['The spine one: only its tail is soft.', 'The one that stares cannot bear to be stared at. It moves when you look away.', 'The listener hears feet. Stand, and it comes up to look.'],
      ['We farm the fine hairs. It is slow work and very good blankets.', 'North of the navel the skin is thin. Walk lightly.', 'Out at the Heel everything is tough, the people too.'],
      ['Follicle folk? Soft. All of them.', 'The leaper is only brave on its feet.', 'I have never seen the edge of the skin. Nobody has.'],
    ],
    riddle: { ask: 'GNARL: What has a head, a root, and is never watered?', options: ['A HAIR', 'A WEED'], right: 0 },
    errand: 'The planting season is here and our seed pouch is empty. Five hair seeds, if your legs are long enough.',
    child: { name: 'TIP', plea: 'Tip went exploring to the far north west, where the four hunt. Please, bring Tip home.', found: 'TIP: I was holding really still. I was VERY good at it. Can we go?' },
    lights: 'Our three oil lamps are out, and the four like the dark. Light them for us?',
    beasts: [life('SKIN MOTH', 'fly', [236, 190, 170], 'fly'), life('PORE WORM', 'worm', [210, 120, 130], 'crawl'), life('DUST MITE', 'scuttle', [216, 190, 150], 'crawl', true), life('FUZZ HOPPER', 'hop', [200, 150, 120], 'flee', true)],
    caches: 'A SWOLLEN POUCH', heap: 'A CRUST OF SCAB',
    sights: [
      sight('THE FALLEN EYELASH', 'It arches over you like a bridge. The Porelings have carved handholds in it.'),
      sight('THE BOUNCING BLISTER', 'Tight, round and full. You step on it, and it throws you.', 'bounce'),
      sight('THE SWEAT SPRING', 'Warm salt water wells up from a deep pore. You wash. Everything stops hurting.', 'heal'),
      sight('THE OLD SPLINTER', 'A plank the size of a tower, half under. Salt has crusted all round it.', 'coins'),
      sight('THE TICKLE PATCH', 'You brush it with your boot. The whole plain shudders, and somewhere very far away: a giggle.', 'spin'),
      sight('THE DRUM MEMBRANE', 'A tight round window in the ground. You tap out a rhythm and something taps it back.', 'tune'),
    ],
  },
  Lethe: {
    people: 'KEEPER', coin: 'MARBLES', part: 'MUSIC BOX PIN', villages: ['THE LAST PARLOUR', 'STILLHOUSE'], light: 'WINDOW CANDLE',
    greet: 'Lit windows that stay where they are. Somebody lives here, and remembers it. A signpost by the ship shows the way.',
    wares: [{ id: 'wick', name: 'LONG WICK', price: 20, about: 'A name you carry stays twice as long.' }, { id: 'slippers', name: 'QUIET SLIPPERS', price: 25, about: 'You walk faster out here.' }],
    names: [['MRS TALLOW', 'THE WIDOW FERN', 'OLD AMBROSE', 'BUTTONS THE TRADER'], ['SISTER VESPER', 'MR HALF', 'THE LAMPLIGHTER', 'THE ASKER']],
    talk: [
      ['I write my name on my sleeve each morning. Today it is spelled right.', 'We never all sleep at once. Somebody has to watch the house.', 'Sit. You look like somebody who was just about to remember something.'],
      ['Do not trust a path you have turned your back on.', 'The candles you light out there help us too.', 'I had a husband. I am nearly sure it was a husband.'],
      ['The ground by Stillhouse has not changed in years. We take turns looking at it.', 'The bone bird knows where the names go.', 'A kind thing said twice is harder to lose.'],
      ['The Parlour keeps talking. We keep quiet. Quiet things last.', 'Look at me while you speak, or I may be somebody else.', 'Marbles hold. Nobody knows why.'],
    ],
    riddle: { ask: 'THE ASKER: What can you keep only after you have given it away?', options: ['YOUR WORD', 'YOUR HAT'], right: 0 },
    errand: 'My music box plays nothing now. It has lost five pins, out where nobody is looking.',
    child: { name: 'WEND', plea: 'Little Wend walked off to the far north east and we keep forgetting to be worried. Please, bring Wend home.', found: 'WEND: Is it supper? I forgot which way supper was.' },
    lights: 'Three of our window candles have gone out. Would you light them, before we forget those rooms?',
    beasts: [life('PALE MOTH', 'fly', [240, 232, 226], 'fly'), life('VELVET HARE', 'hop', [170, 50, 66], 'flee'), life('WICK SNAIL', 'snail', [244, 214, 150], 'crawl', true), life('QUIET DEER', 'beast', [214, 196, 190], 'crawl', true)],
    caches: 'A HATBOX', heap: 'A DUSTSHEET OVER SOMETHING',
    sights: [
      sight('THE DOOR ALONE', 'A front door, standing by itself. You knock. After a while, someone knocks back.', 'tune'),
      sight('THE PIANO PLAYING', 'It plays the first half of a song, very well, and stops where it always stops.', 'tune'),
      sight('THE LAID TABLE', 'A birthday tea, candles ready. The chairs are pushed back as if everyone just stood up.', 'coins'),
      sight('THE ONE SWING', 'You sit. It goes higher than you meant to let it, and you are not afraid.', 'spin'),
      sight('THE LONG CLOCK', 'It runs seven minutes fast. You feel, for no reason, that this is correct.'),
      sight('THE WARM BED', 'Somebody has turned the covers down. You lie back for one moment.', 'heal'),
    ],
  },
};

// ---- state ----

const NEED = 5, FOLLOW = 900;
const fresh = world => ({
  coins: 0, parts: 0, gone: {}, seen: {}, owned: {}, pets: {}, gifted: {}, hits: {}, said: {}, lamps: [false, false, false],
  errand: 0, lamp: 0, riddle: 0, kid: { s: 0, x: PLACES[world].child.x, y: PLACES[world].child.y, who: 0 },
});
export const folkOf = (name, ws) => (ws.folk ??= fresh(name));

/** How many of the four things asked of you are done. */
export const helped = f => (f.errand === 2 ? 1 : 0) + (f.kid.s === 2 ? 1 : 0) + (f.riddle === 1 ? 1 : 0) + (f.lamp === 2 ? 1 : 0);

// ---- the villages ----

const HOUSES = [[-300, -150], [-40, -250], [250, -170], [-310, 150], [300, 140]];
// Midden's Sifters are aliens that live in great hive-pods, so there are more of them, and they are wide
const POD_HOUSES = [[-300, -150], [-40, -260], [250, -170], [-310, 150], [300, 140], [-440, -10], [440, -20], [-190, -350], [150, -380], [-150, 320], [130, 310], [370, 290], [-420, 300], [0, 60]];
export const houseHalf = name => (name === 'Midden' ? 105 : 70);
export const houses = name => PLACES[name].villages.flatMap((v, n) => (name === 'Midden' ? POD_HOUSES : HOUSES).map(([dx, dy], k) => ({ x: v.x + dx, y: v.y + dy, village: n, k })));
export const lamps = name => [[-180, 40], [20, -120], [190, 30]].map(([dx, dy]) => ({ x: PLACES[name].villages[1].x + dx, y: PLACES[name].villages[1].y + dy }));
/** The signpost by the ship. */
export const signpost = name => {
  const pad = { Midden: [12330, 9560], Derma: [12330, 8960], Lethe: [12330, 9560] }[name];
  return { x: pad[0], y: pad[1] };
};

const STAND = [[-130, -40], [120, -60], [-90, 130], [150, 100]];
// who does what: village 0 has the errand (0), the parent (1), a talker (2) and the trader (3); village 1 has a
// talker (0 and 1), the lamps (2) and the riddle (3)
const ROLE = [['errand', 'parent', 'talk', 'trade'], ['talk', 'talk', 'lamps', 'riddle']];

/** Everyone who lives there, where they are at `tick`: they potter about their own patch, the same on every screen. */
export function residents(name, tick) {
  return PLACES[name].villages.flatMap((v, n) => STAND.map(([dx, dy], k) => {
    const role = ROLE[n][k], roam = role === 'talk' ? 70 : 12, a = tick * 0.006 + n * 2 + k * 1.7;
    return {
      key: `${n}:${k}`, village: n, k, role, name: FOLK[name].names[n][k],
      x: v.x + dx + Math.sin(a) * roam, y: v.y + dy + Math.sin(a * 0.63) * roam * 0.5, face: Math.cos(a) >= 0 ? 1 : -1, walking: roam > 20,
    };
  }));
}

// ---- what lies about ----

const SCATTER = { coins: [900, 21, 0.4], cache: [2600, 31, 0.45], heap: [1500, 41, 0.4] };
const SEED = { Midden: 1100, Derma: 1200, Lethe: 1300 };
const jobSpots = {
  Midden: [[12000, 9600], [12000, 3800]], Derma: [[12000, 9000], [12000, 15800], [7200, 6200]], Lethe: [[12000, 9600], [12000, 6400]],
};

/** The loose things in a box: { key, what: 'coins' | 'cache' | 'heap', x, y, h }. `open` says where nothing can lie. */
export function loose(name, f, x0, y0, x1, y1, open) {
  const out = [];
  for (const [what, [cell, seed, chance]] of Object.entries(SCATTER)) {
    for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) {
      for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) {
        const s = spot(cell, SEED[name] + seed, chance, i, j);
        if (!s) continue;
        const [x, y, h] = s, key = `${what}:${i},${j}`;
        if (x < x0 || x > x1 || y < y0 || y > y1 || x < 100 || y < 100 || x > 23900 || y > 17900 || f.gone[key]) continue;
        if (inVillage(name, x, y) || jobSpots[name].some(([a, b]) => Math.hypot(x - a, y - b) < 330) || !open(x, y)) continue;
        out.push({ key, what, x, y, h });
      }
    }
  }
  return out;
}

const CRITTER_CELL = 760;
/** The animals near a box: where they are at `tick` (those that bolt do so from `viewer`, on that screen only). */
export function critters(name, f, x0, y0, x1, y1, tick, viewer = null, keep = null) {
  const kinds = FOLK[name].beasts, out = [];
  for (let j = Math.floor(y0 / CRITTER_CELL); j <= Math.floor(y1 / CRITTER_CELL); j++) {
    for (let i = Math.floor(x0 / CRITTER_CELL); i <= Math.floor(x1 / CRITTER_CELL); i++) {
      const s = spot(CRITTER_CELL, SEED[name] + 51, 0.55, i, j);
      if (!s) continue;
      const k = Math.floor(s[2] * kinds.length), kind = kinds[k], herd = 1 + Math.floor(hash(i, j, SEED[name] + 61) * 3);
      for (let n = 0; n < herd; n++) {
        const key = `beast:${i},${j},${n}`, pet = f.pets[key];
        if (pet && pet.until > tick) {
          const at = keep ? keep.out(pet.x, pet.y) : pet;
          if (at) out.push({ key, kind, k, x: at.x, y: at.y, face: pet.face ?? 1, pet });
          continue;
        }
        if (keep?.touches(s[0], s[1], 150, 90)) continue; // its home is under the ship: gone while it stands there
        const t = tick * (kind.move === 'fly' ? 0.016 : kind.move === 'flee' ? 0.011 : 0.004) + n * 2.1 + s[2] * 20;
        const wide = kind.move === 'fly' ? 130 : kind.move === 'flee' ? 80 : 40;
        let x = s[0] + (n - 1) * 54 + Math.sin(t) * wide, y = s[1] + (n % 2) * 40 + Math.sin(t * 0.71 + n) * wide * 0.5;
        if (kind.move === 'flee' && viewer) {
          const d = Math.hypot(x - viewer.x, y - viewer.y);
          if (d < 190 && d > 1) { const push = (190 - d) * 0.9; x += (x - viewer.x) / d * push; y += (y - viewer.y) / d * push; }
        }
        const at = keep ? keep.out(x, y) : { x, y };
        if (at) out.push({ key, kind, k, x: at.x, y: at.y, face: Math.cos(t) >= 0 ? 1 : -1, pet: null });
      }
    }
  }
  return out;
}

// ---- the planet with its folk ----

/** Where nothing solid of the world's own stands (for laying things down). */
const openOn = (spec, ws) => (x, y) => !spec.solid(ws, x, y, { x: -9999, y: -9999 }) && !spec.solid(ws, x, y - 24, { x: -9999, y: -9999 });

function reach(name, spec, state, ws, player) {
  const f = folkOf(name, ws), P = PLACES[name];
  let best = null;
  const add = (thing, r, what) => {
    const d = dist(player, thing);
    if (d <= r && (!best || d < best.d)) best = { ...what, d, x: thing.x, y: thing.y };
  };
  for (const p of residents(name, state.tick)) add(p, 66, { person: p });
  if (best) return best; // somebody to talk to comes before whatever is round their feet
  if (f.lamp === 1) lamps(name).forEach((l, i) => { if (!f.lamps[i]) add(l, 70, { lamp: i }); });
  if (f.kid.s === 0) add(P.child, 80, { kid: true });
  add(signpost(name), 66, { sign: true });
  P.sights.forEach((s, i) => add(s, 150, { sight: i }));
  if (f.errand === 1) P.parts.forEach((s, i) => { if (!f.gone[`part:${i}`]) add(s, 70, { part: i }); });
  const open = openOn(spec, ws);
  for (const t of loose(name, f, player.x - 100, player.y - 100, player.x + 100, player.y + 100, open)) add(t, t.what === 'coins' ? 50 : 70, { loose: t });
  for (const c of critters(name, f, player.x - 400, player.y - 400, player.x + 400, player.y + 400, state.tick, null, shipKeep(state))) {
    if (c.kind.pettable) add(c, 52, { critter: c });
  }
  return best;
}

const pay = (f, player, name, n, why) => {
  f.coins += n;
  say(player, `${why ? `${why}: ` : ''}+${n} ${FOLK[name].coin} (${f.coins})`);
};

function talkTo(name, state, ws, player, p) {
  const f = folkOf(name, ws), F = FOLK[name], who = line => `${p.name}: ${line}`;
  if (p.role === 'trade') {
    const left = F.wares.filter(w => !f.owned[w.id]);
    if (!left.length) return tell(player, who('You have bought me out! Nothing left but the stall, and I am fond of the stall.'));
    if (left.length === 1) return ask(player, `folk_buy_${left[0].id}`, `${p.name}: ${left[0].name}, ${left[0].price} ${F.coin}. ${left[0].about} (you have ${f.coins})`, 'BUY IT', 'NOT NOW');
    return ask(player, 'folk_trade', `${p.name}: ${left.map(w => `${w.name} ${w.price}. ${w.about}`).join('  ')}  You have ${f.coins} ${F.coin}.`, left[0].name, left[1].name);
  }
  if (p.role === 'errand') {
    if (f.errand === 0) { f.errand = 1; return tell(player, who(F.errand), who(`Five ${F.part.toLowerCase()}s. There are seven out there, so you need not find them all.`)); }
    if (f.errand === 1 && f.parts >= NEED) {
      f.errand = 2;
      pay(f, player, name, 25, 'ERRAND DONE');
      return tell(player, who('All five! You have saved the season.'), who('Take these, and spend them well at the stall.'));
    }
    if (f.errand === 1) return tell(player, who(`${f.parts} of ${NEED} so far. They glint. Walk the far parts.`));
  }
  if (p.role === 'parent') {
    if (f.kid.s === 0) return tell(player, who(F.child.plea));
    if (f.kid.s === 1) return tell(player, who(`${F.child.name} is with you? Bring them right up to the houses!`));
    return tell(player, who(`${F.child.name} has not stopped talking about your ship.`));
  }
  if (p.role === 'lamps') {
    if (f.lamp === 0) { f.lamp = 1; return tell(player, who(F.lights)); }
    if (f.lamp === 1) return tell(player, who('Three of them, just here in the village.'));
    return tell(player, who('Look at that. Warm again.'));
  }
  if (p.role === 'riddle') {
    if (f.riddle === 1) return tell(player, who('You answered it. I am still cross and still impressed.'));
    return ask(player, 'folk_riddle', F.riddle.ask, F.riddle.options[0], F.riddle.options[1]);
  }
  const lines = F.talk[(p.village * 2 + p.k) % F.talk.length], n = f.said[p.key] ?? 0;
  f.said[p.key] = n + 1;
  tell(player, who(lines[n % lines.length]));
}

function useSight(name, state, ws, player, i) {
  const f = folkOf(name, ws), F = FOLK[name], s = F.sights[i], at = PLACES[name].sights[i], first = !f.seen[i];
  f.seen[i] = true;
  tell(player, `${s.name}.`, s.text);
  if (first) pay(f, player, name, 6, 'A SIGHT');
  if (s.does === 'coins' && !f.gone[`sight:${i}`]) { f.gone[`sight:${i}`] = 1; pay(f, player, name, 8, 'SOMETHING FALLS OUT'); }
  if (s.does === 'heal' && player.skin) player.skin.hp = f.owned.hide ? 5 : 3; // (only Derma has hearts)
  if (s.does === 'tune' || s.does === 'spin') f.spin = { until: state.tick + 180, i }; // it moves, or plays, a while
  if (s.does === 'bounce') { // thrown clean over the blister, to the other side
    const dx = at.x - player.x, dy = at.y - player.y, d = Math.hypot(dx, dy) || 1;
    Object.assign(player, { x: at.x + dx / d * 330, y: at.y + dy / d * 330, frozen: 20 });
    say(player, 'BOING!');
  }
}

function useIt(name, spec, state, ws, player, hit) {
  const f = folkOf(name, ws), F = FOLK[name];
  if (hit.person) return talkTo(name, state, ws, player, hit.person);
  if (hit.sign) return tell(player, `THE SIGNPOST: ${F.villages[0]} lies ${bearing(signpost(name), PLACES[name].villages[0])}.`, `${F.villages[1]} is further off, to the ${bearing(signpost(name), PLACES[name].villages[1])}.`);
  if (hit.sight !== undefined) return useSight(name, state, ws, player, hit.sight);
  if (hit.lamp !== undefined) {
    f.lamps[hit.lamp] = true;
    say(player, `${F.light} LIT (${f.lamps.filter(Boolean).length}/3)`);
    if (f.lamps.every(Boolean)) { f.lamp = 2; pay(f, player, name, 18, 'ALL LIT'); }
    return;
  }
  if (hit.part !== undefined) {
    f.gone[`part:${hit.part}`] = 1;
    f.parts++;
    return say(player, `A ${F.part} (${Math.min(f.parts, NEED)}/${NEED})`);
  }
  if (hit.kid) {
    Object.assign(f.kid, { s: 1, who: player.id });
    return tell(player, F.child.found, `${F.child.name} will follow you. Lead the way to ${F.villages[0]}.`);
  }
  if (hit.critter) {
    const c = hit.critter, was = f.pets[c.key];
    if (was && was.until > state.tick && state.tick - was.petted < 60) return;
    const gift = !f.gifted[c.key];
    f.gifted[c.key] = 1;
    f.pets[c.key] = { x: Math.round(c.x), y: Math.round(c.y), who: player.id, petted: state.tick, until: state.tick + 900, face: c.face };
    if (gift) pay(f, player, name, 2, `THE ${c.kind.name} LEAVES YOU SOMETHING`);
    else say(player, `THE ${c.kind.name} LIKES YOU`);
    return;
  }
  const t = hit.loose;
  if (t.what === 'coins') {
    f.gone[t.key] = 1;
    return pay(f, player, name, 1 + Math.floor(t.h * 3));
  }
  if (t.what === 'cache') {
    f.gone[t.key] = 1;
    return pay(f, player, name, 5 + Math.floor(t.h * 6), `YOU OPEN ${F.caches}`);
  }
  f.hits[t.key] = (f.hits[t.key] ?? 0) + 1;
  if (f.hits[t.key] < 3) return say(player, `${F.heap} (${f.hits[t.key]}/3)`);
  f.gone[t.key] = 1;
  delete f.hits[t.key];
  pay(f, player, name, 3 + Math.floor(t.h * 4), `${F.heap} GIVES WAY`);
}

/** Which way `to` lies from `from`, in words. */
export function bearing(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const ns = Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '';
  const ew = Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'WEST' : 'EAST') : '';
  return [ns, ew].filter(Boolean).join(' ');
}

function choose(name, ws, player, k) {
  const id = player.choice?.id;
  if (!id?.startsWith('folk_')) return false;
  const f = folkOf(name, ws), F = FOLK[name];
  player.choice = null;
  if (id === 'folk_riddle') {
    if (k !== F.riddle.right) tell(player, 'No, no. Have a walk and think about it.');
    else { f.riddle = 1; pay(f, player, name, 12, 'RIGHT'); }
    return true;
  }
  const left = F.wares.filter(w => !f.owned[w.id]);
  const ware = id === 'folk_trade' ? left[k] : k === 0 ? F.wares.find(w => id === `folk_buy_${w.id}`) : null;
  if (!ware || f.owned[ware.id]) return true;
  if (f.coins < ware.price) { say(player, `NOT ENOUGH: ${ware.name} IS ${ware.price} ${F.coin}`); return true; }
  f.coins -= ware.price;
  f.owned[ware.id] = true;
  say(player, `${ware.name} BOUGHT`);
  tell(player, `${ware.name}: ${ware.about}`);
  return true;
}

/** What the traders' goods do, for the worlds that need to ask. */
export const owns = (ws, id) => !!ws.folk?.owned[id];

// each people's village has its own tune
const VILLAGE_SONG = { Midden: 'ambient_ionosphere', Derma: 'flesheng_village', Lethe: 'rogue_planet' };

export function withFolk(name, spec) {
  const F = FOLK[name];
  return {
    ...spec,
    music: (ws, player) => (player && inVillage(name, player.x, player.y) ? VILLAGE_SONG[name] : spec.music(ws, player)),
    create: state => ({ ...spec.create(state), folk: fresh(name) }),
    solid(ws, x, y, player) {
      if (spec.solid(ws, x, y, player)) return true;
      if (!inVillage(name, x, y)) return false;
      const inside = (a, b, h) => Math.abs(a - h.x) < houseHalf(name) && b > h.y - 62 && b < h.y + 8;
      return houses(name).some(h => inside(x, y, h) && !(player && inside(player.x, player.y, h)));
    },
    arrive(state, ws, player) {
      spec.arrive(state, ws, player);
      folkOf(name, ws);
      tell(player, ...(player.talk?.lines ?? []), F.greet);
    },
    target(state, ws, player) {
      return spec.target(state, ws, player) ?? (player.skin?.down ? null : reach(name, spec, state, ws, player));
    },
    use(state, ws, player) {
      if (spec.target(state, ws, player)) return spec.use(state, ws, player);
      const hit = reach(name, spec, state, ws, player);
      return hit ? useIt(name, spec, state, ws, player, hit) : spec.use(state, ws, player);
    },
    command(state, ws, player, c) {
      if (c.type === 'choose' && choose(name, ws, player, c.k)) return true;
      return spec.command?.(state, ws, player, c) ?? false;
    },
    speed: (ws, player) => (spec.speed?.(ws, player) ?? 1) * (owns(ws, 'boots') || owns(ws, 'soles') || owns(ws, 'slippers') ? 1.3 : 1),
    tick(state, ws, out) {
      spec.tick?.(state, ws, out);
      const f = folkOf(name, ws), keep = shipKeep(state);
      for (const [key, pet] of Object.entries(f.pets)) { // a petted animal trots after you a while
        if (pet.until <= state.tick) { delete f.pets[key]; continue; }
        const who = out.find(p => p.id === pet.who);
        if (!who) continue;
        const d = dist(who, pet);
        if (d > 56) {
          pet.face = who.x >= pet.x ? 1 : -1;
          pet.x = Math.round((pet.x + (who.x - pet.x) / d * Math.min(4.5, d - 56)) * 10) / 10;
          pet.y = Math.round((pet.y + (who.y - pet.y) / d * Math.min(4.5, d - 56)) * 10) / 10;
          const at = keep.out(pet.x, pet.y); // it waits at the hull for you
          if (at) Object.assign(pet, { x: Math.round(at.x), y: Math.round(at.y) });
        }
      }
      if (f.kid.s !== 1) return;
      const who = out.find(p => p.id === f.kid.who) ?? out[0];
      if (!who) return;
      f.kid.who = who.id;
      const d = dist(who, f.kid);
      if (d > FOLLOW) Object.assign(f.kid, { x: who.x - 50, y: who.y }); // they catch up
      else if (d > 60) {
        f.kid.x = Math.round((f.kid.x + (who.x - f.kid.x) / d * Math.min(6, d - 60)) * 10) / 10;
        f.kid.y = Math.round((f.kid.y + (who.y - f.kid.y) / d * Math.min(6, d - 60)) * 10) / 10;
      }
      const home = PLACES[name].villages[0];
      if (dist(who, home) < 320 && dist(f.kid, home) < 380) {
        Object.assign(f.kid, { s: 2, x: home.x + 175, y: home.y - 30 });
        pay(f, who, name, 25, `${F.child.name} IS HOME`);
        tell(who, `${F.names[0][1]}: ${F.child.name}! Oh, you wandering thing.`, `${F.names[0][1]}: Thank you. Truly.`);
      }
    },
    objectives(ws, viewer, clock) {
      const f = folkOf(name, ws), seen = Object.keys(f.seen).length, done = helped(f);
      return [
        ...spec.objectives(ws, viewer, clock),
        [`${F.people}S HELPED (${done}/4)`, done === 4, true],
        [`SIGHTS SEEN (${seen}/${F.sights.length})  ${f.coins} ${F.coin}`, seen === F.sights.length, true],
      ];
    },
  };
}
