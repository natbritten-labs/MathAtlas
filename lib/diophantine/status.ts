/**
 * Where Diophantine approximation stands, as of 23 December 2026.
 *
 * The board records which of the classical theorems are effective (they come with a computable
 * bound on the exceptions) and which are not, the best irrationality measures (see measures.ts),
 * and the Lean proofs of December 2026, which were re-checked independently and are not yet refereed.
 *
 * Alpöge’s proofs. https://math.mit.edu/~drew/alpoge-anon-claude/ (updated 16 December, read 23
 * December): the 41 statements announced on the 7th all have Lean proofs, received on 12 December,
 * and Andrew Sutherland’s 448 checks all pass. The table in github.com/AndrewVSutherland/alpoge-anon-claude
 * lists EffectiveRoth, EffectiveRidout and EffectiveSubspace each as proved whole. Luke Sernau’s
 * shorter rewriting (github.com/lsernau/abc-lean, 18 December) states roth_effective and
 * ridout_effective with explicit thresholds of its own. Whether the formal statements say what is
 * intended is a separate question the checks do not settle.
 *
 * The December 2026 announcement. On 7 December 2026 Levent Alpöge (Anthropic) announced on X that
 * he and a colleague, working with Claude, had proofs of a list of results including the abc
 * conjecture over number fields, an effective Roth’s theorem and an effective Mordell conjecture
 * (as reported by news coverage; the post itself was not read). The public material
 * is an archive of Lean files holding theorem statements only, downloaded from
 * https://alpo.ge/statements_only.tar.gz (SHA-256 8320c39d8c43ba74d4ba5d3b2e3bb87a6340764d1c2e5d923d3f99f848636796,
 * the same archive the abc Conjecture module records in lib/abc/status.ts) and read on
 * 8 December 2026. Each file ended `theorem statement : Statement := sorry`, so that release proved
 * nothing by itself; the proofs came five days later. Besides Roth, the archive states effective versions of Ridout’s
 * theorem and Schmidt’s subspace theorem. The three files used here are EffectiveRoth.lean (29 lines),
 * EffectiveRidout.lean (55 lines) and EffectiveSubspace.lean (77 lines); the explicit thresholds
 * below are transcribed from them. Contrast: on 20 November 2026 Alpöge released a proof of the
 * Riemann hypothesis as complete Lean code, which the Lean FRO and the Mathlib Initiative jointly
 * certified on 21 November (see the Riemann Hypothesis module, lib/rh/state-of-play.ts).
 */

export const STATUS_DATE = '2026-12-23';

/** `checked`: a Lean proof that has been re-checked independently and not yet refereed. */
export type StatusKind = 'effective' | 'ineffective' | 'proved' | 'open' | 'checked';

export interface StatusItem {
  id: string;
  title: string;
  kind: StatusKind;
  summary: string;
  detail: string;
  source: string;
  /** A lesson slug in this module with more. */
  lesson?: string;
}

