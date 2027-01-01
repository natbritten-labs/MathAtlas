/** When each part of the opening begins, in seconds */
export const TIMES = { topic: 0.5, home: 7.2, flower: 14, pull: 21, gold: 28.4, turns: 35.6, hint: 43.6 };
export const INVITE = 'Tap the floor to throw a rope there, or tap a rope to draw it home. Drag to look round.';
export const OPENING: [number, string][] = [
  [TIMES.topic, 'Homotopy type theory is a way of doing mathematics in which a proof that two things are equal is a path between them.'],
  [TIMES.home, 'Picture the path as a rope. One end is tied to a ring and the other lies free, so the rope can be drawn home along itself.'],
  [TIMES.flower, 'Here are two hundred ropes, all with a free end. However they wind round the columns, every one can be drawn home.'],
  [TIMES.pull, 'Each shrinks to the path that stays still. So to prove something about all of them, prove it for that one. This is path induction.'],
  [TIMES.gold, 'The golden rope has both ends held at the ring. It goes round the column, so pulling only makes it tight.'],
  [TIMES.turns, 'Two turns make a different loop, and three make another. A turn back takes one off. All that counts is a whole number, the number of turns.'],
  [TIMES.hint, INVITE],
];
/** For a picture that does not move */
export const STILL = 'Every silk rope has a free end and can be drawn home along itself. The golden one has both ends held, and it is fast round the column.';
export const LABEL = 'A stone court at night, seen from above. Two hundred silk ropes run out of a bronze ring in the floor and curl up like a great flower, each with its far end free. '
  + 'One golden rope has both ends held at the ring, and it is pulled tight round a tall golden column. '
  + 'Left and right arrows go round the court, and up and down arrows raise and lower the view. Enter draws all the silk ropes home, or throws them out again. Plus and minus wind the golden rope one turn more or one turn less. '
  + 'Buttons hold both ends of a rope that was thrown, look from above, and tell more about the picture.';

const say = (n: number) => `${n}`.replace('-', '−');
const turns = (n: number) => `${say(n)} ${Math.abs(n) === 1 ? 'turn' : 'turns'}`;
const metres = (v: number) => `${v.toFixed(1)} m`;

/** The two lines of figures about the golden rope */
export const figures = (n: number, length: number, state: 'loose' | 'tight' | 'walking'): [string, string] =>
  state === 'walking' ? ['One end is being carried round', `Golden rope: ${metres(length)}`]
    : n === 0 ? ['Golden rope: 0 turns', 'It went round nothing, so it shrank away']
      : [`Golden rope: ${turns(n)}`, state === 'loose' ? `${metres(length)}, both ends held` : `Tight at ${metres(length)}, both ends held`];

export const PULLED = 'They all come home together. Each goes back along its own track, so no column can catch it.';
export const THROWN = 'Each rope lies with its far end free. Tap one, and it will come home along its own track.';
export const reeled = (length: number, round: number) =>
  `That rope was ${metres(length)} long${Math.abs(round) > 0.75 ? ' and wound round a column' : ''}. Its free end slid back along the rope itself, so nothing could catch it.`;
export const threw = (round: number) => Math.abs(round) > 0.5
  ? 'This rope goes round the golden column, and its far end is free. Tap it to draw it home, or hold both ends.'
  : 'This rope’s far end is free. Drag left or right, then tap again, to send the next one round the other side of the column.';
export const LED = 'You led this rope by its free end. Tap it to draw it home, or hold both of its ends.';
export const CARRIED = 'Now both ends are held at the ring, and the rope is pulled in.';
export function held(gold: number, plain: boolean): string {
  if (gold) return `It goes round the golden column, ${turns(gold)}, so it pulls tight and stays. Let go of one end, and it will come home.`;
  if (plain) return 'It goes round a plain column, so it pulls tight and stays. Let go of one end, and it will come home.';
  return 'Both ends are held, but this rope goes round no column. So it shrinks to nothing.';
}
export const RELEASED = 'One end is free again. The rope comes home along itself, round the column and back to the ring.';
export const FIRST_THROW = 'Tap the floor to throw a rope, and both of its ends will be held.';
export const wound = (n: number) => n === 0
  ? 'The turns have cancelled. The golden rope goes round nothing now, and it shrinks to the path that stays still.'
  : `Both ends are held again: ${turns(n)} round the column. ${n < 0 ? 'Minus means clockwise, seen from above.' : 'Pulling can never change this number.'}`;
export const MOST = 'Four turns are as many as this rope has length for. The loops themselves go on for ever.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['Equality as a path', 'In type theory a statement that two things are equal is itself a type, and a proof is something that belongs to it. Homotopy type theory reads a type as a space, and the proof as a path in it. A loop is then a way for a thing to equal itself.'],
  ['Drawing home', 'Each silk rope is drawn home by keeping only the first part of its track. It never moves sideways, so it cannot run into a column. The space of all paths that leave one place, with their far ends free, can be shrunk in this way to the path that stays still. It is called contractible.'],
  ['Path induction', 'That is why this rule works: to prove something about every path from a place, with a free far end, it is enough to prove it for the path that stays still. The rule says nothing about a single loop with both ends held.'],
  ['The golden rope', 'A rope with both ends held can move and tighten, but it cannot pass through the column. The number of turns stays the same. When tight it is two straight pieces and an arc, and the length given is the shortest possible for its number of turns, measured along the middle of the rope and on the flat.'],
  ['Adding and taking away turns', 'The number of turns cannot change while both ends are held. So one end is let go, carried once round the column and held again. Following one loop after another adds their numbers, and a turn back cancels a turn forwards.'],
  ['The whole numbers', 'For loops round one column, the number of turns is all there is to know: two loops with the same number can be moved into each other. In the theory the floor and its column are replaced by a circle, made from one point and one loop. The proof that its loops match the whole numbers uses Voevodsky’s univalence axiom.'],
  ['What is simplified', 'The floor is flat, and ropes may lie over one another. Crossing another rope does not count as being caught. The golden rope climbs the column a little, so that its turns lie one above the other. Near the ring the silk is pressed thin to fit. There are several columns here, and a loop that went round more than one of them would need more than one number.'],
];
