/**
 * Where the twin prime conjecture stands, as of 24 December 2026.
 *
 * This file holds the module’s dated facts. A new claim goes in CLAIMED_BOUNDS, and in BOUND_STEPS if
 * it is the lowest: the list, the ladder and the race chart all read from here.
 *
 * The twin prime conjecture is open. H₁ = lim inf (p_{n+1} − p_n) is the smallest gap between
 * consecutive primes that occurs infinitely often; the conjecture says H₁ = 2.
 *
 * Sources, read on 8 December 2026 unless marked otherwise:
 *  - Zhang, “Bounded gaps between primes”, Annals of Mathematics 179 (2014): H₁ < 7 × 10⁷.
 *  - Polymath, “New equidistribution estimates of Zhang type”, Algebra & Number Theory 8 (2014): 4680.
 *  - Maynard, “Small gaps between primes”, Annals of Mathematics 181 (2015), arXiv November 2013:
 *    600, and 12 under Elliott–Halberstam. Tao found the multidimensional sieve independently.
 *  - Polymath, “Variants of the Selberg sieve, and bounded intervals containing many primes”,
 *    Research in the Mathematical Sciences 1 (2014), arXiv 1407.4897: 246, and 6 under GEH.
 *  - Axiom Math, PrimeGapsLib (primegaps.axiommath.ai, github.com/AxiomMath/PrimeGapsLib): a Lean 4
 *    formalisation, produced by AxiomProver and curated by the Axiom team, of Maynard’s 600 and the
 *    part of Polymath8b that gives 246. Reported by IEEE Spectrum on 17 August 2026. Its main
 *    theorem is stated as “the Bombieri–Vinogradov theorem implies prime gaps bounded by 246
 *    infinitely often”: Bombieri–Vinogradov, proved in 1965, enters as a hypothesis (in the form of
 *    equation (1.3) of Maynard’s paper). Per formalization.yaml it has 0 sorries and uses only Lean’s
 *    standard axioms (propext, Classical.choice, Quot.sound); the numerical certificate is in Lean.
 *  - J. Stadlmann, “Bounded gaps between primes”, arXiv 2608.31126, 31 August 2026: 240, with an
 *    admissible 49-tuple. A preprint (v1 only), not yet refereed.
 *  - Charton, Hong, Lau, Ono, Remy, Siu, Swaminathan, Thorner and Xie, “A new bound for small gaps
 *    between primes”, preliminary draft dated 3 September 2026 (primegaps.axiommath.ai/bgp212.pdf):
 *    212, building on Stadlmann. Its Appendix A: AxiomProver generated a Lean certificate of the
 *    deduction that takes as hypotheses the five Type I/II/III equidistribution estimates, the
 *    bilinear Bombieri–Vinogradov theorem, the Harman decomposition and the variational certificate,
 *    whose exact rational verification is done separately.
 *  - OpenAI, “Improved short gaps between primes”, dated 30 August 2026, released with GPT-6 Astra
 *    on 3 September 2026: 186, “The proof is due to GPT 6 Astra”. The Lean development
 *    (github.com/openai/PrimeGaps186) is conditional on three explicit axioms: a Kloosterman sum
 *    bound (Deligne), a Kloosterman correlation bound (Fouvry–Kowalski–Michel) and a bundle of
 *    numerical integral bounds checked by a separate Python/FLINT certificate.
 *  - Science News, Dana Mackenzie, 11 September 2026, for the order of events; MathWorld, “Bounded
 *    Gaps Between Primes”, for the other September claims (Kintali 236, 1 September; H. Zhang 240,
 *    2 September). Its table, read on 24 December, runs to 15 December and says that independent
 *    verification of the complete proofs of the smaller bounds has not been reported.
 *  - Z. Song and S. Yue, “Bounded gaps between primes: an upper bound of 236”, IACR ePrint 2026/1893
 *    (received 4 September 2026), and “… an upper bound of 176”, arXiv 2612.03693 (2 December 2026,
 *    v1 only): 176 with an admissible 38-tuple, no formal verification reported.
 *  - R. Sharifi, “A fixed-profile proof for prime gaps of at most 182”, credited to GPT-6 Astra
 *    prompted by Sharifi (math.ucla.edu/~sharifi, September 2026): 182 with k = 39, Lean checking
 *    only the analytic-to-prime-gap implication under numerical and finite-field premises.
 *
 * Added on 24 December 2026, each read at its source:
 *  - Allahyar and Yianni, Hexagon 2612.00427v2 (4 December 2026): 180 from an admissible 39-tuple of
 *    width 182, conditional on four analytic hypotheses and fourteen numerical inequalities. Lean
 *    checks the deduction only.
 *  - Z. Song and S. Yue, Hexagon 2612.01611v1 (13 December, 168) and 2612.02215v1 (15 December, 162).
 *  - X. Li, Hexagon 2612.01881v3 (14 December 2026): 168. The Lean statement takes seven analytic
 *    inputs and sixty integral inequalities as hypotheses.
 *  - GPT-6.3 Astra, directed by Elliot Glazer, github.com/elliotglazer/astra-6-3-math (prime-gaps
 *    v2.0.0): 158. Its README says “Human expert review and formal verification remain open”.
 *  - J. Liu (Peking University), jihaoliu.org/abs/2612.0029: v1 (12 December) 168, v2 (12 December) 160
 *    from a 36-tuple of width 162, v6 (15 December 2026, 253 pages) 156. The page marks the
 *    computations as machine-verified and the paper as not verified by a human. v6 was still the
 *    latest version on 24 December.
 */

