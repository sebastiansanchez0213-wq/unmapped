// What the Auction Moon sells, and the shops you can walk into. Lists only: it imports nothing.
// kind: street (sold at the stands), sample (a taste of a power), ride, wear, pet, toy, book.

const g = (kind, name, price, about, more = {}) => ({ kind, name, price, about, ...more });
export const GOODS = {
  au_noodle: g('street', 'STEAM NOODLES', 15, 'A whole minute of running without getting out of breath.', { ticks: 3600 }),
  au_syrup: g('street', 'HOP SYRUP', 25, 'You walk a third faster for a minute.', { ticks: 3600 }),
  au_drops: g('street', 'GLINT DROPS', 30, 'Hidden powers on a planet shine for a while, with an arrow to them.', { ticks: 5400 }),
  au_seed: g('street', 'HOMING SEED', 20, 'Crack it and you are back beside your ship.'),
  au_fuel: g('street', 'FUEL PIP', 40, 'Thirty fuel into the ship.', { stat: 'fuel', add: 30 }),
  au_air: g('street', 'AIR BLOOM', 30, 'Thirty oxygen into the ship.', { stat: 'oxygen', add: 30 }),
  au_putty: g('street', 'HULL PUTTY', 45, 'Mends twenty-five of the hull.', { stat: 'hull', add: 25 }),
  au_salt: g('street', 'SHIELD SALT', 35, 'Thirty back on the shield.', { stat: 'shield', add: 30 }),
  au_pickle: g('street', 'SPARK PICKLE', 30, 'Thirty power for the ship.', { stat: 'power', add: 30 }),
  au_balm: g('street', 'CREW BALM', 30, 'Thirty health back to the crew.', { stat: 'health', add: 30 }),
  au_bolts: g('street', 'TIN OF BOLTS', 40, 'Three ship parts, for upgrades.', { parts: 3 }),

  au_plum: g('sample', 'YESTERDAY PLUM', 110, 'A taste of undoing: you are put back where you stood five seconds ago.'),
  au_trade: g('sample', 'TRADING PLACES', 90, 'A taste of swapping: you and a stranger down the street change places.'),
  au_giant: g('sample', 'BIG BREATH', 100, 'A taste of growing: half a minute very large.', { ticks: 1800 }),
  au_small: g('sample', 'SMALL BREATH', 100, 'A taste of shrinking: half a minute very small.', { ticks: 1800 }),
  au_ghost: g('sample', 'GHOST SILK', 140, 'A taste of being nobody: half a minute walking through crowds and counters.', { ticks: 1800 }),
  au_soles: g('sample', 'STAR SOLES', 90, 'A taste of leaving light: a minute of shining footprints.', { ticks: 3600 }),
  au_moons: g('sample', 'THREE SMALL MOONS', 130, 'A taste of being orbited: a minute with moons of your own.', { ticks: 3600 }),

  au_board: g('ride', 'GLIDE BOARD', 260, 'Ride it: half as fast again. Use it to get on or off.', { speed: 1.5 }),
  au_stilts: g('ride', 'LONG STILTS', 180, 'Stride above the crowd, a quarter faster.', { speed: 1.25, lift: 30 }),
  au_beetle: g('ride', 'BEETLE SADDLE', 620, 'A great patient beetle. Nearly twice your pace.', { speed: 1.85, lift: 14 }),
  au_crown: g('wear', 'PAPER CROWN', 45, 'Everyone can see you are somebody.'),
  au_cape: g('wear', 'NIGHT CAPE', 120, 'It streams behind you, with stars in it.'),
  au_mask: g('wear', 'MOTH MASK', 80, 'Feathered feelers and two very large eyes.'),
  au_puff: g('pet', 'MOSS PUFF', 160, 'A small green somebody that bounces after you.'),
  au_jelly: g('pet', 'LAMP JELLY', 220, 'It drifts beside you and glows.'),
  au_mimi: g('pet', 'MIMIKYU', 0, 'A shy somebody in a costume. Only the admin menu has this one.'),
  au_bubbles: g('toy', 'BUBBLE PIPE', 35, 'Bubbles, wherever you go.'),
  au_music: g('toy', 'WALKING MUSIC BOX', 70, 'Notes climb out of it as you go.'),
  au_book: g('book', 'THE UNWRITTEN BOOK', 5000, 'Write your own power into it: its shape, what it does, how big, and its colour. It drinks samples for ink.'),
};

/** Powers nobody can sell yet: they sit under glass. */
export const DREAMS = {
  au_dream_weight: ['BORROWED GRAVITY', 'Take the weight off one thing and give it to another. NOT FOR SALE YET.'],
  au_dream_shadow: ['SECOND SHADOW', 'It gets up and runs errands while you stand still. NOT FOR SALE YET.'],
  au_dream_door: ['POCKET WEATHER', 'A square of rain, or noon, held in one hand. NOT FOR SALE YET.'],
  au_dream_name: ['TRUE NAMING', 'Say what a thing really is and it has to listen. NOT FOR SALE YET.'],
};

/** The shops with insides: [name over the door, its colour, the three things on its stands]. */
export const ROOMS = [
  ['THE ODD REMEDY', '#50c8e0', ['au_plum', 'au_trade', 'au_dream_weight']],
  ['SIZE AND SHADOW', '#8878f0', ['au_giant', 'au_small', 'au_ghost']],
  ['BRIGHT FEET', '#f0c860', ['au_soles', 'au_moons', 'au_bubbles']],
  ['THE WHEELWRIGHT', '#60d0a0', ['au_board', 'au_stilts', 'au_beetle']],
  ['HATS AND FACES', '#e07880', ['au_crown', 'au_cape', 'au_mask']],
  ['THE CREATURE NOOK', '#b060e0', ['au_puff', 'au_jelly', 'au_music']],
  ['THE BINDERY', '#e8c060', ['au_dream_shadow', 'au_book', 'au_dream_name']],
];

/** The book's pages: [key, what it says, what it costs in ink]. */
export const PAGES = {
  shape: [['nova', 'RING AROUND YOU', ['au_moons']], ['lance', 'LINE WHERE YOU AIM', ['au_soles']], ['leap', 'LEAP AND LAND', ['au_plum']]],
  effect: [['wound', 'WOUND', ['au_giant']], ['shove', 'THROW BACK', ['au_trade']], ['bind', 'HOLD STILL', ['au_small']]],
  size: [['small', 'SMALL', []], ['wide', 'WIDE', ['au_ghost']], ['vast', 'VAST', ['au_ghost', 'au_ghost']]],
  colour: ['slash', 'bolt', 'fire', 'spark', 'blood', 'bone', 'soul', 'light'].map(c => [c, ({ slash: 'WHITE', bolt: 'BLUE', fire: 'ORANGE', spark: 'YELLOW', blood: 'RED', bone: 'IVORY', soul: 'GREEN', light: 'GOLD' })[c], []]),
};
