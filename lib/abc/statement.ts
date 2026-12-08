/**
 * The tension between adding and multiplying, computed: sums of powers of 2 and 3, and every way
 * of splitting one c into a + b.
 */
import { gcd, gcdNumber, ln } from './bigint';
import { factor, type PrimePower } from './factor';
import { radicalSieve } from './radical';

export const MAX_GRID_EXPONENT = 24;

export interface PowerSum {
  i: number;
  j: number;
  a: bigint;
  b: bigint;
  c: bigint;
  fc: PrimePower[];
  /** The largest prime factor of c. */
  largest: bigint;
  /** log(largest prime of c) / log c: 1 when c is prime, near 0 when c is built from small primes. */
  newShare: number;
  rad: bigint;
  quality: number;
}

const sumCache = new Map<string, PowerSum>();

/** 2^i + 3^j, factorised (i, j clamped to 0..MAX_GRID_EXPONENT). The pair is always coprime. */
export function powerSum(i: number, j: number): PowerSum {
  const ii = clampExp(i);
  const jj = clampExp(j);
  const key = `${ii},${jj}`;
  const hit = sumCache.get(key);
  if (hit) return hit;
  const a = BigInt(2) ** BigInt(ii);
  const b = BigInt(3) ** BigInt(jj);
  const c = a + b;
  const fc = factor(c).factors;
  const largest = fc.reduce((m, f) => (f.p > m ? f.p : m), BigInt(1));
  const radC = fc.reduce((acc, f) => acc * f.p, BigInt(1));
  const rad = (ii > 0 ? BigInt(2) : BigInt(1)) * (jj > 0 ? BigInt(3) : BigInt(1)) * radC;
  const lnC = ln(c);
  const result: PowerSum = {
    i: ii,
    j: jj,
    a,
    b,
    c,
    fc,
    largest,
    newShare: largest > BigInt(1) ? ln(largest) / lnC : 0,
    rad,
    quality: rad > BigInt(1) ? lnC / ln(rad) : 0,
  };
  sumCache.set(key, result);
  return result;
}

function clampExp(n: number): number {
  return Math.max(0, Math.min(MAX_GRID_EXPONENT, Math.floor(Number.isFinite(n) ? n : 0)));
}

/**
 * Every 2^i + 3^j with i, j ≤ max whose sum has no prime factor above `bound`. Such S-unit
 * equations have only finitely many solutions (Mahler, 1933), and Baker’s method bounds them.
 */
export function smoothPowerSums(max: number, bound = 7): PowerSum[] {
  const out: PowerSum[] = [];
  for (let i = 0; i <= clampExp(max); i++)
    for (let j = 0; j <= clampExp(max); j++) {
      const s = powerSum(i, j);
      if (s.largest <= BigInt(bound)) out.push(s);
    }
  return out;
}

export interface Split {
  a: number;
  b: number;
  /** rad(abc) / c. Below 1 is a hit. */
  ratio: number;
  rad: number;
}

export const MAX_SPLIT_C = 50_000;

/** Every coprime split a + b = c with a < b, and rad(abc)/c for each. */
export function splitsOf(c: number): Split[] {
  const C = Math.max(3, Math.min(MAX_SPLIT_C, Math.floor(Number.isFinite(c) ? c : 3)));
  const r = radicalSieve(C);
  const out: Split[] = [];
  for (let a = 1; 2 * a < C; a++) {
    if (gcdNumber(a, C) !== 1) continue;
    const b = C - a;
    const rad = r[a] * r[b] * r[C];
    out.push({ a, b, ratio: rad / C, rad });
  }
  return out;
}

/** Parse a whole number typed by a reader: digits, optionally with spaces or commas, or a product of powers like 3^10*109. */
export function parsePositive(text: string, maxDigits = 40): bigint | null {
  const t = text.replace(/[\s,_ ]/g, '').replace(/[×·x]/g, '*');
  if (!t || t.length > 120) return null;
  if (/^\d+$/.test(t)) {
    if (t.length > maxDigits) return null;
    const n = BigInt(t);
    return n > BigInt(0) ? n : null;
  }
  if (!/^\d+(\^\d+)?(\*\d+(\^\d+)?)*$/.test(t)) return null;
  let v = BigInt(1);
  for (const part of t.split('*')) {
    const [base, exp] = part.split('^');
    const e = exp === undefined ? 1 : Number(exp);
    if (e > 200) return null;
    v *= BigInt(base) ** BigInt(e);
    if (v.toString().length > maxDigits) return null;
  }
  return v > BigInt(0) ? v : null;
}

export interface BudgetedTriple {
  a: bigint;
  b: bigint;
  c: bigint;
  fa: PrimePower[];
  fb: PrimePower[];
  fc: PrimePower[];
  /** Unsplit composite parts (1 when fully factored). */
  unknown: [bigint, bigint, bigint];
  coprime: boolean;
  complete: boolean;
  /** rad(abc), when complete. */
  rad: bigint | null;
  quality: number | null;
  hit: boolean;
}

/**
 * Factor a, b and c = a + b with a capped rho budget, so a demo never stalls: a number with two
 * large prime factors comes back marked incomplete rather than taking seconds.
 */
export function analyseWithBudget(a: bigint, b: bigint, budget = 150_000): BudgetedTriple {
  const c = a + b;
  const [Fa, Fb, Fc] = [a, b, c].map((n) => factor(n, budget));
  const complete = Fa.complete && Fb.complete && Fc.complete;
  const primes = new Set<bigint>([...Fa.factors, ...Fb.factors, ...Fc.factors].map((f) => f.p));
  const rad = complete ? [...primes].reduce((acc, p) => acc * p, BigInt(1)) : null;
  const coprime = gcd(a, b) === BigInt(1);
  const quality = rad !== null && rad > BigInt(1) ? ln(c) / ln(rad) : null;
  return {
    a,
    b,
    c,
    fa: Fa.factors,
    fb: Fb.factors,
    fc: Fc.factors,
    unknown: [Fa.cofactor, Fb.cofactor, Fc.cofactor],
    coprime,
    complete,
    rad,
    quality,
    hit: rad !== null && coprime && rad < c,
  };
}
