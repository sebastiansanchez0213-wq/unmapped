// Where the new places of Derma and Lethe are (web only): two villages each, six sights, seven errand finds and
// a child who has wandered off. Only numbers, so that the worlds themselves can keep these spots clear and safe.

const at = list => list.map(([x, y]) => ({ x, y }));

export const PLACES = {
  Derma: {
    villages: at([[10300, 11500], [18800, 15600]]), // (the first is well clear of where the landed ship can lie across the pad)
    sights: at([[5600, 9600], [16600, 10400], [12600, 4000], [3600, 15400], [21600, 4200], [13600, 13000]]),
    parts: at([[6400, 13800], [18600, 9400], [10800, 2600], [20800, 10600], [15000, 2400], [5000, 7400], [22200, 16000]]),
    child: { x: 3200, y: 3200 },
  },
};

/** How far a village's own ground reaches: clean, safe and remembered. */
export const VILLAGE_R = 520;
export const inVillage = (world, x, y, more = 0) => PLACES[world].villages.some(v => Math.hypot(x - v.x, y - v.y) < VILLAGE_R + more);
