// ROUTE 1, drawn by hand: a long winding road south out of Gloamhold, with wrong turnings off it, meadows of long
// grass, and at the far end the building site where the next city is going to be.

/** The road itself, from just below the town to the building site. */
export const MAIN = [[65000, 16100], [60500, 19500], [52000, 23000], [44000, 26500], [37900, 28600], [38100, 30300], [36000, 30700], [34300, 29900], [32900, 31000], [33300, 32700], [35400, 33100],
  [36700, 34700], [35700, 36400], [33600, 36900], [31700, 36300], [30600, 37900], [31600, 39700], [33900, 40200], [35700, 41400]];

export const SITE = { x: 35700, y: 43500, r: 1050 };

// every other way you can go. Most of them go nowhere.
export const BRANCHES = [
  [[37900, 28600], [39700, 28200], [40400, 29600], [39700, 30600]],
  [[36000, 30700], [36200, 31900], [34900, 32000]],
  [[32900, 31000], [31200, 30300], [30100, 31500], [30800, 32900], [29800, 33900]],
  [[33300, 32700], [31800, 33700], [32100, 35100], [31700, 36300]], // a loop that does come out again
  [[36700, 34700], [38700, 34400], [39300, 36000], [38100, 37200]],
  [[35700, 36400], [36500, 38100], [38100, 38400], [38700, 39700]],
  [[33600, 36900], [33500, 35700]], // up to the Ring of Bones
  [[30600, 37900], [28900, 37600], [28400, 39200], [29300, 40300]],
  [[31600, 39700], [31100, 41500], [32800, 42300]],
  [[33900, 40200], [34900, 38900], [36900, 39500], [35700, 41400]], // the other loop
];

const young = [['drift', 3], ['wick', 3], ['wispbone', 3]], mid = [['parasol', 4], ['wick', 4], ['drift', 4], ['wispbone', 4]], old = [['duskhorn', 5], ['parasol', 5], ['wispbone', 5]], deep = [['duskhorn', 7], ['parasol', 6], ['wispbone', 6]];
young.push(['soulmite', 3], ['fumaro', 3]); mid.push(['tindrin', 4], ['scapula', 4], ['hollowex', 4]); old.push(['craggler', 5], ['scapula', 5]);
/** Meadows of long grass: [x, y, how far across (half), who lives there]. */
export const MEADOWS = [
  [37100, 28300, 330, young], [39800, 28400, 420, young], [39700, 30500, 380, mid], [35000, 31950, 430, young], [34800, 30100, 320, young],
  [30300, 31200, 420, mid], [29900, 33800, 480, mid], [34300, 32900, 360, mid], [31900, 34300, 400, mid],
  [38900, 34700, 450, old], [38200, 37100, 460, old], [36600, 38000, 330, mid], [38650, 39600, 480, deep], [32700, 36650, 330, old],
  [29000, 37700, 420, old], [29300, 40200, 500, deep], [32700, 42300, 460, deep], [31300, 40700, 330, old], [35600, 39100, 400, old], [34800, 40800, 300, old],
];

/** What stands on the building site: [what, x, y of its foot, wide, how deep its footprint is]. */
export const SITE_THINGS = [
  ['sign', -250, -760, 230, 40],
  ['frame', -520, -300, 300, 120], ['frame', 520, -340, 340, 120], ['frame', -480, 330, 360, 130], ['frame', 460, 380, 280, 120],
  ['crane', 240, -40, 90, 60], ['bricks', -250, -80, 130, 60], ['bricks', 330, 190, 110, 50], ['logs', -270, 170, 170, 60], ['logs', 640, 40, 150, 55],
  ['pit', -20, 520, 280, 150], ['tent', -700, 40, 200, 90], ['barrow', 130, 250, 80, 40], ['barrow', -160, -440, 80, 40],
  ['fence', -640, -640, 260, 24], ['fence', 330, -700, 300, 24], ['fence', 700, -520, 220, 24], ['fence', -300, 740, 300, 24], ['fence', 420, 700, 260, 24],
].map(([kind, dx, dy, w, d]) => ({ kind, x: SITE.x + dx, y: SITE.y + dy, w, d }));

export const BUILDERS = [
  [-90, -620, 'FOREMAN BEX', 'This? This is going to be the next city. Give it a while. Quite a while.'],
  [-330, 40, 'BRICKLAYER OSK', 'I have laid four bricks today. Four! A good day.'],
  [380, 300, 'DIGGER NUNN', 'We dug the hole first. Nobody has said what it is for.'],
].map(([dx, dy, name, say]) => ({ x: SITE.x + dx, y: SITE.y + dy, name, say }));
