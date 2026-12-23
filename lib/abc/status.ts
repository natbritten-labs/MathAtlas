/**
 * Where the abc conjecture stands, as of 23 December 2026.
 *
 * Two Lean proofs of abc were released in December 2026, by OpenAI and by Levent Alpöge with a
 * colleague and Claude. Both have been re-checked independently by Andrew Sutherland (MIT); neither
 * has been refereed. This file holds the dated status board, the map of what abc implies against
 * what is known without it, and the statement files of the announcement of 7 December 2026.
 *
 * OpenAI’s proof (openai/math family 383, 12 December 2026). Sutherland’s page
 * https://math.mit.edu/~drew/abc/ (updated 15 December, read 23 December): all four challenges pass,
 * ClassicalABC (which matches the Formal Conjectures statement), EffectiveABC, SharpHigherABC and
 * MinimalFourTermException; 1,189 modules, 248,201 lines. The scope document (lean/docs/383.md) adds
 * abc over number fields, Vojta’s truncated height inequality and Zilber–Pink, checked on separate pages.
 *
 * Alpöge’s proofs. https://math.mit.edu/~drew/alpoge-anon-claude/ (updated 16 December, read 23
 * December): 14 archives received on 12 December prove all 41 statements announced on the 7th; all
 * 448 checks pass; 14,579,190 lines, counted project by project. Both pages add that whether the
 * formal statements say what is intended is a separate question the checks do not settle. Luke Sernau
 * released a shorter rewriting on 18 December (github.com/lsernau/abc-lean, 558,981 lines), also checked.
 *
 * Beal’s conjecture. https://math.mit.edu/~drew/beal/ (updated 15 December): OpenAI’s Lean proof passes
 * every check; 925 modules, 176,218 lines. The Erdős–Mollin–Walsh paper has no Lean proof in the scope
 * document (lean/docs/385.md).
 *
 * The announcement. On 7 December 2026 Levent Alpöge (Anthropic) announced on X that he and
 * a colleague, not yet named, working with Claude, had proofs of abc over number fields and of
 * related results (Vojta’s conjecture, effective Roth and Mordell, effective Zilber–Pink and others).
 * The public material is an archive of Lean files containing theorem statements only. It was
 * downloaded from https://alpo.ge/statements_only.tar.gz on 8 December 2026 (SHA-256
 * 8320c39d8c43ba74d4ba5d3b2e3bb87a6340764d1c2e5d923d3f99f848636796) and read directly: 41 files,
 * 7,424 lines, each with one theorem, `theorem statement : Statement := sorry`, so that release
 * proved none of the theorems. The announcement itself is cited in Wikipedia’s “abc conjecture” article (X post of
 * 7 December 2026) and was reported within a day. Contrast: on 20 November 2026 Alpöge released a
 * proof of the Riemann hypothesis as complete Lean code, which the Lean FRO and the Mathlib
 * Initiative jointly certified on 21 November (see the Riemann Hypothesis module, The State of Play).
 */

export const STATUS_DATE = '2026-12-23';

