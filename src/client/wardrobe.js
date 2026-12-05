// Picking an outfit: used in the waiting room and at the wardrobe aboard.

import { VIEW_W } from '../sim/space.js';
import { OUTFITS, outfitFree } from '../sim/crew.js';
import { drawText, textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { drawButton, inRect } from './widgets.js';

const PREV = { x: VIEW_W / 2 - 150, y: 370, w: 40, h: 40 };
const NEXT = { x: VIEW_W / 2 + 110, y: 370, w: 40, h: 40 };

/** The command for this tick's choice, if the player changed outfit. Outfits others are wearing are passed over. */
export function outfitCommands(input, state, me) {
  let move = 0;
  const { pressed, clicks } = input;
  if (pressed.has('arrowleft') || pressed.has('a') || clicks.some(p => inRect(p, PREV))) move = -1;
  if (pressed.has('arrowright') || pressed.has('d') || clicks.some(p => inRect(p, NEXT))) move = 1;
  if (move === 0) return [];
  const n = OUTFITS.length, current = state.players[me].outfit;
  for (let k = 1; k < n; k++) {
    const outfit = (current + move * k + n * k) % n;
    if (outfitFree(state, me, outfit)) return [{ type: 'setOutfit', outfit }];
  }
  return [];
}

export function drawPicker(ctx, current) {
  drawCrewMember(ctx, current, VIEW_W / 2, 390, 120);
  drawButton(ctx, PREV, '<');
  drawButton(ctx, NEXT, '>');
  const name = OUTFITS[current].name;
  drawText(ctx, name, (VIEW_W - textWidth(name, 3)) / 2, 456, 3, '#ffd65a');
}
