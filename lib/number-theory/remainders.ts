/** Rebuilding numbers from remainders: the Chinese remainder theorem, calendars and shared secrets. */
import { egcdB, gcdB, isPrimeB, modB } from './big';

export interface Clue { r: bigint; m: bigint }

/** The number matching every clue, with the modulus after which it repeats; or the pair of clues that disagree. */
export function combine(clues: readonly Clue[]): { value: bigint; modulus: bigint } | { clash: [number, number] } {
  let [value, modulus] = [BigInt(0), BigInt(1)];
  for (let i = 0; i < clues.length; i++) {
    const { r, m } = clues[i];
    const { g, x } = egcdB(modulus, m);
    if ((r - value) % g !== BigInt(0)) {
      const j = clues.findIndex((c, k) => k < i && (r - c.r) % gcdB(c.m, m) !== BigInt(0));
      return { clash: [j, i] };
    }
    const step = m / g;
    value += modulus * modB(((r - value) / g) * x, step);
    modulus *= step;
    value = modB(value, modulus);
  }
  return { value, modulus };
}

/**
 * Scaliger's three wheels of the Julian Period: the 28-year sun cycle, the 19-year moon cycle and the
 * 15-year tax cycle (indiction). All three last stood at 1 together in 4713 BC. Years BC are 1 − n.
 */
export const WHEELS = [28, 19, 15] as const;
export const julianPosition = (year: number): number => (((year + 4712) % 7980) + 7980) % 7980 + 1;
export const wheelsOf = (year: number): [number, number, number] => WHEELS.map((w) => ((julianPosition(year) - 1) % w) + 1) as [number, number, number];
export function yearFromWheels(wheels: readonly number[]): number {
  const found = combine(wheels.map((v, i) => ({ r: BigInt(v), m: BigInt(WHEELS[i]) })));
  return 'clash' in found ? NaN : (Number(found.value) || 7980) - 4713;
}

/** Secret sharing after Asmuth and Bloom (1983): remainders of one hidden number, `need` of which rebuild it. */
export interface Scheme { prime: bigint; moduli: bigint[]; need: number; hidden: bigint; shares: bigint[] }

const nextPrimeB = (n: bigint): bigint => {
  for (let p = n + BigInt(1); ; p += BigInt(1)) if (isPrimeB(p)) return p;
};

/** `random` gives numbers in [0, 1). The secret must be below `prime`. */
export function shareSecret(secret: bigint, prime: bigint, people: number, need: number, random: () => number): Scheme {
  // Moduli so close together that the product of the `need` smallest still beats prime × the (need − 1) largest.
  const moduli: bigint[] = [];
  let m = prime * prime * BigInt(1000);
  while (moduli.length < people) moduli.push((m = nextPrimeB(m)));
  const low = moduli.slice(0, need).reduce((a, b) => a * b, BigInt(1));
  const digits = Array.from({ length: low.toString().length + 5 }, () => Math.floor(random() * 10)).join('');
  const room = low / prime - BigInt(1);
  const hidden = secret + prime * (BigInt(digits) % room);
  return { prime, moduli, need, hidden, shares: moduli.map((q) => hidden % q) };
}

/** What some of the shares say: the hidden number they rebuild, and how many secrets remain possible. */
export function openShares(s: Scheme, who: readonly number[]): { value: bigint; modulus: bigint; secret: bigint; certain: boolean } {
  const found = combine(who.map((i) => ({ r: s.shares[i], m: s.moduli[i] })));
  if ('clash' in found) throw new Error('shares of one secret cannot clash');
  return { ...found, secret: found.value % s.prime, certain: who.length >= s.need };
}
