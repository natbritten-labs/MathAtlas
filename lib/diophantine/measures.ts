/**
 * Irrationality measures, and Apéry’s proof that ζ(3) is irrational.
 *
 * The irrationality exponent μ(α) is the supremum of the μ for which |α − p/q| < q^(−μ) has
 * infinitely many solutions. Every irrational has μ ≥ 2 (Dirichlet), algebraic irrationals have
 * μ = 2 (Roth), and almost every number has μ = 2 (Khintchine). For most constants only upper
 * bounds are known; this file holds the records, with their sources, and Apéry’s sequences.
 *
 * Sources, read 8 December 2026:
 *  - e: μ(e) = 2, from Euler’s continued fraction (see Borwein and Borwein, Pi and the AGM, 1987).
 *  - π: Zeilberger and Zudilin, Moscow J. Combin. Number Theory 9 (2020), arXiv:1912.06345.
 *  - π² (equivalently ζ(2)): Zudilin, Ann. Math. Québec 38 (2014), arXiv:1310.1526.
 *  - History of the bound for π: Mahler (1953), Mignotte (1974; 20.6 for every q), Chudnovsky (1982),
 *    Hata (1993), Salikhov (2008), as listed by MathWorld’s Irrationality Measure page.
 *  - log 2: Marcovecchio, Acta Arith. 139 (2009).
 *  - log 3: Bondareva, Luchin and Salikhov, Chebyshevskii Sb. 19 (2018), via MathWorld.
 *  - ζ(3): Rhin and Viola, Acta Arith. 97 (2001).
 *  - 2026 results and claims: OpenAI, “The irrationality exponent of pi is 2” (manuscript dated
 *    24 September 2026, released with github.com/openai/math, entry 017, around 6 October). Its Lean
 *    theorem OAI.PiExponent.main states that for every ν > 2 there is a Q with q^(−ν) ≤ |π − p/q| for
 *    all p and all q ≥ Q, and the proof has no sorry. MathVet rebuilt it and checked it with
 *    Comparator on 8 October (github.com/mathvet/mathvet, reviews/openai-math/challenge-status.csv),
 *    and Toledo checked it with Lean’s kernel and nanoda on 10 October (github.com/carlostoledo1891/
 *    cert-machine, certs/openai-math-kernel.json); MathWorld’s Irrationality Measure page reports
 *    both. Liu, Jiang and Zhang, arXiv:2610.10192 (log r for rational r, v3 5 November 2026);
 *    Niedbala Giraudin, arXiv:2609.26980 (ζ(3), 22 September 2026) and arXiv:2610.02912 (ζ(2),
 *    2 October 2026); Davidson and Raja, arXiv:2612.04171 (ζ(3), 2 December 2026); Casper (π²,
 *    25 November 2026, hosted on GitHub, reported by MathWorld). None was refereed by 8 December 2026.
 */

export interface MeasureRecord {
  id: string;
  label: string;
  /** Best upper bound published in a refereed journal (2 means the exact value is known). */
  refereed: number;
  refereedWho: string;
  refereedYear: number;
  exact: boolean;
  /** The strongest 2026 claim, if any, not yet refereed. */
  claim?: { value: number; exact: boolean; who: string; date: string; note: string };
}

