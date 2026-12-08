/**
 * Fermat's Last Theorem and the Fermat–Catalan equation, seen through abc.
 *
 * If xⁿ + yⁿ = zⁿ with x, y, z coprime and positive, the abc triple (xⁿ, yⁿ, zⁿ) has
 * rad(xⁿyⁿzⁿ) = rad(xyz) ≤ xyz < z³, so its quality log zⁿ / log rad is more than n/3. Any bound
 * on qualities therefore rules out large n: the explicit form c < rad(abc)² would rule out every
 * n ≥ 6. The Fermat–Catalan equation x^p + y^q = z^r with 1/p + 1/q + 1/r < 1 gives qualities
 * bounded below the same way, so abc implies it has only finitely many coprime solutions.
 */
import { ONE, gcd, gcdNumber, ln, perfectPower } from './bigint';
import { factor, type PrimePower } from './factor';
import { radFromFactors } from './radical';

/** The quality a coprime solution of xⁿ + yⁿ = zⁿ would have to exceed. */
export function fermatQualityFloor(n: number): number {
  return n / 3;
}

/** The least n for which a quality bound Q (every triple has q < Q) rules out xⁿ + yⁿ = zⁿ: n/3 ≥ Q. */
export function smallestExcludedExponent(Q: number): number {
  return Math.max(1, Math.ceil(3 * Q - 1e-12));
}

export interface PowerSum {
  x: bigint;
  y: bigint;
  n: number;
  c: bigint;
  coprime: boolean;
  fc: PrimePower[];
  /** False if c could not be fully factored within the budget. */
  complete: boolean;
  cofactor: bigint;
  /** rad(xⁿ yⁿ c) when complete. */
  rad: bigint | null;
  /** Quality of the triple (xⁿ, yⁿ, c), or null if c is not fully factored. */
  quality: number | null;
  /** If c happens to be a perfect power. */
  power: { base: bigint; exponent: number } | null;
}

/** Compute xⁿ + yⁿ, factor it, and measure the triple (xⁿ, yⁿ, xⁿ + yⁿ). */
export function powerSum(x: bigint, y: bigint, n: number, budget = 300_000): PowerSum {
  const c = x ** BigInt(n) + y ** BigInt(n);
  const f = factor(c, budget);
  const fx = factor(x).factors;
  const fy = factor(y).factors;
  const primes = new Set<bigint>([...fx, ...fy, ...f.factors].map((p) => p.p));
  let rad: bigint | null = null;
  let quality: number | null = null;
  if (f.complete) {
    rad = [...primes].reduce((acc, p) => acc * p, ONE);
    quality = rad > ONE ? ln(c) / ln(rad) : null;
  }
  return {
    x,
    y,
    n,
    c,
    coprime: gcd(x, y) === ONE,
    fc: f.factors,
    complete: f.complete,
    cofactor: f.cofactor,
    rad,
    quality,
    power: perfectPower(c),
  };
}

/**
 * The ten known solutions of x^p + y^q = z^r in coprime positive integers with 1/p + 1/q + 1/r < 1.
 *
 * Sources: F. Beukers, “The Diophantine equation Ax^p + By^q = Cz^r”, Duke Math. J. 91 (1998);
 * H. Darmon and A. Granville, “On the equations z^m = F(x, y) and Ax^p + By^q = Cz^r”, Bull. London
 * Math. Soc. 27 (1995). The list as tabulated in
 * the Wikipedia article “Beal conjecture” (retrieved 8 December 2026). __tests__/abc/fermat.test.ts
 * checks each identity exactly in BigInt and recomputes each one's abc quality. 1 + 2³ = 3² counts,
 * with 1 = 1^p for any p (and is the only solution of Catalan's equation, Mihăilescu 2002).
 */
export interface CatalanSolution {
  x: string;
  p: number;
  y: string;
  q: number;
  z: string;
  r: number;
}

export const FERMAT_CATALAN: readonly CatalanSolution[] = [
  { x: '1', p: 7, y: '2', q: 3, z: '3', r: 2 },
  { x: '2', p: 5, y: '7', q: 2, z: '3', r: 4 },
  { x: '7', p: 3, y: '13', q: 2, z: '2', r: 9 },
  { x: '2', p: 7, y: '17', q: 3, z: '71', r: 2 },
  { x: '3', p: 5, y: '11', q: 4, z: '122', r: 2 },
  { x: '33', p: 8, y: '1549034', q: 2, z: '15613', r: 3 },
  { x: '1414', p: 3, y: '2213459', q: 2, z: '65', r: 7 },
  { x: '9262', p: 3, y: '15312283', q: 2, z: '113', r: 7 },
  { x: '17', p: 7, y: '76271', q: 3, z: '21063928', r: 2 },
  { x: '43', p: 8, y: '96222', q: 3, z: '30042907', r: 2 },
];

