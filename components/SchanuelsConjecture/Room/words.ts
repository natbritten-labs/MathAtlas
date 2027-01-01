import { AS_OF_TEXT } from '@/lib/schanuel/status';

/** When each part of the opening begins, in seconds */
export const TIMES = { back: 5.5, wind: 10.5, over: 18.2, dive: 19.6, again: 26, one: 32, dark: 37.6, minus: 41.2, rest: 44.2, end: 48 };

const INVITE = 'Tap a star to see where it goes. Drag to move, pinch or press plus to go closer.';
export const OPENING: [number, string][] = [
  [0.5, 'Each star in this sky is a number that solves an equation made of whole numbers, such as x² = 2.'],
  [TIMES.back, 'They are called the algebraic numbers. The simpler its equation, the brighter a star shines.'],
  [TIMES.wind, 'Now the exponential takes hold of the sky and winds it round the centre. Every star z travels to the place eᶻ.'],
  [TIMES.over, 'A second sky now lies over the first. Here a travelled star seems to sit exactly on an old one. Go closer, and they part.'],
  [TIMES.again, 'Here is another close pair, and they miss each other as well. The same thing happens wherever you look.'],
  [TIMES.one, 'Only one star ever lands on a star: 0 travels to 1. Ferdinand Lindemann proved in 1882 that there is no other.'],
  [TIMES.dark, 'The point iπ goes to −1, which is a star. So iπ cannot be a star, and its place is dark. That is why ruler and compass cannot square the circle.'],
  [TIMES.rest, 'Schanuel’s conjecture goes much further. Apart from what the familiar rules force, it says, the exponential makes no exact coincidences at all.'],
  [51.5, `A computer-checked proof in Lean came out in December 2026. It has been checked again independently, but is not yet refereed. ${INVITE}`],
];
export const REPLIES = [INVITE];
export const WHOLE = INVITE;
/** For a picture that does not move */
export const STILL = 'Golden stars are numbers that solve equations made of whole numbers. The exponential carries each to a second sky, rose and violet. Only 0 lands on a golden star.';
export const WAITING = 'The stars are still being worked out.';

const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** x⁴ − 2x² − 1 = 0, or x² = 2 when only two parts are left */
export function equationText(c: readonly number[]): string {
  const part = (v: number, k: number, first: boolean) => {
    const size = Math.abs(v);
    const power = k === 0 ? '' : k === 1 ? 'x' : `x${RAISED[k]}`;
    return `${v < 0 ? (first ? '−' : ' − ') : first ? '' : ' + '}${size === 1 && k ? '' : size}${power}`;
  };
  const n = c.length - 1;
  const inner = c.slice(1, n).some((v) => v);
  if (!inner && c[0] <= 0) return `${part(c[n], n, true)} = ${-c[0]}`;
  let out = '';
  for (let k = n; k >= 0; k--) if (c[k]) out += part(c[k], k, !out);
  return `${out} = 0`;
}

/** Three figures that count */
const figures = (v: number) => {
  const size = Math.abs(v);
  if (size >= 1000) return Math.round(size).toLocaleString('en-GB');
  const places = size === 0 ? 0 : Math.min(8, Math.max(0, 2 - Math.floor(Math.log10(size))));
  const s = size.toFixed(places);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
};
export function placeText(x: number, y: number): string {
  const [a, b] = [Math.abs(x) < 1e-9 ? 0 : x, Math.abs(y) < 1e-9 ? 0 : y];
  const imaginary = `${figures(b) === '1' ? '' : figures(b)}i`;
  if (!b) return `${a < 0 ? '−' : ''}${figures(a)}`;
  if (!a) return `${b < 0 ? '−' : ''}${imaginary}`;
  return `${a < 0 ? '−' : ''}${figures(a)} ${b < 0 ? '−' : '+'} ${imaginary}`;
}
export function gapText(gap: number): string {
  if (gap >= 1e-7) return gap.toFixed(Math.max(2, 1 - Math.floor(Math.log10(gap)))).replace(/0+$/, '');
  return 'less than a ten-millionth';
}

