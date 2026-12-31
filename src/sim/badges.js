// THE BADGES (web only): they come only from bosses, one for each planet that has one. Read from what the save already
// holds.

const world = (s, name) => s.worlds?.[name];
const beat = (planet, name, captain, how, has) => ({ planet, name, captain, how, has });

export const BADGES = [
  beat('Flesheng', 'BEATING HEART', 'THE SHOKKING', 'BEAT THE SHOKKING AT THE BAIT STAKE', s => !!world(s, 'Flesheng')?.shokkingBeaten),
  beat('Gambit', 'CHECKMATE', 'THE BLACK KING', 'WIN HIS GAME OF CHESS', s => !!world(s, 'Gambit')?.kingBeaten),
  beat('Circuitra', 'LIVE WIRE', 'THE BUG', 'DELETE THE BUG IN THE VAULT BY ROOT', s => !!world(s, 'Circuitra')?.bugBeaten),
  beat('Osseon', 'SOUL FANG', 'THE SOULMAW', 'BEAT THE SOULMAW', s => !!world(s, 'Osseon')?.slain),
  { ...beat('Osseon', 'BLACK TIDE', 'CAPTAIN INKBEARD', 'SOUND THE CONCH IN THE SEA CAVE AND BEAT HIM', s => !!world(s, 'Osseon')?.seaBeaten),
    colours: [[16, 112, 128], [4, 30, 40], [214, 255, 246]] }, // its own colours: the sea's, not the sand's
  beat('Tempus', 'STOPPED CLOCK', 'THE PAUSE', 'BEAT THE PAUSE AND BRING YSMERE HOME', s => !!world(s, 'Tempus')?.pauseBeaten),
  beat('Empyrean', 'CUT STRINGS', 'THE PUPPET MASTER', 'BEAT THE PUPPET MASTER', s => !!s.progress.beaten),
  { ...beat('Derma', 'THICK SKIN', 'THE PARASITE', 'SHUT ITS TUNNELS, POUR THE CURE AND BEAT IT', s => !!world(s, 'Derma')?.parasiteBeaten),
    colours: [[214, 132, 116], [110, 50, 60], [246, 232, 210]] },
];

export const earned = state => BADGES.filter(b => b.has(state));
