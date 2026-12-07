// UNMAPPED+ (web only): the Ark, open once the game is beaten. One of every item and one of every species, each held
// frozen in its own little tube. An item goes in the moment anyone carries it; and on every world there is a place
// for each thing that lives there, and for each item that comes from there, where it can be frozen (V). Filling
// every tube finishes everything there is. No drawing, no input; the state is plain data in state.ark.

import { ITEMS } from './items.js';
import { shipKeep } from './shipzone.js';
import { WORLDS } from './worlds.js';
import { shipPlace } from './primer.js';

// every species: [name, how it is built, its colour]
const LIVES = {
  Corona: [['RIBROLLER', 'wheel', [236, 120, 110]], ['CRESTWHEEL', 'wheel', [240, 170, 90]], ['NEEDLEFIN', 'fish', [150, 220, 255]], ['TWIN ORRERY', 'fly', [180, 160, 255]],
    ['IRISPOD', 'plant', [120, 220, 200]], ['SKITTERLEG', 'scuttle', [230, 90, 130]], ['STALKCOIL', 'worm', [200, 140, 220]], ['LANTERN ORRERY', 'fly', [255, 214, 120]],
    ['SPIRAL SENTINEL', 'plant', [150, 190, 255]], ['CLOTLING', 'ghost', [255, 170, 130]], ['HEARTSNAIL', 'snail', [220, 80, 90]], ['VEINSTRIDER', 'spider', [190, 70, 100]], ['RIMJAW', 'fish', [110, 150, 190]],
    ['DEEP STAR', 'star', [255, 150, 120]], ['SIPHON', 'plant', [150, 120, 210]], ['LEVIATHAN', 'worm', [90, 130, 170]]],
  Flesheng: [['MEATMITE', 'scuttle', [200, 110, 110]], ['SHOK', 'fish', [220, 90, 80]], ['WRANGLER', 'beast', [150, 60, 70]], ['PEST', 'scuttle', [190, 80, 100]]],
  Osseon: [['STILTON', 'spider', [220, 210, 190]], ['ACID RAY', 'fish', [120, 230, 190]], ['SOULMAW', 'beast', [226, 216, 190]]],
  Tempus: [['LUSK', 'star', [190, 170, 240]], ['FRAGSENSE', 'fly', [196, 150, 255]], ['ALLAY GHOST', 'ghost', [190, 220, 255]], ['THE PAUSE', 'spider', [92, 70, 124]], ['IVORY WORM', 'worm', [236, 228, 200]]],
  Vigil: [['VEYL', 'ghost', [230, 220, 240]], ['VIGIL GRAZER', 'beast', [180, 200, 220]], ['VESPER', 'fly', [240, 150, 210]]],
  Gambit: [['PAWNLING', 'hop', [236, 228, 208]], ['CHECKER BEETLE', 'scuttle', [60, 56, 66]], ['KNIGHT MOTH', 'fly', [230, 222, 200]], ['ROOK CRAB', 'scuttle', [200, 190, 170]], ['BOARD PIGEON', 'fly', [150, 146, 160]]],
  Circuitra: [['CURSOR MOUSE', 'hop', [200, 240, 255]], ['PIXEL CRAB', 'scuttle', [90, 220, 140]], ['GLOWFLY', 'fly', [255, 240, 120]], ['SOLDER SNAIL', 'snail', [180, 190, 200]],
    ['HOVER DRONE', 'fly', [120, 160, 200]], ['BUG', 'scuttle', [230, 80, 60]], ['WIRE SNAKE', 'worm', [240, 180, 60]], ['STATIC MOTH', 'fly', [170, 170, 220]]],
  Doodlum: [['PAPER CRANE', 'fly', [250, 250, 244]], ['SKETCH RABBIT', 'hop', [220, 216, 206]], ['DOODLE SNAIL', 'snail', [140, 200, 240]], ['SCRIBBLE BIRD', 'fly', [240, 120, 140]],
    ['PAINT BUG', 'scuttle', [140, 220, 90]], ['DOODLE HOUND', 'beast', [80, 76, 90]], ['INK BAT', 'fly', [50, 44, 80]]],
  Tesseron: [['HYPER MOTH', 'fly', [255, 170, 250]], ['SHEETBACK', 'beast', [120, 220, 255]], ['FOLD STALKER', 'spider', [230, 90, 160]], ['LATTICE CRAB', 'scuttle', [150, 240, 190]], ['SPARK DRIFTER', 'fly', [255, 240, 130]], ['DUNE FOLDER', 'hop', [220, 180, 130]]],
  Hollowhall: [['CANDLE SOUL', 'ghost', [255, 220, 150]], ['GHOST STAG', 'beast', [225, 216, 214]], ['SPIRIT MOUSE', 'hop', [200, 196, 230]], ['GRAVE CROW', 'fly', [96, 90, 130]], ['GHOST MOLE', 'hop', [170, 160, 170]]],
  Corridor: [['PAPER BIRD', 'fly', [240, 236, 220]], ['CHALK MOUSE', 'hop', [220, 220, 230]], ['ERASER BEETLE', 'scuttle', [230, 130, 150]], ['HOOKNECK', 'beast', [88, 110, 160]]],
  Mire: [['MIRE TOAD', 'hop', [110, 150, 80]], ['BOG HOPPER', 'hop', [92, 140, 60]], ['WILL MOTH', 'fly', [168, 232, 136]], ['REED HERON', 'beast', [140, 152, 164]], ['MUD EEL', 'worm', [70, 100, 90]], ['LEECH KNOT', 'worm', [120, 50, 70]], ['PAD TURTLE', 'snail', [76, 112, 72]], ['NEEDLEWING', 'fly', [60, 156, 196]], ['MOSS BOAR', 'beast', [106, 128, 70]], ['DEEP EYES', 'hop', [60, 90, 70]], ['BELLBACK', 'scuttle', [140, 170, 90]]],
  Midden: [['MIDDEN RAT', 'beast', [130, 116, 100]], ['SIFTER', 'ghost', [170, 120, 80]], ['CAN GULL', 'fly', [196, 200, 190]], ['TRASH CRAB', 'scuttle', [190, 120, 60]], ['TIN HOPPER', 'hop', [150, 170, 110]], ['SLUDGE SLUG', 'snail', [120, 160, 70]], ['RUBBISH ROACH', 'scuttle', [138, 74, 44]], ['BOTTLE HERMIT', 'snail', [90, 154, 106]], ['TIN FOX', 'beast', [184, 116, 44]], ['RAG KITE', 'fly', [122, 74, 134]], ['SPRING RAT', 'hop', [132, 120, 108]], ['LAMP GNAT', 'fly', [216, 208, 112]], ['OLD BOILER BADGER', 'beast', [140, 144, 152]], ['PEEPING CAN', 'hop', [160, 76, 64]]],
  Derma: [['KNUCKLE HULK', 'beast', [200, 112, 108]], ['GAPING MOUND', 'snail', [170, 84, 92]], ['BRISTLE BULL', 'beast', [150, 90, 80]], ['DERMA TICK', 'scuttle', [190, 130, 100]], ['CRAWLING SPINE', 'worm', [214, 120, 112]], ['STARER', 'spider', [200, 112, 108]], ['LISTENER', 'ghost', [220, 148, 134]], ['LEAPER', 'scuttle', [200, 96, 100]],
    ['PORELING', 'ghost', [232, 168, 150]], ['SKIN MOTH', 'fly', [236, 190, 170]], ['PORE WORM', 'worm', [210, 120, 130]], ['DUST MITE', 'scuttle', [216, 190, 150]], ['FUZZ HOPPER', 'hop', [200, 150, 120]],
    ['HAND SPIDER', 'spider', [204, 114, 108]], ['EAR CRAWLER', 'scuttle', [224, 140, 128]], ['FINGERLING', 'worm', [240, 172, 158]], ['BLINKER', 'ghost', [204, 114, 108]], ['MOUTHLET', 'hop', [190, 70, 80]], ['TONGUE SLUG', 'snail', [236, 150, 150]],
    ['NAIL BEETLE', 'scuttle', [250, 212, 208]], ['NOSE SNUFFLER', 'beast', [220, 140, 124]], ['TOOTH TICK', 'scuttle', [244, 236, 216]], ['EYELID MOTH', 'fly', [216, 128, 118]], ['SKIN MITE', 'scuttle', [190, 100, 96]]],
  Loom: [['SPINDLE SPIDER', 'spider', [196, 72, 66]], ['MOTH OF HOLES', 'fly', [214, 196, 160]], ['THREAD WORM', 'worm', [76, 128, 190]], ['BOBBIN BEETLE', 'scuttle', [222, 176, 70]]],
  Murmur: [['LISTENER KIT', 'beast', [150, 160, 178]], ['EAR BAT', 'fly', [226, 196, 190]], ['STILL TOAD', 'hop', [92, 98, 120]], ['HUSH MOTH', 'fly', [206, 214, 228]]],
  Lethe: [['BONE BIRD', 'fly', [236, 230, 214]], ['KEEPER', 'ghost', [232, 224, 216]], ['PALE MOTH', 'fly', [240, 232, 226]], ['VELVET HARE', 'hop', [170, 50, 66]], ['WICK SNAIL', 'snail', [244, 214, 150]], ['QUIET DEER', 'beast', [214, 196, 190]], ['KEYHOLE BEETLE', 'scuttle', [212, 168, 72]], ['RIBBON ADDER', 'worm', [224, 72, 112]], ['CANDLE WALKER', 'ghost', [236, 224, 204]], ['CLOCK MOUSE', 'hop', [168, 160, 180]], ['AIR KOI', 'fly', [240, 144, 76]], ['PARASOL CRANE', 'beast', [140, 44, 72]], ['BUTTON MITE', 'scuttle', [92, 124, 204]], ['PORCH CAT', 'beast', [90, 70, 110]], ['VELVET STAG', 'beast', [156, 36, 56]], ['LAMPLOOKER', 'scuttle', [190, 60, 80]],
    ['GRINNER', 'beast', [214, 200, 196]], ['FIVE LEGS', 'spider', [200, 180, 186]], ['LONG NECK', 'beast', [190, 150, 150]], ['EAR MOTH', 'fly', [224, 170, 170]], ['THE LOOKERS', 'ghost', [232, 224, 216]], ['BACKWARDS ONE', 'beast', [150, 110, 130]], ['PALE FEEDERS', 'worm', [236, 228, 220]], ['WRONG STAG', 'beast', [120, 50, 66]]],
  Empyrean: [['HALO STRIDER', 'spider', [255, 232, 170]], ['SERAPH JELLY', 'ghost', [230, 220, 255]], ['EYE WHEEL', 'wheel', [255, 210, 90]], ['CHOIR WORM', 'worm', [250, 236, 214]], ['TOWER SNAIL', 'snail', [214, 190, 240]], ['WINGED KNOT', 'fly', [255, 250, 236]]],
};