/** `checked`: a Lean proof that has been re-checked independently and not yet refereed. */
export type StatusKind = 'checked' | 'proved' | 'computed' | 'disputed' | 'claimed';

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
    id: 'abc',
    title: 'The abc conjecture over the rationals',
    kind: 'checked',
    summary: 'Stated by Oesterlé and Masser in 1985; two Lean proofs since 12 December 2026, not yet refereed.',
    detail: 'In Lean a computer checks every step of a proof. Two were released in December 2026, by different groups, and an independent check confirmed that Lean accepts both. What remains is for mathematicians to confirm that the formal statements say what they should, and to read and referee the arguments.',
    source: 'Oesterlé (1988), Masser (1985); Andrew Sutherland, verification pages at math.mit.edu/~drew (read 23 December 2026)',
  },
  {
    id: 'polynomials',
    title: 'abc for polynomials',
    kind: 'proved',
    summary: 'Proved: the Mason–Stothers theorem (Stothers 1981, Mason 1983–84).',
    detail: 'For coprime polynomials a + b = c, not all constant, the largest degree is less than the number of distinct roots of abc. The proof takes a page. Over function fields the strong forms are proved too.',
    source: 'Stothers (1981), Mason (1984)',
    lesson: 'polynomials-mason-stothers',
  },
  {
    id: 'bounds',
    title: 'Unconditional bounds',
    kind: 'proved',
    summary: 'c < exp(K·rad(abc)^(1/3)·(log rad(abc))³) (Stewart and Yu, 2001).',
    detail: 'Linear forms in logarithms bound c by an exponential of a power of the radical. The conjecture asks for a power of the radical itself, so the gap is enormous. In the other direction, infinitely many triples have c > rad(abc)·exp(6.563·√(log c)/log log c) (Bright, 2024, improving van Frankenhuysen’s 6.068 of 2000).',
    source: 'Stewart and Tijdeman (1986), Stewart and Yu (1991, 2001), van Frankenhuysen (2000), Bright (2024)',
    lesson: 'what-is-proved',
  },
  {
    id: 'exceptional',
    title: 'The exceptional set',
    kind: 'proved',
    summary: 'At most X^(0.6+ε) triples with c ≤ X have rad(abc) < c^λ, for any fixed λ < 1 (2026).',
    detail: 'Browning, Lichtman and Teräväinen (arXiv, October 2024) gave the first power saving over the classical X^(2/3), with exponent 33/50. Bernert (June 2025) reached 0.65 + ε and Li (June 2025) 56/85 + ε; the merged paper of Bernert, Browning, Lichtman and Teräväinen (arXiv v2, May 2026) proves X^(0.6+ε) for λ < 1. These are preprints.',
    source: 'arXiv 2410.12234 (v1 2024, v2 2026), 2506.13364, 2507.02885',
    lesson: 'almost-always-true',
  },
  {
    id: 'computation',
    title: 'Computation',
    kind: 'computed',
    summary: 'Every hit with c < 10¹⁸ is known: 14,482,065 of them (ABC@Home, 2011).',
    detail: 'The highest known quality is still Eric Reyssat’s 1.6299, for 2 + 3¹⁰·109 = 23⁵. Of the 241 known triples of quality above 1.4, none has displaced the top five since 1994. Computation cannot prove the conjecture, but it is consistent with it.',
    source: 'Reken mee met ABC; Bart de Smit’s tables (2019)',
    lesson: 'hunting-for-triples',
  },
  {
    id: 'iut',
    title: 'Inter-universal Teichmüller theory',
    kind: 'disputed',
    summary: 'Claimed proof (Mochizuki, 2012), published in PRIMS in 2021, disputed since 2018.',
    detail: 'Scholze and Stix (2018) say the deduction of Corollary 3.12 from Theorem 3.11 fails. Project LANA’s interim report (July 2026) narrows the question to one compatibility at that step, which it cannot yet prove, and gives no verdict. Frank Calegari said in 2017 that abc had become “a theorem in Kyoto but a conjecture everywhere else”.',
    source: 'PRIMS 57 (2021); Scholze–Stix (2018); Project LANA interim report (17 July 2026)',
    lesson: 'mochizuki-and-iut',
  },
  {
    id: 'openai',
    title: 'OpenAI’s Lean proof',
    kind: 'checked',
    summary: 'Released 12 December 2026: abc over the integers, with explicit constants, and more. Every check passes.',
    detail: 'The Lean proof runs to 248,201 lines and covers the classical conjecture, an effective form, a sharp form for more than three terms and an exceptional four-term case. The classical statement matches the one in Formal Conjectures, a public collection of statements that others wrote. Further Lean files cover abc over number fields and Vojta’s height inequality. The three papers released with it are not yet refereed.',
    source: 'openai/math, 12 December 2026; Sutherland, math.mit.edu/~drew/abc (updated 15 December 2026)',
  },
  {
    id: 'alpoge',
    title: 'Alpöge’s Lean proofs, with Claude',
    kind: 'checked',
    summary: 'Announced 7 December 2026 as 41 statements; all 41 now have Lean proofs, and every check passes.',
    detail: 'Levent Alpöge (Anthropic) announced that he and a colleague, not yet named, working with Claude, had proofs of abc over number fields and related results, including Vojta’s conjecture and effective Roth, Mordell and Zilber–Pink. The first release held statements only. The proofs followed within a week, about 14.6 million lines of Lean, and all 448 independent checks passed. On 18 December Luke Sernau released a much shorter rewriting, about 559,000 lines. None of it is refereed yet.',
    source: 'Announcement on X, 7 December 2026; Sutherland, math.mit.edu/~drew/alpoge-anon-claude (updated 16 December 2026)',
  },
  {
    id: 'beal',
    title: 'Beal’s conjecture',
    kind: 'checked',
    summary: 'OpenAI’s Lean proof of 14 December 2026: xⁱ + yʲ = zᵏ with exponents of 3 or more needs a shared prime factor.',
    detail: 'abc alone gives only that there are finitely many exceptions; this says there are none. Fermat’s Last Theorem follows as the case of equal exponents. The proof runs to 176,218 lines of Lean and passed every independent check. The papers released with it are not yet refereed.',
    source: 'openai/math, 14 December 2026; Sutherland, math.mit.edu/~drew/beal (updated 15 December 2026)',
    lesson: 'fermat-from-abc',
  },
  {
    id: 'powerful',
    title: 'Three powerful numbers in a row',
    kind: 'claimed',
    summary: 'An OpenAI paper of 14 December 2026 claims it never happens. Not refereed, and not covered by the Lean proof.',
    detail: 'A whole number is powerful if every prime dividing it divides it at least twice, like 8 and 9. Erdős, Mollin and Walsh conjectured that three consecutive numbers are never all powerful. abc gives only finitely many such triples.',
    source: 'openai/math, 14 December 2026, paper and lean/docs/385.md (read 23 December 2026)',
    lesson: 'powers-side-by-side',
  },
];

