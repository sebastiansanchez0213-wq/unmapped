// What the people of Lull say: before, while the lamps are out and everybody looks east, and after. No drawing, no input.

export const BEFORE = [
  ['Lovely light tonight, over there.', 'It was lovely last night too.'], ['Excuse me. You are floating in my evening.'], ['I am going tomorrow. I have said so every day.', 'This time I packed a hat.'], ['My sister went on Tuesday.', 'She must like it. She has not complained.'],
  ['Back? Why would anybody come back?', 'What an odd thing to ask.'], ['Do you hear it calling?', 'It says HOME. It says it to everyone.'], ['I used to blow glass.', 'I forget why I stopped.'], ['The house next door is dark.', 'And the next. It is so nice and quiet.'],
  ['I used to face the other way.', 'There was a lamp there. Ours.'], ['We have eleven hats and nobody to wear them.'], ['My neck hurts.', 'Everybody\'s neck hurts. It is the season.'], ['If you see my husband, he glows in rings.', 'Spots, if he is nervous.'],
  ['We do not have a word for LEAVING.', 'We say GOING ON AHEAD.'], ['Our lamps are cold. That one is warm.', 'So it must be home. That is just sense.'], ['I had a dream it went out.', 'I did not know where to look.'], ['The bakery is cold. There is no fire.', 'There is a baker. He is cold too.'],
  ['You have legs all the way down. Brave.'], ['Is that a hat, or is that your head?'], ['Bud, bottle, lamp, tower.', 'We did that every day. Then we did not.'], ['The gold string? It has always been there.', 'It goes to the light. Everything does.'],
  ['The great lamp needs all of us.', 'There are not so many of us now.'], ['Somebody should count who goes.', 'Weft counts, up in the net loft.'], ['The choir knows the picking song.', 'Nobody has picked for a year.'], ['Children draw the light at school.', 'They draw it very small. Children!'],
  ['I left soup on. In case.', 'It has been on for a year.'], ['You do not glow. Are you upset?'], ['I would show you round, but it is behind me.'], ['Every night a few less for supper.', 'More for us, my mother says. Then she went.'],
  ['A great pearl lies in the west of the kelp.', 'Whoever holds it is hard to tire.'], ['Shh. This is the good part.'], ['I am not staring. I am pointing with my face.'], ['The hall has a lamp for each of us.', 'Three have gone dark. Nobody looked why.'],
];
export const LITUP = [
  ['The lamp in our street is on!', 'I can see my own arms.'], ['I turned round, and there was a street.'], ['Did you do that? With the lamps?'], ['I was going to go east today.', 'Then I saw my own front door.'], ['Look at the current! Something is shining in it.'], ['I stripe, you stripe, we all stripe.', 'It is a sort of hello.'], ['My mother says it is only a lamp.', 'She is crying in dots.'], ['It is brighter. It is a bit much.', 'Leave it on.'],
];
export const AFTER = [
  ['I can turn round! Look! There is a BEHIND!'], ['He came back! He glowed in spots. Nervous.'], ['The bakery is hot again.', 'The buns are on the ceiling.'], ['The soup is ready.', 'It has been ready for a year.'], ['We race over the roofs again. Mind your head.'], ['That light is only a light now.', 'You can look at it, and then stop.'],
  ['My sister says it was very quiet out there.', 'She wants her lamp back.'], ['We found a word for LEAVING.', 'It is SEE YOU AT SUPPER.'], ['It was a lamp? ONE lamp?', 'We have a street full of those!'], ['We take turns sitting with the great lamp.', 'It does not need us to. We like it.'], ['My neck! It goes both ways!'], ['The children drew it right all along.', 'It really was that small.'],
];
export const say = (ws, f, on) => { const l = ws.won ? AFTER : ws.step > 6 || on && f.say % 2 ? LITUP : BEFORE; return l[f.say % l.length]; };
