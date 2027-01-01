import { crossing, landings, numberOf, type Crossing, type Landing } from '@/lib/schemes/chart';
import { formatPoly, type PolyP } from '@/lib/schemes/poly-mod-p';
import type { IntPoly } from '@/lib/schemes/int-poly';

/** Keep an equation on one line */
export const hold = (line: string) => line.replace(/ ([+−×]) /g, '\u00a0$1\u00a0').replace(/ = (?=0)/g, '\u00a0=\u00a0').replace(/(Try|and) (?=\d)/g, '$1\u00a0');

/** When each part of the opening begins, in seconds */
export const TIMES = { five: 6.6, seven: 13, two: 19, all: 24, rule: 29.5, name: 35.5, rest: 42.5 };

export const INVITE = 'Tap an island to see its sum, or a column to see what the gold does there. Drag to travel along the chart.';
export const OPENING: [number, string][] = [
  [0.5, 'A scheme is a space built out of algebra. This one is drawn as a sea chart, with a column of islands for every prime number.'],
  [TIMES.five, 'Column 5 is a clock with five hours, 0 to 4. The gold is the equation x² + 1 = 0. It touches 2, because 2 × 2 + 1 = 5, and that is 0 on this clock.'],
  [TIMES.seven, 'On the clock with seven hours, no number solves it. Both strands of gold go to one larger island, set back from the column.'],
  [TIMES.two, 'On the clock with two hours, the strands meet at a single number. It counts twice.'],
  [TIMES.all, 'Now follow the same equation over prime after prime.'],
  [TIMES.rule, 'After 2, the gold parts at every prime that is one more than a multiple of four, and at no others. Fermat knew this pattern.'],
  [TIMES.name, 'Alexander Grothendieck and others built the idea of a scheme around 1960. David Mumford drew this space in the 1960s, and his picture has been called a treasure map.'],
  [TIMES.rest, INVITE],
].map(([at, line]) => [at as number, hold(line as string)]);
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = hold('Each column of islands is a prime number. The gold is the equation x² + 1 = 0. It parts where the equation has two answers on that clock. Tap an island.');
export const LABEL = 'An old sea chart on vellum, unrolled on a dark table under a lamp. A blue sea winds over the sheet in great bends. Columns of small raised islands cross it, one column for each of the first 300 prime numbers, and the islands of a column are the numbers on a clock with that many hours. '
  + 'Two strands of gold leaf wind through them all. They show the equation x² + 1 = 0: they part where it has two answers on that clock, and meet at one larger island where it has none. '
  + 'Left and right arrow keys travel along the chart, and up and down raise and lower the view. Enter goes to the next column and says what the gold does there. Escape shows the whole chart. '
  + 'Buttons choose another equation, go to the next prime where the gold parts, and add currents of silver and copper.';

const many = (v: number) => v.toLocaleString('en').replace('-', '−');
export const nameOf = (f: IntPoly) => formatPoly(f);

/** The equation with a number put in, written out as a sum */
function written(f: IntPoly, x: number): { sum: string; value: number } {
  const b = f[0], value = x ** (f.length - 1) + b;
  const tail = b === 0 ? '' : b > 0 ? ` + ${b}` : ` − ${-b}`;
  return { sum: `${Array(f.length - 1).fill(many(x)).join(' × ')}${tail} = ${many(value)}`, value };
}

/** Why x solves the equation on a clock with p hours, or what it gives instead */
export function sum(f: IntPoly, x: number, p: number): string {
  const { sum: s, value } = written(f, x), left = ((value % p) + p) % p;
  if (left === 0) return value === 0 ? `${s}.` : value === p ? `${s}, and ${p} is 0 on this clock.` : `${s}. That is ${many(value / p)} × ${p}, so it is 0 on this clock.`;
  return value === left ? `${s}, and not 0.` : `${s}, which is ${left} on this clock.`;
}

const clock = (p: number) => `a clock with ${p} hours`;

export function smallWords(f: IntPoly, x: number, p: number): string {
  const here = landings(f, p).find((l) => l.degree === 1 && numberOf(l, p) === x);
  const end = !here ? 'The gold passes it by.' : here.times === 1 ? 'The gold touches it.' : here.times === 2 ? 'Two strands meet here, so it counts twice.' : 'All three strands meet here, so it counts three times.';
  return `The number ${x} on ${clock(p)}. ${sum(f, x, p)} ${end}`;
}

/** A larger island: a polynomial that no number on the clock makes 0 */
export function largeWords(f: IntPoly, g: PolyP, p: number): string {
  const degree = g.length - 1, touched = landings(f, p).some((l) => l.g.join() === g.join());
  const about = `The larger island ${formatPoly(g, { signed: true, p })}, on ${clock(p)}. No number there makes it 0, so it is one point, and it counts as ${degree === 2 ? 'two' : 'three'}.`;
  return `${about} ${touched ? `${degree === 2 ? 'Two' : 'Three'} strands of gold meet here.` : 'The gold passes it by.'}`;
}

