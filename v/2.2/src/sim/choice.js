// Decision.java: a two-way choice put to one player. The client shows the box and sends back
// { type: 'choose', k: 0 or 1 }; the planet reads `player.choice.id` to know what was asked.
export function ask(player, id, text, a, b) {
  player.choice = { n: (player.choice?.n ?? player.asked ?? 0) + 1, id, text, options: [a, b] };
  player.asked = player.choice.n;
}
