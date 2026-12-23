/**
 * What is known about the Riemann hypothesis, as sourced data and as formulas.
 *
 * The data records what older methods had reached before the hypothesis was
 * proved by a machine-checked proof on 20 November 2026, the proof and its
 * certification, which other families of L-functions are covered, and the dated
 * items that come next (refereeing, the Clay Institute’s decision). The older
 * results were checked against their sources on 23 November 2026; the status
 * board, the families and the record of claims were read again on AS_OF.
 *
 * Heights are passed as ln t wherever a formula has to work far beyond the
 * range of a double (the two families of zero-free region only change places
 * near t = 10^5500).
 */
import { findRoot } from './numerics';
import { hardyZ, meanZeroSpacing, zeroCountSmooth } from './zeta';

/** The date the status board, the families and the record of claims were last checked. */
export const AS_OF = '23 December 2026';

/** How a statement is known. Every entry in this file carries exactly one of these. */
export const STATUSES = [
  'proved',
  'formally-verified',
  'preprint',
  'consequence',
  'numerical',
  'conjectured',
  'claimed',
  'never-published',
  'withdrawn',
  'not-accepted',
  'record',
  'anecdote',
] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  proved: 'proved and published',
  'formally-verified': 'proved (machine-checked)',
  preprint: 'preprint',
  consequence: 'follows from the 2026 proof',
  numerical: 'verified numerically',
  conjectured: 'conjecture',
  claimed: 'claimed, not yet assessed',
  'never-published': 'announced, never produced',
  withdrawn: 'withdrawn',
  'not-accepted': 'not accepted',
  record: 'matter of record',
  anecdote: 'anecdote',
};

/** A dated, attributed, sourced statement. `year` is a year or a [first, last] range. */
export interface Entry {
  id: string;
  year: number | [number, number];
  people: string;
  status: Status;
  text: string;
  sources: string[];
}

export function firstYear(entry: { year: number | [number, number] }): number {
  return typeof entry.year === 'number' ? entry.year : entry.year[0];
}

// Sources used more than once.
const SRC = {
  leanStatement: 'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/',
  remark: 'https://alpo.ge/remark.pdf',
  sutherland: 'https://math.mit.edu/~drew/grh/',
  sutherlandShort: 'https://math.mit.edu/~drew/shortgrh/',
  sutherlandErh: 'https://math.mit.edu/~drew/erh/',
  sutherlandAlpoge: 'https://math.mit.edu/~drew/alpoge-anon-claude/',
  sutherlandBsd: 'https://math.mit.edu/~drew/openai-bsd/',
  sutherlandTalk: 'https://math.mit.edu/~drew/RHextended.pdf',
  rubinstein: 'https://mrubinst.github.io/grh-lean-verification/',
  rubinsteinErh: 'https://mrubinst.github.io/openai-erh-lean-check/',
  rubinsteinGuides: 'https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/',
  sernau: 'https://github.com/lsernau/grh-lean',
  liuDirichlet: 'https://arxiv.org/abs/2611.38136',
  liuFields: 'https://arxiv.org/abs/2612.00545',
  banks: 'https://arxiv.org/abs/2612.09198',
  axiom: 'https://github.com/AxiomMath/erh-totally-real',
  openaiHistory: 'https://github.com/openai/math/blob/main/history.md',
  openaiErhScope: 'https://github.com/openai/math/blob/main/lean/docs/384.md',
  openaiErhPaper: 'https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/paper.pdf',
  tao: 'https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/',
  quantaNovember: 'https://www.quantamagazine.org/update/169569/',
  quantaDecember: 'https://www.quantamagazine.org/the-year-mathematics-changed-forever-20261223/',
  quantaOctober: 'https://www.quantamagazine.org/ai-proved-the-quasi-riemann-hypothesis-what-happens-now-20261019/',
  sciAm: 'https://www.scientificamerican.com/article/anthropic-mathematician-claims-to-prove-riemann-hypothesis-most-famous-problem-in-all-of-math/',
  clayProblems: 'https://www.claymath.org/millennium-problems/',
  clayRules: 'https://www.claymath.org/wp-content/uploads/2022/03/millennium_prize_rules_0.pdf',
  clayProblem: 'https://www.claymath.org/millennium/riemann-hypothesis/',
  clayUpdate: 'https://www.claymath.org/news/millennium-prize-problems-update-2/',
  bombieri: 'https://www.claymath.org/wp-content/uploads/2022/05/riemann.pdf',
  conrey: 'https://www.ams.org/notices/200303/fea-conrey-web.pdf',
  wikipedia: 'https://en.wikipedia.org/wiki/Riemann_hypothesis',
  plattTrudgian: 'https://arxiv.org/abs/2004.09765',
  mty: 'https://arxiv.org/abs/2212.06867',
  bty: 'https://arxiv.org/abs/2603.21490',
  bellotti: 'https://arxiv.org/abs/2306.10680',
  ford: 'https://ford126.web.illinois.edu/wwwpapers/zeros.pdf',
  guthMaynard: 'https://annals.math.princeton.edu/2026/203-2/p06',
  guthMaynardArxiv: 'https://arxiv.org/abs/2405.20552',
  densityDatabase: 'https://teorth.github.io/expdb/blueprint/zero-density-chapter.html',
  growthDatabase: 'https://teorth.github.io/expdb/blueprint/zeta-growth-chapter.html',
  bourgain: 'https://www.ams.org/jams/2017-30-01/S0894-0347-2016-00860-3/',
  alpogeFurman: 'https://arxiv.org/abs/2608.13637',
  lamzouri: 'https://arxiv.org/abs/2609.02882',
  anthropicZeta: 'https://www.anthropic.com/research/riemann-zeta',
  przz: 'https://arxiv.org/abs/1802.10521',
  rodgersTao: 'https://arxiv.org/abs/1801.05914',
  polymath: 'https://arxiv.org/abs/1904.12438',
  brent: 'https://arxiv.org/abs/2106.07269',
};

/* ------------------------------------------------------------------ */
/* The verified height                                                 */
/* ------------------------------------------------------------------ */

/** The height up to which every zero has been rigorously shown to lie on the line. */
export const VERIFIED_HEIGHT = {
  id: 'platt-trudgian',
  year: 2021,
  people: 'David Platt and Timothy Trudgian',
  status: 'numerical' as Status,
  height: 3e12,
  zeros: 1.2363e13,
  text: 'Every zero with imaginary part between 0 and 3 × 10¹² has real part ½: about 1.2 × 10¹³ zeros, checked with interval arithmetic so that rounding cannot hide a mistake.',
  sources: [SRC.plattTrudgian, SRC.wikipedia],
};

/* ------------------------------------------------------------------ */
/* Zero-free regions                                                   */
/* ------------------------------------------------------------------ */

export type RegionFamily = 'classical' | 'vinogradov-korobov';

/** A region σ > 1 − width(t) proved to contain no zeros, for t ≥ validFrom. */
export interface ZeroFreeRegion extends Entry {
  family: RegionFamily;
  /** R in 1/(R ln t), or c in 1/(c (ln t)^(2/3) (ln ln t)^(1/3)). */
  constant: number;
  validFrom: number;
}

/** 1/(R ln t): the shape de la Vallée Poussin proved in 1899. */
export function classicalWidth(constant: number, lnT: number): number {
  return 1 / (constant * lnT);
}

/** 1/(c (ln t)^(2/3) (ln ln t)^(1/3)): the shape Vinogradov and Korobov proved in 1958. */
export function vinogradovKorobovWidth(constant: number, lnT: number): number {
  return 1 / (constant * lnT ** (2 / 3) * Math.cbrt(Math.log(lnT)));
}

