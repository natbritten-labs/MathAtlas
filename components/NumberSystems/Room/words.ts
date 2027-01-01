import { type SheetBase, rowOf } from '@/lib/number-systems/leaf';
import type { Gauss } from '@/lib/number-systems/bases';

/** When each part of the opening begins, in seconds */
export const TIMES = { place: 6.6, rule: 14, copy: 21.6, grand: 28.6, round: 36.4, over: 44 };

export const INVITE = 'Tap the sheet to see which number lies there. Drag to move the light across the gold.';
export const OPENING: [number, string][] = [
  [0.4, 'There are many ways to write numbers. Two digits, 0 and 1, are enough. Then we count 0, 1, 10, 11, 100.'],
  [TIMES.place, 'Usually each place in the row is worth 2 times the one before. Here it is worth i − 1 times as much, where i is the square root of −1.'],
  [TIMES.rule, 'So each place is an arrow, turned by three eighths of a circle from the last, and longer. For 1101, join the arrows that have a 1. They lead to its spot.'],
  [TIMES.copy, 'Lay a leaf of gold at the spot of every number. Each further digit copies the whole shape and sets the copy down beside it.'],
  [TIMES.grand, 'With 14 digits there are 16,384 leaves, and no two share a spot. Their curling shape is called the twindragon.'],
  [TIMES.round, 'Longer numbers make more dragons, which fit into its curls. In the end every whole-number spot on the sheet has exactly one number.'],
  [TIMES.over, INVITE],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'Each leaf of gold is a number written with 0 and 1, laid where its digits lead in base i − 1. Tap one to read it.';

export const BASES: { id: SheetBase; name: string; say: string }[] = [
  { id: 'two', name: '2', say: 'In base 2 the places are worth 1, 2, 4, 8. All the arrows point the same way, so the numbers lie in one straight row.' },
  { id: 'minustwo', name: '−2', say: 'In base −2 the places are worth 1, −2, 4, −8. The row grows both ways, and no number needs a minus sign.' },
  { id: 'dragon', name: 'i − 1', say: 'In base i − 1 each arrow is turned by three eighths of a circle and is √2 times as long as the last.' },
  { id: 'five', name: 'i − 2', say: 'Base i − 2 has five digits, 0 to 4. Each further digit sets down four copies, and again every spot gets exactly one number.' },
];
const nameOf = (base: SheetBase) => BASES.find((b) => b.id === base)!.name;
const many = (n: number) => n.toLocaleString('en');

/** x + yi in ordinary writing */
function spot([x, y]: Gauss): string {
  const sign = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
  if (!y) return sign(x);
  const up = `${Math.abs(y) === 1 ? '' : Math.abs(y)}i`;
  return x ? `${sign(x)} ${y < 0 ? '−' : '+'} ${up}` : `${y < 0 ? '−' : ''}${up}`;
}
/** The digits of a number, highest first, in groups of four when there are many */
export function digitsOf(base: SheetBase, n: number): string {
  const row = rowOf(base, n).reverse().join('');
  return row.length > 5 ? row.replace(/\B(?=(.{4})+$)/g, ' ') : row;
}
export function counted(base: SheetBase, n: number, digits: number, full: boolean): [string, string] {
  return [n === 1 ? '1 leaf' : `${many(n)} leaves`, full
    ? `All rows of up to ${digits} ${digits === 1 ? 'digit' : 'digits'} in base ${nameOf(base)}`
    : `The latest is ${digitsOf(base, n - 1)} in base ${nameOf(base)}`];
}
export function found(base: SheetBase, n: number, at: Gauss): [string, string] {
  return [digitsOf(base, n), `in base ${nameOf(base)} is the spot ${spot(at)}`];
}
export function foundSay(base: SheetBase, n: number, laid: boolean): string {
  const ones = rowOf(base, n).reduce((sum, d) => sum + d, 0);
  if (!n) return 'This is 0, where every path of arrows begins.';
  const path = ones === 1 ? 'One arrow leads here' : `${ones} arrows lead here`;
  const how = base === 'five' ? 'as many as its digits add up to' : 'one for each 1 in the row';
  return `${path}, ${how}. ${laid ? `In the order of counting, this leaf was laid after ${many(n)} ${n === 1 ? 'other' : 'others'}.` : `This spot is still bare. Its number has ${rowOf(base, n).length} digits.`}`;
}
export const nobody = (base: SheetBase) => (base === 'two'
  ? 'No row of 0s and 1s leads here in base 2. Its numbers lie to the right of 0, on one line.'
  : 'No row of 0s and 1s leads here in base −2. It reaches every whole number, but only on one line.');
export const copied = (base: SheetBase) => (base === 'five'
  ? 'One more digit: the shape so far is set down four more times, moved but never turned.'
  : 'One more digit: a copy of the shape so far is moved, not turned, and set down beside it.');
export const ROUND: Record<SheetBase, string> = {
  two: 'Numbers with more digits go on to the right. Nothing in base 2 lies to the left of 0.',
  minustwo: 'Numbers with more digits carry on the row, to the left and to the right.',
  dragon: 'The shapes around it are the same size and the same way round. They hold the numbers with more digits, and leave no gap.',
  five: 'The shapes around it are the same size and the same way round. They hold the numbers with more digits, and leave no gap.',
};
export const ALONE = 'The shapes around it have gone dark, like old silver. Press Neighbours again to make them shine.';
export const SLIDE = (digits: number, n: number) => `With up to ${digits} ${digits === 1 ? 'digit' : 'digits'} there are ${many(n)} numbers, and as many leaves.`;
export const stepped = (base: SheetBase, n: number) => (n === 1 ? 'Only 0 is left. The plus button lays the next leaf.' : `The latest leaf is ${digitsOf(base, n - 1)}. Together with 0, that makes ${many(n)} leaves.`);
export const RUNNING = 'Counting up, one leaf for each number. The pace grows with the shape.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The sheet', 'The spot x + yi lies x steps to the right and y steps up. Multiplying by i is a quarter turn to the left, so doing it twice turns 1 into −1. Multiplying by i − 1 turns an arrow left by 135 degrees and makes it √2 times as long.'],
  ['The leaves', 'Every small square is one number, worked out with whole numbers only. Inside the bright dragon, numbers with equally many digits share a shade of gold. The faint patches within are blocks of 16, 128 and 1,024 numbers, which are small dragons themselves.'],
  ['The dark dragons', 'Around the gold lie the numbers with more digits, in metals that have darkened. The button Neighbours makes them shine. They are copies of the first dragon, moved and never turned.'],
  ['The name', 'With more and more digits, and drawn to the same size, the edge of the shape comes closer to a fractal called the twindragon. Any finite number of leaves still has an edge of small steps.'],
  ['Why it works', 'The last digit of x + yi is 1 when x + y is odd, and 0 when it is even. Take it away, divide by i − 1, and read the next digit. This always ends. Base i + 1 fails: there the digits of i never stop.'],
  ['Base i − 2', 'Here the digits are 0, 1, 2, 3 and 4. Imre Kátai and János Szabó proved in 1975 that i − n works for every whole number n from 1 up, with the digits 0 to n².'],
  ['Who found it', 'Walter Penney proposed base i − 1 in 1965, so that a computer could treat a complex number as one row of bits.'],
  ['What is painted', 'The screen, the light, the wrinkles and the torn edges are for the eye. Leaves bend and sway only while they are in the air.'],
];
