import { factorNumber } from '@/lib/abc/factor';
import { blocks, type Gap } from '@/lib/twin-primes/screens';
import { formatDate, LOWEST_CLAIM, STATUS_DATE } from '@/lib/twin-primes/status';

/** When each part of the opening begins, in seconds */
export const TIMES = { first: 7.2, more: 13.2, left: 19, twins: 24.2, run: 30, state: 37.6, claims: 42.4, over: 47.6 };

export const INVITE = 'Tap a tile or a beam to hear about its number. Slide the screens in and out, or go on to the next pair. Drag to look round.';

export const OPENING: [number, string][] = [
  [0.6, 'A prime is a whole number above 1 that no smaller number divides, except 1. Here are the numbers from 2 on, in full sun.'],
  [TIMES.first, 'A carved screen slides in above them. It shades every second number, because 2 divides them. Only 2 itself keeps its window.'],
  [TIMES.more, 'Now the screens for 3, 5 and 7. Each shades every number it divides, and leaves its own number lit.'],
  [TIMES.left, 'Light still falls where no smaller number divides. Up to 120, those are exactly the primes.'],
  [TIMES.twins, 'Some primes are only two apart: 11 and 13, 17 and 19, 29 and 31. They are called twin primes, and here they glow gold.'],
  [TIMES.run, 'Larger numbers need more screens. Primes become rarer and twins rarer still, yet another pair keeps turning up.'],
  [TIMES.state, 'Nobody has proved that the pairs never end. It is proved that infinitely many pairs of primes are at most 246 apart.'],
  [TIMES.claims, `Smaller bounds, down to ${LOWEST_CLAIM.bound}, were claimed in 2026. By ${formatDate(STATUS_DATE)} none had been refereed or checked in full.`],
  [TIMES.over, INVITE],
];

const written = (n: number) => n.toLocaleString('en-GB');
const NAMES: Record<Gap, string> = { 2: 'twin primes', 4: 'cousin primes', 6: 'primes six apart' };
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** What to say about one tile. `inPlace` holds every prime whose screen hangs there now. */
export function aboutNumber(n: number, inPlace: readonly number[], gap: Gap, isPrime: (n: number) => boolean): string {
  const by = inPlace.filter((p) => blocks(p, n));
  const shade = by.length ? `The screen${by.length > 1 ? 's' : ''} for ${list(by.map(written))} shade${by.length > 1 ? '' : 's'} it.` : 'No screen in place shades it.';
  if (isPrime(n)) {
    const near = [n - gap, n + gap].filter((m) => m > 1 && isPrime(m));
    const beside = near.length ? ` ${near.length > 1 ? 'Both' : ''} ${list(near.map(written))} ${near.length > 1 ? 'are' : 'is'} prime too, ${gap === 2 ? 'two' : gap === 4 ? 'four' : 'six'} away.`.replace('  ', ' ') : '';
    return `${written(n)} is prime. ${shade}${beside}`;
  }
  const factors = factorNumber(n).flatMap(([p, k]) => Array<string>(k).fill(written(p)));
  return `${written(n)} = ${factors.join(' × ')}, so it is not prime. ${shade}`;
}

export const aboutPair = (p: number, gap: Gap) => (gap === 2 && p > 3
  ? `${written(p)} and ${written(p + 2)} are twins. Between them is ${written(p + 1)}, which is 6 × ${written((p + 1) / 6)}.`
  : `${written(p)} and ${written(p + gap)} are both prime, ${gap === 2 ? 'two' : gap === 4 ? 'four' : 'six'} apart.`);

export const aboutScreen = (p: number, top: number) => (p
  ? `This is the screen for ${p}. It is shut in front of every multiple of ${p}, except ${p} itself. Each carved flower has ${p} petals.`
  : `This frame stands for all the finer screens, for the primes from 17 to ${written(top)}. They are drawn here as one.`);

export function aboutSlide(p: number, out: boolean): string {
  if (!p) return out ? 'The finer screens are out. Some numbers with only large prime factors are lit now, though they are not prime.' : 'The finer screens are back in place.';
  return out
    ? `The screen for ${p} slides away. Multiples of ${p} are lit again, unless another screen shades them.`
    : `The screen for ${p} slides in. It shades every multiple of ${p}, except ${p} itself.`;
}

export const ABOUT_GAP: Record<Gap, string> = {
  2: 'Twin primes: two apart. After 3 and 5, every pair stands on either side of a multiple of 6, so it is centred under an arch.',
  4: 'Cousin primes: four apart. They turn up about as often as twins.',
  6: 'Primes six apart. They turn up about twice as often as twins. There may be another prime between them.',
};

/** The two lines at the foot of the picture */
export const tally = (p: number, gap: Gap, count: number, expected: number): [string, string] => [
  `${written(p)} and ${written(p + gap)}`,
  `Pairs of ${NAMES[gap]} up to here: ${written(count)}. Hardy\u2060–\u2060Littlewood estimate: ${written(Math.round(expected))}.`,
];

export const FURTHEST = (top: number) => `This gallery is counted out as far as ${written(top)}. The numbers go on.`;
