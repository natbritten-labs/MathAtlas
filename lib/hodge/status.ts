/**
 * Where the Hodge conjecture stands, as data: the cases known (or claimed) with their status history
 * and sources, the timeline of events from 1924 to December 2026, the map of consequences and
 * relatives, and a few helpers (which cells (dimension n, codimension p) are known for every variety,
 * the state of knowledge on a given date, filtering events by date and status).
 *
 * Statuses: `proved` (accepted as a proof), `preprint` (posted, not yet refereed),
 * `claimed-unverified` (claimed, not independently verified; a Lean proof that no identified outsider has re-run counts as this), `withdrawn`. Every fact about 2025–2026 was
 * checked against the primary sources on 24 December 2026 (`AS_OF`); nothing is dated after that day.
 *
 * Dates are ISO strings (YYYY-MM-DD) and compare as strings. When only the year or month is known the
 * date is the first of that year or month and `precision` says so.
 */
import type { Quadratic } from './lattice';

export type CaseStatus = 'proved' | 'preprint' | 'claimed-unverified' | 'withdrawn';
/** An event's status: the status of what it is about, or `record` for a statement, a prize or a survey. */
export type EventStatus = CaseStatus | 'record';
export type Precision = 'day' | 'month' | 'year';

export const CASE_STATUSES: CaseStatus[] = ['proved', 'preprint', 'claimed-unverified', 'withdrawn'];
export const EVENT_STATUSES: EventStatus[] = [...CASE_STATUSES, 'record'];

export const STATUS_LABEL: Record<EventStatus, string> = {
  proved: 'proved',
  
  preprint: 'preprint, not yet refereed',
  'claimed-unverified': 'claimed, not independently verified',
  withdrawn: 'withdrawn',
  record: 'on record',
};

/** The day the recent facts were checked; the last date anything can show. */
export const AS_OF = '2026-12-24';
/** The first date the demos show: Lefschetz's (1,1) theorem. */
export const START = '1924-01-01';
/** Hodge stated the conjecture at the 1950 International Congress. */
export const STATED = '1950-01-01';

export interface Source {
  label: string;
  url: string;
}

const CLAY: Source = { label: 'Clay Mathematics Institute: the Hodge conjecture (with Deligne’s problem description)', url: 'https://www.claymath.org/millennium/hodge-conjecture/' };
const VOISIN_POST: Source = {
  label: 'Claire Voisin, “The status of the Hodge conjecture”, guest post on Terence Tao’s blog',
  url: 'https://terrytao.wordpress.com/2026/09/12/the-status-of-the-hodge-conjecture/',
};
const zb = (query: string, label: string): Source => ({ label: `zbMATH Open: ${label}`, url: `https://zbmath.org/?q=${encodeURIComponent(query).replace(/%20/g, '+')}` });

const MARKMAN: Source = { label: 'Markman, arXiv 2502.03415', url: 'https://arxiv.org/abs/2502.03415' };
const FF_WEIL: Source = { label: 'Floccari and Fu, arXiv 2504.13607 (J. Math. Pures Appl. 210, 2026)', url: 'https://arxiv.org/abs/2504.13607' };
const FF_KUMMER: Source = { label: 'Floccari and Fu, arXiv 2610.31740', url: 'https://arxiv.org/abs/2610.31740' };
const FOSTER: Source = { label: 'Foster, arXiv 2512.04114', url: 'https://arxiv.org/abs/2512.04114' };
const OPENAI_CM: Source = {
  label: 'OpenAI, “The rational Hodge conjecture for CM abelian varieties” (openai/math on GitHub)',
  url: 'https://github.com/openai/math/blob/main/preprints/The-rational-Hodge-conjecture-for-CM-abelian-varieties-October-6-2026/paper.pdf',
};
const VHS: Source = { label: 'van Hoften and Sempliner, “The Hodge Conjecture for CM abelian varieties”, Hexagon 2610.00259', url: 'https://hexagonmath.org/2610.00259v2' };
const MILNE: Source = { label: 'Milne, arXiv 2612.32557', url: 'https://arxiv.org/abs/2612.32557' };
const WEN: Source = { label: 'Wen and Wen, arXiv 2612.01140', url: 'https://arxiv.org/abs/2612.01140' };
const FF_KUMMER_REST: Source = { label: 'Floccari and Fu, arXiv 2612.14964', url: 'https://arxiv.org/abs/2612.14964' };
const OPENAI_TREE = 'https://github.com/openai/math/tree/main/preprints/';
const OPENAI_WEIL: Source = { label: 'OpenAI, “Weil classes and Hodge classes on abelian powers” (openai/math on GitHub)', url: `${OPENAI_TREE}Weil-classes-and-Hodge-classes-on-abelian-powers-October-6-2026` };
const OPENAI_COVERS: Source = {
  label: 'OpenAI, “Abelian covers, Gale correspondences, and the Hodge conjecture for powers” (openai/math on GitHub)',
  url: `${OPENAI_TREE}Abelian-covers-Gale-correspondences-and-the-Hodge-conjecture-for-powers-October-6-2026`,
};
const OPENAI_K3_LOCUS: Source = {
  label: 'OpenAI, “Algebraic Kuga–Satake correspondences and Hodge conjectures on a K3 quadratic locus” (openai/math on GitHub)',
  url: `${OPENAI_TREE}Algebraic-Kuga-Satake-correspondences-and-Hodge-conjectures-on-a-K3-quadratic-locus-September-30-2026`,
};
const OPENAI_MT: Source = { label: 'OpenAI, “The Mumford–Tate conjecture for abelian varieties” (openai/math on GitHub)', url: `${OPENAI_TREE}The-Mumford-Tate-conjecture-for-abelian-varieties-December-11-2026` };
const OPENAI_TATE: Source = {
  label: 'OpenAI, “The Tate conjecture for divisors in positive characteristic” (openai/math on GitHub)',
  url: `${OPENAI_TREE}The-Tate-conjecture-for-divisors-in-positive-characteristic-December-19-2026`,
};
const OPENAI_K3: Source = {
  label: 'OpenAI, “The rational Hodge conjecture for products of K3 surfaces” and its withdrawal notice (openai/math on GitHub)',
  url: 'https://github.com/openai/math/tree/main/preprints/The-rational-Hodge-conjecture-for-products-of-K3-surfaces-October-4-2026',
};

