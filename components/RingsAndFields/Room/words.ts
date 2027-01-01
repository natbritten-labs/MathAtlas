import { bare, below, inverse, isPrime, sources, stuck, undo, type Rule } from '@/lib/rings-and-fields/threads';

/** When each part of the opening begins, in seconds */
export const TIMES = { add: 6.8, times: 12.2, bare: 17.4, prime: 23, every: 28.2, over: 33.6, names: 38.8, rest: 44.8 };

export const INVITE = 'Tap a thread to read its sum, or choose another number to multiply by. Drag to look round.';
/** For a picture that does not move */
export const STILL = 'Each thread joins a number on the upper ring to four times that number on the lower one. Every lower peg holds one thread, so threads lead back too.';
export const OPENING: [number, string][] = [
  [0.5, 'On a clock, five hours after nine is two. The numbers go round in a ring. Here each thread leads from a number to that number plus five.'],
  [TIMES.add, 'This ring has 358 numbers. Adding the same number to them all twists the threads, and twisting back undoes it.'],
  [TIMES.times, 'Now multiply every number by two. The threads fold, and seen from above their edge draws a heart.'],
  [TIMES.bare, 'Every other lower peg is bare, and the rest hold two threads. We cannot tell which one to follow back, so here we cannot divide by two.'],
  [TIMES.prime, 'Add one more peg to each ring. Now there are 359, a prime number, and every lower peg holds exactly one thread.'],
  [TIMES.every, 'Multiply by three, by four, by five. With a prime number of pegs, every peg below still holds just one.'],
  [TIMES.over, 'So any of these can be turned over. Read upside down, the same threads divide.'],
  [TIMES.names, 'Numbers that you can add, subtract and multiply form a ring. If you can also divide by all of them except nought, it is a field.'],
  [TIMES.rest, INVITE],
];
export const REPLIES = [INVITE];
export const LABEL = 'A tall plaster room in low afternoon sun. Two bronze rings, one above the other, carry the same number of pegs, numbered from nought like a clock. '
  + 'A silk thread runs from every number on the upper ring to four times that number on the lower one, counted round the ring. The threads make folded, see-through sheets of green, blue and gold, and their shadow lies on the floor. '
  + 'Left and right arrow keys turn the sculpture, and up and down tilt the view. Enter lights the next thread and reads its sum. '
  + 'Buttons and sliders set the number of pegs, what to multiply by and what to add. Others turn the sculpture over, which shows division where there is one, and look from above.';

const many = (v: number) => v.toLocaleString('en');
/** What the rule does to a number, for a button or a heading */
const ruleWords = ({ k, c }: Rule) => {
  if (k === 1) return c === 0 ? 'Every number stays as it is' : `Add ${c}`;
  return `Multiply by ${k}${c === 0 ? '' : `, then add ${c}`}`;
};

/** The two lines at the foot */
export function figures(rule: Rule, turned: boolean): [string, string] {
  const back = undo(rule), none = bare(rule);
  const lower = turned ? '' : none === 0 ? 'No lower peg is bare' : `${many(none)} of ${many(rule.n)} lower pegs are bare`;
  if (turned && back) {
    const undoes = rule.k === 1 ? `Take away ${rule.c}` : rule.c === 0 ? `Divide by ${rule.k}` : `Take away ${rule.c}, then divide by ${rule.k}`;
    return [`Upside down: ${undoes.charAt(0).toLowerCase()}${undoes.slice(1)}`, rule.k === 1 ? 'No lower peg is bare' : `On ${rule.n} pegs that is the same as: ${ruleWords(back).replace(/^M/, 'm')}`];
  }
  return [`${ruleWords(rule)}, on ${many(rule.n)} pegs`, lower];
}

/** The sum for one thread, and how the answer comes back on to the ring */
export function sum(rule: Rule, x: number): string {
  const { n, k, c } = rule, all = k * x + c, y = below(rule, x);
  const left = k === 1 ? `${x} + ${c}` : c === 0 ? `${x} × ${k}` : `${x} × ${k} + ${c}`;
  if (all < n) return `${left} = ${many(all)}.`;
  const times = Math.floor(all / n), round = times === 1 ? `${n}` : `${times} × ${n}`;
  return `${left} = ${many(all)}. ${y === 0 ? `That is exactly ${round}, so the thread goes to peg 0.` : `That is ${y} more than ${round}, so the thread goes to peg ${y}.`}`;
}
/** The same thread, read upside down */
export function sumBack(rule: Rule, x: number): string {
  const { n, k, c } = rule, y = below(rule, x), all = k * x + c;
  const does = k === 1 ? `${y} take away ${c}` : c === 0 ? `${y} divided by ${k}` : `${y} take away ${c}, divided by ${k},`;
  const check = k === 1 ? `${x} + ${c} = ${all}` : `${x} × ${k}${c ? ` + ${c}` : ''} = ${many(all)}`;
  return `${does} is ${x}, because ${check}${all < n ? '' : `, and that is peg ${y}`}.`;
}
export function pegWords(rule: Rule, y: number): string {
  const from = sources(rule, y);
  if (!from.length) return `Peg ${y} is bare. No number leads here.`;
  if (from.length === 1) return `One thread ends at peg ${y}. It comes from ${from[0]}.`;
  if (from.length === rule.n) return 'Every thread ends here. Nothing is left to tell them apart.';
  const list = from.length <= 4 ? `They come from ${from.slice(0, -1).join(', ')} and ${from[from.length - 1]}.` : `The first two come from ${from[0]} and ${from[1]}.`;
  return `${many(from.length)} threads end at peg ${y}. ${list}`;
}

