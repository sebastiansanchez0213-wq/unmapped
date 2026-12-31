// Hush: the Quiet One, drawn. Tall, thin, nearly no colour, blades for hands, and where a face should be, one great ear.
// 4 pixels a dot, one picture a pose, facing west. Its feet are 3 dots above the picture's bottom edge.

import * as K from './dots.js';

const { tone, hash, sow, dot, rect, line, poly, bar, picture } = K;
const PELT = '#a8a0bc', DARK = '#5c5478', BONE = '#ece6dc', EAR = '#d8b8cc', INK = '#1a0c28';
const pelt = (x, y, c) => { const r = ((y % 5) + 5) % 5, h = hash(x, y >> 1, 101); return r === 0 ? tone(c, -0.3) : r === 1 && h > 0.4 ? tone(c, 0.2) : h < 0.1 ? tone(c, -0.18) : c; };
/** A blade: from the wrist (x, y) to its point (u, v), bellied to one side. */
const blade = (x, y, u, v, side) => {
  const dx = u - x, dy = v - y, d = Math.hypot(dx, dy) || 1, nx = -dy / d * side, ny = dx / d * side;
  poly([[x - nx * 2, y - ny * 2], [x + dx * 0.3 + nx * 5, y + dy * 0.3 + ny * 5], [x + dx * 0.65 + nx * 6, y + dy * 0.65 + ny * 6], [u, v], [x + dx * 0.6 + nx, y + dy * 0.6 + ny], [x + dx * 0.25 - nx, y + dy * 0.25 - ny]], BONE, (p, q, c) => { const k = ((p - x) * nx + (q - y) * ny); return k > 3.6 ? '#ffffff' : k < 1.4 ? tone(c, -0.26) : (Math.round((p - x) * dx + (q - y) * dy) % 97) < 9 ? tone(c, -0.16) : c; }, { rag: 0, edge: '#4a3c5c' });
};
/** The ear: tall, torn at the tip, folds going in, and in the middle, nothing. */
function ear(x, y, w, h, lean = 0) {
  const S = [[-0.3, 0.5], [-0.8, 0.3], [-0.82, 0.12], [-1.06, 0.02], [-1.08, -0.22], [-0.9, -0.24], [-0.86, -0.5], [-0.6, -0.54], [-0.56, -0.74], [-0.2, -0.78], [-0.1, -1.02], [0.12, -0.84], [0.34, -1.12], [0.5, -0.8], [0.7, -0.76], [0.74, -0.46], [0.98, -0.42], [0.96, -0.02], [0.78, 0.02], [0.72, 0.26], [0.4, 0.3], [0.3, 0.5]];
  const at = (k, dx, dy) => S.map(([p, q]) => [x + dx + p * w * k + (q < 0 ? lean * -q * k : 0), y + dy + h * 0.1 + (q - 0.1) * h * k]);
  poly(at(1, 0, 0), PELT, (p, q, c) => ((p * 2 + q) % 9 === 0 ? tone(c, -0.24) : pelt(p, q, c)), { rag: 0.3 });
  poly(at(0.8, 0.6, 0), tone(EAR, -0.2), (p, q, c) => ((p + (q >> 2)) % 5 === 0 ? tone(c, -0.2) : c), { bare: true, light: 0, shade: 0.24, rag: 0.2 });
  poly(at(0.62, 1, 0.6), EAR, null, { bare: true, light: 0.34, shade: 0.1, rag: 0.2 });
  poly(at(0.44, 0.4, 1.2), tone(EAR, -0.42), null, { bare: true, light: 0, shade: 0.2, rag: 0 });
  poly(at(0.29, 0.8, 1.6), INK, null, { bare: true, light: 0, shade: 0, rag: 0 });
  poly([[x - w * 0.62, y + h * 0.36], [x - w * 0.6, y + h * 0.1], [x - w * 0.36, y + h * 0.04], [x - w * 0.22, y + h * 0.2], [x - w * 0.3, y + h * 0.44]], tone(PELT, 0.1)); // the little flap that closes when it does not want to know
}
/** pose: stand, step, crouch, fly, stuck, raise, sweep, rear, nod. */
export const quiet = pose => picture(`hush quiet ${pose}`, 112, 128, () => {
  sow(9); K.rough(0.2); const x = 56, b = 124;
  const P = { stand: [40, -9], step: [39, -11], nod: [39, -12], crouch: [21, 4], fly: [46, -6], stuck: [24, -8], raise: [36, 2], sweep: [27, -6], rear: [46, 4] }[pose], H = P[0], sh = [x + P[1], b - H - 24], hip = [x + 2, b - H];
  const fly = pose === 'fly', leg = (s, far) => { const c = far ? tone(DARK, -0.1) : tone(PELT, -0.16), spread = pose === 'crouch' || pose === 'stuck' || pose === 'sweep' ? 17 : 9, st = pose === 'step' ? s * 5 : 0; if (fly) bar([[hip[0] + s * 3, hip[1], 2.6], [hip[0] + 14 + s * 4, hip[1] + 6, 2], [hip[0] + 8 + s * 5, hip[1] + 18, 1.6], [hip[0] + 19 + s * 5, hip[1] + 27, 1]], c, pelt); else { bar([[hip[0] + s * 3, hip[1], 3], [x + s * spread - 7, b - H * 0.6, 2.2], [x + s * (spread - 4) + st + 8, b - 13, 1.6], [x + s * (spread - 3) + st - 2, b - 1, 1.4]], c, pelt); for (const q of [-5, -2, 1]) line(x + s * (spread - 3) + st + q, b, x + s * (spread - 3) + st + q - 2, b + 1, INK); } };
  leg(1, true); leg(-1, false);
  // arms: shoulder, elbow, wrist, and the point of the blade, for the far one and the near one
  const A = { stand: [[[13, 8], [10, -8], [17, 26]], [[-15, 9], [-13, -7], [-21, 27]]], step: [[[13, 9], [11, -7], [19, 25]], [[-15, 8], [-14, -8], [-23, 25]]], nod: [[[13, 8], [10, -8], [17, 26]], [[-14, 10], [-8, -2], [-24, 20]]], crouch: [[[16, 2], [23, -14], [36, -42]], [[-14, 2], [-20, -16], [-29, -46]]], fly: [[[14, -8], [22, -22], [8, -48]], [[-14, -9], [-22, -21], [-44, -38]]], stuck: [[[16, 2], [20, 18], [30, 47]], [[-13, 4], [-18, 18], [-27, 47]]], raise: [[[15, -4], [24, -18], [46, -36]], [[-15, -4], [-24, -18], [-45, -38]]], sweep: [[[14, 12], [24, 22], [50, 27]], [[-14, 12], [-22, 22], [-47, 30]]], rear: [[[13, 6], [16, 20], [9, 48]], [[-13, 7], [-17, 21], [-12, 50]]] }[pose];
  const arm = ([e, w, t], s, far) => { const at = ([p, q]) => [sh[0] + p, sh[1] + q]; bar([[sh[0] + s * 5, sh[1] + 2, 2.6], [...at(e), 2], [...at(w), 1.7]], far ? tone(DARK, 0.1) : tone(PELT, -0.08), pelt); blade(...at(w), ...at(t), s); };
  arm(A[0], 1, true);
  poly([[hip[0] - 5, hip[1] + 4], [sh[0] - 8, sh[1] + 12], [sh[0] - 9, sh[1]], [sh[0] + 9, sh[1]], [sh[0] + 9, sh[1] + 12], [hip[0] + 6, hip[1] + 4]], PELT, (p, q, c) => { const m = ((q - sh[1]) % 6 + 6) % 6; return m < 2 && Math.abs(p - sh[0]) < 7 ? tone(DARK, 0.1) : pelt(p, q, c); });
  for (let k = -11; k < 12; k += 3) { const l = 6 + Math.floor(hash(k, 4, 102) * 6); poly([[sh[0] + k - 3, sh[1] - 2], [sh[0] + k + 3, sh[1] - 2], [sh[0] + k + 1, sh[1] + l]], tone(PELT, k % 2 ? 0.16 : -0.12), null, { rag: 0 }); }
  for (let k = -7; k < 8; k++) dot(sh[0] + k, sh[1] + (Math.abs(k) > 4 ? 0 : 1), (k + 20) % 3 ? '#e8b040' : '#fff0b0'); // a turn of its own string, spun like a web
  const up = pose === 'rear' ? -4 : 0, tip = pose === 'nod' ? 9 : pose === 'fly' ? -6 : 0; bar([[sh[0], sh[1], 2.6], [sh[0] - 2 + tip * 0.3, sh[1] - 6 + up, 2.2]], PELT, pelt);
  ear(sh[0] - 2 + tip * 0.6, sh[1] - 20 + up + (pose === 'nod' ? 2 : 0), pose === 'rear' ? 19 : 16, pose === 'rear' ? 32 : 28, tip);
  if (pose === 'rear') for (const [q, r] of [[-24, -34], [22, -36], [-27, -20], [25, -18]]) { rect(sh[0] + q, sh[1] + r, 5, 1, '#ffffff'); rect(sh[0] + q + 2, sh[1] + r - 2, 1, 5, '#ffffff'); }
  arm(A[1], -1, false);
  if (pose === 'stuck') for (const s of [-28, 30]) for (let k = -5; k < 6; k += 2) line(x + P[1] + s, b - 1, x + P[1] + s + k * 1.6, b - 4 - (k & 3), '#e8b040');
  K.rough(0);
});
export const POSES = ['stand', 'step', 'crouch', 'fly', 'stuck', 'raise', 'sweep', 'rear', 'nod'];
/** Which picture belongs to what it is doing, in the hollow, over the valley and in the fight. */
export function poseOf(o, beat) {
  const walk = Math.floor(beat / 14) % 2 ? 'step' : 'stand';
  return { roam: walk, seek: walk, listen: o.nod > 0 ? 'nod' : 'stand', sniff: Math.floor(beat / 40) % 2 ? 'nod' : 'stand', watch: Math.floor(beat / 90) % 3 ? 'stand' : 'nod', turn: 'nod', crouch: 'crouch', fly: 'fly', stuck: 'stuck', recover: 'sweep', rear: 'rear', hark: 'nod', stalk: walk, cut: 'sweep', pounce: 'sweep', leave: 'fly', fall: 'fly' }[o.s] ?? (o.s === 'raise' ? (o.st > 32 ? 'sweep' : 'raise') : 'stand');
}
export const sheet = () => POSES.map(p => [p, quiet(p), 3]);
