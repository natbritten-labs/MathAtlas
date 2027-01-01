import type { Place } from '@/lib/bsd/coast';
import { digitCount, formatQ, type Q } from '@/lib/bsd/rational';

/** When each part of the opening begins, in seconds */
export const TIMES = { beam: 6.5, mirror: 12.5, more: 15, few: 20, ask: 27, hills: 34, rank: 40.5, over: 47 };

export const INVITE = 'Tap two lamps to send a beam from one through the other. Tap one lamp twice for the beam that just touches the shore there.';

export const OPENING: [number, string][] = [
  [0.5, 'A shore at dusk. Its line is the curve of an equation in x and y, and a lamp marks a place where both numbers are fractions.'],
  [TIMES.beam, 'Two lamps find a third. A beam through both meets the shore at one more place, and its numbers are fractions too.'],
  [TIMES.mirror, 'Mirror that place across the middle, and there is another lamp. On this shore, lamps lead to more lamps without end.'],
  [TIMES.few, 'On this other shore there are only four. Every beam between them finds one of the four again, or runs out to sea and never lands.'],
  [TIMES.ask, 'Which shores have endless lamps? In the early 1960s Bryan Birch and Peter Swinnerton-Dyer counted each equation’s solutions on clocks with 2, 3, 5, 7 … hours.'],
  [TIMES.hills, 'They divided each count by its prime and multiplied the results together. The hills draw that product. Level for four lamps, rising for endless ones.'],
  [TIMES.rank, 'They conjectured that the steepness is the number of separate lamps you need to find all the rest of an endless coast. It is called the rank.'],
  [TIMES.over, 'A computer-checked proof of the first part, that counts of this kind give the rank, was posted on 19 December 2026. It is not yet refereed, and the full formula is still open.'],
];
/** For a picture that does not move */
export const STILL = 'Each lamp is a place on a curve where both numbers are fractions. The hills come from counting, and their steepness suggests how many lamps lead to the rest. Tap two lamps.';

export const NAMES = ['Four lamps', 'Endless from one', 'Endless from two', 'Endless from three'];
export const ABOUT_SHORE = [
  'Only four lamps, and that is a theorem. The place where beams run out to sea counts as a fifth. The hills behind are level.',
  'One lamp, at (0, 0), is enough to find all the others on this shore. They never run out. The hills rise.',
  'Here it takes two separate lamps to find all the others. The hills rise about twice as steeply as for one.',
  'Here it takes three separate lamps to find all the others. The hills are the steepest of the four.',
];
export const HILLS_SAID = 'Four shores side by side. The further right, the more lamps it takes to find all the rest, and the steeper the hills. Tap a shore to go there.';
export const ABOVE_SAID = 'From above, the shore is the curve itself. Left and right are mirror images, and each lamp has a twin across the middle.';
export const COUNTING = 'The hills are built from left to right as more primes are counted. They waver, and their steepness settles only slowly.';
export const AGAIN = 'Only the first lamps are lit. Tap two of them, or press the button for more.';
export const MORE = 'Each new lamp comes from a beam between two that were lit before it. The fractions soon grow long.';
export const FULL = 'The lamps never end, but this picture stops here. The next fractions are longer still.';
export const WALKING = 'The ring marks a lamp. Press B to choose it, then walk to another and press B again.';
export const PICKED = 'Now tap a second lamp, or this one again.';

const digits = (v: Q) => digitCount(v.num) + digitCount(v.den);
/** Both numbers of a place, and the length of the longest if they are too long to write out */
export function numbers(P: Place, most: number): [string, string] {
  const show = (v: Q) => (digits(v) <= most ? formatQ(v) : `a fraction with ${digits(v)} digits`);
  return [`x = ${show(P.x)}`, `y = ${show(P.y)}`];
}
export function beamSaid(kind: string, known: boolean, gone: boolean): string {
  if (kind === 'vertical') return 'These two are mirror images. The beam between them runs out to sea and never lands.';
  if (kind === 'vertical-tangent') return 'Here the beam that touches the shore runs out to sea and never lands.';
  const first = kind === 'tangent' ? 'The beam touches the shore at this lamp and lands at one other place.' : 'The beam lands at exactly one more place.';
  if (known) return `${first} That place and its mirror image were lit already.`;
  return `${first} ${gone ? 'That is far along the shore, beyond this picture.' : 'That place and its mirror image are fractions too, so both light up.'}`;
}

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The shore', 'It is the real curve of an equation such as y² + y = x³ − x, an elliptic curve. Sea and land are the two sides of it. Some curves have a round island as well, which says nothing about how many lamps there are. Depth and width are stretched differently for each shore, and heights above or below the middle line are used for y, so that the two halves are mirror images.'],
  ['The lamps', 'Apart from the first few, each was found by a beam from two earlier ones, in exact fractions, and its place is then drawn in decimals. Only the first hundred or so pairs of each endless shore are found here, and those that stand within the picture are shown. A search can never show that no more lamps exist. That the first shore has just four, or five with the place at infinity, is a theorem.'],
  ['The beams', 'A straight line through two such places meets the curve at a third, and its numbers are fractions as well. A line straight across meets it nowhere else. Mathematicians say that it meets the curve at infinity.'],
  ['The hills', 'For each prime p up to 100,000, count the solutions of the equation on a clock with p hours, add one for the place at infinity, and divide by p. The skyline is the logarithm of the product of these numbers, drawn against the logarithm of the logarithm of p, from p = 10 on, at 81 places joined by straight lines. Primes that spoil the equation are left out. Side by side, all four have the same scale. A single shore is drawn to a scale that fits the view. The lower ridges in front, and the ends of each range, are scenery.'],
  ['What it shows', 'The steepness settles slowly, and here comes to about 0.0, 1.1, 2.2 and 3.1. That suggests the ranks 0, 1, 2 and 3. It does not prove them. Lamps that only lead back to one another, like the four, do not count towards the rank.'],
  ['Where it stands', 'Today the conjecture is stated with the L-function, which is built from the same counts. Its first part says that the order to which this function vanishes at s = 1 is the rank. On 19 December 2026 OpenAI posted a proof of that in Lean, where a computer checks every step. An independent check confirmed that the computer accepts it. Mathematicians have not yet refereed it. The full formula is still open. The steady growth of the product, as drawn here, says even more, and is not known for a single curve. This is the state on 23 December 2026.'],
];
