// THE RISEN: Saltmere's people, who grew into their rays so long ago that the two are one animal now.

const ART = [
  '..........hhhhhh..........',
  '.........hhhhhhhh.........',
  '.........hnnnnnnh.........',
  '.........hnennenh.........',
  '.........hnnnnnnh.........',
  '.......hhhhhhhhhhhh.......',
  '..........ssssss..........',
  'r.........ssssss.........r',
  'rr........ssssss........rr',
  '.rrr.....ssssssss.....rrr.',
  '..rrrrr.ssssssssss.rrrrr..',
  '..brrrrrrssssssssrrrrrrb..',
  '....bbrrrrrrrrrrrrrrbb....',
  '.......bbbbbbbbbbbb.......',
  '............rr............',
  '.............rr...........',
  '..............rrrr........',
];
const HOODS = ['#103e54', '#143a66', '#0f4a48'];
const made = new Map();

function sprite(kind) {
  let image = made.get(kind);
  if (image) return image;
  image = Object.assign(document.createElement('canvas'), { width: 26, height: ART.length });
  const c = image.getContext('2d'), ink = { h: HOODS[kind], s: '#1e6076', n: '#06161f', e: '#ffe874', r: '#168080', b: '#96e2cc' };
  ART.forEach((row, y) => [...row].forEach((ch, x) => { if (ink[ch]) { c.fillStyle = ink[ch]; c.fillRect(x, y, 1, 1); } }));
  made.set(kind, image);
  return image;
}

/** One of the Risen, floating with the middle of its wings at (x, y). `px` is the size of one of its dots. */
export function rayfolk(ctx, x, y, { i = 0, flip = false, clock = 0, px = 4 } = {}) {
  const bob = Math.round(Math.sin(clock / 16 + i * 1.9)) * px, w = 26 * px, h = ART.length * px;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(12,72,156,0.4)';
  ctx.fillRect(Math.round(x - w * 0.32), Math.round(y + px * 5), Math.round(w * 0.64), px * 2);
  ctx.translate(Math.round(x), Math.round(y - px * 11 + bob));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sprite(i % HOODS.length), -w / 2, 0, w, h);
  ctx.restore();
}