export type KnownStatus = 'proved' | 'partly' | 'open';

export interface Consequence {
  id: string;
  title: string;
  /** What abc gives. */
  fromAbc: string;
  /** What is known without abc. */
  known: string;
  status: KnownStatus;
  who: string;
  lesson?: string;
}

/** What abc implies, and what is known without it from published theorems. */
export const CONSEQUENCES: readonly Consequence[] = [
  {
    id: 'flt',
    title: 'Fermat’s Last Theorem',
    fromAbc: 'An effective abc with quality below 2 gives xⁿ + yⁿ = zⁿ impossible for n ≥ 6 in a few lines; plain abc gives it for all large n.',
    known: 'Proved for every n ≥ 3 by Wiles (1995), with Taylor–Wiles, through modularity.',
    status: 'proved',
    who: 'Wiles; Taylor–Wiles (1995)',
    lesson: 'fermat-from-abc',
  },
  {
    id: 'fermat-catalan',
    title: 'Fermat–Catalan',
    fromAbc: 'Only finitely many solutions of xᵖ + y^q = z^r with 1/p + 1/q + 1/r < 1, over all exponents together.',
    known: 'Finitely many for each fixed (p, q, r) (Darmon and Granville, 1995). Ten solutions are known; finiteness overall is open.',
    status: 'partly',
    who: 'Darmon–Granville (1995)',
    lesson: 'fermat-from-abc',
  },
  {
    id: 'catalan',
    title: 'Catalan: 8 and 9',
    fromAbc: 'Only finitely many pairs of consecutive perfect powers.',
    known: 'Exactly one pair, 8 and 9, proved by Mihăilescu (2002).',
    status: 'proved',
    who: 'Mihăilescu (2002, published 2004)',
    lesson: 'powers-side-by-side',
  },
  {
    id: 'pillai',
    title: 'Pillai’s conjecture',
    fromAbc: 'Each gap k between perfect powers occurs only finitely often.',
    known: 'Open for every k ≥ 2.',
    status: 'open',
    who: 'Pillai (1931)',
    lesson: 'powers-side-by-side',
  },
  {
    id: 'hall',
    title: 'Hall’s conjecture',
    fromAbc: '|x³ − y²| > x^(1/2 − ε) once x is large, when x³ ≠ y² (Nitaj, 1996).',
    known: 'Open; the best unconditional bounds are far weaker.',
    status: 'open',
    who: 'Hall (1971); Nitaj (1996)',
    lesson: 'powers-side-by-side',
  },
  {
    id: 'szpiro',
    title: 'Szpiro’s conjecture',
    fromAbc: 'The modified form is equivalent to abc (Oesterlé, 1988); abc gives |Δ_min| < C·N^(6+ε).',
    known: 'Open; only much weaker bounds are proved.',
    status: 'open',
    who: 'Szpiro; Oesterlé (1988)',
    lesson: 'szpiro-and-the-frey-curve',
  },
  {
    id: 'mordell',
    title: 'Mordell’s conjecture',
    fromAbc: 'abc over number fields implies Faltings’s theorem, and an effective abc would bound the heights of the points (Elkies, 1991, via Belyi maps).',
    known: 'Finiteness proved by Faltings (1983); an effective bound, which would let a computer find all the points, is open.',
    status: 'partly',
    who: 'Faltings (1983); Elkies (1991)',
    lesson: 'wieferich-and-other-consequences',
  },
  {
    id: 'roth',
    title: 'Roth’s theorem',
    fromAbc: 'abc over number fields implies Roth’s theorem (Bombieri, 1994), and an effective abc would make it effective.',
    known: 'Roth (1955) proved it, ineffectively: it bounds how many good approximations there are, not how large they can be.',
    status: 'partly',
    who: 'Roth (1955); Bombieri (1994)',
  },
  {
    id: 'wieferich',
    title: 'Non-Wieferich primes',
    fromAbc: 'Infinitely many primes p with 2^(p−1) ≢ 1 mod p², in every base (Silverman, 1988).',
    known: 'Open: it is not even known that infinitely many primes are not Wieferich primes. Only 1093 and 3511 are known Wieferich primes in base 2.',
    status: 'open',
    who: 'Silverman (1988)',
    lesson: 'wieferich-and-other-consequences',
  },
  {
    id: 'squarefree',
    title: 'Squarefree values of polynomials',
    fromAbc: 'A polynomial with no fixed square factor takes squarefree values with the expected density (Granville, 1998).',
    known: 'Proved for degree up to 3 (Erdős; Hooley); open for general polynomials of degree 4 or more.',
    status: 'partly',
    who: 'Granville (1998)',
    lesson: 'wieferich-and-other-consequences',
  },
  {
    id: 'siegel',
    title: 'Siegel zeros',
    fromAbc: 'A uniform abc over number fields rules out Siegel zeros for the L-functions of imaginary quadratic fields (Granville and Stark, 2000).',
    known: 'No published proof. The Lean proof of the generalised Riemann hypothesis for Dirichlet L-functions (November 2026), which is not yet refereed, excludes them.',
    status: 'open',
    who: 'Granville–Stark (2000)',
  },
  {
    id: 'brocard',
    title: 'Brocard’s problem',
    fromAbc: 'n! + A = k² has finitely many solutions for each A (Dąbrowski, 1996).',
    known: 'Open even for A = 1, where only n = 4, 5, 7 are known.',
    status: 'open',
    who: 'Dąbrowski (1996)',
  },
];

