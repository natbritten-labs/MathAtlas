/**
 * Infinite series: a catalogue of examples with their convergence tests, the
 * harmonic numbers behind the leaning tower of blocks, and Riemann’s
 * rearrangement of the alternating harmonic series.
 *
 * The test verdicts are decided from each series’ known asymptotics, not by
 * peering at finitely many terms, which can never settle convergence. The
 * numbers the demo plots are computed separately, so the two can be compared.
 */

// ---------------------------------------------------------------- utilities

const LOG_FACT: number[] = [0];

/** ln(n!) — exact summation up to 2000, Stirling’s series beyond. */
export function logFactorial(n: number): number {
  if (n < 0) return NaN;
  if (n < 2000) {
    while (LOG_FACT.length <= n) LOG_FACT.push(LOG_FACT[LOG_FACT.length - 1] + Math.log(LOG_FACT.length));
    return LOG_FACT[n];
  }
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n) - 1 / (360 * n ** 3);
}

/** The harmonic number H_n = 1 + 1/2 + … + 1/n. */
export function harmonic(n: number): number {
  let s = 0;
  for (let k = n; k >= 1; k--) s += 1 / k;
  return s;
}

/** Bell numbers B₀ … B_n (set partitions), by the Bell triangle. */
export function bellNumbers(n: number): number[] {
  const out = [1];
  let row = [1];
  for (let i = 1; i <= n; i++) {
    const next = [row[row.length - 1]];
    for (const v of row) next.push(next[next.length - 1] + v);
    row = next;
    out.push(row[0]);
  }
  return out;
}

// ---------------------------------------------------------- the catalogue

/**
 * How |aₙ| behaves for large n: like c·n^(−q)·(ln n)^(−m), like c·nᵈ·ρⁿ, or
 * faster than any exponential. With `bound`, only |aₙ| ≤ c·n^(−q) is known.
 */
type Growth =
  | { kind: 'power'; q: number; m?: number; c: number; bound?: boolean }
  | { kind: 'exp'; rho: number; d: number; c: number }
  | { kind: 'fast' };

interface SeriesParam {
  name: string;
  min: number;
  max: number;
  step: number;
  initial: number;
}

export interface SeriesSpec {
  id: string;
  /** the series as unicode text */
  label: string;
  start: number;
  param?: SeriesParam;
  term: (n: number, p: number) => number;
  /** the continuous f(x) for the integral test, when the terms are positive and eventually decreasing */
  integrand?: (p: number) => ((x: number) => number) | null;
  /** whether ∫ f(x) dx to infinity converges, with the antiderivative in words */
  integral?: (p: number) => { converges: boolean; note: string } | null;
  growth: (p: number) => Growth;
  /** true when the signs strictly alternate */
  alternating: (p: number) => boolean;
  /** the exact sum when there is a known closed form */
  sum?: (p: number) => { value: number; text: string } | null;
  /** the truth, for the summary line */
  verdict: (p: number) => 'absolute' | 'conditional' | 'diverges';
}