export const STATUS_BOARD: readonly StatusItem[] = [
  {
    id: 'liouville',
    title: 'Liouville’s theorem',
    kind: 'effective',
    summary: '|α − p/q| > c/q^d with an explicit c (1844).',
    detail: 'The constant can be written down from the minimal polynomial, so every exception is bounded. The exponent d is too weak to solve Thue equations.',
    source: 'Liouville, C. R. Acad. Sci. Paris 18 (1844)',
    lesson: 'liouville-numbers',
  },
  {
    id: 'roth',
    title: 'Roth’s theorem',
    kind: 'ineffective',
    summary: 'Exponent 2 + ε for every algebraic α (1955), with no bound on the exceptions in the published proof.',
    detail: 'The number of exceptions is bounded (Davenport and Roth, 1955; Evertse’s 2²⁵·δ⁻³·log(2d)·log(δ⁻¹·log(2d)) for the large ones), but not their size. The published proof gives no bound at all. An effective version has been checked in Lean since December 2026; see its own card.',
    source: 'Roth, Mathematika 2 (1955); Evertse, arXiv:1008.2268',
    lesson: 'ineffectivity',
  },
  {
    id: 'ridout',
    title: 'Ridout’s theorem',
    kind: 'ineffective',
    summary: 'Roth with p-adic distances allowed (1957–58), ineffective in the same way.',
    detail: 'Fractions whose denominators are built from a fixed set of primes, such as decimals p/10ᵏ, approximate an algebraic number to exponent 1 + ε only finitely often; Roth’s 2 + ε is the case with no primes. Same method, same ineffectivity.',
    source: 'Ridout, Mathematika 4 (1957) and 5 (1958)',
    lesson: 'the-subspace-theorem',
  },
  {
    id: 'subspace',
    title: 'Schmidt’s subspace theorem',
    kind: 'ineffective',
    summary: 'The solutions lie in finitely many subspaces (1972); the proof does not say which.',
    detail: 'The number of exceptional subspaces is bounded explicitly (Schmidt 1989, Evertse 1996, Evertse–Schlickewei 2002), but not their heights. Applications such as Corvaja–Zannier’s proof of Siegel’s theorem inherit the ineffectivity.',
    source: 'Schmidt, Annals of Mathematics 96 (1972); Schmidt (1989); Evertse and Schlickewei (2002)',
    lesson: 'the-subspace-theorem',
  },
  {
    id: 'baker',
    title: 'Linear forms in logarithms',
    kind: 'effective',
    summary: 'Baker’s lower bounds (1966–) are explicit, and so are their consequences.',
    detail: 'Thue equations, class number one, Catalan’s equation (Tijdeman, 1976) and perfect powers in the Fibonacci sequence (Bugeaud, Mignotte and Siksek, 2006) all get explicit bounds, cut down by lattice reduction to a computer search.',
    source: 'Baker (1966–68); Tzanakis and de Weger (1989); Bugeaud, Mignotte and Siksek, Annals 163 (2006)',
    lesson: 'linear-forms-in-logarithms',
  },
  {
    id: 'cbrt2',
    title: 'Effective measures for particular numbers',
    kind: 'effective',
    summary: '|∛2 − p/q| > 0.25·q^(−2.4325) for every q (Voutier, 2007).',
    detail: 'For special algebraic numbers, hypergeometric methods give exponents between Liouville’s and Roth’s with explicit constants (Baker 1964, Chudnovsky, Bennett 1997, Voutier 2007). That is enough to solve x³ − 2y³ = m completely.',
    source: 'Voutier, J. Théor. Nombres Bordeaux 19 (2007); Bennett, J. Austral. Math. Soc. 62 (1997)',
    lesson: 'thue-equations',
  },
  {
    id: 'duffin',
    title: 'Duffin–Schaeffer conjecture',
    kind: 'proved',
    summary: 'Proved by Koukoulopoulos and Maynard (arXiv 2019; Annals 2020).',
    detail: 'Quantitative versions followed (Aistleitner, Borda and Hauke; Koukoulopoulos, Maynard and Yang, 2024). OpenAI released a manuscript dated 25 September 2026 proving a weak inhomogeneous version; it is unrefereed and has no formal proof.',
    source: 'Koukoulopoulos and Maynard, Annals of Mathematics 192 (2020)',
    lesson: 'metric-theory',
  },
  {
    id: 'pi-measure',
    title: 'The irrationality exponent of π',
    kind: 'checked',
    summary: 'μ(π) = 2: OpenAI, 2026, with a machine-checked Lean proof; not yet refereed.',
    detail: 'The best bound in a refereed journal is 7.103 (Zeilberger and Zudilin, 2020). OpenAI’s manuscript dated 24 September 2026 proves |π − p/q| ≥ q^(−2−ε) for all large q, and its complete Lean proof was rebuilt and checked independently by MathVet (8 October) and Toledo (10 October). A second Lean proof, released on 12 December and checked by Andrew Sutherland, gives exponent 2 for every irrational real number built from a wide family of integrals that contains π and the logarithms of rational numbers, so log 2 and log 3 are covered too.',
    source: 'github.com/openai/math, entries 017 and 382; Sutherland, math.mit.edu/~drew/leopoldt; MathWorld, Irrationality Measure; Zeilberger and Zudilin, Moscow J. Combin. Number Theory 9 (2020)',
    lesson: 'irrationality-measures',
  },
  {
    id: 'littlewood',
    title: 'Littlewood’s conjecture',
    kind: 'open',
    summary: 'Open; the exceptions have Hausdorff dimension zero (2006).',
    detail: 'Einsiedler, Katok and Lindenstrauss proved the dimension-zero result by measure rigidity. The p-adic version (de Mathan and Teulié, 2004, who proved it for quadratic irrationals) is also open. A 2026 preprint by Aka, Gorodnik, Vishe and Yifrach proves a fully inhomogeneous p-adic version for almost every α and for every quadratic irrational; it is not yet refereed.',
    source: 'Einsiedler, Katok and Lindenstrauss, Annals 164 (2006); Aka, Gorodnik, Vishe and Yifrach, arXiv:2609.26137',
    lesson: 'littlewoods-conjecture',
  },
  {
    id: 'markov',
    title: 'Markov’s uniqueness conjecture',
    kind: 'open',
    summary: 'Open: is each Markov number the largest entry of only one triple?',
    detail: 'Frobenius asked in 1913. It is known when the Markov number is a prime power (Baragar, Button and Schmutz, 1996–98) and checked by computer far beyond any practical range, but unproved in general.',
    source: 'Aigner, Markov’s Theorem and 100 Years of the Uniqueness Conjecture (2013)',
    lesson: 'the-golden-ratio-is-hardest',
  },
  {
    id: 'alpoge',
    title: 'Effective Roth, Ridout and subspace, with Claude',
    kind: 'checked',
    summary: 'Announced 7 December 2026 as statements; Lean proofs followed on the 12th, and every check passes.',
    detail: 'Levent Alpöge (Anthropic) announced that he and a colleague, working with Claude, had proofs of a list of results including effective versions of Roth’s theorem, Ridout’s theorem and the subspace theorem, with explicit (enormous) bounds. The first release held statements only. The Lean proofs followed on 12 December, and Andrew Sutherland (MIT) checked them independently: Lean accepts all of them. Mathematicians have not yet refereed the arguments, or confirmed that every formal statement says what it should.',
    source: 'Announcement on X, 7 December 2026; Sutherland, math.mit.edu/~drew/alpoge-anon-claude (updated 16 December 2026)',
    lesson: 'ineffectivity',
  },
];

