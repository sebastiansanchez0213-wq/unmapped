// THE FIVE BELLS, quest by quest. Built the way a monster-trainer adventure is: you set out with friends, every town
// has its own trouble to sort out before its Warden will even look at you, the Warden gives you a badge, a gang keeps
// getting in your way, one friend gets taken, and somebody you trusted all along turns out to be behind it.
//
// Friends: KESS (your rival, who duels you) and JOT (who gets taken). The gang: THE HUSH.

export const ACTS = ['TOWN 1: GLOAMHOLD, CITY OF LANTERNS', 'TOWN 2: TEALMERE, THE SINGING TIDE', 'TOWN 3: CINDERWELL, THE FORGE TOWN'];

let act = 0;
const list = [];
const add = (id, kind, text, lines, more) => list.push({ id, act, kind, text, lines, ...more });
const talk = (id, who, text, ...lines) => add(id, 'talk', text, lines, { who });
/** Find them all, in any order. */
const gather = (id, look, n, spread, text, ...lines) => add(id, 'gather', text, lines, { look, n, spread });
/** Visit them one after another. */
const round = (id, look, names, spread, text, ...lines) => add(id, 'deliver', text, lines, { look, names, n: names.length, spread });
/** Beat `n` of them, `pack` at a time, at one spot. */
const hunt = (id, foe, n, pack, where, text, ...lines) => add(id, 'hunt', text, lines, { foe, n, pack, where });
/** One big fight with somebody who has a name. */
const duel = (id, name, hp, where, text, ...lines) => add(id, 'hunt', text, lines, { foe: 'champion', n: 1, pack: 1, where, name, hp });
/** Strike the stones in the order of the song. */
const song = (id, n, text, ...lines) => add(id, 'chimes', text, lines, { n });
/** Through every gate before the sand runs out. */
const race = (id, n, secs, text, ...lines) => add(id, 'race', text, lines, { n, secs });
const bell = (id, town, text, ...lines) => add(id, 'bell', text, lines, { town });

// ---- Gloamhold: lantern makers, who never let a light go out ----
act = 0;
add('sift', 'sift', 'SIFT THE MOUNDS ROUND TOWN FOR THINGS TO SELL', [], {});
add('horn', 'talk', 'SELL TO THE ASHWRIGHT AND BUY THE GRAVE HORN', null, { who: 'ashwright' });
talk('friends', 'ashwright', 'ASK THE ASHWRIGHT ABOUT THE BELL', 'ASHWRIGHT: Before you blow that thing, you should not go alone. These two have been asking to leave town for a year.',
  'KESS: I am coming so I can beat you at everything.', 'JOT: I am coming because somebody has to carry the map.', 'ASHWRIGHT: Be good to each other. I will be... watching how you do.');
gather('lanterns', 'lantern', 14, 3000, 'RELIGHT THE STREET LANTERNS', 'THE LAST LANTERN CATCHES. In Gloamhold a dark lamp is bad manners, and you have just fixed fourteen.', 'JOT: Somebody put those out on purpose. Look, the wicks are cut.');
round('post', 'parcel', ['WICKMAKER PEM', 'THE GLASSBLOWER', 'OLD TALLOW', 'THE TWINS', 'NIGHT BAKER ORLA', 'THE SLEEPING CLERK', 'LAMP MOTHER IRI', 'BOY WITH A LADDER'], 2800, 'CARRY THE LAMP OIL ROUND TOWN', 'IRI: Eight houses of light. You may call yourself a neighbour now.', 'IRI: Careful outside the walls. Men in grey hoods have been asking where we keep the bell rope.');
hunt('pests', 'heap', 18, 3, 'out0', 'CLEAR THE CRAWLERS OFF THE LANTERN ROAD', 'KESS: Eighteen. I got more. I was not counting yours.');
hunt('hush1', 'hush', 12, 3, 'out2', 'THE HUSH ARE DIGGING UP THE OLD GRAVES. STOP THEM', 'HUSH GRUNT: You cannot keep it asleep for ever! It HURTS to sleep that long!', 'JOT: The Hush. They want the giant awake. All of it.');
duel('kess1', 'KESS', 7, 'bell', 'KESS WANTS A DUEL BEFORE THE WARDEN SEES YOU', 'KESS: Fine. FINE. You are quicker than me this week.');
hunt('trial1', 'hush', 15, 3, 'bell', 'THE LANTERN TRIAL: HOLD THE BELL SQUARE AGAINST THE HUSH', 'WARDEN OHM: You held my square. Now try holding your ground against me.');
duel('warden1', 'LANTERN WARDEN OHM', 10, 'bell', 'DUEL THE LANTERN WARDEN', 'WARDEN OHM: Enough. The Soulmaw took our clapper in its mouth. Go and take it back.');
add('maw', 'ring', 'SOUND THE HORN AT THE BONE RING AND KILL THE SOULMAW', null, {});
bell('bell1', 'gloamhold', 'RING THE BELL OF GLOAMHOLD', 'THE BELL OF GLOAMHOLD SINGS. YOU RECEIVE THE LANTERN BADGE.', 'The sea has gone calm. Tealmere is next.');