// ---------------------------------------------------------------------------------------------
// Cells (dimension n, codimension p) known for every smooth projective variety
// ---------------------------------------------------------------------------------------------

/**
 * Whether the Hodge conjecture is known for every smooth projective variety of dimension n in
 * codimension p: p = 0 and p = n (trivial), p = 1 (Lefschetz), p = n − 1 (hard Lefschetz). Every p
 * is covered when n ≤ 3. False for p outside 0…n or n < 0.
 */
export function isKnownForAll(n: number, p: number): boolean {
  if (!Number.isInteger(n) || !Number.isInteger(p) || n < 0 || p < 0 || p > n) return false;
  return p === 0 || p === n || p === 1 || p === n - 1;
}

/**
 * The date from which a cell counts as known for all varieties in the demos, or null if it is open:
 * the trivial cells and divisors from 1924 (Lefschetz), curves from 1941, when Hodge’s harmonic theory
 * gave the hard Lefschetz theorem its proof.
 */
export function knownForAllSince(n: number, p: number): string | null {
  if (!isKnownForAll(n, p)) return null;
  if (p === 0 || p === n || p === 1) return START;
  return '1941-01-01';
}

export function isKnownForAllAt(n: number, p: number, date: string): boolean {
  const since = knownForAllSince(n, p);
  return since !== null && since <= date;
}

// ---------------------------------------------------------------------------------------------
// Special families
// ---------------------------------------------------------------------------------------------

interface StatusChange {
  date: string;
  precision: Precision;
  status: CaseStatus;
  note: string;
}

export interface KnownCase {
  id: string;
  name: string;
  who: string;
  /** The precise claim. */
  claim: string;
  /** Which cells (n, p) of the grid (n ≤ 6) the family reaches. */
  touches: (n: number, p: number) => boolean;
  /** Status changes in date order; the first is when the case appeared. */
  history: StatusChange[];
  sources: Source[];
  /** Extra context for the card. */
  remark?: string;
}

const middle = (n: number, p: number) => n >= 4 && p >= 2 && p <= n - 2;

