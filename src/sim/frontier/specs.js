// THE FRONTIER (web only): the galaxies beyond the first system. Pure data: each planet is one row, and the engine
// (world.js) builds the planet from it. No drawing, no input.
//
// A row: [name, system, level, blurb, palette (5 hex colours: dark, mid, light, flora, glow), ground pattern 0-9,
//         props (two of 0-9), creature 0-5, modules, the people, arrival text, ending text, [relic name, what it is]]
// Modules: nodes:NAME:N, fetch:NAME:N, lights, sequence, ferry, tide, patrol, folk:A/B/C, grow, maze
// (a planet joins 2 to 4 of them, and its altar wakes when all are done).

import { GALAXY_ROWS } from './galaxies.js';

export const GALAXIES = [
  { id: 'lantern', name: 'THE LANTERN REACH', voice: 'gxa', angle: 0.35, lore: [
    'A LANTERN IS LIT TO SAY: SOMEONE IS HOME.', 'THE REACH WAS ONE LONG STREET OF LIGHTS BEFORE THE DARK CAME BETWEEN THEM.',
    'EVERY WORLD HERE KEEPS A FLAME FOR THE NEXT. NONE KNOWS WHO KEEPS THE FIRST.', 'THE PEOPLE OF THE REACH WRITE LETTERS TO THE DARK. THE DARK SENDS NO REPLY, BUT IT READS THEM.',
    'A WICK ONLY GIVES LIGHT BY BURNING. THEY KNOW THIS AND LIGHT IT ANYWAY.', 'SOMEWHERE A LAMPLIGHTER WALKS THE WHOLE REACH ONCE A CENTURY. THEY HAVE NEVER MET.'] },
  { id: 'crown', name: 'THE HOLLOW CROWN', voice: 'gxb', angle: 1.55, lore: [
    'THE CROWN WAS A KINGDOM OF TWELVE WORLDS. NOW IT IS A SHELL, AND SOMETHING SITS INSIDE IT.', 'THEY CAME DOWN IN SILENCE, AND THE SKY WAS THE ONLY THING THAT SCREAMED.',
    'THE INVADERS DO NOT EAT, DO NOT SLEEP AND DO NOT LEAVE. THEY ONLY STAND GUARD OVER WHAT WAS THERE.', 'A RESISTANCE SIGN, SCRATCHED IN STONE: THEIR LIGHTS HAVE A BLIND SPOT WHEN THEY TURN.',
    'THE OCCUPIED WORLDS KEEP THEIR OLD NAMES. IT IS THE LAST THING THE INVADERS COULD NOT TAKE.', 'JAM THE JAMMER AND THE WORLD BREATHES AGAIN, FOR A WHILE.'] },
  { id: 'archipelago', name: 'THE SLOW ARCHIPELAGO', voice: 'gxc', angle: 2.65, lore: [
    'THE ARCHIPELAGO MOVES ONE ISLAND-WIDTH EVERY CENTURY. IT IS IN NO HURRY TO ARRIVE.', 'EVERY WORLD HERE IS ALIVE IN A SMALL, PATIENT WAY, AND NONE OF THEM HAS EVER BEEN IN A RUSH.',
    'THE TREES REMEMBER THE FIRST RAIN. THE ROCKS REMEMBER THE FIRST TREE.', 'IF YOU STAND STILL FOR A YEAR A WORLD HERE WILL GROW A SMALL PLANT ON YOUR SHOE.',
    'THE SLOW FOLK HAVE ONE WORD FOR HELLO AND GOODBYE. IT TAKES A DAY TO SAY.', 'DO NOT HURRY THEM. THEY HAVE SEEN WHAT HURRY MAKES.'] },
  { id: 'clockwork', name: 'THE CLOCKWORK VEIL', voice: 'gxd', angle: 3.75, lore: [
    'THE VEIL TICKS. IF YOU HOLD YOUR BREATH YOU CAN HEAR EVERY WORLD IN IT TURN.', 'SOMEONE WOUND IT UP. NOBODY HAS FOUND THE KEY, OR THE HAND.',
    'GEARS DO NOT HATE. THEY ONLY MESH, AND MOVE WHAT IS IN THEIR WAY.', 'A SMALL BRASS TAG ON EVERYTHING: PROPERTY OF THE FIRST CLOCKMAKER, RETURN IF FOUND.',
    'THE HOURS HERE ARE A DIFFERENT SIZE ON EVERY WORLD. THEY ALL ADD UP TO THE SAME DAY.', 'WHEN THE VEIL STOPS, SO DOES EVERYTHING THAT WAS EVER LATE.'] },
  { id: 'choir', name: 'THE DROWNED CHOIR', voice: 'gxe', angle: 4.85, lore: [
    'THE CHOIR SANK A MILLION YEARS AGO AND IS STILL SINGING, A LITTLE FLAT.', 'THE WATER CARRIES SOUND FASTER THAN LIGHT HERE. YOU HEAR THEM BEFORE YOU SEE THEM.',
    'EACH WORLD SINGS ONE NOTE. NO WORLD HAS EVER HEARD THE WHOLE SONG.', 'WHAT LIVES HERE LIVES BY THE TIDE, AND THE TIDE LIVES BY THE MOONS, AND THE MOONS BY THE SONG.',
    'DROWNED DOES NOT MEAN DEAD. IT MEANS THE WORLD HAS DECIDED TO HOLD ITS BREATH.', 'SING BACK. IT COUNTS.'] },
  { id: 'bazaar', name: 'THE LAST BAZAAR', voice: 'gxf', angle: 5.75, lore: [
    'THE BAZAAR HAS BEEN OPEN FOR NINE HUNDRED THOUSAND YEARS, AND NOBODY HAS EVER CLOSED A SALE.', 'EVERY STALL SELLS A THING THE BUYER ALREADY HAS. THE PRICE IS THE STORY OF HOW.',
    'THE TRADERS COUNT IN FAVOURS. A FAVOUR IS AN IOU WITH A FACE ON IT.', 'THE MARKET MOVES TO WHEREVER THE CROWD IS GOING. THE CROWD MOVES TO WHEREVER THE MARKET IS.',
    'HAGGLING IS A SACRED ART. TO PAY THE ASKING PRICE IS TO CALL A TRADER DULL.', 'THE LAST STALL SELLS CLOSING TIME. NOBODY HAS DARED TO BUY IT.'] },
];

