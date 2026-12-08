// FLESHENG, deeper: the Stitched who tend the dying body, the pale choir, the blood roads, and the two things that
// guard the wound. The table the quest engine (deep.js) walks through. No drawing, no input.

import * as L from './fleshland.js';

let SEEN = null;
/** Which 400 px squares of this world the ship's side of the sea reaches on foot (so nothing waits on an island). */
function reachable() {
  if (SEEN) return SEEN;
  const C = 200, W = Math.ceil(L.MW / C), H = Math.ceil(L.MH / C), seen = new Uint8Array(W * H);
  // a square counts as dry only if its middle and its four corners are: no river is thin enough to slip between the samples
  const land = (i, j) => i >= 1 && j >= 1 && i < W - 1 && j < H - 1 && [[0.5, 0.5], [0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]].every(([a, b]) => !L.isSea((i + a) * C, (j + b) * C));
  const stack = [[Math.floor(L.PAD.x / C), Math.floor(L.PAD.y / C)]];
  while (stack.length) {
    const [i, j] = stack.pop();
    if (!land(i, j) || seen[j * W + i]) continue;
    seen[j * W + i] = 1;
    stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  SEEN = (x, y) => { const i = Math.floor(x / C), j = Math.floor(y / C); return !!(seen[j * W + i] && seen[j * W + i + 1] && seen[j * W + i - 1] && seen[(j + 1) * W + i] && seen[(j - 1) * W + i]); };
  return SEEN;
}

const nearSea = (x, y, d) => { for (let k = 0; k < 12; k++) if (L.isSea(x + Math.cos(k * 0.5236) * d, y + Math.sin(k * 0.5236) * d)) return true; return false; };

const site = (key, kind, name, d0, d1, more = {}) => ({ key, kind, name, d0, d1, ...more });
const act = (id, name) => ({ id, name });

export const FLESH_DEEP = {
  seed: 7741,
  reach: (x, y) => reachable()(x, y),
  deadly: (ws, x, y) => L.isSea(x, y),
  ok: (ws, x, y) => {
    const b = L.biomeAt(x, y);
    return b !== L.FIELD && b !== L.GROVE && Math.hypot(x - L.grove.x, y - L.grove.y) > 3500 && !nearSea(x, y, 190) && !nearSea(x, y, 380);
  },
  faint: 'THE BODY CLOSES OVER YOU',
  end: 'THE BODY BREATHES EASY. THE STITCHED ARE DONE',
  look: { main: [200, 70, 82], second: [120, 34, 52], glow: [255, 190, 170], dark: [50, 14, 24], skin: [236, 168, 150] },
  robes: [[236, 226, 206], [200, 160, 80], [244, 244, 240], [112, 84, 126]],
  ambient: { colour: [255, 120, 130], kind: 'mote' },
  sites: [
    site('needle', 'npc', 'SISTER NEEDLE', 2300, 4200, { look: 0 }),
    site('bone', 'relic', 'BONE NEEDLE', 5000, 11000, { n: 5, spread: 3800, look: 0 }),
    site('marsh', 'land', 'THE CLOT MARSH', 9000, 16000, { r: 1500 }),
    site('clot', 'npc', 'CLOT THE TRADER', 0, 0, { near: 'marsh', nd: 500, look: 1 }),
    site('theatre', 'land', 'THE OLD THEATRE', 5500, 9500, { r: 900 }),
    site('surgeon', 'npc', 'THE LAST SURGEON', 0, 0, { near: 'theatre', nd: 300, look: 3 }),
    site('tablet', 'lore', 'A RIB TABLET', 6000, 22000, { n: 4, spread: 9000, look: 0 }),
    site('hollow', 'land', 'THE GALL HOLLOW', 14000, 22000, { r: 1400 }),
    site('gauze', 'npc', 'GAUZE THE BLIND', 0, 0, { near: 'hollow', nd: 500, look: 2 }),
    site('pRed', 'pylon', 'RED PYLON', 0, 0, { near: 'hollow', nd: 900, look: 0 }),
    site('pGreen', 'pylon', 'GREEN PYLON', 0, 0, { near: 'hollow', nd: 900, look: 1 }),
    site('pBlue', 'pylon', 'BLUE PYLON', 0, 0, { near: 'hollow', nd: 900, look: 2 }),
    site('pWhite', 'pylon', 'WHITE PYLON', 0, 0, { near: 'hollow', nd: 900, look: 3 }),
    site('pools', 'land', 'THE BLOOD POOLS', 8000, 15000, { r: 1300 }),
    site('thicket', 'land', 'THE SINEW THICKET', 16000, 25000, { r: 1400 }),
    site('reach', 'land', 'THE RIB REACH', 22000, 30000, { r: 1500 }),
    site('salt', 'cache', 'A SALT CRYSTAL', 6000, 30000, { n: 6, spread: 14000 }),
    site('scar', 'land', 'THE SCAR', 20000, 32000, { r: 1800 }),
    site('root', 'land', 'THE ROOT OF FLESH', 28000, 36000, { r: 2000 }),
    site('heart', 'cache', 'A HEART SEED', 12000, 34000, { n: 3, spread: 16000 }),
  ],
  foes: [
    { key: 'leech', type: 'lurker', d0: 2500, d1: 26000, name: 'BLOOD LEECH', look: 'leech', tint: [204, 158, 66], n: 28 },
    { key: 'hound', type: 'lurker', n: 24, d0: 3500, d1: 30000, name: 'GRAFT HOUND', look: 'hound', tint: [150, 64, 120], stats: { speed: 2.4 } },
    { key: 'warden', type: 'guardian', at: 'scar', name: 'THE SCAR WARDEN', look: 'warden', tint: [222, 216, 196], glow: [255, 120, 90] },
    { key: 'root', type: 'guardian', at: 'root', name: 'THE ROOT OF FLESH', look: 'root', tint: [110, 28, 52], glow: [255, 150, 120], stats: { hp: 6, speed: 2.2, shots: 4 } },
  ],
  people: {
    needle: { name: 'SISTER NEEDLE', idle: [['"Everything here is stitched, dear. The ground, the sea, me."'], ['"The shoks are only wounds that learned to swim."'], ['"Do not stand still on the raw patches. They are hungry because they hurt."']] },
    clot: { name: 'CLOT', idle: [['"Everything for sale. Nothing for free. Except leeches."'], ['"I trade in thread, scab and bad news."'], ['"The marsh is a scab that never finished. Mind the leeches."']] },
    surgeon: { name: 'THE LAST SURGEON', idle: [['"I have operated on this world for longer than it has had a name."'], ['"A good cut is a kind of listening."']] },
    gauze: { name: 'GAUZE', idle: [['"I cannot see. I can hear the pylons breathe in colours."'], ['"The choir wanted to sing four notes once, in the right order."']] },
  },
  lore: [
    ['A rib, standing upright, scratched all over.', '"THE BODY WAS WHOLE. THEN IT WAS HUNGRY. THEN IT WAS ALONE."'],
    ['A rib tablet, warm to the touch.', '"WE STITCHED THE SEA TO THE SHORE. IT BLED THROUGH."'],
    ['A rib tablet, scored with tally marks.', '"ONE HUNDRED AND TWELVE SHOKS. WE HAVE STOPPED NAMING THEM."'],
    ['A rib tablet, written in thread.', '"WHEN THE ROOT WAKES, THE CHOIR GOES QUIET. WHEN THE CHOIR SINGS, THE ROOT SLEEPS."'],
  ],
  acts: [
    act('a', 'THE STITCHED'), act('b', 'THE PALE CHOIR'), act('c', 'THE BLOOD ROADS'), act('d', 'THE SCAR'), act('e', 'THE ROOT'),
  ],
  steps: [
    { act: 'a', t: 'talk', who: 'needle', text: 'FIND SISTER NEEDLE (SHE STITCHES THE LAND NEAR THE ROCKET)', hint: 'Sister Needle keeps her tent',
      lines: ['SISTER NEEDLE: "A rocket! How lovely. Come in, mind the raw floor."', '"This whole world is a body, and it is failing. We, the Stitched, have sewn it shut for ages."', '"I need five BONE NEEDLES. Old ones. They stand upright in the forests, like little white masts."', '"Hold E on each one. Leeches are about. Keep moving."'], done: 'FIVE BONE NEEDLES: THE FORESTS' },
    { act: 'a', t: 'gather', grp: 'bone', n: 5, what: 'BONE NEEDLE', text: 'GATHER 5 BONE NEEDLES FROM THE FORESTS (HOLD E)', hint: 'The bone needles stand' },
    { act: 'a', t: 'talk', who: 'needle', text: 'BRING THE NEEDLES TO SISTER NEEDLE', hint: 'Sister Needle waits',
      lines: ['SISTER NEEDLE: "Five! Pointed, true, and not even bent."', '"Now we need thread. The only good thread is at the CLOT MARSH. Ask Clot. He is rude, but he is honest about it."'], done: 'GO TO THE CLOT MARSH' },
    { act: 'a', t: 'visit', at: 'marsh', text: 'FIND THE CLOT MARSH', hint: 'The Clot Marsh lies', done: 'THE CLOT MARSH' },
    { act: 'a', t: 'talk', who: 'clot', text: 'TALK TO CLOT AT THE MARSH', hint: 'Clot sits',
      lines: ['CLOT: "Thread? Of course. Three of my leeches have been drinking the marsh dry. Kill four and the thread is yours."', '"Leeches wake when you come near. Let one lunge and miss. It lies on its back, sulking. Cut it then. Hold E."'], done: 'HUNT 4 LEECHES (OR HOUNDS)' },
    { act: 'a', t: 'hunt', den: 'leech', total: 4, text: 'KILL 4 BLOOD LEECHES OR GRAFT HOUNDS (LET THEM LUNGE, THEN CUT, HOLD E)', hint: 'The leeches sleep', done: 'FOUR DOWN' },
    { act: 'a', t: 'talk', who: 'clot', text: 'TELL CLOT THE LEECHES ARE DEAD', hint: 'Clot waits',
      lines: ['CLOT: "Four! You are a menace and I like you."', '"Thread, as promised. Take it to the nurse. And tell her the marsh sends its regards, and its leeches."'], done: 'TAKE THE THREAD TO SISTER NEEDLE' },
    { act: 'a', t: 'talk', who: 'needle', text: 'TAKE THE THREAD TO SISTER NEEDLE', hint: 'Sister Needle waits',
      lines: ['SISTER NEEDLE: "Needle and thread. Now I can mend what the choir broke."', '"Four pylons in the GALL HOLLOW used to sing. They stopped. Find GAUZE, the blind one, and ask what they need."'], done: 'GO TO THE GALL HOLLOW' },
    { act: 'b', t: 'visit', at: 'hollow', text: 'FIND THE GALL HOLLOW', hint: 'The Gall Hollow lies', done: 'THE GALL HOLLOW' },
    { act: 'b', t: 'talk', who: 'gauze', text: 'MEET GAUZE IN THE GALL HOLLOW', hint: 'Gauze waits',
      lines: ['GAUZE: "You are loud. Good. The pylons like loud."', '"I cannot tell you the song yet. First go and READ the four RIB TABLETS out in the wild. They hold the verses."'], done: 'READ 4 RIB TABLETS' },
    { act: 'b', t: 'read', grp: 'tablet', n: 4, text: 'READ 4 RIB TABLETS OUT IN THE WILD (E)', hint: 'A rib tablet stands', done: 'ALL FOUR VERSES READ' },
    { act: 'b', t: 'talk', who: 'gauze', text: 'RETURN TO GAUZE', hint: 'Gauze waits',
      lines: ['GAUZE: "Four verses. Then you know the whole song."', '"RED wakes first, the colour of the first wound. GREEN is the grass that never was. WHITE is bone, and the world loves bone. BLUE comes last. The sea, remembering."', '"Touch them in that order: RED, GREEN, WHITE, BLUE. A wrong touch and they all go dark again."'], done: 'WAKE THE PYLONS: RED, GREEN, WHITE, BLUE' },
    { act: 'b', t: 'pylons', keys: ['pRed', 'pGreen', 'pWhite', 'pBlue'], text: 'WAKE THE PYLONS: RED, GREEN, WHITE, BLUE (E)', hint: 'The pylons stand', done: 'THE CHOIR SINGS' },
    { act: 'b', t: 'talk', who: 'gauze', text: 'TELL GAUZE THE CHOIR SINGS', hint: 'Gauze waits',
      lines: ['GAUZE: "I hear it! Oh, I hear it."', '"Now the road: the Blood Pools, the Sinew Thicket and the Rib Reach. Walk each one. The body wants to be walked, and it will tell you where it hurts."'], done: 'WALK THE BLOOD ROADS' },
    { act: 'c', t: 'visit', at: 'pools', text: 'WALK INTO THE BLOOD POOLS', hint: 'The Blood Pools lie', done: 'THE BLOOD POOLS' },
    { act: 'c', t: 'visit', at: 'thicket', text: 'WALK INTO THE SINEW THICKET', hint: 'The Sinew Thicket lies', done: 'THE SINEW THICKET' },
    { act: 'c', t: 'visit', at: 'reach', text: 'WALK INTO THE RIB REACH', hint: 'The Rib Reach lies', done: 'THE RIB REACH' },
    { act: 'c', t: 'gather', grp: 'salt', n: 6, what: 'SALT CRYSTAL', text: 'FIND 6 SALT CRYSTALS (HOLD E): THE ROADS ARE LONG', hint: 'Salt crystals glitter' },
    { act: 'c', t: 'hunt', den: 'hound', total: 6, text: 'THIN THE GRAFT HOUNDS: KILL 6 (ANY LURKER COUNTS)', hint: 'The hounds sleep', done: 'THE ROADS ARE QUIETER' },
    { act: 'c', t: 'talk', who: 'surgeon', text: 'FIND THE LAST SURGEON AT THE OLD THEATRE', hint: 'The last surgeon waits',
      lines: ['THE LAST SURGEON: "You walked the roads. Good. You have the salt, too. The wound will take salt."', '"There is a Warden at the SCAR. It was a surgeon once. It does not remember it. Cut it down, kindly."'], done: 'GO TO THE SCAR' },
    { act: 'd', t: 'visit', at: 'scar', text: 'FIND THE SCAR', hint: 'The Scar lies', done: 'THE SCAR' },
    { act: 'd', t: 'fight', foe: 'warden', text: 'BEAT THE SCAR WARDEN: DODGE ITS LUNGE AND SHOTS, CUT IT WHEN IT SPRAWLS (HOLD E)', hint: 'The Warden stands', done: 'THE WARDEN IS BEATEN' },
    { act: 'd', t: 'talk', who: 'surgeon', text: 'TELL THE LAST SURGEON', hint: 'The last surgeon waits',
      lines: ['THE LAST SURGEON: "It remembered, at the end. I saw it."', '"One thing left. The ROOT, in the far, deep flesh. Three HEART SEEDS will quiet it. Gather them first."'], done: 'FIND 3 HEART SEEDS' },
    { act: 'e', t: 'gather', grp: 'heart', n: 3, what: 'HEART SEED', text: 'GATHER 3 HEART SEEDS FAR OUT (HOLD E)', hint: 'The heart seeds beat' },
    { act: 'e', t: 'visit', at: 'root', text: 'FIND THE ROOT OF FLESH', hint: 'The Root lies', done: 'THE ROOT' },
    { act: 'e', t: 'fight', foe: 'root', text: 'BEAT THE ROOT OF FLESH: SIX CUTS, IT SHOOTS FOUR AT ONCE', hint: 'The Root waits', done: 'THE ROOT IS QUIET' },
    { act: 'e', t: 'talk', who: 'surgeon', text: 'REPORT TO THE LAST SURGEON', hint: 'The last surgeon waits',
      lines: ['THE LAST SURGEON: "It is quiet. The whole body is quiet."', '"You do not know what you did. Neither do I. But it is breathing."'], done: 'THE BODY BREATHES EASY. THE STITCHED ARE DONE' },
  ],
};


