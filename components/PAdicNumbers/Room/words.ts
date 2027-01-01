import { type Fraction, minus, type Prime, valuation, written } from '@/lib/p-adic-numbers/wheels';

/** When each part of the opening begins, in seconds */
export const TIMES = { close: 6, whole: 11.4, count: 17.4, turn: 23.2, all: 29, carry: 35.6, use: 43, over: 48.4 };

export const INVITE = 'Type a number, or tap two places to see how far apart they are. Hold to go deeper, drag to tilt.';

export const OPENING: [number, string][] = [
  [0.5, 'Here is another way to say how far apart two numbers are. On a ruler, 0 and 625 are far apart. In this disc they are neighbours.'],
  [TIMES.close, 'Two numbers are close when their difference divides by 5 again and again. 625 divides by 5 four times.'],
  [TIMES.whole, 'Every whole number has its place. Its last digit in base 5 picks a medallion, the digit before picks one inside that, and so on without end.'],
  [TIMES.count, 'Count 0, 1, 2, 3. Each number lands far from the one before, and 625 of them light the disc evenly.'],
  [TIMES.turn, 'Adding 1 turns the great wheel by a fifth. Where the last digit goes from 4 back to 0, it carries, and the wheel inside turns too.'],
  [TIMES.all, 'Now every wheel turns at once, however small. They come to rest at …\u20604444, where every digit is 4.'],
  [TIMES.carry, 'Add 1. Each 4 becomes 0 and carries to the next wheel in, without end. So …\u20604444 + 1 = 0, and here …\u20604444 is −1.'],
  [TIMES.use, 'Kurt Hensel introduced p-adic numbers in 1897. They are everyday tools in number theory, and helped to prove Fermat’s Last Theorem.'],
  [TIMES.over, INVITE],
];

const TIMES_OVER = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'];
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const powerOf = (p: Prime, v: number) => (p ** v < 1e7 ? `${p ** v}` : `${p}${[...`${v}`].map((c) => RAISED[+c]).join('')}`);

/** A number as it is written in a sentence, which gets too long after a deep dive */
export function named(x: Fraction): string {
  const all = written(x);
  return all.length <= 13 ? all : `${all.slice(0, 5)}…${all.slice(-4)}`;
}

/** The last digits, in the order they are written */
export const inBase = (digits: (k: number) => number, count: number) => `…\u2060${Array.from({ length: count }, (_, k) => digits(count - 1 - k)).join('')}`;

export function tellDistance(a: Fraction, b: Fraction, p: Prime): string {
  let d = minus(a, b);
  if (d.top < BigInt(0)) d = { top: -d.top, under: d.under };
  const v = valuation(d, p);
  const start = `${named(a)} and ${named(b)} differ by ${named(d)}.`;
  if (v === 0) return `${start} That does not divide by ${p} at all, so they are 1 apart. Nothing in the disc is further apart than that.`;
  return `${start} That divides by ${p} ${TIMES_OVER[v] ?? `${v} times`}, so they are 1/${powerOf(p, v)} apart, and the smallest medallion that holds both is lit.`;
}

export function tellPlace(x: Fraction, digits: (k: number) => number, p: Prime): string {
  const last = `medallion ${digits(0)}, then ${digits(1)} inside it, then ${digits(2)}`;
  if (x.under !== BigInt(1)) return `${named(x)} has a place here too, with digits that never end. Multiply ${inBase(digits, 6)} by ${x.under} in base ${p} and you get ${named({ top: x.top, under: BigInt(1) })}.`;
  if (x.top < BigInt(0)) return `A number below 0 has ${p === 2 ? '1s' : `${p - 1}s`} without end on the left. To find ${named(x)}, look in ${last}.`;
  return `In base ${p}, ${named(x)} ends in ${digits(2)}${digits(1)}${digits(0)}. Read it backwards: ${last}.`;
}

export const tellStep = (x: Fraction, steps: number) => (steps === Infinity
  ? 'Every wheel on the way in carried, without end. That was −1, and now it is 0.'
  : `${named(x)}. ${steps === 1 ? 'Only the great wheel turned for this number.' : `The last ${steps === 2 ? 'digit' : `${steps - 1} digits`} carried, so ${steps} wheels turned on the way in to it.`}`);
export const tellTimes = (x: Fraction, p: Prime) => `Times ${p} puts a 0 on the end of every number. The whole disc goes into medallion 0, and the light is on ${named(x)}.`;
export const OUTSIDE = (x: Fraction, p: Prime) => `${written(x)} has a ${p} underneath, so it lies outside this disc. The disc holds the ${p}-adic integers, and ${written(x)} is a ${p}-adic number but not one of those.`;
export const UNREAD = 'Type a whole number or a simple fraction, such as 38, −7 or 1/2.';
export const PRIME = (p: Prime) => `Now the prime is ${p}. Each wheel has ${p} medallions, and two numbers are close when their difference divides by ${p} many times.`;
export const DEEPER = (p: Prime) => `Each level inwards is one more digit, and ${p} times closer together. There is no last one.`;

/** What the room says about itself, in turn, when it has been left alone for a while */
export const ABOUT = [
  'The small figures give the smallest whole number in each medallion.',
  'Alexander Ostrowski showed in 1916 that fractions have only two kinds of size: the ordinary one, and a p-adic one for each prime.',
  'Adding 1 moves every number in the disc and never changes the distance between any two of them.',
  'If two medallions share even one number, one of them lies inside the other. They never partly overlap.',
  '5, 25, 125, 625 and so on come closer and closer to 0 here.',
  'The disc holds the p-adic integers. Fractions with p underneath, such as 1/5 when p is 5, lie outside it.',
];