export const ZERO_FREE_REGIONS: ZeroFreeRegion[] = [
  {
    id: 'ford-2002',
    year: 2002,
    people: 'Kevin Ford',
    status: 'proved',
    family: 'vinogradov-korobov',
    constant: 57.54,
    validFrom: 3,
    text: 'No zeros with 1 − σ ≤ 1/(57.54 (ln t)^(2/3) (ln ln t)^(1/3)) for t ≥ 3: the first fully explicit region of Vinogradov and Korobov’s shape that holds at every height.',
    sources: [SRC.ford, SRC.mty],
  },
  {
    id: 'kadiri-2005',
    year: 2005,
    people: 'Habiba Kadiri',
    status: 'proved',
    family: 'classical',
    constant: 5.69693,
    validFrom: 2,
    text: 'No zeros with 1 − σ < 1/(5.69693 ln t) for t ≥ 2.',
    sources: [SRC.mty],
  },
  {
    id: 'bellotti-2023',
    year: 2023,
    people: 'Chiara Bellotti',
    status: 'proved',
    family: 'vinogradov-korobov',
    constant: 54.004,
    validFrom: 3,
    text: 'No zeros with 1 − σ ≤ 1/(54.004 (ln t)^(2/3) (ln ln t)^(1/3)) for t ≥ 3, from a sharper explicit bound for the size of ζ near the line σ = 1.',
    sources: [SRC.bellotti],
  },
  {
    id: 'mty-2024-classical',
    year: 2024,
    people: 'Michael Mossinghoff, Timothy Trudgian and Andrew Yang',
    status: 'proved',
    family: 'classical',
    constant: 5.558691,
    validFrom: 2,
    text: 'No zeros with 1 − σ ≤ 1/(5.558691 ln t) for t ≥ 2.',
    sources: [SRC.mty],
  },
  {
    id: 'mty-2024-vk',
    year: 2024,
    people: 'Michael Mossinghoff, Timothy Trudgian and Andrew Yang',
    status: 'proved',
    family: 'vinogradov-korobov',
    constant: 55.241,
    validFrom: 3,
    text: 'No zeros with 1 − σ ≤ 1/(55.241 (ln t)^(2/3) (ln ln t)^(1/3)) for t ≥ 3.',
    sources: [SRC.mty],
  },
  {
    id: 'bty-2026',
    year: 2026,
    people: 'Chiara Bellotti, Timothy Trudgian and Andrew Yang',
    status: 'preprint',
    family: 'classical',
    constant: 4.896,
    validFrom: 3,
    text: 'No zeros with 1 − σ ≤ 1/(4.896 ln t) for t ≥ 3, using ideas from Heath-Brown’s work on Linnik’s constant. Posted in March 2026.',
    sources: [SRC.bty],
  },
];

/** Width of one stored region at height t (as ln t), or 0 below the height from which it is proved. */
export function regionWidth(region: ZeroFreeRegion, lnT: number): number {
  if (lnT < Math.log(region.validFrom)) return 0;
  return region.family === 'classical'
    ? classicalWidth(region.constant, lnT)
    : vinogradovKorobovWidth(region.constant, lnT);
}

/** The stored region with the smallest constant in a family: the widest at every height. */
export function bestRegion(family: RegionFamily): ZeroFreeRegion {
  return ZERO_FREE_REGIONS.filter((r) => r.family === family).reduce((a, b) => (b.constant < a.constant ? b : a));
}

/** The widest stored zero-free region at height t (as ln t). */
export function bestZeroFreeWidth(lnT: number): { width: number; region: ZeroFreeRegion } {
  let best = ZERO_FREE_REGIONS[0];
  let width = -1;
  for (const region of ZERO_FREE_REGIONS) {
    const w = regionWidth(region, lnT);
    if (w > width) {
      width = w;
      best = region;
    }
  }
  return { width, region: best };
}

/**
 * ln t at which the best Vinogradov–Korobov region stored here overtakes the
 * best classical one. Setting 1/(R L) = 1/(c L^(2/3) (ln L)^(1/3)) with
 * L = ln t gives L = (c/R)³ ln L, solved here numerically.
 */
export function regionCrossoverLnT(): number {
  const classical = bestRegion('classical');
  const vk = bestRegion('vinogradov-korobov');
  return findRoot((L) => regionWidth(vk, L) - regionWidth(classical, L), 10, 1e7, 1e-6, 400);
}

/* ------------------------------------------------------------------ */
/* Landmarks on the map of the strip                                   */
/* ------------------------------------------------------------------ */

/** The half-plane claimed zero-free by the preprints of October 2026 (the “quasi-Riemann hypothesis”). */
export const QUASI_RIEMANN_EDGE = 7 / 8;

export const STRIP_LANDMARKS: Entry[] = [
  {
    id: 'edge-1896',
    year: 1896,
    people: 'Jacques Hadamard; Charles-Jean de la Vallée Poussin',
    status: 'proved',
    text: 'ζ has no zeros on the line σ = 1. This statement is equivalent to the prime number theorem, which both proved that year, independently.',
    sources: [SRC.wikipedia, SRC.bombieri],
  },
  {
    id: 'classical-1899',
    year: 1899,
    people: 'Charles-Jean de la Vallée Poussin',
    status: 'proved',
    text: 'There is a constant C with no zeros in the region 1 − σ < C/ln t. Every later “classical” region has this shape with a better constant.',
    sources: [SRC.wikipedia, SRC.mty],
  },
  {
    id: 'bohr-landau-1914',
    year: 1914,
    people: 'Harald Bohr and Edmund Landau',
    status: 'proved',
    text: 'For any δ > 0, all but a vanishing proportion of the zeros lie within δ of the critical line. It says nothing about any individual zero.',
    sources: [SRC.wikipedia],
  },
  {
    id: 'vinogradov-korobov-1958',
    year: 1958,
    people: 'Ivan Vinogradov; Nikolai Korobov',
    status: 'proved',
    text: 'No zeros with 1 − σ < c/((ln t)^(2/3) (ln ln t)^(1/3)) for large t. Since then only the constant has been improved, never the shape.',
    sources: [SRC.ford, SRC.bellotti],
  },
  {
    id: 'quasi-rh-2026',
    year: 2026,
    people: 'OpenAI (an unnamed internal model; no individual authors)',
    status: 'claimed',
    text: 'Two preprints released on 6 October 2026 claim a zero-free half-plane: σ > 7/8 (199 pages, dated 30 September, with a Lean formalisation) and σ > 11/12 (49 pages, the version mathematicians studied). Quanta reported on 19 October that experts largely agreed the result was correct, with human write-ups circulating privately and none published. Both statements are consequences of the proof released in November.',
    sources: [SRC.quantaOctober, 'https://arxiv.org/abs/2610.20058', SRC.wikipedia],
  },
  {
    id: 'formal-proof-2026',
    year: 2026,
    people: 'Levent Alpöge, working with the AI system Claude',
    status: 'formally-verified',
    text: 'The proof of the full statement, released as a Lean library on 20 November 2026: every zero in the strip is on the line. The Lean FRO and the Mathlib Initiative certified on 21 November that it proves Mathlib’s statement of the hypothesis.',
    sources: [SRC.leanStatement, SRC.remark],
  },
];

/* ------------------------------------------------------------------ */
/* Zero-density estimates                                              */
/* ------------------------------------------------------------------ */

/**
 * A zero-density estimate: N(σ, T), the number of zeros with real part at
 * least σ and height at most T, is at most T^(A(σ)(1 − σ) + o(1)).
 */
export interface DensityResult extends Entry {
  /** The formula for A(σ) as text, for display. */
  formula: string;
  exponent: (sigma: number) => number;
}

export const DENSITY_RESULTS: DensityResult[] = [
  {
    id: 'ingham-1940',
    year: 1940,
    people: 'Albert Ingham',
    status: 'proved',
    formula: '3/(2 − σ)',
    exponent: (sigma) => 3 / (2 - sigma),
    text: 'A(σ) ≤ 3/(2 − σ). The best of these three for σ up to 7/10.',
    sources: [SRC.densityDatabase],
  },
  {
    id: 'huxley-1972',
    year: 1972,
    people: 'Martin Huxley',
    status: 'proved',
    formula: '3/(3σ − 1)',
    exponent: (sigma) => 3 / (3 * sigma - 1),
    text: 'A(σ) ≤ 3/(3σ − 1). With Ingham’s estimate this gave A ≤ 12/5 for every σ, the record for 52 years.',
    sources: [SRC.densityDatabase],
  },
  {
    id: 'guth-maynard-2024',
    year: 2024,
    people: 'Larry Guth and James Maynard',
    status: 'proved',
    formula: '15/(3 + 5σ)',
    exponent: (sigma) => 15 / (3 + 5 * sigma),
    text: 'A(σ) ≤ 15/(3 + 5σ), from a new bound on how often a Dirichlet polynomial of length N can be as large as N^(3/4). Posted in May 2024 and published in the Annals of Mathematics in 2026: N(σ, T) ≤ T^(30(1 − σ)/13 + o(1)).',
    sources: [SRC.guthMaynard, SRC.guthMaynardArxiv, SRC.densityDatabase],
  },
];

/** The density hypothesis: A(σ) ≤ 2 for every σ. Weaker than the Riemann hypothesis, and so a theorem since November 2026. */
export const DENSITY_HYPOTHESIS: Entry & { exponent: number } = {
  id: 'density-hypothesis',
  year: 1940,
  people: 'named by Ingham’s generation; no single author',
  status: 'consequence',
  exponent: 2,
  text: 'The density hypothesis: A(σ) ≤ 2 for every σ between ½ and 1. It gives primes in intervals almost as short as the Riemann hypothesis does. It was a conjecture until November 2026; it is implied by the Lindelöf hypothesis, and so by the Riemann hypothesis.',
  sources: [SRC.densityDatabase],
};

/** The density results known by the end of a given year. */
export function densityResultsBy(year: number): DensityResult[] {
  return DENSITY_RESULTS.filter((r) => firstYear(r) <= year);
}