export const SERIES: SeriesSpec[] = [
  {
    id: 'basel',
    label: '∑ 1/n²',
    start: 1,
    term: (n) => 1 / (n * n),
    integrand: () => (x) => 1 / (x * x),
    integral: () => ({ converges: true, note: '∫₁^∞ dx/x² = 1' }),
    growth: () => ({ kind: 'power', q: 2, c: 1 }),
    alternating: () => false,
    sum: () => ({ value: Math.PI ** 2 / 6, text: 'π²/6' }),
    verdict: () => 'absolute',
  },
  {
    id: 'harmonic',
    label: '∑ 1/n',
    start: 1,
    term: (n) => 1 / n,
    integrand: () => (x) => 1 / x,
    integral: () => ({ converges: false, note: '∫₁ᴿ dx/x = ln R → ∞' }),
    growth: () => ({ kind: 'power', q: 1, c: 1 }),
    alternating: () => false,
    verdict: () => 'diverges',
  },
  {
    id: 'sqrt',
    label: '∑ 1/√n',
    start: 1,
    term: (n) => 1 / Math.sqrt(n),
    integrand: () => (x) => 1 / Math.sqrt(x),
    integral: () => ({ converges: false, note: '∫₁ᴿ dx/√x = 2√R − 2 → ∞' }),
    growth: () => ({ kind: 'power', q: 0.5, c: 1 }),
    alternating: () => false,
    verdict: () => 'diverges',
  },
  {
    id: 'nlogn',
    label: '∑ 1/(n ln n)',
    start: 2,
    term: (n) => 1 / (n * Math.log(n)),
    integrand: () => (x) => 1 / (x * Math.log(x)),
    integral: () => ({ converges: false, note: '∫₂ᴿ dx/(x ln x) = ln ln R − ln ln 2 → ∞' }),
    growth: () => ({ kind: 'power', q: 1, m: 1, c: 1 }),
    alternating: () => false,
    verdict: () => 'diverges',
  },
  {
    id: 'n2n',
    label: '∑ n/2ⁿ',
    start: 1,
    term: (n) => n / 2 ** n,
    integrand: () => (x) => x / 2 ** x,
    integral: () => ({ converges: true, note: '∫ x·2⁻ˣ dx is finite (integrate by parts); x/2ˣ decreases for x > 1/ln 2' }),
    growth: () => ({ kind: 'exp', rho: 0.5, d: 1, c: 1 }),
    alternating: () => false,
    sum: () => ({ value: 2, text: '2' }),
    verdict: () => 'absolute',
  },
  {
    id: 'factorial',
    label: '∑ n!/nⁿ',
    start: 1,
    term: (n) => Math.exp(logFactorial(n) - n * Math.log(n)),
    growth: () => ({ kind: 'exp', rho: 1 / Math.E, d: 0.5, c: Math.sqrt(2 * Math.PI) }),
    alternating: () => false,
    verdict: () => 'absolute',
  },
  {
    id: 'altHarmonic',
    label: '∑ (−1)ⁿ/n',
    start: 1,
    term: (n) => (n % 2 ? -1 : 1) / n,
    growth: () => ({ kind: 'power', q: 1, c: 1 }),
    alternating: () => true,
    sum: () => ({ value: -Math.LN2, text: '−ln 2' }),
    verdict: () => 'conditional',
  },
  {
    id: 'sinn',
    label: '∑ sin(n)/n²',
    start: 1,
    term: (n) => Math.sin(n) / (n * n),
    growth: () => ({ kind: 'power', q: 2, c: 1, bound: true }),
    alternating: () => false,
    verdict: () => 'absolute',
  },
  {
    id: 'p',
    label: '∑ 1/nᵖ',
    start: 1,
    param: { name: 'p', min: 0.3, max: 3, step: 0.05, initial: 1.5 },
    term: (n, p) => n ** -p,
    integrand: (p) => (x) => x ** -p,
    integral: (p) =>
      Math.abs(p - 1) < 1e-9
        ? { converges: false, note: '∫₁ᴿ dx/x = ln R → ∞' }
        : p > 1
          ? { converges: true, note: `∫₁^∞ x^(−p) dx = 1/(p − 1) = ${(1 / (p - 1)).toFixed(3)}` }
          : { converges: false, note: '∫₁ᴿ x^(−p) dx = (R^(1−p) − 1)/(1 − p) → ∞' },
    growth: (p) => ({ kind: 'power', q: p, c: 1 }),
    alternating: () => false,
    sum: (p) => (Math.abs(p - 2) < 1e-9 ? { value: Math.PI ** 2 / 6, text: 'ζ(2) = π²/6' } : null),
    verdict: (p) => (p > 1 + 1e-9 ? 'absolute' : 'diverges'),
  },
  {
    id: 'geometric',
    label: '∑ rⁿ',
    start: 0,
    param: { name: 'r', min: -1.5, max: 1.5, step: 0.05, initial: 0.8 },
    term: (n, r) => (n === 0 ? 1 : r ** n),
    integrand: (r) => (r > 0 && r < 1 ? (x) => r ** x : null),
    integral: (r) =>
      r > 0 && r < 1 ? { converges: true, note: `∫₀^∞ rˣ dx = 1/ln(1/r) = ${(-1 / Math.log(r)).toFixed(3)}` } : null,
    growth: (r) => (Math.abs(Math.abs(r) - 1) < 1e-9 ? { kind: 'power', q: 0, c: 1 } : { kind: 'exp', rho: Math.abs(r), d: 0, c: 1 }),
    alternating: (r) => r < 0,
    sum: (r) => (Math.abs(r) < 1 - 1e-9 ? { value: 1 / (1 - r), text: `1/(1 − r) = ${(1 / (1 - r)).toFixed(4)}` } : null),
    verdict: (r) => (Math.abs(r) < 1 - 1e-9 ? 'absolute' : 'diverges'),
  },
  {
    id: 'dobinski',
    label: '∑ nᵏ/n!',
    start: 1,
    param: { name: 'k', min: 0, max: 6, step: 1, initial: 2 },
    term: (n, k) => Math.exp(k * Math.log(n) - logFactorial(n)),
    growth: () => ({ kind: 'fast' }),
    alternating: () => false,
    sum: (k) => {
      const kk = Math.round(k);
      if (kk === 0) return { value: Math.E - 1, text: 'e − 1' };
      const B = bellNumbers(kk)[kk];
      return { value: Math.E * B, text: `${B}e (Dobiński)` };
    },
    verdict: () => 'absolute',
  },
];

