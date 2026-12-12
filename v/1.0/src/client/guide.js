// Pip aboard and in space (ShipTutorial.java): flight school, and in an ordinary game showing you the way until
// PRIMER is finished. Each player has their own Pip; only flight school's progress is part of the state.

import { VIEW_W, VIEW_H, planetsInSight } from '../sim/space.js';
import { EVENT, canSkip, target } from '../sim/school.js';
import * as D from '../sim/deck.js';
import { pipMayOpen } from '../sim/crew.js';
import { textWidth, drawText } from './pixeltext.js';
import { drawDialogue, dialogueOver } from './widgets.js';
import { SIDE } from './shiphud.js';
import { sfx } from './audio.js';
import { TEXT, ESCORT } from './pipwords.js';

const FW = 128, FH = 120, FRAMES = 76, LOOP = 228; // a new picture every third tick

export class Guide {
  constructor(image) {
    this.image = image; // assets/art/flier.png: 76 frames; still, moving, suited, suited and moving
    this.reset();
  }

  reset() {
    this.talk = [];
    this.typed = 0;
    this.told = new Set(); // the escort says each thing once
    this.said = -1; // the school step already spoken about
    this.lines = [];
    this.where = null;
    this.x = null;
    this.vx = this.vy = 0;
    this.think = 0;
    this.home = 0;
    this.door = -1;
    this.kick = this.squash = 0;
    this.opens = -1; // the shut door Pip is working
    this.openT = 0;
    this.left = true;
    this.fade = 0;
    this.gone = false;
    this.clock = 0;
    this.board = false;
    this.chart = false;
  }

  /** Hands back the input the screen underneath may have: while Pip talks, clicks and ENTER turn its pages. */
  filter(input) {
    this.ate = false; // whether this tick's ENTER only turned a page
    if (this.talk.length === 0) return input;
    if (input.clicks.length > 0 || input.pressed.has('enter')) {
      this.talk.shift();
      this.typed = 0;
      this.ate = input.pressed.has('enter');
      sfx('blip', 50);
    }
    const pressed = new Set(input.pressed);
    pressed.delete('enter');
    return { ...input, pressed, clicks: [], downs: [] };
  }

  say(lines) {
    this.lines = lines;
    this.talk = [...lines];
    this.typed = 0;
  }

  /** Once a tick. Returns { commands, leave }: leave means go back to the title screen. */
  update(input, state, me, screens) {
    const player = state.players[me], commands = [];
    const space = player.area === 'seat', deck = player.area === 'deck' && !state.landed;
    const school = state.school;
    this.clock++;
    this.typed += 1;
    // a speech box goes by itself (the school's last one waits for ENTER)
    if (this.talk.length > 0 && !(school && EVENT[school.step] === 'end') && dialogueOver(this.talk[0], this.typed, 1)) { this.talk.shift(); this.typed = 0; }

    // things only this screen knows you did
    const board = deck && screens.deck.tab >= 0, chart = space && !!screens.flight.chart;
    if (school && this.board && !board) commands.push({ type: 'school', did: 'board' });
    if (school && this.chart && !chart) commands.push({ type: 'school', did: 'chart' });
    this.board = board;
    this.chart = chart;

    // the school's last line: ENTER goes to the main menu, whether or not Pip has finished leaving
    if (school && EVENT[school.step] === 'end' && this.said === school.step && this.talk.length === 0 && !this.ate && input.pressed.has('enter')) {
      return { commands, leave: true };
    }

    const done = school ? false : state.progress.done.includes('Primer') || (state.primer?.step ?? 0) >= 13;
    this.active = (space || deck) && state.phase !== 'lobby' && !this.gone && !done;
    if (!this.active) {
      if (!space && !deck) this.talk = [];
      return { commands, leave: !!school && input.pressed.has('backspace') };
    }
    this.wants = -1;
    this.move(state, player, space, screens);
    if (this.wants !== this.opens) { this.opens = this.wants; this.openT = 0; }
    if (this.opens >= 0 && ++this.openT >= 30) { // working the latch takes it a moment
      commands.push({ type: 'pipDoor', door: this.opens });
      this.openT = 0;
      sfx('blip', 40);
    }

    if (!school) {
      const near = planetsInSight(state).some(p => Math.hypot(p.x - state.ship.x, p.y - state.ship.y) < 350);
      const stage = deck ? 'deck' : state.asking || chart ? null : state.arrived || near ? 'land' : state.target ? 'wait' : 'chart';
      if (stage && this.talk.length === 0 && (!this.told.has(stage) || input.pressed.has('t'))) {
        this.told.add(stage);
        this.say(ESCORT[stage]);
      }
      return { commands, leave: false };
    }

    if (input.pressed.has('backspace')) return { commands, leave: true };
    const end = EVENT[school.step] === 'end';
    if (school.done === 0 && (this.said !== school.step || this.where !== space)) {
      const repeatEnd = this.said === school.step && end;
      this.said = school.step;
      this.where = space;
      if (!repeatEnd) this.say(TEXT[school.step]);
    } else if (input.pressed.has('t') && this.talk.length === 0) this.say(this.lines);
    if (school.done > 0) this.talk = [];
    if (input.pressed.has('n') && canSkip(school) && !state.asking) commands.push({ type: 'school', skip: true });
    if (end && this.said === school.step && this.talk.length === 0) {
      if (++this.fade === 1) sfx('glint', 80);
    }
    return { commands, leave: false };
  }

