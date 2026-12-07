// HEAVEN, after the end (web only): what there is to do once the Puppet Master is beaten. Pip waits by the gates;
// the friends whose records you left there greet you; every world has a star to remember it by; golden feathers lie
// about (all twelve give you wings, which speed you up without limit); Mirth and Woe, at peace, teach you their song on five bells; and the great stage
// will give an encore. No drawing, no input; the state is plain data, kept in ws.sky.

import { nextRandom } from './rng.js';

export const GATES = { x: 16200, y: 12400 };
const beside = (dx, dy) => [GATES.x + dx, GATES.y + dy];

export const PIP = beside(330, 210);
export const BELLS = [0, 1, 2, 3, 4].map(i => beside(720 + i * 120, 220));
export const MASKS = [beside(640, 60), beside(1280, 60)]; // Mirth and Woe, either side of their bells
export const FEATHERS = [
  [-2600, -300], [-1500, 1400], [-3900, 900], [-5200, 2600], [-700, 3600], [1500, 1500],
  [2700, -200], [3900, 2100], [5200, 600], [2300, 4200], [-3000, 4400], [4600, 4600],
].map(([dx, dy]) => beside(dx, dy));
export const ROUNDS = 3, SHOW = 34; // three songs, each a note longer; a bell shines this long

const MEMORIES = {
  Primer: 'Where Pip taught you to walk, float and find your way home.', Vigil: 'The storm, and the long watch you kept through it.',
  Doodlum: 'A world you could draw on. Some of your lines are still there.', Hollowhall: 'The candles. Every soul you let rest burns steady now.',
  Flesheng: 'The living ground. It remembers your footsteps.', Corona: 'So close to the fire, and still you looked for life.',
  Tesseron: 'Where there was one more way to turn than there should be.', Gambit: 'Black and cream, and a king who played to the end.',
  Circuitra: 'The old terminal is still talking to whoever will listen.', Osseon: 'Bones, soul sand, and the cities of the Lacunari.',
  Tempus: 'A world where time could be caught, and let go again.', Null: 'What you found where there was nothing.',
  Corridor: 'The same hall again. Not any more.', Mire: 'Dark mud, and a light worth following.', Midden: 'Mountains of what others threw away.',
  Derma: 'One even skin, and every odd thing on it.', Lethe: 'You forgot nothing that mattered.',
  Swarm: 'Black bots, and they built whatever you needed.', Slant: 'Every way up was a rope somebody left for you.', Foldrock: 'You folded the world, and it let you.', Loom: 'Somebody was weaving too.', Murmur: 'The bell, and the long quiet before it.',
};

export const WORLD_NAMES = Object.keys(MEMORIES); // every planet but this one
export const STARS = WORLD_NAMES.map((name, i) => beside(-900 + (i % 10) * 200 + (i >= 10 ? 100 : 0), i >= 10 ? 920 : 700));

const fresh = () => ({ feathers: [], stars: [], greeted: [], pip: false, song: null, sung: false });
export const sky = ws => (ws.sky ??= fresh());
export const winged = ws => (ws.sky?.feathers.length ?? 0) >= FEATHERS.length;
export const open = ws => ws.won && ws.after >= 1;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

/** The friends who came: one for each record of yours (the harmed too, waiting to hear from you). */
export function friends(ws, deeds) {
  return deeds.map(([id, name], i) => ({ i, id, name })).filter(f => ws.deed[f.i] !== 0)
    .map((f, n) => ({ ...f, at: beside(-460 - (n % 4) * 150, 40 + Math.floor(n / 4) * 160), forgiven: ws.deed[f.i] === 1 || !!ws.atoned[f.i] }));
}

export function tick(state, ws, out) {
  const s = sky(ws);
  for (const p of out) { // feathers are gathered by walking into them
    FEATHERS.forEach(([x, y], i) => {
      if (s.feathers.includes(i) || Math.hypot(p.x - x, p.y - y) > 60) return;
      s.feathers.push(i);
      say(p, `A GOLDEN FEATHER (${s.feathers.length}/${FEATHERS.length})`);
      if (winged(ws)) {
        for (const q of out) tell(q, 'The last feather joins the others, and they open behind you.', 'WINGS. Keep holding a way and you fly faster and faster, with no limit. Hold the other way to brake.');
      }
    });
  }
  const song = s.song;
  if (song && song.show > 0) song.show--;
}

/** Which bell is shining now, or -1. */
export function shining(ws) {
  const song = ws.sky?.song;
  if (!song || song.show <= 0) return -1;
  const k = song.seq.length - Math.ceil(song.show / SHOW);
  return k >= 0 && song.show % SHOW > 6 ? song.seq[k] : -1;
}

function newSong(state, round) {
  const seq = [];
  while (seq.length < 3 + round) {
    const bell = Math.floor(nextRandom(state) * 5);
    if (bell !== seq[seq.length - 1]) seq.push(bell);
  }
  return { round, seq, at: 0, show: seq.length * SHOW + 20 };
}

