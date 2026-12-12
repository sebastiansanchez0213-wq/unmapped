// THE BLACK KING (ChessEngine.java and ChessDuel.java): a real game of chess, played on this screen only. You are
// white with the army you freed; he has his whole army. Click a piece then a square, or arrows and E; hold R to resign.
// A move is [from, to, promotion, flags] on 64 squares, rank 0 white's back rank; +n white, -n black.

import { VIEW_W } from '../sim/space.js';
import { piece, pieceShadow } from './chessart.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;
const KN = [17, 15, 10, 6, -17, -15, -10, -6], KNF = [1, -1, 2, -2, -1, 1, -2, 2];
const DIRS = [9, 7, -9, -7, 8, -8, 1, -1], DIRF = [1, -1, -1, 1, 0, 0, 1, -1];
const LETTER = ['', '', 'N', 'B', 'R', 'Q', 'K'];
const VAL = [0, 100, 310, 330, 500, 920, 0];
const PST_P = [0,0,0,0,0,0,0,0, 4,4,4,-8,-8,4,4,4, 4,2,6,10,10,6,2,4, 2,2,10,22,22,10,2,2, 6,6,14,26,26,14,6,6, 14,14,22,32,32,22,14,14, 40,40,40,44,44,40,40,40, 0,0,0,0,0,0,0,0];
const PST_N = [-30,-18,-12,-12,-12,-12,-18,-30, -18,-6,0,4,4,0,-6,-18, -12,4,10,14,14,10,4,-12, -12,6,14,18,18,14,6,-12, -12,6,14,18,18,14,6,-12, -12,4,10,14,14,10,4,-12, -18,-6,0,4,4,0,-6,-18, -30,-18,-12,-12,-12,-12,-18,-30];
const PST_C = [-6,-4,-4,-4,-4,-4,-4,-6, -4,2,0,0,0,0,2,-4, -4,4,6,6,6,6,4,-4, -4,0,8,10,10,8,0,-4, -4,0,8,10,10,8,0,-4, -4,4,6,6,6,6,4,-4, -4,2,0,0,0,0,2,-4, -6,-4,-4,-4,-4,-4,-4,-6];
const PST_K = [8,16,4,0,0,4,16,8, 4,4,-4,-8,-8,-4,4,4, -8,-12,-16,-20,-20,-16,-12,-8, -16,-20,-24,-28,-28,-24,-20,-16, -20,-24,-28,-32,-32,-28,-24,-20, -20,-24,-28,-32,-32,-28,-24,-20, -20,-24,-28,-32,-32,-28,-24,-20, -20,-24,-28,-32,-32,-28,-24,-20];