/** The smallest of the given bounds at σ: the curve the chart draws in bold. */
export function densityEnvelope(sigma: number, results: DensityResult[] = DENSITY_RESULTS): number {
  let best = Infinity;
  for (const r of results) {
    const a = r.exponent(sigma);
    if (a > 0 && a < best) best = a;
  }
  return best;
}

/** The σ in (½, 1) at which two bounds agree, found by solving A₁(σ) = A₂(σ). */
export function densityCrossover(a: DensityResult, b: DensityResult): number {
  return findRoot((sigma) => a.exponent(sigma) - b.exponent(sigma), 0.51, 0.99, 1e-13);
}

/**
 * The largest value of the envelope over ½ ≤ σ ≤ 1 and where it is attained:
 * the single exponent A for which N(σ, T) ≤ T^(A(1 − σ) + o(1)) at every σ.
 */
export function worstCaseDensity(results: DensityResult[] = DENSITY_RESULTS): { sigma: number; exponent: number } {
  const f = (sigma: number) => densityEnvelope(sigma, results);
  const steps = 2000;
  let at = 0.5;
  for (let i = 0; i <= steps; i++) {
    const sigma = 0.5 + (0.5 * i) / steps;
    if (f(sigma) > f(at)) at = sigma;
  }
  // The envelope rises to a single peak near the grid maximum: close in on it by ternary search.
  let lo = Math.max(0.5, at - 0.5 / steps);
  let hi = Math.min(1, at + 0.5 / steps);
  for (let i = 0; i < 80; i++) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (f(a) < f(b)) lo = a;
    else hi = b;
  }
  const sigma = (lo + hi) / 2;
  return { sigma, exponent: f(sigma) };
}

/**
 * If N(σ, T) ≤ T^(A(1 − σ) + o(1)) for every σ, the prime number theorem holds
 * in every interval [x, x + x^θ] with θ > 1 − 1/A.
 */
export function shortIntervalExponent(densityExponent: number): number {
  return 1 - 1 / densityExponent;
}

/** ln of the main term of N(T) = (T/2π) ln(T/2πe), the number of zeros up to height T. */
export function lnZeroCount(lnT: number): number {
  const lnScaled = lnT - Math.log(2 * Math.PI);
  return lnScaled + Math.log(Math.max(lnScaled - 1, 1e-9));
}

/**
 * log₁₀ of the largest share of the zeros up to height T that a density
 * exponent A allows to have real part ≥ σ, reading the bound T^(A(1 − σ)) at
 * face value (the o(1) and the constant are ignored). Never more than 0.
 */
export function log10ShareAllowed(densityExponent: number, sigma: number, lnT: number): number {
  return Math.min(0, (densityExponent * (1 - sigma) * lnT - lnZeroCount(lnT)) / Math.LN10);
}

export const SHORT_INTERVAL_LANDMARKS: (Entry & { theta: number })[] = [
  {
    id: 'huxley-intervals',
    year: 1972,
    people: 'Martin Huxley',
    status: 'proved',
    theta: 7 / 12,
    text: 'The interval [x, x + x^θ] holds the expected number of primes, x^θ/ln x, for every θ > 7/12 and all large x.',
    sources: [SRC.densityDatabase, SRC.guthMaynardArxiv],
  },
  {
    id: 'guth-maynard-intervals',
    year: 2024,
    people: 'Larry Guth and James Maynard',
    status: 'proved',
    theta: 17 / 30,
    text: 'The same asymptotic count for every θ > 17/30.',
    sources: [SRC.guthMaynard, SRC.guthMaynardArxiv],
  },
  {
    id: 'rh-intervals',
    year: 1920,
    people: 'Harald Cramér',
    status: 'consequence',
    theta: 1 / 2,
    text: 'Cramér showed in 1920 that the hypothesis makes the gap after a prime p at most a constant times √p ln p, so θ can be anything above ½. Since November 2026 this is a theorem.',
    sources: ['https://en.wikipedia.org/wiki/Prime_gap'],
  },
];

/* ------------------------------------------------------------------ */
/* Towards the Lindelöf hypothesis                                     */
/* ------------------------------------------------------------------ */

/** Exponents μ for which |ζ(½ + it)| is known to be at most t^(μ + ε). */
export const LINDELOF_EXPONENTS: (Entry & { exponent: number; fraction: string })[] = [
  {
    id: 'convexity',
    year: 1908,
    people: 'Ernst Lindelöf (the convexity bound)',
    status: 'proved',
    exponent: 1 / 4,
    fraction: '1/4',
    text: 'The bound that follows from the functional equation alone, with no arithmetic.',
    sources: [SRC.growthDatabase],
  },
  {
    id: 'weyl-hardy-littlewood',
    year: 1921,
    people: 'Hermann Weyl; G. H. Hardy and J. E. Littlewood',
    status: 'proved',
    exponent: 1 / 6,
    fraction: '1/6',
    text: 'The first saving over convexity, from Weyl’s method for exponential sums.',
    sources: [SRC.growthDatabase],
  },
  {
    id: 'bourgain-2017',
    year: 2017,
    people: 'Jean Bourgain',
    status: 'proved',
    exponent: 13 / 84,
    fraction: '13/84',
    text: 'The record by direct methods: 13/84 ≈ 0.1548, from decoupling. A century of work moved the exponent from 0.1667 to 0.1548.',
    sources: [SRC.bourgain, SRC.growthDatabase],
  },
  {
    id: 'lindelof-hypothesis',
    year: 1908,
    people: 'Ernst Lindelöf',
    status: 'consequence',
    exponent: 0,
    fraction: '0',
    text: 'The Lindelöf hypothesis: every positive exponent works. It follows from the Riemann hypothesis, so since November 2026 it is a theorem.',
    sources: [SRC.growthDatabase],
  },
];

/* ------------------------------------------------------------------ */
/* The proportion of zeros on the line                                 */
/* ------------------------------------------------------------------ */

/**
 * A step in the history of “how many zeros are on the line”. `proportion` is
 * the proved lower bound for the share of all zeros that lie on the line, or
 * null where the result gives no positive share.
 */
export interface ProportionResult extends Entry {
  proportion: number | null;
  /** What the result says, in a few words, for the bar’s caption. */
  headline: string;
  method: string;
}

export const PROPORTION_TIMELINE: ProportionResult[] = [
  {
    id: 'hardy-1914',
    year: 1914,
    people: 'G. H. Hardy',
    status: 'proved',
    proportion: null,
    headline: 'infinitely many',
    method: 'Compare ∫ Z(t) dt with ∫ |Z(t)| dt over long ranges: the first is too small for Z to keep one sign.',
    text: 'Infinitely many zeros lie on the critical line. No count, and so no share of the total.',
    sources: [SRC.wikipedia, SRC.conrey],
  },
  {
    id: 'hardy-littlewood-1921',
    year: 1921,
    people: 'G. H. Hardy and J. E. Littlewood',
    status: 'proved',
    proportion: null,
    headline: 'at least a constant × T up to height T',
    method: 'The same comparison on short pieces of fixed length: most pieces are forced to contain a sign change.',
    text: 'At least a constant times T zeros on the line up to height T. There are about (T/2π) ln T zeros in all, so this is a share that shrinks to nothing.',
    sources: [SRC.wikipedia, SRC.conrey],
  },
  {
    id: 'selberg-1942',
    year: 1942,
    people: 'Atle Selberg',
    status: 'proved',
    proportion: null,
    headline: 'a positive proportion (very small, not computed)',
    method: 'Multiply ζ by a mollifier, a short Dirichlet polynomial imitating 1/ζ, so that pieces as short as the zero spacing can be used.',
    text: 'A positive proportion of the zeros are on the line: at least a constant times T ln T up to height T. The constant was tiny and Selberg did not compute it.',
    sources: [SRC.wikipedia, SRC.conrey],
  },
  {
    id: 'levinson-1974',
    year: 1974,
    people: 'Norman Levinson',
    status: 'proved',
    proportion: 1 / 3,
    headline: 'more than one third',
    method: 'Count zeros of a combination of ζ and ζ′ to the left of the line by the argument principle, with a mollifier.',
    text: 'More than one third of the zeros are on the critical line.',
    sources: [SRC.wikipedia, SRC.conrey],
  },
  {
    id: 'conrey-1989',
    year: 1989,
    people: 'Brian Conrey',
    status: 'proved',
    proportion: 2 / 5,
    headline: 'more than two fifths',
    method: 'Levinson’s method with a longer mollifier, made possible by estimates for Kloosterman sums.',
    text: 'More than two fifths of the zeros are on the critical line.',
    sources: [SRC.wikipedia, SRC.conrey],
  },
  {
    id: 'bui-conrey-young-2011',
    year: 2011,
    people: 'Hung Bui, Brian Conrey and Matthew Young',
    status: 'proved',
    proportion: 0.41,
    headline: 'more than 41%',
    method: 'A mollifier with two pieces.',
    text: 'More than 41% of the zeros are on the critical line.',
    sources: ['https://arxiv.org/abs/1002.4127'],
  },
  {
    id: 'feng-2012',
    year: 2012,
    people: 'Shaoji Feng',
    status: 'proved',
    proportion: 0.4128,
    headline: 'at least 41.28%',
    method: 'A different two-piece mollifier.',
    text: 'At least 41.28% of the zeros are on the critical line.',
    sources: ['https://arxiv.org/abs/1003.0059'],
  },
  {
    id: 'przz-2020',
    year: 2020,
    people: 'Kyle Pratt, Nicolas Robles, Alexandru Zaharescu and Dirk Zeindler',
    status: 'proved',
    proportion: 5 / 12,
    headline: 'more than five twelfths',
    method: 'The combined mollifiers, with the twisted second moment of ζ computed without unproved hypotheses.',
    text: 'Slightly more than five twelfths of the zeros are on the critical line: the last record of the mollifier method, 46 years after Levinson.',
    sources: [SRC.przz],
  },
  {
    id: 'alpoge-furman-2026',
    year: 2026,
    people: 'Levent Alpöge and Ralph Furman (proof found by the AI system Claude); a second proof by Youness Lamzouri',
    status: 'formally-verified',
    proportion: 0.6725,
    headline: 'more than two thirds (67.25%), all of them simple',
    method: 'No mollifier. Montgomery’s 1973 argument from the pair correlation of zeros, which had assumed the hypothesis, made unconditional by an inequality for a finite piece of Weil’s Hermitian form.',
    text: 'More than 67.25% of the zeros are simple and on the critical line. Announced by Anthropic on 10 August 2026 as found by an unreleased version of Claude; written up by Alpöge and Furman (arXiv, 13 August), formalised in Lean 4, and reproved by Lamzouri in September. Both papers were preprints on 23 December 2026.',
    sources: [SRC.alpogeFurman, SRC.lamzouri, SRC.anthropicZeta],
  },
];