export function seriesById(id: string): SeriesSpec {
  return SERIES.find((s) => s.id === id) ?? SERIES[0];
}

// --------------------------------------------------------- partial sums

/**
 * Partial sums S_N at roughly log-spaced N up to `maxN`, summed term by term.
 * Stops early once the sums leave ±`blowUp` (divergent geometric series).
 */
export function partialSums(
  spec: SeriesSpec,
  p: number,
  maxN = 1_000_000,
  perDecade = 60,
  blowUp = 1e9
): { n: number; s: number }[] {
  const out: { n: number; s: number }[] = [];
  let s = 0;
  let next = 1;
  for (let n = spec.start; n <= maxN; n++) {
    s += spec.term(n, p);
    const count = n - spec.start + 1;
    if (count >= next || n === maxN) {
      out.push({ n: count, s });
      next = Math.max(count + 1, Math.floor(10 ** (Math.log10(count) + 1 / perDecade)));
    }
    if (!Number.isFinite(s) || Math.abs(s) > blowUp) break;
  }
  return out;
}

/** ζ(p) for p > 1 by summing N terms and adding the Euler–Maclaurin tail. */
export function zeta(p: number, N = 1000): number {
  let s = 0;
  for (let n = 1; n < N; n++) s += n ** -p;
  return s + N ** (1 - p) / (p - 1) + 0.5 * N ** -p + (p * N ** (-p - 1)) / 12 - (p * (p + 1) * (p + 2) * N ** (-p - 3)) / 720;
}

// ----------------------------------------------------------------- tests

export type Verdict = 'converges' | 'diverges' | 'inconclusive' | 'does not apply';

export interface TestResult {
  id: 'nth' | 'ratio' | 'root' | 'integral' | 'comparison' | 'alternating';
  name: string;
  verdict: Verdict;
  detail: string;
}

export type Benchmark = { kind: 'power'; s: number; label: string } | { kind: 'exp'; beta: number; label: string };

export const BENCHMARKS: Benchmark[] = [
  { kind: 'power', s: 0.5, label: '1/√n' },
  { kind: 'power', s: 1, label: '1/n' },
  { kind: 'power', s: 2, label: '1/n²' },
  { kind: 'exp', beta: 0.5, label: '(1/2)ⁿ' },
];