export const MEASURES: readonly MeasureRecord[] = [
  { id: 'e', label: 'e', refereed: 2, refereedWho: 'Euler’s continued fraction', refereedYear: 1737, exact: true },
  {
    id: 'pi',
    label: 'π',
    refereed: 7.103205334137,
    refereedWho: 'Zeilberger and Zudilin',
    refereedYear: 2020,
    exact: false,
    claim: {
      value: 2,
      exact: true,
      who: 'OpenAI',
      date: '2026-09-24',
      note: 'A complete Lean proof, with no sorry, that MathVet (8 October) and Toledo (10 October) rebuilt and checked independently; machine-checked but not yet refereed. The statement is for all sufficiently large q.',
    },
  },
  {
    id: 'pi2',
    label: 'π²',
    refereed: 5.09541179,
    refereedWho: 'Zudilin',
    refereedYear: 2014,
    exact: false,
    claim: { value: 5.0193784, exact: false, who: 'Niedbala Giraudin', date: '2026-10-02', note: 'Preprint, arXiv:2610.02912 (for ζ(2) = π²/6, which has the same exponent as π²). MathWorld reports smaller announced bounds, down to 4.589897 (R. M. Casper, 25 November 2026, hosted on GitHub with a Lean check).' },
  },
  {
    id: 'log2',
    label: 'log 2',
    refereed: 3.57455391,
    refereedWho: 'Marcovecchio',
    refereedYear: 2009,
    exact: false,
    claim: { value: 2, exact: true, who: 'Liu, Jiang and Zhang', date: '2026-11-05', note: 'Preprint, arXiv:2610.10192 (v3), for log r with r rational; covers log 2 and log 3.' },
  },
  {
    id: 'log3',
    label: 'log 3',
    refereed: 5.116201,
    refereedWho: 'Bondareva, Luchin and Salikhov',
    refereedYear: 2018,
    exact: false,
    claim: { value: 2, exact: true, who: 'Liu, Jiang and Zhang', date: '2026-11-05', note: 'Preprint, arXiv:2610.10192 (v3).' },
  },
  {
    id: 'zeta3',
    label: 'ζ(3)',
    refereed: 5.513891,
    refereedWho: 'Rhin and Viola',
    refereedYear: 2001,
    exact: false,
    claim: { value: 5.51388, exact: false, who: 'Niedbala Giraudin', date: '2026-09-22', note: 'Preprint, arXiv:2609.26980. A smaller bound, 4.612066287644, was announced by Davidson and Raja on 2 December 2026 (arXiv:2612.04171), who report that formal verification is under way.' },
  },
];

/** The history of the bound for π: [year, bound, who]. */
export const PI_HISTORY: readonly [number, number, string][] = [
  [1953, 42, 'Mahler'],
  [1974, 20.6, 'Mignotte'],
  [1982, 19.8899944, 'Chudnovsky'],
  [1993, 8.016045, 'Hata'],
  [2008, 7.606308, 'Salikhov'],
  [2020, 7.103205334137, 'Zeilberger–Zudilin'],
];

import { computeZeta3 } from './real';

const B = BigInt;

function gcd(a: bigint, b: bigint): bigint {
  a = a < B(0) ? -a : a;
  b = b < B(0) ? -b : b;
  while (b !== B(0)) [a, b] = [b, a % b];
  return a;
}

export interface AperyRow {
  n: number;
  b: bigint;
  /** aₙ as a reduced fraction. */
  aNum: bigint;
  aDen: bigint;
  /** dₙ = lcm(1, …, n). */
  d: bigint;
}

/**
 * Apéry’s sequences: n³uₙ = (34n³ − 51n² + 27n − 5)·uₙ₋₁ − (n − 1)³·uₙ₋₂, with b₀ = 1, b₁ = 5
 * (integers) and a₀ = 0, a₁ = 6 (rationals with 2·dₙ³·aₙ an integer). aₙ/bₙ → ζ(3) so fast that
 * 2dₙ³(bₙζ(3) − aₙ), a non-zero integer combination of 1 and ζ(3), tends to 0: so ζ(3) is irrational.
 */
export function aperyRows(N: number): AperyRow[] {
  const n = Math.max(1, Math.min(200, Math.floor(Number.isFinite(N) ? N : 1)));
  const rows: AperyRow[] = [{ n: 0, b: B(1), aNum: B(0), aDen: B(1), d: B(1) }];
  let bPrev = B(1);
  let bCur = B(5);
  let aPrevN = B(0);
  let aPrevD = B(1);
  let aCurN = B(6);
  let aCurD = B(1);
  let d = B(1);
  rows.push({ n: 1, b: bCur, aNum: aCurN, aDen: aCurD, d });
  for (let k = 2; k <= n; k++) {
    d = lcm(d, B(k));
    const K = B(k);
    const P = B(34) * K ** B(3) - B(51) * K * K + B(27) * K - B(5);
    const R = (K - B(1)) ** B(3);
    const K3 = K ** B(3);
    const bNext = (P * bCur - R * bPrev) / K3;
    // a: (P·aCur − R·aPrev) / K³ as fractions
    let num = P * aCurN * aPrevD - R * aPrevN * aCurD;
    let den = K3 * aCurD * aPrevD;
    const g = gcd(num, den);
    num /= g;
    den /= g;
    [bPrev, bCur] = [bCur, bNext];
    [aPrevN, aPrevD, aCurN, aCurD] = [aCurN, aCurD, num, den];
    rows.push({ n: k, b: bCur, aNum: aCurN, aDen: aCurD, d });
  }
  return rows;
}