  /** Drifts about the screen in space; on the deck stays near you, or goes ahead to where the job is. */
  move(state, player, space, screens) {
    if (this.space !== space) { this.space = space; this.x = null; }
    if (space) {
      if (this.x === null) { this.x = this.toX = VIEW_W - 110; this.y = this.toY = VIEW_H - 220; }
      if (--this.think <= 0) {
        this.think = 90 + Math.floor(Math.random() * 150);
        for (let tries = 0; tries < 12; tries++) {
          const a = 90 + Math.random() * (VIEW_W - 180), b = 100 + Math.random() * (VIEW_H - 330);
          if (Math.hypot(a - VIEW_W / 2, b - VIEW_H / 2) > 170) { this.toX = a; this.toY = b; break; }
        }
      }
      this.vx = this.vx * 0.92 + (this.toX - this.x) * 0.0012;
      this.vy = this.vy * 0.92 + (this.toY - this.y) * 0.0012;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 3) { this.vx *= 3 / speed; this.vy *= 3 / speed; }
      this.x += this.vx;
      this.y += this.vy;
    } else this.aboard(state, player, screens.deck); // in deck coordinates
    if (Math.abs(this.vx) > 0.4) this.left = this.vx < 0;
    if (this.fade > 62) this.gone = true;
  }

  /** On the deck (ShipInterior.guidePlace): keeps to the rooms, goes through doorways, and drifts round you,
      or a little ahead on the way to wherever you are being sent. */
  aboard(state, player, screen) {
    const deck = D.deckLayout(state.aboard.layout), open = state.aboard.doorOpen;
    const cx = player.x, cy = player.y;
    const fits = (x, y) => D.walkable(deck, open, x, y) && D.walkable(deck, open, x - 18, y) && D.walkable(deck, open, x + 18, y) && D.walkable(deck, open, x, y + 34);
    const within = (room, x, y) => { // the nearest place that is well inside this room
      const r = deck.walled[room];
      return [Math.max(r.x + 40, Math.min(r.x + r.w - 40, x)), Math.max(r.y + 24, Math.min(r.y + r.h - 56, y))];
    };
    const doorSide = (i, room) => { // where to be, on this room's side, to go straight through a door
      const d = deck.doors[i], r = deck.walled[room], x = d.x + d.w / 2, y = d.y + d.h / 2;
      return d.w < d.h ? [x + (r.x + r.w / 2 < x ? -90 : 90), y - 17] : [x, y + (r.y + r.h / 2 < y ? -90 : 90) - 17];
    };
    const route = (from, to, openOnly) => { // the first door to take, or -1
      const via = new Array(deck.walled.length).fill(-1), queue = [to];
      while (queue.length > 0) {
        const room = queue.shift();
        deck.doors.forEach((d, i) => {
          const next = d.a === room ? d.b : d.b === room ? d.a : -1;
          if (next < 0 || next === to || via[next] >= 0 || (openOnly && !open[i])) return;
          via[next] = i;
          queue.push(next);
        });
      }
      return via[from];
    };
    // Weightless, like you: with a wall to hand it kicks off hard and coasts; in the open it can only puff and steer
    // a little; close to where it is going it catches hold and eases in.
    const wall = !state.landed && [[34, 0], [-34, 0], [0, 50], [0, -34]].some(([a, b]) => !fits(this.x + a, this.y + b));
    if (this.kick > 0) this.kick--;
    if (this.squash > 0) this.squash--;
    const heads = (to, speed) => {
      const dx = to[0] - this.x, dy = to[1] - this.y, d = Math.hypot(dx, dy);
      const want = Math.min(speed, d * (state.landed ? 1 : 0.09));
      const wx = d < 0.5 ? 0 : dx / d * want, wy = d < 0.5 ? 0 : dy / d * want;
      if (state.landed) { this.vx = wx; this.vy = wy; return; }
      if (wall && !this.kick && d > 90 && Math.hypot(this.vx, this.vy) < speed * 0.6) { // push off
        this.vx = dx / d * speed * 1.25;
        this.vy = dy / d * speed * 1.25;
        this.kick = 55;
        this.squash = 14;
        return;
      }
      const steer = d < 90 ? 0.16 : this.kick > 20 ? 0.015 : 0.05;
      this.vx += (wx - this.vx) * steer;
      this.vy += (wy - this.vy) * steer;
    };

    let here = D.roomAt(deck, cx, cy);
    if (here < 0) here = this.home;
    this.home = here;
    if (this.x === null || this.layout !== state.aboard.layout) {
      this.layout = state.aboard.layout;
      [this.x, this.y] = within(here, cx + 80, cy - 40);
      this.toX = this.x;
      this.toY = this.y;
      this.vx = this.vy = this.think = 0;
      this.door = -1;
    }
    const speed = Math.hypot(this.x - cx, this.y - cy) > 300 ? 8 : 5;
    const room = D.roomAt(deck, this.x, this.y);
    // Pip knows where you are being sent and goes there first: one room ahead of you, waiting at the next door
    const goal = state.school ? target(state, D) : -2;
    const lead = goal === -1 ? null : goal === -2 ? deck.seat : deck.spots[goal];
    let want = here, post = null;
    if (lead) {
      const end = D.roomAt(deck, lead.x, lead.y);
      post = [lead.x, lead.y];
      if (end >= 0 && end !== here) {
        const door = route(here, end, false);
        if (door >= 0) {
          const next = deck.doors[door].a === here ? deck.doors[door].b : deck.doors[door].a;
          if (open[door] || room === next || pipMayOpen(state)) {
            want = next;
            // shut again behind it, with you waiting there: it lets you through
            const d = deck.doors[door];
            if (!open[door] && room === next && pipMayOpen(state) && Math.hypot(cx - d.x - d.w / 2, cy - d.y - d.h / 2) < 220) this.wants = door;
            if (next !== end) {
              const after = route(next, end, false);
              if (after >= 0) post = doorSide(after, next);
            }
          } else post = doorSide(door, here); // flight school's door lesson: it waits for you to open it
        }
      }
    }
    if (this.door >= 0) { // part way through a doorway
      if (!open[this.door] || Math.hypot(this.exit[0] - this.x, this.exit[1] - this.y) < 4) this.door = -1;
      else heads(this.exit, speed);
    }
    if (this.door < 0 && room >= 0 && room !== want) { // wanted in another room: by the doors
      let door = route(room, want, true);
      const through = door >= 0;
      if (!through) door = route(room, want, false);
      if (door >= 0) {
        const entry = doorSide(door, room);
        heads(entry, speed);
        if (!through && pipMayOpen(state)) {
          if (Math.hypot(entry[0] - this.x, entry[1] - this.y) < 30) this.wants = door;
        } else if (through && Math.hypot(entry[0] - this.x, entry[1] - this.y) < 6) {
          this.door = door;
          this.exit = doorSide(door, deck.doors[door].a === room ? deck.doors[door].b : deck.doors[door].a);
        } else if (!through && !this.seen(screen)) [this.x, this.y] = within(want, ...(post ?? [cx + 80, cy - 40])); // shut out of sight: it turns up again
      }
    } else if (this.door < 0) {
      this.kick ??= 0;
      const roam = post ? 28 : 150; // leading: it hovers on the spot; with nowhere to go it drifts round you
      const anchor = post ? within(want, post[0], post[1]) : within(here, cx, cy);
      if (--this.think <= 0 || Math.hypot(this.toX - anchor[0], this.toY - anchor[1]) > roam + 40) {
        this.think = 60 + Math.floor(Math.random() * 90);
        [this.toX, this.toY] = anchor;
        for (let tries = 0; tries < 12; tries++) {
          const a = Math.random() * Math.PI * 2, r = roam * (0.4 + 0.6 * Math.random());
          const spot = within(here, anchor[0] + Math.cos(a) * r, anchor[1] + Math.sin(a) * r * 0.8);
          if (Math.hypot(spot[0] - cx, spot[1] - cy) > (post ? 0 : 55)) { [this.toX, this.toY] = spot; break; }
        }
      }
      const far = Math.hypot(this.toX - this.x, this.toY - this.y);
      if (state.landed || far < 40) { // hovering on the spot
        this.vx = this.vx * 0.9 + (this.toX - this.x) * 0.003;
        this.vy = this.vy * 0.9 + (this.toY - this.y) * 0.003;
      } else heads([this.toX, this.toY], speed);
      const now = Math.hypot(this.vx, this.vy);
      if (now > speed * 1.3) { this.vx *= speed * 1.3 / now; this.vy *= speed * 1.3 / now; }
    }
    const stuck = !fits(this.x, this.y); // a door shut on it: let it get out
    const bounce = state.landed ? 0 : -0.35; // it comes off a wall it runs into
    if (stuck || fits(this.x + this.vx, this.y)) this.x += this.vx;
    else { if (Math.abs(this.vx) > 2) this.squash = 10; this.vx *= bounce; }
    if (stuck || fits(this.x, this.y + this.vy)) this.y += this.vy;
    else { if (Math.abs(this.vy) > 2) this.squash = 10; this.vy *= bounce; }
  }

  seen(screen) {
    const a = this.x - screen.cameraX, b = this.y - screen.cameraY;
    return a > SIDE + 30 && a < VIEW_W - 20 && b > 20 && b < VIEW_H - 40;
  }

  draw(ctx, state, me, deckScreen) {
    const school = state.school;
    if (school) this.strip(ctx, school);
    const player = state.players[me];
    if (!this.active || this.x === null) return;
    const space = player.area === 'seat';
    if (!space && (deckScreen.tab >= 0 || deckScreen.game || player.sitting > 0)) return;
    const x = Math.round(space ? this.x : this.x - deckScreen.cameraX);
    const y = Math.round((space ? this.y : this.y - deckScreen.cameraY) + Math.sin(this.clock * 0.06) * 5);
    const moving = Math.hypot(this.vx, this.vy) > 0.4;
    const row = (space ? 2 : 0) + (moving ? 1 : 0), frame = Math.floor(this.clock % LOOP / LOOP * FRAMES);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - this.fade * 4 / 255);
    ctx.translate(x, y);
    if (!this.left) ctx.scale(-1, 1);
    if (!space) { // leaning into the glide, and squashing as its feet meet a wall
      ctx.rotate(Math.max(-0.45, Math.min(0.45, -Math.abs(this.vx) * 0.07 + this.vy * 0.03 + Math.sin(this.clock * 0.02) * 0.08)));
      const s = Math.sin(Math.min(1, (this.squash ?? 0) / 14) * Math.PI) * 0.22;
      ctx.scale(1 + s, 1 - s);
    }
    ctx.drawImage(this.image, frame * FW, row * FH, FW, FH, -FW / 2, -FH / 2 - 7, FW, FH);
    ctx.restore();
    if (this.fade > 0) { // a ring of light as it goes
      ctx.fillStyle = `rgba(60,200,180,${Math.max(0, 1 - this.fade * 4 / 255)})`;
      for (let k = 0; k < 14; k++) {
        const a = k * 0.45 + this.fade * 0.07, r = 10 + this.fade * 1.2;
        ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 5, 5);
      }
    } else {
      const lx = x - textWidth('PIP') / 2, ly = y + FH / 2 - 3;
      drawText(ctx, 'PIP', lx + 1, ly + 1, 1, '#000');
      drawText(ctx, 'PIP', lx, ly, 1, 'rgb(255,236,170)');
    }
    if (this.talk.length > 0) drawDialogue(ctx, this.talk[0], this.typed);
  }

  /** How far along you are, and flight school's own keys. */
  strip(ctx, school) {
    const x = 196, y = 64, done = school.done > 0;
    const tone = done ? 'rgb(120,255,160)' : 'rgb(112,236,230)';
    ctx.fillStyle = 'rgba(10,16,34,0.92)';
    ctx.fillRect(x, y, 760, 22);
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, 759, 21);
    drawText(ctx, done ? 'DONE!' : `FLIGHT SCHOOL ${school.step + 1} / ${EVENT.length}`, x + 12, y + 8, 1, tone);
    const keys = EVENT[school.step] === 'end' ? 'ENTER: MAIN MENU' : 'T: HEAR IT AGAIN    N: SKIP    BACKSPACE: QUIT';
    drawText(ctx, keys, x + 748 - textWidth(keys), y + 8, 1, 'rgb(180,195,225)');
  }
}