// where each item comes from; anything not named here waits in Empyrean
const FROM = {
  Flesheng: 'white_tissue tree_blood ocean_blood meatmite_treat mite_meat shok_meat',
  Corona: 'sample_pulse_bulb sample_orrery_bulb sample_fan_pearl sample_gristle_pearl sample_skitterleg sample_stalkcoil sample_tumor_lump sample_sac_fluid sample_suture_thread sample_bruise_jelly sample_fat_cell sample_nodule sample_clot_chunk sample_scab sample_blister_fluid sample_cyst_pearl sample_cilia_strand sample_pacemaker plateletswarm snail_meat',
  Osseon: 'sample_soul_glass sample_soul_ember sample_acid_pearl sample_fen_coral sample_lure_bulb sample_soul_cap sample_tide_orb sample_tide_pass sample_soul_crescent sample_eclipse_stone',
  Circuitra: 'data_shard grounding_rod root_key bug_shell scrap_metal battery_cell',
  Tempus: 'hourglass clock_gear time_fragment tockcoil echo_lantern gnomon_spine spire_wood fungus_cap basalt_chip dust_glass rime_crystal pale_glass marsh_moss echo_pod marsh_berry echo_fruit hollow_heart pause_flesh time_seed glowling chronoheart epoch_key deep_shard pause_core stillcharm',
  Vigil: 'vigil_levledge',
  Gambit: 'ebony_shard black_crown chess_map marble_chip lost_crown',
  Doodlum: 'crayon_stub graphite_chunk paint_tube',
  Null: 'null_heart',
  Swarm: 'microbot_clump',
  Slant: 'slant_knot slant_glint plumb_charm',
  Foldrock: 'fold_crease fold_scrap paper_crown',
};