export const KNOWN_CASES: KnownCase[] = [
  {
    id: 'cubic-fourfolds',
    name: 'Cubic fourfolds',
    who: 'Zucker, 1977',
    claim: 'Smooth cubic hypersurfaces in ℙ⁵: every rational (2, 2) class is algebraic.',
    touches: (n, p) => n === 4 && p === 2,
    history: [{ date: '1977-01-01', precision: 'year', status: 'proved', note: 'Steven Zucker’s proof' }],
    sources: [zb('au:Zucker py:1977', 'Zucker, 1977')],
  },
  {
    id: 'uniruled-fourfolds',
    name: 'Fourfolds covered by rational curves',
    who: 'Conte and Murre, 1978',
    claim: 'Uniruled fourfolds, those swept out by rational curves: every rational (2, 2) class is algebraic.',
    touches: (n, p) => n === 4 && p === 2,
    history: [{ date: '1978-01-01', precision: 'year', status: 'proved', note: 'Alberto Conte and Jacob Murre’s proof' }],
    sources: [zb('au:Conte au:Murre py:1978', 'Conte and Murre, 1978')],
  },
  {
    id: 'abelian-fourfolds',
    name: 'All abelian fourfolds',
    who: 'Markman, 2025',
    claim:
      'Weil classes are algebraic on Weil-type abelian sixfolds of discriminant −1 and, through a degeneration argument of Schoen, on all Weil-type abelian fourfolds. The Hodge conjecture for every abelian fourfold follows.',
    touches: (n, p) => n === 4 && p === 2,
    history: [{ date: '2025-02-05', precision: 'day', status: 'proved', note: 'Eyal Markman, arXiv 2502.03415, version 1' }],
    sources: [MARKMAN, VOISIN_POST],
    remark:
      'Posted on arXiv; Voisin’s survey of September 2026 describes it as major recent progress. Counted here as proved; no journal publication is claimed.',
  },
  {
    id: 'weil-discriminant-one',
    name: 'Weil-type abelian fourfolds of discriminant 1, and their powers',
    who: 'Floccari and Fu, 2025',
    claim:
      'A new proof for Weil-type abelian fourfolds of discriminant 1, and for their powers, through singular hyper-Kähler varieties of OG6 type.',
    touches: (n, p) => n === 4 && p === 2,
    history: [
      { date: '2025-04-01', precision: 'month', status: 'preprint', note: 'Salvatore Floccari and Lie Fu, arXiv 2504.13607' },
      { date: '2026-01-01', precision: 'year', status: 'proved', note: 'published in J. Math. Pures Appl. 210 (2026), 103876' },
    ],
    sources: [FF_WEIL],
  },
  {
    id: 'generalised-kummer',
    name: 'Hyper-Kähler varieties of generalised Kummer type, dimension divisible by 4',
    who: 'Floccari and Fu, 2026',
    claim:
      'The Hodge conjecture for hyper-Kähler varieties of generalised Kummer type in every dimension divisible by 4 (version 2), relying on Josiah Foster’s proof of the Lefschetz standard conjecture for these varieties.',
    touches: (n, p) => n === 4 && p === 2,
    history: [
      { date: '2026-10-22', precision: 'day', status: 'preprint', note: 'version 1: dimension 2n with n + 1 prime, and conditional results' },
      { date: '2026-11-23', precision: 'day', status: 'preprint', note: 'version 2: unconditional in every dimension divisible by 4' },
    ],
    sources: [FF_KUMMER, FOSTER],
    remark: 'Foster’s arXiv 2512.04114 (version 2 of 27 October 2026) is itself a preprint.',
  },
  {
    id: 'generalised-kummer-rest',
    name: 'Generalised Kummer type, every other dimension',
    who: 'Wen and Wen; Floccari and Fu, 2026',
    claim:
      'The Hodge conjecture for hyper-Kähler varieties of generalised Kummer type in the dimensions not divisible by 4 (6, 10, 14, …), and for all their powers. With the case above, every dimension is covered.',
    touches: (n, p) => n === 6 && p >= 2 && p <= 4,
    history: [
      { date: '2026-12-01', precision: 'day', status: 'preprint', note: 'Xueqing Wen and Yaoxiong Wen, arXiv 2612.01140 (version 2 on 8 December)' },
      { date: '2026-12-09', precision: 'day', status: 'preprint', note: 'a second, shorter proof by Salvatore Floccari and Lie Fu, arXiv 2612.14964' },
    ],
    sources: [WEN, FF_KUMMER_REST],
    remark: 'Both build on Floccari and Fu’s preprint for dimensions divisible by 4.',
  },
  {
    id: 'cm-abelian',
    name: 'Abelian varieties with complex multiplication, every codimension',
    who: 'OpenAI, 2026',
    claim:
      'The rational Hodge conjecture in every codimension for every complex abelian variety with complex multiplication, and for products and powers of them.',
    touches: middle,
    history: [
      { date: '2026-10-06', precision: 'day', status: 'claimed-unverified', note: 'released publicly in the GitHub repository openai/math; first version dated 30 September 2026; author listed only as “OpenAI”' },
      { date: '2026-10-15', precision: 'day', status: 'claimed-unverified', note: 'Pol van Hoften and Jack Sempliner post version 2 of their own unrefereed proof, which follows OpenAI’s with a modified argument' },
      { date: '2026-10-26', precision: 'day', status: 'claimed-unverified', note: 'OpenAI adds a Lean formalisation of the main statement, revised on 29 October; MathVet, an independent reviewer, finds that the statement matches the claim but has not re-run the proof; the consequences for the Tate and standard conjectures are not formalised' },
      { date: '2026-12-19', precision: 'day', status: 'claimed-unverified', note: 'James Milne’s survey, arXiv 2612.32557, states the result as a theorem and works out its consequences' },
    ],
    sources: [OPENAI_CM, VHS, MILNE],
    remark: 'Claimed, with a Lean proof. We found no completed re-run of that proof by an identified outside party, and none of these papers has been refereed.',
  },
  {
    id: 'openai-abelian-powers',
    name: 'More abelian varieties and Jacobians, and their powers',
    who: 'OpenAI, 2026',
    claim:
      'Powers of abelian varieties of dimension at most five with an imaginary-quadratic action, and of certain sixfolds with one. A companion paper covers powers of Jacobians of abelian covers of curves at Hodge-generic points, and of very general diagonal complete intersections of at most two equations.',
    touches: middle,
    history: [{ date: '2026-10-06', precision: 'day', status: 'claimed-unverified', note: 'two papers in the repository openai/math' }],
    sources: [OPENAI_WEIL, OPENAI_COVERS],
    remark: 'The first paper uses the CM result. Neither has a Lean formalisation, and no independent check has been found.',
  },
  {
    id: 'k3-locus',
    name: 'Powers of some special K3 surfaces',
    who: 'OpenAI, 2026',
    claim: 'All powers of projective K3 surfaces whose transcendental lattice embeds, over ℚ, in one particular six-parameter quadratic form.',
    touches: (n, p) => (n === 4 || n === 6) && p >= 2 && p <= n - 2,
    history: [{ date: '2026-09-30', precision: 'day', status: 'claimed-unverified', note: 'dated 30 September 2026, in the repository openai/math' }],
    sources: [OPENAI_K3_LOCUS],
    remark: 'Separate from the withdrawn papers on K3 surfaces, and not covered by the Lean formalisation. No independent check has been found.',
  },
  {
    id: 'k3-products',
    name: 'Products of K3 surfaces',
    who: 'OpenAI, 2026',
    claim: 'The rational Hodge conjecture for products of K3 surfaces.',
    touches: (n, p) => (n === 4 || n === 6) && p >= 2 && p <= n - 2,
    history: [
      { date: '2026-10-04', precision: 'day', status: 'claimed-unverified', note: 'preprint dated 4 October 2026' },
      { date: '2026-10-06', precision: 'day', status: 'withdrawn', note: 'withdrawn with two companion papers after a sign error in a supporting argument (the notice is dated 6 October, the change log 7 October)' },
    ],
    sources: [OPENAI_K3],
    remark: 'The companions were on Weil classes on split abelian eightfolds and on Kuga–Satake correspondences for K3 surfaces. A count the argument needed to be 0 is really −2m, so a cancellation step fails. The notice says the withdrawal “does not assert that the mathematical statement is false”.',
  },
];

