/**
 * The exceptional set of the abc conjecture.
 *
 * N_λ(X) counts the coprime triples a + b = c with c ≤ X and rad(abc) < c^λ. The conjecture says
 * N_λ(X) stays bounded for every λ < 1. What is proved is that it grows more slowly than a
 * power of X, and the exponent has been coming down:
 *
 *  - de Bruijn’s classical count of numbers with a small radical gives N_λ(X) ≪ X^(2λ/3 + ε)
 *    (Proposition 1.1 of the merged paper below; Lichtman’s expository note “The abc conjecture is
 *    true almost always”, arXiv 2505.13991, 20 May 2025, gives the λ = 1 case, O(N^(2/3))).
 *  - Browning, Lichtman and Teräväinen, “Bounds on the exceptional set in the abc conjecture”,
 *    arXiv 2410.12234 v1, 16 October 2024: O(X^(33/50)) for rad(abc) < c^(1−ε).
 *  - Bernert, “The exceptional set in the abc conjecture”, arXiv 2506.13364, 16 June 2025:
 *    N_λ(X) ≪ X^((23λ+3)/40 + ε), so X^(0.65+ε) at λ = 1.
 *  - Runbo Li, “On the exceptional set in the abc conjecture”, arXiv 2507.02885, v1 19 June 2025:
 *    O(X^(56/85+ε)) for rad(abc) < c^(1−ε), an improvement on 33/50.
 *  - Bernert, Browning, Lichtman and Teräväinen, arXiv 2410.12234 v2, 9 May 2026 (the two works
 *    merged): Theorem 1.2, N_λ(X) ≪ X^((23λ+3)/40 + ε) for λ ∈ (0, 2]; Theorem 1.3,
 *    N_λ(X) ≪ X^(0.6+ε) for λ ∈ (0, 1), which beats the classical bound for λ > 9/10.
 * All retrieved from arXiv on 8 December 2026. For λ > 1 Mazur asked whether N_λ(X) has order
 * X^(λ−1); Kane proved it for λ ≥ 2 (as cited in the merged paper).
 */
import { gcdNumber } from './bigint';
import { factorNumber } from './factor';
import type { Hit } from './hits';

/** The largest λ the live demos search to: one search at λ_max answers every smaller λ at once. */
export const LAMBDA_MAX = 1.15;

/** The exponent e = log rad(abc) / log c of a triple, so rad(abc) = c^e; e = 1/quality. */
export function radicalExponent(h: Pick<Hit, 'c' | 'rad'>): number {
  return Math.log(h.rad) / Math.log(h.c);
}

/** N_λ(X) from a list found by a search with λ ≥ lambda and bound ≥ X. */
export function countExceptional(triples: readonly Pick<Hit, 'c' | 'rad'>[], X: number, lambda: number): number {
  let n = 0;
  for (const t of triples) if (t.c <= X && radicalExponent(t) < lambda) n++;
  return n;
}

/**
 * The growth exponent the data shows between X/10 and X: log(N(X)/N(X/10)) / log 10.
 * Null when either count is zero (no slope to read).
 */
export function localExponent(triples: readonly Pick<Hit, 'c' | 'rad'>[], X: number, lambda: number): number | null {
  const hi = countExceptional(triples, X, lambda);
  const lo = countExceptional(triples, X / 10, lambda);
  if (hi === 0 || lo === 0) return null;
  return Math.log(hi / lo) / Math.LN10;
}

export interface ExponentBound {
  id: string;
  label: string;
  who: string;
  /** When the result appeared (arXiv v1, or the version that contains it). */
  date: string;
  source: string;
  /** The exponent θ in N_λ(X) ≪ X^(θ+ε), or null where the theorem does not apply at this λ. */
  exponent: (lambda: number) => number | null;
}

