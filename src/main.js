// Starts the game and runs the loop: fixed 50 ticks a second for the simulation, drawing every frame.
// Everyone starts on the title screen. PLAY is single player; the Multiplayer button creates or joins a lobby.

import { bossVoices } from './client/bossvoices.js';
import { TICK_MS, VIEW_W, VIEW_H, createSpaceState, introduce, setBot } from './sim/space.js';
import { Input } from './client/input.js';
import { PLANETS } from './sim/starchart.js';
import { FlightScreen } from './client/flightscreen.js';
import { DeckScreen } from './client/deckscreen.js';
import { PrimerScreen } from './client/primerscreen.js';
import { WaitingRoom } from './client/waitingroom.js';
import { TitleScreen } from './client/titlescreen.js';
import { Cinema } from './client/cinema.js';
import { DeathScreen } from './client/deathscreen.js';
import { doom, URGENT } from './sim/shipsim.js';
import { Messages } from './client/messages.js';
import { validOutfit } from './sim/crew.js';
import { AvatarPanel } from './client/avatarpanel.js';
import { SideMenu } from './client/sidemenu.js';
import { inRing } from './sim/works.js';
import { loadOutfitArt } from './client/outfitart.js';
import { BOT_ID } from './sim/bot.js';
import { HelperPanel } from './client/helperpanel.js';
import { skipTutorial } from './sim/primer.js';
import { adminGo } from './sim/hover.js';
import { openSlides } from './client/slides.js';
import { setMode, COWORKER, SPECTATOR, AUTO_SPEED } from './sim/autoplay.js';
import { LobbyPanel } from './client/lobbypanel.js';
import { HoverPanel } from './client/hoverpanel.js';
import { moveMenuUp } from './client/moveart.js';
import { UpdatesTab } from './client/updatestab.js';
import { SongPanel } from './client/songpanel.js';
import { ART } from './client/worldart.js';
import { VERSION } from './client/updates.js';
import { drawRecall } from './client/sparkart.js';
import { HOST_ID } from './sim/space.js';
import { ChatBox } from './client/chatbox.js';
import { drawText, textWidth } from './client/pixeltext.js';
import { music, soundBlocked, bossSong } from './client/audio.js';
import { mayLeave } from './sim/primer.js';
import { Menus } from './client/menus.js';
import * as Saves from './client/saves.js';
import { prefs, savePrefs } from './client/prefs.js';
import { songCard } from './client/songcard.js';
import { Guide } from './client/guide.js';
import { Soundscape } from './client/sounds.js';
import { createSchoolState } from './sim/space.js';
import { Lobby } from './net/lobby.js';
import { WORLDS } from './sim/worlds.js';
import { LocalSession, HostSession, GuestSession } from './net/session.js';
import { visit } from './client/visit.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Twice as many pixels as the game's 960 x 640, so fine pictures (you) come out sharp. Everything is still placed in
// 960 x 640, and with smoothing off the rest of the pixel art looks as it did.
const SHARP = 2;
canvas.width = VIEW_W * SHARP;
canvas.height = VIEW_H * SHARP;
ctx.scale(SHARP, SHARP);
ctx.imageSmoothingEnabled = false;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