const home = id => Object.keys(FROM).find(world => FROM[world].split(' ').includes(id)) ?? 'Empyrean';
let made = null;
/** Every tube: { key, kind: 'item' | 'life', id, name, world, shape, colour }. */
export function tubes() {
  made ??= [
    ...Object.keys(ITEMS).map(id => ({ key: `item:${id}`, kind: 'item', id, name: ITEMS[id][0].toUpperCase(), world: home(id) })),
    ...Object.entries(LIVES).flatMap(([world, list]) => list.map(([name, shape, colour]) => ({ key: `life:${name}`, kind: 'life', id: name, name, world, shape, colour }))),
  ];
  return made;
}

export const open = state => !!state.progress?.beaten;
export const has = (state, key) => !!state.ark?.got[key];
export const count = state => tubes().filter(t => has(state, t.key)).length;
/** The tubes of one world still empty. */
export const leftOn = (state, world) => tubes().filter(t => t.world === world && !has(state, t.key));
export const REACH = 100;

const say = (player, text) => { player.notice = text; player.noticeId++; };

function fill(state, key) {
  state.ark ??= { got: {}, done: false };
  if (state.ark.got[key]) return false;
  state.ark.got[key] = true;
  if (!state.ark.done && count(state) === tubes().length) {
    state.ark.done = true;
    for (const p of Object.values(state.players)) {
      p.talk = { n: (p.talk?.n ?? 0) + 1, lines: ['UNMAPPED+ COMPLETE.', 'Every item, and one of every living thing, safe in its tube.', 'You have finished literally everything there is.'] };
    }
  }
  return true;
}

