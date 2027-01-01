import { factor } from '@/lib/abc/factor';
import type { Rock } from '@/lib/abc/tide';
import { formatFactors, superscript } from '@/lib/abc/triple';

/** When each part of the opening begins, in seconds */
export const TIMES = { product: 7, dive: 13, height: 19.5, rise: 25.5, tide: 31.5, last: 39, fall: 44, end: 47.5 };

const INVITE = 'Move the slider to raise the sea. Tap a rock to see its sum, and drag to travel.';
export const OPENING: [number, string][] = [
  [0.5, 'The abc conjecture is about adding. Take two whole numbers that share no factor, such as 1 and 8, and add them. 1 + 8 = 9.'],
  [TIMES.product, 'Only two primes divide these numbers, 2 and 3. Multiply them, each once, and you get 6. That is less than the sum, 9, which is rare.'],
  [TIMES.dive, 'Most sums are like 4 + 5 = 9. The primes here are 2, 3 and 5. Multiplied together they make 30, which is more than the sum.'],
  [TIMES.height, 'So let every sum be a rock. The larger the sum is compared with its product of primes, the taller the rock. Where the two are equal is sea level.'],
  [TIMES.rise, 'Ordinary sums stay under water. Only the rare ones stand in the air, and the sums grow larger towards the horizon. It is proved that there are infinitely many of them.'],
  [TIMES.tide, 'Now the sea rises. However small the rise, the abc conjecture says, only finitely many rocks stay dry, out of all there are.'],
  [TIMES.last, 'One is left of those drawn here: 2 + 3¹⁰ × 109 = 23⁵. Eric Reyssat found it in 1987, and nobody knows a taller one.'],
  [TIMES.fall, 'Two proofs came out in December 2026. A computer has checked every step, and an independent check agrees. Mathematicians have not yet refereed them.'],
  [51.5, INVITE],
];
export const REPLIES = [INVITE];
/** For a picture that does not move */
export const STILL = 'Each rock is a sum of two whole numbers. It stands above water when the sum is larger than the product of its different primes. Tap a rock, or raise the sea.';
export const WHOLE = INVITE;

export const count = (n: bigint | number) => n.toLocaleString('en-GB');
const signs = (text: string) => text.replace(/·/g, ' × ');
const inPrimes = (n: bigint) => { const f = factor(n); return f.complete ? signs(formatFactors(f.factors)) : short(n); };
/** A number too long to read */
const short = (n: bigint) => { const s = String(n); return `about ${s[0]}.${s.slice(1, 4)} × 10${superscript(s.length - 1)}`; };
const plain = (n: bigint) => (n < BigInt(10) ** BigInt(12) ? count(n) : null);

/** The sum of a rock as powers of primes, for the tag beside it */
export const tagOf = ({ a, b, c }: Rock) => `${inPrimes(a)} + ${inPrimes(b)} = ${inPrimes(c)}`;
/** The same sum in figures, when they are short enough to read */
export function figuresOf({ a, b, c }: Rock): string {
  const [x, y, z] = [a, b, c].map(plain);
  return x && y && z ? `${x} + ${y} = ${z}` : `The sum has ${String(c).length} digits`;
}

const primesOf = (rock: Rock) => [rock.a, rock.b, rock.c].flatMap((n) => factor(n).factors.map(({ p }) => p)).sort((p, q) => (p < q ? -1 : 1));
const two = (n: number) => n.toFixed(2);

/** What a tapped rock tells */
export function rockSaid(rock: Rock, sea: number, kind: 'drawn' | 'own'): string {
  const primes = primesOf(rock);
  const product = `${primes.map((p) => count(p)).join(' ×\u00a0')}${primes.length > 1 ? `${plain(rock.rad) ? ` =\u00a0${plain(rock.rad)}` : `, ${short(rock.rad)}`}` : ''}`;
  const first = `Its different primes multiplied: ${product}.`;
  if (rock.rad === rock.c) return `${first} That equals the sum, so this rock just reaches sea level at 1. No other sum does.`;
  const than = rock.rad < rock.c ? 'less than the sum' : 'more than the sum';
  const quality = `That is ${than}. Raised to the power ${two(rock.quality)} it gives about the sum, and that power is the quality, the height of the rock.`;
  const now = rock.quality > 1 && rock.quality <= sea ? ' The sea covers it now.' : '';
  return `${first} ${quality}${kind === 'own' && rock.quality > 1 ? ' You have found one of the rare ones.' : ''}${now}`;
}