export const LANDS = 'This star is 0. It travels to 1 and lands exactly on the star there. No other star in either sky does that.';
/** Keep an equation or a number on one line */
const whole = (s: string) => s.replaceAll(' ', '\u00a0');
export function starWords(z: string, equation: string, to: string, gap: number): string {
  return `The star ${whole(z)} solves ${whole(equation)}. The exponential carries it to ${whole(to)}, where it misses the nearest golden star by ${gapText(gap)}.`;
}
export function missWords(equation: string, other: string, gap: number): string {
  return `The travelled star came from a solution of ${whole(equation)}. The golden one solves ${whole(other)}. They miss by ${gapText(gap)}.`;
}
export const EMPTY = 'No star is drawn here, but with longer equations there would be stars as close to this place as you like.';
export const ABOUT_E = 'No golden star is at e, however far you dive. Charles Hermite proved it in 1873. The travelled star in the middle is the one that came from 1.';
export const ABOUT_PI = 'No golden star is at π, however far you dive. Ferdinand Lindemann proved it in 1882. Stars closer to π need longer equations.';
export const degreeWords = (d: number, stars: number) => {
  const all = stars.toLocaleString('en-GB');
  if (!d) return `All ${all} stars are back, and where they travel to.`;
  if (d === 1) return `Only the ${all} fractions are left. They lie on one line, and so do the places they travel to.`;
  return `Only the ${all} stars whose simplest equation has highest power ${d === 5 ? 'five or six' : ['', '', 'two', 'three', 'four'][d]} are left, and where they travel to.`;
};
export const WINDING = 'At the start of the slider every star is in its own place z. At the end each one has reached eᶻ.';

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['The golden sky', 'The computer took all equations up to certain sizes of their whole numbers, solved them, and drew every solution once, under its simplest equation. Across is the real part of a number, and up is its imaginary part. There are infinitely many algebraic numbers, and they come close to every place. Only the simplest are drawn.'],
  ['Brightness and colour', 'Both are a choice. A star is brighter when the numbers in its equation are smaller and its highest power is lower. Stars on the real line are dimmed, since so many crowd there, and travelled stars that began far from it get some extra light. The faint clouds show where many stars are drawn. The dark round a simple number is real: it keeps simple neighbours away.'],
  ['The winding', 'At a moment t between 0 and 1, the star z is at t + (eᵗᶻ − 1)/t. This starts at z and ends exactly at eᶻ. The sheets are lifted apart on the way so that you can see them, and end up flat. Rose stars started above the real line, and violet ones below it.'],
  ['Why they never meet', 'The picture cannot prove it. It follows from a theorem of 1882 by Lindemann, who extended Charles Hermite’s method: if z is algebraic and not 0, then eᶻ is not algebraic. Every star of the first sky is algebraic, so only 0 can land on one.'],
  ['The point iπ', 'By Euler’s identity iπ goes to −1, which is algebraic. So iπ is not algebraic, and neither is π. Ruler and compass can only make algebraic lengths, so they cannot make a square with the same area as a given circle.'],
  ['Going down to e or π', 'For these dives the computer looks for the simplest equations up to the fourth power with a solution close to the number. They are not all the stars there, and the travelled sky is not drawn that deep.'],
  ['The conjecture', `Stephen Schanuel proposed it in the 1960s. It takes some numbers with no simple relation between them, adds their exponentials, and says that at least half of the numbers in the whole list are free of each other. The theorem about these two skies is the case of a single algebraic number. OpenAI released a paper and a Lean proof on December 12, 2026. Andrew Sutherland of MIT ran it again with several independent checkers, and every check passes. It has not been refereed yet. This is the state on ${AS_OF_TEXT}.`],
];