/**
 * The Lean statement files of the 7 December 2026 announcement: [name, lines, sorry count]. Read from
 * the archive on 8 December 2026. Lean proofs of all 41 were released by 12 December.
 */
export const STATEMENT_FILES: readonly (readonly [string, number, number])[] = [
  ['AbcInequalityFields', 89, 1],
  ['AbcInequalityRationals', 51, 1],
  ['AbcInequalityRelative', 72, 1],
  ['ArtinHolomorphy', 62, 1],
  ['BogomolovMiyaokaYau', 331, 1],
  ['BombieriLangConjecture', 228, 1],
  ['BombieriLangHeights', 428, 1],
  ['BombieriLangHypersurface', 194, 1],
  ['ClassGroupsAndFields', 142, 1],
  ['DedekindConjecture', 26, 1],
  ['EffectiveFaltings', 124, 1],
  ['EffectiveFaltingsCosets', 433, 1],
  ['EffectiveMordell', 123, 1],
  ['EffectiveMordellSharp', 126, 1],
  ['EffectiveRidout', 55, 1],
  ['EffectiveRoth', 29, 1],
  ['EffectiveShafarevich', 104, 1],
  ['EffectiveSubspace', 77, 1],
  ['ErdosSzemeredi', 65, 1],
  ['ExtendedRiemannHypothesis', 16, 1],
  ['FourTermEquation', 39, 1],
  ['FueterPolyaConjecture', 284, 1],
  ['FueterPolyaExplicit', 21, 1],
  ['HeightConjecture', 312, 1],
  ['LangSilvermanConjecture', 381, 1],
  ['MordellPlaneCurves', 72, 1],
  ['PolynomialValues', 58, 1],
  ['SerreUniformityQuestion', 113, 1],
  ['ShafarevichVarieties', 245, 1],
  ['SharpMordellConjecture', 787, 1],
  ['SkolemPositivity', 215, 1],
  ['SkolemProblem', 183, 1],
  ['SzpiroConjecture', 195, 1],
  ['SzpiroConjectureSharp', 255, 1],
  ['TorsionConjecture', 90, 1],
  ['UniformBombieriLang', 104, 1],
  ['UniformMordellCount', 75, 1],
  ['UniformMordellCountSharp', 118, 1],
  ['VojtaConjecture', 390, 1],
  ['ZilberPinkConjecture', 315, 1],
  ['ZilberPinkHeights', 397, 1],
];