export const SHARED = (n: bigint) => `Both numbers can be divided by ${count(n)}. The conjecture is only about pairs with no common factor, so try another pair.`;
export const TOO_HARD = 'These numbers are too hard to factorise here. Try smaller ones.';
export const NEEDS = 'Type two whole numbers, each at least 1 and at most twelve digits long.';
export const DIVING = 'Down here are ordinary sums. Each rock is as tall as its quality, and none of them reaches 1. This is only a sample, because there are countless more.';
export const RISING = 'Above the sea stand the rare sums, where the product of the different primes is smaller than the sum.';
export const NEAREST = 'The nearest rocks are the smallest sums of this kind. Below 100 there are just six: 1\u00a0+\u00a08, 5\u00a0+\u00a027, 1\u00a0+\u00a048, 1\u00a0+\u00a063, 1\u00a0+\u00a080 and 32\u00a0+\u00a049.';
export const FURTHER = 'Further out the sums are larger, ten times for each equal stretch of sea. Beyond a million only the known rocks above 1.4 are drawn.';

/** How the slider's place reads */
export function seaSaid(sea: number, left: number): string {
  if (!left) return `The sea stands at ${two(sea)}, and every rock is covered. Nobody knows a sum that reaches this height.`;
  if (sea <= 1.0005) return 'The sea is back at 1, where the sum equals its product of primes. Infinitely many rocks stand above it, and this is proved.';
  return `The sea stands at ${two(sea)}. If the conjecture is right, only finitely many rocks are taller than this, counting all there are and not just those drawn.`;
}

/** The card behind the button */
export const ABOUT: [string, string][] = [
  ['Height', 'Take two whole numbers a and b with no common factor, and let c be their sum. Multiply together the different primes that divide a, b or c, each once. The quality is the logarithm of c divided by the logarithm of that product. Each rock is exactly as tall as its quality, above the water and below it. Sea level starts at 1, where c equals the product.'],
  ['Place', 'No rock is placed by chance. Each step out to sea of the same length makes c ten times larger. Left and right show how much of the product comes from the primes of b, the larger of the two numbers added. Where b brings most of it, the rock stands on the left.'],
  ['Which rocks are drawn', ''],
  ['Under water', 'The drowned rocks are real sums too: every pair with c up to 40, and a sample of larger ones up to a million, chosen to cover the sea floor evenly. There are far more ordinary sums than could ever be drawn. When you look at one of them closely, the rocks in front of it are left out.'],
  ['What is proved', 'It is a theorem that infinitely many sums have quality above 1. The abc conjecture says that above any higher level, however close to 1, there are only finitely many. It was stated by Joseph Oesterlé and David Masser in 1985. This picture shows some of the sums, and proves nothing about the rest.'],
  ['Where it stands', 'In December 2026 two proofs were released in Lean, a language in which a computer checks every step. One is by OpenAI, and one by Levent Alpöge and a colleague, working with Claude. An independent check has confirmed that Lean accepts both. They have not been refereed yet. A claimed proof by Shinichi Mochizuki, published in 2021, is still disputed. This is the state on 23 December 2026, as told in the lesson Where It Stands.'],
  ['What is scenery', 'The widths and shapes of the rocks, the grass, the birds, the light and the weather are made up. Only the heights and the places mean something.'],
];
export const drawnSaid = (hits: number, far: number, ordinary: number) => `Above 1 there are ${count(hits + far)}. They are all ${count(hits)} with c below a million, found by your browser, and ${count(far)} larger ones from Bart de Smit’s list of the known sums with quality above 1.4. Many more are known that are lower or further out: below a billion billion there are 14,482,065 above 1, which the project ABC@Home counted in 2011. Under water ${count(ordinary)} ordinary sums are drawn.`;