// ---- Tealmere: singers, who speak no louder than the water ----
act = 1;
add('tame', 'tame', 'TAME A RAY ON THE BEACH (E, THEN E TO RIDE)', null, {});
talk('sula', 'sula', 'RIDE TO TEALMERE AND MEET TIDEMOTHER SULA', 'SULA: (very softly) A dry-walker, on a ray. You ride it badly.', 'SULA: In Tealmere you earn the right to ask for things. Mend, fetch, sing. Then we speak of bells.');
gather('nets', 'net', 12, 2600, 'MEND THE TORN NETS ON THE PIERS', 'NETMENDER: Twelve nets. My fingers thank you. Quietly.');
race('race1', 10, 150, 'THE CHILDREN\'S RACE: RIDE THROUGH EVERY BUOY IN TIME', 'A CHILD: You won! You went very wide on the corners. We all saw.');
round('fish', 'parcel', ['REEF ELDER', 'THE HARPOONER', 'SALT COOK', 'DIVER UNNA', 'THE LAMPREY KEEPER', 'OLD ANCHOR'], 2400, 'TAKE THE SMOKED FISH TO THE ELDERS', 'OLD ANCHOR: Your friend with the map was asking about hooded men. Tell the child to stop asking.');
song('song1', 7, 'LEARN THE TIDE SONG ON THE SINGING STONES', 'SULA: You sang it. Badly, but in order.');
hunt('hush2', 'hush', 18, 3, 'pier1', 'THE HUSH ARE CUTTING THE MOORING ROPES', 'HUSH GRUNT: The boss says every bell you ring is a scream he has to listen to!', 'JOT: "He". They have a boss.');
gather('shards', 'shard', 3, 0, 'DIVE FOR THE THREE PIECES OF THE BELL', 'THE THREE PIECES KNIT TOGETHER IN YOUR HANDS LIKE BONE HEALING.');
duel('kess2', 'KESS', 11, 'bell', 'KESS HAS BEEN PRACTISING. DUEL', 'KESS: One day. ONE day.');
hunt('trial2', 'heap', 20, 4, 'pier5', 'THE TIDE TRIAL: CLEAR THE DEEP PIER', 'SULA: Nobody has cleared that pier since my mother. Come. Stand against me.');
duel('warden2', 'TIDEMOTHER SULA', 13, 'bell', 'DUEL THE TIDE WARDEN', 'SULA: (smiling) Loud child. Take the bell. Ring it.');
bell('bell2', 'saltmere', 'RING THE BELL OF TEALMERE', 'THE BELL OF TEALMERE SINGS ACROSS THE WATER. YOU RECEIVE THE TIDE BADGE.', 'SULA: Cinderwell is far to the west, on its own island. Something ate their bell.');

// ---- Cinderwell: smiths, who are blunt and feed everybody ----
act = 2;
talk('kettle', 'kettle', 'GO TO CINDERWELL AND FIND OLD KETTLE', 'KETTLE: Sit. Eat. Now talk.', 'KETTLE: Grey hoods came through with a child. And then the Gullet came up and swallowed our bell. Busy week.');
gather('ore', 'ore', 18, 4200, 'DIG ORE FOR THE FORGE', 'SMITH: Good ore. You dug it like somebody with a friend to find.');
round('stew', 'parcel', ['HAMMER ANNA', 'THE BELLOWS BOY', 'TONGS', 'GRANDFATHER COKE', 'THE NIGHT SMITH', 'RIVET SISTERS', 'SLAG PETE', 'THE TASTER', 'LITTLE ANVIL'], 3000, 'TAKE KETTLE\'S STEW ROUND THE FORGES', 'LITTLE ANVIL: The hoods camp south of the slag heaps. I saw a map in their fire.');
hunt('forge', 'heap', 25, 4, 'out0', 'CRAWLERS HAVE GOT INTO THE ORE PITS', 'SMITH: Twenty five. Kettle owes you a second bowl.');
hunt('camp', 'hush', 22, 4, 'out1', 'RAID THE HUSH CAMP', 'A CAGE, EMPTY. A map in the ashes, in Jot\'s handwriting: "THEY ARE TAKING ME TO MOTHER ASH."');
duel('mother', 'MOTHER ASH OF THE HUSH', 18, 'out3', 'FIGHT MOTHER ASH AND TAKE JOT BACK', 'JOT: I saw their boss. He was wearing an apron.', 'KESS: A what?', 'JOT: An apron, with burn holes. I could not see his face.');
add('gullet', 'hunt', 'CUT THE BELL OUT OF THE SAND GULLET', ['THE GULLET SPLITS OPEN AND OUT ROLLS A BELL, RINGING AS IT GOES.'], { foe: 'gullet', n: 1, pack: 1, where: 'out2' });
duel('kess3', 'KESS', 17, 'bell', 'KESS: "I HAVE TO KNOW WE ARE GOOD ENOUGH." DUEL', 'KESS: We are. You are. Fine.');
hunt('trial4', 'heap', 28, 5, 'bell', 'THE FORGE TRIAL: KEEP THE FIRES LIT', 'KETTLE: Now me. Do not go easy because I am old.');
duel('warden4', 'OLD KETTLE', 21, 'bell', 'DUEL THE FORGE WARDEN', 'KETTLE: Oof. All right. Hang that bell, then eat something.');
bell('bell4', 'cinderwell', 'HANG THE BELL IN CINDERWELL AND RING IT', 'THE BELL OF CINDERWELL SINGS. YOU RECEIVE THE FORGE BADGE.', 'KETTLE: That is all of them. Now get to the RING OF BONES!');

add('waker', 'ring', 'FACE THE WAKING ONE AT THE RING OF BONES', null, {});

export const STORY = list;