/** The latest entry of the timeline that gives a share: the record by pre-November-2026 methods. */
export function recordProportion(): ProportionResult {
  const withShare = PROPORTION_TIMELINE.filter((r) => r.proportion !== null);
  return withShare[withShare.length - 1];
}

/* ------------------------------------------------------------------ */
/* Forcing zeros onto the line: the Hardy–Littlewood experiment        */
/* ------------------------------------------------------------------ */

/**
 * The window [from, from + length] cut into equal pieces. On each piece J the
 * experiment computes ∫_J Z and ∫_J |Z| by Simpson’s rule on shared samples.
 * If |∫_J Z| < ∫_J |Z| then Z takes both signs on J, so J contains a zero of
 * ζ on the critical line. A piece can certify one zero however many it holds.
 *
 * With positive Simpson weights the test is the same as “the samples in J
 * have both signs”, so in double precision this is a sign-change detector at
 * the sampling step; a proof replaces the samples by mean-value estimates.
 */
export interface LineExperiment {
  from: number;
  length: number;
  pieces: number;
  /** Simpson intervals per piece (even). */
  perPiece: number;
  step: number;
  /** Z at from + k·step, filled in as the experiment advances. */
  samples: Float64Array;
  /** How many samples have been computed. */
  computed: number;
  done: boolean;
}

export function makeLineExperiment(from: number, length: number, pieceLength: number): LineExperiment {
  const pieces = Math.max(1, Math.round(length / pieceLength));
  const exact = length / pieces;
  // At least twelve samples per mean zero spacing, so neighbouring zeros are told apart.
  const fine = meanZeroSpacing(from) / 12;
  const perPiece = Math.max(2, 2 * Math.ceil(exact / fine / 2));
  return {
    from,
    length,
    pieces,
    perPiece,
    step: exact / perPiece,
    samples: new Float64Array(pieces * perPiece + 1),
    computed: 0,
    done: false,
  };
}

/** Compute more samples for up to `budgetMs` milliseconds. Returns true when the window is finished. */
export function advanceLineExperiment(experiment: LineExperiment, budgetMs: number): boolean {
  const start = performance.now();
  const total = experiment.samples.length;
  while (experiment.computed < total) {
    experiment.samples[experiment.computed] = hardyZ(experiment.from + experiment.computed * experiment.step);
    experiment.computed++;
    if (experiment.computed % 4 === 0 && performance.now() - start >= budgetMs) break;
  }
  experiment.done = experiment.computed >= total;
  return experiment.done;
}

export interface LineExperimentResult {
  /** Pieces whose samples are all in. */
  piecesDone: number;
  /** ∫ Z and ∫ |Z| on each finished piece. */
  signed: number[];
  absolute: number[];
  /** Whether each finished piece is forced to contain a zero on the line. */
  forced: boolean[];
  /** Totals over the finished pieces. */
  signedTotal: number;
  absoluteTotal: number;
  forcedCount: number;
  /** Sign changes between neighbouring samples: the zeros on the line the fine grid can see. */
  signChanges: number;
  /** Zeros of ζ in the whole strip expected in the finished part, from N(T) = θ(T)/π + 1. */
  expected: number;
}

