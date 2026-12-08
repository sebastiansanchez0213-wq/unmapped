// VIGIL, deeper: the Lashwarden and the tears of the eye, the weeping way, the choir of glass seeds, the Stye and the
// Cataract. The table the quest engine (deep.js) walks through. Auto play shelters at a lash when the storm is coming.
// No drawing, no input.

import { things, inStorm, sweep, biomeAt, IRIS_B, FOREST, LAKE, CRYSTAL } from './vigil.js';

const site = (key, kind, name, d0, d1, more = {}) => ({ key, kind, name, d0, d1, ...more });
const act = (id, name) => ({ id, name });
const LOOK = 1500; // how many ticks ahead the storm is watched

export const VIGIL_DEEP = {
  seed: 9021,
  inside: p => (p.ride === undefined || p.ride === null) && p.grip === undefined,
  ok: (ws, x, y, def) => {
    const b = biomeAt(x, y);
    if (b < 0) return false;
    return def?.biome === undefined || b === def.biome;
  },
  /** Auto play: is the storm about to cover where I stand? */
  stop: h => { const c = h.ws.storm ?? 0; return sweep(c + LOOK) > 0 && inStorm(c + LOOK, h.me.x, h.me.y); },
  *shelter(h) {
    const lashes = things(h.ws.up).lashes.map(([x, y]) => ({ x, y }));
    yield* h.far(h.closest(lashes), 60);
    for (let t = 0; t < 30000 && inStorm((h.ws.storm ?? 0) + LOOK, h.me.x, h.me.y); t++) { h.keys(); yield; }
  },
  faint: 'THE STORM TAKES YOU',
  end: 'THE EYE IS CLEAR. THE LASHWARDEN WEEPS WITH JOY',
  look: { main: [150, 120, 220], second: [70, 52, 130], glow: [214, 200, 255], dark: [24, 16, 50], skin: [226, 214, 240] },
  robes: [[222, 214, 244], [180, 220, 200], [120, 150, 220], [236, 190, 120]],
  ambient: { colour: [200, 190, 255], kind: 'mote' },
  sites: [
    site('warden', 'npc', 'THE LASHWARDEN', 2600, 5000, { look: 0 }),
    site('vial', 'relic', 'A TEAR VIAL', 5000, 15000, { n: 5, spread: 5000 }),
    site('duct', 'land', 'THE TEAR DUCT', 6000, 14000, { r: 1200, biome: LAKE }),
    site('sutures', 'land', 'THE SUTURE FIELDS', 9000, 17000, { r: 1300, biome: CRYSTAL }),
    site('stairs', 'land', 'THE IRIS STAIRS', 5000, 12000, { r: 1200, biome: IRIS_B }),
    site('blind', 'land', 'THE BLIND SPOT', 4500, 16000, { r: 1100, biome: FOREST }),
    site('stalk', 'land', 'THE OPTIC STALK', 9000, 18000, { r: 1500 }),
    site('tallyman', 'npc', 'THE TEAR COUNTER', 0, 0, { near: 'duct', nd: 450, look: 2 }),
    site('sutureress', 'npc', 'MOTHER SUTURE', 0, 0, { near: 'sutures', nd: 450, look: 1 }),
    site('lamp', 'npc', 'THE PUPIL LAMPLIGHTER', 0, 0, { near: 'stairs', nd: 450, look: 3 }),
    site('lens', 'lore', 'A MEMORY LENS', 4500, 17000, { n: 4, spread: 9000 }),
    site('seed', 'cache', 'A GLASS SEED', 5000, 17000, { n: 4, spread: 9000 }),
    site('pRed', 'pylon', 'RED PYLON', 0, 0, { near: 'stairs', nd: 900, look: 0 }),
    site('pGreen', 'pylon', 'GREEN PYLON', 0, 0, { near: 'stairs', nd: 900, look: 1 }),
    site('pBlue', 'pylon', 'BLUE PYLON', 0, 0, { near: 'stairs', nd: 900, look: 2 }),
    site('pWhite', 'pylon', 'WHITE PYLON', 0, 0, { near: 'stairs', nd: 900, look: 3 }),
    site('thread', 'cache', 'A SUTURE THREAD', 6000, 17000, { n: 3, spread: 10000 }),
    site('shard', 'cache', 'AN IRIS SHARD', 8000, 17000, { n: 3, spread: 12000 }),
  ],
  foes: [
    { key: 'lashworm', type: 'lurker', n: 26, d0: 2500, d1: 17000, name: 'LASH WORM', look: 'worm', tint: [160, 200, 150] },
    { key: 'drystalker', type: 'lurker', n: 22, d0: 3500, d1: 17000, name: 'DRY-EYE STALKER', look: 'quad', tint: [210, 190, 230], stats: { speed: 2.4 } },
    { key: 'gnat', type: 'lurker', n: 14, d0: 5000, d1: 17000, name: 'TEARGNAT', look: 'moth', tint: [150, 210, 240], stats: { speed: 2.6, wind: 24 } },
    { key: 'stye', type: 'guardian', at: 'blind', name: 'THE STYE', look: 'bulb', tint: [200, 90, 110], glow: [255, 210, 190], stats: { hp: 5, shots: 3 } },
    { key: 'cataract', type: 'guardian', at: 'stalk', name: 'THE CATARACT', look: 'eye', tint: [214, 226, 240], glow: [110, 140, 230], stats: { hp: 6, speed: 2.2, shots: 4, volley: 200 } },
  ],
  people: {
    warden: { name: 'THE LASHWARDEN', idle: [['"Stand close to the lashes when the storm comes. They hold what the sky cannot."'], ['"I count the blinks. The eye is tired."'], ['"Every storm leaves the same tears behind."']] },
    tallyman: { name: 'THE TEAR COUNTER', idle: [['"Three hundred and twelve. No, three hundred and thirteen."'], ['"Do not splash. They are all accounted for."']] },
    sutureress: { name: 'MOTHER SUTURE', idle: [['"Stitching the suture grounds is slow. The crystal grows back."'], ['"A well-sewn world does not leak."']] },
    lamp: { name: 'THE LAMPLIGHTER', idle: [['"I light the pupil every evening. Someone should look in."'], ['"Four pylons. Four colours. I forget which order. It is not mine to remember."']] },
  },
  lore: [
    ['A lens of old glass, still warm with something seen.', '"THE EYE WAS A WINDOW ONCE. THEN IT LEARNED TO LOOK BACK."'],
    ['A lens, scratched, with a drowned reflection inside.', '"THE STORM IS NOT WEATHER. THE STORM IS THE LID WANTING TO CLOSE."'],
    ['A lens set in a stone frame.', '"THE STYE GREW WHERE WE LOOKED AWAY. IT WILL NOT LOOK AWAY FROM YOU."'],
    ['A lens, clouded white.', '"THE CATARACT CAME LAST. IT TAKES THE COLOUR FROM THE THINGS IT WATCHES."'],
  ],
  acts: [act('a', 'THE LASHWARDEN'), act('b', 'THE WEEPING WAY'), act('c', 'THE GLASS CHOIR'), act('d', 'THE STYE'), act('e', 'THE CATARACT')],
  steps: [
    { act: 'a', t: 'talk', who: 'warden', text: 'MEET THE LASHWARDEN (HE KEEPS THE LASHES NEAR THE ROCKET)', hint: 'The Lashwarden stands',
      lines: ['THE LASHWARDEN: "Another visitor. Mind the sky: when it turns violet, get to a lash."', '"The eye is sick. I need five TEAR VIALS to wash it. They glitter on the ground. Hold E on each one."'], done: 'FIVE TEAR VIALS' },
    { act: 'a', t: 'gather', grp: 'vial', n: 5, what: 'TEAR VIAL', text: 'GATHER 5 TEAR VIALS (HOLD E)', hint: 'The tear vials glitter' },
    { act: 'a', t: 'talk', who: 'warden', text: 'BRING THE VIALS TO THE LASHWARDEN', hint: 'The Lashwarden waits',
      lines: ['THE LASHWARDEN: "Wonderful. They are still full."', '"Now walk the weeping way: the Tear Duct, the Suture Fields, the Iris Stairs and the Blind Spot. Walk into each of them."'], done: 'WALK THE WEEPING WAY' },
    { act: 'b', t: 'visit', at: 'duct', text: 'WALK TO THE TEAR DUCT (WEEPING BEDS)', hint: 'The Tear Duct lies', done: 'THE TEAR DUCT' },
    { act: 'b', t: 'visit', at: 'sutures', text: 'WALK TO THE SUTURE FIELDS (SUTURE GROUNDS)', hint: 'The Suture Fields lie', done: 'THE SUTURE FIELDS' },
    { act: 'b', t: 'visit', at: 'stairs', text: 'WALK TO THE IRIS STAIRS (IRIS GARDENS)', hint: 'The Iris Stairs lie', done: 'THE IRIS STAIRS' },
    { act: 'b', t: 'visit', at: 'blind', text: 'WALK TO THE BLIND SPOT (FOLDFIELDS)', hint: 'The Blind Spot lies', done: 'THE BLIND SPOT' },
    { act: 'b', t: 'read', grp: 'lens', n: 4, text: 'READ 4 MEMORY LENSES OUT IN THE EYE (E)', hint: 'A memory lens stands', done: 'THE EYE\'S MEMORY' },
    { act: 'c', t: 'talk', who: 'lamp', text: 'TALK TO THE PUPIL LAMPLIGHTER AT THE IRIS STAIRS', hint: 'The Lamplighter waits',
      lines: ['THE PUPIL LAMPLIGHTER: "You have read the lenses. Good, then you know why it is crying."', '"There is a song in the four pylons here. But I cannot start it without four GLASS SEEDS. Bring them."'], done: 'FIND 4 GLASS SEEDS' },
    { act: 'c', t: 'gather', grp: 'seed', n: 4, what: 'GLASS SEED', text: 'FIND 4 GLASS SEEDS (HOLD E)', hint: 'The glass seeds sit' },
    { act: 'c', t: 'talk', who: 'lamp', text: 'GIVE THE LAMPLIGHTER THE GLASS SEEDS', hint: 'The Lamplighter waits',
      lines: ['THE PUPIL LAMPLIGHTER: "Now I remember. WHITE is the light, BLUE is the water, GREEN is the lash, RED is the blink."', '"WHITE, BLUE, GREEN, RED. In that order, once, no mistakes."'], done: 'WAKE THE PYLONS: WHITE, BLUE, GREEN, RED' },
    { act: 'c', t: 'pylons', keys: ['pWhite', 'pBlue', 'pGreen', 'pRed'], text: 'WAKE THE PYLONS: WHITE, BLUE, GREEN, RED (E)', hint: 'The pylons stand', done: 'THE CHOIR SINGS' },
    { act: 'c', t: 'hunt', den: 'lashworm', total: 6, text: 'THE SONG WAKES THINGS: KILL 6 CREATURES (LET THEM LUNGE, THEN CUT, HOLD E)', hint: 'The lash worms sleep', done: 'THE LANDS ARE QUIETER' },
    { act: 'c', t: 'talk', who: 'lamp', text: 'TELL THE LAMPLIGHTER', hint: 'The Lamplighter waits',
      lines: ['THE PUPIL LAMPLIGHTER: "The pupil is lit! It has not been lit in years."', '"Mother Suture at the Suture Fields can tell you about the Stye. She sews its wounds."'], done: 'FIND MOTHER SUTURE AT THE SUTURE FIELDS' },
    { act: 'd', t: 'talk', who: 'sutureress', text: 'FIND MOTHER SUTURE AT THE SUTURE FIELDS', hint: 'Mother Suture sews',
      lines: ['MOTHER SUTURE: "The Stye? It is in the Blind Spot, where nobody looks. It blinks and it lashes."', '"I need three SUTURE THREADS to close it for good. Do not drop them. Hold E gently."'], done: 'FIND 3 SUTURE THREADS' },
    { act: 'd', t: 'gather', grp: 'thread', n: 3, what: 'SUTURE THREAD', text: 'FIND 3 SUTURE THREADS (HOLD E)', hint: 'The suture threads sit' },
    { act: 'd', t: 'talk', who: 'sutureress', text: 'BRING THE THREADS TO MOTHER SUTURE', hint: 'Mother Suture waits',
      lines: ['MOTHER SUTURE: "Yes. Strong. Now go and cut the Stye down: five clean cuts."', '"It lunges and then lies on its back for a moment. And mind its volleys: they come in fans."'], done: 'FIND THE STYE' },
    { act: 'd', t: 'visit', at: 'blind', text: 'RETURN TO THE BLIND SPOT', hint: 'The Blind Spot lies', done: 'THE STYE IS NEAR' },
    { act: 'd', t: 'fight', foe: 'stye', text: 'BEAT THE STYE: DODGE ITS SHOTS AND LUNGE, CUT IT WHEN IT SPRAWLS (HOLD E)', hint: 'The Stye waits', done: 'THE STYE IS CLOSED' },
    { act: 'd', t: 'talk', who: 'sutureress', text: 'TELL MOTHER SUTURE', hint: 'Mother Suture waits',
      lines: ['MOTHER SUTURE: "Closed? Oh, bless the thread."', '"One more. The Cataract at the Optic Stalk. Ask the Tear Counter at the Tear Duct how to get its attention."'], done: 'FIND THE TEAR COUNTER AT THE TEAR DUCT' },
    { act: 'e', t: 'talk', who: 'tallyman', text: 'FIND THE TEAR COUNTER AT THE TEAR DUCT', hint: 'The Tear Counter counts',
      lines: ['THE TEAR COUNTER: "Three hundred and fifteen... Oh! A visitor. The Cataract."', '"It only comes out for IRIS SHARDS. Three of them, far out. Collect them and show it."'], done: 'GATHER 3 IRIS SHARDS' },
    { act: 'e', t: 'gather', grp: 'shard', n: 3, what: 'IRIS SHARD', text: 'GATHER 3 IRIS SHARDS FAR OUT (HOLD E)', hint: 'The iris shards shine' },
    { act: 'e', t: 'visit', at: 'stalk', text: 'FIND THE OPTIC STALK', hint: 'The Optic Stalk lies', done: 'THE OPTIC STALK' },
    { act: 'e', t: 'hunt', den: 'gnat', total: 4, text: 'TEARGNATS GUARD THE STALK: KILL 4 CREATURES', hint: 'The gnats swarm', done: 'THE STALK IS OPEN' },
    { act: 'e', t: 'fight', foe: 'cataract', text: 'BEAT THE CATARACT: SIX CUTS, IT SHOOTS FOUR AT ONCE', hint: 'The Cataract waits', done: 'THE CATARACT IS CLEARED' },
    { act: 'e', t: 'talk', who: 'warden', text: 'RETURN TO THE LASHWARDEN', hint: 'The Lashwarden waits',
      lines: ['THE LASHWARDEN: "The sky is clear. I have never seen it so clear."', '"Rest well, visitor. The eye is watching, and for once it is kind."'], done: 'THE EYE IS CLEAR. THE LASHWARDEN WEEPS WITH JOY' },
  ],
};