export const STATUS_DATE = '2026-12-24';
/** STATUS_DATE as it is written on the page. */
export const STATUS_DATE_TEXT = formatDate(STATUS_DATE);

/** 2026-12-08 → 8 December 2026, written out so it cannot be misread as 12 August. */
export function formatDate(iso: string): string {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${months[m - 1]} ${y}`;
}

export type StatusKind = 'open' | 'proved' | 'preprint' | 'claimed' | 'conditional' | 'computed';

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
    id: 'conjecture',
    title: 'The twin prime conjecture',
    kind: 'open',
    summary: 'Open. Nobody has proved that infinitely many primes p have p + 2 prime.',
    detail:
      'De Polignac (1849) conjectured that every even gap occurs infinitely often; Hardy and Littlewood (1923) predicted how often. Every method that gives bounded gaps runs into the parity problem below gap 6, so 2 needs a new idea.',
    source: 'de Polignac (1849); Hardy and Littlewood, Acta Math. 44 (1923)',
    lesson: 'the-parity-problem',
  },
  {
    id: 'bounded',
    title: 'Bounded gaps: H₁ ≤ 246',
    kind: 'proved',
    summary: 'Some gap of at most 246 occurs infinitely often (Polymath8b, 2014).',
    detail:
      'Zhang (2013) proved the first bound, 70 million. Polymath8a lowered it to 4680, Maynard (and independently Tao) found a new sieve giving 600, and Polymath8b reached 246, published in 2014. In August 2026 Axiom Math released PrimeGapsLib, a Lean 4 formalisation generated by AxiomProver and curated by its team, whose only hypothesis is the Bombieri–Vinogradov theorem: proved in 1965 but not yet formalised, so it enters the Lean statement as an input. The sieve argument and the numerical certificate are proved in Lean, with no extra axioms.',
    source: 'Zhang, Ann. Math. 179 (2014); Polymath, Res. Math. Sci. 1 (2014); PrimeGapsLib (Axiom Math, 2026)',
    lesson: 'maynard-tao-and-polymath',
  },
  {
    id: 'stadlmann',
    title: 'H₁ ≤ 240',
    kind: 'preprint',
    summary: 'Julia Stadlmann, arXiv, 31 August 2026. Not yet refereed.',
    detail:
      'The first improvement on 246 in twelve years: Bombieri–Vinogradov combined with newer equidistribution estimates for smooth moduli, which let the sieve weights reach a little past the old range. Written by a specialist in exactly these estimates, it is the claim most likely to stand, but it has not been through peer review.',
    source: 'arXiv 2608.31126 (31 August 2026)',
  },
  {
    id: 'axiom-212',
    title: 'H₁ ≤ 212',
    kind: 'claimed',
    summary: 'Charton et al. (Axiom Math), draft of 3 September 2026. Unverified.',
    detail:
      'Builds on Stadlmann’s method with a large numerical search over parameters, using an admissible 45-tuple of width 212. AxiomProver produced a Lean certificate of the deduction, but the analytic estimates go in as hypotheses and the variational certificate is checked separately, so the Lean proof is conditional. No independent verification.',
    source: 'primegaps.axiommath.ai/bgp212.pdf (3 September 2026)',
  },
  {
    id: 'openai-186',
    title: 'H₁ ≤ 186',
    kind: 'claimed',
    summary: 'OpenAI, paper dated 30 August 2026, released 3 September. Unverified.',
    detail:
      'Says the proof is due to the model GPT-6 Astra. It claims DHL[40, 2] for an admissible 40-tuple of width 186. The Lean development is conditional on three axioms: two Kloosterman sum estimates from the literature and a bundle of numerical integral bounds checked by a separate program. No independent verification.',
    source: 'OpenAI, “Improved short gaps between primes”; github.com/openai/PrimeGaps186',
  },
  {
    id: 'later-claims',
    title: 'H₁ ≤ 156, and the claims in between',
    kind: 'claimed',
    summary: 'Jihao Liu, sixth version, 15 December 2026: the lowest claim found so far. Unverified.',
    detail:
      'A 253-page manuscript claiming that the sieve works for k = 34. Its web page says the computations were verified by machine and that no human has verified the paper. It is the lowest of a run of manuscripts since September, from 240 down through 176, 168, 162, 160 and 158, several of them written largely by AI models. All are listed with their dates below the board. MathWorld, which keeps a table of them, reports no independent verification of any complete proof.',
    source: 'jihaoliu.org/abs/2612.0029 (version 6, 15 December 2026); MathWorld, “Bounded Gaps Between Primes”',
  },
  {
    id: 'conditional',
    title: 'Under Elliott–Halberstam: 12, or 6',
    kind: 'conditional',
    summary: 'H₁ ≤ 12 assuming EH (Maynard); H₁ ≤ 6 assuming generalised EH (Polymath8b).',
    detail:
      'The Elliott–Halberstam conjecture says primes are well distributed in progressions to moduli up to x^(1−ε), not just x^(1/2) as Bombieri–Vinogradov proves. Even the generalised form gives only 6: the parity problem stops sieve methods there.',
    source: 'Maynard, Ann. Math. 181 (2015); Polymath8b, Theorem 1.4',
    lesson: 'gpy-and-zhang',
  },
  {
    id: 'chen',
    title: 'Chen’s theorem',
    kind: 'proved',
    summary: 'Infinitely many primes p with p + 2 prime or a product of two primes (Chen, 1973).',
    detail: 'The closest anyone has come to gap 2 itself: the sieve proves that p + 2 has at most two prime factors, and parity stops it deciding whether it has one.',
    source: 'Chen Jingrun, Scientia Sinica 16 (1973)',
    lesson: 'chens-theorem',
  },
  {
    id: 'function-fields',
    title: 'Twin primes over large finite fields',
    kind: 'proved',
    summary: 'The analogue for polynomials over F_q, with q > 685090 p², is a theorem (Sawin and Shusterman).',
    detail: 'Over F_q[T] the count of twin irreducible polynomials matches the Hardy–Littlewood prediction, for odd q large compared with its characteristic. The geometry of polynomials gives tools the integers lack.',
    source: 'Sawin and Shusterman, Annals of Mathematics 196 (2022); arXiv 1808.04001',
    lesson: 'twins-in-other-worlds',
  },
  {
    id: 'computation',
    title: 'Computation',
    kind: 'computed',
    summary: 'π₂(10¹⁸) = 808,675,888,577,436; the largest known twins have 388,342 digits (2016).',
    detail: 'The counts follow the Hardy–Littlewood prediction to within a few parts in a hundred million at 10¹⁸. Computation can show the pattern continuing, never that it continues forever.',
    source: 'OEIS A007508; The Prime Pages (retrieved 8 December 2026)',
    lesson: 'counting-twins',
  },
];

export interface ClaimedBound {
  /** Release date of the version that gives this bound. */
  date: string;
  bound: number;
  /** The tuple size k. The bound is H(k), or two less for the claims marked spanMinusTwo. */
  k: number;
  /** The argument saves 2 on the width of the tuple by excluding its two end points as a pair. */
  spanMinusTwo?: boolean;
  who: string;
  /** What the authors say it rests on, or what has been checked. */
  basis: string;
  source: string;
}

/** Every bound below 246 posted since August 2026. None is refereed or independently verified in full. */
export const CLAIMED_BOUNDS: readonly ClaimedBound[] = [
  { date: '2026-08-31', bound: 240, k: 49, who: 'Julia Stadlmann', basis: 'Preprint with a full written argument', source: 'arXiv 2608.31126' },
  { date: '2026-09-01', bound: 236, k: 48, who: 'Shiva Kintali', basis: 'Developed with several AI models', source: 'MathWorld' },
  { date: '2026-09-02', bound: 240, k: 49, who: 'H. Zhang', basis: 'Exact arithmetic for the numerical part', source: 'MathWorld' },
  { date: '2026-09-03', bound: 212, k: 45, who: 'Charton et al. (Axiom Math)', basis: 'Lean deduction, with the analytic estimates as hypotheses', source: 'primegaps.axiommath.ai/bgp212.pdf' },
  { date: '2026-09-03', bound: 186, k: 40, who: 'OpenAI (GPT-6 Astra)', basis: 'Lean deduction from three axioms', source: 'github.com/openai/PrimeGaps186' },
  { date: '2026-09-04', bound: 236, k: 48, who: 'Zhao Song and Song Yue', basis: 'Finite numerical certificate', source: 'IACR ePrint 2026/1893' },
  { date: '2026-09-18', bound: 182, k: 39, who: 'GPT-6 Astra, prompted by Romyar Sharifi', basis: 'Lean checks only the final implication', source: 'math.ucla.edu/~sharifi' },
  { date: '2026-12-02', bound: 176, k: 38, who: 'Zhao Song and Song Yue', basis: 'No formal verification reported', source: 'arXiv 2612.03693' },
  { date: '2026-12-04', bound: 180, k: 39, spanMinusTwo: true, who: 'Allahyar and Yianni', basis: 'Conditional on four analytic hypotheses', source: 'Hexagon 2612.00427v2' },
  { date: '2026-12-12', bound: 160, k: 36, spanMinusTwo: true, who: 'Jihao Liu, version 2', basis: 'Superseded by version 6', source: 'jihaoliu.org/abs/2612.0029' },
  { date: '2026-12-13', bound: 168, k: 37, who: 'Zhao Song and Song Yue', basis: 'No formal verification reported', source: 'Hexagon 2612.01611' },
  { date: '2026-12-14', bound: 168, k: 37, who: 'Xinrui Li', basis: 'Lean deduction from seven analytic inputs and sixty inequalities', source: 'Hexagon 2612.01881v3' },
  { date: '2026-12-15', bound: 162, k: 36, who: 'Zhao Song and Song Yue', basis: 'No formal verification reported', source: 'Hexagon 2612.02215' },
  { date: '2026-12-15', bound: 158, k: 35, who: 'GPT-6.3 Astra, directed by Elliot Glazer', basis: 'Authors say expert review remains open', source: 'github.com/elliotglazer/astra-6-3-math' },
  { date: '2026-12-15', bound: 156, k: 34, who: 'Jihao Liu, version 6', basis: 'Computations checked by machine, the paper by nobody yet', source: 'jihaoliu.org/abs/2612.0029' },
];

/** The lowest bound claimed so far. */
export const LOWEST_CLAIM: ClaimedBound = CLAIMED_BOUNDS.reduce((best, c) => (c.bound < best.bound ? c : best));

export type BoundKind = 'proved' | 'preprint' | 'claimed' | 'conditional' | 'target';

export interface BoundStep {
  bound: number;
  /** The tuple size k behind it: H₁ ≤ H(k). */
  k?: number;
  who: string;
  date: string;
  kind: BoundKind;
  /** What it assumes, for conditional bounds. */
  assumes?: string;
}

/** The bound on H₁, from Zhang to the 2026 claims, with the conditional bounds and the target. */
export const BOUND_STEPS: readonly BoundStep[] = [
  { bound: 70_000_000, k: 3_500_000, who: 'Yitang Zhang', date: '2013-04', kind: 'proved' },
  { bound: 4680, k: 632, who: 'Polymath8a', date: '2013-07', kind: 'proved' },
  { bound: 600, k: 105, who: 'James Maynard', date: '2013-11', kind: 'proved' },
  { bound: 246, k: 50, who: 'Polymath8b', date: '2014-04', kind: 'proved' },
  { bound: 240, k: 49, who: 'Julia Stadlmann', date: '2026-08-31', kind: 'preprint' },
  { bound: 212, k: 45, who: 'Charton et al. (Axiom Math)', date: '2026-09-03', kind: 'claimed' },
  { bound: 186, k: 40, who: 'OpenAI (GPT-6 Astra)', date: '2026-08-30', kind: 'claimed' },
  { bound: 176, k: 38, who: 'Song and Yue', date: '2026-12-02', kind: 'claimed' },
  { bound: 156, k: 34, who: 'Jihao Liu', date: '2026-12-15', kind: 'claimed' },
  { bound: 12, k: 5, who: 'James Maynard', date: '2013-11', kind: 'conditional', assumes: 'Elliott–Halberstam' },
  { bound: 6, k: 3, who: 'Polymath8b', date: '2014-04', kind: 'conditional', assumes: 'generalised Elliott–Halberstam' },
  { bound: 2, k: 2, who: 'the twin prime conjecture', date: '1849', kind: 'target' },
];

export type Assumption = 'none' | 'claims' | 'eh' | 'geh';

/** The best bound on H₁ available under the chosen assumption. */
export function bestBound(assume: Assumption): BoundStep {
  const allowed = BOUND_STEPS.filter((s) => {
    if (s.kind === 'proved') return true;
    if (assume === 'claims') return s.kind === 'preprint' || s.kind === 'claimed';
    if (assume === 'eh') return s.kind === 'conditional' && s.assumes === 'Elliott–Halberstam';
    if (assume === 'geh') return s.kind === 'conditional';
    return false;
  });
  return allowed.reduce((best, s) => (s.bound < best.bound ? s : best));
}

/** The parity barrier: sieve methods alone cannot prove H₁ < 6 (Polymath8b, Section 8). */
export const PARITY_BARRIER = 6;

export type InputStatus = 'checked-here' | 'lean' | 'assumed' | 'separate';

interface ClaimInput {
  label: string;
  status: InputStatus;
  note: string;
}

export interface ClaimAnatomy {
  id: 'axiom-212' | 'openai-186' | 'polymath-246';
  title: string;
  inputs: readonly ClaimInput[];
}

/** What each bound rests on, and which parts are machine-checked. Read from the sources above. */
export const CLAIM_ANATOMY: readonly ClaimAnatomy[] = [
  {
    id: 'polymath-246',
    title: '246 (Polymath8b, 2014)',
    inputs: [
      { label: 'An admissible 50-tuple of width 246', status: 'checked-here', note: 'Rechecked live below, prime by prime.' },
      { label: 'The Bombieri–Vinogradov theorem', status: 'assumed', note: 'Proved by Bombieri and by Vinogradov in 1965; a hypothesis of the Lean statement.' },
      { label: 'The variational inequality M > 4 and the sieve argument', status: 'lean', note: 'Refereed in 2014; derived from Bombieri–Vinogradov in Lean 4 by PrimeGapsLib (August 2026).' },
    ],
  },
  {
    id: 'axiom-212',
    title: '212 (Charton et al., 2026)',
    inputs: [
      { label: 'An admissible 45-tuple of width 212', status: 'checked-here', note: 'Rechecked live below.' },
      { label: 'The deduction from the estimates to H₁ ≤ 212', status: 'lean', note: 'A Lean certificate generated by AxiomProver.' },
      { label: 'Five Type I, II and III equidistribution estimates', status: 'assumed', note: 'Hypotheses of the Lean development, from Polymath8a, Baker–Irving and Stadlmann.' },
      { label: 'Bilinear Bombieri–Vinogradov and the Harman decomposition', status: 'assumed', note: 'Hypotheses of the Lean development.' },
      { label: 'The variational certificate, Rayleigh quotient 4.00438… > 4', status: 'separate', note: 'Exact rational arithmetic run separately and supplied as a hypothesis.' },
    ],
  },
  {
    id: 'openai-186',
    title: '186 (OpenAI, 2026)',
    inputs: [
      { label: 'An admissible 40-tuple of width 186', status: 'checked-here', note: 'Rechecked live below.' },
      { label: 'The deduction of DHL[40, 2] and H₁ ≤ 186', status: 'lean', note: 'Lean 4, checked against a challenge file.' },
      { label: 'Kloosterman sum bound |Kl₃| ≤ 3', status: 'assumed', note: 'An axiom, from Deligne’s theorem.' },
      { label: 'Kloosterman correlation bound', status: 'assumed', note: 'An axiom, from Fouvry, Kowalski and Michel (2013).' },
      { label: '104 + 45 numerical integral bounds and 3 cap bounds', status: 'separate', note: 'An axiom in Lean; checked by a Python/FLINT certificate.' },
    ],
  },
];