function lcm(a: bigint, b: bigint): bigint {
  return (a / gcd(a, b)) * b;
}

/** Σ_k C(n,k)² C(n+k,k)², the closed form of bₙ. */
export function aperyBinomial(n: number): bigint {
  let s = B(0);
  for (let k = 0; k <= n; k++) {
    const c1 = binom(n, k);
    const c2 = binom(n + k, k);
    s += c1 * c1 * c2 * c2;
  }
  return s;
}

function binom(n: number, k: number): bigint {
  let r = B(1);
  for (let i = 1; i <= k; i++) r = (r * B(n - k + i)) / B(i);
  return r;
}

/**
 * The irrationality measure Apéry’s sequences give: with bₙ ≈ (1 + √2)^(4n), the error ≈ (1 + √2)^(−4n)
 * and dₙ³ ≈ e^(3n), μ(ζ(3)) ≤ 1 + (4·log(1 + √2) + 3) / (4·log(1 + √2) − 3) = 13.4178…
 */
export function aperyMeasure(): number {
  const L = 4 * Math.log(1 + Math.SQRT2);
  return 1 + (L + 3) / (L - 3);
}

export interface AperyForm {
  n: number;
  /** log₁₀ |bₙ·ζ(3) − aₙ|: how close aₙ/bₙ is, times bₙ. */
  log10Gap: number;
  /** log₁₀ (2dₙ³), the factor that clears the denominators of aₙ. */
  log10Clear: number;
  /** log₁₀ |2dₙ³(bₙ·ζ(3) − aₙ)|: an integer combination of 1 and ζ(3), never 0 if ζ(3) is irrational. */
  log10Form: number;
  /** The integers 2dₙ³bₙ and 2dₙ³aₙ, the coefficients of that combination. */
  B: bigint;
  A: bigint;
}

const LOG10_ = (x: bigint) => {
  const s = (x < B(0) ? -x : x).toString();
  return s.length <= 15 ? Math.log10(Number(s)) : Math.log10(Number(s.slice(0, 15))) + s.length - 15;
};

/**
 * Apéry’s argument, computed: for n ≤ N (capped at 150), the integer combination
 * 2dₙ³bₙ·ζ(3) − 2dₙ³aₙ, with ζ(3) to enough digits that every value is certain. It is never zero
 * (aₙ/bₙ is never exactly ζ(3)) and tends to 0, which no combination p·ζ(3) − q with ζ(3) = q/p
 * rational could do: it would be a nonzero multiple of 1/p.
 */
export function aperyForms(N: number): AperyForm[] {
  const n = Math.max(1, Math.min(150, Math.floor(Number.isFinite(N) ? N : 1)));
  // 2dₙ³bₙ has about 2.83n digits; 40 more make every gap certain.
  const digits = Math.ceil(3 * n + 40);
  const z = computeZeta3Cached(digits);
  const zMid = z.lo + z.hi; // 2·scale·ζ(3)
  const twoS = B(2) * z.scale;
  return aperyRows(n)
    .slice(1)
    .map((r) => {
      const clear = B(2) * r.d ** B(3);
      const Bn = clear * r.b;
      const An = (clear * r.aNum) / r.aDen;
      // gap·2S = bₙ·zMid − aₙ·2S; form·2S = Bn·zMid − An·2S
      const gapNum = r.b * zMid * r.aDen - r.aNum * twoS;
      const formNum = Bn * zMid - An * twoS;
      const log10Gap = LOG10_(gapNum) - LOG10_(twoS * r.aDen);
      const log10Form = LOG10_(formNum) - LOG10_(twoS);
      return { n: r.n, log10Gap, log10Clear: LOG10_(clear), log10Form, B: Bn, A: An };
    });
}

const zetaCache = new Map<number, ReturnType<typeof computeZeta3>>();
function computeZeta3Cached(digits: number) {
  let v = zetaCache.get(digits);
  if (!v) {
    v = computeZeta3(digits);
    zetaCache.set(digits, v);
  }
  return v;
}

/** The decay rate Apéry’s argument needs: log₁₀ of (1 + √2)^(−4)·e³ per step, negative so the forms shrink. */
export const APERY_SLOPE = (3 - 4 * Math.log(1 + Math.SQRT2)) / Math.LN10;
