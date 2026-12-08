// Aboard the ship (the drawing and keys of ShipInterior.java). The camera follows this player; the rest of the
// crew are drawn where they are. Panels (status board, mini-games, wardrobe) and loose particles are this
// player's own and never go into the shared state.

import { VIEW_W, VIEW_H, tripLeft } from '../sim/space.js';
import * as D from '../sim/deck.js';
import * as S from '../sim/shipsim.js';
import * as C from '../sim/crew.js';
import * as P from '../sim/primer.js';
import { displayName } from '../sim/names.js';
import { G, rgb, mod } from './g.js';
import { JavaRandom } from '../sim/rng.js';
import { glow, hull, floor, flame, vignette } from './shipart.js';
import * as Decor from './shipdecor.js';
import * as Hud from './shiphud.js';
import { prefs, savePrefs } from './prefs.js';
import { ShipGame } from './shipgame.js';
import { textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { drawHelper } from './helperart.js';
import { followers } from './palsart.js';
import { outfitCommands, drawPicker } from './wardrobe.js';
import { inRect } from './widgets.js';
import { target as school } from '../sim/school.js';

const W = VIEW_W, H = VIEW_H;
const PLAYER_X = Hud.SIDE + (W - Hud.SIDE) / 2;
const EMBER = 0, SPARK = 1, AIR = 2, FOAM = 3, DEBRIS = 4, DUST = 5;
const { RW, RH, MAIN_W, MAIN_H, SIDE_W, SIDE_H } = D;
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
    if (state.landed && pressed.has('j')) this.planet.notes = !this.planet.notes;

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
    this.drawDeck(g, state, deck, cx, cy, clock);
    this.drawFire(g, state, cx, cy, clock, false);
    for (let i = 0; i < 10; i++) {
      const x = deck.stations[i].x - cx, y = deck.stations[i].y - cy;
      if (x < -360 || x > W + 360 || y < -520 || y > H + 520) continue;
      this.animate(g, state, i, deck.rooms[i].x - cx, deck.rooms[i].y - cy, clock);
      if (i === D.NAV) this.drawSeat(g, deck.seat.x - cx, deck.seat.y - cy, clock);
      this.drawStation(g, x, y, i, clock);
      if (a.fault[i] === S.BREACH || a.fault[i] === S.SHORT) this.drawFault(g, state, i, deck.faultAt[i].x - cx, deck.faultAt[i].y - cy, clock);
    }
    for (let i = 10; i <= D.HULL; i++) this.drawSpot(g, deck.spots[i].x - cx, deck.spots[i].y - cy, i, clock);
    this.drawWardrobe(g, deck.wardrobe.x - cx, deck.wardrobe.y - cy);
    this.drawMarks(g, state, deck, cx, cy, clock);
    this.drawSalvage(g, state, cx, cy, clock);
    this.drawDecon(g, state, cx, cy, clock);
  }

  /** The ship's outside, seen standing on the ground: plating round every room. */
  drawHull(g, state, cx, cy) {
    const deck = D.deckLayout(state.aboard.layout), ctx = g.ctx;
    const round = out => deck.walled.map(r => [r.x - cx - out, r.y - cy - out, r.w + out * 2, r.h + out * 2])
      .filter(([x, y, w, h]) => x < W && y < H && x + w > 0 && y + h > 0);
    g.color(0, 0, 0, 70);
    for (const [x, y, w, h] of round(P.HULL_EDGE)) g.fill(x + 10, y + 16, w, h); // its shadow
    g.color(41, 41, 41);
    for (const [x, y, w, h] of round(P.HULL_EDGE)) g.fill(x, y, w, h);
    const inner = round(P.HULL_EDGE - 6);
    if (inner.length === 0) return;
    ctx.save();
    ctx.beginPath();
    for (const r of inner) ctx.rect(...r);
    ctx.clip();
    const plate = hull();
    for (let x = -mod(cx, 160); x < W; x += 160) for (let y = -mod(cy, 160); y < H; y += 160) g.image(plate, x, y);
    ctx.restore();
  }

  /** Outside, the landed ship is a small compact hull with its hatch on the ground (cx, cy: the planet's view). */
  drawPad(g, state, cx, cy) {
    const place = P.shipPlace(state), r = P.hullRect(place), ctx = g.ctx;
    const x = Math.round(r.x0 - cx), y = Math.round(r.y0 - cy), w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (x > W || y > H || x + w < 0 || y + h < 0) return;
    const clock = state.tick, up = place.up, B = 3; // (everything on a 3 px grid, like the rest of the game)
    const cut = [[0, 0], [1, 0], [0, 1]]; // the rounded corners: cells left out
    const rect = (c, rx, ry, rw, rh) => { g.color(...c); g.fill(x + rx, y + ry, rw, rh); };
    // its shadow, stepped
    g.color(0, 0, 0, 70); g.fill(x + 9, y + 12, w - 6, h - 3); g.fill(x + 12, y + 9, w - 12, 3);
    // landing struts and their pads
    for (const sx of [12, w - 24]) { rect([60, 60, 66], sx, up ? 0 : h - 6, 12, 12); rect([96, 96, 104], sx, up ? 0 : h - 6, 12, 3); }
    // the hull: outline, body, light edge and dark edge, with corners cut square-round
    rect([26, 26, 32], 0, 3, w, h - 6); rect([26, 26, 32], 3, 0, w - 6, h);
    rect([78, 80, 90], 3, 6, w - 6, h - 12); rect([78, 80, 90], 6, 3, w - 12, h - 6);
    rect([118, 122, 134], 6, 6, w - 12, 3); rect([150, 156, 170], 9, 6, w - 18, 3); // the lit top edge
    rect([52, 54, 64], 6, h - 12, w - 12, 6); // the shaded underside
    // plating: seams every 48 px, rivets, and scuffs
    for (let sx = 48; sx < w - 6; sx += 48) { rect([44, 46, 56], sx, 9, 3, h - 21); rect([104, 108, 120], sx + 3, 9, 3, h - 21); }
    for (let sx = 12; sx < w - 9; sx += 24) for (const sy of [12, h - 18]) rect([150, 156, 170], sx, sy, 3, 3);
    for (let k = 0; k < 7; k++) rect([62, 64, 74], 9 + ((k * 37 + 11) % (w - 30)), 15 + ((k * 23) % (h - 36)), 6 + (k % 3) * 3, 3);
    // two small windows, lit warm, with a glint
    for (const wx of [w * 0.2, w * 0.74]) {
      const wxr = Math.round(wx / 3) * 3, wy = up ? h - 36 : 15;
      rect([20, 22, 30], wxr - 3, wy - 3, 36, 24); rect([255, 214, 120], wxr, wy, 30, 18); rect([255, 240, 190], wxr, wy, 30, 3); rect([255, 252, 232], wxr + 3, wy + 3, 6, 3);
      rect([60, 40, 20], wxr + 14, wy, 3, 18);
    }
    // a hazard stripe along the ground edge, and a beacon that blinks
    for (let sx = 6; sx < w - 12; sx += 12) { rect([244, 204, 92], sx, up ? 3 : h - 9, 6, 3); rect([30, 30, 36], sx + 6, up ? 3 : h - 9, 6, 3); }
    const blink = Math.floor(clock / 30) % 2;
    rect([36, 36, 44], w / 2 - 6, up ? h - 3 : -9, 12, 12); rect(blink ? [255, 90, 70] : [120, 40, 36], w / 2 - 3, up ? h : -6, 6, 6);
    // the hatch, in the middle of the face on the ground line, with its step and a lamp over it
    const hx = Math.round(place.doorX - cx) - 24, hy = up ? y : y + h - 14;
    g.color(20, 20, 26); g.fill(hx - 4, hy - 2, 56, 16);
    g.color(185, 185, 185); g.fill(hx, hy, 48, 12);
    g.color(122, 122, 132); g.fill(hx + 21, hy, 6, 12); // the two leaves of the door meet
    g.color(244, 204, 92); g.fill(hx - 4, hy, 4, 12); g.fill(hx + 48, hy, 4, 12);
    g.color(196, 170, 120); g.fill(hx + 12, up ? hy + 14 : hy - 4, 24, 4); // the step
    g.color(150, 255, 170, blink ? 255 : 140); g.fill(hx + 21, up ? hy + 20 : hy - 10, 6, 6); // the lamp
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
      if (this.touchdown < 1) this.drawSpace(g, deck, cx, cy);
      this.planet.drawWorld(ctx, g, state, me, cx + place.x, cy + place.y, k);
    } else {
      this.drawSpace(g, deck, cx, cy);
      this.drawShip(g, state, cx, cy, clock);
      this.drawAboard(g, state, player, cx, cy);
      this.drawCrew(g, state, me, cx, cy);
    }
    if (state.landed) this.drawAboard(g, state, player, cx, cy);
    this.drawFire(g, state, cx, cy, clock, true);
    this.drawBits(g, cx, cy);
    this.drawSpray(g, state, player, cx, cy, clock);
    if (!state.landed) g.image(vignette(W, H), 0, 0);
    if (state.systems.power < 20 && !state.landed) { g.color(0, 0, 12, 90 + (clock % 47 < 3 ? 60 : 0)); g.fill(0, 0, W, H); } // the lights are failing
    if (player.scald > 0 && Math.trunc(player.scald / 8) % 2 === 0) { g.color(255, 60, 20, 60); g.fill(0, 0, W, H); }

    const alerts = S.alerts(state);
    if (alerts.length > 0 && !state.landed && Math.trunc(clock / 30) % 2 === 0) {
      g.color(255, 40, 30, 70);
      g.fill(0, 0, W, 6); g.fill(0, H - 6, W, 6); g.fill(W - 6, 0, 6, H);
    }
    if (player.sitting === 0) this.point(g, state, player, deck, cx, cy);
    this.drawBars(g, state, player, cx, cy);

    Hud.prompt(g, this.promptText(state, player), player.notice);
    if (state.landed) { // the same notepad and lesson as outside
      this.planet.drawBanner(g, state);
      if (this.planet.notes) this.planet.drawNotes(g, state);
    } else {
      if (!state.school) this.drawFlight(g, state);
      Hud.plan(g, state, me, W - 176, H - 66 - Math.trunc(D.MAP_H / 42) + 58, 42, clock);
      if (prefs.sidebar) Hud.sidePanel(g, state, clock, this.hallName(deck, player), this.roomName(deck, player), alerts, this.tracked(state), code);
      Hud.sideTab(g, prefs.sidebar, alerts);
    }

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
  }

  /** The bare plating round the rooms while in flight. */
  drawSpace(g, deck, cx, cy) {
    const plate160 = hull();
    for (let x = -mod(cx, 160); x < W; x += 160) {
      for (let y = -mod(cy, 160); y < H; y += 160) {
        const covered = deck.walled.some(r => x + cx >= r.x - 8 && x + cx + 160 <= r.x + r.w + 8 && y + cy >= r.y - 8 && y + cy + 160 <= r.y + r.h + 12);
        if (!covered) g.image(plate160, x, y);
      }
    }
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
    return D.inside(deck.rooms[D.NAV], 0, p.x, p.y) ? 'THE NOSE' : 'SIDE ROOM';
  }

  roomName(deck, p) {
    const side = deck.sides.findIndex(r => D.inside(r, 0, p.x, p.y));
    if (side >= 0) return D.SIDE_NAME[side];
    const bay = D.bayAt(deck, p.x, p.y);
    return bay >= 0 ? D.ROOM[bay] : 'DOORWAY';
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

  /** Aboard, the creatures you have won and your tamed animals float along after you. */
  drawAboard(g, state, player, cx, cy) {
    if (player?.area !== 'deck') return;
    followers(g, state, player, cx, cy, true).sort((a, b) => a.y - b.y).forEach(f => f.draw());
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
      else if (b.kind === FOAM) { const s = 6 + Math.trunc(Math.max(0, 18 - life) / 2); g.color(240, 250, 255, Math.min(230, 60 + life * 10)); g.oval(x - s / 2, y - s / 2, s, s); }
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

  // ---- the deck itself ----

  drawDeck(g, state, deck, cx, cy, clock) {
    const a = state.aboard;
    const seen = r => r.x - cx < W + 10 && r.x + r.w - cx > -10 && r.y - cy < H + 10 && r.y + r.h - cy > -10;
    // built up in passes so that wherever rooms meet, the walls open into each other
    const near = deck.walled.filter(seen);
    g.color(50, 50, 50);
    for (const r of near) g.fill(r.x - cx - 8, r.y - cy - 8, r.w + 16, r.h + 20);
    g.color(243, 243, 243);
    for (const r of near) g.fill(r.x - cx - 3, r.y - cy - 3, r.w + 6, r.h + 6);
    for (const r of near) { // pipes run along the walls
      g.color(196, 128, 74); g.fill(r.x - cx, r.y - cy + 1, r.w, 4);
      g.color(150, 150, 150); g.fill(r.x - cx + 1, r.y - cy, 4, r.h);
    }
    g.color(161, 161, 161);
    for (const r of near) g.fill(r.x - cx + 7, r.y - cy + 7, r.w - 14, r.h - 14);
    g.color(195, 195, 195);
    for (const r of near) g.fill(r.x - cx + 12, r.y - cy + 20, r.w - 24, r.h - 30);
    deck.walled.forEach((room, k) => {
      if (!seen(room)) return;
      const x = room.x - cx, y = room.y - cy, rw = room.w, rh = room.h;
      g.color(161, 161, 161); g.fill(x + 12, y + 12, rw - 24, rh - 24);
      g.image(floor(rw - 36, rh - 40), x + 18, y + 24);
      for (let side = 0; side < 2; side++) { // portholes onto space
        const px = x + (side === 0 ? 40 : rw - 94), py = y + 34;
        g.color(243, 243, 243); g.oval(px - 5, py - 5, 64, 64);
        g.color(8, 12, 30); g.oval(px, py, 54, 54);
        g.color('#fff');
        for (let s = 0; s < 6; s++) g.fill(px + 10 + mod(s * 17 + k * 7 - Math.trunc(clock / (4 + s % 3)), 34), py + 10 + (s * 13 + k * 5) % 34, 2, 2);
        g.color(255, 255, 255, 70); g.oval(px + 8, py + 6, 20, 12);
      }
    });
    deck.mains.forEach((r, m) => {
      if (!seen(r)) return;
      const x = r.x - cx, y = r.y - cy;
      Decor.hall(g, m, x, y, MAIN_W, MAIN_H);
      this.plate(g, D.MAIN_NAME[m], x + MAIN_W / 2, y + 62, 5);
      g.color(236, 198, 96, 170);
      for (let k = 1; k < 3; k++) for (let d = y + 130; d < y + MAIN_H - 50; d += 44) g.fill(x + 20 + k * 580 - 13, d, 6, 24);
    });
    for (let i = 0; i < 10; i++) {
      const r = deck.rooms[i];
      if (!seen(r)) continue;
      const x = r.x - cx, y = r.y - cy;
      const alarm = a.fault[i] !== S.NONE;
      const dark = a.fault[i] === S.SHORT && mod(clock * 7 + i, 23) < 8;
      if (!dark) g.image(glow(420, 255, 255, 255, 70), x + RW / 2 - 210, y + RH / 2 - 210);
      else { g.color(0, 0, 20, 110); g.fill(x + 12, y + 12, RW - 24, RH - 24); }
      if (alarm) { g.color(255, 40, 20, 18 + Math.trunc(30 * Math.abs(Math.sin(clock * 0.07)))); g.fill(x + 12, y + 12, RW - 24, RH - 24); }
      g.image(glow(200, 255, 255, 255, 80), deck.stations[i].x - cx - 100, deck.stations[i].y - cy - 100);
      Decor.bay(g, i, x, y, clock, state);
      this.plate(g, D.ROOM[i], x + RW / 2, y + 22, 3);
    }
    deck.sides.forEach((r, s) => {
      if (!seen(r)) return;
      const x = r.x - cx, y = r.y - cy;
      g.image(glow(380, 255, 255, 255, 70), x + SIDE_W / 2 - 190, y + SIDE_H / 2 - 190);
      Decor.side(g, s, x, y, clock);
      this.plate(g, D.SIDE_NAME[s], x + SIDE_W / 2, y + 30, 3);
    });
    deck.doors.forEach((d, i) => { if (seen(d)) this.drawDoor(g, state, d, i, cx, cy, clock); });
  }

  /** Two sliding leaves with hazard stripes: they draw apart as someone holds E; a red lamp shut, green open. */
  drawDoor(g, state, d, i, cx, cy, clock) {
    const x = d.x - cx, y = d.y - cy, w = d.w, h = d.h, upright = h > w;
    const open = state.aboard.doorOpen[i];
    const opening = Math.max(0, ...Object.values(state.players).filter(p => p.opening === i).map(p => p.openT));
    const apart = open ? 1 : opening / C.doorTicks(state) * 0.8;
    g.color(50, 50, 50); g.fill(upright ? x : x - 12, upright ? y - 12 : y, upright ? w : w + 24, upright ? h + 24 : h);
    g.color(185, 185, 185); g.fill(x, y, w, h);
    const span = upright ? h : w, leaf = Math.trunc(Math.trunc(span / 2) * (1 - apart * 0.92));
    for (let side = 0; side < 2; side++) {
      const from = side === 0 ? 0 : span - leaf;
      const lx = upright ? x + 18 : x + from, ly = upright ? y + from : y + 18, lw = upright ? w - 36 : leaf, lh = upright ? leaf : h - 36;
      g.color(223, 223, 223); g.fill(lx, ly, lw, lh);
      g.color(250, 250, 250); g.fill(lx, ly, upright ? 4 : lw, upright ? lh : 4);
      g.color(244, 204, 92);
      for (let k = 6; k + 10 < leaf; k += 24) g.fill(upright ? lx + 8 : lx + k, upright ? ly + k : ly + 8, upright ? lw - 16 : 10, upright ? 10 : lh - 16);
      g.color(41, 41, 41); g.rect(lx, ly, Math.max(0, lw - 1), Math.max(0, lh - 1));
    }
    if (open) g.color(110, 255, 140);
    else g.color(...(Math.trunc(clock / 25) % 2 === 0 ? [255, 100, 80] : [170, 60, 50]));
    g.fill(upright ? x + w / 2 - 6 : x - 10, upright ? y - 10 : y + h / 2 - 6, upright ? 12 : 8, upright ? 8 : 12);
  }

  plate(g, name, mid, y, scale) {
    const w = textWidth(name, scale) + 24, h = scale * 7 + 13;
    g.color(41, 41, 41); g.fill(mid - Math.trunc(w / 2), y, w, h);
    g.color(242, 242, 242); g.rect(mid - Math.trunc(w / 2), y, w - 1, h - 1);
    g.text(name, mid - textWidth(name, scale) / 2, y + 7, scale, '#fff');
  }

  drawSeat(g, x, y, clock) {
    g.color(0, 0, 0, 80); g.fill(x - 40, y + 30, 80, 12);
    g.color(220, 220, 218); g.fill(x - 12, y + 18, 24, 20); g.fill(x - 30, y + 34, 60, 8); // the post and foot
    g.color(60, 60, 60); g.fill(x - 34, y - 34, 68, 58);
    g.color(238, 238, 234); g.fill(x - 28, y - 28, 56, 46); // the cushion
    g.color(200, 200, 198); g.fill(x - 44, y - 6, 12, 32); g.fill(x + 32, y - 6, 12, 32); // arm rests
    g.color(...(Math.trunc(clock / 20) % 2 === 0 ? [255, 214, 90] : [180, 140, 50]));
    g.fill(x - 42, y - 12, 8, 6); g.fill(x + 34, y - 12, 8, 6);
    g.label('PILOT SEAT', x, y - 50, 1, rgb(255, 226, 130));
  }

  drawStation(g, x, y, i, clock) {
    const light = [[150, 220, 240], [151, 205, 237], [233, 171, 173], [150, 230, 220], [240, 240, 240],
      [250, 150, 80], [120, 180, 250], [248, 190, 108], [151, 221, 175], [179, 205, 231]][i];
    g.color(0, 0, 0, 90); g.fill(x - 50, y + 28, 100, 10);
    g.color(8, 11, 14); g.fill(x - 48, y - 32, 96, 66);
    g.color(226, 226, 224); g.fill(x - 44, y - 28, 88, 56);
    g.color(21, 29, 33); g.fill(x - 38, y - 24, 76, 36);
    g.color(...light); g.fill(x - 32, y - 20, 64, 28);
    g.color(20, 30, 40);
    for (let k = 0; k < 7; k++) { const h = 4 + mod(k * 7 + i * 5 + Math.trunc(clock / 12), 16); g.fill(x - 28 + k * 9, y + 6 - h, 5, h); }
    for (let k = 0; k < 6; k++) {
      if ((Math.trunc(clock / 20) + k + i) % 3 === 0) g.color('#fff'); else g.color(...light);
      g.fill(x - 34 + k * 13, y + 16, 7, 6);
    }
    g.label(D.ROOM[i], x, y + 42, 1, '#fff');
  }

  /** A smaller console: the side rooms' own, and hull repair. */
  drawSpot(g, x, y, i, clock) {
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) return;
    const name = ['BUNK', 'STOVE', 'UPGRADES', 'WORKBENCH', 'SALVAGE LINE', 'HULL REPAIR'][i - 10];
    const c = [[150, 170, 240], [250, 160, 90], [120, 240, 190], [240, 210, 120], [140, 220, 250], [240, 130, 110]][i - 10];
    g.color(0, 0, 0, 80); g.fill(x - 36, y + 20, 72, 8);
    g.color(20, 20, 24); g.fill(x - 34, y - 22, 68, 46);
    g.color(226, 226, 224); g.fill(x - 30, y - 18, 60, 38);
    g.color(...c); g.fill(x - 24, y - 13, 48, 20);
    g.color(20, 30, 40); for (let k = 0; k < 5; k++) g.fill(x - 20 + k * 9, y - 9 + (Math.trunc(clock / 12) + k * 3) % 9, 5, 3);
    if (Math.trunc(clock / 25) % 2 === 0) g.color('#fff'); else g.color(...c);
    g.fill(x - 24, y + 11, 8, 5);
    g.label(name, x, y + 30, 1, '#fff');
  }

  /** While landed: the chamber's ring on the floor and the hatch to the outside. */
  drawDecon(g, state, cx, cy, clock) {
    if (!state.landed) return;
    const spot = P.deconSpot(state.aboard.layout);
    const x = spot.x - cx, y = spot.y - cy;
    if (x < -200 || x > W + 200 || y < -200 || y > H + 200) return;
    const t = state.airlock ? state.airlock.t : 0;
    g.color(90, 200, 220, 45); g.oval(x - spot.r, y - spot.r * 0.7, spot.r * 2, spot.r * 1.4);
    g.color(...(Math.trunc(clock / 20) % 2 === 0 ? [140, 255, 230] : [90, 180, 170])); g.ring(x - spot.r, y - spot.r * 0.7, spot.r * 2, spot.r * 1.4);
    const open = state.hatch ? 1 : Math.max(0, Math.min(1, (t - P.SCRUB_TICKS) / (P.CYCLE_TICKS - P.SCRUB_TICKS)));
    const hatch = P.hatchRect(state.aboard.layout);
    const place = P.shipPlace(state);
    const hx = hatch.x - cx, edge = place.edge - cy;
    // the way out: from the room, through the plating, to the ground
    const from = place.up ? edge : hatch.y - cy, to = place.up ? hatch.y + hatch.h - cy : edge;
    g.color(20, 20, 26); g.fill(hx - 4, from, hatch.w + 8, to - from);
    g.color(185, 185, 185); g.fill(hx + 4, from, hatch.w - 8, to - from);
    g.color(196, 170, 120); g.fill(hx + hatch.w / 2 - 30, place.up ? edge - 22 : edge, 60, 22); // the step down
    g.color(150, 128, 92); g.fill(hx + hatch.w / 2 - 30, place.up ? edge - 12 : edge + 10, 60, 3);
    const doorY = place.up ? edge : edge - 18;
    g.color(223, 223, 223);
    const leaf = hatch.w / 2 * (1 - open);
    g.fill(hx, doorY, leaf, 18); g.fill(hx + hatch.w - leaf, doorY, leaf, 18);
    g.color(244, 204, 92); g.fill(hx - 8, doorY, 8, 18); g.fill(hx + hatch.w, doorY, 8, 18);
    g.label(state.hatch ? 'HATCH OPEN' : 'OUTER HATCH', x, place.up ? hatch.y - cy + hatch.h + 8 : hatch.y - cy - 16, 1, '#fff');
    g.label('DECON CHAMBER', x, y + (hatch.up ? 30 : -34), 1, rgb(170, 255, 236));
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

  drawWardrobe(g, x, y) {
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) return;
    g.color(41, 41, 41); g.fill(x - 36, y - 34, 72, 56);
    g.color(226, 226, 224); g.fill(x - 32, y - 30, 30, 48); g.fill(x + 2, y - 30, 30, 48);
    g.color(140, 122, 168); g.fill(x - 32, y - 30, 64, 6);
    g.color(41, 41, 41); g.fill(x - 8, y - 8, 3, 10); g.fill(x + 5, y - 8, 3, 10);
    g.label('LOCKERS', x, y + 28, 1, '#fff');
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

  /** The moving parts of a room: the bridge window, the reactor core, fans, the med monitor. */
  animate(g, state, i, rx, ry, clock) {
    const a = state.aboard;
    const cx = rx + RW / 2;
    if (i === D.REACTOR) {
      const heat = a.heat, pulse = a.reactor === 0 ? 0 : Math.trunc(Math.abs(Math.sin(clock * (0.04 + a.reactor * 0.05))) * 18);
      const core = [Math.min(255, 60 + heat * 2), Math.max(40, 220 - heat * 2), Math.max(40, 255 - heat * 3)];
      g.color(...core, 60); g.oval(cx - 90 - pulse, ry + 100 - pulse, 180 + pulse * 2, 180 + pulse * 2);
      g.color(100, 114, 128); g.oval(cx - 74, ry + 116, 148, 148);
      g.color(...core); g.oval(cx - 40 - pulse / 2, ry + 150 - pulse / 2, 80 + pulse, 80 + pulse);
      g.color('#fff'); g.fill(cx - 8, ry + 182, 16, 16);
    } else if (i === D.COOLANT) {
      const turn = a.pumpOn && a.coolant > 0 ? clock * 0.2 : 0.4;
      for (const side of [-1, 1]) {
        const x = cx + side * 140, y = ry + 190;
        g.color(20, 28, 36); g.oval(x - 56, y - 56, 112, 112);
        g.color(130, 190, 220);
        for (let k = 0; k < 4; k++) Decor.blade(g, x, y, turn * side + k * Math.PI / 2, 0.6, 50, 46);
      }
      g.color(90, 106, 124); g.fill(cx - 22, ry + 110, 44, 160);
      const level = Math.trunc(a.coolant * 148 / 100);
      g.color(80, 170, 240); g.fill(cx - 16, ry + 264 - level, 32, level);
    } else if (i === D.BRIDGE) {
      g.color(4, 8, 18); g.fill(rx + 60, ry + 70, RW - 120, 150);
      g.color(210, 220, 255);
      for (let k = 0; k < 26; k++) g.fill(rx + 64 + mod(k * 97 - clock * (1 + k % 3), RW - 130), ry + 76 + (k * 53) % 138, 2 + k % 2, 2);
      g.color(130, 150, 164); g.rect(rx + 60, ry + 70, RW - 121, 149); g.fill(cx - 2, ry + 70, 4, 150);
      g.color(150, 166, 182); g.fill(cx - 28, ry + 264, 56, 58); g.fill(cx - 40, ry + 316, 80, 12);
    } else if (i === D.LIFE) {
      for (let k = 0; k < 4; k++) {
        const x = rx + 60 + k * 125;
        g.color(18, 40, 46); g.fill(x, ry + 100, 66, 130);
        const level = Math.trunc((k % 2 === 0 ? a.water : a.filter) * 118 / 100);
        g.color(...(k % 2 === 0 ? [80, 160, 230] : [190, 220, 200])); g.fill(x + 6, ry + 224 - level, 54, level);
        g.color('#fff'); g.fill(x + 14 + (k * 11) % 30, ry + 220 - (clock + k * 40) % Math.max(1, level + 1), 4, 4);
        const name = k % 2 === 0 ? 'WATER' : 'FILTER';
        g.text(name, x + 33 - textWidth(name) / 2, ry + 238, 1, '#fff');
      }
    } else if (i === D.MED) {
      for (let side = 0; side < 2; side++) {
        const x = rx + 50 + side * 320;
        g.color(200, 210, 214); g.fill(x, ry + 110, 140, 70);
        g.color(240, 244, 244); g.fill(x + 6, ry + 116, 40, 58);
        g.color(110, 150, 170); g.fill(x + 50, ry + 116, 84, 58);
      }
      g.color(220, 70, 70); g.fill(cx - 12, ry + 70, 24, 70); g.fill(cx - 35, ry + 93, 70, 24);
      g.color(12, 24, 20); g.fill(cx - 110, ry + 200, 220, 56);
      g.color(120, 240, 160);
      for (let x = 0; x < 212; x += 4) {
        const p = mod(x + clock * 3, 70);
        g.fill(cx - 106 + x, ry + 228 + (p < 6 ? -18 : p < 12 ? 12 : 0), 4, 3);
      }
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