const list = (all: number[]) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`);
/** What the gold does in one column */
export function columnWords(f: IntPoly, p: number): string {
  const found = landings(f, p), kind = crossing(found), numbers = found.filter((l) => l.degree === 1).map((l) => numberOf(l, p)).sort((a, b) => a - b);
  const on = `On ${clock(p)}`;
  if (kind === 'closes') return `${on}, no number makes ${nameOf(f)} equal 0. The ${f.length === 3 ? 'two' : 'three'} strands meet at one larger island.`;
  if (kind === 'pinches') return `${on}, ${numbers[0]} is the only answer, and it counts ${f.length === 3 ? 'twice' : 'three times'}. ${sum(f, numbers[0], p)}`;
  if (kind === 'some') return `${on}, ${numbers[0]} is the only answer. ${sum(f, numbers[0], p)} The other two strands meet at a larger island.`;
  return `${on}, the answers are ${list(numbers)}. Try ${numbers[0]}: ${sum(f, numbers[0], p)}`;
}

export const tally = (found: Landing[][], kind: Crossing) => found.filter((l) => crossing(l) === kind).length;
/** The line at the foot: the equation, and how often it parts */
export function figures(f: IntPoly, found: Landing[][]): [string, string] {
  return [`${nameOf(f)} = 0`, f.length === 3 ? `Parts at ${tally(found, 'parts')} of the first ${found.length} primes` : `Three numbers at ${tally(found, 'parts')} of ${found.length} primes, one at ${tally(found, 'some')}`];
}

/** The rule by which an equation parts */
export function ruleWords(f: IntPoly, found: Landing[][]): string {
  const b = f[0];
  if (f.length === 4) return 'x³ − 2 has three strands. After 3, at primes one less than a multiple of three, it touches one number. At the rest it finds three numbers or none, and no rule of remainders tells which.';
  if (b === 0) return 'x × x is 0 only at 0, on every one of these clocks. So the strands never part, and 0 always counts twice.';
  const root = Math.sqrt(-b);
  if (Number.isInteger(root)) return `${nameOf(f)} is (x − ${root}) times (x + ${root}), so it has the answers ${root} and −${root} on every clock. The strands meet only where these are the same hour.`;
  const rule: Record<number, string> = {
    1: 'After 2, x² + 1 parts at every prime that is one more than a multiple of four, and at no others.',
    [-2]: 'After 2, x² − 2 parts at every prime that is one more or one less than a multiple of eight, and at no others.',
    3: 'After 3, x² + 3 parts at every prime that is one more than a multiple of three, and at no others.',
    [-5]: 'x² − 5 parts at every prime whose last digit is 1 or 9, and at no others.',
  };
  return rule[b] ?? `${nameOf(f)} parts at ${tally(found, 'parts')} of these ${found.length} primes. What decides it is the remainder when the prime is divided by ${4 * Math.abs(b)}.`;
}

/** The primes at which two of several equations touch the same island */
export const sharedPrimes = (all: Landing[][][], primes: number[]) => primes.filter((_, i) => {
  const names = all.flatMap((found) => found[i].map((l) => l.g.join()));
  return new Set(names).size < names.length;
});
export const othersWords = (silver: IntPoly, copper: IntPoly, shared: number[]) => `Silver is ${nameOf(silver)} and copper is ${nameOf(copper)}. Each follows its own rule. On this chart, two of the three share an island only at ${list(shared)}.`;
export const ALONE = 'One equation again.';
export const SPREAD = 'There is no island here. But this space also has a point that lies over the whole chart at once. It is called the generic point.';
export const WHOLE = 'The whole chart: the first 300 primes, from 2 to 1,987.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'The scheme called Spec ℤ[x], built from all polynomials with whole-number coefficients. Each column belongs to a prime number p. Its small islands are the numbers 0 to p − 1, where sums go round as on a clock with p hours. The gold is one equation, followed through every column.'],
  ['Small and larger islands', 'Some polynomials, such as x² + 1 on a clock with 7 hours, are never 0 and do not split into factors. Each of these is a point of the space too. They are drawn larger and set back, with one terrace for each degree. A column has p small islands, p(p − 1)/2 of degree two and (p³ − p)/3 of degree three, and more beyond.'],
  ['What is exact', 'Every island that the gold, silver or copper touches, for 300 primes, is worked out by trying every number on the clock. A small island stands at its number, counted up or down from 0 in the middle of the column. So on the clock of 5 the order is 3, 4, 0, 1, 2. A larger one stands at the average of its roots.'],
  ['What is only drawing', 'There is nothing between the columns, so the way the gold takes there is only drawing. So is the winding course of the sea, which lets a long chart fit on one sheet. Only the gilded islands are touched, even where it squeezes past others. Columns are drawn to similar lengths and stand closer together further on. All islands of degree two are shown up to 7, and after that only those that are touched. Islands of degree three appear only where they are touched. After 7 there is little room, so larger islands of two metals may overlap. They are still two islands. Small islands are raised up to the prime 199, and after that a fine line stands for them.'],
  ['Parting and meeting', 'An equation of degree two has two strands in every column. They touch two numbers, or meet at one larger island, which counts as two, or meet at one number that counts twice. That last case is called ramified. It happens only at primes that divide the discriminant, which for x² + b is −4b.'],
  ['The patterns', 'Whether x² + b parts at p depends only on the remainder when p is divided by 4b. That follows from quadratic reciprocity, which Gauss first proved. Fermat stated the case of x² + 1 in the form of sums of two squares: 5 = 1 + 4, 13 = 4 + 9.'],
  ['The generic point', 'The space also has a point that belongs to no single place. Its closure is the whole chart, and it lies in every open set that is not empty. Here it is shown only as a light that passes over everything, when you tap the open sea.'],
  ['Who made it', 'Alexander Grothendieck and others developed schemes around 1960. David Mumford drew this space in the 1960s, in the notes known as the Red Book. This chart follows the idea of his drawing. The hills and the wind roses are ornament.'],
];
