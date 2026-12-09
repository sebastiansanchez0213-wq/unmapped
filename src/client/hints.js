// The notepad's one HINT per planet (Hints.java). Generated from the Java text; SmallPlanet's own hints are added below.

const RULES = {
  Primer: [
    [['CLICK YOUR ROCKET'], "Close Pip's speech first, then click right on the rocket with the mouse. A blue ROCKET console opens."],
    [['TAKE OUT'], "Click the rocket, then CARGO & ANALYSIS, then the CARGO tab. Click the rocket detector, press TAKE OUT. Then click the analysis tool and TAKE OUT again."],
    [['NOTEPAD'], "Press J once (the notepad disappears), then J again (it comes back)."],
    [['SPRINT'], "Hold SHIFT (or SPACE) while you walk east along the path, all the way to the red flag."],
    [['DETECTOR'], "Press F (or click yourself): your tools show. Click the rocket detector's picture. If it isn't there, it's still in the rocket's cargo."],
    [['PICK UP'], "Walk to the glowing cube east of the flag. When the arrow points at it, press E."],
    [['OPEN YOUR BAG'], "Press F, then click the BAG. Close it again with F or ESC."],
    [['ANALYSE'], "Press F, open the BAG, click the cube's slot, then the ANALYZE button at the bottom left. You need the analysis tool out of the rocket first."],
    [['CRATE'], "Stand right next to the crate until the arrow points at it, then HOLD E (don't tap it) until the bar is full."],
    [['SPARKBOT'], "The sparkbot goes up and down the middle of the yard. Wait until it's at the far top or bottom, then sprint straight across."],
    [['TELEPORT'], "The ring is just past the gate. Stand in the middle of it and press E."],
  ],
  Circuitra: [
    [['TERMINAL'], "The terminal is right next to your landing pad. Press E at it."],
    [['POWER CORE'], "West, by the sea. The haze from the sea brings zaps: go in while the haze is out."],
    [['MEMORY'], "North-west. Bring it the 3 data shards you find lying around the sand."],
    [['ANTENNA'], "North-east. It's a Simon game: watch the pads light up, then step on them in the same order."],
    [['NODES ONLINE'], "Three nodes, in any order: the power core (west), the memory bank (north-west) and the antenna (north-east)."],
    [['ROOT', 'CPU', 'REBOOT'], "Once all three nodes are on, go north to ROOT, the big CPU, and press E."],
    [['BUG'], "Bugs crawl over the sand: get close and press E. The final one, THE BUG, is behind the vault the Root Key opens, by ROOT."],
    [['NODE'], "Five nodes: power core, memory bank, antenna, ROOT, and the terminal by your pad. Teleport pads will speed you around."],
  ],
  Tempus: [
    [['ALIEN', 'PLANT', 'SEED'], "The three alien plants grow in three different biomes; look for changes in the ground and vegetation."],
    [['FRAGMENT'], "Hold E at a clock to wind time back. When you let go, a time fragment drops on the ground where you stood, a moment later. Do it three times."],
    [['BIOME'], "Walk until the ground changes, in every direction from the landing site, and note the local landmarks."],
    [['ARCHIVE'], "In Ysmere, the silver city: the archive cell is in the tower with the GOLD BEAM shining up from it."],
    [[''], "Press H: the notepad and the named landmarks describe the next step."],
  ],
  Osseon: [
    [['PIER KEEPER', 'TIDE PASS'], "Pier keepers stand at the ends of the piers in Tealmere. Talk to one (E) for a Tide Pass."],
    [['RAY CENTER'], "Take the Tide Pass to the Ray Center and check in there."],
    [['ROD'], "Buy a fishing rod at the Exchange."],
    [['SEA CAVE'], "A black cave of rock stands far out on the acid sea, not marked on any map. Your notepad says how loud the conch hums and from which way. Its one outer mouth faces away from Tealmere. Ring within ring of rock lies inside: where a fall of rock shuts the way, go round the other side, and look in the dead ends. At the pool in the middle, press E. Captain Inkbeard will answer. Step off the line where an arm will come down. Get out from under the red rings of cannon shot. Run ahead of the sweeping arm or get past its reach. Keep out of the ink. In the whirlpool row outward and dodge the wreckage. Leave the lane before he rams. When he floats, he can be hurt, a new way each time: ride a circle round him, tow the powder keg into him, then fire his own cannon. Three lives."],
    [['FISH'], "Fish in Tealmere with the rod. Keep at it: the conch is rare."],
    [['GATHER THINGS'], "Anything from the Soul Sand Valley sells: pick up what you find there."],
    [['SELL'], "The Ashwright is in Soulreach. Sell your finds there for Tide Coins: half a coin each."],
    [['SIFTER'], "Ten coins buy a sifter at the Ashwright."],
    [['SIFT'], "Out in the Soul Sand Valley: press E to start sifting, wait for the glint, then E again. Sell what you find, and save up for the Grave Horn."],
    [['HORN', 'SOULMAW', 'RING OF BONES'], "Sound the Grave Horn inside the ring of bones. The Soulmaw rises: beat it, and take the Soul Crescent from the ring."],
    [['ECLIPSE', 'CRAFT IT'], "With the Tide Orb and the Soul Crescent both in your bag, open the bag and press COMBINE. Then store the Eclipse Stone in your rocket's cargo."],
  ],
  Flesheng: [
    [['WHITE TISSUE', 'VEIN'], "The white trees only open once the veins are connected. Follow the veins and join up the broken ones, then hold E at a white tree."],
    [['SHOKKING'], "Harvest shok meat, then press E at the bait stake on the shore. Walk out of the marks, keep moving when it leaps, and hold E beside it when it lies stranded."],
    [['SHOK'], "Stand on dry flesh. When a shok leaps at you, dodge it: it lands stranded. Then hold E beside it three times, and back off when it shakes."],
  ],
  Corona: [
    [['PIECE OF EVERY BIOME', 'GLITTERING'], "Each biome (muscle, vein, scar, bruise) has glittering growths. Harvest one in each: the line on the notepad says which way the nearest one is."],
    [['PLATELET', 'CRAFT'], "Analyse all four pieces with the analysis tool (from the bag), then craft the platelet swarm."],
    [['PACEMAKER', 'BLOODSTREAM'], "Wear the platelet swarm and go down into the bloodstream. The pacemaker is at its heart."],
  ],
  Vigil: [
    [['LEVLEDGE'], "Levledges are lantern-like pods that hover above their own shadows. Walk up and press E to pick them."],
    [['FLOATER'], "Feed a floater three levledges to bond with it, then you can ride it."],
    [['SHRINE'], "Storm shrines stand on the high ground. Walk into one and rest there."],
  ],
  Derma: [[['FOUR THINGS'], "Each one has a soft spot: read the line at the top while it hunts you, and strike with E."], [['ODDIT'], "Look for oddities marked by a pale ring."], [[''], "The pressure valve is in the central skin fields, near the rocket."]],
  Empyrean: [
    [['AMENDS'], "Hold E beside an ash-dark marker to amend its record. It turns gold and yields a feather."],
    [['STAGE'], "The great stage is far to the east. Once every record is read, stand in the middle of it and press E. Stay out of the path of MIRTH's and WOE's tentacles (mash E if one grabs you), get off the lit shapes, and press E when his weak spot opens."],
    [[''], "Use the deeds written on the record plaques to find the next person. Keep clear of vents when they glow."],
  ],
};

const FALLBACK = "Read the line closely: it names where to go. Walk to the parts of the map you haven't been to yet, and talk to anyone who will talk back (E).";

/** What to say about one objective line on one planet. */
export function hintFor(planet, line) {
  const u = line.toUpperCase();
  return RULES[planet]?.find(([keys]) => keys.some(k => u.includes(k)))?.[1] ?? FALLBACK;
}
