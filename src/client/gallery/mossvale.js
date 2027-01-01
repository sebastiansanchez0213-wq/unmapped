// Every piece of Mossvale, the moss planet, for the Test world's hall and the slideshow. Its marsh animals are Stormloom's.

import { PIECES as P } from '../wildtwoart.js';
import { standPicture } from '../stormstands.js';

const D = 4, o = { d: D, low: P.low };
const plant = (name, k) => [name, () => P.mossy(k), o];
export default [
  ['THE GREAT TREE', [8000, 5330], [['GREAT TREE, SICK', () => P.great(0), { d: D, low: 4 }], ['GREAT TREE, HEALED', () => P.great(1), { d: D, low: 4 }], ['GLOW BERRIES', () => P.bunch(), o]]],
  ['MOSS TREES', [4170, 3000], [plant('ROUND TREE', 0), plant('TWO-CROWN TREE', 1), plant('TALL THIN TREE', 2), plant('BROAD TREE', 3), plant('WEEPING TREE', 12), plant('TWIN TREE', 13), plant('TEAL CAPS', 14), plant('VIOLET CAPS', 15)]],
  ['MOSS PLANTS', [10500, 8670], [plant('CUSHION 1', 4), plant('CUSHION 2', 5), plant('TUFT 1', 6), plant('TUFT 2', 7), plant('YELLOW HEADS', 8), plant('GLOW BUDS', 9), plant('OPEN POD', 10), plant('OLD STONES', 11), plant('CATTAILS', 16), plant('MEADOW FLOWERS', 17), plant('LILY POOL', 18)]],
  ['THE CURE AND THE SICKNESS', [8000, 9830], [['POWDER BEDS', () => P.beds(), { d: D, low: 4 }], ['POWDER POUCH', () => P.pouch(6), { d: D, low: 1 }], ['POURED POWDER', () => P.dust(), o], ['SICK MOSS 1', () => P.patch(0), o], ['SICK MOSS 2', () => P.patch(1), o], ['SICK MOSS 3', () => P.patch(2), o]]],
];