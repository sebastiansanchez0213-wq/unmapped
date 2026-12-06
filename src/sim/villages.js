// Where the new places of Midden, Derma and Lethe are (web only): two villages each, six sights, seven errand finds and
// a child who has wandered off. Only numbers, so that the worlds themselves can keep these spots clear and safe.

const at = list => list.map(([x, y]) => ({ x, y }));

export const PLACES = {
  Midden: {
    villages: at([[13800, 9300], [5200, 13600]]),
    sights: at([[6200, 9000], [18800, 9200], [13600, 6600], [9000, 5000], [19000, 14800], [10800, 12900]]),
    parts: at([[5600, 5400], [21200, 11200], [3000, 10200], [16400, 4200], [13200, 15800], [8200, 16200], [19000, 13400]]),
    child: { x: 18800, y: 5200 },
  },
  Derma: {
    villages: at([[10300, 11500], [18800, 15600]]), // (the first is well clear of where the landed ship can lie across the pad)
    sights: at([[5600, 9600], [16600, 10400], [12600, 4000], [3600, 15400], [21600, 4200], [13600, 13000]]),
    parts: at([[6400, 13800], [18600, 9400], [10800, 2600], [20800, 10600], [15000, 2400], [5000, 7400], [22200, 16000]]),
    child: { x: 3200, y: 3200 },
  },
  Lethe: {
    villages: at([[13800, 12100], [6200, 13600]]),
    sights: at([[5000, 8200], [18600, 9800], [12000, 2800], [17800, 14600], [3800, 3800], [10000, 11400]]),
    parts: at([[3000, 12000], [20400, 12600], [15200, 4200], [8800, 3000], [14800, 16200], [21800, 8000], [9400, 16400]]),
    child: { x: 21000, y: 3600 },
  },
};

/** How far a village's own ground reaches: clean, safe and remembered. */
export const VILLAGE_R = 520;
export const inVillage = (world, x, y, more = 0) => PLACES[world].villages.some(v => Math.hypot(x - v.x, y - v.y) < VILLAGE_R + more);
