// THE BADGES (web only): one for each planet, for its last and hardest thing, and two on Osseon. Read from what the
// save already holds, so a planet finished long ago counts.

import { stepOf } from './works.js';

const world = (s, name) => s.worlds?.[name], done = (s, name) => !!s.progress?.done?.includes(name);
const badge = (planet, name, foe, how, has) => ({ planet, name, foe, how, has });

export const BADGES = [
  badge('Primer', 'FIRST STEPS', 'TEACHER: PIP', 'FINISH EVERY LESSON', s => done(s, 'Primer')),
  badge('Stormloom', 'CLEAR SKIES', 'BOSS: VESPER', 'RIDE UP TO THE SKY CITY AND BEAT VESPER', s => (world(s, 'Stormloom')?.works?.step ?? 0) > stepOf('vesper') || done(s, 'Stormloom')),
  badge('Flesheng', 'BEATING HEART', 'BOSS: THE SHOKKING', 'BEAT THE SHOKKING AT THE BAIT STAKE', s => !!world(s, 'Flesheng')?.shokkingBeaten),
  badge('Corona', 'STEADY PULSE', 'DEEP IN THE BLOODSTREAM', 'BRING BACK THE PACEMAKER', s => !!world(s, 'Corona')?.core || done(s, 'Corona')),
  badge('Hush', 'THE LAST SONG', 'IT LISTENS', 'PLAY THE WHOLE SONG AT YOUR SHIP', s => !!world(s, 'Hush')?.won || done(s, 'Hush')),
  badge('Derma', 'THICK SKIN', 'BOSS: THE PARASITE', 'SHUT ITS TUNNELS, POUR THE CURE AND BEAT IT', s => !!world(s, 'Derma')?.parasiteBeaten),
  badge('Circuitra', 'LIVE WIRE', 'BOSS: THE BUG', 'DELETE THE BUG IN THE VAULT BY ROOT', s => !!world(s, 'Circuitra')?.bugBeaten),
  badge('Fathom', 'THE GREAT LIGHT', 'EVERYBODY COMES HOME', 'LIGHT THE GREAT LIGHT AGAIN', s => !!world(s, 'Fathom')?.won || done(s, 'Fathom')),
  badge('Osseon', 'SOUL FANG', 'BOSS: THE SOULMAW', 'BEAT THE SOULMAW', s => !!world(s, 'Osseon')?.slain),
  { ...badge('Osseon', 'BLACK TIDE', 'BOSS: CAPTAIN INKBEARD', 'SOUND THE CONCH IN THE SEA CAVE AND BEAT HIM', s => !!world(s, 'Osseon')?.seaBeaten),
    colours: [[16, 112, 128], [4, 30, 40], [214, 255, 246]] }, // its own colours: the sea's, not the sand's
  badge('Tempus', 'STOPPED CLOCK', 'BOSS: THE PAUSE', 'BEAT THE PAUSE AND BRING YSMERE HOME', s => !!world(s, 'Tempus')?.pauseBeaten),
  badge('Coldcourt', 'COLD CROWN', 'BOSS: THE KING', 'GET INTO THE CASTLE AND FACE THE KING', s => !!world(s, 'Coldcourt')?.won || done(s, 'Coldcourt')),
  badge('Lodestone', 'CLEAR SIGNAL', 'THE BROKEN BEACON', 'DIG UP ITS FIVE PIECES AND REBUILD IT', s => !!world(s, 'Lodestone')?.won || done(s, 'Lodestone')),
  badge('Mossvale', 'FIRST LIGHT', 'THE SICK TREE', 'HEAL THE GREAT TREE AND PICK ITS BERRIES', s => !!world(s, 'Mossvale')?.won || done(s, 'Mossvale')),
  badge('Empyrean', 'CUT STRINGS', 'BOSS: THE PUPPET MASTER', 'BEAT THE PUPPET MASTER', s => !!s.progress.beaten),
];

export const earned = state => BADGES.filter(b => b.has(state));