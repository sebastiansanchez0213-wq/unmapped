// A blow struck by hand: true on the tick E goes down, once for each press (holding it is one press). `at` keeps who is holding it.
export function pressed(at, p) {
  const held = (at.eHeld ??= {}), down = !!p.keys?.e, fresh = down && !held[p.id];
  held[p.id] = down;
  return fresh;
}