export const EXPONENT_BOUNDS: readonly ExponentBound[] = [
  {
    id: 'debruijn',
    label: 'Classical (de Bruijn)',
    who: 'from de Bruijn’s count of numbers with small radical',
    date: 'classical',
    source: 'Proposition 1.1 in arXiv 2410.12234 v2; Lichtman, arXiv 2505.13991 (2025)',
    exponent: (l) => (l > 0 ? (2 * l) / 3 : null),
  },
  {
    id: 'blt',
    label: 'Browning–Lichtman–Teräväinen',
    who: 'Tim Browning, Jared Duker Lichtman, Joni Teräväinen',
    date: '2024-10-16',
    source: 'arXiv 2410.12234 v1',
    exponent: (l) => (l > 0 && l < 1 ? 33 / 50 : null),
  },
  {
    id: 'bernert',
    label: 'Bernert',
    who: 'Christian Bernert',
    date: '2025-06-16',
    source: 'arXiv 2506.13364',
    exponent: (l) => (l > 0 && l <= 2 ? (23 * l + 3) / 40 : null),
  },
  {
    id: 'li',
    label: 'Li',
    who: 'Runbo Li',
    date: '2025-06-19',
    source: 'arXiv 2507.02885',
    exponent: (l) => (l > 0 && l < 1 ? 56 / 85 : null),
  },
  {
    id: 'merged',
    label: 'Bernert–Browning–Lichtman–Teräväinen',
    who: 'Christian Bernert, Tim Browning, Jared Duker Lichtman, Joni Teräväinen',
    date: '2026-05-09',
    source: 'arXiv 2410.12234 v2, Theorems 1.2 and 1.3',
    exponent: (l) => {
      if (!(l > 0 && l <= 2)) return null;
      const t12 = (23 * l + 3) / 40;
      return l < 1 ? Math.min(t12, 0.6) : t12;
    },
  },
];

/** The smallest proved exponent at λ, and which result gives it. */
export function bestExponent(lambda: number): { exponent: number; id: string } | null {
  let best: { exponent: number; id: string } | null = null;
  for (const b of EXPONENT_BOUNDS) {
    const e = b.exponent(lambda);
    if (e !== null && Number.isFinite(e) && (best === null || e < best.exponent - 1e-12)) best = { exponent: e, id: b.id };
  }
  return best;
}

/** A small, fast, seeded random generator (mulberry32), so a sample can be repeated exactly. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function radNumber(n: number): number {
  return factorNumber(n).reduce((acc, [p]) => acc * p, 1);
}

export interface SampledTriple {
  a: number;
  b: number;
  c: number;
  /** log rad(abc) / log c. */
  exponent: number;
}

/**
 * `count` coprime triples a < b, a + b = c ≤ X, drawn uniformly at random (c weighted by the
 * number of its coprime splits, by rejection). Their radical exponents show where a typical triple sits.
 */
export function sampleTriples(X: number, count: number, seed = 1): SampledTriple[] {
  const N = Math.max(3, Math.min(1e9, Math.floor(Number.isFinite(X) ? X : 3)));
  const want = Math.max(0, Math.min(20_000, Math.floor(Number.isFinite(count) ? count : 0)));
  const rand = seededRandom(seed);
  const out: SampledTriple[] = [];
  let guard = 0;
  while (out.length < want && guard < want * 50) {
    guard++;
    // A uniform pair a < b with a + b ≤ N: pick c uniformly weighted by c, then a uniformly below c/2.
    const c = Math.floor(Math.sqrt(rand()) * (N - 2)) + 3;
    const a = 1 + Math.floor(rand() * Math.floor((c - 1) / 2));
    const b = c - a;
    if (a >= b || gcdNumber(a, b) !== 1) continue;
    const r = radNumber(a) * radNumber(b) * radNumber(c);
    out.push({ a, b, c, exponent: Math.log(r) / Math.log(c) });
  }
  return out;
}

/** The number of coprime triples a < b with a + b = c ≤ X: half the sum of φ(c) for 3 ≤ c ≤ X. Exact, by a totient sieve (X ≤ 2 × 10^6). */
export function totalTriples(X: number): number {
  const N = Math.max(0, Math.min(2_000_000, Math.floor(Number.isFinite(X) ? X : 0)));
  if (N < 3) return 0;
  const phi = new Uint32Array(N + 1);
  for (let i = 0; i <= N; i++) phi[i] = i;
  for (let p = 2; p <= N; p++) {
    if (phi[p] !== p) continue;
    for (let m = p; m <= N; m += p) phi[m] -= phi[m] / p;
  }
  let sum = 0;
  for (let c = 3; c <= N; c++) sum += phi[c];
  return sum / 2;
}
