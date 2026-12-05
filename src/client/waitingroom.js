// The lobby's waiting room: who is here, what they are wearing, and the host's START button.

import { VIEW_W, VIEW_H, HOST_ID } from '../sim/space.js';
import { displayName } from '../sim/names.js';
import { drawText, textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { outfitCommands, drawPicker } from './wardrobe.js';
import { drawButton, inRect } from './widgets.js';

const START = { x: VIEW_W / 2 - 90, y: 520, w: 180, h: 44 };

export class WaitingRoom {
  update(input, state, me) {
    const commands = outfitCommands(input, state, me);
    if (me === HOST_ID && (input.pressed.has('enter') || input.clicks.some(p => inRect(p, START)))) commands.push({ type: 'startGame' });
    return commands;
  }

  draw(ctx, state, me, code) {
    ctx.fillStyle = '#0a0c1a';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const centred = (text, y, scale, color) => drawText(ctx, text, (VIEW_W - textWidth(text, scale)) / 2, y, scale, color);
    centred('LOBBY CODE', 40, 2, '#b0b8dc');
    centred(code, 66, 7, '#ffd65a');

    const players = Object.values(state.players);
    const left = VIEW_W / 2 - (players.length - 1) * 55;
    players.forEach((player, i) => {
      const x = left + i * 110;
      drawCrewMember(ctx, player.outfit, x, 200, 64);
      const color = player.id === me ? '#ffd65a' : '#dde';
      const name = displayName(player);
      drawText(ctx, name, x - textWidth(name) / 2, 242, 1, color);
      const role = player.id === me ? 'YOU' : player.id === HOST_ID ? 'HOST' : '';
      drawText(ctx, role, x - textWidth(role) / 2, 256, 1, '#b0b8dc');
    });

    centred('YOUR OUTFIT  (ARROWS)   NO TWO PLAYERS CAN WEAR THE SAME ONE', 288, 1, '#b0b8dc');
    drawPicker(ctx, state.players[me].outfit);
    if (me === HOST_ID) drawButton(ctx, START, 'START  (ENTER)');
    else centred('WAITING FOR THE HOST TO START...', 534, 2, '#b0b8dc');
  }
}
