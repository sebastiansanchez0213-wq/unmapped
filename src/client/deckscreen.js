// Aboard the ship (the drawing and keys of ShipInterior.java). The camera follows this player; the rest of the
// crew are drawn where they are. Panels (status board, mini-games, wardrobe) and loose particles are this
// player's own and never go into the shared state.

import { parked } from './parkedship.js';
import { moveInput, drawMoves, hudMoves } from './moveart.js';
import { VIEW_W, VIEW_H, tripLeft } from '../sim/space.js';
import * as D from '../sim/deck.js';
import * as S from '../sim/shipsim.js';
import * as C from '../sim/crew.js';
import * as P from '../sim/primer.js';
import { displayName } from '../sim/names.js';
import { G, rgb, mod } from './g.js';
import { JavaRandom } from '../sim/rng.js';
import { glow, flame } from './shipart.js';
import * as Rooms from './shiprooms.js';
import * as Hud from './shiphud.js';
import { prefs, savePrefs } from './prefs.js';
import { ShipGame } from './shipgame.js';
import { textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { drawHelper } from './helperart.js';
import { outfitCommands, drawPicker } from './wardrobe.js';
import { inRect } from './widgets.js';
import { target as school } from '../sim/school.js';

const W = VIEW_W, H = VIEW_H;
const PLAYER_X = Hud.SIDE + (W - Hud.SIDE) / 2;
const EMBER = 0, SPARK = 1, AIR = 2, FOAM = 3, DEBRIS = 4, DUST = 5;
const random = n => Math.floor(Math.random() * n);

export class DeckScreen {
  constructor() {
    this.bits = [];
    this.enter();
  }

  enter() {
    this.dressing = false;
    this.game = null;
    this.tab = -1; // the status board's tab, or -1 when it is shut
    this.track = 0; // the duty the arrow follows
    this.sent = '0,0,false,false';
    this.stale = 0;
    this.bits.length = 0;
    this.cameraX = 0;
    this.cameraY = 0;
    this.told = '';
    this.touchdown = 0; // how far the ground has come in since landing, 0 to 1
  }

  // ---- input ----

  /** Says which movement keys are down, when that changes (and again if the news does not seem to have arrived). */
  keys(player, x, y, e, shift, commands) {
    const now = `${x},${y},${e},${shift}`;
    const k = player.keys;
    this.stale = now === `${k.x},${k.y},${k.e},${k.shift}` ? 0 : this.stale + 1;
    if (now === this.sent && this.stale <= 25) return;
    this.sent = now;
    this.stale = 0;
    commands.push({ type: 'keys', x, y, e, shift });
  }

  update(input, state, me) {
    const player = state.players[me];
    const { held, pressed } = input;
    const commands = [];
    const still = () => this.keys(player, 0, 0, false, false, commands);

    if (player.sitting > 0 || player.sleeping > 0) {
      this.game = null;
      this.tab = -1;
      still();
      return commands;
    }
    if (this.game) {
      still();
      const result = this.game.update(input);
      commands.push(...result.commands);
      if (result.done) this.game = null;
      return commands;
    }
    if (this.dressing) {
      this.keys(player, 0, 0, held.has('e'), false, commands); // holding on to the lockers keeps you there
      if (pressed.has('enter') || pressed.has('escape') || !C.atWardrobe(state, player)) this.dressing = false;
      else commands.push(...this.rummage(input, state, me));
      return commands;
    }
    if (this.tab >= 0) {
      still();
      const n = Hud.TABS.length;
      for (let i = 0; i < n; i++) if (pressed.has(String(i + 1))) this.tab = i;
      if (pressed.has('w') || pressed.has('arrowup')) this.tab = (this.tab + n - 1) % n;
      if (pressed.has('s') || pressed.has('arrowdown')) this.tab = (this.tab + 1) % n;
      let close = pressed.has('e') || pressed.has('tab') || pressed.has('escape');
      for (const click of input.clicks) {
        const tab = Hud.TABS.findIndex((_, i) => inRect(click, Hud.tabRect(i)));
        if (tab >= 0) this.tab = tab;
        else close = true;
      }
      if (close) this.tab = -1;
      return commands;
    }
    if (pressed.has('tab')) {
      this.tab = 0;
      still();
      return commands;
    }
    if (pressed.has('q') || input.clicks.some(c => inRect(c, Hud.sideTabRect(prefs.sidebar)))) { // the sidebar tab
      prefs.sidebar = !prefs.sidebar;
      savePrefs();
    }
    if (pressed.has('f')) this.followNext(state);
    if (state.landed && (pressed.has('j') || (this.planet.notes && pressed.has('escape')))) this.planet.notes = !this.planet.notes;

    commands.push(...moveInput(input, state, player, m => ({ x: m.x + this.cameraX, y: m.y + this.cameraY }))); // Z and C work aboard too

    let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x -= 1;
    if (held.has('d') || held.has('arrowright')) x += 1;
    if (held.has('w') || held.has('arrowup')) y -= 1;
    if (held.has('s') || held.has('arrowdown')) y += 1;
    this.keys(player, x, y, held.has('e'), held.has('shift'), commands);

    if (pressed.has('e')) this.use(state, player, commands);
    return commands;
  }

  /** E tapped: either one of this player's own panels, or something for the ship to do. */
  use(state, player, commands) {
    const a = state.aboard;
    if (C.flameInReach(state, player)) return; // holding E sprays
    const hurt = C.hurtNear(state, player);
    if (hurt >= 0) {
      if (a.fault[hurt] === S.SHORT) this.game = new ShipGame(S.WIRES, `REWIRE ${D.ROOM[hurt]}`, () => ({ type: 'fixShort', room: hurt }));
      return;
    }
    if (P.canStartCycle(state, player)) {
      commands.push({ type: 'use' });
      return;
    }
    if (!C.atSeat(state, player)) {
      if (C.shutDoor(state, player) >= 0) return;
      if (C.atWardrobe(state, player)) {
        this.dressing = true;
        Object.assign(this, { holdE: 0, holdArrow: 0, scrolled: false, opening: true });
        return;
      }
      const crop = C.nearCrop(state, player);
      const s = C.nearStation(state, player);
      if (!(crop >= 0 && a.crop[crop] >= 100) && s >= 0) {
        const j = S.jobAt(a, s);
        if (j >= 0) {
          const kind = a.job[j] - 1;
          this.game = new ShipGame(S.JOB_GAME[kind], S.JOB[kind], () => ({ type: 'finishJob', slot: j }));
          return;
        }
        if (s === D.BRIDGE) {
          this.tab = 0;
          return;
        }
        if (s === D.LAB) {
          this.game = new ShipGame(S.UPGRADES, 'LABORATORY');
          return;
        }
        if (s === D.AIRLOCK && a.line === 0) {
          this.game = new ShipGame(S.DIAL, 'CAST THE SALVAGE LINE', () => ({ type: 'castLine' }));
          return;
        }
      }
    }
    commands.push({ type: 'use' });
  }

  /** At the lockers: arrows step through the outfits, holding E (or an arrow) keeps them coming, a tap of E closes. */
  rummage(input, state, me) {
    const { pressed, held } = input;
    const next = key => outfitCommands({ pressed: new Set([key]), clicks: [] }, state, me);
    const due = ticks => ticks >= 25 && (ticks - 25) % 25 === 0; // after half a second, two a second
    if (held.has('e') || pressed.has('e')) {
      if (due(++this.holdE)) { this.scrolled = true; return next('arrowright'); }
      if (held.has('e')) return [];
    }
    if (this.holdE > 0) { // let go
      if (!this.scrolled && !this.opening) this.dressing = false;
      Object.assign(this, { holdE: 0, scrolled: false, opening: false });
      return [];
    }
    this.opening = false;
    const arrow = held.has('arrowright') || held.has('d') ? 'arrowright' : held.has('arrowleft') || held.has('a') ? 'arrowleft' : null;
    this.holdArrow = arrow ? this.holdArrow + 1 : 0;
    if (arrow && due(this.holdArrow)) return next(arrow);
    return outfitCommands(input, state, me);
  }

  followNext(state) {
    const job = state.aboard.job;
    for (let k = 1; k <= job.length; k++) {
      const slot = (this.track + k) % job.length;
      if (job[slot] > 0) {
        this.track = slot;
        return;
      }
    }
  }

  tracked(state) {
    const job = state.aboard.job;
    for (let k = 0; k < job.length; k++) {
      const slot = (this.track + k) % job.length;
      if (job[slot] > 0) return slot;
    }
    return -1;
  }

  // ---- drawing ----

  /** Everything aboard that is not a person: rooms, consoles, doors, faults, the fire under their feet. */
  drawShip(g, state, cx, cy, clock) {
    const a = state.aboard;
    const deck = D.deckLayout(a.layout);
    const seen = (r, out = 10) => r.x - cx < W + out && r.x + r.w - cx > -out && r.y - cy < H + out && r.y + r.h - cy > -out;
    deck.walled.forEach((r, n) => { if (seen(r)) Rooms.room(g.ctx, deck, n, r.x - cx, r.y - cy); });
    for (let i = 0; i < 10; i++) {
      const r = deck.rooms[i], x = r.x - cx, y = r.y - cy;
      if (!seen(r)) continue;
      Rooms.moving(g, state, i, x, y, clock);
      Rooms.glass(g, i, x, y, clock);
      if (a.fault[i] === S.SHORT && mod(clock * 7 + i, 23) < 8) { g.color(8, 4, 20, 120); g.fill(x + 12, y + 12, r.w - 24, r.h - 24); } // the lights flicker
      if (a.fault[i] !== S.NONE) { g.color(255, 40, 20, 12 + 14 * Math.trunc(clock / 16 % 3)); g.fill(x + 12, y + 12, r.w - 24, r.h - 24); }
      this.sign(g, D.ROOM[i], x + Rooms.signOf(i, deck, r), y + 12);
    }
    deck.sides.forEach((r, s) => { if (seen(r)) this.sign(g, D.SIDE_NAME[s], r.x - cx + Rooms.signOf(s + 10, deck, r), r.y - cy + 12); });
    deck.doors.forEach((d, i) => {
      if (!seen(d, 60)) return;
      const open = d.arch || a.doorOpen[i], opening = Math.max(0, ...Object.values(state.players).filter(p => p.opening === i).map(p => p.openT));
      Rooms.door(g, d, d.x - cx, d.y - cy, open ? 1 : opening / C.doorTicks(state) * 0.8, open, clock);
    });
    this.drawFire(g, state, cx, cy, clock, false);
    if (seen(deck.rooms[D.NAV])) Rooms.seat(g.ctx, deck.seat.x - cx, deck.seat.y - cy);
    for (let i = 0; i < 10; i++) if ((a.fault[i] === S.BREACH || a.fault[i] === S.SHORT) && seen(deck.rooms[i])) this.drawFault(g, state, i, deck.faultAt[i].x - cx, deck.faultAt[i].y - cy, clock);
    this.drawMarks(g, state, deck, cx, cy, clock);
    this.drawSalvage(g, state, cx, cy, clock);
    this.drawDecon(g, state, cx, cy, clock);
  }

  /** The ship's outside, seen standing on the ground: plating round every room. */
  drawHull(g, state, cx, cy) {
    Rooms.shell(g, D.deckLayout(state.aboard.layout), cx, cy, state.tick, 0, W, H);
  }
  /** Outside, the landed ship is a small compact hull with its hatch on the ground (cx, cy: the planet's view). */
  drawPad(g, state, cx, cy) {
    const place = P.shipPlace(state), r = P.hullRect(place), ctx = g.ctx;
    const x = Math.round(r.x0 - cx), y = Math.round(r.y0 - cy), w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (x > W || y > H || x + w < 0 || y + h < 0) return;
    parked(ctx, x, y, place.up);
  }

  draw(ctx, state, me, code) {
    const player = state.players[me];
    const a = state.aboard;
    const deck = D.deckLayout(a.layout);
    const clock = state.tick;
    const g = new G(ctx);
    ctx.imageSmoothingEnabled = false;
    // in flight the view stops at the deck's edges and leaves room for the side panel; on the ground it is
    // centred on you, as it is outside. It eases from one to the other as the ground comes in.
    this.touchdown = state.landed ? Math.min(1, this.touchdown + 0.012) : 0;
    const k = this.touchdown * this.touchdown * (3 - 2 * this.touchdown);
    const flyX = Math.max(-Hud.SIDE, Math.min(D.MAP_W - W, player.x - PLAYER_X));
    const flyY = Math.max(0, Math.min(D.MAP_H - H, player.y - H / 2));
    const cx = Math.round(flyX + (player.x - W / 2 - flyX) * k);
    const cy = Math.round(flyY + (player.y - H / 2 - flyY) * k);
    this.cameraX = cx;
    this.cameraY = cy;

    this.moveBits(state, deck, cx, cy);
    if (state.landed) {
      const place = P.shipPlace(state);
      if (this.touchdown < 1) this.drawSpace(g, state, deck, cx, cy, clock);
      this.planet.drawWorld(ctx, g, state, me, cx + place.x, cy + place.y, k);
    } else {
      this.drawSpace(g, state, deck, cx, cy, clock);
      this.drawShip(g, state, cx, cy, clock);
      this.drawAboard(g, state, player, cx, cy);
      this.drawCrew(g, state, me, cx, cy);
    }
    if (state.landed) this.drawAboard(g, state, player, cx, cy);
    this.drawFire(g, state, cx, cy, clock, true);
    this.drawBits(g, cx, cy);
    this.drawSpray(g, state, player, cx, cy, clock);
    if (state.systems.power < 20 && !state.landed) { g.color(0, 0, 12, 90 + (clock % 47 < 3 ? 60 : 0)); g.fill(0, 0, W, H); } // the lights are failing
    if (player.scald > 0 && Math.trunc(player.scald / 8) % 2 === 0) { g.color(255, 60, 20, 60); g.fill(0, 0, W, H); }

    const alerts = S.alerts(state);
    if (alerts.length > 0 && !state.landed && Math.trunc(clock / 30) % 2 === 0) {
      g.color(255, 40, 30, 70);
      g.fill(0, 0, W, 6); g.fill(0, H - 6, W, 6); g.fill(W - 6, 0, 6, H);
    }
    if (player.sitting === 0) this.point(g, state, player, deck, cx, cy);
    this.drawBars(g, state, player, cx, cy);

    if (player.area === 'deck') { drawMoves(ctx, state, cx, cy, clock, 'deck', 'ground'); drawMoves(ctx, state, cx, cy, clock, 'deck', 'air'); }

    Hud.prompt(g, this.promptText(state, player), player.notice);
    if (state.landed) { // the same notepad and lesson as outside
      this.planet.drawBanner(g, state);
    } else {
      if (!state.school) this.drawFlight(g, state);
      Hud.plan(g, state, me, W - 176, H - 66 - Math.trunc(D.MAP_H / 42) + 58, 42, clock);
      if (prefs.sidebar) Hud.sidePanel(g, state, clock, this.hallName(deck, player), this.roomName(deck, player), alerts, this.tracked(state), code);
      Hud.sideTab(g, prefs.sidebar, alerts);
    }

    if (player.area === 'deck' && !this.game && this.tab < 0) hudMoves(ctx, state, player);

    if (this.game) this.game.draw(g, state, player.notice);
    if (player.sitting > 0) {
      g.color(0, 0, 0, Math.max(0, (player.sitting - 30) * 6)); g.fill(0, 0, W, H);
    }
    if (player.sleeping > 0) {
      g.color(0, 0, 6, Math.max(0, Math.min(235, Math.min(player.sleeping * 6, (151 - player.sleeping) * 8))));
      g.fill(Hud.SIDE, 0, W - Hud.SIDE, H);
      g.label('Z Z Z', PLAYER_X, H / 2 - 90 - player.sleeping % 30, 4, rgb(190, 210, 255));
    }
    if (this.dressing) this.drawWardrobePanel(ctx, g, player);
    if (this.tab >= 0) Hud.board(g, state, me, this.tab, clock, alerts);
    if (state.landed && this.planet.notes) this.planet.drawNotes(g, state, false);
  }

  /** In flight: the ship's shell with the stars going by. */
  drawSpace(g, state, deck, cx, cy, clock) {
    const { speed, dirX } = state.ship;
    this.gone = (this.gone ?? 0) + (state.landed ? 0 : speed * 0.12 * Math.max(0.4, Math.abs(dirX)));
    Rooms.space(g, cx * 0.5 + this.gone, cy * 0.5, W, H);
    Rooms.shell(g, deck, cx, cy, clock, state.landed ? 0 : Math.min(1, speed / 25), W, H);
  }
  promptText(state, player) {
    const a = state.aboard;
    if (player.sitting > 0) return 'LAUNCHING...';
    if (C.flameInReach(state, player)) return 'HOLD E: SPRAY THE FIRE';
    const hurt = C.hurtNear(state, player);
    if (hurt >= 0) return a.fault[hurt] === S.BREACH ? 'HOLD E: SEAL THE BREACH' : 'E: REWIRE THE SHORT';
    if (player.scrub > 0) return 'DECONTAMINATING...';
    if (P.atDecon(state, player)) return state.hatch ? 'WALK OUT THROUGH THE HATCH' : !state.airlock ? 'E: DECONTAMINATE AND OPEN THE AIRLOCK' : 'DECONTAMINATING...';
    if (C.atSeat(state, player)) return state.landed ? `E: LIFT OFF FROM ${state.landed.toUpperCase()}` : 'E: SIT IN THE PILOT SEAT';
    if (C.shutDoor(state, player) >= 0) return 'HOLD E: OPEN THE DOOR';
    if (C.atWardrobe(state, player)) return 'E: CHANGE OUTFIT  (HOLD E TO SCROLL)';
    const crop = C.nearCrop(state, player);
    if (crop >= 0) return a.crop[crop] >= 100 ? 'E: HARVEST' : `STILL GROWING: ${a.crop[crop]}%`;
    const s = C.nearStation(state, player);
    if (s >= 0) return `E: ${C.actionName(state, s)}`;
    if (state.landed) return 'WALK: WASD / ARROWS  (SHIFT: FASTER)';
    return C.braced(state, player) ? 'PUSH OFF (SHIFT: HARDER)' : 'FLOATING...';
  }

  hallName(deck, p) {
    const m = deck.mains.findIndex(r => D.inside(r, 0, p.x, p.y));
    if (m >= 0) return D.MAIN_NAME[m];
    return p.x < deck.mains[1].x ? 'STERN' : p.x < deck.mains[2].x ? 'MIDSHIPS' : 'BOW';
  }

  roomName(deck, p) {
    const side = deck.sides.findIndex(r => D.inside(r, 0, p.x, p.y));
    if (side >= 0) return D.SIDE_NAME[side];
    const bay = D.bayAt(deck, p.x, p.y);
    return bay >= 0 ? D.ROOM[bay] : deck.mains.some(r => D.inside(r, 0, p.x, p.y)) ? 'PASSAGE' : 'DOORWAY';
  }

  /** What the ship is doing out there, in the corner. */
  drawFlight(g, state) {
    const left = tripLeft(state);
    const clock = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
    const pilots = Object.values(state.players).filter(p => p.area === 'seat').length;
    const lines = [state.target ? `AUTOPILOT TO ${state.target}  ${left > 0 ? `LANDING IN ${clock}` : 'YOU CAN LAND'}`
      : !state.launched && pilots === 0 ? 'DOCKED: SIT IN THE PILOT SEAT TO LAUNCH' : 'NO COURSE SET (M IN THE PILOT SEAT)'];
    if (state.asking) lines.push(`THE PILOT IS DECIDING WHETHER TO LAND ON ${state.asking}`);
    else if (pilots > 0) lines.push(`IN THE PILOT SEAT: ${pilots}`);
    if (state.notice.ticks > 0) lines.push(state.notice.text);
    lines.forEach((line, i) => g.shadowed(line, W - 10 - textWidth(line), 70 + i * 14, 1, rgb(170, 210, 255)));
  }

  drawAboard(g, state, player, cx, cy) {
    if (player?.area !== 'deck') return;
  }

  drawCrew(g, state, me, cx, cy) {
    const seat = D.deckLayout(state.aboard.layout).seat;
    for (const p of Object.values(state.players).sort((a, b) => (a.id === me) - (b.id === me) || a.y - b.y)) {
      const x = p.x - cx, y = p.y - cy;
      if (p.area === 'ashore') continue; // (the bot, outside with you)
      if (p.area === 'seat') { // at the controls: you can see them from the deck
        const others = Object.values(state.players).filter(o => o.area === 'seat').indexOf(p);
        if (p.bot) drawHelper(g.ctx, p.kind, seat.x - cx + others * 14, seat.y - cy - 16, 'up', false, state.tick);
        else drawCrewMember(g.ctx, p.outfit, seat.x - cx + others * 14, seat.y - cy - 6, 60, 'up', true);
        continue;
      }
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
      const speed = Math.hypot(p.vx, p.vy);
      g.ctx.save();
      g.ctx.translate(Math.round(x), Math.round(y));
      if (p.sitting === 0) g.ctx.rotate(Math.round(Math.sin(p.tumble * 0.05) * Math.min(10, speed * 1.5)) * Math.PI / 180);
      // weightless: holding on, gliding after a good push, or just adrift (each of you a little out of step)
      const float = state.landed || p.sitting > 0 ? null
        : { mode: p.keys?.e && !p.moving ? 'hold' : speed > 1.2 ? 'glide' : 'drift', t: state.tick + p.id * 31 };
      if (float) g.ctx.translate(0, Math.round(Math.sin(float.t * 0.045) * (float.mode === 'hold' ? 1 : 3)));
      if (p.bot) drawHelper(g.ctx, p.kind, 0, 0, p.face, p.moving || speed > 1.2, state.tick);
      else drawCrewMember(g.ctx, p.outfit, 0, 0, 60, p.sitting > 0 ? 'up' : p.face, p.sitting > 0, state.landed && p.moving ? Math.trunc(state.tick / 15) % 2 : 0, float);
      g.ctx.restore();
      if (Object.keys(state.players).length > 1 || p.name) {
        g.label(p.id === me ? p.name || 'YOU' : displayName(p), x, y - 44, 1, p.id === me ? rgb(255, 214, 90) : '#fff');
      }
    }
  }

  drawBars(g, state, me, cx, cy) {
    for (const p of Object.values(state.players)) {
      if (p.area !== 'deck') continue;
      const bar = (at, of, color) => {
        const x = p.x - cx, y = p.y - cy - 62;
        g.color(20, 20, 24); g.fill(x - 62, y, 124, 12);
        g.color(color); g.fill(x - 60, y + 2, 120 * Math.min(at, of) / Math.max(1, of), 8);
      };
      if (p.opening >= 0) bar(p.openT, C.doorTicks(state), rgb(244, 204, 92));
      if (p.fixing >= 0) bar(p.fixT, C.fixTime(state, p.fixing), rgb(150, 255, 160));
    }
  }

  // ---- loose bits flying about ----

  bit(x, y, sx, sy, life, kind) {
    if (this.bits.length < 420) this.bits.push({ x, y, sx, sy, life, kind });
  }

  moveBits(state, deck, cx, cy) {
    const a = state.aboard;
    if (random(6) === 0) this.bit(cx + random(W), cy + random(H), Math.random() * 0.4 - 0.2, Math.random() * 0.4 - 0.2, 200, DUST);
    for (const p of Object.values(state.players)) { // extinguisher foam from whoever is spraying
      if (!p.spraying || p.area !== 'deck') continue;
      const q0 = Math.atan2(p.spraying.y - p.y, p.spraying.x - p.x), d = Math.hypot(p.spraying.x - p.x, p.spraying.y - p.y);
      for (let k = 0; k < 5; k++) {
        const q = q0 + (Math.random() - 0.5) * 0.5, s = 6 + Math.random() * 4;
        this.bit(p.x + Math.cos(q0) * 26, p.y + Math.sin(q0) * 26, Math.cos(q) * s, Math.sin(q) * s, Math.trunc(Math.max(8, d / s)) + random(8), FOAM);
      }
    }
    for (let i = 0; i < 10; i++) {
      const at = deck.faultAt[i];
      if (Math.abs(at.x - cx - W / 2) > 900 || Math.abs(at.y - cy - H / 2) > 700) continue;
      if (a.fault[i] === S.BREACH) {
        for (let k = 0; k < 3; k++) {
          const q = Math.random() * Math.PI * 2, d = 90 + random(190);
          this.bit(at.x + Math.cos(q) * d, at.y + Math.sin(q) * d, -Math.cos(q) * d / 24, -Math.sin(q) * d / 24, 23, random(9) === 0 ? DEBRIS : AIR);
        }
      } else if (a.fault[i] === S.SHORT && random(3) === 0) {
        for (let k = 0; k < 6; k++) {
          const q = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
          this.bit(at.x, at.y, Math.cos(q) * s, Math.sin(q) * s, 10 + random(18), SPARK);
        }
      }
    }
    for (const key of Object.keys(a.fire)) {
      if (random(18) !== 0) continue;
      const m = S.cellMiddle(Number(key));
      const x = m.x - 30 + random(60), y = m.y - 30 + random(60);
      if (x > cx - 60 && x < cx + W + 60 && y > cy - 60 && y < cy + H + 60) this.bit(x, y, Math.random() * 1.6 - 0.8, -0.5 - Math.random() * 1.4, 30 + random(40), EMBER);
    }
    for (const b of this.bits) {
      b.x += b.sx;
      b.y += b.sy;
      if (b.kind === FOAM) { b.sx *= 0.94; b.sy *= 0.94; }
      else if (b.kind === EMBER) b.sx += Math.random() * 0.3 - 0.15;
      b.life--;
    }
    this.bits = this.bits.filter(b => b.life > 0);
  }

  drawBits(g, cx, cy) {
    for (const b of this.bits) {
      const x = Math.round(b.x - cx), y = Math.round(b.y - cy), life = b.life;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      if (b.kind === EMBER) { g.color(255, life > 30 ? 200 : 120, 40, life * 9); g.fill(x, y, 3, 3); }
      else if (b.kind === SPARK) { g.color(190, 235, 255, life * 16); g.line(x, y, x - Math.trunc(b.sx * 2), y - Math.trunc(b.sy * 2)); g.fill(x - 1, y - 1, 3, 3); }
      else if (b.kind === AIR) { g.color(235, 245, 255, 130); g.line(x, y, x - Math.trunc(b.sx * 2), y - Math.trunc(b.sy * 2)); }
      else if (b.kind === DEBRIS) { g.color(52, 60, 74); g.fill(x - 4, y - 3, 8 + life % 3, 6); g.color(196, 208, 224); g.fill(x - 4, y - 3, 5, 2); }
      else if (b.kind === FOAM) { const s = 4 * (1 + Math.trunc(Math.max(0, 18 - life) / 6)); g.color(240, 250, 255, Math.min(230, 60 + life * 10)); g.fill(x - s / 2, y - s / 2, s, s); }
      else { g.color(255, 255, 255, Math.min(90, Math.min(life, 200 - life) * 4 + 4)); g.fill(x, y, 2, 2); }
    }
  }

  /** Scorched plating, then the flames over their own light, then the smoke on top. */
  drawFire(g, state, cx, cy, clock, over) {
    const a = state.aboard;
    const cells = new Set([...Object.keys(a.fire), ...Object.keys(over ? a.smoke : a.scorch)]);
    for (const i of [...cells].map(Number).sort((p, q) => p - q)) {
      const m = S.cellMiddle(i);
      const x = m.x - cx, y = m.y - cy;
      if (x < -150 || y < -150 || x > W + 150 || y > H + 150) continue;
      const jx = mod(i * 37, 17) - 8, jy = mod(i * 53, 17) - 8;
      const f = a.fire[i] ? a.fire[i].s : 0, smoke = a.smoke[i] || 0, scorch = a.scorch[i] || 0;
      if (!over) {
        if (scorch > 0.05 || f > 0) g.image(glow(96, 14, 10, 8, 60 + 35 * Math.round(Math.max(scorch, f) * 4)), x - 48 + jx, y - 48 + jy);
        if (f > 0) g.image(glow(180, 255, 130, 30, 40 + 15 * Math.trunc(f * 3)), x - 90, y - 90);
        continue;
      }
      if (f > 0) {
        const size = f < 0.34 ? 0 : f < 0.7 ? 1 : 2;
        const big = flame(size, Math.trunc(clock / 4) + i * 3), small = flame(Math.max(0, size - 1), Math.trunc(clock / 3) + i * 5);
        g.image(big, x - big.width / 2 + jx, y + 26 - big.height + jy);
        g.image(small, x - small.width / 2 - jy * 2, y + 36 - small.height + jx);
      }
      if (smoke > 0.08) {
        const level = Math.min(5, 1 + Math.trunc(smoke * 2.2));
        g.image(glow(130, 38, 36, 40, level * 32), x - 65 + Math.sin(clock * 0.025 + i) * 10, y - 80 + Math.cos(clock * 0.019 + i * 2) * 10);
      }
    }
  }

  /** A room's name, on a small plate on its back wall. */
  sign(g, name, mid, y) {
    const w = textWidth(name, 2) + 16;
    g.color('#241d30'); g.fill(Math.round(mid - w / 2), Math.round(y), w, 22);
    g.text(name, mid - w / 2 + 8, y + 4, 2, '#e8dcc8');
  }
  /** While landed: the chamber's ring on the floor and the hatch to the outside. */
  drawDecon(g, state, cx, cy, clock) {
    if (!state.landed) return;
    const spot = P.deconSpot(state.aboard.layout);
    const x = spot.x - cx, y = spot.y - cy;
    if (x < -200 || x > W + 200 || y < -200 || y > H + 200) return;
    const t = state.airlock ? state.airlock.t : 0;
    g.color(90, 200, 220, Math.trunc(clock / 20) % 2 === 0 ? 60 : 36); g.fill(x - 76, y - 52, 152, 104);
    const open = state.hatch ? 1 : Math.max(0, Math.min(1, (t - P.SCRUB_TICKS) / (P.CYCLE_TICKS - P.SCRUB_TICKS)));
    const hatch = P.hatchRect(state.aboard.layout);
    const place = P.shipPlace(state);
    const hx = hatch.x - cx, edge = place.edge - cy;
    // the way out: from the room, through the plating, to the ground
    const from = place.up ? edge : hatch.y - cy, to = place.up ? hatch.y + hatch.h - cy : edge;
    g.color('#16101e'); g.fill(hx - 8, from, hatch.w + 16, to - from);
    g.color('#302e42'); g.fill(hx, from, hatch.w, to - from);
    g.color(196, 170, 120); g.fill(hx + hatch.w / 2 - 30, place.up ? edge - 22 : edge, 60, 22); // the step down
    g.color(150, 128, 92); g.fill(hx + hatch.w / 2 - 30, place.up ? edge - 12 : edge + 10, 60, 3);
    const doorY = place.up ? edge : edge - 18;
    g.color('#c4c0d0');
    const leaf = hatch.w / 2 * (1 - open);
    g.fill(hx, doorY, leaf, 18); g.fill(hx + hatch.w - leaf, doorY, leaf, 18);
    g.color('#d8662e'); g.fill(hx - 8, doorY, 8, 18); g.fill(hx + hatch.w, doorY, 8, 18);
    g.label(state.hatch ? 'HATCH OPEN' : 'OUTER HATCH', x, place.up ? hatch.y - cy + hatch.h + 8 : hatch.y - cy - 16, 1, '#fff');
    g.label('DECON CHAMBER', x, y + (hatch.up ? 34 : -42), 1, rgb(170, 255, 236));
  }

  /** Disinfectant mist, going out and coming back. */
  drawSpray(g, state, player, cx, cy, clock) {
    const spot = state.landed ? P.deconSpot(state.aboard.layout) : null;
    if (!spot || !(player.scrub > 0 || state.airlock && state.airlock.t < P.SCRUB_TICKS)) return;
    for (let k = 0; k < 90; k++) {
      const x = spot.x - cx + mod(k * 73 + clock * (k % 2 === 0 ? 3 : -2), spot.r * 2) - spot.r;
      const y = spot.y - cy - 80 + mod(k * 41 + clock * 5, 150);
      g.color(190, 255, 240, 150); g.fill(x, y, 3, 3);
    }
    g.label('DECONTAMINATING', spot.x - cx, spot.y - cy - 62, 2, rgb(170, 255, 236));
  }

  drawWardrobePanel(ctx, g, player) {
    g.color('rgba(10,12,26,0.94)'); g.fill(W / 2 - 210, 240, 420, 290);
    g.label('WARDROBE', W / 2, 258, 3, '#c8d2ff');
    drawPicker(ctx, player.outfit);
    g.label('HOLD E TO SCROLL   ARROWS CHOOSE   TAP E CLOSES', W / 2, 508, 1, '#a0aadc');
  }

  /** A bouncing gold tag over every place a duty is waiting. */
  drawMarks(g, state, deck, cx, cy, clock) {
    state.aboard.job.forEach((job, i) => {
      if (job === 0) return;
      const at = deck.spots[S.JOB_AT[job - 1]];
      const x = at.x - cx, y = at.y - cy - 70 + Math.trunc(Math.sin(clock * 0.1 + i) * 5);
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) return;
      g.image(glow(70, 255, 214, 90, 150), x - 35, y - 35);
      g.color(40, 30, 6); g.fill(x - 11, y - 17, 22, 34);
      g.color(255, 214, 90); g.fill(x - 8, y - 14, 16, 28);
      g.color(40, 30, 6); g.fill(x - 2, y - 10, 5, 13); g.fill(x - 2, y + 6, 5, 5);
    });
  }

  drawSalvage(g, state, cx, cy, clock) {
    const tint = [[214, 168, 90], [240, 120, 60], [90, 170, 240], [120, 220, 200], [190, 196, 210]];
    for (const s of state.aboard.salvage || []) {
      const x = s.x - cx, y = Math.trunc(s.y - cy + Math.sin(clock * 0.04 + s.x) * 6);
      if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
      g.image(glow(90, 120, 255, 170, 120), x - 45, y - 45);
      g.color(20, 26, 36); g.fill(x - 17, y - 15, 34, 30);
      g.color(...tint[s.kind]); g.fill(x - 14, y - 12, 28, 24);
      g.color(255, 255, 255, 170); g.fill(x - 14, y - 12, 28, 4); g.fill(x - 3, y - 12, 6, 24);
      g.label(C.SALVAGE[s.kind], x, y + 20, 1, rgb(170, 255, 200));
    }
  }

  drawFault(g, state, room, x, y, clock) {
    const a = state.aboard, kind = a.fault[room];
    if (kind === S.BREACH) {
      const big = Math.max(100, a.hole[room]) / 100;
      const shape = new JavaRandom(room * 31 + 7);
      g.color(40, 46, 60); // cracks, longer as the hole widens
      for (let k = 0; k < 7; k++) {
        const q = k * 0.9 + shape.nextDouble() * 0.5;
        let px = x, py = y;
        for (let j = 0; j < Math.trunc(big * 3); j++) {
          const nx = px + Math.trunc(Math.cos(q) * 22) + shape.nextInt(19) - 9, ny = py + Math.trunc(Math.sin(q) * 22) + shape.nextInt(19) - 9;
          g.line(px, py, nx, ny); g.line(px + 1, py, nx + 1, ny);
          px = nx; py = ny;
        }
      }
      const n = 14, xs = [], ys = [], ox = [], oy = [];
      for (let k = 0; k < n; k++) {
        const q = k * Math.PI * 2 / n, r = (14 + shape.nextInt(18)) * (0.4 + big * 0.7);
        xs[k] = x + Math.cos(q) * r; ys[k] = y + Math.sin(q) * r * 0.8;
        ox[k] = x + Math.cos(q) * (r + 9); oy[k] = y + Math.sin(q) * (r + 9) * 0.8;
      }
      g.color(208, 220, 236); g.poly(ox, oy); // torn, bent metal round the edge
      g.color(3, 4, 12); g.poly(xs, ys);
      g.color('#fff');
      for (let k = 0; k < 9; k++) {
        g.fill(x + mod(k * 29 + Math.trunc(clock / 3), Math.trunc(30 * big)) - Math.trunc(15 * big), y + (k * 11) % Math.trunc(24 * big) - Math.trunc(12 * big), 2, 2);
      }
    } else {
      g.color(60, 66, 74); g.fill(x - 28, y - 22, 56, 44);
      if (Math.trunc(clock / 5) % 3 !== 0) {
        g.image(glow(240, 150, 210, 255, 110), x - 120, y - 120);
        const arc = new JavaRandom(Math.trunc(clock / 3) * 101 + room);
        for (let k = 0; k < 5; k++) {
          const q = arc.nextDouble() * Math.PI * 2;
          let px = x, py = y;
          for (let j = 0; j < 5; j++) {
            const nx = px + Math.trunc(Math.cos(q) * 18) + arc.nextInt(25) - 12, ny = py + Math.trunc(Math.sin(q) * 18) + arc.nextInt(25) - 12;
            g.color(120, 180, 255); g.line(px + 1, py + 1, nx + 1, ny + 1);
            g.color('#fff'); g.line(px, py, nx, ny);
            px = nx; py = ny;
          }
        }
      }
    }
    g.label(S.FAULT[kind], x, y - 66, 2, rgb(255, 150, 120));
  }

  // ---- the gold arrow ----

  /** The nearest emergency, else the duty being followed, else (before setting off) the pilot seat. */
  point(g, state, player, deck, cx, cy) {
    const a = state.aboard;
    const dist = p => Math.hypot(player.x - p.x, player.y - p.y);
    let worst = -1;
    for (let i = 0; i < 10; i++) if (a.fault[i] !== S.NONE && (worst < 0 || dist(deck.faultAt[i]) < dist(deck.faultAt[worst]))) worst = i;
    const j = this.tracked(state);
    let goal = null, label = '';
    const lesson = school(state, D);
    if (state.school) {
      if (lesson === -1) return;
      goal = lesson === -2 ? deck.seat : deck.spots[lesson];
      label = lesson === -2 ? 'PILOT SEAT' : D.whereIs(lesson);
    } else if (state.landed) {
      const lessonsDone = P.mayLeave(state);
      const hatch = P.hatchRect(a.layout);
      goal = lessonsDone ? deck.seat : state.hatch ? { x: hatch.x + hatch.w / 2, y: hatch.y + hatch.h / 2 } : P.deconSpot(a.layout);
      label = lessonsDone ? 'PILOT SEAT' : 'AIRLOCK';
    } else if (worst >= 0) { goal = deck.faultAt[worst]; label = S.FAULT[a.fault[worst]]; }
    else if (j >= 0) { const at = S.JOB_AT[a.job[j] - 1]; goal = deck.spots[at]; label = D.whereIs(at); }
    else if (!state.launched) { goal = deck.seat; label = 'PILOT SEAT'; }
    if (!goal) return;

    // point at it if it is in this room, else at the door that leads toward it
    let hide = 340;
    const here = D.roomAt(deck, player.x, player.y), there = D.roomAt(deck, goal.x, goal.y);
    if (here >= 0 && there >= 0 && here !== there) {
      const via = new Array(deck.walled.length).fill(-1);
      const queue = [there];
      while (queue.length > 0) {
        const room = queue.shift();
        deck.doors.forEach((d, i) => {
          const other = d.a === room ? d.b : d.b === room ? d.a : -1;
          if (other >= 0 && other !== there && via[other] < 0) { via[other] = i; queue.push(other); }
        });
      }
      if (via[here] < 0) return;
      const d = deck.doors[via[here]];
      goal = { x: d.x + d.w / 2, y: d.y + d.h / 2 };
      label = `DOOR TO ${label}`;
      hide = 130;
    }
    const dx = goal.x - player.x, dy = goal.y - player.y, d = Math.hypot(dx, dy);
    if (d < hide) return;
    const ux = dx / d, uy = dy / d;
    const x = Math.max(Hud.SIDE + 60, Math.min(W - 60, player.x - cx + ux * 200));
    const y = Math.max(40, Math.min(H - 96, player.y - cy + uy * 180));
    g.color(255, 210, 70);
    g.poly([x + ux * 22, x - uy * 12, x + uy * 12], [y + uy * 22, y + ux * 12, y - ux * 12]);
    g.label(label, x, y + 16, 1, rgb(255, 226, 130));
  }
}