/** The statement files used in Where It Stands: [name, lines, sorry count], read from the first archive on 8 December 2026. The proofs came later. */
export const DIOPHANTINE_STATEMENT_FILES: readonly (readonly [string, number, number])[] = [
  ['EffectiveRoth', 29, 1],
  ['EffectiveRidout', 55, 1],
  ['EffectiveSubspace', 77, 1],
];

/**
 * EffectiveRoth.lean: for f ∈ ℤ[x] irreducible of degree d ≥ 2 with root α, every n ≥ 0 and every
 * x/y with y > 0 and
 *   log y ≥ T(d, n)·(1 + log ‖f‖₁),   T(d, n) = 2^(2⁶⁴·(n+1)⁶·(⌊log₂(d(n+1))⌋ + 2)⁵),
 * the theorem is |α − x/y| > y^(−2 − 1/(n+1)). So every exception has log y below the threshold.
 * Returns log₁₀ log₁₀ of the bound on y (log₁₀ of its digit count), since the bound itself is far
 * beyond writing down.
 */
export function rothThreshold(d: number, n: number, coeffNorm: number) {
  const dd = Math.max(2, Math.min(1000, Math.floor(Number.isFinite(d) ? d : 2)));
  const nn = Math.max(0, Math.min(1000, Math.floor(Number.isFinite(n) ? n : 0)));
  const L = Math.floor(Math.log2(dd * (nn + 1)));
  // log₂ T = 2⁶⁴·(n+1)⁶·(L+2)⁵
  const log2T = 2 ** 64 * (nn + 1) ** 6 * (L + 2) ** 5;
  const log10T = log2T * Math.log10(2);
  // log y < T·(1 + ln H)  ⇒  log₁₀ y < T·(1 + ln H)/ln 10, so log₁₀(digits of y) ≈ log₁₀ T + log₁₀((1 + ln H)/ln 10)
  const H = Math.max(1, coeffNorm);
  const log10Digits = log10T + Math.log10((1 + Math.log(H)) / Math.LN10);
  return { epsilon: 1 / (nn + 1), log2T, log10T, log10Digits };
}

