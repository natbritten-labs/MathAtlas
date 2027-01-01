import { PAIRS, PRIMES } from '@/lib/langlands/reflection';

/** When each part of the opening begins, in seconds */
export const TIMES = { rise: 6.5, multiply: 13.5, tremble: 20.5, match: 28, fly: 34, story: 41, over: 48 };

const INVITE = 'Tap a tower to compare its two numbers, or the water to stir it. Drag to travel along the shore.';
export const OPENING: [number, string][] = [
  [0.5, 'Each tower in this city belongs to a prime number: 2, 3, 5, 7 and so on. How tall it is comes from counting.'],
  [TIMES.rise, 'Count the solutions of y² + y = x³ − x² on a clock with 7 hours. There are 9. The number is always near the prime, and fewer solutions make a taller tower.'],
  [TIMES.multiply, 'The water shows no reflection of the city. Now forget the equation, and multiply brackets: q(1\u00a0−\u00a0q)²(1\u00a0−\u00a0q¹¹)²(1\u00a0−\u00a0q²)²(1\u00a0−\u00a0q²²)² and so on.'],
  [TIMES.tremble, 'After multiplying, a number stands in front of q⁷. It sets how deep the tower under 7 hangs. Depths tremble while brackets are missing, then stand still.'],
  [TIMES.match, 'The city below was made without the equation. Yet at every prime it is exactly as deep as the tower above is tall.'],
  [TIMES.fly, `Here are the primes up to 10,000, and all ${PRIMES.length.toLocaleString('en-GB')} pairs agree. That they always agree, for every prime, is called modularity.`],
  [TIMES.story, 'Equations like this are called elliptic curves. Wiles and Taylor proved modularity for many of them in 1995. Breuil, Conrad, Diamond and Taylor proved it for all with whole-number coefficients in 2001.'],
  [TIMES.over, 'In 1967 Robert Langlands had written to André Weil, proposing many more hidden matches like this. Large parts of the Langlands program are still open. Tap a tower, or drag along the shore.'],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'The towers come from counting solutions of an equation. The city in the water comes from multiplying brackets, and it is no reflection. They agree at every prime. Tap a tower.';

export const WHOLE = INVITE;
export const RIPPLE = 'The water mirrors only the sky. The city under it was worked out separately, from the product.';
export const SPOILT = 'One number in the equation has changed, so the solutions are counted again. The product is still the old one, and the two cities no longer match.';
export const MENDED = 'The old equation is back, and the cities match again.';
export const MULTIPLYING = 'Now the product starts again from a single q, and the brackets come in one after the other.';
export const SLIDING = 'With only some of the brackets in, the first towers below are final. Those further on can still change.';
export const COMPLETE = 'All the brackets that matter up to 10,000 are in. Every depth is final.';
export const ABOUT_PAIR = [
  'The first equation and its product. The curve of this equation has a singular point on the clock with 11 hours, and the cities match there too.',
  'Another equation, with a product of its own. Its two cities were worked out separately as well, and they match at every prime.',
  'For this equation about half of the towers have exactly the middle height. There the number of solutions equals the prime, and the product has a zero.',
];

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = (n: number) => SMALL[n] ?? n.toLocaleString('en-GB');
export const signed = (n: number) => (n < 0 ? `−${Math.abs(n).toLocaleString('en-GB')}` : n.toLocaleString('en-GB'));
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const power = (p: number) => `q${String(p).replace(/\d/g, (d) => RAISED[+d])}`;

const against = (p: number, found: number) => (found === p ? `exactly ${p.toLocaleString('en-GB')}` : `${count(Math.abs(found - p))} ${found > p ? 'more' : 'fewer'} than ${p.toLocaleString('en-GB')}`);
export const countedWords = (p: number, found: number) => `${p.toLocaleString('en-GB')} hours: ${found.toLocaleString('en-GB')} solutions`;

/** Both numbers of one tower, and how they belong together */
export function towerWords(which: number, spoilt: boolean, p: number, found: number, front: number, final: boolean): string {
  const first = `On a clock with ${p.toLocaleString('en-GB')} hours the equation has ${found.toLocaleString('en-GB')} solutions, ${against(p, found)}.`;
  if (!final) return `${first} The number in front of ${power(p)} can still change, because some of its brackets are missing.`;
  const second = `The product has ${signed(front)} in front of ${power(p)}.`;
  const sum = `${found.toLocaleString('en-GB')} ${front < 0 ? '−' : '+'} ${Math.abs(front).toLocaleString('en-GB')} = ${(found + front).toLocaleString('en-GB')}`;
  if (found + front !== p) return `${first} ${second} For a match the two would have to add up to ${p.toLocaleString('en-GB')}, but ${sum}.`;
  if (spoilt) return `${first} ${second} Here the changed equation happens to have as many solutions as the old one.`;
  const bad = PAIRS[which].bad.includes(p) ? ' On this clock the curve has a singular point, and the two still agree.' : '';
  return `${first} ${second} Together they always make the prime: ${sum}.${bad}`;
}

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The city above', 'For each prime p the computer counts every pair x, y that solves the equation on a clock with p hours. The count differs from p by at most twice the square root of p, which Helmut Hasse proved in the 1930s. A tower stands at a middle height, plus or minus a part that shows p minus the count, measured against that greatest possible difference.'],
  ['The city below', 'It is worked out from the product of brackets alone. The number in front of qᵖ is measured against the same greatest possible difference, and sets how deep the tower hangs. Brackets beyond the p-th cannot change it. Unfinished numbers can be enormous, so a trembling tower is never drawn longer or shorter than a limit.'],
  ['No mirror', 'The picture never reflects the upper city. Above and below are drawn from two separate lists of numbers. The water does mirror the sky, once it is clear.'],
  ['What is scenery', 'The widths and styles of the towers, the bridges, and the quay with its lamps are made up, and each pair of towers shares one style so that the numbers can be compared. Only the heights and depths mean something.'],
  ['The theorem', 'An equation like this one is an elliptic curve. The lessons write a(p) = p + 1 − points and also count one point at infinity, which comes to the same number. The product is a modular form. That every elliptic curve with rational coefficients has such a partner was conjectured in stages by Taniyama, Shimura and Weil. Wiles, with Taylor, proved it in 1995 for semistable curves. Breuil, Conrad, Diamond and Taylor proved it for all of them in 2001. Most partners are not as simple as a product of brackets. The three here are.'],
  ['The Langlands program', 'In January 1967 Robert Langlands wrote a letter to André Weil proposing connections of this kind far beyond curves, between the symmetries of equations and functions called automorphic forms. Some parts are proved, some proofs are posted but not yet refereed, and large parts are open. This is the state at the end of 2026, as told in the lesson The Frontier.'],
  ['A changed equation', 'The equation with one number changed is an elliptic curve too, so by the theorem it has a partner of its own. It is a different one from the product shown here.'],
];
