// Standing on PRIMER (the drawing of Primer.java). The camera follows this player. The rocket console, tools
// menu, bag, detector, notepad and Pip's speech box are this player's own; the lessons are shared.

import { drawGeared } from './worngear.js';
import { Overlook } from './overlook.js';
import { bloomStanding, lifeStanding } from './goodart.js';
import { drawTells, drawMiniTells } from './tells.js';
import { Strings } from './strings.js';
import { took } from '../sim/worn.js';
import { ArkPanel, arkStanding, arkHud } from './arkart.js';
import { shipKeep } from '../sim/shipzone.js';
import * as Ark from '../sim/ark.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as P from '../sim/primer.js';
import { WORLDS } from '../sim/worlds.js';
import { ART } from './worldart.js';
import { apart } from './apart.js';
import { shadow } from './planetdraw.js';
import { displayName } from '../sim/names.js';
import { G, rgb, mod } from './g.js';
import { textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { wildStanding, wildArrow } from './tameart.js';
import { drawHelper } from './helperart.js';
import { drawKingGround, kingStanding } from './sparkart.js';
import { drawDepth, palStanding, followers, palBar } from './palsart.js';
import { palRows } from '../sim/pals.js';
import { drawDialogue, inRect, dialogueOver } from './widgets.js';
import { Inventory, picture } from './inventory.js';
import { ChoiceBox } from './choicebox.js';
import { BugDesktop } from './bugdesktop.js';
import { sfx } from './audio.js';
import { JavaRandom } from '../sim/rng.js';
import { hintFor } from './hints.js';
import { SIZES, ZOOMS } from '../sim/hover.js';

const LESSON = ['WALK OVER TO PIP (WASD OR ARROWS)', 'CLICK YOUR ROCKET TO OPEN ITS CONSOLE', 'TAKE OUT THE ROCKET DETECTOR AND THE ANALYSIS TOOL',
  'HIDE AND SHOW YOUR NOTEPAD (J, THEN J)', 'SPRINT TO THE FLAG (HOLD SHIFT OR SPACE)', 'USE THE ROCKET DETECTOR (F, THEN CLICK IT)', 'PICK UP THE CUBE (E)',
  'OPEN YOUR BAG (F, THEN THE BAG)', 'ANALYSE THE CUBE (IN THE BAG: SELECT IT, ANALYZE)', 'HOLD E AT THE CRATE', 'GET PAST THE SPARKBOT TO THE GATE', 'TELEPORT BACK TO YOUR ROCKET (E ON THE RING)'];

const SAY = [
  ["PIP: Oh! A pilot! Hello hello! I'm Pip, a Lusk, from the city of Ysmere, very far away.", 'This is PRIMER, where new pilots learn. Walk with WASD or the arrow keys, and come say hi!'],
  ["PIP: You walk like a natural! Lusk have five legs, so I'm a bit jealous. First things first: your ROCKET.", "CLICK on your rocket with the mouse. Its console opens: that's where you keep things and analyse things."],
  ["PIP: That's the console! Click CARGO & ANALYSIS. Then the CARGO tab: your rocket came packed with tools.", 'Select the ROCKET DETECTOR and press TAKE OUT. Then do the same for the ANALYSIS TOOL. (You can carry 3 tools: the bag is one.)'],
  ["PIP: Kitted out! See the notepad in the top left? It tells you what each planet wants from you.", 'Press J to hide it, then J again to bring it back. I lose mine all the time.'],
  ['PIP: Now hold SHIFT or SPACE to SPRINT. Race me to the flag!', 'Sprinting tires you out, but your breath comes back when you stop.'],
  ["PIP: Whoosh! We're far from the rocket now. Planets are BIG: it's easy to get lost.", 'Press F (or click yourself) to see your tools, and click the ROCKET DETECTOR. It points the way home and says how far.'],
  ['PIP: Never lost again! Planets are full of things to collect. See that glowing cube? I polished it myself.', 'Walk up to it, and when the little arrow points at it, press E to pick it up.'],
  ["PIP: Got it! It's in your BAG now. Press F, then click the BAG to look inside.", 'Everything you pick up goes in there.'],
  ['PIP: Now the clever bit: your ANALYSIS TOOL. In the bag, select the cube and press ANALYZE.', "It works on in the background while you play, and tells you when it's done. Analysed things go in your DISCOVERIES (NOTES)."],
  ["PIP: Science! Some things don't open right away. That crate is stuck shut.", 'Stand next to it and HOLD E until the bar fills up. Patience, pilot!'],
  ['PIP: Eek, careful! Not everything out there is friendly. A sparkbot guards the yard ahead.', "Watch where it goes and slip past it to the gate. If it zaps you, you're sent back to the start of the yard."],
  ['PIP: You did it! I was hiding behind the fence the whole time. Past the gate is a teleport ring.', 'Stand on it and press E: it zips you straight back to your rocket. Many planets have shortcuts like this!'],
  ["PIP: That's everything! You're a real pilot now. I'm so proud I could shed my shell.", 'To get to a new planet: in space press M for the star chart and set a course, then CLICK the planet when it comes into sight.',
    "When you want to LAUNCH, walk inside to NAVIGATION and sit in the pilot seat. This is where I leave you: I'm off home to Ysmere. Bye, pilot!"],
];

// the practice cube's picture, from ExtraItems
const CUBE_ART = ['................', '................', '......aaaa......', '....aabbbbaa....', '..aabbccccbbaa..', '..abbccddccbba..', '..abccddddccba..', '..abbccddccbba..',
  '..abbbccccbbba..', '..aabbbbbbbbaa..', '....aabbbbaa....', '......aaaa......', '................', '................', '................', '................'];
const CUBE_COLOURS = { a: 'rgb(40,120,90)', b: 'rgb(90,220,170)', c: 'rgb(190,255,230)', d: 'rgb(250,255,250)' };
const PIP_W = 76, PIP_H = 70; // one picture in assets/pip.png (made by YsmereArt itself): row 0 faces right, row 1 left

const random = new JavaRandom(7);
const FLOWERS = Array.from({ length: 160 }, () => [random.nextDouble() * P.MAP_W, random.nextDouble() * P.MAP_H, random.nextInt(4)]);

export class PrimerScreen {
  constructor(rocket, pip, deck) {
    this.rocket = rocket;
    this.pip = pip;
    this.deck = deck; // draws the ship that stands on this ground
    deck.planet = this;
    this.detector = false;
    this.notes = true;
    this.heard = -1; // the lesson Pip has already spoken about
    this.pipLast = { x: 0, left: false, moving: false };
    this.inventory = new Inventory();
    this.choice = new ChoiceBox();
    this.mini = null; // a game played on this screen only, over everything
    this.overlook = new Overlook(); // the mask's view of all the worlds (R)
    this.strings = new Strings(); // the mask's long strings (hold G)
    this.ark = new ArkPanel(); // UNMAPPED+ (U)
    this.hintY = 0;
    this.choosing = false; // picking the notepad line to get a hint about
    this.rowsAt = []; // where each objective line sits on the notepad
    this.notePage = 0; this.notePages = 1; // a long list is turned over a page at a time
    this.enter();
  }

  /** Stepping out of the hatch: only what should not be carried over is cleared. */
  enter() {
    this.inventory.panel = null;
    this.talk = [];
    this.typed = 0;
    this.sent = '';
    this.stale = 0;
    this.camera = { x: 0, y: 0 };
    this.bits = [];
    this.words = [];
    this.seen = null; // what things were like last tick, to notice what happened
    this.walked = { frame: 0, timer: 0, face: '' };
    this.arrowTick = 0;
    this.told = null; // the last words a planet said to this player
  }

  burst(x, y, n, r, g, b) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, speed = 1 + Math.random() * 3;
      this.bits.push({ x, y, sx: Math.cos(a) * speed, sy: Math.sin(a) * speed - 1.5, life: 30 + Math.floor(Math.random() * 30), color: [r, g, b] });
    }
  }

  say(text, x, y, color) {
    this.words.push({ text, x, y, life: 100, color });
  }

  /** The sounds, bursts and floating words for what has just happened, and this player's walking feet. */
  react(player, p, input) {
    const now = { step: p.step, crate: p.crate, broken: p.crateBroken, notice: player.noticeId, zapped: player.zapped };
    const was = this.seen || now;
    this.seen = now;
    if (now.step > was.step && p.last) {
      this.say(p.last.text, player.x, player.y - 60, [150, 255, 160]);
      this.burst(player.x, player.y - 30, 20, 150, 255, 160);
      sfx('pickup', 80);
      this.talk = [];
    }
    if (now.broken && !was.broken) { this.burst(P.CRATE_AT.x, P.CRATE_AT.y - 10, 30, 200, 150, 90); sfx('crumble', 80); }
    if (Math.floor(now.crate / 12) > Math.floor(was.crate / 12)) sfx('tip', 50);
    if (now.zapped > was.zapped) { this.burst(player.x, player.y - 20, 24, 255, 240, 120); sfx('hit', 80); }
    if (now.notice !== was.notice) {
      this.say(player.notice, player.x, player.y - 50, [255, 230, 190]);
      if (player.notice.startsWith('TELEPORTED')) { this.burst(player.x, player.y - 20, 40, 120, 255, 220); sfx('glint', 90); }
    }

    const feet = this.walked;
    const sprinting = input.held.has(' ') && !player.winded && player.stamina > 0;
    if (!player.moving) Object.assign(feet, { frame: 0, timer: 0 });
    else if (player.face !== feet.face) Object.assign(feet, { face: player.face, frame: 0, timer: 0 });
    else if (++feet.timer >= (sprinting ? 10 : 15)) { feet.timer = 0; feet.frame = 1 - feet.frame; sfx('step', 28); }

    for (const b of this.bits) { b.x += b.sx; b.y += b.sy; b.sy += 0.1; b.life--; }
    this.bits = this.bits.filter(b => b.life > 0);
    for (const w of this.words) { w.y -= 0.5; w.life--; }
    this.words = this.words.filter(w => w.life > 0);
    this.arrowTick++;
  }

  // ---- input ----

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
    const p = state.primer;
    const { held, pressed } = input; // (the keys: the strings only ever take the mouse)
    const commands = [];
    const clicks = [...input.clicks];

    if (!player.mini?.id) this.mini = null;
    else { // a mini game (the vault's computer, the Black King's board) takes the whole screen
      if (this.mini?.n !== player.mini.n) this.mini = { n: player.mini.n, game: player.mini.id === 'chess' ? new ChessDuel(player.mini.army) : new BugDesktop(), done: false };
      this.keys(player, 0, 0, false, false, commands);
      // in auto play the bot works the screen itself, with the same clicks and keys
      const won = this.mini.done ? undefined : this.mini.game.update(state.auto ? this.mini.game.botInput() : input);
      if (won !== undefined) { this.mini.done = true; commands.push({ type: 'miniDone', won, auto: !!state.auto }); }
      return commands;
    }

    if (this.ark.update(input, state)) { // looking through the Ark: you stand still
      this.keys(player, 0, 0, false, false, commands);
      return commands;
    }
    if (this.overlook.update(input, state, player, commands)) { // watching from above: you stand still
      this.keys(player, 0, 0, false, false, commands);
      return commands;
    }
    if (!this.inventory.panel && this.strings.update(input, state, player, this.camera, commands)) { // long strings out
      input = { ...input, clicks: [], downs: [], mouse: { ...input.mouse, down: false } }; // the mouse is theirs
      clicks.length = 0;
    }
    if (pressed.has('v')) commands.push({ type: 'arkFreeze' });

    const primer = state.landed === 'Primer';
    // what a planet says to this player
    const fighting = ART[state.landed]?.fighting?.(player);
    if (!fighting && !primer && player.talk && this.told !== `${state.landed} ${player.talk.n}`) {
      this.told = `${state.landed} ${player.talk.n}`;
      this.talk = [...player.talk.lines];
      this.typed = 0;
      sfx('blip', 60);
    }
    // Pip speaks up once she has reached the next lesson
    const [tx, ty] = P.STATION[Math.min(p.step, P.DONE)];
    if (primer && !p.pipGone && !p.king && this.heard !== p.step && Math.hypot(tx - p.tutor.x, ty - p.tutor.y) < 40) {
      this.heard = p.step;
      this.talk = [...SAY[p.step]];
      this.typed = 0;
      sfx('blip', 60);
    }
    if (fighting) { // a fight takes the whole screen: whatever was open shuts, and no click or key reaches anything under it
      this.talk = [];
      this.choosing = false;
      if (this.inventory.panel) this.inventory.open(null, commands);
      const axis = (a, b) => (a.some(k => held.has(k)) ? -1 : b.some(k => held.has(k)) ? 1 : 0);
      this.keys(player, axis(['a', 'arrowleft'], ['d', 'arrowright']), axis(['w', 'arrowup'], ['s', 'arrowdown']), false, held.has('shift') || held.has(' '), commands);
      ART[state.landed].input({ input, state, ws: state.worlds[state.landed], player, camera: this.camera, commands, busy: false, onThing: () => false });
      return commands;
    }
    this.typed += 2;
    if (this.talk.length > 0 && dialogueOver(this.talk[0], this.typed, 2)) { this.talk.shift(); this.typed = 0; } // it goes by itself
    this.react(player, p, input);
    if (player.choice && !primer) { // a choice waits for an answer before anything else
      this.keys(player, 0, 0, false, false, commands);
      if (this.talk.length === 0) this.choice.update(input, player.choice, commands);
      else if (pressed.has('enter') || clicks.some(c => c.y > H - 110)) { this.talk.shift(); this.typed = 0; }
      return commands;
    }
    const hint = { x: 8 + 49, y: 92 + this.hintY, w: 70, h: 15 };
    if (this.notes && !this.inventory.panel && this.notePages > 1 && clicks.some(c => inRect(c, { x: 8 + 124, y: 92 + this.hintY, w: 38, h: 15 }))) { // the page corner
      this.notePage = (this.notePage + 1) % this.notePages;
      sfx('select', 60);
      return commands;
    }
    const inv = this.inventory;
    const spent = !!p.hinted?.includes(state.landed);
    if (!this.notes || inv.panel || spent) this.choosing = false;
    if (this.notes && !inv.panel) { // one hint per planet: HINT, then the line you are stuck on
      if (clicks.some(c => inRect(c, hint))) {
        if (spent) {
          this.talk = ["You've already used your hint on this planet."];
          this.typed = 0;
          sfx('deny', 50);
        } else {
          this.choosing = !this.choosing;
          sfx('select', 60);
        }
        return commands;
      }
      const row = this.choosing && clicks.map(c => this.rowsAt.find(r => inRect(c, r))).find(Boolean);
      if (row) {
        this.choosing = false;
        commands.push({ type: 'hint' });
        this.talk = [`HINT: ${hintFor(state.landed, row.line)}`, 'That was your one hint for this planet.'];
        this.typed = 0;
        sfx('glint', 70);
        return commands;
      }
    }

    if (pressed.has('j')) {
      this.notes = !this.notes;
      commands.push({ type: 'note', shown: this.notes });
    }

    // an open panel takes its own keys and clicks first
    const wasOpen = !!inv.panel;
    const missed = inv.update(input, state, commands);
    if (inv.refused) {
      inv.refused = false;
      this.talk = ['PIP: Not yet, pilot! Finish the lessons first, then you can launch.'];
      this.typed = 0;
      sfx('deny', 60);
    }

    if (this.talk.length > 0 && !inv.panel && (pressed.has('enter') || missed.some(c => c.y > H - 110))) {
      this.talk.shift();
      this.typed = 0;
      missed.length = 0;
    }

    let x = 0, y = 0;
    if (held.has('a') || held.has('arrowleft')) x = -1;
    else if (held.has('d') || held.has('arrowright')) x = 1;
    if (held.has('w') || held.has('arrowup')) y = -1;
    else if (held.has('s') || held.has('arrowdown')) y = 1;
    if (inv.holds) { x = 0; y = 0; }
    if (this.turnAng != null && player.area === 'planet') [x, y] = [-y || 0, x]; // the camera is turned a quarter: up on the screen is east in the world
    this.keys(player, x, y, held.has('e') && !wasOpen, held.has('shift') || held.has(' '), commands);

    if (pressed.has('f')) inv.toggle(commands);
    // what you took from him: Q puts it on or off (R, the mask's view, is above; long strings are below)
    if (took(state) && player.area === 'planet' && pressed.has('q')) { commands.push({ type: 'wear' }); sfx('select', 60); }

    // a click on yourself opens your things; a click on the rocket opens its console, as in the game
    const { console } = P.shipPlace(state);
    const zoom = this.zoom ?? 1, unzoom = c => ({ x: (c.x - W / 2) / zoom + W / 2, y: (c.y - H / 2) / zoom + H / 2 });
    const rx = console.x - this.camera.x, ry = console.y - this.camera.y;
    const px = player.x - this.camera.x, py = player.y - this.camera.y;
    for (const click of missed) {
      let c = unzoom(click);
      if (this.turnAng != null && player.area === 'planet') c = { x: W / 2 - (c.y - H / 2), y: H / 2 + (c.x - W / 2) }; // back into the world's own direction
      if (inv.panel || ART[state.landed]?.captures?.()) break;
      if (state.landed === 'Circuitra' && player.area === 'planet') commands.push({ type: 'palClick', x: c.x + this.camera.x, y: c.y + this.camera.y });
      if (inRect(c, { x: px - 30, y: py - 30, w: 60, h: 60 })) inv.toggle(commands);
      else if (inRect(c, { x: rx - 32, y: ry - 92, w: 64, h: 98 })) { sfx('open', 70); inv.open('console', commands); }
    }

    if (player.area === 'planet') {
      const onThing = c => inRect(c, { x: px - 30, y: py - 30, w: 60, h: 60 }) || inRect(c, { x: rx - 32, y: ry - 92, w: 64, h: 98 });
      const busy = !!inv.panel || wasOpen || this.talk.length > 0;
      ART[state.landed]?.input?.({ input, state, ws: state.worlds[state.landed], player, camera: this.camera, commands, busy, onThing });
    }

    if (pressed.has('e') && !wasOpen) {
      const toPip = Math.hypot(player.x - p.tutor.x, player.y - p.tutor.y - 30);
      if (primer && !p.pipGone && !p.king && toPip < 70) {
        this.talk = [...SAY[p.step]];
        this.typed = 0;
      } else commands.push({ type: 'use' });
    }
    return commands;
  }
  // ---- drawing ----

  /**
   * The ground, the ship standing on it and everyone on either side of the hatch, with the top left of the
   * view at (cx, cy) on the planet. Aboard and outside draw exactly this. `fade` lays the ground in at touchdown.
   */
  drawWorld(ctx, g, state, me, cx, cy, fade = 1) {
    const p = state.primer;
    const clock = state.tick;
    const place = P.shipPlace(state);
    const sx = cx - place.x, sy = cy - place.y; // the same view, on the deck
    const primer = state.landed === 'Primer';
    const mine = state.players[me];
    // who is looking, as a place on the planet: aboard, the ship's own coordinates are shifted onto it
    this.viewer = mine.area === 'planet' ? mine : { x: mine.x + place.x, y: mine.y + place.y };

    if (mine.deep) { // below the ground: nothing of the planet shows
      drawDepth(g, state, mine, cx, cy, (o, x, y) => drawCrewMember(ctx, o.outfit, x, y, 60, o.face, false, o.moving ? Math.trunc(clock / 15) % 2 : 0));
      return;
    }
    ctx.save();
    ctx.globalAlpha = fade;
    this.strings.begin(ctx, state, cx, cy);
    if (primer) {
      this.drawGround(g, p, cx, cy);
      if (p.king) drawKingGround(g, p.king, cx, cy, clock);
      else this.drawThings(g, p, cx, cy, clock);
    } else ART[state.landed].paint(g, state.worlds[state.landed], cx, cy, clock, this.viewer);
    this.drawDrops(g, state, cx, cy);
    // outside, only the compact hull shows; the whole deck is drawn once you are aboard
    const outsideView = mine.area === 'planet' || mine.area === 'ashore';
    if (outsideView) this.deck.drawPad(g, state, cx, cy);
    else this.deck.drawHull(g, state, sx, sy);
    ctx.restore();
    if (!outsideView) this.deck.drawShip(g, state, sx, sy, clock);

    // everyone and everything that stands up, back to front
    const crew = Object.values(state.players);
    let standing = crew.map(o => {
      if (o.deep) return { y: 0, draw: () => {} }; // down a hole
      const outside = o.area === 'planet' || o.area === 'ashore'; // (ashore: the bot, only for company)
      if (outsideView && !outside) return { y: 0, draw: () => {} }; // aboard, out of sight through the hull
      const at = outside ? { x: o.x, y: o.y } : o.area === 'seat' ? null : { x: o.x + place.x, y: o.y + place.y };
      if (!at) return { y: 0, draw: () => {} };
      return {
        y: at.y,
        draw: () => {
          const x = Math.round(at.x - cx), y = Math.round(at.y - cy);
          if (o.area === 'planet') { ART[state.landed]?.under?.(g, o, x, y, state.worlds[state.landed]); }
          const size = o.hover?.on ? SIZES[o.hover.size] : 1; // hovermode: you stand on the same spot, bigger or smaller
          shadow(g, x, y + 26, 34 * size);
          if (o.bot) drawHelper(ctx, o.kind, x, y, o.face, o.moving, clock);
          else {
            const walking = o.moving && !(o.area === 'planet' && ART[state.landed]?.riding?.(state.worlds[state.landed], o)) ? Math.trunc(clock / 15) % 2 : 0;
            const up = this.strings.legs(g, state, o, me, x, y, cx, cy); // carried on its tentacles
            drawGeared(ctx, g, state, o, x, y + 30 - 30 * size - (o.lift ?? 0) - up, 60 * size, clock, up ? 0 : walking,
              (px, py, face, frame) => {
              const k = o.keys, slant = o.moving && k?.x && k?.y;
              return drawCrewMember(ctx, o.outfit, px, py, 60 * size, slant ? (k.x < 0 ? 'left' : 'right') : face, false, frame);
            });
          }
          if (o.area === 'planet') ART[state.landed]?.over?.(g, o, x, y, state.worlds[state.landed]);
          if (outside && o.stamina < 1) { // the breath bar, under your feet
            g.color(20, 16, 12, 200); g.fill(x - 18, y + 28, 36, 4);
            g.color(...(o.winded ? [220, 80, 60] : [240, 210, 90])); g.fill(x - 17, y + 29, Math.round(34 * o.stamina), 2);
          }
          if (crew.length > 1 || o.name) g.label(o.id === me ? o.name || 'YOU' : displayName(o), x, y - 44, 1, o.id === me ? rgb(255, 214, 90) : '#fff');
        },
      };
    });
    const things = primer ? [] : [...ART[state.landed].standing?.(g, state.worlds[state.landed], cx, cy, clock, this.viewer, shipKeep(state)) ?? [],
      ...arkStanding(g, state, this.viewer, cx, cy, clock), ...wildStanding(ctx, state, cx, cy, clock)];
    things.push(...bloomStanding(g, state, cx, cy)); // what came up where you flew
    things.push(...palStanding(g, state, cx, cy));
    if (mine.area === 'planet') things.push(...followers(g, state, mine, cx, cy));
    // the rocket and Pip are things like any other to the strings
    things.push({ id: 'rocket', y: place.console.y, draw: () => this.drawRocket(g, place.console.x - cx, place.console.y - cy) });
    if (primer && p.king) things.push(kingStanding(g, p.king, cx, cy, clock));
    if (primer && !p.pipGone && !p.king) things.push({ id: 'pip', y: p.tutor.y - 6, draw: () => this.drawPip(g, p, cx, cy, clock) });
    standing = standing.concat(this.strings.arrange(ctx, state, things, cx, cy), lifeStanding(g, state, cx, cy)); // moved ones where they were put
    standing.sort((a, b) => a.y - b.y).forEach(s => s.draw());
    wildArrow(ctx, state, cx, cy);
    if (mine.area === 'planet') palBar(g, mine, cx, cy);
    if (primer && !p.king) apart('sparkbot', () => this.drawBot(g, p, cx, cy, clock));
    this.strings.end();
  }

  draw(ctx, state, me) {
    const player = state.players[me];
    const p = state.primer;
    const g = new G(ctx);
    ctx.imageSmoothingEnabled = false;
    if (this.mini && player.mini?.id) {
      this.mini.game.draw(g);
      return drawMiniTells(g, player.mini.id, state.tick);
    }
    const held = ART[state.landed]?.camera?.(state.worlds[state.landed], player); // a stage that holds the view still
    const cx = Math.round((held?.x ?? player.x) - W / 2), cy = Math.round((held?.y ?? player.y) - H / 2);
    this.camera = { x: cx, y: cy };

    // hovermode's zoom: everything on the ground is drawn bigger or smaller about the middle of the screen
    const zoom = player.hover?.on && !held ? ZOOMS[player.hover.zoom ?? 5] : 1;
    this.zoom = zoom;
    const art = ART[state.landed], ws = state.worlds[state.landed];
    // a world drawn with the camera turned (Slant): the angle eases to what the planet wants, and the art is told
    const turnWant = art?.turn ? (art.turn(ws) ? -Math.PI / 2 : 0) : null;
    if (turnWant == null) this.turnAng = null;
    else {
      if (this.turnAng == null) this.turnAng = turnWant;
      else { const d = turnWant - this.turnAng; this.turnAng += Math.abs(d) < 0.02 ? d : Math.sign(d) * 0.02; }
      art.setAngle?.(this.turnAng);
    }
    const ang = this.turnAng ?? null;
    ctx.save();
    if (zoom < 1) this.drawWide(ctx, state, me, cx, cy, zoom); // already shrunk, so it goes down before the scaling
    else this.wide = null;
    if (zoom !== 1) {
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);
    }
    if (zoom >= 1) {
      if (ang != null && !player.deep) this.drawTurned(ctx, g, state, me, cx, cy, ang);
      else this.drawWorld(ctx, g, state, me, cx, cy);
      if (!player.deep) {
        if (ang != null) this.turnBegin(ctx, ang);
        drawTells(g, state, cx, cy); // small signs of who holds the bosses' strings
        this.strings.draw(g, state, me, cx, cy);
        if (ang != null) ctx.restore();
        if (ang != null && art?.sideways) { this.turnBegin(ctx, ang); art?.shade?.(g, ws, player.x - cx, player.y - cy, state.tick, player); ctx.restore(); } // (the words lie on their side too)
        else art?.shade?.(g, ws, player.x - cx, player.y - cy, state.tick, player);
      }
    }

    if (took(state) && player.area === 'planet') {
      const mine = took(state) === 'mask' ? `Q: MASK AND HAT ${player.worn ? 'ON' : 'OFF'}${player.worn ? (this.strings.out ? '    G: TENTACLES ON  (CLICK LEFT OR RIGHT: THAT STRING CATCHES / SETS DOWN. CLICK YOURSELF: SWING)    R: HIS VIEW' : '    G: TENTACLES    R: HIS VIEW') : ''}` : `Q: WINGS ${player.worn ? 'ON' : 'OFF'}`;
      g.shadowed(mine, 14, H - 22, 1, '#ffe08a');
    }
    if (ang != null) this.turnBegin(ctx, ang);
    for (const b of this.bits) { g.color(...b.color, Math.min(255, b.life * 8)); g.fill(Math.round(b.x - cx), Math.round(b.y - cy), 3, 3); }
    if (ang != null) ctx.restore();
    for (const w of this.words) {
      const alpha = Math.min(255, w.life * 6);
      let wx = w.x - cx, wy = w.y - cy;
      if (ang != null && art?.sideways) { this.turnBegin(ctx, ang); g.shadowed(w.text, wx - textWidth(w.text) / 2, wy, 1, rgb(...w.color, alpha)); ctx.restore(); continue; }
      if (ang != null) [wx, wy] = this.turnPoint(wx, wy, ang); // the words stay upright, at the turned place
      g.shadowed(w.text, wx - textWidth(w.text) / 2, wy, 1, rgb(...w.color, alpha));
    }
    if (ang != null) this.turnBegin(ctx, ang);
    if (!this.inventory.panel && !player.deep) this.drawArrow(g, state, player, cx, cy);
    if (ang != null) ctx.restore();
    ctx.restore();
    const ui = (c, gg) => { // the banner, the notepad, what people say and the question boxes
      if (!player.deep && !art?.full?.(player)) this.drawBanner(gg, state);
      if (!player.deep && !this.inventory.panel && this.talk.length === 0) art?.hud?.(gg, state.worlds[state.landed]);
    };
    const upright = (c, gg) => { // the notepad, what people say and the question boxes stay upright, to be read
      if (this.notes && !this.inventory.panel && !held && !player.deep && !art?.full?.(player)) this.drawNotes(gg, state);
      if (!this.inventory.panel && this.talk.length > 0) drawDialogue(c, this.talk[0], this.typed);
      else if (!this.inventory.panel && player.choice && state.landed !== 'Primer') this.choice.draw(gg, player.choice);
    };
    if (ang != null && art?.sideways) this.sidewaysUi(ctx, ang, ui); else ui(ctx, g);
    upright(ctx, g);
    if (!this.inventory.panel && !held && this.talk.length === 0 && !art?.full?.(player)) arkHud(g, state, player);
    if (this.inventory.panel) this.inventory.draw(ctx, state, player);
    this.ark.draw(g, state, state.tick);
    this.overlook.draw(g, state);
  }
  /** The words and boxes of the screen, drawn upright on a spare picture and then laid on their side with the world (a world that lies sideways has sideways words). */
  sidewaysUi(ctx, ang, draw) {
    if (!this.sideCanvas) { this.sideCanvas = Object.assign(document.createElement('canvas'), { width: W, height: H }); this.sideCtx = this.sideCanvas.getContext('2d'); }
    const o = this.sideCtx;
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.clearRect(0, 0, W, H);
    o.imageSmoothingEnabled = false;
    draw(o, new G(o));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(W / 2, H / 2);
    ctx.rotate(ang);
    ctx.scale(H / W, H / W); // (a screen turned a quarter is only as wide as the old one was tall)
    ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(this.sideCanvas, 0, 0);
    ctx.restore();
  }
  /** The screen's own turn about its middle, for a world drawn with the camera turned. */
  turnBegin(ctx, ang) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(ang);
    ctx.translate(-W / 2, -H / 2);
  }
  /** Where a point of the unturned view lands on the turned screen. */
  turnPoint(x, y, ang) {
    const u = x - W / 2, v = y - H / 2, c = Math.cos(ang), s = Math.sin(ang);
    return [W / 2 + u * c - v * s, H / 2 + u * s + v * c];
  }
  /**
   * The world with the camera turned: the ordinary view is painted in as many screen-sized pieces as it takes to cover the
   * turned screen (the screen is wider than it is tall, so a quarter turn wants a taller piece of the world), then turned.
   */
  drawTurned(ctx, g, state, me, cx, cy, ang) {
    const quarter = Math.abs(Math.abs(Math.sin(ang)) - 1) < 0.001 || Math.abs(Math.sin(ang)) < 0.001;
    this.turnBegin(ctx, ang);
    for (const dx of quarter ? [0] : [-W, 0, W]) {
      for (const dy of [0, -H, H]) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();
        this.drawWorld(ctx, g, state, me, cx + dx, cy + dy);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  /**
   * Zoomed out there are up to 25 screenfuls on show, too many to draw every frame. They are painted a few at a time
   * onto a spare picture, which is swapped in when whole and slid along meanwhile (without the dark and fog).
   */
  drawWide(ctx, state, me, cx, cy, zoom) {
    const key = `${state.landed} ${zoom}`, n = Math.ceil((1 / zoom - 1) / 2), side = 2 * n + 1;
    const sheet = () => {
      const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
      return { canvas, ctx: canvas.getContext('2d'), cx: 0, cy: 0 };
    };
    if (this.wide?.key !== key) this.wide = { key, front: sheet(), back: sheet(), next: 0, whole: false };
    const wide = this.wide, until = performance.now() + 12;
    do {
      const { back } = wide, o = back.ctx;
      if (wide.next === 0) {
        Object.assign(back, { cx, cy });
        o.setTransform(1, 0, 0, 1, 0, 0);
        o.clearRect(0, 0, W, H);
        o.imageSmoothingEnabled = false;
      }
      const i = (wide.next % side) - n, j = Math.floor(wide.next / side) - n;
      o.setTransform(zoom, 0, 0, zoom, W / 2 * (1 - zoom), H / 2 * (1 - zoom));
      o.save();
      o.translate(i * W, j * H);
      o.beginPath();
      o.rect(0, 0, W, H);
      o.clip();
      this.drawWorld(o, new G(o), state, me, back.cx + i * W, back.cy + j * H);
      o.restore();
      if (++wide.next === side * side) {
        [wide.front, wide.back] = [wide.back, wide.front];
        wide.next = 0;
        wide.whole = true;
        break;
      }
    } while (!wide.whole || performance.now() < until);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const { front } = wide;
    ctx.drawImage(front.canvas, Math.round((front.cx - cx) * zoom), Math.round((front.cy - cy) * zoom));
  }
  drawBanner(g, state) {
    const p = state.primer;
    let lesson;
    if (state.landed !== 'Primer') lesson = ART[state.landed].banner?.(state.worlds[state.landed]);
    else if (p.king) lesson = `THE SPARK KING    STRINGS LEFT: ${4 - p.king.cuts}`;
    else if (p.step < 8) lesson = `LESSON ${p.step + 1}/${LESSON.length}: ${LESSON[p.step]}`; // the lesson, at the top
    if (!lesson) return;
    const lw = textWidth(lesson);
    g.color(16, 30, 22, 215); g.fill(W / 2 - lw / 2 - 8, 6, lw + 16, 15);
    g.text(lesson, W / 2 - lw / 2, 10, 1, rgb(200, 255, 200));
  }
  /** Pick.Arrow: the little "E" arrow over whatever E would use. */
  drawArrow(g, state, player, cx, cy) {
    const p = state.primer;
    const near = (x, y, r) => Math.hypot(player.x - x, player.y - y) < r;
    let at = null;
    if (state.landed !== 'Primer') {
      const t = WORLDS[state.landed].target(state, state.worlds[state.landed], player);
      if (t) at = [t.x, t.y - 40];
    } else if (p.king) {
      if (p.king.s === 'spent' && near(p.king.x, p.king.y, 130)) at = [p.king.x, p.king.y - 160];
    } else if (!p.pipGone && near(p.tutor.x, p.tutor.y + 30, 70)) at = [p.tutor.x, p.tutor.y - 50];
    else if (p.cubeOut && near(P.CUBE.x, P.CUBE.y, 55)) at = [P.CUBE.x, P.CUBE.y - 10];
    else if (p.step === P.CRATE && near(P.CRATE_AT.x, P.CRATE_AT.y + 24, 60)) at = [P.CRATE_AT.x, P.CRATE_AT.y - 40];
    else if (p.step >= P.TELEPORT && near(P.RING.x, P.RING.y, 55)) at = [P.RING.x, P.RING.y - 40];
    if (!at) return;
    const x = Math.round(at[0] - cx) - 14, y = Math.round(at[1] - cy) - 26 - Math.round(Math.abs(Math.sin(this.arrowTick * 0.12)) * 6) - 17;
    const rows = [[6, 16], [6, 16], [6, 16], [6, 16], [6, 16], [6, 16], [0, 28], [2, 24], [4, 20], [6, 16], [8, 12], [10, 8], [12, 4]];
    g.color(10, 8, 14);
    rows.forEach(([from, wide], i) => g.fill(x + from, y + i * 2 + 4, wide, 2));
    rows.forEach(([from, wide], i) => {
      if (wide <= 4) return;
      g.color(...(i < 6 ? [255, 226, 92] : [255, 200, 60]));
      g.fill(x + from + 2, y + i * 2 + 4, wide - 4, 2);
    });
    g.color(10, 8, 14); g.fill(x + 6, y, 16, 4);
    g.ctx.font = 'bold 11px monospace';
    g.ctx.textAlign = 'left';
    g.ctx.fillText('E', x + 10, y + 15);
  }
  drawGround(g, p, cx, cy) {
    // the school grounds, on a 6 px grid (the same fineness as everything else): mown grass with tufts, a sandy path with
    // pebbles, the concrete yard with painted lines and cracks, a hedge along the edge of the course, and night beyond it
    const T = 6, ctx = g.ctx;
    const hs = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const rgbOf = (c, k) => `rgb(${Math.max(0, Math.min(255, c[0] + k))},${Math.max(0, Math.min(255, c[1] + k))},${Math.max(0, Math.min(255, c[2] + k))})`;
    const isOut = (wx, wy) => wx < 160 || wy < 420 || wx > P.MAP_W - 160 || wy > 980;
    const clock = Math.floor(performance.now() / 600);
    for (let y = Math.floor(cy / T); y <= (cy + H) / T; y++) {
      for (let x = Math.floor(cx / T); x <= (cx + W) / T; x++) {
        const wx = x * T + 3, wy = y * T + 3, r = hs(x, y), px = x * T - cx, py = y * T - cy;
        let col, k = Math.floor(r * 3) * 5 - 5;
        if (isOut(wx, wy)) {
          const edge = !isOut(wx + 30, wy) || !isOut(wx - 30, wy) || !isOut(wx, wy + 30) || !isOut(wx, wy - 30);
          col = edge ? [26, 22, 52] : [34, 28, 66];
          ctx.fillStyle = rgbOf(col, k);
          ctx.fillRect(px, py, T, T);
          if (!edge && r > 0.965) { // stars, some of which twinkle
            const tw = (clock + x * 3 + y) % 7 === 0;
            ctx.fillStyle = tw ? '#fff6c8' : '#9a90d8';
            ctx.fillRect(px + 3, py + 3, 3, 3);
            if (tw) { ctx.fillRect(px, py + 3, 3, 3); ctx.fillRect(px + 6, py + 3, 3, 3); ctx.fillRect(px + 3, py, 3, 3); ctx.fillRect(px + 3, py + 6, 3, 3); }
          }
          continue;
        }
        const path = Math.abs(wy - 690) < 50, yard = !path && wx > P.YARD_X0 && wx < P.YARD_X1;
        const nearEdge = isOut(wx + 24, wy) || isOut(wx - 24, wy) || isOut(wx, wy + 24) || isOut(wx, wy - 24);
        if (nearEdge && !path) { // the hedge, leafy
          col = [46, 108, 62];
          ctx.fillStyle = rgbOf(col, (r < 0.3 ? -14 : r > 0.8 ? 20 : 0));
          ctx.fillRect(px, py, T, T);
          if (r > 0.55 && r < 0.62) { ctx.fillStyle = '#e8708a'; ctx.fillRect(px + 3, py + 3, 3, 3); } // a blossom
          continue;
        }
        if (path) {
          col = [194, 166, 116];
          ctx.fillStyle = rgbOf(col, k);
          ctx.fillRect(px, py, T, T);
          if (Math.abs(wy - 690) > 41) { ctx.fillStyle = 'rgb(150,124,84)'; ctx.fillRect(px, py, T, T); } // the kerb
          else if (r > 0.9) { ctx.fillStyle = 'rgb(160,134,94)'; ctx.fillRect(px + 3, py + 3, 3, 3); } // pebbles
          else if (r < 0.04) { ctx.fillStyle = 'rgb(214,190,140)'; ctx.fillRect(px, py, 3, 3); }
        } else if (yard) {
          col = [118, 118, 126];
          ctx.fillStyle = rgbOf(col, k + ((x + y) % 2 ? 3 : -3));
          ctx.fillRect(px, py, T, T);
          if (wy % 120 < T) { ctx.fillStyle = 'rgb(226,220,170)'; ctx.fillRect(px, py + 2, T, 2); } // painted lines
          if (r > 0.93) { ctx.fillStyle = 'rgb(86,86,96)'; ctx.fillRect(px, py + (r > 0.96 ? 3 : 0), 6, 3); } // cracks
        } else {
          col = [92, 164, 90];
          ctx.fillStyle = rgbOf(col, k + (Math.floor(wy / 48) % 2 ? 4 : -2)); // mown in stripes
          ctx.fillRect(px, py, T, T);
          if (r > 0.86) { ctx.fillStyle = 'rgb(66,134,70)'; ctx.fillRect(px + 3, py + 3, 3, 3); ctx.fillRect(px, py + 6, 3, 3); } // a tuft
          else if (r > 0.82) { ctx.fillStyle = 'rgb(126,196,112)'; ctx.fillRect(px, py, 3, 3); }
        }
      }
    }
    const petals = [[250, 240, 120], [250, 150, 170], [230, 230, 250], [250, 180, 90]];
    for (const [x, y, kind] of FLOWERS) {
      if (x < 160 || y < 420 || x > P.MAP_W - 160 || y > 980 || Math.abs(y - 690) < 55) continue;
      apart(`flower ${x},${y}`, () => {
        const fx = Math.round((x - cx) / 3) * 3, fy = Math.round((y - cy) / 3) * 3, c = petals[kind];
        g.color(60, 130, 60); g.fill(fx, fy + 3, 3, 6);
        g.color(...c); g.fill(fx - 3, fy, 3, 3); g.fill(fx + 3, fy, 3, 3); g.fill(fx, fy - 3, 3, 3); g.fill(fx, fy + 0, 3, 3);
        g.color(255, 244, 190); g.fill(fx, fy, 3, 3);
      });
    }
  }

  drawThings(g, p, cx, cy, clock) {
    const signs = [['YOUR ROCKET', 560, [P.ROCKET, P.TOOLS]], ['NOTEPAD', 640, [P.NOTE]], ['SPRINT TRACK', 1240, [P.SPRINT]], ['PICK UP', 1420, [P.PICK]],
      ['BAG + ANALYSIS', 1600, [P.BAG, P.ANALYSE]], ['HOLD E', 1780, [P.CRATE]], ['DANGER YARD', 1900, [P.DANGER]], ['TELEPORT', 2480, [P.TELEPORT]]];
    for (const [text, at, lit] of signs) {
      const w = Math.max(40, textWidth(text) + 10), x = at - 40 - cx, y = 610 - cy;
      apart(`sign ${text}`, () => {
        g.color(90, 64, 40); g.fill(x + w / 2 - 2, y + 12, 4, 22);
        g.color(...(lit.includes(p.step) ? [255, 236, 150] : [220, 196, 140])); g.fill(x, y, w, 14);
        g.color(90, 64, 40); g.rect(x, y, w - 1, 13);
        g.text(text, x + 5, y + 4, 1, rgb(60, 40, 30));
      });
    }
    const fx = P.FLAG.x - cx, fy = P.FLAG.y - cy;
    apart('flag', () => {
      g.color(60, 50, 40); g.fill(fx, fy - 70, 4, 70);
      g.color(...(p.step > P.SPRINT ? [120, 230, 120] : [240, 80, 80])); g.fill(fx + 4, fy - 70, 30, 18);
    });

    if (!p.crateBroken) apart('crate', () => {
      const x = P.CRATE_AT.x - 28 - cx, y = P.CRATE_AT.y - 46 - cy;
      g.color(110, 70, 40); g.fill(x, y, 56, 50);
      g.color(150, 100, 56); g.fill(x + 3, y + 3, 50, 44);
      g.color(110, 70, 40); g.fill(x, y + 23, 56, 4); g.fill(x + 26, y, 4, 50);
      if (p.crate > 0) { g.color(0, 0, 0, 160); g.fill(x, y - 14, 56, 8); g.color(150, 255, 160); g.fill(x + 1, y - 13, 54 * p.crate / P.CRATE_TICKS, 6); }
    });

    // the yard's fence and gate
    g.color(80, 60, 40);
    g.fill(P.YARD_X0 - cx - 3, 420 - cy, 6, 180); g.fill(P.YARD_X0 - cx - 3, 800 - cy, 6, 180);
    g.color(...(p.step >= P.DANGER ? [120, 200, 120] : [160, 60, 50])); g.fill(P.GATE_X - cx - 4, 420 - cy, 8, 560);
    if (p.step >= P.DANGER) { g.color(98, 170, 96); g.fill(P.GATE_X - cx - 4, 600 - cy, 8, 200); }

    const rx = P.RING.x - cx, ry = P.RING.y - cy;
    apart('ring', () => {
      g.color(20, 40, 50); g.oval(rx - 33, ry - 17, 66, 34);
      g.color(60, 220, 190); g.oval(rx - 30, ry - 15, 60, 30);
      g.color(170, 255, 236); g.oval(rx - 15, ry - 7, 30, 15);
    });

    if (p.cubeOut) apart('cube', () => {
      const x = P.CUBE.x - cx - 14, y = P.CUBE.y - cy - 14;
      CUBE_ART.forEach((row, j) => [...row].forEach((c, i) => {
        if (c === '.') return;
        g.color(CUBE_COLOURS[c]);
        g.fill(x + Math.floor(i * 28 / 16), y + Math.floor(j * 28 / 16), 2, 2);
      }));
    });
  }

  /** Things put down out of the bag, on whichever planet they were left. */
  drawDrops(g, state, cx, cy) {
    for (const drop of state.primer.drops) {
      if (drop.on !== state.landed) continue;
      g.color(0, 0, 0, 60); g.oval(drop.x - cx - 12, drop.y - cy + 6, 24, 8);
      if (drop.type !== P.CUBE_ITEM) {
        const image = picture(drop.type, 'art/items');
        if (image.complete && image.naturalWidth) g.ctx.drawImage(image, drop.x - cx - 14, drop.y - cy - 14, 28, 28);
        continue;
      }
      CUBE_ART.forEach((row, j) => [...row].forEach((c, i) => {
        if (c === '.') return;
        g.color(CUBE_COLOURS[c]);
        g.fill(drop.x - cx - 14 + Math.floor(i * 28 / 16), drop.y - cy - 14 + Math.floor(j * 28 / 16), 2, 2);
      }));
    }
  }

  /** LandedRocket.draw: the game's rocket, standing with its shadow. */
  drawRocket(g, x, y) {
    g.color(0, 0, 0, 80); g.oval(x - 32, y - 6, 64, 14);
    g.ctx.drawImage(this.rocket, x - 32, y - 92, 64, 96);
  }
  /** Pip, with the game's own pictures: walking on five legs when moving, sitting like a starfish when waiting. */
  drawPip(g, p, cx, cy, clock) {
    const last = this.pipLast;
    if (clock !== last.clock) {
      last.moving = Math.hypot(p.tutor.x - last.x, p.tutor.y - (last.y ?? 0)) > 0.5;
      last.left = p.tutor.x < last.x - 0.1;
      Object.assign(last, { x: p.tutor.x, y: p.tutor.y, clock });
    }
    const frame = last.moving ? Math.trunc(clock / 3) % 16 : 16 + Math.trunc(clock / 20) % 2;
    const x = Math.round(p.tutor.x - cx), y = Math.round(p.tutor.y - cy);
    shadow(g, x, y + 2, Math.trunc(PIP_W * 0.7));
    g.ctx.drawImage(this.pip, frame * PIP_W, last.left ? PIP_H : 0, PIP_W, PIP_H, x - PIP_W / 2, y - PIP_H + 6, PIP_W, PIP_H);
    const top = y - PIP_H;
    g.shadowed('PIP', x - textWidth('PIP') / 2, top - 4, 1, rgb(255, 236, 170));
    if (this.heard !== p.step && !last.moving && Math.trunc(clock / 20) % 2 === 0) {
      g.color(20, 14, 30, 210); g.fill(x - 6, top - 26, 12, 16);
      g.text('!', x - 2, top - 22, 2, rgb(255, 220, 90));
    }
  }
  drawBot(g, p, cx, cy, clock) {
    const x = P.BOT_X - cx, y = p.bot.y - cy;
    if (x < -100 || x > W + 100) return;
    g.color(255, 230, 90, 40 + (clock % 20) * 3); g.oval(x - 80, y - 80, 160, 160);
    g.color(255, 230, 90, 120); g.ring(x - 80, y - 80, 160, 160);
    g.color(80, 80, 90); g.fill(x - 15, y - 18, 30, 24);
    g.color(200, 60, 60); g.fill(x - 9, y - 12, 18, 6);
    g.color(255, 240, 140); g.fill(x - 1, y - 27, 3, 9);
    g.color(255, 250, 180);
    for (let k = 0; k < 5; k++) { const a = clock * 0.3 + k * 1.3; g.fill(x + Math.cos(a) * 27, y - 6 + Math.sin(a) * 18, 3, 3); }
  }

  /** PlanetGoals' notepad: ruled paper on a spiral, at (8, 92). */
  drawNotes(g, state) {
    const p = state.primer;
    const goals = [];
    if (state.landed !== 'Primer') goals.push(...WORLDS[state.landed].objectives(state.worlds[state.landed], this.viewer, state.tick));
    else if (p.king) goals.push(['KEEP OFF THE MARKED GROUND', false], ['WHEN IT SAGS: E CUTS A STRING', false]);
    else {
      if (p.step > 0) goals.push([`LESSONS DONE: ${Math.min(p.step, LESSON.length)}/${LESSON.length}`, true]);
      for (let k = p.step; k < Math.min(LESSON.length, p.step + 3); k++) goals.push([`${k + 1}. ${LESSON[k]}`, false]);
    }
    goals.push(['THEN LIFT OFF FROM THE PILOT SEAT', false]);
    goals.push(...palRows(state));
    if (Ark.open(state) && state.landed) { // after the end: what is left to finish it for good (no hints for these lines)
      if (Ark.tubes().some(t => t.world === state.landed)) {
        const left = Ark.leftOn(state, state.landed).length;
        goals.unshift([left ? `ARK: ${left} TO FREEZE HERE (V)` : 'ARK: ALL FROZEN HERE', !left, true, true]);
      }
      if (state.landed === 'Empyrean' && state.story?.endings.length) {
        const whole = state.story.whole;
        goals.unshift([whole ? 'YOU HAVE FINISHED UNMAPPED' : `TRUE FINISH: ARK ${Ark.count(state)}/${Ark.tubes().length}`, whole, true, true]);
      }
    }
    const W0 = 168, TW = W0 - 30;
    const rows = [];
    for (const [text, done, , info] of goals) {
      let line = '';
      for (const word of text.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (line && textWidth(next) > TW) { rows.push([line, done, info ? null : text]); line = word; } else line = next;
      }
      if (line) rows.push([line, done, info ? null : text]);
      rows.push(null);
    }
    const PER = 14;
    this.notePages = Math.max(1, Math.ceil(rows.length / PER));
    if (this.notePage >= this.notePages) this.notePage = 0;
    const shown = rows.slice(this.notePage * PER, this.notePage * PER + PER);
    const high = Math.min(268, Math.max(W0 - 30, 34 + shown.length * 12 + 10) + 22);
    const x = 8, y = 92;
    g.color(60, 44, 30); g.fill(x, y + 4, W0, high - 4);
    g.color(240, 232, 206); g.fill(x + 2, y + 6, W0 - 4, high - 8);
    g.color(200, 70, 70); g.fill(x + 2, y + 6, W0 - 4, 4);
    for (let k = 10; k < W0 - 6; k += 12) { g.color(40, 34, 40); g.fill(x + k, y, 3, 10); g.color(200, 200, 210); g.fill(x + k + 1, y + 1, 1, 8); }
    g.color(170, 186, 210);
    for (let k = 42; k < high - 6; k += 12) g.fill(x + 4, y + k, W0 - 8, 1);
    g.color(220, 120, 120); g.fill(x + 14, y + 10, 1, high - 12);
    const ink = rgb(40, 34, 60), green = rgb(40, 120, 60);
    g.text('OBJECTIVES', x + 20, y + 16, 2, ink);
    g.text('J', x + W0 - 14, y + 18, 1, rgb(120, 110, 120));
    this.rowsAt = [];
    if (this.notePages > 1) {
      g.color(170, 110, 60); g.fill(x + 124, y + high - 22, 38, 15);
      g.text(`/ >`, x + 128, y + high - 18, 1, '#fff');
    }
    shown.forEach((row, i) => {
      if (!row) return;
      const [text, done, whole] = row, ry = y + 34 + i * 12;
      if (!done && whole !== null) this.rowsAt.push({ x: x + 16, y: ry - 2, w: W0 - 22, h: 12, line: whole });
      if (this.choosing && !done && whole !== null) {
        g.color(255, 214, 90, 120);
        g.fill(x + 16, ry - 2, W0 - 22, 11);
        g.text('?', x + W0 - 12, ry, 1, rgb(170, 60, 40));
      }
      g.text(text, x + 20, ry, 1, done ? green : ink);
      if (done) { g.color(green); g.fill(x + 19, ry + 3, textWidth(text) + 2, 1); }
    });
    this.hintY = high - 22;
    const bx = x + (W0 - 70) / 2, by = y + this.hintY;
    const spent = !!p.hinted?.includes(state.landed);
    const label = spent ? 'HINT USED' : this.choosing ? 'CANCEL' : 'HINT (1)';
    if (this.choosing) g.text('CLICK A LINE FOR HELP', x + 20, by - 11, 1, rgb(170, 60, 40));
    g.color(...(spent ? [170, 160, 150] : this.choosing ? [170, 60, 40] : [60, 110, 170])); g.fill(bx, by, 70, 15);
    g.color(0, 0, 0, 90); g.fill(bx, by + 13, 70, 2);
    g.text(label, bx + (70 - textWidth(label)) / 2, by + 4, 1, '#fff');
  }
}