/**
 * EffectiveRidout.lean: C(d, t) = 2^(((d + t + 2)^((2d + 4)^(24(t+1)² + 2)) + 2)^16000), with
 * ε = 1/(t + 1). Returns log₂ log₂ log₂ C (≈ log₂ 16000 + (24(t+1)² + 2)·log₂(2d + 4) + log₂ log₂(d + t + 2)).
 */
export function ridoutThreshold(d: number, t: number) {
  const dd = Math.max(2, Math.min(1000, Math.floor(Number.isFinite(d) ? d : 2)));
  const tt = Math.max(0, Math.min(100, Math.floor(Number.isFinite(t) ? t : 0)));
  const e = 24 * (tt + 1) ** 2 + 2;
  // log₂ log₂ C = 16000·log₂(X + 2), X = (d+t+2)^((2d+4)^e); log₂ X = (2d+4)^e · log₂(d+t+2)
  const log2log2X = e * Math.log2(2 * dd + 4) + Math.log2(Math.log2(dd + tt + 2));
  const log2log2log2C = Math.log2(16000) + log2log2X;
  return { epsilon: 1 / (tt + 1), log2log2log2C };
}

/**
 * EffectiveSubspace.lean: singleBound(n, R, d, t) = 2^((16(n+R+1))^(3n+70)·((d+1)⁷(t+1)⁶(⌊log₂((d+1)(t+1))⌋+1)⁷)),
 * for n variables, R linear forms, a number field of degree d and ε = 1/(t+1). Solutions with
 * height above singleBound·(1 + heights of the forms + log|disc| + …) lie in a hyperplane of
 * height at most 4ⁿ(n+1)²(1 + height of the forms). Returns log₁₀ log₂ of the bound.
 */
export function subspaceThreshold(n: number, R: number, d: number, t: number) {
  const nn = Math.max(2, Math.min(50, Math.floor(Number.isFinite(n) ? n : 2)));
  const RR = Math.max(nn, Math.min(100, Math.floor(Number.isFinite(R) ? R : nn)));
  const dd = Math.max(1, Math.min(100, Math.floor(Number.isFinite(d) ? d : 1)));
  const tt = Math.max(0, Math.min(100, Math.floor(Number.isFinite(t) ? t : 0)));
  const L = Math.floor(Math.log2((dd + 1) * (tt + 1)));
  const log10log2 = (3 * nn + 70) * Math.log10(16 * (nn + RR + 1)) + Math.log10((dd + 1) ** 7 * (tt + 1) ** 6 * (L + 1) ** 7);
  return { epsilon: 1 / (tt + 1), log10log2 };
}

export interface TimelineEvent {
  year: number;
  who: string;
  what: string;
  kind: 'effective' | 'ineffective' | 'metric' | 'checked';
}