async function start() {
  const [sky, rocket] = await Promise.all([loadImage('assets/space.png'), loadImage('assets/rocket.png'), loadOutfitArt(loadImage)]);
  const pip = await loadImage('assets/pip.png');
  const guide = new Guide(await loadImage('assets/art/flier.png'));
  const params = new URLSearchParams(location.search);
  const input = new Input(canvas);
  // What you wear is yours: it goes with you into lobbies (and is forgotten with the page).
  const savedOutfit = () => {
    const n = Number(visit.getItem('unmapped.outfit'));
    return validOutfit(n) ? n : 0;
  };

  const solo = new LocalSession(createSpaceState({ unlockAll: false, seed: Date.now(), outfit: savedOutfit() }));
  let session = solo;
  let lobby = null;

  // Each player has their own screens; which one shows depends on where that player is.
  const deck = new DeckScreen();
  const screens = { flight: new FlightScreen({ sky, rocket }), deck, planet: new PrimerScreen(rocket, pip, deck), lobby: new WaitingRoom() };
  const messages = new Messages();
  const hover = new HoverPanel();
  const updates = new UpdatesTab(); // the UPDATES tab, top right
  const songs = new SongPanel();
  const hoverIsOn = () => session.me === HOST_ID && !!session.state?.players[session.me]?.hover?.on;
  const death = new DeathScreen();
  // who comes with you: a new voyage asks; the setting, a loaded save and an alien met on the way can change it
  const chooser = new HelperPanel();
  // after taming one, you are shown who you have and asked who comes along
  const choosing = () => session === solo && !!solo.state?.justTamed && !solo.state.dead && prefs.botMode > 0; // (helper mode is off unless you turn it on)
  function pick(id) {
    solo.state.companion = id;
    delete solo.state.justTamed;
    savePrefs();
  }
  let wasDead = false;
  let showing = ''; // so the first screen gets its enter() too
  const noInput = { held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { x: 0, y: 0, down: false, inside: false } };
  const chat = new ChatBox(() => input.held.clear()); // so no key stays "held" while you type

  function screenFor(state) {
    const area = state.players[session.me].area;
    const where = state.phase === 'lobby' ? 'lobby' : area === 'deck' || area === 'planet' ? area : 'flight';
    if (where !== showing) {
      showing = where;
      screens[where].enter?.();
    }
    return screens[where];
  }

  let atTitle = true; // single player does not move until you leave the title screen
  /** Plays a loaded save (single player only). */
  function openSave(state) {
    if (!state || lobby) return false;
    setBot(state, false); // (it comes back by itself if it is switched on)
    // a loaded game brings its own outfit back, unless you have chosen one on this visit
    if (avatar.chosen) state.players[solo.me].outfit = savedOutfit();
    else visit.setItem('unmapped.outfit', state.players[solo.me].outfit ?? 0);
    state.auto = null; // a loaded game waits to be asked again
    state.botMode = undefined;
    solo.state = state;
    session = solo;
    guide.reset();
    atTitle = false;
    showing = '';
    cinema.reset();
    return true;
  }
  const cinema = new Cinema();
  const menus = new Menus({
    current: () => (session === solo || lobby?.isHost ? session.state : null),
    open: openSave,
    atTitle: () => atTitle,
    newGame: () => {
      session = solo;
      solo.state = createSpaceState({ unlockAll: false, seed: Date.now(), outfit: savedOutfit() });
      title.start();
    },
    avatar: () => avatar.open(),
    multiplayer: () => panel.show(true),
    updates: () => title.showUpdates(),
    quit: () => { session = solo; guide.reset(); toTitle(); },
  });
  const autosave = new Saves.Autosave();
  let myName;
  const avatar = new AvatarPanel(() => {
    myName = avatar.name;
    setBot(solo.state, false); // so that it never keeps an outfit you want
    solo.state.players[solo.me].outfit = savedOutfit();
  });
  myName = avatar.name;
  const noises = new Soundscape();
  const side = new SideMenu({
    saves: () => menus.show('save'),
    settings: () => menus.show('settings'),
    // the notepad on a planet (or on a landed deck); the duty board in flight
    quests: where => {
      if (where === 'planet' || session.state.landed) return 'j';
      deck.tab = 2;
      return null;
    },
  });
  /** Which side tabs belong on screen: none over a panel of the screen's own, a mini game or flight school. */
  /** In the storm ring there is nothing on the screen but the fight. */
function inFight(state) {
  const p = state?.landed === 'Stormloom' && state.players[session.me];
  return !!p && inRing(p.x, p.y);
}
function tabsFor(state) {
  if (inFight(state)) return false;
    const player = state.players[session.me], area = player.area;
    if (state.school || state.phase === 'lobby' || player.mini?.id || player.sitting > 0) return null;
    if (area === 'deck') return deck.game || deck.dressing || deck.tab >= 0 ? null : 'deck';
    if (area === 'planet') return screens.planet.inventory.panel || player.choice || ART[state.landed]?.captures?.() ? null : 'planet'; // (a full map has no side tabs over it)
    return screens.flight.chart || state.asking ? null : 'seat';
  }
  let crab = false; // TurboBot was started from the title screen
  let playSince = Date.now(); // when this game began, by the real clock (never sped up, slowed down or paused by anything in the game)
  let saved = 0; // how long AUTOSAVED stays up
  let yours = null; const tests = new WeakSet(); // your own game while you are in TEST MODE, and the games started there (never autosaved)
  const title = new TitleScreen(sky, {
    play: (turbo, go) => { // this page's own game: a new one, unless you have loaded a save
      if (go?.test) { // TEST MODE plays in a game of its own; yours is set aside until you are back at the title
        yours = solo.state;
        solo.state = createSpaceState({ unlockAll: false, seed: Date.now(), outfit: savedOutfit() });
        tests.add(solo.state);
      }
      session = solo;
      guide.reset();
      atTitle = false;
      showing = '';
      crab = !!turbo;
      playSince = Date.now();
      if (turbo) { // the bot plays the whole game, as a crab, at STEADY
        skipTutorial(solo.state);
        solo.state.players[solo.me].outfit = 'crab';
        setMode(solo.state, SPECTATOR, 2);
      }
      if (go) {
        if (go.planet !== 'Primer') skipTutorial(solo.state);
        adminGo(solo.state, solo.state.players[solo.me], go);
        if (go.slides) openSlides();
      }
    },
    tutorial: () => { // a ship of its own, so your flight is left alone and nothing of the school is kept
      session = new LocalSession(createSchoolState(savedOutfit(), Date.now()));
      guide.reset();
      atTitle = false;
      showing = '';
    },
    settings: () => menus.show('settings'),
    avatar: then => avatar.open(then),
    chosen: () => avatar.chosen,
  });
  const toTitle = () => {
    if (yours && tests.has(solo.state)) solo.state = yours;
    yours = null; atTitle = true; title.reset();
  };

  const panel = new LobbyPanel({
    async create(fresh) {
      const made = await Lobby.create();
      if (fresh) { // only once the lobby exists, so a failed try keeps your game
        solo.state = createSpaceState({ unlockAll: false, seed: Date.now(), outfit: savedOutfit() });
        guide.reset();
      }
      enter(made);
      panel.show(false); // the waiting room shows the code
    },
    async join(code) {
      enter(await Lobby.join(code));
      panel.show(false);
    },
    leave: () => { leave(); toTitle(); },
  });

  function enter(joined) {
    leave();
    atTitle = false;
    showing = '';
    setBot(solo.state, false); // the bot is for playing alone
    solo.state.auto = null;
    lobby = joined;
    // A host takes its own flight into the lobby; a guest's flight waits until they come back.
    if (lobby.isHost) {
      introduce(solo.state, solo.me, savedOutfit(), panel.name);
      session = new HostSession(solo.state, lobby);
    } else session = new GuestSession(lobby, savedOutfit(), panel.name);
    lobby.onPlayers = () => panel.setLobby(lobby);
    lobby.onClosed = reason => {
      leave();
      toTitle();
      messages.say(reason);
    };
    panel.setLobby(lobby);
  }

  function leave() {
    if (!lobby) return;
    session.close?.();
    lobby.leave();
    lobby = null;
    session = solo;
    solo.state.players[solo.me].outfit = savedOutfit();
    panel.setLobby(null);
  }

  // a song file dragged onto the game becomes the last boss's song
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => {
    e.preventDefault();
    const file = [...e.dataTransfer?.files ?? []].find(f => /^(audio|video)\//.test(f.type) || /\.(mp3|ogg|wav|m4a|flac|mp4|mov|webm|mkv)$/i.test(f.name));
    if (file) bossSong(file).then(() => messages.say(`BOSS SONG SET: ${file.name.toUpperCase()}`), () => messages.say('THAT FILE HAS NO SOUND THIS BROWSER CAN PLAY.'));
  });
  window.addEventListener('pagehide', () => lobby?.leave());

  let skipping = prefs.skipTutorial;
  let modeWas = ''; // the mode and speed last agreed between the setting and the game
  let last = performance.now();
  let owed = 0;
  function advance() {
    const now = performance.now();
    owed = Math.min(250, owed + now - last); // single player: a hidden tab pauses instead of racing to catch up
    last = now;
    while (owed >= TICK_MS) {
      const menuWas = menus.up;
      menus.update(panel.isOpen || chat.typing || cinema.up ? noInput : input);
      if (menuWas || menus.up) {
        // the game holds still under the menu (a lobby's goes on, but your keys do not reach it)
        if (lobby) for (const event of session.tick([{ type: 'keys', x: 0, y: 0, e: false, shift: false }])) messages.notify(event);
        input.endTick();
        owed -= TICK_MS;
        continue;
      }
      if (atTitle) {
        title.update(panel.isOpen || avatar.isOpen ? noInput : input);
        skipping = prefs.skipTutorial; // so TUTORIAL can still be chosen with the setting on
        input.endTick();
        owed -= TICK_MS;
        continue;
      }
      if (choosing()) { // nothing moves until you have said who is coming
        const id = chooser.update(panel.isOpen || chat.typing ? noInput : input, solo.state);
        if (id) pick(id);
        input.endTick();
        owed -= TICK_MS;
        continue;
      }
      if (session === solo) setBot(solo.state, prefs.botMode > 0);
      else if (session.state) delete session.state.justTamed; // (lobbies have each other)
      // Primer is only in the TUTORIAL: an ordinary flight starts with its tools in hand (skipTutorial leaves the school alone)
      if ((session === solo || lobby?.isHost) && session.state) skipTutorial(session.state);
      if (!lobby && session.state) session.state.players[session.me].name = myName;
      if (session === solo && solo.state && prefs.botMode > 0) {
        // the setting and the chat both change it: whichever changed last wins
        const bot = solo.state;
        if (`${prefs.botMode} ${prefs.botSpeed}` !== modeWas) setMode(bot, prefs.botMode, prefs.botSpeed);
        const now = [bot.botMode ?? COWORKER, bot.botSpeed ?? prefs.botSpeed];
        if (now[0] !== prefs.botMode || now[1] !== prefs.botSpeed) {
          [prefs.botMode, prefs.botSpeed] = now;
          savePrefs();
        }
        modeWas = now.join(' ');
      } else {
        if (session === solo && solo.state?.auto && !crab) setMode(solo.state, 0);
        modeWas = '';
      }

      // switching SKIP TUTORIAL on in the middle of flight school leaves it
      if (prefs.skipTutorial && !skipping && session.state?.school) {
        skipping = true;
        session = solo;
        guide.reset();
        toTitle();
        input.endTick();
        owed -= TICK_MS;
        continue;
      }
      skipping = prefs.skipTutorial;

      // The one place player input meets the simulation.
      const state = session.state;
      const pausing = input.pressed.has('escape') && state && !state.dead && !panel.isOpen && !chat.typing && !cinema.up && tabsFor(state)
        && !side.up && !songs.open && !updates.open && !hover.menu && !hover.placing
        && !screens.planet.ark.up && !ART[state.landed]?.captures?.();
      let commands = [];
      if (wasDead && state && !state.dead) { // a new game, started from the death screen (or a save loaded there)
        guide.reset();
        cinema.reset();
        showing = '';
        modeWas = '';
      }
      wasDead = !!state?.dead;
      const choice = death.update(panel.isOpen || messages.open || chat.typing ? noInput : input, state?.dead, session.me === HOST_ID, session === solo);
      if (state?.dead) {
        chat.take(); // nothing else is listened to
        if (choice === 'new') commands = [{ type: 'restart' }];
        if (choice === 'load') menus.show('save');
      } else if (state) {
        const screen = screenFor(state);
        // the story's pictures lie over everything; alone, the game waits while you look
        const quiet = panel.isOpen || messages.open || chat.typing;
        cinema.watch(state, session.me, session);
        const filmWas = cinema.up;
        if (cinema.up) cinema.update(quiet ? noInput : input);
        const reading = filmWas || cinema.up;
        if (reading && !lobby) {
          input.endTick();
          owed -= TICK_MS;
          continue;
        }
        // while a box is open, the screen under it gets no keys or clicks
        const blocked = quiet || reading;
        chat.busy = hover.typing() || !!(state.players[session.me]?.mini?.id || state.players[session.me]?.nearClock); // T is not the chat key there
        // hovermode (O) is yours when you are playing alone or hosting; its keys come before everything
        const typing = hover.typing(); // hovermode's search box takes the letters
        const book = typing ? { input, commands: [] } : { input: blocked ? noInput : updates.update(input), commands: [] };
        const raw = typing ? book.input : songs.update(book.input, hoverIsOn()); // admin mode's SOUNDTRACKS tab (K)
        const hovering = session.me === HOST_ID && !moveMenuUp() ? hover.update(raw, state, session.me) : { input: raw, commands: [] };
        const own = hovering.input;
        const free = blocked ? noInput : guide.filter(side.filter(own, tabsFor(state), state)); // (the tabs get their clicks first)
        const pipSays = guide.update(own, state, session.me, screens);
        if (pipSays.leave && state.school) {
          session = solo;
          guide.reset();
          toTitle();
          input.endTick();
          owed -= TICK_MS;
          continue;
        }
        commands = book.commands.concat(hovering.commands,screen.update(free, state, session.me), pipSays.commands, chat.take());
        if (!panel.isOpen) messages.update(input);
        for (const c of commands) if (c.type === 'setOutfit') visit.setItem('unmapped.outfit', c.outfit);
      }
      if (pausing) menus.show('pause');
      for (const event of session.tick(commands)) messages.notify(event);
      // a skipped step: as many ticks as fit in the frame, quietly
      for (const t0 = performance.now(); session === solo && solo.state?.auto?.skip && performance.now() - t0 < 40;) session.tick([]);
      // while BOLT plays, time runs faster by its speed
      for (let i = 1; session === solo && solo.state?.auto && i < AUTO_SPEED[solo.state.auto.level]; i++) {
        for (const event of session.tick([])) messages.notify(event);
      }
      if (session.state) noises.tick(session.state, session.me);
      if (session === solo && !tests.has(solo.state) && !solo.state?.auto?.skip && autosave.tick(solo.state, prefs.autosave)) saved = 150;
      if (saved > 0) saved--;
      input.endTick();
      owed -= TICK_MS;
    }
  }

  // Browsers stop animation frames in hidden tabs. A worker's timer keeps going, so a lobby does not
  // freeze when the host looks at another tab.
  const ticker = new Worker(new URL('./net/ticker.js', import.meta.url));
  ticker.onmessage = () => {
    if (lobby) advance(); // advance() goes by the clock, so being called from two places is harmless
  };

  // a planet just finished: the fanfare plays for 40 seconds, whatever the world asks for (Music.victory)
  let watched = null, wasDone = false, fanfareUntil = 0;
  function fanfare(down) {
    if (!down) {
      watched = null;
      return performance.now() < fanfareUntil;
    }
    const done = mayLeave(session.state), here = `${down} ${session.me}`;
    if (watched === here && done && !wasDone && !session.state.progress.done.includes(down)) fanfareUntil = performance.now() + 40000;
    watched = here;
    wasDone = done;
    return performance.now() < fanfareUntil;
  }

  function soundHint() { // browsers stay silent until they have been clicked or a key pressed
    if (!prefs.music || !soundBlocked()) return;
    const here = session.state?.landed;
    if (here && ART[here]?.captures?.()) return; // not over a full map
    const text = 'CLICK OR PRESS A KEY FOR SOUND', w = textWidth(text, 1) + 16, x = Math.round((VIEW_W - w) / 2);
    ctx.fillStyle = 'rgba(10,8,20,0.8)';
    ctx.fillRect(x, 22, w, 16);
    drawText(ctx, text, x + 8, 27, 1, 'rgb(255,224,130)');
  }

  /** The song while the ship is off the ground. */
  function aloft(state) {
    if (state.phase === 'lobby') return 'horizon';
    const trouble = doom(state.aboard); // an emergency aboard has its own, and a worse one near the end
    if (trouble) return trouble.left <= URGENT ? 'tesseron_warden' : 'vigil_storm';
    if (showing === 'flight' && screens.flight.chart) return 'mysteric_milkyway';
    if (state.school) return 'SunlightsCanvas';
    // on the way to a planet, one of the road songs (client/tunes.js)
    const to = PLANETS.indexOf(state.target);
    return to < 0 ? 'space' : ['tune_road', 'tune_breeze', 'tune_long', 'tune_neon', 'tune_drift'][to % 5];
  }

  const arrived = { spot: '', x: 0, y: 0, at: -1e9 };
  /** A short fade up from black whenever the view jumps: through a hatch, down to a planet, or travelling by map. */
  function fadeIn(state) {
    const p = state.players[session.me], spot = `  `, now = performance.now();
    if (!p) return;
    if (spot !== arrived.spot || (p.area === 'planet' && Math.hypot(p.x - arrived.x, p.y - arrived.y) > 1500)) arrived.at = now;
    Object.assign(arrived, { spot, x: p.x, y: p.y });
    const dark = 1 - (now - arrived.at) / 450;
    if (dark <= 0) return;
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dark)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  function frame() {
    requestAnimationFrame(frame); // asked for first: a drawing slip then costs one picture, not the whole game
    advance();
    // on the title screen the lobby button lives in the settings instead
    document.getElementById('lobby-open').style.display = '';
    if (atTitle) {
      chat.show(null);
      music('title');
      title.draw(ctx);
      const ver = `VERSION ${VERSION}`;
      drawText(ctx, ver, 14, VIEW_H - 24, 2, 'rgb(255,224,130)');
      soundHint();
      songCard(ctx, 'title');
      menus.draw(ctx);
      messages.draw(ctx);
      return;
    }
    if (choosing()) {
      chat.show(null);
      chooser.draw(ctx, solo.state);
      soundHint();
      songCard(ctx, 'title');
      menus.draw(ctx);
      messages.draw(ctx);
      return;
    }
    chat.show(lobby || session.state?.players[BOT_ID] ? session.state : null); // lobbies, and your alien
    const down = session.state?.landed; // one place once down: no change at the hatch
    const place = () => session.state.dead ? 'hollowhall' : fanfare(down) ? 'victory'
      : showing === 'planet' && screens.planet.ark.up ? 'ambient_ionosphere' // looking through the Ark
        : !down ? aloft(session.state) : down === 'Primer' && session.state.primer?.king ? 'primer_boss' : WORLDS[down]?.music(session.state.worlds[down], session.state.players[session.me]) ?? 'primer';
    const tune = () => songs.playing ?? (session.state.dead ? null : cinema.song) ?? place();
    if (session.state) music(tune());
    bossVoices(session.state, session.me);
    if (session.state) {
      if (session.state.dead) death.draw(ctx, session.state, session.me === HOST_ID, session === solo);
      else {
        screenFor(session.state).draw(ctx, session.state, session.me, lobby?.code);
        guide.draw(ctx, session.state, session.me, deck);
        if (tabsFor(session.state)) side.draw(ctx);
        if (session.me === HOST_ID && !moveMenuUp()) hover.draw(ctx, session.state, session.me); // (the admin's list of powers has the screen to itself)
        songs.draw(ctx, hoverIsOn());
        cinema.draw(ctx);
        drawRecall(ctx, session.state);
      }
      fadeIn(session.state);
      const fight = inFight(session.state);
      document.getElementById('lobby-open').style.display = fight ? 'none' : '';
      if (!fight) { soundHint(); songCard(ctx, tune(), session.state.landed); }
      if ((prefs.clock || crab) && !atTitle) { // the play timer, in real time
        const sec = Math.floor((Date.now() - playSince) / 1000), tm = `TIME ${String(Math.floor(sec / 3600)).padStart(2, '0')}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        drawText(ctx, tm, VIEW_W - textWidth(tm, 1) - 12, VIEW_H - 32, 1, 'rgb(255,236,170)');
      }
      if (saved > 0 && !fight) drawText(ctx, 'AUTOSAVED', VIEW_W - textWidth('AUTOSAVED', 1) - 12, VIEW_H - 18, 1, 'rgb(150,226,255)');
      if (!fight) updates.draw(ctx);
      menus.draw(ctx);
      messages.draw(ctx);
    } else {
      music('horizon');
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const text = 'WAITING FOR THE HOST...';
      drawText(ctx, text, (VIEW_W - textWidth(text, 2)) / 2, VIEW_H / 2, 2, '#fff');
      songCard(ctx, 'horizon');
    }
  }
  requestAnimationFrame(frame);
}

// if something breaks, say what, where it can be read (and sent on)
function oops(text) {
  let box = document.getElementById('oops');
  if (box) return; // the first one is the one that matters
  box = Object.assign(document.createElement('div'), { id: 'oops', title: 'click to close' });
  box.textContent = `SOMETHING BROKE (click to close, and send me this): ${text}`;
  box.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;padding:8px;background:#5a0b16;color:#fff;font:13px monospace;white-space:pre-wrap;cursor:pointer';
  box.onclick = () => box.remove();
  document.body.append(box);
}
const where = error => String(error?.stack ?? error).split('\n').slice(0, 5).join('\n');
window.addEventListener('error', e => oops(where(e.error ?? ` (${e.filename}:${e.lineno})`)));
window.addEventListener('unhandledrejection', e => oops(where(e.reason)));

start().catch(error => {
  console.error(error);
  document.body.textContent = error.message;
});