/** The status of a case on a date, or null if it had not appeared yet. */
export function caseStatusAt(c: KnownCase, date: string): CaseStatus | null {
  let status: CaseStatus | null = null;
  for (const h of c.history) if (h.date <= date) status = h.status;
  return status;
}

export interface CaseOnDate {
  case: KnownCase;
  status: CaseStatus;
}

/** The cases that had appeared by a date, with their status then, keeping only the given statuses. */
export function casesAt(date: string, statuses: readonly CaseStatus[] = CASE_STATUSES): CaseOnDate[] {
  const out: CaseOnDate[] = [];
  for (const c of KNOWN_CASES) {
    const status = caseStatusAt(c, date);
    if (status && statuses.includes(status)) out.push({ case: c, status });
  }
  return out;
}

const RANK: Record<CaseStatus, number> = { proved: 0, preprint: 1, 'claimed-unverified': 2, withdrawn: 3 };

/**
 * The strongest live status among the families reaching an open cell on a date (withdrawn claims do
 * not count), or null if none does or the cell is known for every variety.
 */
export function cellFamilyStatusAt(n: number, p: number, date: string, statuses: readonly CaseStatus[] = CASE_STATUSES): CaseStatus | null {
  if (isKnownForAllAt(n, p, date)) return null;
  let best: CaseStatus | null = null;
  for (const { case: c, status } of casesAt(date, statuses)) {
    if (status === 'withdrawn' || !c.touches(n, p)) continue;
    if (best === null || RANK[status] < RANK[best]) best = status;
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------

export type EventKind = 'theorem' | 'counterexample' | 'statement' | 'prize' | 'claim' | 'withdrawal';
export const EVENT_KINDS: EventKind[] = ['theorem', 'counterexample', 'statement', 'prize', 'claim', 'withdrawal'];
export const KIND_LABEL: Record<EventKind, string> = {
  theorem: 'theorem',
  counterexample: 'counterexample',
  statement: 'statement or correction',
  prize: 'prize',
  claim: 'claim',
  withdrawal: 'withdrawal',
};

export interface TimelineEvent {
  id: string;
  date: string;
  precision: Precision;
  kind: EventKind;
  status: EventStatus;
  title: string;
  what: string;
  why: string;
  source: Source;
}

export const EVENTS: TimelineEvent[] = [
  {
    id: 'lefschetz',
    date: '1924-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Lefschetz’s (1,1) theorem',
    what: 'Solomon Lefschetz proves that every integral class of type (1, 1) is the class of a divisor.',
    why: 'The case p = 1, decades before the conjecture was stated; with the hard Lefschetz theorem it settles curves too.',
    source: zb('au:Lefschetz py:1924', 'Lefschetz, 1924'),
  },
  {
    id: 'hodge-book',
    date: '1941-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Hodge’s harmonic integrals',
    what: 'W. V. D. Hodge’s book on the theory and applications of harmonic integrals: every class has a unique harmonic representative, and the classes split by type (p, q).',
    why: 'The machinery the conjecture is phrased in: types, and the harmonic forms of the earlier lessons.',
    source: zb('au:Hodge py:1941', 'Hodge, 1941'),
  },
  {
    id: 'icm-1950',
    date: '1950-01-01',
    precision: 'year',
    kind: 'statement',
    status: 'record',
    title: 'Hodge states the conjecture',
    what: 'In his address to the International Congress of Mathematicians in Cambridge, Massachusetts (proceedings 1952), Hodge asks whether every class of type (p, p) is algebraic.',
    why: 'The problem itself. Hodge asked for integer coefficients; that version later turned out to be false.',
    source: { label: 'International Mathematical Union: ICM proceedings', url: 'https://www.mathunion.org/icm/proceedings' },
  },
  {
    id: 'kodaira-spencer',
    date: '1953-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Kodaira and Spencer reprove Lefschetz',
    what: 'Kunihiko Kodaira and Donald Spencer give a proof of the Lefschetz (1,1) theorem with sheaf cohomology.',
    why: 'The modern proof: the exponential sequence. It shows why divisors are special, and why the method stops at p = 1.',
    source: zb('au:Kodaira au:Spencer py:1953', 'Kodaira and Spencer, 1953'),
  },
  {
    id: 'atiyah-hirzebruch',
    date: '1962-01-01',
    precision: 'year',
    kind: 'counterexample',
    status: 'proved',
    title: 'Integers are not enough',
    what: 'Michael Atiyah and Friedrich Hirzebruch find torsion classes that are not algebraic (Topology 1, 1962).',
    why: 'The integral version is false, so the conjecture is stated with rational coefficients.',
    source: zb('au:Atiyah au:Hirzebruch py:1962', 'Atiyah and Hirzebruch, 1962'),
  },
  {
    id: 'grothendieck',
    date: '1969-01-01',
    precision: 'year',
    kind: 'statement',
    status: 'proved',
    title: 'Grothendieck corrects the generalised conjecture',
    what: 'Alexander Grothendieck shows that Hodge’s generalised conjecture, as stated, is false, and gives the corrected form (Topology 8, 1969).',
    why: 'Part of Grothendieck’s programme of standard conjectures and motives, where the Hodge conjecture plays a central role.',
    source: zb('au:Grothendieck py:1969', 'Grothendieck, 1969'),
  },
  {
    id: 'weil',
    date: '1977-01-01',
    precision: 'year',
    kind: 'statement',
    status: 'record',
    title: 'Weil’s Hodge ring',
    what: 'André Weil, “Abelian varieties and the Hodge ring”: on certain abelian varieties there are Hodge classes not generated by divisors, now called Weil classes.',
    why: 'Weil classes became the test case: the abelian fourfold case solved in 2025 is exactly about them.',
    source: CLAY,
  },
  {
    id: 'zucker-tori',
    date: '1977-01-01',
    precision: 'year',
    kind: 'counterexample',
    status: 'proved',
    title: 'Complex tori where it fails',
    what: 'Steven Zucker finds complex tori, not algebraic, with Hodge classes that are not combinations of classes of analytic subvarieties.',
    why: 'The word “projective” in the statement cannot be dropped.',
    source: CLAY,
  },
  {
    id: 'zucker-cubic',
    date: '1977-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Cubic fourfolds',
    what: 'Zucker proves the Hodge conjecture for cubic fourfolds.',
    why: 'An early family in the first open dimension, four.',
    source: zb('au:Zucker py:1977', 'Zucker, 1977'),
  },
  {
    id: 'conte-murre',
    date: '1978-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Uniruled fourfolds',
    what: 'Alberto Conte and Jacob Murre prove it for fourfolds covered by rational curves.',
    why: 'Another family in dimension four.',
    source: zb('au:Conte au:Murre py:1978', 'Conte and Murre, 1978'),
  },
  {
    id: 'deligne-absolute',
    date: '1982-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Absolute Hodge classes',
    what: 'Pierre Deligne proves that every Hodge class on an abelian variety is absolute Hodge (Lecture Notes in Mathematics 900, 1982).',
    why: 'A property every algebraic class has, proved for all Hodge classes on abelian varieties: strong evidence, though weaker than the conjecture.',
    source: zb('au:Deligne py:1982', 'Deligne, 1982'),
  },
  {
    id: 'kollar',
    date: '1992-01-01',
    precision: 'year',
    kind: 'counterexample',
    status: 'proved',
    title: 'Kollár’s examples',
    what: 'János Kollár gives examples of integral Hodge classes that are not algebraic even though a multiple is, with no torsion involved.',
    why: 'A second, deeper reason the integral version fails; the rational version is untouched.',
    source: CLAY,
  },
  {
    id: 'cdk',
    date: '1995-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Hodge loci are algebraic',
    what: 'Eduardo Cattani, Pierre Deligne and Aroldo Kaplan prove that the locus where a class stays of type (p, p) in a family is algebraic (JAMS 8, 1995).',
    why: 'Exactly what the conjecture predicts, proved without it: the strongest general evidence.',
    source: zb('au:Cattani au:Deligne au:Kaplan py:1995', 'Cattani, Deligne and Kaplan, 1995'),
  },
  {
    id: 'clay',
    date: '2000-05-24',
    precision: 'day',
    kind: 'prize',
    status: 'record',
    title: 'A Millennium Prize problem',
    what: 'In Paris the Clay Mathematics Institute names seven Millennium Prize problems, the Hodge conjecture among them, with a million dollars for each solution.',
    why: 'The prize is unclaimed: the conjecture is open.',
    source: CLAY,
  },
  {
    id: 'voisin-kahler',
    date: '2002-01-01',
    precision: 'year',
    kind: 'counterexample',
    status: 'proved',
    title: 'The Kähler analogue fails',
    what: 'Claire Voisin shows that on compact Kähler manifolds the analogue fails even when “subvarieties” is replaced by Chern classes of coherent sheaves (IMRN 2002).',
    why: 'A proof cannot rely on Kähler geometry alone: it has to use that the variety is algebraic.',
    source: zb('au:Voisin py:2002', 'Voisin, 2002'),
  },
  {
    id: 'markman',
    date: '2025-02-05',
    precision: 'day',
    kind: 'theorem',
    status: 'proved',
    title: 'All abelian fourfolds',
    what: 'Eyal Markman shows Weil classes are algebraic on all Weil-type abelian fourfolds, which completes the Hodge conjecture for abelian fourfolds.',
    why: 'Weil’s 1977 test case, open for nearly fifty years. Voisin calls it major recent progress.',
    source: MARKMAN,
  },
  {
    id: 'floccari-fu-weil',
    date: '2025-04-01',
    precision: 'month',
    kind: 'theorem',
    status: 'proved',
    title: 'A second route to Weil classes',
    what: 'Salvatore Floccari and Lie Fu give a new proof for Weil-type abelian fourfolds of discriminant 1 and their powers, through singular OG6 hyper-Kähler varieties; published in 2026.',
    why: 'An independent method for the same classes, through hyper-Kähler geometry.',
    source: FF_WEIL,
  },
  {
    id: 'voisin-post',
    date: '2026-09-12',
    precision: 'day',
    kind: 'statement',
    status: 'record',
    title: 'Voisin on the status of the conjecture',
    what: 'Claire Voisin’s guest post on Terence Tao’s blog surveys the problem: two approaches have stalled, the standard conjectures are special cases, Markman’s result is big progress.',
    why: 'An expert’s map of the problem, and a suggested route to a counterexample: a Hodge locus not defined over a number field.',
    source: VOISIN_POST,
  },
  {
    id: 'k3-claim',
    date: '2026-10-04',
    precision: 'day',
    kind: 'claim',
    status: 'withdrawn',
    title: 'Claim: products of K3 surfaces',
    what: 'An OpenAI preprint dated 4 October 2026 claims the rational Hodge conjecture for products of K3 surfaces.',
    why: 'It was withdrawn two days later; see the withdrawal.',
    source: OPENAI_K3,
  },
  {
    id: 'cm-claim',
    date: '2026-10-06',
    precision: 'day',
    kind: 'claim',
    status: 'claimed-unverified',
    title: 'Claim: CM abelian varieties',
    what: 'OpenAI releases a preprint (first version dated 30 September 2026) claiming the rational Hodge conjecture in every codimension for abelian varieties with complex multiplication, and their products and powers.',
    why: 'If correct, it covers a whole class of varieties, in every dimension. A Lean proof followed; it is not refereed, and we found no completed outside re-run of it.',
    source: OPENAI_CM,
  },
  {
    id: 'k3-withdrawn',
    date: '2026-10-06',
    precision: 'day',
    kind: 'withdrawal',
    status: 'withdrawn',
    title: 'Three papers withdrawn',
    what: 'The K3 paper and two companions, on Weil classes on split abelian eightfolds and on Kuga–Satake correspondences, are withdrawn after a sign error in a supporting argument. OpenAI’s notice is dated 6 October; its change log says 7 October.',
    why: 'The notice says the withdrawal “does not assert that the mathematical statement is false”.',
    source: OPENAI_K3,
  },
  {
    id: 'cm-rewritten',
    date: '2026-10-15',
    precision: 'day',
    kind: 'claim',
    status: 'preprint',
    title: 'A second write-up of the CM proof',
    what: 'Pol van Hoften and Jack Sempliner post version 2 of their own proof for CM abelian varieties, following OpenAI’s with a modified argument. They say the text is entirely human-written, and that they made extensive use of ChatGPT in preparing it.',
    why: 'Two mathematicians outside OpenAI followed the argument closely enough to give their own version of it. That version is not refereed either.',
    source: VHS,
  },
  {
    id: 'kummer-v1',
    date: '2026-10-22',
    precision: 'day',
    kind: 'theorem',
    status: 'preprint',
    title: 'Generalised Kummer varieties',
    what: 'Floccari and Fu post a preprint proving the conjecture for hyper-Kähler varieties of generalised Kummer type of dimension 2n with n + 1 prime, with conditional results beyond.',
    why: 'A new family of hyper-Kähler varieties in infinitely many dimensions.',
    source: FF_KUMMER,
  },
  {
    id: 'cm-lean',
    date: '2026-10-26',
    precision: 'day',
    kind: 'claim',
    status: 'claimed-unverified',
    title: 'Lean formalisation of the CM claim',
    what: 'OpenAI adds a Lean formalisation of the main statement for CM abelian varieties; the consequences for the Tate and standard conjectures are not formalised.',
    why: 'A formal check of the argument against the formal statement used, which is only as good as that statement.',
    source: OPENAI_CM,
  },
  {
    id: 'foster',
    date: '2026-10-27',
    precision: 'day',
    kind: 'theorem',
    status: 'preprint',
    title: 'Lefschetz standard conjecture for Kummer type',
    what: 'Version 2 of Josiah Foster’s preprint proves the Lefschetz standard conjecture for hyper-Kähler varieties of generalised Kummer type.',
    why: 'The input that lets Floccari and Fu remove their conditions.',
    source: FOSTER,
  },
  {
    id: 'kummer-v2',
    date: '2026-11-23',
    precision: 'day',
    kind: 'theorem',
    status: 'preprint',
    title: 'Kummer type, every dimension divisible by 4',
    what: 'Version 2 of the Floccari–Fu preprint establishes the main result unconditionally in all dimensions divisible by 4, using Foster’s result.',
    why: 'Still a preprint, not yet refereed.',
    source: FF_KUMMER,
  },
  {
    id: 'kummer-rest',
    date: '2026-12-01',
    precision: 'day',
    kind: 'theorem',
    status: 'preprint',
    title: 'Kummer type, the remaining dimensions',
    what: 'Xueqing Wen and Yaoxiong Wen prove the conjecture for generalised Kummer type in the dimensions not divisible by 4. Floccari and Fu post a shorter proof on 9 December.',
    why: 'Together these preprints cover every hyper-Kähler variety of generalised Kummer type.',
    source: WEN,
  },
  {
    id: 'mumford-tate',
    date: '2026-12-11',
    precision: 'day',
    kind: 'claim',
    status: 'claimed-unverified',
    title: 'Claim: Mumford–Tate for abelian varieties',
    what: 'An OpenAI preprint claims the Mumford–Tate conjecture for abelian varieties over number fields: the Galois action on their cohomology is as large as their Hodge classes allow.',
    why: 'It ties the Hodge conjecture for abelian varieties to the Tate conjecture for them, but produces no subvarieties itself. OpenAI’s published Lean statements do not include it.',
    source: OPENAI_MT,
  },
  {
    id: 'milne',
    date: '2026-12-19',
    precision: 'day',
    kind: 'statement',
    status: 'record',
    title: 'Milne on the CM case',
    what: 'James Milne posts an account of the CM result, stated as a theorem, and explains what it gives for the Tate and standard conjectures on abelian varieties over finite fields.',
    why: 'Milne had shown years earlier that the CM case would imply the Tate conjecture for abelian varieties over finite fields.',
    source: MILNE,
  },
  {
    id: 'tate-divisors',
    date: '2026-12-19',
    precision: 'day',
    kind: 'claim',
    status: 'claimed-unverified',
    title: 'Claim: Tate conjecture for divisors',
    what: 'An OpenAI preprint claims the Tate conjecture for divisors in positive characteristic. Its Lean proof covers varieties of dimension at most two over finite fields, and Andrew Sutherland re-ran the checks on that part.',
    why: 'The finite-field counterpart of Lefschetz’s (1,1) theorem. The higher-dimensional statement has not been checked independently.',
    source: OPENAI_TATE,
  },
];

/** Events up to and including a date, keeping only the given statuses and kinds. */
export function eventsUntil(date: string, statuses: readonly EventStatus[] = EVENT_STATUSES, kinds: readonly EventKind[] = EVENT_KINDS): TimelineEvent[] {
  return EVENTS.filter((e) => e.date <= date && statuses.includes(e.status) && kinds.includes(e.kind));
}

// ---------------------------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------------------------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** “5 February 2025”, “April 2025” or “1924”, without locale lookups (the same on server and client). */
export function formatDate(date: string, precision: Precision = 'day'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return '—';
  const [, y, mo, d] = m;
  if (precision === 'year') return y;
  const month = MONTHS[Number(mo) - 1];
  if (!month) return '—';
  return precision === 'month' ? `${month} ${y}` : `${Number(d)} ${month} ${y}`;
}

/** A year as a fraction (1977.0 for 1 January 1977), for placing events on an axis. */
export function yearFraction(date: string): number {
  const [y, mo, d] = date.split('-').map(Number);
  return y + (mo - 1) / 12 + (d - 1) / 365;
}

const pad = (k: number) => String(k).padStart(2, '0');

/**
 * The dates the history slider steps through: 1 January of each year from 1924 to 2024, the first of
 * each month of 2025 and 2026, every date in the data, and `AS_OF`; sorted, without repeats, none
 * after `AS_OF`.
 */
export function dateStops(): string[] {
  const set = new Set<string>();
  for (let y = 1924; y <= 2024; y++) set.add(`${y}-01-01`);
  for (const y of [2025, 2026]) for (let m = 1; m <= 12; m++) set.add(`${y}-${pad(m)}-01`);
  for (const c of KNOWN_CASES) for (const h of c.history) set.add(h.date);
  for (const e of EVENTS) set.add(e.date);
  set.add(AS_OF);
  return [...set].filter((d) => d <= AS_OF).sort();
}

// ---------------------------------------------------------------------------------------------
// The map of consequences and relatives
// ---------------------------------------------------------------------------------------------

export type NodeStatus = 'proved' | 'open' | 'claimed';

export interface MapNode {
  id: string;
  label: string;
  /** A second line under the label. */
  sub: string;
  status: NodeStatus;
  /** Centre in a 760 × 470 box (nodes are 160 × 46). */
  x: number;
  y: number;
  text: string;
}

export interface MapEdge {
  from: string;
  to: string;
  label: 'implies' | 'implies (on X × X)' | 'special case of' | 'analogue of' | 'implies (Milne)';
}

export const MAP_NODES: MapNode[] = [
  {
    id: 'hodge',
    label: 'Hodge conjecture',
    sub: 'rational (p, p) classes are algebraic',
    status: 'open',
    x: 380,
    y: 235,
    text: 'Open in general. Proved for p = 0, 1, n − 1, n, hence in dimension at most 3, and for special families such as abelian fourfolds.',
  },
  {
    id: 'lefschetz11',
    label: 'Lefschetz (1,1)',
    sub: 'divisors, 1924',
    status: 'proved',
    x: 380,
    y: 55,
    text: 'The case p = 1, proved by Lefschetz in 1924 and reproved by Kodaira and Spencer in 1953. It is a special case of the conjecture, and even its integral version holds.',
  },
  {
    id: 'lefschetz-standard',
    label: 'Lefschetz standard',
    sub: 'conjecture B',
    status: 'open',
    x: 100,
    y: 150,
    text: 'One of Grothendieck’s standard conjectures: the inverse of the hard Lefschetz isomorphism is given by an algebraic cycle. It is a Hodge class on X × X, so the Hodge conjecture implies it (Voisin). Open in general; preprints of 2026, not yet refereed, prove it for hyper-Kähler varieties of generalised Kummer type.',
  },
  {
    id: 'kunneth',
    label: 'Künneth standard',
    sub: 'conjecture C',
    status: 'open',
    x: 260,
    y: 150,
    text: 'The projections onto the pieces Hⁱ in the Künneth decomposition of the diagonal of X × X should be algebraic. They are Hodge classes, so this too is a special case of the Hodge conjecture on X × X.',
  },
  {
    id: 'motives',
    label: 'Pure motives over ℂ',
    sub: 'Grothendieck',
    status: 'open',
    x: 180,
    y: 330,
    text: 'Grothendieck’s theory of motives: a universal cohomology theory built from algebraic cycles. With the standard conjectures it becomes a good category, semisimple, with ordinary cohomology as a faithful realisation. Without them, much of it stays conjectural.',
  },
  {
    id: 'absolute',
    label: 'Absolute Hodge classes',
    sub: 'Deligne, 1982',
    status: 'proved',
    x: 640,
    y: 110,
    text: 'A Hodge class is absolute Hodge if it stays a Hodge class when the variety’s equations are moved by any automorphism of ℂ. Algebraic classes are, so the conjecture implies every Hodge class is. Deligne proved this weaker property for every Hodge class on an abelian variety (proved for abelian varieties, open in general).',
  },
  {
    id: 'cdk',
    label: 'Hodge loci algebraic',
    sub: 'Cattani–Deligne–Kaplan, 1995',
    status: 'proved',
    x: 640,
    y: 235,
    text: 'In a family of varieties, the parameters where a class is of type (p, p) form an algebraic subset. The conjecture implies this, and it was proved without it in 1995.',
  },
  {
    id: 'number-fields',
    label: 'Hodge loci over ℚ̄',
    sub: 'defined over number fields',
    status: 'open',
    x: 640,
    y: 360,
    text: 'The conjecture predicts more: a family defined over a number field has Hodge loci defined over number fields too. This is open. Voisin suggests a counterexample might be found here: a Hodge locus not defined over a number field would disprove the conjecture.',
  },
  {
    id: 'tate',
    label: 'Tate conjecture',
    sub: 'over finite fields',
    status: 'open',
    x: 330,
    y: 430,
    text: 'The analogue for varieties over finite and number fields, with ℓ-adic cohomology and the Galois action in place of Hodge types. Open in general. The CM case of the Hodge conjecture, claimed in 2026, would imply it for abelian varieties over finite fields, by theorems of Milne. A December 2026 preprint claims it for divisors in positive characteristic.',
  },
  {
    id: 'cm',
    label: 'CM abelian varieties',
    sub: 'claimed, with a Lean proof',
    status: 'claimed',
    x: 470,
    y: 360,
    text: 'OpenAI’s preprint claims the rational Hodge conjecture for every abelian variety with complex multiplication. The main statement is formalised in Lean, van Hoften and Sempliner have written out their own version of the proof, and Milne has explained its consequences for the Tate and standard conjectures. None of these papers is refereed yet, and we found no completed outside re-run of the Lean proof.',
  },
];

export const MAP_EDGES: MapEdge[] = [
  { from: 'lefschetz11', to: 'hodge', label: 'special case of' },
  { from: 'hodge', to: 'lefschetz-standard', label: 'implies (on X × X)' },
  { from: 'hodge', to: 'kunneth', label: 'implies (on X × X)' },
  { from: 'lefschetz-standard', to: 'motives', label: 'implies' },
  { from: 'kunneth', to: 'motives', label: 'implies' },
  { from: 'hodge', to: 'absolute', label: 'implies' },
  { from: 'hodge', to: 'cdk', label: 'implies' },
  { from: 'hodge', to: 'number-fields', label: 'implies' },
  { from: 'cm', to: 'hodge', label: 'special case of' },
  { from: 'cm', to: 'tate', label: 'implies (Milne)' },
  { from: 'tate', to: 'hodge', label: 'analogue of' },
];

// ---------------------------------------------------------------------------------------------
// A Hodge locus you can compute: CM points of class number one
// ---------------------------------------------------------------------------------------------

export interface CMPoint {
  /** The discriminant of the order. */
  D: number;
  tau: Quadratic;
  /** The exact j-invariant, an integer for class number one (≈ for |j| beyond 2⁵³). */
  j: number;
  /** The same integer as text, exactly. */
  jText: string;
}

/**
 * The nine fundamental discriminants of class number one, each with τ in the fundamental domain and
 * the integer j(τ). In the family E × E over the j-line these are points where an extra curve class
 * appears (the Hodge locus), and each is a rational number, as the conjecture predicts for Hodge loci.
 */
export const CLASS_NUMBER_ONE: CMPoint[] = [
  { D: -3, tau: { a: -1, b: 1, c: 2, D: 3 }, j: 0, jText: '0' },
  { D: -4, tau: { a: 0, b: 1, c: 1, D: 1 }, j: 1728, jText: '1728' },
  { D: -7, tau: { a: -1, b: 1, c: 2, D: 7 }, j: -3375, jText: '−3375' },
  { D: -8, tau: { a: 0, b: 1, c: 1, D: 2 }, j: 8000, jText: '8000' },
  { D: -11, tau: { a: -1, b: 1, c: 2, D: 11 }, j: -32768, jText: '−32768' },
  { D: -19, tau: { a: -1, b: 1, c: 2, D: 19 }, j: -884736, jText: '−884736' },
  { D: -43, tau: { a: -1, b: 1, c: 2, D: 43 }, j: -884736000, jText: '−884736000' },
  { D: -67, tau: { a: -1, b: 1, c: 2, D: 67 }, j: -147197952000, jText: '−147197952000' },
  { D: -163, tau: { a: -1, b: 1, c: 2, D: 163 }, j: -262537412640768000, jText: '−262537412640768000' },
];

/** |computed − exact| / max(1, |exact|): the relative error of a computed j against the exact integer. */
export function relativeError(computed: number, exact: number): number | null {
  if (!Number.isFinite(computed) || !Number.isFinite(exact)) return null;
  return Math.abs(computed - exact) / Math.max(1, Math.abs(exact));
}