function benchmarkConverges(b: Benchmark): boolean {
  return b.kind === 'power' ? b.s > 1 : b.beta < 1;
}

/** lim |aₙ|/bₙ classified as 0, a positive number, or ∞ (null when there is no limit). */
function limitComparison(g: Growth, b: Benchmark): { kind: 'zero' | 'finite' | 'infinite'; value?: number } | null {
  if (g.kind === 'fast') return { kind: 'zero' };
  if (g.kind === 'power') {
    if (g.bound) return null;
    const m = g.m ?? 0;
    if (b.kind === 'exp') return { kind: 'infinite' };
    if (g.q > b.s + 1e-9) return { kind: 'zero' };
    if (g.q < b.s - 1e-9) return { kind: 'infinite' };
    if (m > 0) return { kind: 'zero' };
    if (m < 0) return { kind: 'infinite' };
    return { kind: 'finite', value: g.c };
  }
  // exponential c·nᵈ·ρⁿ
  if (b.kind === 'power') {
    if (g.rho < 1 - 1e-12) return { kind: 'zero' };
    return { kind: 'infinite' };
  }
  if (g.rho < b.beta - 1e-12) return { kind: 'zero' };
  if (g.rho > b.beta + 1e-12) return { kind: 'infinite' };
  if (g.d > 0) return { kind: 'infinite' };
  if (g.d < 0) return { kind: 'zero' };
  return { kind: 'finite', value: g.c };
}

const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(3));

/** The ratio-test limit lim |aₙ₊₁/aₙ|, or null when it does not exist. */
export function ratioLimit(spec: SeriesSpec, p: number): number | null {
  if (spec.id === 'sinn') return null;
  const g = spec.growth(p);
  if (g.kind === 'fast') return 0;
  if (g.kind === 'power') return 1;
  return g.rho;
}

/** The root-test value lim sup |aₙ|^(1/n). */
export function rootLimit(spec: SeriesSpec, p: number): number {
  const g = spec.growth(p);
  if (g.kind === 'fast') return 0;
  if (g.kind === 'power') return 1;
  return g.rho;
}