/** What E would do here, or null. */
export function target(ws, player, deeds) {
  const s = sky(ws), list = [];
  const add = ([x, y], reach, what) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d <= reach) list.push({ ...what, d, x, y });
  };
  add(PIP, 100, { pip: true });
  for (const f of friends(ws, deeds)) add(f.at, 80, { friend: f });
  STARS.forEach((at, i) => add(at, 70, { star: i }));
  for (const at of MASKS) add(at, 110, { teacher: true });
  if (s.song && s.song.show <= 0 && !s.sung) BELLS.forEach((at, i) => add(at, 60, { bell: i }));
  return list.sort((a, b) => a.d - b.d)[0] ?? null;
}

export function use(state, ws, player, deeds) {
  const t = target(ws, player, deeds), s = sky(ws);
  if (!t) return false;
  if (t.pip) {
    s.pip = true;
    const left = [];
    if (s.feathers.length < FEATHERS.length) left.push(`${FEATHERS.length - s.feathers.length} golden feathers are still lying about. Follow the little gold arrow.`);
    if (s.stars.length < STARS.length) left.push(`${STARS.length - s.stars.length} world stars below the gates are waiting to be remembered.`);
    if (!s.sung) left.push('Mirth and Woe are over by the bells, east of here. They are different now.');
    const greeting = left.length ? ['PIP: You did it! You really did it. So, what now? Now you get to look around.', ...left]
      : ['PIP: Every feather, every star, every song. You have seen all of it.', 'There is still the great stage, if you want an encore. Or take the ship anywhere you like.'];
    greeting.push(s.sung
      ? 'PIP: Mirth and Woe have their song back. You did that.'
      : 'PIP: Mirth says the one who made them never heard their song come home.');
    tell(player, ...greeting);
  } else if (t.friend) {
    const f = t.friend;
    if (!s.greeted.includes(f.id)) s.greeted.push(f.id);
    if (f.forgiven) tell(player, `${f.name}: You came to see me. I remember what you did, and I am glad.`);
    else {
      ws.atoned[f.i] = true;
      tell(player, `${f.name}: I waited a long time to hear it.`, 'You say you are sorry. Here, that is enough.');
    }
  } else if (t.star !== undefined) {
    const name = WORLD_NAMES[t.star];
    if (!s.stars.includes(name)) s.stars.push(name);
    say(player, `${name.toUpperCase()} (${s.stars.length}/${STARS.length} STARS)`);
    tell(player, `${name.toUpperCase()}. ${MEMORIES[name] ?? 'A world you mapped.'}`,
      ...(s.stars.length === STARS.length ? ['Every star is lit. The whole map of your journey shines over the gates.'] : []));
  } else if (t.teacher) {
    if (s.sung) tell(player, 'MIRTH: No more grabbing. Promise.', 'WOE: We only held on because he held us.');
    else {
      const first = !s.song;
      s.song = newSong(state, s.song?.round ?? 0);
      if (first) tell(player, 'MIRTH: Our strings are cut. We do not know what to do with our hands.', 'WOE: We had a song, before him. Watch the bells, then ring them in the same order (E).');
      else say(player, 'WATCH THE BELLS');
    }
  } else if (t.bell !== undefined) {
    const song = s.song;
    if (t.bell !== song.seq[song.at]) {
      song.at = 0;
      song.show = song.seq.length * SHOW + 20;
      say(player, 'NOT QUITE. WATCH AGAIN');
    } else if (++song.at < song.seq.length) say(player, `DING (${song.at}/${song.seq.length})`);
    else if (song.round + 1 < ROUNDS) {
      s.song = newSong(state, song.round + 1);
      say(player, `LOVELY. NOW A LONGER ONE (${song.round + 2}/${ROUNDS})`);
    } else {
      Object.assign(s, { sung: true, song: null });
      tell(player, 'MIRTH: That is it. That is the whole song!', 'WOE: Nobody made us sing it. May we come with you?', 'MIRTH and WOE follow you about heaven now.');
    }
  }
  return true;
}

export function objectives(ws, deeds) {
  const s = sky(ws), all = friends(ws, deeds);
  const rows = [
    [s.pip ? 'HEAVEN: YOU FOUND PIP' : 'SEE PIP BY THE GATES', s.pip],
    [`GOLDEN FEATHERS: ${s.feathers.length}/${FEATHERS.length}${winged(ws) ? ' (WINGS)' : ''}`, winged(ws)],
    [`WORLD STARS: ${s.stars.length}/${STARS.length}`, s.stars.length === STARS.length],
    [s.sung ? 'MIRTH AND WOE: THEIR SONG IS BACK' : 'LEARN MIRTH AND WOE\'S SONG', s.sung],
  ];
  if (all.length) rows.push([`FRIENDS GREETED: ${all.filter(f => s.greeted.includes(f.id)).length}/${all.length}`, all.every(f => s.greeted.includes(f.id))]);
  rows.push(['AN ENCORE: BEAT HIM AGAIN ON THE GREAT STAGE (E)', !!ws.encored, true]);
  return rows;
}
