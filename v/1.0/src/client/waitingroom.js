// The lobby's waiting room: the code and buttons to copy it or a link, who is here, what they are wearing, and the
// host's START button.

import { VIEW_W, VIEW_H, HOST_ID } from '../sim/space.js';
import { displayName } from '../sim/names.js';
import { drawText, textWidth } from './pixeltext.js';
import { drawCrewMember } from './outfitart.js';
import { outfitCommands, drawPicker } from './wardrobe.js';
import { drawButton, inRect } from './widgets.js';
import { copyLobby } from './lobbypanel.js';

const START = { x: VIEW_W / 2 - 90, y: 520, w: 180, h: 44 };
const COPIES = [['code', 'COPY CODE'], ['link', 'COPY LINK']].map(([what, label], i) => ({ what, label, x: VIEW_W / 2 - 250 + i * 260, y: 126, w: 240, h: 28 }));

export class WaitingRoom {
  update(input, state, me) {
    const commands = outfitCommands(input, state, me);
    for (const button of COPIES) {
      if (this.code && input.clicks.some(p => inRect(p, button))) {
        copyLobby(button.what, this.code).then(words => { this.said = { button, words, until: Date.now() + 2500 }; });
      }
    }
    if (me === HOST_ID && (input.pressed.has('enter') || input.clicks.some(p => inRect(p, START)))) commands.push({ type: 'startGame' });
    return commands;
  }

  draw(ctx, state, me, code) {
    ctx.fillStyle = '#0a0c1a';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const centred = (text, y, scale, color) => drawText(ctx, text, (VIEW_W - textWidth(text, scale)) / 2, y, scale, color);
    centred('LOBBY CODE', 40, 2, '#b0b8dc');
    centred(code, 66, 7, '#ffd65a');
    this.code = code;
    for (const button of COPIES) drawButton(ctx, button, this.said?.button === button && Date.now() < this.said.until ? this.said.words : button.label);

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