const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
const R = 125000; // how far out the galaxies lie (space pixels)

function parse(row, g, order) {
  const [name, system, level, blurb, pal, ground, props, creature, mods, race, intro, end, relic] = row;
  return { name, galaxy: g.id, system, level, blurb, pal: pal.split(' ').map(hex), ground, props, creature, race, intro, end, relic, voice: g.voice,
    mods: mods.split(' ').map(m => { const [kind, a, b] = m.split(':'); return { kind, name: a, n: b ? +b : undefined }; }), order };
}

export const FRONTIER = [];
for (const g of GALAXIES) {
  const rows = GALAXY_ROWS[g.id] ?? [];
  const systems = [...new Set(rows.map(r => r[1]))];
  g.x = Math.round(Math.cos(g.angle) * R); g.y = Math.round(Math.sin(g.angle) * R);
  g.systems = systems;
  rows.forEach((row, i) => {
    const p = parse(row, g, i), si = systems.indexOf(p.system), inSys = rows.filter(r => r[1] === p.system), k = inSys.indexOf(row);
    const sa = si / systems.length * Math.PI * 2 + g.angle, sx = g.x + Math.cos(sa) * 9000, sy = g.y + Math.sin(sa) * 9000;
    const pa = k / inSys.length * Math.PI * 2 + si * 1.3;
    p.x = Math.round(sx + Math.cos(pa) * 2600); p.y = Math.round(sy + Math.sin(pa) * 2600);
    FRONTIER.push(p);
  });
}

export const FRONT_NAMES = FRONTIER.map(p => p.name);
const byName = new Map(FRONTIER.map(p => [p.name, p]));
export const specOf = name => byName.get(name) ?? null;
export const galaxyOf = name => { const p = byName.get(name); return p ? GALAXIES.find(g => g.id === p.galaxy) : null; };