/** Where the unfilled places of this world are, near the ship: [{ ...tube, x, y }]. */
export function places(state, player) {
  const world = WORLDS[state.landed], ws = state.worlds?.[state.landed];
  if (!open(state) || !world || !ws) return [];
  const ship = shipPlace(state), wide = world.mapW ?? 24000, tall = world.mapH ?? 18000;
  const keep = shipKeep(state);
  const blocked = (x, y) => {
    if (keep.touches(x, y)) return true;
    try { return world.solid(ws, x, y, player); } catch { return false; }
  };
  const out = [];
  tubes().filter(t => t.world === state.landed).forEach((t, k) => {
    if (has(state, t.key)) return;
    // a spiral round the ship, so that the first are close and the rest are a walk
    const a = k * 2.39996, far = 420 + k * 70;
    let x = 0, y = 0;
    for (let tries = 0; tries < 60; tries++) {
      x = Math.max(120, Math.min(wide - 120, ship.doorX + Math.cos(a + tries * 0.4) * (far + tries * 30)));
      y = Math.max(120, Math.min(tall - 120, ship.ground + Math.sin(a + tries * 0.4) * (far + tries * 30)));
      if (!blocked(x, y)) break;
    }
    out.push({ ...t, x: Math.round(x), y: Math.round(y) });
  });
  return out;
}

export function nearest(state, player) {
  let best = null, near = Infinity;
  for (const p of places(state, player)) {
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    if (d < near) [best, near] = [p, d];
  }
  return best ? { ...best, d: near } : null;
}

/** V: freeze what you are standing by. True if this was the Ark's command. */
export function arkCommand(state, player, c) {
  if (c.type !== 'arkFreeze') return false;
  if (!open(state) || player.area !== 'planet') return true;
  const at = nearest(state, player);
  if (!at || at.d > REACH) return true;
  fill(state, at.key);
  say(player, `${at.name} FROZEN (${count(state)}/${tubes().length})`);
  return true;
}

/** Anything the crew carry goes into its tube by itself. */
export function arkTick(state) {
  if (!open(state) || state.tick % 25 || !state.primer) return;
  const p = state.primer;
  for (const id of [...p.bag, ...p.cargo ?? [], ...p.tools]) {
    if (ITEMS[id] && fill(state, `item:${id}`)) {
      for (const q of Object.values(state.players)) say(q, `${ITEMS[id][0].toUpperCase()} ADDED TO THE ARK`);
    }
  }
}