export class Engine {
  constructor() {
    Object.assign(this, { sq: new Array(64).fill(0), side: 1, castle: 0, ep: -1, plies: 0 });
  }
  copy() {
    const e = new Engine();
    e.sq = this.sq.slice();
    Object.assign(e, { side: this.side, castle: this.castle, ep: this.ep, plies: this.plies });
    return e;
  }
  /** Black has its whole army; white has its king and what the player has freed. */
  setup({ pawns, knights, bishops, rooks, queen, memory }) {
    const sq = this.sq.fill(0);
    if (memory) { // the end of your game with him, as the Puppet Master remembers it
      Object.assign(sq, { 0: 4, 1: 2, 3: 5, 4: 6, 7: 4, 11: 1, 12: 1, 48: -1, 49: -1, 53: -1, 54: -1, 55: -1, 58: -3, 59: -5, 60: -6, 62: -2 });
      Object.assign(this, { castle: 0, side: 1, ep: -1, plies: 0 });
      return this;
    }
    [4, 2, 3, 5, 6, 3, 2, 4].forEach((p, f) => { sq[56 + f] = -p; sq[48 + f] = -1; });
    sq[4] = 6;
    if (rooks) sq[0] = sq[7] = 4;
    if (knights) sq[1] = sq[6] = 2;
    if (bishops) sq[2] = sq[5] = 3;
    if (queen) sq[3] = 5;
    const order = [3, 4, 2, 5, 1, 6, 0, 7]; // the centre pawns first
    for (let k = 0; k < Math.min(8, pawns); k++) sq[8 + order[k]] = 1;
    Object.assign(this, { castle: (rooks ? 3 : 0) | 12, side: 1, ep: -1, plies: 0 });
    return this;
  }
  attacked(s, by) {
    const sq = this.sq, f = s & 7, pr = by === 1 ? s - 8 : s + 8;
    if (pr >= 0 && pr < 64 && ((f > 0 && sq[pr - 1] === by) || (f < 7 && sq[pr + 1] === by))) return true;
    for (let k = 0; k < 8; k++) {
      const t = s + KN[k], tf = f + KNF[k];
      if (t >= 0 && t < 64 && tf >= 0 && tf < 8 && sq[t] === 2 * by) return true;
    }
    for (let k = 0; k < 8; k++) {
      let t = s, tf = f;
      for (;;) {
        t += DIRS[k];
        tf += DIRF[k];
        if (t < 0 || t >= 64 || tf < 0 || tf > 7) break;
        const p = sq[t];
        if (p === 0) continue;
        if (p * by > 0 && (Math.abs(p) === 5 || Math.abs(p) === (k < 4 ? 3 : 4))) return true;
        break;
      }
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tf = f + dx, t = s + dy * 8 + dx;
        if ((dx || dy) && tf >= 0 && tf < 8 && t >= 0 && t < 64 && sq[t] === 6 * by) return true;
      }
    }
    return false;
  }
  kingSq(s) { return this.sq.indexOf(6 * s); }
  inCheck(s) { const k = this.kingSq(s); return k >= 0 && this.attacked(k, -s); }
  legal() {
    const side = this.side;
    return this.pseudo().filter(m => {
      const e = this.copy();
      e.make(m);
      return !e.inCheck(side);
    });
  }
  pseudo() {
    const sq = this.sq, s = this.side, list = [];
    const add = (f, t, promo = 0, flags = 0) => list.push([f, t, promo, flags]);
    for (let i = 0; i < 64; i++) {
      const p = sq[i];
      if (p * s <= 0) continue;
      const a = Math.abs(p), f = i & 7;
      if (a === 1) {
        const dir = s * 8, t = i + dir, last = s === 1 ? 7 : 0, start = s === 1 ? 1 : 6;
        if (t >= 0 && t < 64 && sq[t] === 0) {
          add(i, t, (t >> 3) === last ? 5 : 0);
          if ((i >> 3) === start && sq[t + dir] === 0) add(i, t + dir, 0, F_DOUBLE);
        }
        for (const dx of [-1, 1]) {
          const tf = f + dx, c = i + dir + dx;
          if (tf < 0 || tf > 7 || c < 0 || c >= 64) continue;
          if (sq[c] * s < 0) add(i, c, (c >> 3) === last ? 5 : 0, F_CAPTURE);
          else if (c === this.ep) add(i, c, 0, F_CAPTURE | F_EP);
        }
      } else if (a === 2) {
        for (let k = 0; k < 8; k++) {
          const t = i + KN[k], tf = f + KNF[k];
          if (t >= 0 && t < 64 && tf >= 0 && tf < 8 && sq[t] * s <= 0) add(i, t, 0, sq[t] ? F_CAPTURE : 0);
        }
      } else if (a === 6) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const tf = f + dx, t = i + dy * 8 + dx;
            if ((dx || dy) && tf >= 0 && tf <= 7 && t >= 0 && t < 64 && sq[t] * s <= 0) add(i, t, 0, sq[t] ? F_CAPTURE : 0);
          }
        }
        const home = s === 1 ? 4 : 60;
        if (i === home && !this.attacked(home, -s)) { // castling
          if ((this.castle & (s === 1 ? 1 : 4)) && sq[home + 3] === 4 * s && !sq[home + 1] && !sq[home + 2] && !this.attacked(home + 1, -s) && !this.attacked(home + 2, -s)) add(i, home + 2, 0, F_CASTLE);
          if ((this.castle & (s === 1 ? 2 : 8)) && sq[home - 4] === 4 * s && !sq[home - 1] && !sq[home - 2] && !sq[home - 3] && !this.attacked(home - 1, -s) && !this.attacked(home - 2, -s)) add(i, home - 2, 0, F_CASTLE);
        }
      } else {
        for (let k = a === 4 ? 4 : 0; k < (a === 3 ? 4 : 8); k++) {
          let t = i, tf = f;
          for (;;) {
            t += DIRS[k];
            tf += DIRF[k];
            if (t < 0 || t >= 64 || tf < 0 || tf > 7 || sq[t] * s > 0) break;
            add(i, t, 0, sq[t] ? F_CAPTURE : 0);
            if (sq[t]) break;
          }
        }
      }
    }
    return list;
  }
  /** Plays a move (no legality check). Returns what was taken. */
  make([f, t, promo, flags]) {
    const sq = this.sq, p = sq[f];
    let taken = sq[t];
    sq[t] = p;
    sq[f] = 0;
    if (flags & F_EP) { const c = t - 8 * this.side; taken = sq[c]; sq[c] = 0; }
    if (promo) sq[t] = promo * this.side;
    if (flags & F_CASTLE) {
      if (t > f) { sq[f + 1] = sq[f + 3]; sq[f + 3] = 0; }
      else { sq[f - 1] = sq[f - 4]; sq[f - 4] = 0; }
    }
    this.ep = flags & F_DOUBLE ? (f + t) / 2 : -1;
    if (Math.abs(p) === 6) this.castle &= this.side === 1 ? ~3 : ~12;
    for (const [corner, bit] of [[0, 2], [7, 1], [56, 8], [63, 4]]) if (f === corner || t === corner) this.castle &= ~bit;
    this.side = -this.side;
    this.plies++;
    return taken;
  }
  /** The board from white's side: material and placement. */
  eval() {
    let s = 0;
    for (let i = 0; i < 64; i++) {
      const p = this.sq[i];
      if (!p) continue;
      const a = Math.abs(p), at = p > 0 ? i : (7 - (i >> 3)) * 8 + (i & 7);
      const v = VAL[a] + (a === 1 ? PST_P[at] : a === 2 ? PST_N[at] : a === 6 ? PST_K[at] : PST_C[at]);
      s += p > 0 ? v : -v;
    }
    return s;
  }
  /** Best captures first (the most taken by the least), then promotions, then the rest. */
  ordered(moves) {
    const rank = ([f, t, promo, flags]) => (promo ? 9000 : 0) + (flags & F_CAPTURE ? 1000 + 10 * VAL[Math.abs(this.sq[t]) || 1] - Math.abs(this.sq[f]) : 0);
    return moves.sort((a, b) => rank(b) - rank(a));
  }
  /** The board after a move, or null if it would leave the mover in check. */
  after(m) {
    const e = this.copy();
    e.make(m);
    return e.inCheck(this.side) ? null : e;
  }
  /** Past the horizon only the captures are played out, so he does not stop half way through an exchange. */
  quiet(alpha, beta, left) {
    const stand = this.eval() * this.side;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (!left) return alpha;
    for (const m of this.ordered(this.pseudo().filter(x => x[3] & F_CAPTURE))) {
      const e = this.after(m);
      if (!e) continue;
      const v = -e.quiet(-beta, -alpha, left - 1);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  search(depth, alpha, beta) {
    if (depth === 0) {
      if (this.inCheck(this.side) && !this.legal().length) return -100000 + this.plies;
      return this.quiet(alpha, beta, 6);
    }
    let any = false;
    for (const m of this.ordered(this.pseudo())) {
      const e = this.after(m);
      if (!e) continue;
      any = true;
      const v = -e.search(depth - 1, -beta, -alpha);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    if (!any) return this.inCheck(this.side) ? -100000 + this.plies : 0;
    return alpha;
  }
  /** His move: three deep (four when the board is thin) with the exchanges played out; rarely his second best. */
  think(blunder, deeper = 0) {
    const moves = this.ordered(this.legal());
    if (moves.length === 0) return null;
    const depth = (this.sq.filter(Boolean).length <= 12 ? 4 : 3) + deeper;
    let best = -1000000, second = null, pick = null;
    for (const m of moves) {
      const e = this.copy();
      e.make(m);
      // a window just under the best so far: close seconds are still scored truly enough to choose between
      const v = -e.search(depth - 1, -1000000, -(best - 40)) + Math.floor(Math.random() * 7) - 3;
      if (v > best) { second = pick; best = v; pick = m; } else second ??= m;
    }
    return second && best < 50000 && Math.random() < blunder ? second : pick;
  }
  notation([f, t, promo, flags]) {
    const p = Math.abs(this.sq[f]);
    if (flags & F_CASTLE) return t > f ? 'O-O' : 'O-O-O';
    const dst = 'ABCDEFGH'[t & 7] + ((t >> 3) + 1), cap = flags & F_CAPTURE;
    const s = p === 1 ? (cap ? `${'ABCDEFGH'[f & 7]}X` : '') + dst : LETTER[p] + (cap ? 'X' : '') + dst;
    return promo ? `${s}=Q` : s;
  }
}

// ---- the duel ----

const W = 600, H = 400, S = 38, BX = 26, BY = 66, SCALE = VIEW_W / W;
const [INTRO, PLAYER, MOVING, THINK, HAND, OVER] = [0, 1, 2, 3, 4, 5];
const cx = s => BX + (s & 7) * S + S / 2;
const cy = s => BY + (7 - (s >> 3)) * S + S / 2;

export class ChessDuel {
  constructor(army) {
    this.game = new Engine().setup(army);
    Object.assign(this, {
      state: INTRO, t: 0, clock: 0, result: 0, curX: 4, curY: 1, sel: -1, targets: [], keyWait: 0, resignHold: 0, shake: 0, checkFlash: 0,
      banner: '', banT: 0, endT: 0, cracks: 0, log: [], byYou: [], byHim: [], bits: [], lastFrom: -1, lastTo: -1, move: null, moving: 0,
      length: 12, handX: 520, handY: 200, handTX: 520, handTY: 200,
    });
    sfx('slam', 90);
  }

  say(text, ticks) { this.banner = text; this.banT = ticks; }

  /** Auto play: the clicks it would make for your side. */
  botInput() {
    const input = { held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { x: 0, y: 0, down: false, inside: false } };
    const click = s => input.downs.push({ x: cx(s) * SCALE, y: cy(s) * SCALE });
    if (this.state === OVER) input.pressed.add('e');
    else if (this.state === PLAYER && this.t > 20) {
      if (this.sel >= 0 && this.plan?.[0] === this.sel) { click(this.plan[1]); this.plan = null; }
      else if (this.sel >= 0) { this.sel = -1; this.targets = []; }
      else {
        this.plan = this.game.think(0);
        if (this.plan) click(this.plan[0]);
      }
    }
    return input;
  }

  /** One tick. Returns 1 (you won), -1 (he did) or 2 (a draw) when it is over, else undefined. */
  update(input) {
    this.clock++;
    this.t++;
    for (const key of ['shake', 'checkFlash', 'banT']) if (this[key] > 0) this[key]--;
    for (const b of this.bits) { b.x += b.vx; b.y += b.vy; b.vy += 0.25; b.life--; }
    this.bits = this.bits.filter(b => b.life > 0);
    this.handX += (this.handTX - this.handX) * 0.18;
    this.handY += (this.handTY - this.handY) * 0.18;
    const t = this.t;
    if (this.state === INTRO) {
      if (t === 1) this.say('THE BLACK KING', 150);
      if (t > 110) { this.state = PLAYER; this.t = 0; this.say('YOUR MOVE', 60); }
    } else if (this.state === PLAYER) this.play(input);
    else if (this.state === MOVING) {
      if (t >= this.length) this.finishMove();
    } else if (this.state === THINK) {
      this.handTX = 470 + Math.sin(this.clock * 0.05) * 10;
      this.handTY = 196 + Math.cos(this.clock * 0.07) * 6;
      if (t === 2) this.pending = this.game.think(0.04);
      if (t >= 40 && this.pending) {
        Object.assign(this, { move: this.pending, moving: this.game.sq[this.pending[0]], state: HAND, t: 0, pending: null });
        sfx('reel', 60);
      }
    } else if (this.state === HAND) {
      const [f, to] = this.move;
      if (t < 16) { this.handTX = cx(f); this.handTY = cy(f) - 14; } // reach for it
      else if (t < 38) { // carry it
        const k = (t - 16) / 22;
        this.handX = this.handTX = cx(f) + (cx(to) - cx(f)) * k;
        this.handY = this.handTY = cy(f) + (cy(to) - cy(f)) * k - 14 - Math.sin(k * Math.PI) * 30;
      } else { this.handTX = 470; this.handTY = 196; }
      if (t === 38) this.finishMove();
    } else {
      this.endT++;
      if (this.result === 1 && this.endT % 6 === 0 && this.endT < 160) {
        for (let k = 0; k < 10; k++) this.bits.push({ x: 410 + Math.random() * 120, y: 60 + Math.random() * 160, vx: Math.random() * 6 - 3, vy: -Math.random() * 5, life: 60, c: Math.random() < 0.5 ? [58, 48, 72] : [220, 50, 70] });
      }
      if (this.endT > 90 && (['e', ' ', 'enter'].some(k => input.pressed.has(k)) || input.downs.length > 0)) return this.result;
    }
  }

  play(input) {
    const { held, pressed } = input;
    if (held.has('r')) {
      if (++this.resignHold > 90) {
        Object.assign(this, { result: -1, state: OVER, endT: 0 });
        this.say('YOU RESIGN', 200);
        sfx('death', 70);
        return;
      }
    } else this.resignHold = 0;
    if (this.keyWait > 0) this.keyWait--;
    const any = (a, b) => (held.has(a) || held.has(b) ? 1 : 0);
    const dx = any('arrowright', 'd') - any('arrowleft', 'a'), dy = any('arrowup', 'w') - any('arrowdown', 's');
    if ((dx || dy) && this.keyWait === 0) {
      this.curX = Math.max(0, Math.min(7, this.curX + dx));
      this.curY = Math.max(0, Math.min(7, this.curY + dy));
      this.keyWait = 7;
      sfx('tip', 25);
    }
    if (!dx && !dy) this.keyWait = 0;
    let pick = ['e', ' ', 'enter'].some(k => pressed.has(k));
    for (const c of input.downs) {
      const x = c.x / SCALE, y = c.y / SCALE;
      if (x >= BX && x < BX + 8 * S && y >= BY && y < BY + 8 * S) {
        this.curX = Math.floor((x - BX) / S);
        this.curY = 7 - Math.floor((y - BY) / S);
        pick = true;
      }
    }
    if (!pick) return;
    const s = this.curY * 8 + this.curX;
    if (this.sel >= 0 && this.targets.includes(s)) {
      const move = this.game.legal().find(m => m[0] === this.sel && m[1] === s);
      if (move) {
        Object.assign(this, { move, moving: this.game.sq[move[0]], length: 12, state: MOVING, t: 0, sel: -1, targets: [] });
        return;
      }
    }
    if (this.game.sq[s] > 0) {
      this.sel = s;
      this.targets = this.game.legal().filter(m => m[0] === s).map(m => m[1]);
      sfx(this.targets.length === 0 ? 'deny' : 'select', 50);
    } else { this.sel = -1; this.targets = []; }
  }

  finishMove() {
    const game = this.game, m = this.move, to = m[1], note = game.notation(m), white = game.side === 1;
    const taken = game.make(m);
    this.lastFrom = m[0];
    this.lastTo = to;
    if (taken) {
      (white ? this.byYou : this.byHim).push(Math.abs(taken));
      for (let k = 0; k < 26; k++) {
        const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 4;
        const colours = taken > 0 ? [[236, 226, 200], [180, 168, 144]] : [[58, 48, 72], [122, 106, 144]];
        this.bits.push({ x: cx(to), y: cy(to), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 30 + Math.random() * 25, c: colours[k % 3 === 0 ? 1 : 0] });
      }
      this.shake = white ? 10 : 6;
      sfx(white ? 'bosshit' : 'hit', 80);
      if (white) {
        this.cracks++;
        if (Math.abs(taken) >= 4) this.say(Math.abs(taken) === 5 ? 'HIS QUEEN FALLS!' : 'TAKEN!', 60);
      }
    } else sfx('tip', 70);
    if (m[3] & F_CASTLE) this.say('CASTLED', 50);
    this.log.push((white ? '' : '  ') + note);
    const next = game.legal(), check = game.inCheck(game.side);
    const over = (result, banner) => {
      Object.assign(this, { state: OVER, endT: 0, result });
      this.say(banner, 400);
    };
    if (next.length === 0) {
      if (check) {
        over(white ? 1 : -1, white ? 'CHECKMATE! THE KING FALLS' : 'CHECKMATE. THE KING WINS');
        sfx(white ? 'victory' : 'death', 95);
        if (white) this.shake = 60;
      } else { over(2, 'STALEMATE: A DRAW'); sfx('deny', 80); }
      return;
    }
    if (game.sq.every(p => !p || Math.abs(p) === 6) || game.plies >= 240) return over(2, 'A DRAW');
    if (check) {
      this.checkFlash = 50;
      this.say('CHECK!', 50);
      sfx('warn', 90);
      if (white) this.shake = 14;
    }
    this.state = white ? THINK : PLAYER;
    this.t = 0;
  }

  draw(g) {
    const ctx = g.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(SCALE, SCALE);
    this.paint(g);
    ctx.restore();
  }

  paint(g) {
    const { clock, state, t, game } = this;
    const col = (...c) => g.color(...c), f = (x, y, w, h) => g.fill(x, y, w, h);
    const sx = this.shake > 0 ? Math.trunc((Math.random() - 0.5) * this.shake * 0.8) : 0;
    const sy = this.shake > 0 ? Math.trunc((Math.random() - 0.5) * this.shake * 0.6) : 0;
    // the hall: dark violet, faint stars, a checkered floor fading into the dark
    col(12, 8, 20); f(0, 0, W, H);
    for (let k = 0; k < 60; k++) { col(90, 80, 130, 60 + 40 * Math.sin(clock * 0.03 + k)); f((k * 97 + 13) % W, (k * 53 + 7) % 230, 2, 2); }
    for (let row = 0; row < 6; row++) {
      const y = 300 + row * 18, size = 18 + row * 4;
      col(30 + row * 4, 24 + row * 3, 44 + row * 5);
      for (let x = -size + (row % 2) * size; x < W; x += size * 2) f(x, y, size, 18);
    }
    this.paintKing(g, sx, sy);
    const bx = BX + sx, by = BY + sy;
    col(52, 30, 18); f(bx - 12, by - 12, 8 * S + 24, 8 * S + 26);
    col(92, 58, 34); f(bx - 10, by - 10, 8 * S + 20, 8 * S + 20);
    col(140, 96, 60); f(bx - 10, by - 10, 8 * S + 20, 2); f(bx - 10, by - 10, 2, 8 * S + 20);
    for (let i = 0; i < 8; i++) {
      g.text('ABCDEFGH'[i], bx + i * S + S / 2 - 2, by + 8 * S + 2, 1, rgb(230, 200, 150));
      g.text(`${i + 1}`, bx - 8, by + (7 - i) * S + S / 2 - 3, 1, rgb(230, 200, 150));
    }
    for (let s = 0; s < 64; s++) {
      const x = bx + (s & 7) * S, y = by + (7 - (s >> 3)) * S, light = ((s & 7) + (s >> 3)) % 2 === 1;
      col(...(light ? [236, 224, 196] : [84, 78, 88])); f(x, y, S, S);
      col(...(light ? [250, 242, 222] : [108, 100, 112])); f(x, y, S, 2); f(x, y, 2, S);
      col(...(light ? [200, 188, 160] : [60, 56, 64])); f(x, y + S - 2, S, 2); f(x + S - 2, y, 2, S);
      if (light && (s * 7) % 5 === 0) { col(214, 190, 134); f(x + 8 + (s % 3) * 6, y + 12, 6, 2); }
      if (s === this.lastFrom || s === this.lastTo) { col(120, 200, 255, 70); f(x, y, S, S); }
      if (s === this.sel) { col(255, 220, 90, 120); f(x, y, S, S); }
    }
    if (this.checkFlash > 0 || (state !== OVER && game.inCheck(game.side))) {
      const k = game.kingSq(game.side);
      if (k >= 0) { col(255, 40, 40, 80 + 60 * Math.abs(Math.sin(clock * 0.2))); f(bx + (k & 7) * S, by + (7 - (k >> 3)) * S, S, S); }
    }
    const moving = state === MOVING || (state === HAND && t < 38), from = moving ? this.move[0] : -1;
    for (let s = 0; s < 64; s++) {
      const p = game.sq[s];
      if (!p || s === from) continue;
      const hop = p > 0 && state === PLAYER && s === this.sel ? Math.trunc(2 * Math.abs(Math.sin(clock * 0.25))) : 0;
      g.image(piece(Math.abs(p), p > 0, 36), bx + (s & 7) * S + 1, by + (7 - (s >> 3)) * S + 1 - hop);
    }
    for (const s of this.targets) {
      const x = bx + (s & 7) * S, y = by + (7 - (s >> 3)) * S;
      if (game.sq[s] < 0) {
        col(255, 90, 60, 200);
        for (const [a, b] of [[0, 0], [S - 6, 0], [0, S - 2], [S - 6, S - 2]]) f(x + a, y + b, 6, 2);
        for (const [a, b] of [[0, 0], [S - 2, 0], [0, S - 6], [S - 2, S - 6]]) f(x + a, y + b, 2, 6);
      } else { col(90, 230, 140, 200); f(x + S / 2 - 4, y + S / 2 - 4, 8, 8); }
    }
    if (moving) {
      const to = this.move[1];
      let k = state === MOVING ? Math.min(1, t / this.length) : Math.max(0, Math.min(1, (t - 16) / 22));
      k = k * k * (3 - 2 * k);
      const x = cx(from) + (cx(to) - cx(from)) * k, y = cy(from) + (cy(to) - cy(from)) * k - Math.sin(k * Math.PI) * (state === HAND ? 30 : 12);
      pieceShadow(g, Math.trunc(cx(to)) + sx, Math.trunc(cy(to)) + 12 + sy, 26, 8, 60);
      g.image(piece(Math.abs(this.moving), this.moving > 0, 36), x - 18 + sx, y - 18 + sy);
    }
    if (state === PLAYER) {
      const x = bx + this.curX * S, y = by + (7 - this.curY) * S;
      col(...(Math.trunc(clock / 15) % 2 === 0 ? [255, 240, 160] : [255, 200, 80]));
      f(x, y, S, 2); f(x, y + S - 2, S, 2); f(x, y, 2, S); f(x + S - 2, y, 2, S);
    }
    if (!(state === OVER && this.result === 1)) {
      this.paintHand(g, Math.trunc(this.handX) + sx, Math.trunc(this.handY) + sy, state === HAND && t >= 16 && t < 38);
      this.paintHand(g, 560 + sx + Math.trunc(Math.sin(clock * 0.04) * 6), 150 + sy + Math.trunc(Math.cos(clock * 0.05) * 8), false);
    }
    for (const b of this.bits) { col(...b.c, Math.min(255, b.life * 8)); f(Math.trunc(b.x) + sx, Math.trunc(b.y) + sy, 4, 4); }
    this.paintPanel(g);
    const mid = BX + 4 * S;
    if (this.banT > 0 && this.banner) {
      const a = Math.min(230, this.banT * 8), scale = this.banner.length > 16 ? 2 : 3;
      const bw = textWidth(this.banner, scale) + 24, bh = 8 * scale + 14, top = BY + 4 * S - bh / 2;
      col(10, 6, 16, Math.min(210, a)); f(mid - bw / 2, top, bw, bh);
      col(220, 180, 90, a); f(mid - bw / 2, top, bw, 2); f(mid - bw / 2, top + bh - 2, bw, 2);
      g.label(this.banner, mid, top + 7, scale, rgb(255, 236, 170, a));
    }
    if (state === OVER && this.endT > 90 && Math.trunc(this.endT / 20) % 2 === 0) g.label('PRESS E', mid, BY + 8 * S - 30, 2, rgb(255, 255, 255));
    if (this.result === 1 && this.endT > 120) { col(255, 255, 255, Math.min(200, (this.endT - 120) * 3)); f(0, 0, W, H); }
  }

  /** The Black King: onyx, ten times a piece, cracking as his army falls. */
  paintKing(g, sx, sy) {
    const { clock, state, endT } = this;
    const size = 200;
    let x = 470 - size / 2 + sx, y = 20 + sy + Math.trunc(4 * Math.sin(clock * 0.03));
    if (state === OVER && this.result === 1) {
      y += Math.min(200, Math.trunc(endT * endT / 60));
      x += Math.trunc((Math.random() - 0.5) * 8);
    }
    if (this.checkFlash > 0 && this.game.side === -1) x += Math.trunc((Math.random() - 0.5) * 10);
    pieceShadow(g, 470 + sx, 226 + sy, 170, 26, 90);
    for (let k = 0; k < 3; k++) pieceShadow(g, x + size / 2, y + size / 2 + 10, size - 30 + k * 24, size - 40 + k * 20, 16 + Math.trunc(8 * Math.sin(clock * 0.05 + k)));
    g.image(piece(6, false, size), x, y);
    g.color(255, 120, 90);
    for (let k = 0; k < Math.min(14, this.cracks); k++) {
      let x0 = x + 70 + (k * 37) % 60, y0 = y + 50 + (k * 53) % 110;
      for (let q = 0; q < 6; q++) {
        g.fill(x0, y0, 3, 3);
        x0 += ((k + q) % 3) - 1 + 2 * ((q % 2) * 2 - 1);
        y0 += 4;
      }
    }
    if (state === THINK || state === HAND) { g.color(255, 60, 90, 70 + 60 * Math.abs(Math.sin(clock * 0.15))); g.fill(x + 88, y + 2, 24, 34); }
  }

  paintHand(g, x, y, closed) {
    g.color(26, 20, 36); g.fill(x - 16, y - 10, 32, 26);
    g.color(58, 48, 74); g.fill(x - 14, y - 8, 28, 22);
    g.color(90, 76, 112); g.fill(x - 14, y - 8, 28, 4);
    for (let k = 0; k < 4; k++) {
      const fx = x - 14 + k * 7, len = closed ? 8 : 14;
      g.color(26, 20, 36); g.fill(fx, y + 12, 6, len + 2);
      g.color(58, 48, 74); g.fill(fx + 1, y + 12, 4, len);
    }
  }

  paintPanel(g) {
    const { state } = this;
    g.color(16, 10, 22, 220); g.fill(0, 0, W, 30);
    g.color(120, 100, 160); g.fill(0, 30, W, 2);
    g.text('THE BLACK KING', 10, 9, 2, rgb(246, 240, 226));
    const turn = state === OVER || state === INTRO ? '' : state === PLAYER ? 'YOUR MOVE' : 'HIS MOVE';
    if (turn) g.text(turn, W - textWidth(turn, 2) - 10, 9, 2, state === PLAYER ? rgb(140, 240, 160) : rgb(255, 140, 120));
    g.text('TAKEN', 360, 250, 1, rgb(200, 190, 230));
    this.byYou.forEach((p, k) => g.image(piece(p, false, 18), 360 + (k % 11) * 20, 260 + Math.trunc(k / 11) * 20));
    g.text('LOST', 360, 304, 1, rgb(200, 190, 230));
    this.byHim.forEach((p, k) => g.image(piece(p, true, 18), 360 + (k % 11) * 20, 314 + Math.trunc(k / 11) * 20));
    const n = this.log.length, first = Math.max(0, n - 4);
    for (let k = first; k < n; k++) {
      const text = (k % 2 === 0 ? `${k / 2 + 1}. ` : '') + this.log[k].trim();
      g.text(text, 360 + (k % 2) * 116, 356 + Math.trunc((k - first) / 2) * 12, 1, k % 2 === 0 ? rgb(236, 226, 200) : rgb(255, 120, 120));
    }
    if (this.resignHold > 0) { g.color(255, 80, 80); g.fill(360, 386, this.resignHold * 2, 4); }
    if (state === PLAYER) g.text('CLICK OR ARROWS+E   HOLD R: RESIGN', 360, 382, 1, rgb(130, 120, 150));
  }
}
