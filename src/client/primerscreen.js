// Standing on PRIMER (the drawing of Primer.java). The camera follows this player. The rocket console, tools
// menu, bag, detector, notepad and Pip's speech box are this player's own; the lessons are shared.

import { moveInput, drawMoves, hudMoves, moveMenuUp } from './moveart.js';
import { drawGeared } from './worngear.js';
import { Overlook } from './overlook.js';
import { bloomStanding, lifeStanding } from './goodart.js';
import { drawTells, drawMiniTells } from './tells.js';
import { Strings } from './strings.js';
import { took } from '../sim/worn.js';
import { inRing } from '../sim/works.js';
import { ArkPanel, arkStanding, arkHud } from './arkart.js';
import { shipKeep } from '../sim/shipzone.js';
import * as Ark from '../sim/ark.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as P from '../sim/primer.js';
import { WORLDS } from '../sim/worlds.js';
import { ART } from './worldart.js';
import { bindPrimer } from './testart.js';
import * as Art from './primerart.js';
import { apart } from './apart.js';
import { ChessDuel } from './chessgame.js';
import { shadow } from './planetdraw.js';
import { displayName } from '../sim/names.js';
import { G, rgb, mod } from './g.js';
import { textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { wildStanding, wildArrow } from './tameart.js';
import { drawHelper } from './helperart.js';
import { drawKingGround, kingStanding } from './sparkart.js';
import { drawDialogue, inRect, dialogueOver } from './widgets.js';
import { Inventory, picture } from './inventory.js';
import { ChoiceBox } from './choicebox.js';
import { BugDesktop } from './bugdesktop.js';
import { sfx } from './audio.js';
import { underClump } from './swarmart.js';
import { hintFor } from './hints.js';
import { sheet } from './notepaper.js';
import { SIZES, ZOOMS } from '../sim/hover.js';

const LESSON = ['WALK OVER TO PIP (WASD OR ARROWS)', 'CLICK YOUR ROCKET TO OPEN ITS CONSOLE', 'TAKE OUT THE ROCKET DETECTOR AND THE ANALYSIS TOOL',
  'OPEN AND SHUT YOUR NOTEPAD (J, THEN J)', 'SPRINT TO THE FLAG (HOLD SHIFT OR SPACE)', 'USE THE ROCKET DETECTOR (F, THEN CLICK IT)', 'PICK UP THE CUBE (E)',
  'OPEN YOUR PACK (F)', 'ANALYSE THE CUBE (F, CLICK THE ANALYSIS TOOL, SCAN)', 'HOLD E AT THE CRATE', 'GET PAST THE SPARKBOT TO THE GATE', 'TELEPORT BACK TO YOUR ROCKET (E ON THE RING)'];

const SAY = [
  ["PIP: Oh! A pilot! Hello hello! I'm Pip, a Lusk, from the city of Ysmere, very far away.", 'This is PRIMER, where new pilots learn. Walk with WASD or the arrow keys, and come say hi!'],
  ["PIP: You walk like a natural! Lusk have five legs, so I'm a bit jealous. First things first: your ROCKET.", "CLICK on your rocket with the mouse. Its console opens: that's where you keep things and analyse things."],
  ["PIP: That's the console! Click CARGO & ANALYSIS. Then the CARGO tab: your rocket came packed with tools.", 'Select the ROCKET DETECTOR and press TAKE OUT. Then do the same for the ANALYSIS TOOL. (You can carry 3 tools: the bag is one.)'],
  ["PIP: Kitted out! Your pack holds a notepad. It tells you what each planet wants from you.", 'Press J to pull it out, then J again to put it away. I lose mine all the time.', 'EVERY KEY: E uses and picks up. F opens your bag. M is the map. Q is your mask, G your strings. SPACE and CLICK are your two attacks.', 'TAB turns your power on and off. SHIFT sprints. I is where you choose your attacks. Every key is in SETTINGS, then CONTROLS, and you can change any of them.', 'The tabs down the right side are your MENU, QUESTS, PLANETS and BADGES: there is a badge to earn on every planet. Stuck on a line? Press HINT under your notepad. You get one on each planet.'],
  ['PIP: Now hold SHIFT to SPRINT. Race me to the flag!', 'Sprinting tires you out, but your breath comes back when you stop.'],
  ["PIP: Whoosh! We're far from the rocket now. Planets are BIG: it's easy to get lost.", 'Press F to see your tools, and click the ROCKET DETECTOR. It points the way home and says how far.'],
  ['PIP: Never lost again! Planets are full of things to collect. See that glowing cube? I polished it myself.', 'Walk up to it, and when the little arrow points at it, press E to pick it up.'],
  ["PIP: Got it! It's in your BAG now. Press F to look inside your pack, and F again to close it.", 'Everything you pick up goes in there.'],
  ['PIP: Now the clever bit: your ANALYSIS TOOL. Press F, click the tool in your pack, then press SCAN. Every new find earns you something!', "It works on in the background while you play, and tells you when it's done. Analysed things go in your DISCOVERIES (NOTES)."],
  ["PIP: Science! Some things don't open right away. That crate is stuck shut.", 'Stand next to it and HOLD E until the bar fills up. Patience, pilot!', 'Some jobs out there are slower still: you press E to start them, then stay close until they are done.'],
  ['PIP: Eek, careful! Not everything out there is friendly. A sparkbot guards the yard ahead.', "Watch where it goes and slip past it to the gate. If it zaps you, you're sent back to the start of the yard."],
  ['PIP: You did it! I was hiding behind the fence the whole time. Past the gate is a teleport ring.', 'Stand on it and press E: it zips you straight back to your rocket. Many planets have shortcuts like this!'],
  ["PIP: That's everything! You're a real pilot now. I'm so proud I could shed my shell.", 'To get to a new planet: in space press M for the star chart and set a course, then CLICK the planet when it comes into sight.',
    'Oh, and two new worlds have turned up on the charts: LODESTONE, all gray metal, and MOSSVALE, where the moss is catching. Do go and look!',
    "When you want to LAUNCH, walk inside to NAVIGATION and sit in the pilot seat. This is where I leave you: I'm off home to Ysmere. Bye, pilot!"],
];

const PIP_W = 76, PIP_H = 70; // one picture in assets/pip.png (made by YsmereArt itself): row 0 faces right, row 1 left

export class PrimerScreen {
  constructor(rocket, pip, deck) {
    this.rocket = rocket;
    this.pip = pip;
    this.deck = deck; // draws the ship that stands on this ground
    deck.planet = this;
    bindPrimer((g, cx, cy, clock) => { const p = this.p0; if (!p) return; Art.ground(g, cx, cy); Art.flat(g, p, cx, cy, clock); Art.standing(g, p, cx, cy, clock).sort((a, b) => a.y - b.y).forEach(s => s.draw()); }, (g, cx, cy) => Art.ground(g, cx, cy)); // (for the TEST world: the whole place, and its bare ground)
    this.detector = false;
    this.notes = false;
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
    const sprinting = input.held.has('shift') && !player.winded && player.stamina > 0;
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

  /** The notepad, out or away. */
  notePad(up, commands) {
    this.notes = up; this.choosing = false;
    sfx(up ? 'open' : 'close');
    commands.push({ type: 'note', shown: up });
  }

  update(input, state, me) {
    const player = state.players[me];
    const p = state.primer;
    const { held, pressed } = input; // (the keys: the strings only ever take the mouse)
    const commands = [];
    const clicks = [...input.clicks];

    // Q skips a cutscene (and does nothing else while one is on)
    const inScene = (state.landed === 'Stormloom' && player.frozen > 0 && !!state.worlds?.Stormloom?.works?.scene)
      || (!!player.puppet && state.worlds?.Empyrean?.puppet?.cine !== undefined);
    if (inScene && pressed.has('q')) { pressed.delete('q'); commands.push({ type: 'skipScene' }); sfx('select', 60); }
    if (inScene && state.landed === 'Stormloom' && clicks.length) { commands.push({ type: 'use' }); clicks.length = 0; } // a click moves a cutscene on, as E does

    if (!player.mini?.id) this.mini = null;
    else { // a mini game (the vault's computer, the Black King's board) takes the whole screen
      if (this.mini?.n !== player.mini.n) this.mini = { n: player.mini.n, game: player.mini.id === 'chess' ? new ChessDuel(player.mini.army) : new BugDesktop(), done: false };
      this.keys(player, 0, 0, false, false, commands);
      // in auto play the bot works the screen itself, with the same clicks and keys
      const won = this.mini.done ? undefined : this.mini.game.update(state.auto ? this.mini.game.botInput() : input);
      if (won !== undefined) { this.mini.done = true; commands.push({ type: 'miniDone', won, auto: !!state.auto }); }
      return commands;
    }

    // abilities: Z and C aimed with the mouse, a click on a creature locks on, 1 and 2 by a hidden one, I for the admin list
    const zm = this.zoom ?? 1;
    // a click only attacks out in the open: not with a panel, map or speech up, and not on yourself or the rocket
    const screenUp = !!(this.talk.length || ART[state.landed]?.captures?.() || this.inventory.panel || this.notes || player.choice || player.worn || this.ark.up);
    const onMine = player.area === 'planet' && input.clicks.some(click => {
      const c = { x: (click.x - W / 2) / zm + W / 2 + this.camera.x, y: (click.y - H / 2) / zm + H / 2 + this.camera.y }, at = P.shipPlace(state).console;
      return ART[state.landed]?.takes?.(click) || inRect(c, { x: player.x - 30, y: player.y - 30, w: 60, h: 60 }) || inRect(c, { x: at.x - 32, y: at.y - 92, w: 64, h: 98 });
    });
    const panelUp = (!!this.inventory.panel || this.notes || !!player.choice) && !moveMenuUp(); // the mouse and the number keys belong to the panel, not to what lies behind it
    const moved = moveInput(panelUp ? { ...input, clicks: [], pressed: new Set() } : input, state, player, m => ({ x: (m.x - W / 2) / zm + W / 2 + this.camera.x, y: (m.y - H / 2) / zm + H / 2 + this.camera.y + (player.lift ?? 0) }), this.strings.seen,
      player.area === 'planet' && !ART[state.landed]?.busy?.() && !screenUp && !onMine && state.landed !== 'Doodlum');
    commands.push(...moved);
    for (let i = clicks.length - 1; i >= 0; i--) if (moved.used.has(clicks[i])) clicks.splice(i, 1); // (that click was the lock's)
    if (moveMenuUp()) { this.keys(player, 0, 0, false, false, commands); return commands; }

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
    if (!primer && player.talk && this.told !== `${state.landed} ${player.talk.n}`) {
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
    this.typed += 2;
    if (this.talk.length > 0 && dialogueOver(this.talk[0], this.typed, 2)) { this.talk.shift(); this.typed = 0; } // it goes by itself
    this.react(player, p, input);
    if (player.choice && !primer) { // a choice waits for an answer before anything else
      this.keys(player, 0, 0, false, false, commands);
      if (this.talk.length === 0) this.choice.update(input, player.choice, commands);
      else if (pressed.has('enter') || clicks.length) { this.talk.shift(); this.typed = 0; }
      return commands;
    }
    const inv = this.inventory;
    const spent = !!p.hinted?.includes(state.landed);
    if (!this.notes || spent) this.choosing = false;
    if (pressed.has('j') && !inv.panel) { this.notePad(!this.notes, commands); return commands; }
    if (this.notes) { // the page covers the screen: you stand still and it takes the keys and clicks
      this.keys(player, 0, 0, false, false, commands);
      const over = box => box && clicks.some(c => inRect(c, box));
      if (['escape', 'f', 'e'].some(k => pressed.has(k)) || over(this.closeBox)) { this.notePad(false, commands); return commands; }
      if (over(this.hintBox)) { // one hint per planet: HINT, then the line you are stuck on
        if (spent) { this.talk = ["You've already used your hint on this planet."]; this.typed = 0; sfx('deny', 50); }
        else { this.choosing = !this.choosing; sfx('select', 60); }
        return commands;
      }
      const row = this.choosing && clicks.map(c => this.rowsAt.find(r => inRect(c, r))).find(Boolean);
      if (row) {
        this.choosing = false;
        commands.push({ type: 'hint' });
        this.talk = [`HINT: ${hintFor(state.landed, row.line)}`, 'That was your one hint for this planet.'];
        this.typed = 0;
        sfx('glint', 70);
      } else if (this.talk.length && (pressed.has('enter') || clicks.length)) { this.talk.shift(); this.typed = 0; }
      return commands;
    }
    // an open panel takes its own keys and clicks first
    const wasOpen = !!inv.panel;
    const missed = inv.update(input, state, commands);
    if (inv.wantNotes) { inv.wantNotes = false; this.notePad(true, commands); }
    if (inv.refused) {
      inv.refused = false;
      this.talk = ['PIP: Not yet, pilot! Finish the lessons first, then you can launch.'];
      this.typed = 0;
      sfx('deny', 60);
    }

    if (this.talk.length > 0 && !inv.panel && (pressed.has('enter') || missed.length)) {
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
    this.keys(player, x, y, held.has('e') && !wasOpen, held.has('shift'), commands);

    if (pressed.has('f')) inv.toggle(commands);
    if (pressed.has('g') && player.area === 'planet' && state.landed !== 'Empyrean' && !inv.panel && p.bag.includes('microbot_clump')) { commands.push({ type: 'swarm' }); sfx('select', 60); } // the Planet Clump
    // what you took from him: Q puts it on or off (R, the mask's view, is above; long strings are below)
    if (took(state) && player.area === 'planet' && pressed.has('q')) { commands.push({ type: 'wear' }); sfx('select', 60); }

    // a click on the rocket opens its console, as in the game (a click on yourself does nothing: F opens your things)
    const { console } = P.shipPlace(state);
    const zoom = this.zoom ?? 1, unzoom = c => ({ x: (c.x - W / 2) / zoom + W / 2, y: (c.y - H / 2) / zoom + H / 2 });
    const rx = console.x - this.camera.x, ry = console.y - this.camera.y;
    const px = player.x - this.camera.x, py = player.y - this.camera.y;
    for (const click of missed) {
      let c = unzoom(click);
      if (this.turnAng != null && player.area === 'planet') c = { x: W / 2 - (c.y - H / 2), y: H / 2 + (c.x - W / 2) }; // back into the world's own direction
      if (inv.panel || ART[state.landed]?.captures?.()) break;
      if (inRect(c, { x: rx - 32, y: ry - 92, w: 64, h: 98 })) { sfx('open', 70); inv.open('console', commands); }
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

    ctx.save();
    ctx.globalAlpha = fade;
    this.strings.begin(ctx, state, cx, cy);
    if (primer) {
      Art.ground(g, cx, cy);
      if (p.king) drawKingGround(g, p.king, cx, cy, clock);
      else Art.flat(g, p, cx, cy, clock);
    } else ART[state.landed].paint(g, state.worlds[state.landed], cx, cy, clock, this.viewer);
    this.drawDrops(g, state, cx, cy);
    // outside, only the compact hull shows; the whole deck is drawn once you are aboard
    const outsideView = mine.area === 'planet' || mine.area === 'ashore';
    if (outsideView) this.deck.drawPad(g, state, cx, cy);
    ctx.restore();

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
          const faint = o.jar && state.landed !== 'Hush' && o.area === 'planet' ? (o.jar.late && clock % 10 < 5 ? 0.7 : o.id === (me?.id ?? me) ? 0.3 : 0.08) : 1; // (out of the bottled quiet: hardly there)
          if (faint < 1) ctx.globalAlpha = faint;
          if (o.area === 'planet') { underClump(g, o, x, y, clock); ART[state.landed]?.under?.(g, o, x, y, state.worlds[state.landed]); }
          const sunk = o.dug && o.area === 'planet' ? Math.min(1, (state.tick - o.dug) / 6) : 0; // (Burrow: down you go, and then only the ground moves)
          if (sunk) {
            if (sunk < 1) { ctx.save(); ctx.beginPath(); ctx.rect(x - 60, y - 90, 120, 114); ctx.clip(); drawCrewMember(ctx, o.outfit, x, y + Math.round(sunk * 18) * 3, 60, o.face, false, 0); ctx.restore(); }
            if (faint < 1) ctx.globalAlpha = 1;
            return;
          }
          const size = o.hover?.on ? SIZES[o.hover.size] : 1; // hovermode: you stand on the same spot, bigger or smaller
          shadow(g, x, y + 26, 34 * size);
          if (o.bot) drawHelper(ctx, o.kind, x, y, o.face, o.moving, clock);
          else {
            const walking = o.moving && !(o.area === 'planet' && ART[state.landed]?.riding?.(state.worlds[state.landed], o)) ? Math.trunc(clock / 15) % 2 : 0;
            const up = this.strings.hang(g, state, o, me, x, y, cx, cy); // the golden strings
            drawGeared(ctx, g, state, o, x, y + 30 - 30 * size - (o.lift ?? 0) - (o.floatY ?? 0) - up, 60 * size, clock, up || o.floatY ? 0 : walking,
              (px, py, face, frame) => drawCrewMember(ctx, o.outfit, px, py, 60 * size, face, false, frame));
          }
          if (o.area === 'planet') ART[state.landed]?.over?.(g, o, x, y, state.worlds[state.landed]);
          if (faint < 1) ctx.globalAlpha = 1;
          if (outside && o.stamina < 1) { // the breath bar, under your feet
            g.color(20, 16, 12, 200); g.fill(x - 18, y + 28, 36, 4);
            g.color(...(o.winded ? [220, 80, 60] : [240, 210, 90])); g.fill(x - 17, y + 29, Math.round(34 * o.stamina), 2);
          }
          if (crew.length > 1 || o.name) g.label(o.id === me ? o.name || 'YOU' : displayName(o), x, y - 44, 1, o.id === me ? rgb(255, 214, 90) : '#fff');
        },
      };
    });
    const things = primer ? p.king ? [] : Art.standing(g, p, cx, cy, clock) : [...ART[state.landed].standing?.(g, state.worlds[state.landed], cx, cy, clock, this.viewer, shipKeep(state), state) ?? [],
      ...arkStanding(g, state, this.viewer, cx, cy, clock), ...wildStanding(ctx, state, cx, cy, clock)];
    things.push(...bloomStanding(g, state, cx, cy)); // what came up where you flew
    // the rocket and Pip are things like any other to the strings
    things.push({ id: 'rocket', y: place.console.y, draw: () => this.drawRocket(g, place.console.x - cx, place.console.y - cy) });
    if (primer && p.king) things.push(kingStanding(g, p.king, cx, cy, clock));
    if (primer && !p.pipGone && !p.king) things.push({ id: 'pip', y: p.tutor.y - 6, draw: () => this.drawPip(g, p, cx, cy, clock) });
    const grown = [...this.strings.arrange(ctx, state, things, cx, cy), ...lifeStanding(g, state, cx, cy)]; // moved ones where they were put
    if (outsideView) standing = standing.concat(grown, { y: P.hullRect(place).y1 - 1, draw: () => this.deck.drawPad(g, state, cx, cy) }); // what grows behind the ship is behind it
    else { // aboard: the ship lies on top of everything that grows there
      ctx.save(); ctx.globalAlpha = fade;
      grown.sort((a, b) => a.y - b.y).forEach(s => s.draw());
      this.deck.drawHull(g, state, sx, sy);
      ctx.restore();
      this.deck.drawShip(g, state, sx, sy, clock);
    }
    drawMoves(ctx, state, cx, cy, clock, state.landed, 'ground');
    standing.sort((a, b) => a.y - b.y).forEach(s => s.draw());
    drawMoves(ctx, state, cx, cy, clock, state.landed, 'air', mine);
    wildArrow(ctx, state, cx, cy);
    if (primer && !p.king) apart('sparkbot', () => Art.bot(g, p, cx, cy, clock));
    this.strings.end();
  }

  draw(ctx, state, me) {
    const player = state.players[me];
    const p = this.p0 = state.primer;
    const g = new G(ctx);
    ctx.imageSmoothingEnabled = false;
    if (this.mini && player.mini?.id) {
      this.mini.game.draw(g);
      return drawMiniTells(g, player.mini.id, state.tick);
    }
    const held = ART[state.landed]?.camera?.(state.worlds[state.landed], player); // a stage that holds the view still
    const high = !held && state.landed === 'Stormloom' ? player.lift ?? 0 : 0; // up on a cloud you are drawn that far above the spot you stand on: the view rises with you, so you stay in the middle
    const look = held ? 0 : ART[state.landed]?.look?.(state.worlds[state.landed], player, state.tick) ?? 0; // (looking up at something very tall)
    const cx = Math.round((held?.x ?? player.x) - W / 2), cy = Math.round((held?.y ?? player.y) - high - look - H / 2);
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
        if (ang != null && art?.sideways) { this.turnBegin(ctx, ang); art?.shade?.(g, ws, player.x - cx, player.y - cy, state.tick, player, state); ctx.restore(); } // (the words lie on their side too)
        else art?.shade?.(g, ws, player.x - cx, player.y - cy, state.tick, player, state);
      }
    }

    const fighting = state.landed === 'Stormloom' && inRing(player.x, player.y); // nothing on the screen but the fight
    if (!fighting && took(state) && player.area === 'planet') {
      const mine = took(state) === 'mask' ? `Q: MASK AND HAT ${player.worn ? 'ON' : 'OFF'}${player.worn ? (this.strings.out ? '    G: STRINGS ON   CLICK: CATCH / SET DOWN   R: VIEW' : '    G: GOLDEN STRINGS    R: HIS VIEW') : ''}` : `Q: WINGS ${player.worn ? 'ON' : 'OFF'}`;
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
    if (!this.inventory.panel && !player.deep) this.drawArrow(g, state, player, cx, cy, ang);
    ctx.restore();
    const ui = (c, gg) => { // the banner, the notepad, what people say and the question boxes
      if (!player.deep && !fighting) this.drawBanner(gg, state);
      if (!player.deep && !this.inventory.panel && this.talk.length === 0) art?.hud?.(gg, state.worlds[state.landed]);
    };
    const upright = (c, gg) => { // the notepad, what people say and the question boxes stay upright, to be read
      if (!this.notes && !this.inventory.panel && this.talk.length > 0) drawDialogue(c, this.talk[0], this.typed);
      else if (!this.inventory.panel && player.choice && state.landed !== 'Primer') this.choice.draw(gg, player.choice, player);
    };
    if (ang != null && art?.sideways) this.sidewaysUi(ctx, ang, ui); else ui(ctx, g);
    upright(ctx, g);
    if (!this.inventory.panel && !held && this.talk.length === 0) arkHud(g, state, player);
    if (!this.inventory.panel && !held && (this.talk.length === 0 || moveMenuUp())) hudMoves(ctx, state, player); // (the admin's list shows even while someone talks)
    if (player.area === 'planet') ART[state.landed]?.page?.(g, state);
    if (this.inventory.panel) this.inventory.draw(ctx, state, player);
    if (this.notes) { // over everything, with what is said on top of it
      this.drawNotes(g, state);
      if (this.talk.length > 0) drawDialogue(ctx, this.talk[0], this.typed);
    }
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
  drawArrow(g, state, player, cx, cy, ang = null) {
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
    let sx = at[0] - cx, sy = at[1] - cy;
    if (ang != null) [sx, sy] = this.turnPoint(sx, sy + 40, ang), sy -= 40;
    const x = Math.round(sx) - 14, y = Math.round(sy) - 26 - Math.round(Math.abs(Math.sin(this.arrowTick * 0.12)) * 6) - 17;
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
      g.ctx.drawImage(Art.cube(), Math.round(drop.x - cx) - 21, Math.round(drop.y - cy) - 26, 42, 48);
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
  /** PlanetGoals' notepad: ruled paper on a spiral, over the whole screen. Opened from the pack, or with J. */
  drawNotes(g, state, hints = true) {
    const p = state.primer;
    const goals = [];
    if (state.landed !== 'Primer') goals.push(...WORLDS[state.landed].objectives(state.worlds[state.landed], this.viewer, state.tick));
    else if (p.king) goals.push(['KEEP OFF THE MARKED GROUND', false], ['WHEN IT SAGS: E CUTS A STRING', false]);
    else {
      if (p.step > 0) goals.push([`LESSONS DONE: ${Math.min(p.step, LESSON.length)}/${LESSON.length}`, true]);
      for (let k = p.step; k < Math.min(LESSON.length, p.step + 3); k++) goals.push([`${k + 1}. ${LESSON[k]}`, false]);
    }
    goals.push(['THEN LIFT OFF FROM THE PILOT SEAT', false]);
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
    // The page covers the screen: what to do now, large on a marker stripe; everything after it; what is done is only counted.
    const x = 80, y = 24, W0 = W - 160, high = H - 40, TW = W0 - 96;
    const haul = goals.filter(q => q[3] === 'haul'), info = goals.filter(q => q[3] && q[3] !== 'haul'), lift = goals.filter(q => q[0].startsWith('THEN LIFT OFF'));
    const real = goals.filter(q => !q[3] && !lift.includes(q) && !q[0].startsWith('LESSONS DONE') && q[2] !== true);
    const extra = goals.filter(q => q[2] === true && !q[3] && !q[1]);
    const lesson = state.landed === 'Primer' && !p.king;
    const total = lesson ? LESSON.length : real.length, have = lesson ? Math.min(p.step, LESSON.length) : real.filter(q => q[1]).length;
    const todo = [...real.filter(q => !q[1]), ...extra];
    if (!todo.length) todo.push(['LIFT OFF FROM THE PILOT SEAT', false, false, true]);
    const wrap = (text, size) => {
      const out = []; let line = '';
      for (const word of text.split(' ')) { const next = line ? `${line} ${word}` : word; if (line && textWidth(next) * size > TW) { out.push(line); line = word; } else line = next; }
      if (line) out.push(line);
      return out;
    };
    const [first, ...rest] = todo;
    g.color(8, 6, 16, 215); g.fill(0, 0, W, H);
    const paper = sheet(W0, high);
    g.ctx.imageSmoothingEnabled = false;
    g.ctx.drawImage(paper.image, x - 4, y - 4, paper.w, paper.h);
    for (let k = 26; k < W0 - 20; k += 27) { // the spiral: bent here and there, one ring gone
      const n = Math.floor(k / 27), off = (n * 7) % 5 - 2;
      if (n % 11 === 7) continue;
      g.color(40, 34, 40); g.fill(x + k + off, y - 12 + (n % 3) * 2, 6, 24); g.color(200, 200, 210); g.fill(x + k + off + 2, y - 10 + (n % 3) * 2, 2, 19);
    }
    const ink = rgb(44, 36, 58), green = rgb(36, 108, 54), faint = rgb(88, 76, 92), red = rgb(166, 52, 40), left = x + 64;
    const wobble = (k, n) => ((k * 7 + n * 13) % 5) - 2;
    const jot = (text, tx, ty, size, colour, seed) => { // word by word, none of them quite level
      let at = tx + wobble(seed, 1);
      text.split(' ').forEach((word, i) => { g.text(word, at, ty + Math.round(wobble(seed, i) * 0.7), size, colour); at += textWidth(`${word} `) * size; });
    };
    const scrawl = (x0, y0, x1, y1, thick) => { // a pen stroke
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 3;
      for (let i = 0; i <= n; i++) g.fill(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n + ((i * 5) % 7 < 2 ? 1 : 0)), thick, thick);
    };
    let at = left;
    [...'OBJECTIVES'].forEach((c, i) => { g.text(c, at, y + 32 + wobble(i, 3), 4, ink); at += textWidth(c) * 4 + 4; });
    g.color(166, 52, 40); scrawl(left - 4, y + 66, at + 10, y + 62, 3); scrawl(left + 20, y + 70, at - 30, y + 68, 2);
    this.closeBox = { x: x + W0 - 72, y: y + 24, w: 44, h: 40 };
    scrawl(x + W0 - 64, y + 30, x + W0 - 38, y + 56, 5); scrawl(x + W0 - 38, y + 29, x + W0 - 63, y + 57, 5);
    if (total) { // a box for each job, crossed off by hand
      const gap = total > 24 ? 3 : 7, w = Math.max(6, Math.min(16, Math.floor((TW - gap * (total - 1)) / total)));
      for (let k = 0; k < total; k++) {
        const bx = left + k * (w + gap), by = y + 80 + wobble(k, 2);
        g.color(70, 58, 76); g.fill(bx, by, w, 2); g.fill(bx, by + w - 1, w + 1, 2); g.fill(bx - (k % 2), by, 2, w); g.fill(bx + w - 1, by + (k % 3 === 0 ? -2 : 0), 2, w + 1);
        if (k < have) { g.color(36, 128, 60); scrawl(bx + 1, by + 1, bx + w + 3, by + w - 2, 3); scrawl(bx + w + 2, by - 3, bx, by + w - 2, 3); }
      }
    }
    this.rowsAt = [];
    let ry = y + 110;
    info.forEach(([text, done], i) => { jot(text, left, ry, 2, done ? green : ink, i + 40); ry += 22; });
    const marker = (x0, y0, w, h, colour) => { // a highlighter, drawn in a hurry
      g.color(...colour);
      for (let i = 0; i < w; i += 8) { const k = i / 8; g.fill(x0 + i, y0 + wobble(k, 4), Math.min(8, w - i), h + wobble(k, 9)); }
    };
    const mark = (top, h, goal) => {
      if (goal[3]) return;
      this.rowsAt.push({ x: x + 44, y: top, w: W0 - 56, h, line: goal[0] });
      if (this.choosing) { marker(x + 52, top, W0 - 80, h - 3, [255, 190, 80, 110]); g.text('?', x + W0 - 42, top + 5, 2, red); }
    };
    const big = wrap(first[0], 3).slice(0, 5), stripe = big.length * 28 + 14;
    big.forEach((line, k) => marker(left - 10, ry + 5 + k * 28, Math.min(TW + 16, textWidth(line) * 3 + 24), 24, [255, 205, 40, 130]));
    mark(ry, stripe, first);
    big.forEach((line, k) => jot(line, left, ry + 7 + k * 28, 3, ink, k + 1));
    g.color(166, 52, 40); scrawl(left - 30, ry + 16, left - 16, ry + 20, 4); scrawl(left - 16, ry + 20, left - 28, ry + 28, 4); // "this one"
    ry += stripe + 14;
    const next = [...rest, ...haul], floor = y + high - 84;
    let shown = 0;
    for (const goal of next) {
      const lines = wrap(goal[0], 2), h = lines.length * 19 + 9;
      if (ry + h > floor) break;
      mark(ry - 4, h, goal);
      g.color(70, 58, 76); scrawl(left - 18, ry + 7 + wobble(shown, 5), left - 8, ry + 6, 3);
      lines.forEach((line, k) => jot(line, left, ry + k * 19, 2, faint, shown * 3 + k + 5));
      ry += h; shown++;
    }
    if (next.length > shown) jot(`+${next.length - shown} MORE ON THE BACK`, left, ry, 2, faint, 99);
    jot('J OR ESC TO PUT IT AWAY', x + W0 - 190 - textWidth('J OR ESC TO PUT IT AWAY'), y + high - 54, 1, faint, 3);
    this.hintBox = null;
    if (!hints) return;
    const spent = !!p.hinted?.includes(state.landed);
    const label = spent ? 'HINT USED' : this.choosing ? 'CANCEL' : 'HINT (1)';
    const box = this.hintBox = { x: left - 6, y: y + high - 76, w: 150, h: 40 };
    // a scrap stuck on, askew
    g.color(0, 0, 0, 60); for (let i = 0; i < box.w; i += 10) g.fill(box.x + i + 4, box.y + 4 + Math.floor(i / 40), 10, box.h);
    g.color(...(spent ? [184, 176, 164] : this.choosing ? [236, 150, 110] : [150, 196, 230]));
    for (let i = 0; i < box.w; i += 10) g.fill(box.x + i, box.y + Math.floor(i / 40) + wobble(i / 10, 7) * 0.5, 10, box.h + wobble(i / 10, 11));
    g.color(214, 196, 120, 190); g.fill(box.x + 54, box.y - 7, 42, 13);
    g.text(label, box.x + (box.w - textWidth(label) * 2) / 2, box.y + 15, 2, ink);
    if (this.choosing) jot('CLICK A LINE FOR HELP', box.x + 170, box.y + 14, 2, red, 12);
  }
}