export interface CatalanCheck {
  left: bigint;
  right: bigint;
  sum: bigint;
  holds: boolean;
  coprime: boolean;
  /** 1/p + 1/q + 1/r, with 1/p taken as 0 when x = 1. */
  exponentSum: number;
  rad: bigint;
  quality: number;
}

export function checkCatalan(s: CatalanSolution): CatalanCheck {
  const X = BigInt(s.x);
  const Y = BigInt(s.y);
  const Z = BigInt(s.z);
  const left = X ** BigInt(s.p);
  const right = Y ** BigInt(s.q);
  const sum = Z ** BigInt(s.r);
  const rad = [X, Y, Z].reduce((acc, v) => acc * radFromFactors(factor(v).factors), ONE);
  return {
    left,
    right,
    sum,
    holds: left + right === sum,
    coprime: gcd(left, right) === ONE,
    exponentSum: (s.x === '1' ? 0 : 1 / s.p) + 1 / s.q + 1 / s.r,
    rad,
    quality: ln(sum) / ln(rad),
  };
}

// ————— Searching for x^p + y^q = z^r —————

export interface PowerEntry {
  value: number;
  base: number;
  /** The largest exponent: value = base^exponent with base not itself a perfect power. */
  exponent: number;
}

/** Every perfect power m^k ≤ N (k ≥ 2, m ≥ 2) with its largest exponent, sorted, plus 1. */
export function perfectPowerTable(N: number): PowerEntry[] {
  N = Math.max(1, Math.min(4e9, Math.floor(N)));
  const best = new Map<number, PowerEntry>();
  for (let k = 2; 2 ** k <= N; k++) {
    for (let m = 2; ; m++) {
      const v = Math.round(Math.pow(m, k));
      if (v > N) break;
      const existing = best.get(v);
      if (!existing || existing.exponent < k) best.set(v, { value: v, base: m, exponent: k });
    }
  }
  const out = [...best.values()].sort((u, v) => u.value - v.value);
  return [{ value: 1, base: 1, exponent: Infinity }, ...out];
}

export interface CatalanHit {
  x: PowerEntry;
  y: PowerEntry;
  z: PowerEntry;
  exponentSum: number;
}

export interface CatalanSearch {
  N: number;
  powers: PowerEntry[];
  lookup: Map<number, PowerEntry>;
  i: number;
  hits: CatalanHit[];
  pairs: number;
  done: boolean;
}

/** Search all x^p + y^q = z^r ≤ N with gcd 1 and 1/p + 1/q + 1/r < 1 (largest exponents). */
export function createCatalanSearch(N: number): CatalanSearch {
  const powers = perfectPowerTable(N);
  return { N: Math.max(1, Math.floor(Math.min(N, 4e9))), powers, lookup: new Map(powers.map((p) => [p.value, p])), i: 0, hits: [], pairs: 0, done: powers.length < 2 };
}

const recip = (k: number) => (Number.isFinite(k) ? 1 / k : 0);

/** Process the smaller summand at indices i, i+1, … until `maxPairs` pairs are checked. */
export function advanceCatalanSearch(s: CatalanSearch, maxPairs = 200_000): void {
  const { powers, lookup, N } = s;
  let budget = maxPairs;
  while (s.i < powers.length && budget > 0) {
    const x = powers[s.i];
    if (2 * x.value > N) {
      s.i = powers.length;
      break;
    }
    for (let j = s.i + 1; j < powers.length; j++) {
      const y = powers[j];
      const w = x.value + y.value;
      if (w > N) break;
      budget--;
      s.pairs++;
      const z = lookup.get(w);
      if (!z) continue;
      if (gcdNumber(x.value, y.value) !== 1) continue;
      const e = recip(x.exponent) + recip(y.exponent) + recip(z.exponent);
      if (e < 1 - 1e-12) s.hits.push({ x, y, z, exponentSum: e });
    }
    s.i++;
  }
  if (s.i >= powers.length) s.done = true;
}
