// Every piece of Lodestone, the metal planet, for the Test world's hall and the slideshow.

import { PIECES as P } from '../wildtwoart.js';

const D = 4, o = { d: D, low: P.low };
const plant = (name, k) => [name, () => P.metal(k), o];
export default [
  ['METAL TREES', [8000, 7670], [plant('BROAD TREE', 0), plant('WEEPING TREE', 1), plant('TALL TREE', 2), plant('OLD TREE', 3), plant('FORKED TREE', 14), plant('HANGING TREE', 15), plant('STEPPED TREE', 16), plant('BARE TREE', 17)]],
  ['METAL PLANTS', [11330, 5500], [plant('FERN', 4), plant('BUSH', 5), plant('GRASS', 6), plant('REEDS', 7), plant('BIG LEAF', 8), plant('FLOWERS', 9), plant('VINE', 10), plant('ROSETTE', 11), plant('CRYSTAL', 12), plant('BOULDER', 13)]],
  ['THE BEACON AND THE MAGNET', [8000, 6000], [
    ['BROKEN BEACON', () => P.stub(), { d: D, low: 1 }], ['BEACON, REBUILT', () => P.beacon(), { d: D, low: 1 }], ['THE MAGNET', () => P.magnet(), { d: D, low: 1 }],
    ['BROKEN GROUND', () => P.crack(), o], ['LEAPING POST', () => P.post('#e8762e'), o],
    ...['THE DISH', 'THE COIL', 'THE LAMP', 'THE STRUT', 'THE HEART'].map((n, i) => [n, () => P.part(i), o]),
  ]],
];