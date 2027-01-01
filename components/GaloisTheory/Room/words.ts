/** When each part of the opening begins, in seconds */
export const TIMES = { candle: 5.5, loop: 7, back: 12.6, sign: 18.2, undo: 18.6, four: 24, dance: 24.6, home: 33.4, nest: 39.2, deeper: 39.6, names: 46.6, over: 52.4 };
/** How long each dance of the opening takes */
export const LASTS = { loop: 5.5, undo: 4.2, dance: 9.2, nest: 12.4 };

export const INVITE = 'Drag the candle and the dancers follow, or drag a dancer. Tap a dancer to swap it with the one in the middle.';
export const OPENING: [number, string][] = [
  [0.5, 'An equation of degree five has five solutions. Here each solution is a dancer, and the floor is the plane of complex numbers.'],
  [TIMES.candle, 'The candle is t, a number in the equation x⁵\u00a0−\u00a0x\u00a0+\u00a0t\u00a0=\u00a00. When it moves, all five solutions move.'],
  [TIMES.back, 'Now t is back where it began, so the equation is the same as before. But red and gold have changed places.'],
  [TIMES.sign, 'The formula for quadratic equations has a square root in it. One turn of a loop can change its sign, and that swaps its two solutions.'],
  [TIMES.four, 'Now a longer dance: loop A, loop B, then A backwards and B backwards.'],
  [TIMES.home, 'After that, a root of any order, taken of an expression without roots, is back at its old value. Three dancers are not back.'],
  [TIMES.nest, 'Roots inside roots need loops inside loops. But with five dancers, some dance always leaves them shuffled. So no formula with +, −, ×, ÷ and roots solves every quintic.'],
  [TIMES.names, 'Ruffini and Abel proved this first. Galois found which equations roots can solve. This proof is Vladimir Arnold’s, from 1963.'],
  [TIMES.over, INVITE],
];

export const LABEL = 'A candlelit ballroom at dusk. Five dancers in wide silk gowns, red, gold, green, blue and violet, stand for the five solutions of an equation, and their steps draw a rosette in chalk on the dark floor. '
  + 'A candle on a small round table stands for the number t in the equation. Arrow keys turn the view, and Enter swaps the nearest dancer with the one in the middle. Buttons below the picture choose the number of dancers and their dances, and wipe the floor.';

export const NAMES = ['red', 'gold', 'green', 'blue', 'violet'];
const list = (names: string[]) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
const POWER: Record<number, string> = { 2: '²', 3: '³', 4: '⁴', 5: '⁵' };

const signed = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
export const equation = (n: number, t: { re: number; im: number }) => {
  const zero = Math.hypot(t.re, t.im) < 0.005;
  return `x${POWER[n]} − x + t = 0, t = ${zero ? '0' : `${signed(t.re)} ${t.im < 0 ? '−' : '+'} ${Math.abs(t.im).toFixed(2)}i`}`;
};
/** Who stands where somebody else began */
export function standing(order: number[] | null): string {
  if (!order) return 'The dancers follow t';
  const away = order.flatMap((j, i) => (j === i ? [] : [i]));
  if (!away.length) return 'Everyone is where they began';
  if (away.length === 2) return `${capital(list(away.map((i) => NAMES[i])))} have changed places`;
  return `${WORDS[away.length]} dancers stand where another began`;
}
/** What a dance has done, compared with the moment before it */
export function outcome(before: number[], after: number[]): string {
  const moved = after.flatMap((j, i) => (j === before[i] ? [] : [i]));
  if (!moved.length) return 'every dancer is back where they were before';
  const names = list(moved.map((i) => NAMES[i]));
  return moved.length === 2 ? `${names} have changed places` : `${names} have moved round`;
}
const AGAIN = 't is back at 0, so the equation is the same as before.';
export const SAID = {
  swap: (what: string) => `${capital(what)}. ${AGAIN}`,
  hand: (what: string) => `The candle went home by the straight way: ${what}. ${AGAIN}`,
  candle: 'Lead the candle round a gold star on the table and let go. Round one star, two dancers change places.',
  dancer: (name: string) => `You lead the ${name} dancer. The equation must keep that solution, so t and the other dancers have to follow.`,
  wiped: 'The floor is clean. The dancers stay where they are.',
  count: (n: number) => ({
    2: 'Two dancers, a quadratic equation. Its formula has one square root. Nest the loops once, and both always come home.',
    3: 'Three dancers, a cubic equation. Its formula has a square root inside a cube root. Nest the loops twice, and all always come home.',
    4: 'Four dancers, a quartic equation. Nest the loops three times, and all always come home. There is a formula for these too.',
    5: 'Five dancers, a quintic equation. However deep you nest the loops, some dance still moves somebody.',
  } as Record<number, string>)[n],
  begin: ['', 'Loop A, loop B, A backwards, B backwards.', 'Sixteen loops: two dances of four, then both of them backwards.', 'Sixty-four loops, nested three deep and danced fast.'],
  nested: (n: number, depth: number, what: string, enough: boolean) => enough
    ? `${capital(what)}. With ${WORDS[n].toLowerCase()} dancers this is so after every dance nested ${depth === 1 ? 'once' : depth === 2 ? 'twice' : 'three times'}.`
    : `${capital(what)}. Yet formulas with roots nested ${depth === 1 ? 'one deep' : depth === 2 ? 'two deep' : 'three deep'} are back at their old value.`,
};