/** Run all six tests honestly; each either decides or says it cannot. */
export function runTests(spec: SeriesSpec, p: number, bench: Benchmark): TestResult[] {
  const g = spec.growth(p);
  const out: TestResult[] = [];

  // nth-term test
  const termsVanish = g.kind === 'fast' || (g.kind === 'power' && g.q > 0) || (g.kind === 'exp' && g.rho < 1);
  out.push({
    id: 'nth',
    name: 'nth-term test',
    verdict: termsVanish ? 'inconclusive' : 'diverges',
    detail: termsVanish
      ? 'aₙ → 0. That is necessary for convergence but not enough, so this test says nothing.'
      : 'aₙ does not tend to 0, so the series diverges.',
  });

  // ratio test
  const L = ratioLimit(spec, p);
  out.push({
    id: 'ratio',
    name: 'Ratio test',
    verdict: L === null ? 'does not apply' : L < 1 - 1e-9 ? 'converges' : L > 1 + 1e-9 ? 'diverges' : 'inconclusive',
    detail:
      L === null
        ? '|aₙ₊₁/aₙ| = |sin(n+1)/sin n|·n²/(n+1)² keeps jumping about and has no limit.'
        : L < 1 - 1e-9
          ? `|aₙ₊₁/aₙ| → ${L === 1 / Math.E ? '1/e ≈ 0.368' : fmt(L)} < 1, so it converges absolutely.`
          : L > 1 + 1e-9
            ? `|aₙ₊₁/aₙ| → ${fmt(L)} > 1, so it diverges.`
            : '|aₙ₊₁/aₙ| → 1. The ratio test cannot tell, as for every p-series.',
  });

  // root test
  const R = rootLimit(spec, p);
  out.push({
    id: 'root',
    name: 'Root test',
    verdict: R < 1 - 1e-9 ? 'converges' : R > 1 + 1e-9 ? 'diverges' : 'inconclusive',
    detail:
      R < 1 - 1e-9
        ? `|aₙ|^(1/n) → ${spec.id === 'factorial' ? '1/e (by Stirling)' : fmt(R)} < 1, so it converges absolutely.`
        : R > 1 + 1e-9
          ? `|aₙ|^(1/n) → ${fmt(R)} > 1, so it diverges.`
          : '|aₙ|^(1/n) → 1. Inconclusive: polynomial-sized terms always give 1.',
  });

  // integral test
  const integral = spec.integral?.(p) ?? null;
  out.push({
    id: 'integral',
    name: 'Integral test',
    verdict: integral ? (integral.converges ? 'converges' : 'diverges') : 'does not apply',
    detail: integral
      ? `${integral.note}. The terms come from a positive, decreasing f, so the sum ${integral.converges ? 'converges' : 'diverges'} with the integral.`
      : spec.alternating(p) || spec.id === 'sinn'
        ? 'The terms are not all positive.'
        : spec.id === 'geometric'
          ? 'f(x) = rˣ is not positive and decreasing here.'
          : 'There is no convenient decreasing f(x) to integrate.',
  });

  // (limit) comparison, on |aₙ|
  const abs = spec.alternating(p) || spec.id === 'sinn';
  const what = abs ? '∑|aₙ|' : 'the series';
  const lc = limitComparison(g, bench);
  const bConv = benchmarkConverges(bench);
  let comparison: TestResult;
  if (lc === null) {
    // only an upper bound is known
    const bounded = g.kind === 'power' && bench.kind === 'power' && g.q >= bench.s - 1e-9;
    comparison = {
      id: 'comparison',
      name: `Comparison with ∑ ${bench.label}`,
      verdict: bounded && bConv ? 'converges' : 'inconclusive',
      detail:
        bounded && bConv
          ? `|sin n|/n² ≤ 1/n², and ∑ ${bench.label} converges, so ${what} converges: absolute convergence.`
          : `|aₙ| ≤ 1/n² is the only bound, and against ∑ ${bench.label} it ${bConv ? 'does not fit under' : 'fits under a divergent series, which proves nothing'}.`,
    };
  } else {
    const ratioText = lc.kind === 'zero' ? '0' : lc.kind === 'infinite' ? '∞' : fmt(lc.value ?? 1);
    let verdict: Verdict = 'inconclusive';
    let why = '';
    if (lc.kind === 'finite') {
      verdict = bConv ? 'converges' : 'diverges';
      why = `a finite positive limit, so ${what} ${bConv ? 'converges' : 'diverges'} along with ∑ ${bench.label}.`;
    } else if (lc.kind === 'zero') {
      if (bConv) {
        verdict = 'converges';
        why = `|aₙ| is eventually smaller than a convergent series, so ${what} converges.`;
      } else why = `smaller than a divergent series, which proves nothing.`;
    } else if (!bConv) {
      verdict = 'diverges';
      why = `|aₙ| eventually dwarfs a divergent series, so ${what} diverges.`;
    } else why = `bigger than a convergent series, which proves nothing.`;
    if (abs && verdict === 'diverges') {
      verdict = 'inconclusive';
      why += ' That rules out absolute convergence, but the signs could still make it converge.';
    } else if (abs && verdict === 'converges') why += ' The series converges absolutely.';
    comparison = {
      id: 'comparison',
      name: `Limit comparison with ∑ ${bench.label}`,
      verdict,
      detail: `|aₙ|/bₙ → ${ratioText}: ${why}`,
    };
  }
  out.push(comparison);

  // alternating series test
  if (!spec.alternating(p)) {
    out.push({
      id: 'alternating',
      name: 'Alternating series test',
      verdict: 'does not apply',
      detail: spec.id === 'sinn' ? 'The signs of sin n follow no alternating pattern.' : 'The terms do not alternate in sign.',
    });
  } else {
    out.push({
      id: 'alternating',
      name: 'Alternating series test',
      verdict: termsVanish ? 'converges' : 'does not apply',
      detail: termsVanish
        ? 'The signs alternate and |aₙ| decreases to 0, so it converges, and the error is at most the first omitted term.'
        : '|aₙ| does not decrease to 0, so the test’s conditions fail (and the nth-term test shows divergence).',
    });
  }
  return out;
}

