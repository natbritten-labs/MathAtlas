/**
 * abc triples: coprime positive whole numbers with a + b = c.
 *
 * The quality of a triple is q = log c / log rad(abc). A hit is a triple with rad(abc) < c,
 * that is q > 1. The abc conjecture (Oesterlé and Masser, 1985) says that for every ε > 0 only
 * finitely many triples have q > 1 + ε.
 */
import { ONE, ZERO, gcd, ln } from './bigint';
import { factor, product, type PrimePower } from './factor';
import { radFromFactors } from './radical';

export interface TripleAnalysis {
  a: bigint;
  b: bigint;
  c: bigint;
  fa: PrimePower[];
  fb: PrimePower[];
  fc: PrimePower[];
  /** rad(abc) = rad(a)·rad(b)·rad(c), since a, b, c are pairwise coprime. */
  rad: bigint;
  quality: number;
  coprime: boolean;
  /** rad(abc) < c. */
  hit: boolean;
  /** False if some factorisation ran out of budget (then rad and quality are not given). */
  complete: boolean;
}

/** Analyse a + b = c. a and b must be positive. */
export function analyseTriple(a: bigint, b: bigint): TripleAnalysis {
  if (a <= ZERO || b <= ZERO) throw new RangeError('a and b must be positive');
  const c = a + b;
  const coprime = gcd(a, b) === ONE;
  const Fa = factor(a);
  const Fb = factor(b);
  const Fc = factor(c);
  const complete = Fa.complete && Fb.complete && Fc.complete;
  // For a non-coprime pair, rad(abc) still means the product of the distinct primes of abc.
  const primes = new Set<bigint>([...Fa.factors, ...Fb.factors, ...Fc.factors].map((f) => f.p));
  const r = complete ? [...primes].reduce((acc, p) => acc * p, ONE) : ZERO;
  const quality = complete && r > ONE ? ln(c) / ln(r) : Number.NaN;
  return {
    a,
    b,
    c,
    fa: Fa.factors,
    fb: Fb.factors,
    fc: Fc.factors,
    rad: r,
    quality,
    coprime,
    hit: complete && coprime && r < c,
    complete,
  };
}

/** Parse a factorisation written like “2^8*3^22*5^4” or “19*1307” into prime powers (not checked for primality). */
export function parseFactorString(s: string): PrimePower[] {
  const map = new Map<bigint, number>();
  for (const part of s.split('*')) {
    const t = part.trim();
    if (!t) continue;
    const [base, exp] = t.split('^');
    const p = BigInt(base);
    const e = exp === undefined ? 1 : Number(exp);
    if (p === ONE) continue;
    map.set(p, (map.get(p) ?? 0) + e);
  }
  return [...map.entries()].map(([p, e]) => ({ p, e })).sort((u, v) => (u.p < v.p ? -1 : 1));
}

export function evaluateFactorString(s: string): bigint {
  return product(parseFactorString(s));
}

export function radOfFactorString(s: string): bigint {
  return radFromFactors(parseFactorString(s));
}

/** “2⁸·3²²·5⁴” style text for a factorisation, with “1” for the empty product. */
/** “2^8*3^22” → “2⁸·3²²”, for display. */
export function prettyFactorString(s: string): string {
  return s.replace(/\^(\d+)/g, (_, e: string) => superscript(Number(e))).replace(/\*/g, '·');
}

export function formatFactors(factors: readonly PrimePower[]): string {
  if (factors.length === 0) return '1';
  return factors.map(({ p, e }) => (e === 1 ? `${p}` : `${p}${superscript(e)}`)).join('·');
}

const SUP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

export function superscript(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUP[d] ?? d)
    .join('');
}