/**
 * The constant in the file AbcInequalityRationals.lean: for every n ≥ 0 and every coprime a + b = c,
 *   c ≤ K(n) · rad(abc)^(1 + 1/(n+1)),  with K(n) = tower 3 (12n + 90) = 2^(2^(2^(12n + 90))).
 * K is far too large to write down, so it is described by its iterated base-2 logarithms.
 */
export function claimedConstantLogs(n: number): { epsilon: number; log2log2log2K: number; log10log2log2K: number } {
  const m = Math.max(0, Math.min(1000, Math.floor(Number.isFinite(n) ? n : 0)));
  const top = 12 * m + 90; // log₂ log₂ log₂ K
  return { epsilon: 1 / (m + 1), log2log2log2K: top, log10log2log2K: top * Math.log10(2) };
}

/**
 * Whether the claimed explicit bound says anything about a triple: it rules a triple out only if
 * c > K·rad^(1+ε), i.e. log₂ c − (1+ε)·log₂ rad > log₂ K = 2^(2^(12n+90)). For any c that can be
 * written down, log₂ c is below 2^60, so the bound never rules out a computable triple.
 */
export function claimedBoundExcludes(log2c: number, log2rad: number, n: number): boolean {
  const { epsilon, log2log2log2K } = claimedConstantLogs(n);
  const gap = log2c - (1 + epsilon) * log2rad;
  if (!(gap > 0)) return false;
  // log₂ K = 2^(2^top), so gap > log₂ K exactly when log₂ log₂ gap > top.
  const ll = Math.log2(Math.log2(gap));
  return Number.isFinite(ll) && ll > log2log2log2K;
}