// ------------------------------------------------------- harmonic tower

/**
 * Right-hand ends of an optimally stacked tower of N unit blocks, from the top
 * block (index 0) down, measured from the table’s edge. Block k from the top
 * sticks out 1/(2k) past the block below it, and the bottom block 1/(2N) past
 * the table, so the top reaches H_N/2.
 */
export function towerEdges(N: number): number[] {
  const edges = new Array<number>(N);
  let x = 0;
  for (let k = N; k >= 1; k--) {
    x += 1 / (2 * k);
    edges[k - 1] = x;
  }
  return edges;
}

/** Centre of mass (x) of the top k blocks of the tower, for k = 1 … N. */
export function towerCentres(edges: number[]): number[] {
  const out: number[] = [];
  let s = 0;
  edges.forEach((e, i) => {
    s += e - 0.5;
    out.push(s / (i + 1));
  });
  return out;
}

/** The fewest blocks whose harmonic tower overhangs the table by more than d block-lengths. */
export function blocksToExceed(d: number): number {
  let h = 0;
  for (let n = 1; n < 1e8; n++) {
    h += 1 / n;
    if (h / 2 > d) return n;
  }
  return Infinity;
}

// ----------------------------------------------------- rearrangement

export interface Rearrangement {
  /** partial sums after each step */
  sums: Float64Array;
  /** +1 if step i used the next positive term, −1 for the next negative */
  signs: Int8Array;
  /** positive and negative terms used so far, after the last step */
  positives: number;
  negatives: number;
}

/**
 * Riemann’s greedy rearrangement of 1 − 1/2 + 1/3 − 1/4 + … towards T: take
 * positive terms 1, 1/3, 1/5, … while the sum is at most T, negative terms
 * −1/2, −1/4, … while it is above. Every term is used exactly once.
 */
export function rearrange(target: number, steps: number): Rearrangement {
  const sums = new Float64Array(steps);
  const signs = new Int8Array(steps);
  let s = 0;
  let p = 0;
  let q = 0;
  for (let i = 0; i < steps; i++) {
    if (s <= target) {
      p += 1;
      s += 1 / (2 * p - 1);
      signs[i] = 1;
    } else {
      q += 1;
      s -= 1 / (2 * q);
      signs[i] = -1;
    }
    sums[i] = s;
  }
  return { sums, signs, positives: p, negatives: q };
}

/**
 * The same order of signs applied to the absolutely convergent
 * 1 − 1/4 + 1/9 − 1/16 + …: the j-th positive slot takes 1/(2j − 1)², the
 * j-th negative slot −1/(2j)². Every rearrangement sums to π²/12.
 */
export function rearrangeSquares(signs: Int8Array): Float64Array {
  const sums = new Float64Array(signs.length);
  let s = 0;
  let p = 0;
  let q = 0;
  for (let i = 0; i < signs.length; i++) {
    if (signs[i] > 0) {
      p += 1;
      s += 1 / (2 * p - 1) ** 2;
    } else {
      q += 1;
      s -= 1 / (2 * q) ** 2;
    }
    sums[i] = s;
  }
  return sums;
}

/** For the greedy rearrangement towards T, positives : negatives used tends to e^(2T)/4. */
export function rearrangementRatio(target: number): number {
  return Math.exp(2 * target) / 4;
}