export function turnedWords(rule: Rule): string {
  const { n, k, c } = rule;
  if (k === 1) return c === 0 ? 'Turned over, it still leaves every number as it is.' : `Turned over, it takes ${c} away again.`;
  const back = inverse(k, n)!;
  return `Turned over, it divides by ${k}. That is the same as multiplying by ${back}, because ${k} × ${back} = ${many(k * back)}, and that is peg 1.`;
}
/** Two numbers whose threads end at the same peg */
export function pair(rule: Rule): number[] {
  for (let y = 0; y < rule.n; y++) { const from = sources(rule, y); if (from.length > 1) return from.slice(0, 2); }
  return [];
}
export function refused(rule: Rule): string {
  const [a, b] = pair(rule);
  return `This cannot be undone. The threads from ${a} and ${b} both end at peg ${below(rule, a)}, so we cannot tell which one to follow back.`;
}
export function sizeWords(n: number): string {
  if (isPrime(n)) return `${n} is a prime number. Every multiplier except 0 leaves one thread on each lower peg, so this is a field.`;
  const k = stuck(n)!;
  return `${n} is not a prime number. Multiplying by ${k} leaves lower pegs bare, so this is a ring but not a field.`;
}
export function changed(rule: Rule): string {
  const { n, k, c } = rule;
  if (k === 0) return `Any number times 0 is 0, so every thread runs to ${c === 0 ? 'peg 0' : `peg ${c}`}. This cannot be undone.`;
  if (k === 1) return c === 0 ? 'Each thread runs straight down. Every number stays as it is.' : `Adding ${c} twists the threads. Adding never leaves a peg bare.`;
  const none = bare(rule);
  if (none) return `Multiplying by ${k} leaves ${many(none)} lower pegs bare. The others hold ${n / (n - none)} threads each.`;
  return `Multiplying by ${k} leaves one thread on every lower peg.${k <= 12 && n > 48 ? ` Seen from above, the edge has ${k === 2 ? 'one point' : `${k - 1} points`}.` : ''}`;
}
export const ABOVE = (k: number) => (k > 1 && k <= 12 ? `From above, the edge of the threads is a curve with ${k === 2 ? 'one point. It is called a cardioid, from the Greek for heart' : k === 3 ? 'two points. It is called a nephroid, from the Greek for kidney' : `${k - 1} points`}.` : 'The sculpture from above.');

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['What you see', 'The upper ring and the lower ring carry the same numbers, from 0 up to one less than the number of pegs, like a clock with 0 in the place of 12. One thread leaves each upper peg. It ends at the answer, counted round the ring, and is calculated in exact whole numbers.'],
  ['Ring and field', 'In a ring you can add, subtract and multiply, by the usual rules. In a field you can also divide by everything except 0, multiplication can be done in either order, and 1 is not the same as 0. The bronze rings are only a way to draw the numbers. The word ring means the numbers together with their adding and multiplying.'],
  ['When it can be undone', 'Multiplying by k can be undone when k and the number of pegs share no factor except 1. Then each lower peg holds one thread. Otherwise, if the largest number that divides both is g, the pegs that are not bare hold g threads each. A prime number shares no factor with the smaller numbers above 0, so it makes a field.'],
  ['Turned over', 'The sculpture turns as one solid thing about a line through peg 0, and no thread moves. That is why its numbers then run the other way round. They are always drawn on the upper side so that you can read them.'],
  ['On the way', 'Between two whole multipliers the threads glide the short way round to their new pegs. That is only for show. The forms in between are not multiplications.'],
  ['The curve', 'Seen from straight above, and from far away, the threads for k touch a curve with k − 1 points, called an epicycloid. With infinitely many threads the curve would be exact. All the places where neighbouring threads cross in that view lie at one height, a little way below the upper ring.'],
  ['Other rings and fields', 'These rings are the whole numbers counted round n, written Z mod n. There are many others. The whole numbers, and polynomials, form rings. The fractions and the real numbers are fields. There are fields with 4, 8 and 9 elements too, but they are not clocks: on a ring of 4 pegs, doubling leaves two bare.'],
  ['The light', 'The shadows are worked out from the same threads. The threads are drawn thicker than such fine silk would be, and the colours only mark where round the ring a thread begins.'],
];
