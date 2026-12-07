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
  Tesseron: [
    [['WILDLIFE', 'CREATURE', 'ANIMAL'], "Things live here in W as well. Sheetbacks graze the blooms in herds. Fold stalkers sneak up on them from further along W: a pink dashed outline means one is close by in W. Crabs clean up after, drifters bring blooms back. Stand close in a creature's slice and press E to see what it is doing."],
    [['TESSERA', 'SHRINE', 'TESSERACT', 'CELL'], "The altar in the middle of the Sliced Temple gives you the Hollow Tesseract. Set it on the Shrine of Folding, far to the south-east. Eight cubes turn on its pillars, swinging through W. Wake them in order: slide to the gold mark on the W-scale, stand by that cube and press E. The cubes move, so slide to catch them."],
    [['SLIDE'], "Hold X to slide up the W-scale (the rainbow bar at the bottom), Z to slide down. Hold SHIFT too to slide faster."],
    [['PHASE'], "EAST wing. The doorway wall only exists from W 0 to 60: slide above 60 and walk in. The inner wall only exists from W 55 to 100: stand between them, slide below 55, walk on. The shard sits at W 30."],
    [['TWO PLATES'], "WEST wing. Two cubes wait east of its door, at W 50. The top plate only exists at W 10-25, the bottom one at W 70-85. Carry a cube onto each plate, slide into its range, and drop it (E). Both at once open the door. The shard is at W 60."],
    [['PLATE'], "NORTH wing. The cube by the door is at W 75 (slide up to see it). Carry it onto the plate west of the door, slide to W 30-45 so the plate appears under you, and drop it there. The shard is at W 40."],
    [['MAZE'], "SOUTH wing. Gate 1: pass above W 40. Gate 2: below W 50. Gate 3: between W 20 and 60. Gate 4: above W 88. The pink dots under the scale are the wisps' W: keep your W away from theirs. The shard is at W 95."],
    [['GLIMMER'], "Glimmerwings drift out in the wide country east and south of the hypercube. You only ever see a slice of one: when its wings blink in and out, slide W until its round body is in your slice too, then walk up and press E."],
    [['FOLD', 'FRUIT'], "The hyperhouses are small buildings scattered far and wide. Their doorway has a door that's only there near one W: slide past it. Inside, a chest holds a W-fruit. The Great Fold lies across a plain south of the middle, spread all along W: at any W you see a few of its bodies. Walk up to one and press E."],
    [['TEMPLE', 'ALTAR'], "The Sliced Temple is in the very middle of the map. Its four doors each open in a different band of W (north 10-20, east 35-45, south 60-70, west 85-95). The ring in the middle opens with the Great Fold's key; the gate is on its east side."],
    [['SHARD', 'HYPERCUBE'], "Each wing (east, north, west, south) hides one shard at its own W. Near one, a gold dot shows on the scale: slide to it. Carry shards to the hypercube in the middle and press E."],
  ],
  Null: [
    [['CORE', 'DRIVE', 'ESCAPE'], "Find the five beacon-lit cores in the dunes and carry them back to the rocket. When sand flickers, step away fast: it's about to go. Keep away from the black wandering nulls."],
    [['ECHO'], "Echoes are little flickering lights by the ruins, the half-deleted walls out in the dunes. Walk up and press E."],
  ],
  Gambit: [
    [['WHITE KING'], "He's by his tent just east of your rocket. Walk up and press E."],
    [['KNIGHT'], "THE STABLES are on the west board. Step on the lit square; the next lit square is always a knight's jump away (two one way, one sideways). Keep going until the doors open."],
    [['BISHOP', 'CATHEDRAL'], "North-west. The sentries fire down their diagonals: their squares glow red first. Walk in straight lines and wait on squares no diagonal touches."],
    [['BEACON', 'ROOK'], "East: the Castle Court. Find all four beacon towers at the corners of the court and press E at each one. Then the castle gate opens."],
    [['QUEEN', 'EBONY'], "Capture rogue black pieces for Ebony Shards (step beside one from a square it doesn't threaten, press E). Take 3 shards to the Ivory Mansion, north-east."],
    [['BLACK KING'], "The Black Mansion is on the Great Board, north. Free as much of your army as you can first: they all fight in the game."],
    [['PAWN'], "Lost white pawns stand alone on the boards and the side areas. Press M with the map from the King's table to see where you've been, and press E on each pawn."],
    [['ROGUE', 'CAPTURE'], "Watch which squares glow red around a rogue: those are the ones it threatens. Come at it from a square that isn't red, stand next to it, and press E."],
    [['AREA', 'EXPLORE'], "Thirteen areas: the six main boards plus the side ones (files, gardens, endgame fields, hedge maze, ponds, dunes, shattered rank). Use the map (M) to find the ones you haven't walked."],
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
  Doodlum: [
    [['MUSE'], "The inky blot in a beret, right beside your rocket. Press E."],
    [['HEART'], "West, in the sketch hills: a dotted heart. Trace along its dots with the pencil."],
    [['DOTS'], "East, in the marsh: walk to dot 1, then 2, 3... in order, and finish back at 1."],
    [['BRIDGE', 'RIVER'], "North: the ink river. Choose the bucket and any colour except black (Z / X), click on the ink, and the river fills with colour there. Walk across the coloured part. Brush strokes and black paint sink."],
    [['BLUE'], "Across the ink river, north: the blue well. Walk up to it and press E."],
    [['GREY DOODLE', 'COLOUR 5', 'DOODLES'], "Grey doodles stand around the pages. Pick a colour and paint over one with the brush or fill tool."],
    [['GREAT BLANK', 'GALLERY'], "In the gallery, north: paint the great blank canvas with all three colours (red, yellow and blue)."],
    [['TOOL'], "Six drawing tools lie around the pages: walk all of the pages and you'll pass them all."],
    [['PAGE'], "Eight pages: the notebook, sketch hills, watercolour marsh, ink river, gallery grounds, splatter plains, origami woods and crayon canyon."],
  ],
  Hollowhall: [
    [['WAXWRIGHT', 'LANTERN'], "The Waxwright's hut is just left of your rocket: the candle with a blue flame for a face, outside the door. Press E."],
    [['BRAZIER'], "The six braziers stand out in the open, two up near the top corners, two at the sides, two low down. Walk up with the lantern and press E. Ghosts near a lit one stop spooking you."],
    [['BELL', 'HOUSE'], "The four haunted houses are at the corners of the moor (top-left, top-right, and halfway down each side). Press E at the door."],
    [['GLOOMWISP', 'WISP'], "Gloomwisps are the shimmering, star-shaped ghosts. They run from you: come at them from the side, or corner them against a house or a fence, then press E."],
    [['CANDLE', 'MAUSOLEUM'], "The mausoleum is the great columned building at the very top of the moor, straight north of your rocket."],
    [[''], "Follow the paths of light. The ghosts are mischief: a lit brazier calms them. Waxstags (the candle deer) relight fires that the ghosts blow out."],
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
  Corridor: [[[''], "Use the room names in the notepad and the hallway signs. Walking off the school's edge brings you round again."]],
  Mire: [
    [['LANTERN'], "There are four sunken lanterns; the engine needs three. Mud sinks you if you stand still, water only slows you."],
    [[''], "Rest on moss islands and tussocks; the reeds and lily pads mark the wet ground."],
  ],
  Midden: [[[''], "Fans clean the air round them: go fan to fan. The rocket's air is clean too."]],
  Derma: [[['FOUR THINGS'], "Each one has a soft spot: read the line at the top while it hunts you, and strike with E."], [['ODDIT'], "Look for oddities marked by a pale ring."], [[''], "The pressure valve is in the central skin fields, near the rocket."]],
  Lethe: [
    [['MEMORIES'], "Walk away from a place and it comes back as somewhere else. Pale scraps lie on some of the new ground: walk onto them."],
    [['NAMES'], "Once the candles are lit, a glowing bone appears somewhere around the shrine. Look away and it moves."],
    [[''], "Find the candles around the shrine. Only what stands in their light stays where it is."],
  ],
  Loom: [
    [['SPOOLS'], 'Each winch drags the strips marked with its colours one square. Seven pulls of a winch changes nothing: try the others between.'],
    [['GREAT LOOM'], 'The Great Loom stands south of the rocket.'],
    [[''], 'Loose ends are gold threads going up out of sight.'],
  ],
  Murmur: [
    [['TONGUES'], 'Stand still and listen: each tongue hums now and then. Follow the mark at the edge of the dark.'],
    [['BELL'], 'The bell is south east. Strike a chime (E) and walk away: what hears it will go there instead.'],
    [[''], 'SPACE claps. Clap, look, then move somewhere else before they arrive.'],
  ],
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