export const TIMELINE: readonly TimelineEvent[] = [
  { year: 1842, who: 'Dirichlet', what: 'Every irrational has infinitely many p/q within 1/q²', kind: 'effective' },
  { year: 1844, who: 'Liouville', what: 'Exponent d for algebraic numbers of degree d; the first transcendental numbers', kind: 'effective' },
  { year: 1880, who: 'Markov', what: 'The Lagrange spectrum below 3 and the Markov numbers', kind: 'effective' },
  { year: 1891, who: 'Hurwitz', what: '1/(√5·q²), best possible because of φ', kind: 'effective' },
  { year: 1909, who: 'Thue', what: 'Exponent d/2 + 1; Thue equations have finitely many solutions', kind: 'ineffective' },
  { year: 1921, who: 'Siegel', what: 'Exponent about 2√d', kind: 'ineffective' },
  { year: 1924, who: 'Khintchine', what: 'Almost every number: Σψ(q) decides', kind: 'metric' },
  { year: 1947, who: 'Dyson, Gelfond', what: 'Exponent √(2d)', kind: 'ineffective' },
  { year: 1955, who: 'Roth', what: 'Exponent 2 + ε: Fields Medal 1958', kind: 'ineffective' },
  { year: 1957, who: 'Ridout', what: 'Roth with prime-power denominators', kind: 'ineffective' },
  { year: 1966, who: 'Baker', what: 'Linear forms in logarithms; effective Thue (1968); Fields Medal 1970', kind: 'effective' },
  { year: 1972, who: 'Schmidt', what: 'The subspace theorem', kind: 'ineffective' },
  { year: 1978, who: 'Apéry', what: 'ζ(3) is irrational', kind: 'effective' },
  { year: 1997, who: 'Bennett', what: '|∛2 − p/q| > ¼·q^(−5/2), every q', kind: 'effective' },
  { year: 2006, who: 'Einsiedler, Katok, Lindenstrauss', what: 'Littlewood exceptions have dimension zero', kind: 'metric' },
  { year: 2019, who: 'Koukoulopoulos, Maynard', what: 'The Duffin–Schaeffer conjecture', kind: 'metric' },
  { year: 2020, who: 'Zeilberger, Zudilin', what: 'μ(π) ≤ 7.1032', kind: 'effective' },
  { year: 2026, who: 'Alpöge, with Claude', what: 'Effective Roth, Ridout and subspace, proved in Lean; not yet refereed', kind: 'checked' },
];

/** log₂ T(d, n) = 2⁶⁴·(n+1)⁶·(⌊log₂(d(n+1))⌋ + 2)⁵ exactly, the exponent in EffectiveRoth.lean’s threshold. */
export function rothLog2TExact(d: number, n: number): bigint {
  const dd = Math.max(2, Math.min(1000, Math.floor(Number.isFinite(d) ? d : 2)));
  const nn = Math.max(0, Math.min(1000, Math.floor(Number.isFinite(n) ? n : 0)));
  // Nat.log 2 m = ⌊log₂ m⌋, computed exactly from the bit length.
  const L = (dd * (nn + 1)).toString(2).length - 1;
  return BigInt(2) ** BigInt(64) * BigInt(nn + 1) ** BigInt(6) * BigInt(L + 2) ** BigInt(5);
}

/** ‖f‖₁, the sum of the absolute values of the coefficients, as EffectiveRoth.lean uses it. */
export function coefficientNorm(poly: readonly number[]): number {
  return poly.reduce((s, c) => s + Math.abs(c), 0);
}

/**
 * log₁₀ log₁₀ log₁₀ q from log₁₀ q, for drawing numbers of wildly different sizes on one axis.
 * Values of q below 10¹⁰ (where the triple logarithm is not defined or negative) return −1.
 */
export function tripleLog10(log10q: number): number {
  if (!(log10q > 10)) return -1;
  return Math.log10(Math.log10(log10q));
}

/**
 * The best exponent μ known, at the end of a given year, for which |α − p/q| < q^(−μ) has only
 * finitely many solutions for every algebraic α of degree d ≥ 3, by any proof: Liouville d (1844),
 * Thue d/2 + 1 (1909), Siegel min over 1 ≤ s ≤ d − 1 of d/(s + 1) + s (1921), Dyson and Gelfond
 * √(2d) (1947), Roth 2 (1955; 2 + ε for every ε > 0, drawn as 2).
 */
export function bestExponentAt(d: number, year: number): { mu: number; who: string } {
  const dd = Math.max(3, Math.min(100, Math.floor(Number.isFinite(d) ? d : 3)));
  let best = { mu: dd, who: 'Liouville' };
  const consider = (y: number, mu: number, who: string) => {
    if (year >= y && mu < best.mu - 1e-12) best = { mu, who };
  };
  consider(1909, dd / 2 + 1, 'Thue');
  let siegel = Infinity;
  for (let s = 1; s <= dd - 1; s++) siegel = Math.min(siegel, dd / (s + 1) + s);
  consider(1921, siegel, 'Siegel');
  consider(1947, Math.sqrt(2 * dd), 'Dyson and Gelfond');
  consider(1955, 2, 'Roth');
  return best;
}
