import { CHECKED_EVEN } from '@/lib/goldbach/records';

/** When each part of the opening begins, in seconds */
export const TIMES = { primes: 7.2, head: 13.2, fly: 20.6, bands: 29.4, edge: 36.6, over: 44.2 };

/** The comet is every even number from 4 to this. A phone gets fewer. */
export const LIMIT = { large: 1_000_000, small: 400_000 };
export const isSmall = () => Math.min(window.innerWidth, window.innerHeight) < 560;

export const said = (n: number | bigint) => n.toLocaleString('en');

/** 4 × 10¹⁸, from the record in lib/goldbach/records.ts */
const POWERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const checked = `${CHECKED_EVEN[0]}\u00a0×\u00a010${[...String(CHECKED_EVEN.length - 1)].map((d) => POWERS[Number(d)]).join('')}`;

export const INVITE = 'Tap a grain to split its number into two primes. Drag to travel along the tail.';
export const THREE = 'Every odd number above 5 is a sum of three primes. Harald Helfgott proved that in 2013. For even numbers and two primes there is still no proof.';
export const FLOOR = `No grain lies on the water: every even number here has at least one way. Computers have checked all of them up to ${checked}.`;

const opening = (limit: number): [number, string][] => [
  [0.6, 'Goldbach’s conjecture says that every even number above 2 is the sum of two primes. For example, 10 = 3 + 7.'],
  [TIMES.primes, 'A prime is a whole number above 1 that only 1 and itself divide. The first ones are 2, 3, 5, 7 and 11.'],
  [TIMES.head, 'Each grain is an even number. 10 is 3 + 7 and also 5 + 5. That makes two ways, so its grain floats at height 2 above the lake.'],
  [TIMES.fly, `Now fly past every even number up to ${said(limit)}. Larger numbers have more ways, so the tail rises. It is known as Goldbach’s comet.`],
  [TIMES.bands, 'The tail has bands. The gold and red grains are multiples of 3. They have about twice as many ways as the blue ones.'],
  [TIMES.edge, `A grain on the water would have no ways, and the conjecture would be false. There is none up to ${checked}. Beyond that, nobody has a proof.`],
  [TIMES.over, INVITE],
];
export const OPENINGS = { large: opening(LIMIT.large), small: opening(LIMIT.small) };
