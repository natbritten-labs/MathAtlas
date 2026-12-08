/**
 * The Hardy–Littlewood prediction for twin primes (Hardy and Littlewood, “Some problems of
 * ‘Partitio Numerorum’ III”, Acta Mathematica 44, 1923):
 *
 *     π₂(x) ~ 2 C₂ ∫₂ˣ dt / (log t)²,      C₂ = ∏_{p ≥ 3} (1 − 1/(p − 1)²) = 0.6601618158…
 *
 * C₂ is the twin prime constant. The integral is computed exactly from the logarithmic integral:
 * ∫ dt/(log t)² = li(t) − t/log t, so Li₂(x) = li(x) − x/log x − li(2) + 2/log 2.
 */
import { primesUpTo } from '@/lib/abc/factor';

/**
 * The twin prime constant to 30 places (OEIS A005597, retrieved 8 December 2026; OEIS is
 * CC BY-SA 4.0). Wrench (1961) computed it to 42 places.
 */
export const TWIN_PRIME_CONSTANT = 0.660161815846869573927812110014;
export const C2_DIGITS = '0.660161815846869573927812110014';

const EULER_GAMMA = 0.5772156649015329;

/** The logarithmic integral li(x) = PV ∫₀ˣ dt/log t, by Ramanujan’s series. Accurate to ~1e-15 relative for x ≥ 2. */
export function li(x: number): number {
  if (!(x > 0) || x === 1) return Number.NaN;
  const L = Math.log(x);
  let sum = 0;
  let term = 1; // (−1)^(n−1) Lⁿ / (n! 2^(n−1))
  let inner = 0; // Σ_{k=0}^{⌊(n−1)/2⌋} 1/(2k+1)
  for (let n = 1; n < 400; n++) {
    term = n === 1 ? L : (-term * L) / (n * 2);
    if ((n - 1) % 2 === 0) inner += 1 / (n - 1 + 1);
    const add = term * inner;
    sum += add;
    if (Math.abs(add) < 1e-17 * Math.abs(sum) && n > 2 * L) break;
  }
  return EULER_GAMMA + Math.log(L) + Math.sqrt(x) * sum;
}

/** Li₂(x) = ∫₂ˣ dt/(log t)². */
export function li2(x: number): number {
  if (!(x >= 2)) return 0;
  return li(x) - x / Math.log(x) - li(2) + 2 / Math.LN2;
}

/** The Hardy–Littlewood prediction 2 C₂ Li₂(x) for π₂(x). */
export function twinPrediction(x: number): number {
  return 2 * TWIN_PRIME_CONSTANT * li2(x);
}

/** The cruder prediction 2 C₂ x / (log x)², which undercounts. */
export function twinPredictionSimple(x: number): number {
  if (!(x > 1)) return 0;
  const L = Math.log(x);
  return (2 * TWIN_PRIME_CONSTANT * x) / (L * L);
}

/**
 * The local factor at an odd prime p: the chance that p divides neither n nor n + 2, (1 − 2/p),
 * divided by the chance (1 − 1/p)² it would be if the two events were independent.
 * It equals 1 − 1/(p − 1)².
 */
export function localFactor(p: number): number {
  return 1 - 1 / ((p - 1) * (p - 1));
}

export interface ProductPoint {
  /** Product over odd primes ≤ p. */
  p: number;
  value: number;
}

/**
 * Partial products of C₂ over odd primes up to `limit`, sampled at about `samples` points evenly
 * in log p. The tail after the primes up to P is about exp(−1/(P log P)).
 */
export function c2PartialProducts(limit: number, samples = 200): ProductPoint[] {
  const primes = primesUpTo(Math.max(3, Math.floor(limit))).filter((p) => p > 2);
  const out: ProductPoint[] = [];
  if (!primes.length) return out;
  const logMax = Math.log(primes[primes.length - 1]);
  let nextT = Math.log(3);
  const dt = Math.max(1e-9, (logMax - Math.log(3)) / Math.max(1, samples));
  let logProd = 0;
  for (let i = 0; i < primes.length; i++) {
    const p = primes[i];
    logProd += Math.log1p(-1 / ((p - 1) * (p - 1)));
    if (Math.log(p) >= nextT || i === primes.length - 1) {
      out.push({ p, value: Math.exp(logProd) });
      while (nextT <= Math.log(p)) nextT += dt;
    }
  }
  return out;
}