export function readLineExperiment(experiment: LineExperiment): LineExperimentResult {
  const { samples, perPiece, step } = experiment;
  const piecesDone = Math.min(experiment.pieces, Math.max(0, Math.floor((experiment.computed - 1) / perPiece)));
  const result: LineExperimentResult = {
    piecesDone,
    signed: [],
    absolute: [],
    forced: [],
    signedTotal: 0,
    absoluteTotal: 0,
    forcedCount: 0,
    signChanges: 0,
    expected: 0,
  };
  for (let piece = 0; piece < piecesDone; piece++) {
    const base = piece * perPiece;
    let signed = 0;
    let absolute = 0;
    for (let k = 0; k <= perPiece; k++) {
      const weight = k === 0 || k === perPiece ? 1 : k % 2 ? 4 : 2;
      signed += weight * samples[base + k];
      absolute += weight * Math.abs(samples[base + k]);
    }
    signed *= step / 3;
    absolute *= step / 3;
    const forced = Math.abs(signed) < absolute * (1 - 1e-12);
    result.signed.push(signed);
    result.absolute.push(absolute);
    result.forced.push(forced);
    result.signedTotal += signed;
    result.absoluteTotal += absolute;
    if (forced) result.forcedCount++;
  }
  const last = piecesDone * perPiece;
  for (let k = 0; k < last; k++) if (samples[k] * samples[k + 1] < 0) result.signChanges++;
  if (piecesDone > 0) {
    result.expected = zeroCountSmooth(experiment.from + last * step) - zeroCountSmooth(experiment.from);
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* The de Bruijn–Newman constant                                       */
/* ------------------------------------------------------------------ */

/** Bounds on Λ reached before the proof. The Riemann hypothesis is the statement Λ ≤ 0, so Λ = 0 since November 2026. */
export const NEWMAN_BOUNDS: (Entry & { bound: 'lower' | 'upper'; value: number })[] = [
  {
    id: 'polymath-2019',
    year: 2019,
    people: 'D. H. J. Polymath (the fifteenth Polymath project)',
    status: 'proved',
    bound: 'upper',
    value: 0.22,
    text: 'Λ ≤ 0.22, from a numerical verification combined with an effective analysis of the heat flow.',
    sources: [SRC.polymath],
  },
  {
    id: 'rodgers-tao-2020',
    year: 2020,
    people: 'Brad Rodgers and Terence Tao',
    status: 'proved',
    bound: 'lower',
    value: 0,
    text: 'Λ ≥ 0 (Newman’s conjecture): the hypothesis is only just true. With the 2026 proof, which gives Λ ≤ 0, the constant is exactly 0.',
    sources: [SRC.rodgersTao],
  },
  {
    id: 'platt-trudgian-newman',
    year: 2021,
    people: 'David Platt and Timothy Trudgian',
    status: 'proved',
    bound: 'upper',
    value: 0.2,
    text: 'Λ ≤ 0.2, a consequence of verifying the hypothesis to height 3 × 10¹².',
    sources: [SRC.wikipedia, SRC.plattTrudgian],
  },
];

/* ------------------------------------------------------------------ */
/* The 2026 proof: a status board                                      */
/* ------------------------------------------------------------------ */

export const BOARD_ANSWERS = ['yes', 'partly', 'not-yet'] as const;
export type BoardAnswer = (typeof BOARD_ANSWERS)[number];

export interface BoardRow {
  id: string;
  /** Whether the row is part of what is settled, or of what happens next. */
  group: 'settled' | 'next';
  question: string;
  answer: BoardAnswer;
  /** A short verdict shown beside the chip. */
  verdict: string;
  /** The date of the latest source the answer rests on (ISO). */
  date: string;
  /** Whether the answer rests on documents written by the people involved, or on reporting. */
  basis: 'primary' | 'secondary';
  text: string;
  sources: string[];
}

export const PROOF_BOARD: BoardRow[] = [
  {
    id: 'formal-proof',
    group: 'settled',
    question: 'Is the Riemann hypothesis proved?',
    answer: 'yes',
    verdict: 'Proved 20 November 2026, certified the next day',
    date: '2026-11-21',
    basis: 'primary',
    text: 'Yes. On 20 November 2026 Levent Alpöge released a proof of the Riemann hypothesis as a Lean 4 library of about 17 million lines (175,187 files) that depends only on Mathlib, and on 21 November the Lean FRO and the Mathlib Initiative jointly certified it. Alpöge’s four-page note says the argument was found “working with Claude” and gives a timeline running from 6 October to 16 November 2026.',
    sources: [SRC.remark, SRC.leanStatement, SRC.rubinstein],
  },
  {
    id: 'machine-checked',
    group: 'settled',
    question: 'What checked it?',
    answer: 'yes',
    verdict: 'Lean’s kernel and several independent checkers',
    date: '2026-11-27',
    basis: 'primary',
    text: 'The Lean FRO and the Mathlib Initiative reported on 21 November that the exported proof passes Lean’s kernel, the checkers con-leche and con-ron, and several independent checkers written in other languages, and that dozens of people had rebuilt the library with identical results. Independent re-runs by Andrew Sutherland and by Michael Rubinstein add the checkers nanoda and lean4lean, and find that the theorems use only Lean’s three standard axioms. Every check on Sutherland’s page had finished by 27 November. A shorter Lean proof of the same theorems, released on 25 November by Luke Sernau with colleagues at Anthropic and Claude, passed the same kinds of check. A machine check is not a referee’s report: see the rows below.',
    sources: [SRC.leanStatement, SRC.sutherland, SRC.rubinstein, SRC.sutherlandShort],
  },
  {
    id: 'statement',
    group: 'settled',
    question: 'Does the formal statement say what mathematicians mean by the Riemann hypothesis?',
    answer: 'yes',
    verdict: 'It is Mathlib’s own statement',
    date: '2026-11-21',
    basis: 'primary',
    text: 'The theorem proved is Mathlib’s RiemannHypothesis: every zero of Mathlib’s ζ other than the trivial ones has real part ½. That definition was written and vetted before this proof existed. Two tools, comparator and con-leche, confirmed that the library proves exactly that statement, with nothing redefined along the way.',
    sources: [SRC.leanStatement, SRC.sutherland],
  },
  {
    id: 'human-readable',
    group: 'next',
    question: 'Has a human-readable proof been published?',
    answer: 'partly',
    verdict: 'Written accounts by others, none of them refereed; Alpöge’s own is still to come',
    date: '2026-12-11',
    basis: 'primary',
    text: 'Alpöge released Lean code and a four-page note that says they intend “to write it properly”. Others have written the argument out. Baiying Liu’s 698-page preprint of 27 November offers “a complete written account” for Dirichlet L-functions that does not refer to the Lean code. William Banks’s preprint explains how the proof is organised. Michael Rubinstein keeps an outline and a longer guide, both works in progress that state which steps they leave to the Lean proof. OpenAI’s 145-page paper of 12 December proves the hypothesis for ζ again by a different method, as one case of a wider theorem.',
    sources: [SRC.remark, SRC.liuDirichlet, SRC.banks, SRC.rubinsteinGuides, SRC.openaiErhPaper],
  },
  {
    id: 'refereed',
    group: 'next',
    question: 'Has it been refereed?',
    answer: 'not-yet',
    verdict: 'No refereed paper found',
    date: '2026-12-23',
    basis: 'secondary',
    text: 'On 23 December 2026 a search found no refereed paper on the proof, and no report of one submitted to a journal. The readme of the shorter Lean version says that it has passed machine checks only and that “no mathematician has read it through”. The kernel’s verdict that the formal statement is proved does not wait on a referee; the community’s understanding of the argument does.',
    sources: [SRC.sernau, SRC.sutherlandTalk, SRC.quantaDecember],
  },
  {
    id: 'clay',
    group: 'next',
    question: 'Has the Clay Mathematics Institute ruled on the prize?',
    answer: 'not-yet',
    verdict: 'A statement but no ruling; its rules set a wait of at least two years',
    date: '2026-12-23',
    basis: 'primary',
    text: 'In a statement dated 23 December 2026 the Institute calls the announcement “a moment of enormous historic significance” and says the journey to “the required state of rigorous human understanding will undoubtedly be arduous”. It does not rule on the prize, and still lists the problem as active. Its rules require publication in a qualifying outlet, at least two years after that, and general acceptance by mathematicians; the statement says that the principles behind the rules “remain valid”.',
    sources: [SRC.clayUpdate, SRC.clayProblem, SRC.clayRules],
  },
  {
    id: 'generalised',
    group: 'next',
    question: 'Is the generalised hypothesis proved too?',
    answer: 'partly',
    verdict: 'For Dirichlet, Dedekind, finite-order Hecke and Artin L-functions, and elliptic curves over ℚ; open in general',
    date: '2026-12-20',
    basis: 'primary',
    text: 'It depends on the family. The library of 20 November also proves the hypothesis for every Dirichlet L-function, and Sutherland’s and Rubinstein’s checks cover those theorems together with the one for ζ; the joint statement of the Lean FRO and the Mathlib Initiative names only ζ. On 12 December OpenAI released a Lean proof for the Dedekind zeta function of every number field and for finite-order Hecke and Artin L-functions. A Lean proof of the Dedekind case by Alpöge and an unnamed colleague, working with Claude, followed a separate route and has passed the same kinds of check. On 19 December OpenAI added elliptic curves over ℚ. None of this has been refereed. For automorphic L-functions in general the hypothesis is open.',
    sources: [SRC.sutherland, SRC.rubinstein, SRC.leanStatement, SRC.sutherlandErh, SRC.rubinsteinErh, SRC.sutherlandAlpoge, SRC.sutherlandBsd],
  },
  {
    id: 'ai-role',
    group: 'next',
    question: 'Is the AI system’s part documented?',
    answer: 'partly',
    verdict: 'Known only from Alpöge’s own account',
    date: '2026-11-20',
    basis: 'primary',
    text: 'Alpöge writes that they guided the work to the right setting and that Claude then “far outpaced” them, and that the two formalised the argument together. Which model, how it was used and how much was autonomous have not been documented; Quanta reported on 20 November that Anthropic had made no official announcement, and a search on 23 December found no fuller account.',
    sources: [SRC.remark, SRC.quantaNovember],
  },
  {
    id: 'idea',
    group: 'next',
    question: 'Is the key idea understood?',
    answer: 'partly',
    verdict: 'Its organisation has been described; mathematicians are still working through it',
    date: '2026-12-23',
    basis: 'secondary',
    text: 'The note calls the argument “a descendant of Stepanov’s” proof for function fields, with chains of theta lifts playing the part that multiplicity plays there. Terence Tao’s first impression was that it “appears to use the full power of modern developments on the Langlands program and arithmetic geometry”. Since then Banks and Rubinstein have described how the argument is organised and where the primes enter. On 23 December Quanta called it “a proof that mathematicians are still struggling to understand”.',
    sources: [SRC.remark, SRC.tao, SRC.banks, SRC.rubinsteinGuides, SRC.quantaDecember],
  },
];

/* ------------------------------------------------------------------ */
/* Which families of L-functions are covered                           */
/* ------------------------------------------------------------------ */

/** One family of L-functions and how the hypothesis stands for it on AS_OF. */
export interface FamilyStatus {
  id: string;
  name: string;
  status: Extract<Status, 'formally-verified' | 'claimed' | 'conjectured'>;
  /** The day the proof or claim was released (ISO), or null where there is none. */
  released: string | null;
  /** Exactly what has been proved, by whom, and who re-checked it. */
  text: string;
  sources: string[];
}

export const FAMILIES: FamilyStatus[] = [
  {
    id: 'zeta',
    name: 'The Riemann zeta function',
    status: 'formally-verified',
    released: '2026-11-20',
    text: 'Levent Alpöge, working with Claude. Certified by the Lean FRO and the Mathlib Initiative on 21 November, and re-checked by Andrew Sutherland and Michael Rubinstein.',
    sources: [SRC.leanStatement, SRC.sutherland, SRC.rubinstein],
  },
  {
    id: 'dirichlet',
    name: 'Dirichlet L-functions, for every modulus and every character',
    status: 'formally-verified',
    released: '2026-11-20',
    text: 'In the same library as the proof for ζ, and covered by the same checks of Sutherland and Rubinstein. The joint statement of 21 November does not mention them. OpenAI’s proof of 12 December covers the primitive characters by a different method.',
    sources: [SRC.sutherland, SRC.rubinstein, SRC.sutherlandErh],
  },
  {
    id: 'dedekind',
    name: 'Dedekind zeta functions of all number fields',
    status: 'formally-verified',
    released: '2026-12-12',
    text: 'OpenAI, with a paper and a Lean proof that Sutherland and Rubinstein re-checked. Alpöge and an unnamed colleague, working with Claude, have a separate Lean proof, announced on 7 December and re-checked by Sutherland. Totally real and CM fields came first, at the end of November, in a Lean proof by Axiom that takes three published theorems as axioms and in a preprint by Baiying Liu.',
    sources: [SRC.sutherlandErh, SRC.rubinsteinErh, SRC.sutherlandAlpoge, SRC.axiom, SRC.liuFields],
  },
  {
    id: 'hecke-artin',
    name: 'Finite-order Hecke L-functions and Artin L-functions',
    status: 'formally-verified',
    released: '2026-12-12',
    text: 'In the same OpenAI release and the same checks. All zeros in the open strip are on the line, and so are any poles of an Artin L-function. That Artin L-functions of non-trivial irreducible representations have no poles at all is Artin’s conjecture, which has a Lean proof by Alpöge and the same colleague.',
    sources: [SRC.openaiErhScope, SRC.sutherlandErh, SRC.sutherlandAlpoge],
  },
  {
    id: 'elliptic',
    name: 'L-functions of elliptic curves over ℚ',
    status: 'formally-verified',
    released: '2026-12-19',
    text: 'Proved in Lean by OpenAI inside its proof of the rank part of the Birch and Swinnerton-Dyer conjecture, and re-checked by Sutherland. In the usual normalisation the critical line for these is real part 1.',
    sources: [SRC.sutherlandBsd, SRC.openaiHistory],
  },
  {
    id: 'symmetric-powers',
    name: 'Symmetric powers of elliptic curves over ℚ',
    status: 'claimed',
    released: '2026-12-19',
    text: 'Claimed in a paper by OpenAI. This part has no Lean proof.',
    sources: [SRC.openaiHistory, SRC.sutherlandBsd],
  },
  {
    id: 'automorphic',
    name: 'Automorphic L-functions in general',
    status: 'conjectured',
    released: null,
    text: 'The grand Riemann hypothesis. It is open: the proofs above reach only the families they name.',
    sources: ['https://en.wikipedia.org/wiki/Grand_Riemann_hypothesis', SRC.sutherland],
  },
];

/* ------------------------------------------------------------------ */
/* What a kernel check establishes                                     */
/* ------------------------------------------------------------------ */

export const CHAIN_LINK_IDS = ['meaning', 'comparison', 'frontend', 'kernel', 'rechecks', 'axioms'] as const;
export type ChainLinkId = (typeof CHAIN_LINK_IDS)[number];

export interface ChainLink {
  id: ChainLinkId;
  title: string;
  /** What this link does. */
  role: string;
  /** What could be wrong if it failed. */
  ifItFails: string;
  /** What stands in the way of that failure. */
  guard: string;
  /** Whether a machine can check this link, or only people. */
  checkedBy: 'people' | 'machine';
}

export const TRUST_CHAIN: ChainLink[] = [
  {
    id: 'meaning',
    title: 'The statement means what we mean',
    role: 'A few lines of Lean, resting on Mathlib’s definitions of the complex numbers and of ζ, are read as “every non-trivial zero has real part ½”.',
    ifItFails: 'A correct proof of the wrong theorem. A definition of ζ that differed from the real one, or a statement with a loophole, could be true for uninteresting reasons.',
    guard: 'People, not machines: the definitions and the statement are short, were in Mathlib before the proof existed, and were written and reviewed by number theorists.',
    checkedBy: 'people',
  },
  {
    id: 'comparison',
    title: 'The theorem proved is that statement',
    role: 'A comparison tool checks that the theorem in the proof library is identical to the trusted statement and that nothing it depends on was quietly redefined.',
    ifItFails: 'The library could prove a look-alike: the same words with a notation, a definition or an extra axiom changed underneath.',
    guard: 'Two separate tools compare the exported proof with a file that imports only Mathlib, and list every axiom used.',
    checkedBy: 'machine',
  },
  {
    id: 'frontend',
    title: 'The source code and its tactics',
    role: 'Millions of lines of tactic scripts and automation, written by people or by an AI system, are turned into one enormous explicit proof term.',
    ifItFails: 'Nothing, as far as correctness goes. This part is untrusted by design: whatever it produces is checked again from scratch.',
    guard: 'No guard is needed. The code can be ugly, redundant or machine-written; only the proof term it produces is examined.',
    checkedBy: 'machine',
  },
  {
    id: 'kernel',
    title: 'The kernel',
    role: 'A small program checks every step of the proof term against the rules of the logic. It is the only software whose correctness the result depends on.',
    ifItFails: 'A bug in the kernel could accept a step that is not valid, and so a proof of something false.',
    guard: 'The kernel is small enough to be read, and it is not the only one: see the next link.',
    checkedBy: 'machine',
  },
  {
    id: 'rechecks',
    title: 'Independent re-checkers',
    role: 'Other kernels, written by other people in other programming languages, check the same exported proof.',
    ifItFails: 'With no second opinion, everything rests on one implementation of the kernel.',
    guard: 'A false proof would have to exploit a bug shared by programs with no code in common.',
    checkedBy: 'machine',
  },
  {
    id: 'axioms',
    title: 'The axioms',
    role: 'The proof may use only Lean’s three standard axioms, which give ordinary classical mathematics.',
    ifItFails: 'With an extra axiom a proof can assume what it should prove; and if the standard axioms were inconsistent, all of mathematics built on them would fall together.',
    guard: 'The tools print the axioms each theorem depends on. Their consistency is the same act of trust as the rest of mathematics.',
    checkedBy: 'machine',
  },
];

export type ChainVerdict = 'holds' | 'holds-with-less-margin' | 'not-established';

/**
 * What still follows when the reader supposes some links have failed.
 * The front end never matters; a kernel bug matters only if the independent
 * checkers fail too; a failure of meaning, comparison or axioms is fatal.
 */
export function chainVerdict(failed: readonly ChainLinkId[]): { verdict: ChainVerdict; reasons: string[] } {
  const down = new Set(failed);
  const fatal: string[] = [];
  const weakened: string[] = [];
  if (down.has('meaning')) fatal.push('A theorem is proved, but it need not be the Riemann hypothesis.');
  if (down.has('comparison')) fatal.push('The library may prove a look-alike of the statement, or lean on an unlisted axiom.');
  if (down.has('axioms')) fatal.push('The proof may assume something it has no right to.');
  if (down.has('kernel') && down.has('rechecks')) fatal.push('No working checker has examined the proof term.');
  else if (down.has('kernel')) weakened.push('A kernel bug is caught: the independent checkers reject what it wrongly accepts.');
  else if (down.has('rechecks')) weakened.push('The result rests on one kernel, with no second opinion.');
  if (down.has('frontend')) weakened.push('A faulty tactic or script changes nothing: the kernel checks the proof term, not the code that built it.');
  if (fatal.length > 0) return { verdict: 'not-established', reasons: fatal };
  const margin = down.has('kernel') || down.has('rechecks');
  return { verdict: margin ? 'holds-with-less-margin' : 'holds', reasons: weakened };
}

/** What no kernel check provides, however thorough. */
export const NOT_PROVIDED: { id: string; title: string; text: string }[] = [
  {
    id: 'why',
    title: 'An explanation',
    text: 'The check says the statement follows from the axioms. It does not say why the zeros are on the line.',
  },
  {
    id: 'methods',
    title: 'Methods others can use',
    text: 'The value of a proof to mathematics is mostly its ideas. Those have to be extracted, understood and written down by people.',
  },
  {
    id: 'economy',
    title: 'The right proof',
    text: 'A check does not say whether there is a simpler way. The first version had about seventeen million lines; five days later Sernau and colleagues at Anthropic, with Claude, had proved the same theorems in about 76,000.',
  },
  {
    id: 'recognition',
    title: 'Acceptance',
    text: 'Refereeing, publication and the Clay Institute’s rules are about a text people can read. They follow a written proof, and human understanding of it.',
  },
];

/* ------------------------------------------------------------------ */
/* Lines of attack                                                     */
/* ------------------------------------------------------------------ */

export const FLAVOURS = ['analytic', 'spectral', 'geometric', 'probabilistic', 'computational'] as const;
export type Flavour = (typeof FLAVOURS)[number];

export interface Approach extends Entry {
  flavour: Flavour;
  title: string;
  /** What had been proved along this road by its own methods. */
  proved: string;
  obstacle: string;
  /** A lesson of this module (a slug) or a route elsewhere on the site (starting with /). */
  lesson: string;
  lessonTitle: string;
}

export const APPROACHES: Approach[] = [
  {
    id: 'spectral',
    flavour: 'spectral',
    title: 'Find the operator',
    year: [1912, 1999],
    people: 'attributed to David Hilbert and George Pólya; Michael Berry and Jonathan Keating; Alain Connes',
    status: 'conjectured',
    text: 'If the heights of the zeros were the eigenvalues of a self-adjoint operator they would have to be real, which is the hypothesis. Berry and Keating proposed a quantisation of xp; Connes built a spectral setting in which the zeros appear as an absorption spectrum.',
    proved: 'No such operator was found. The only written source for the suggestion is Pólya’s letter to Andrew Odlyzko in 1982.',
    obstacle: 'Every candidate either did not exist as a genuine self-adjoint operator or needed the hypothesis to prove that it was one.',
    lesson: 'a-spectrum-without-an-operator',
    lessonTitle: 'A Spectrum Without an Operator',
    sources: [SRC.conrey, SRC.bombieri],
  },
  {
    id: 'random-matrices',
    flavour: 'probabilistic',
    title: 'Model the zeros by random matrices',
    year: [1973, 2000],
    people: 'Hugh Montgomery; Freeman Dyson; Andrew Odlyzko; Jon Keating and Nina Snaith',
    status: 'conjectured',
    text: 'The zeros are spaced like the eigenvalues of large random Hermitian matrices. The model predicts the statistics of zeros and the moments of ζ with great accuracy.',
    proved: 'Montgomery’s pair correlation for a limited range of test functions, proved in 1973 on the assumption of the hypothesis and a theorem since November 2026. In August 2026 a version of his argument that did not need the hypothesis gave two thirds of the zeros on the line.',
    obstacle: 'A statistical model describes typical zeros. It cannot exclude one exceptional zero.',
    lesson: 'a-spectrum-without-an-operator',
    lessonTitle: 'A Spectrum Without an Operator',
    sources: [SRC.conrey, SRC.alpogeFurman],
  },
  {
    id: 'geometric',
    flavour: 'geometric',
    title: 'Imitate the proof for curves',
    year: [1940, 1974],
    people: 'André Weil; Sergei Stepanov; Enrico Bombieri; Pierre Deligne',
    status: 'proved',
    text: 'For the zeta function of a curve over a finite field the hypothesis is a theorem (Weil, 1940s), with an elementary proof by Stepanov (1969) simplified by Bombieri, and Deligne proved it for all varieties in 1974. The dream was a geometry over the integers in which the same argument runs.',
    proved: 'Everything over finite fields. According to Alpöge’s note, the 2026 proof is “a descendant of Stepanov’s” argument, carried over to the integers.',
    obstacle: 'Over the integers there was no known analogue of the Frobenius map, or of the multiplicity Stepanov’s argument uses.',
    lesson: 'where-it-is-true',
    lessonTitle: 'Where the Hypothesis Is a Theorem',
    sources: [SRC.bombieri, SRC.remark],
  },
  {
    id: 'positivity',
    flavour: 'analytic',
    title: 'Prove a positivity',
    year: [1952, 1997],
    people: 'André Weil; Xian-Jin Li',
    status: 'proved',
    text: 'Weil’s explicit formula turns the hypothesis into the positivity of a quadratic form on test functions. Li’s criterion (1997) reduces it to the positivity of one sequence of numbers.',
    proved: 'The equivalences, and positivity for restricted classes of test functions. Since November 2026 both positivities are theorems, because the hypothesis is.',
    obstacle: 'Each positivity is the hypothesis in another form: no independent reason for it was known.',
    lesson: 'disguises',
    lessonTitle: 'The Hypothesis in Disguise',
    sources: [SRC.bombieri, SRC.conrey],
  },
  {
    id: 'heat-flow',
    flavour: 'analytic',
    title: 'Heat the zeros',
    year: [1950, 2021],
    people: 'Nicolaas de Bruijn; Charles Newman; Brad Rodgers and Terence Tao; the Polymath project',
    status: 'proved',
    text: 'Deform ξ by the heat equation. There is a constant Λ such that all zeros are real exactly from time Λ on, and the hypothesis says Λ ≤ 0.',
    proved: '0 ≤ Λ ≤ 0.2: the lower bound by Rodgers and Tao (2020), the upper by Polymath (0.22, 2019) and Platt and Trudgian (0.2, 2021). The 2026 proof gives Λ ≤ 0, so Λ = 0.',
    obstacle: 'Lowering the upper bound needed numerical verification to ever greater heights; it could not reach 0 that way.',
    lesson: 'a-spectrum-without-an-operator',
    lessonTitle: 'A Spectrum Without an Operator',
    sources: [SRC.rodgersTao, SRC.polymath, SRC.plattTrudgian],
  },
  {
    id: 'function-theoretic',
    flavour: 'analytic',
    title: 'Approximate a constant function',
    year: [1950, 2003],
    people: 'Bertil Nyman; Arne Beurling; Luis Báez-Duarte',
    status: 'proved',
    text: 'The hypothesis holds exactly when the constant function 1 can be approximated in mean square by combinations of the fractional parts of θ/x (Nyman 1950, Beurling 1955). Báez-Duarte showed in 2003 that θ = 1/n suffices.',
    proved: 'The equivalence, and lower bounds for how fast the approximation can converge. Since November 2026 the approximation is known to be possible.',
    obstacle: 'The approximations converge too slowly for computation to have suggested a proof.',
    lesson: 'disguises',
    lessonTitle: 'The Hypothesis in Disguise',
    sources: [SRC.conrey, SRC.wikipedia],
  },
  {
    id: 'density-mollifier',
    flavour: 'analytic',
    title: 'Push the zeros towards the line',
    year: [1896, 2024],
    people: 'from de la Vallée Poussin to Guth and Maynard',
    status: 'proved',
    text: 'Widen the zero-free region, bound the number of zeros away from the line, and raise the proportion proved to be on it.',
    proved: 'The results charted in the first two demos of this lesson.',
    obstacle: 'These methods use the size of ζ and little of its arithmetic. They could never exclude a single zero at σ = 0.51.',
    lesson: 'the-state-of-play',
    lessonTitle: 'What Is Actually Known',
    sources: [SRC.densityDatabase, SRC.conrey],
  },
  {
    id: 'computation',
    flavour: 'computational',
    title: 'Compute',
    year: [1859, 2021],
    people: 'from Riemann’s own notes to Platt and Trudgian',
    status: 'numerical',
    text: 'Find every zero up to a height and prove by counting that none was missed.',
    proved: 'Every zero up to height 3 × 10¹² is on the line (Platt and Trudgian, 2021).',
    obstacle: 'A finite computation could have refuted the hypothesis but could never prove it.',
    lesson: 'counting-zeros',
    lessonTitle: 'Proving There Are No Others',
    sources: [SRC.plattTrudgian],
  },
  {
    id: 'euler-product',
    flavour: 'analytic',
    title: 'Use the Euler product',
    year: [1936, 2004],
    people: 'Harold Davenport and Hans Heilbronn; Enrico Bombieri; Peter Sarnak',
    status: 'proved',
    text: 'Functions with a functional equation but no Euler product can have zeros off the line (Davenport and Heilbronn, 1936). So any proof had to use the product over primes in an essential way, and the surveys written for the Clay Institute conclude that new ideas were needed.',
    proved: 'The counterexamples, which rule out any proof from the functional equation alone.',
    obstacle: 'Nobody knew how to feed the Euler product into the analytic methods above.',
    lesson: 'the-family',
    lessonTitle: 'A Family of Zeta Functions',
    sources: [SRC.bombieri, SRC.wikipedia],
  },
];

/* ------------------------------------------------------------------ */
/* The record of claims                                                */
/* ------------------------------------------------------------------ */

export const CLAIMS: Entry[] = [
  {
    id: 'stieltjes-1885',
    year: 1885,
    people: 'Thomas Stieltjes',
    status: 'never-published',
    text: 'Announced, in a note and in letters to Hermite, a proof that the sums of the Möbius function stay within a constant times √x, which implies the hypothesis. He never published a proof and none was found in his papers.',
    sources: [SRC.brent, SRC.conrey],
  },
  {
    id: 'rademacher-1945',
    year: 1945,
    people: 'Hans Rademacher',
    status: 'withdrawn',
    text: 'Submitted a paper settling the hypothesis (in most accounts, and in Time magazine’s report that year, a disproof) to the Transactions of the American Mathematical Society, and withdrew it before publication after Carl Siegel found an error.',
    sources: [SRC.brent, 'https://mathshistory.st-andrews.ac.uk/Extras/Riemann_Hypothesis_Time'],
  },
  {
    id: 'de-branges',
    year: [1998, 2004],
    people: 'Louis de Branges',
    status: 'not-accepted',
    text: 'Announced proofs several times, most publicly in 2004, based on positivity conditions in his theory of Hilbert spaces of entire functions. Brian Conrey and Xian-Jin Li had shown in a note of 1998 (published in 2000) that the conditions the approach needs cannot hold as stated. De Branges had proved the Bieberbach conjecture in 1984.',
    sources: ['https://arxiv.org/abs/math/9812166', SRC.wikipedia],
  },
  {
    id: 'atiyah-2018',
    year: 2018,
    people: 'Michael Atiyah',
    status: 'not-accepted',
    text: 'Presented a short proof at the Heidelberg Laureate Forum in September 2018, resting on a function from an unpublished paper. Specialists did not find an argument in it and it was never published in a journal. Atiyah, a Fields and Abel medallist, died in January 2019.',
    sources: ['https://blogs.ams.org/blogonmathblogs/2018/10/01/on-michael-atiyah-and-the-riemann-hypothesis/'],
  },
  {
    id: 'openai-quasi-2026',
    year: 2026,
    people: 'OpenAI (an unnamed internal model)',
    status: 'claimed',
    text: 'Not a claim of the hypothesis but of a weaker statement, released on 6 October: no zeros with real part above 7/8 (with a Lean formalisation) and, in a shorter paper, above 11/12. Experts largely agreed it was correct; nothing had been refereed. Both statements follow from the proof released in November.',
    sources: [SRC.quantaOctober, SRC.wikipedia],
  },
  {
    id: 'masullo-2026',
    year: 2026,
    people: 'Alessandro Masullo',
    status: 'claimed',
    text: 'On 20 November, the day of the Lean release, Ravi Vakil made public a 940-page manuscript by Masullo proposing a proof of the generalised hypothesis written entirely by hand. Quanta reported that it had not been assessed and that an earlier attempt by the same author had not held up. A volunteer project putting it into Lean keeps a public list of errors and gaps, with corrections, and Masullo posted a revised draft on 14 December.',
    sources: [SRC.quantaNovember, 'https://sites.google.com/view/tmotp/papers', 'https://github.com/mccorvie/riemann-masullo/blob/main/ERRATA.md'],
  },
  {
    id: 'alpoge-2026',
    year: 2026,
    people: 'Levent Alpöge, working with Claude',
    status: 'formally-verified',
    text: 'The proof. Released in Lean on 20 November and certified by the Lean FRO and the Mathlib Initiative the next day. It is the first entry in this record whose correctness does not rest on a referee reading it.',
    sources: [SRC.leanStatement, SRC.remark, SRC.sutherland],
  },
  {
    id: 'openai-extended-2026',
    year: 2026,
    people: 'OpenAI',
    status: 'formally-verified',
    text: 'A second proof, by a different method, modelled on Stepanov’s proof for curves and built on a tensor, an array of numbers with several indices. Released on 12 December as a 145-page paper with a Lean proof, it covers the Dedekind zeta function of every number field, and ζ is the case of the rational numbers. Sutherland and Rubinstein each re-checked the Lean proof.',
    sources: [SRC.openaiErhPaper, SRC.sutherlandErh, SRC.rubinsteinErh],
  },
];

/* ------------------------------------------------------------------ */
/* The problem’s standing                                              */
/* ------------------------------------------------------------------ */

export const STANDING: Entry[] = [
  {
    id: 'riemann-1859',
    year: 1859,
    people: 'Bernhard Riemann',
    status: 'record',
    text: 'In his only paper on number theory Riemann wrote that it is “very probable” that all the roots are real, and set the question aside as not needed for his purpose.',
    sources: [SRC.bombieri],
  },
  {
    id: 'hilbert-1900',
    year: 1900,
    people: 'David Hilbert',
    status: 'record',
    text: 'The hypothesis is part of the eighth of the 23 problems Hilbert set out in Paris.',
    sources: [SRC.bombieri, 'https://en.wikipedia.org/wiki/Hilbert%27s_eighth_problem'],
  },
  {
    id: 'hilbert-remark',
    year: 1900,
    people: 'attributed to David Hilbert',
    status: 'anecdote',
    text: 'Hilbert is said to have remarked that if he woke after sleeping for centuries (five hundred or a thousand years, depending on who tells it) his first question would be whether the Riemann hypothesis had been proved.',
    sources: [SRC.conrey],
  },
  {
    id: 'clay-2000',
    year: 2000,
    people: 'Clay Mathematics Institute; problem description by Enrico Bombieri',
    status: 'record',
    text: 'One of seven Millennium Prize Problems, each carrying one million US dollars.',
    sources: [SRC.clayProblems, SRC.bombieri],
  },
  {
    id: 'clay-rules',
    year: 2018,
    people: 'Clay Mathematics Institute (rules as revised on 26 September 2018)',
    status: 'record',
    text: 'A prize needs publication in a refereed outlet, at least two years’ wait, and general acceptance. A counterexample does not win automatically: it is judged the same way, the Institute “may” award the prize if it effectively resolves the problem, and if the problem survives in a corrected form only a small prize from other funds is foreseen.',
    sources: [SRC.clayRules, 'https://www.claymath.org/millennium-problems/rules/'],
  },
];

/* ------------------------------------------------------------------ */
/* The scoreboard                                                      */
/* ------------------------------------------------------------------ */

export interface ScoreRow {
  id: string;
  label: string;
  /** What had been established, as a number recomputed from the data above. */
  value: number;
  /** The same, formatted for display. */
  known: string;
  /** What the hypothesis, now a theorem, says. */
  hypothesis: string;
  status: Status;
  who: string;
}

function trim(value: number, digits: number): string {
  return String(Number(value.toPrecision(digits)));
}

/** How far each line of work had come, against what the hypothesis asserts. Every number is derived from the data in this file. */
export function scoreboard(): ScoreRow[] {
  const lnHeight = Math.log(VERIFIED_HEIGHT.height);
  const free = bestZeroFreeWidth(lnHeight);
  const share = recordProportion();
  const density = worstCaseDensity();
  const densityRecord = DENSITY_RESULTS[DENSITY_RESULTS.length - 1];
  const upper = NEWMAN_BOUNDS.filter((b) => b.bound === 'upper').reduce((a, b) => (b.value < a.value ? b : a));
  const lower = NEWMAN_BOUNDS.filter((b) => b.bound === 'lower').reduce((a, b) => (b.value > a.value ? b : a));
  const growth = LINDELOF_EXPONENTS.filter((e) => e.status === 'proved').reduce((a, b) => (b.exponent < a.exponent ? b : a));
  const formal = PROOF_BOARD[0];
  return [
    {
      id: 'height',
      label: 'Verified height',
      value: VERIFIED_HEIGHT.height,
      known: 'every zero up to t = 3 × 10¹²',
      hypothesis: 'every zero at every height',
      status: VERIFIED_HEIGHT.status,
      who: `${VERIFIED_HEIGHT.people}, ${VERIFIED_HEIGHT.year}`,
    },
    {
      id: 'zero-free',
      label: 'Width of the zero-free region at that height',
      value: free.width,
      known: `${trim(free.width, 3)} (${trim(200 * free.width, 2)}% of the way from σ = 1 to the line)`,
      hypothesis: '0.5',
      status: free.region.status,
      who: `${free.region.people}, ${firstYear(free.region)}`,
    },
    {
      id: 'proportion',
      label: 'Share of zeros proved to be on the line',
      value: share.proportion ?? 0,
      known: `more than ${trim(100 * (share.proportion ?? 0), 4)}%`,
      hypothesis: 'every one, without exception',
      status: share.status,
      who: `${share.people}, ${firstYear(share)}`,
    },
    {
      id: 'density',
      label: 'Density exponent A, worst case',
      value: density.exponent,
      known: `${trim(density.exponent, 4)} (30/13), attained at σ = ${trim(density.sigma, 3)}`,
      hypothesis: 'no zeros off the line; the density hypothesis is A = 2',
      status: densityRecord.status,
      who: `${densityRecord.people}, ${firstYear(densityRecord)}`,
    },
    {
      id: 'growth',
      label: 'Growth exponent of ζ on the line',
      value: growth.exponent,
      known: `${growth.fraction} ≈ ${trim(growth.exponent, 4)}`,
      hypothesis: '0 (the Lindelöf hypothesis, a consequence of the theorem)',
      status: growth.status,
      who: `${growth.people}, ${firstYear(growth)}`,
    },
    {
      id: 'newman',
      label: 'de Bruijn–Newman constant Λ',
      value: upper.value - lower.value,
      known: `${lower.value} ≤ Λ ≤ ${upper.value}`,
      hypothesis: 'Λ = 0',
      status: upper.status,
      who: `${lower.people}, ${firstYear(lower)}; ${upper.people}, ${firstYear(upper)}`,
    },
    {
      id: 'full-statement',
      label: 'The full statement',
      value: 1,
      known: 'proved 20 November 2026, certified 21 November',
      hypothesis: 'every non-trivial zero has real part ½',
      status: 'formally-verified',
      who: `Levent Alpöge, working with Claude; ${formal.date.slice(0, 4)}`,
    },
  ];
}
