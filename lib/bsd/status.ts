/**
 * Where the Birch and Swinnerton-Dyer conjecture stands, as data: the theorems, computations,
 * statistics and claims from 1963 to December 2026 with their dates and sources; the map of what is
 * proved for each analytic rank, with the date each cell changed; what is known for each curve in the
 * catalogue; the number of curves for which the full formula has been proved, by date; and the small
 * computations the "what a proof would bring" demo runs (Tunnell's verdicts over a range of n).
 *
 * Statuses: `proved` (refereed and published), `checked` (a Lean proof, re-checked independently, not
 * yet refereed), `preprint` (posted, not yet published), `retracted` (withdrawn by the platform or the
 * authors), `record` (a statement, a prize, a workshop, a data set). Every source was checked on 29
 * November 2026 (Clay Mathematics Institute pages, arXiv abstracts, Crossref DOIs), and the December
 * entries on 23 December 2026 (`AS_OF`). Nothing is dated after that day.
 *
 * The December 2026 proof. On 19 December 2026 OpenAI posted four manuscripts and a Lean proof (the
 * openai/math repository, family 386). What the Lean proof covers, as listed by Andrew Sutherland’s
 * independent check (all 48 checks passed; page updated 20 December): for every elliptic curve over ℚ
 * the rank equals the order of vanishing at s = 1, and Sha is finite; Sha is finite for every abelian
 * variety over a number field; and the full formula over global function fields. It does not cover the
 * leading coefficient over ℚ, so the `ppart` and `full` rows below are unchanged.
 *
 * Dates are ISO strings (YYYY-MM-DD) and compare as strings; when only the year or month is known the
 * date is the first of that year or month and `precision` says so. A paper is dated by its first
 * public appearance (the arXiv posting when there is one); its status is what it is today.
 */
import type { CatalogueEntry } from './catalogue';
import { searchTriangle, squarefreePart, tunnellCounts, rootNumberOfCongruentCurve } from './congruent';

export type EventKind = 'theorem' | 'computation' | 'statistics' | 'claim' | 'milestone';
export type EventStatus = 'proved' | 'checked' | 'preprint' | 'retracted' | 'record';
export type Precision = 'day' | 'month' | 'year';
type SourceKind = 'journal' | 'arxiv' | 'clay' | 'data' | 'preprint-server' | 'lean';

export const EVENT_KINDS: EventKind[] = ['theorem', 'computation', 'statistics', 'claim', 'milestone'];
export const EVENT_STATUSES: EventStatus[] = ['proved', 'checked', 'preprint', 'retracted', 'record'];

export const KIND_LABEL: Record<EventKind, string> = {
  theorem: 'theorem',
  computation: 'computation',
  statistics: 'statistics',
  claim: 'claim',
  milestone: 'milestone',
};

export const STATUS_LABEL: Record<EventStatus, string> = {
  proved: 'proved, published',
  checked: 'Lean proof, re-checked, not yet refereed',
  preprint: 'preprint, not yet published',
  retracted: 'retracted',
  record: 'on record',
};

/** The date of record: every source was checked on this day, and nothing is dated after it. */
export const AS_OF = '2026-12-23';
/** The first date the demos show: Birch and Swinnerton-Dyer’s first paper of computations. */
export const START = '1963-01-01';

export interface Source {
  label: string;
  url: string;
  kind: SourceKind;
}

const doi = (id: string, label: string): Source => ({ label, url: `https://doi.org/${id}`, kind: 'journal' });
const arxiv = (id: string, label: string): Source => ({ label: `${label}, arXiv ${id}`, url: `https://arxiv.org/abs/${id}`, kind: 'arxiv' });

export const SOURCES = {
  bsd1: doi('10.1515/crll.1963.212.7', 'Birch and Swinnerton-Dyer, Notes on elliptic curves I, J. reine angew. Math. 212 (1963)'),
  bsd2: doi('10.1515/crll.1965.218.79', 'Birch and Swinnerton-Dyer, Notes on elliptic curves II, J. reine angew. Math. 218 (1965)'),
  coatesWiles: doi('10.1007/bf01402975', 'Coates and Wiles, On the conjecture of Birch and Swinnerton-Dyer, Invent. Math. 39 (1977)'),
  tunnell: doi('10.1007/bf01389327', 'Tunnell, A classical Diophantine problem and modular forms of weight 3/2, Invent. Math. 72 (1983)'),
  bgz: doi('10.1090/s0025-5718-1985-0777279-x', 'Buhler, Gross and Zagier, On the conjecture of Birch and Swinnerton-Dyer for an elliptic curve of rank 3, Math. Comp. 44 (1985)'),
  grossZagier: doi('10.1007/bf01388809', 'Gross and Zagier, Heegner points and derivatives of L-series, Invent. Math. 84 (1986)'),
  rubin: doi('10.1007/bf01388984', 'Rubin, Tate–Shafarevich groups and L-functions of elliptic curves with complex multiplication, Invent. Math. 89 (1987)'),
  kolyvagin: doi('10.1070/im1989v032n03abeh000779', 'Kolyvagin, Finiteness of E(ℚ) and Sha(E, ℚ) for a subclass of Weil curves, Math. USSR-Izv. 32 (1989; Russian original 1988)'),
  wiles: doi('10.2307/2118559', 'Wiles, Modular elliptic curves and Fermat’s Last Theorem, Ann. of Math. 141 (1995)'),
  taylorWiles: doi('10.2307/2118560', 'Taylor and Wiles, Ring-theoretic properties of certain Hecke algebras, Ann. of Math. 141 (1995)'),
  bcdt: doi('10.1090/s0894-0347-01-00370-8', 'Breuil, Conrad, Diamond and Taylor, On the modularity of elliptic curves over ℚ, J. Amer. Math. Soc. 14 (2001)'),
  clay: { label: 'Clay Mathematics Institute: the Birch and Swinnerton-Dyer conjecture (marked “Active” on 23 December 2026)', url: 'https://www.claymath.org/millennium/birch-and-swinnerton-dyer-conjecture/', kind: 'clay' } as Source,
  clayPrizes: { label: 'Clay Mathematics Institute: the Millennium Prize Problems (announced 24 May 2000)', url: 'https://www.claymath.org/millennium-problems/', kind: 'clay' } as Source,
  wilesDescription: { label: 'Wiles, The Birch and Swinnerton-Dyer conjecture (the official problem description)', url: 'https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf', kind: 'clay' } as Source,
  dokchitser: doi('10.4007/annals.2010.172.567', 'T. and V. Dokchitser, On the Birch–Swinnerton-Dyer quotients modulo squares, Ann. of Math. 172 (2010)'),
  gjpst: doi('10.1090/s0025-5718-09-02253-4', 'Grigorov, Jorza, Patrikis, Stein and Tarniţă, Computational verification of the Birch and Swinnerton-Dyer conjecture for individual elliptic curves, Math. Comp. 78 (2009)'),
  bhargavaShankar: doi('10.4007/annals.2015.181.1.3', 'Bhargava and Shankar, Binary quartic forms having bounded invariants, and the boundedness of the average rank of elliptic curves, Ann. of Math. 181 (2015)'),
  miller: doi('10.1112/s1461157011000180', 'Miller, Proving the Birch and Swinnerton-Dyer conjecture for specific elliptic curves of analytic rank zero and one, LMS J. Comput. Math. 14 (2011)'),
  creutzMiller: doi('10.1016/j.jalgebra.2012.09.029', 'Creutz and Miller, Second isogeny descents and the Birch and Swinnerton-Dyer conjectural formula, J. Algebra 372 (2012)'),
  skinnerUrban: doi('10.1007/s00222-013-0448-1', 'Skinner and Urban, The Iwasawa main conjectures for GL₂, Invent. Math. 195 (2014)'),
  skinner: doi('10.4007/annals.2020.191.2.1', 'Skinner, A converse to a theorem of Gross, Zagier, and Kolyvagin, Ann. of Math. 191 (2020)'),
  zhang: doi('10.4310/cjm.2014.v2.n2.a2', 'W. Zhang, Selmer groups and the indivisibility of Heegner points, Camb. J. Math. 2 (2014)'),
  bsz: arxiv('1407.1826', 'Bhargava, Skinner and Zhang, A majority of elliptic curves over ℚ satisfy the Birch and Swinnerton-Dyer conjecture'),
  jsw: doi('10.4310/cjm.2017.v5.n3.a2', 'Jetchev, Skinner and Wan, The Birch and Swinnerton-Dyer formula for elliptic curves of analytic rank one, Camb. J. Math. 5 (2017)'),
  bstw: arxiv('2409.01350', 'Burungale, Skinner, Tian and Wan, Zeta elements for elliptic curves and applications'),
  burungaleTian: doi('10.4007/annals.2026.203.1.1', 'Burungale and Tian, A rank zero p-converse to a theorem of Gross–Zagier, Kolyvagin and Rubin, Ann. of Math. 203 (2026)'),
  openEngage: {
    label: 'Cambridge Open Engage: “A Differential Algebraic Proof of the Birch and Swinnerton-Dyer Conjecture” (working paper, now marked retracted)',
    url: 'https://www.cambridge.org/engage/coe/article-details/692b32f8a10c9f5ca15c0d63',
    kind: 'preprint-server',
  } as Source,
  banwaitHuang: arxiv('2601.16044', 'Banwait and Huang, On the identification of elliptic curves that admit infinitely many twists satisfying the Birch–Swinnerton-Dyer conjecture'),
  clayWorkshop: {
    label: 'Clay Mathematics Institute: The Birch and Swinnerton-Dyer Conjecture and Related Problems: Recent Results (Oxford, 21–25 September 2026)',
    url: 'https://www.claymath.org/events/the-birch-and-swinnerton-dyer-conjecture-and-related-problems-recent-results/',
    kind: 'clay',
  } as Source,
  openaiLean: { label: 'OpenAI, openai/math: history entry of 19 December 2026 (manuscripts and Lean proof)', url: 'https://github.com/openai/math/blob/main/history.md#december-19-2026', kind: 'lean' } as Source,
  sutherlandCheck: { label: 'Andrew Sutherland (MIT): independent check of the Lean proof (updated 20 December 2026)', url: 'https://math.mit.edu/~drew/openai-bsd/', kind: 'lean' } as Source,
  clayUpdate: { label: 'Clay Mathematics Institute: Millennium Prize Problems Update (23 December 2026)', url: 'https://www.claymath.org/news/millennium-prize-problems-update-2/', kind: 'clay' } as Source,
  clayRules: { label: 'Clay Mathematics Institute: rules for the Millennium Prizes', url: 'https://www.claymath.org/millennium-problems/rules/', kind: 'clay' } as Source,
  cremona: { label: 'Cremona, Elliptic curve data (conductors up to 500,000)', url: 'https://johncremona.github.io/ecdata/', kind: 'data' } as Source,
} satisfies Record<string, Source>;

// ---------------------------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------------------------

export interface TimelineEvent {
  id: string;
  date: string;
  precision: Precision;
  kind: EventKind;
  status: EventStatus;
  title: string;
  who: string;
  /** What was done, precisely. */
  what: string;
  sources: Source[];
}

const RAW_EVENTS: TimelineEvent[] = [
  {
    id: 'bsd1',
    date: '1963-01-01',
    precision: 'year',
    kind: 'computation',
    status: 'record',
    title: 'Notes on elliptic curves I',
    who: 'Bryan Birch and Peter Swinnerton-Dyer',
    what: 'The first of two papers reporting their machine computations on the EDSAC 2 computer in Cambridge: rational points and point counts modulo primes, curve by curve.',
    sources: [SOURCES.bsd1],
  },
  {
    id: 'bsd2',
    date: '1965-01-01',
    precision: 'year',
    kind: 'computation',
    status: 'record',
    title: 'The conjecture stated',
    who: 'Birch and Swinnerton-Dyer',
    what: 'Notes II: the products of Nₚ/p over the primes grow like a power of log X equal to the rank, so L(E, s) should vanish at s = 1 to order the rank, with a conjectured leading coefficient.',
    sources: [SOURCES.bsd2],
  },
  {
    id: 'coates-wiles',
    date: '1977-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'The first case: Coates–Wiles',
    who: 'John Coates and Andrew Wiles',
    what: 'For curves with complex multiplication, L(E, 1) ≠ 0 implies that E has only finitely many rational points: rank 0, as the conjecture predicts.',
    sources: [SOURCES.coatesWiles],
  },
  {
    id: 'tunnell',
    date: '1983-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Tunnell’s criterion for congruent numbers',
    who: 'Jerrold Tunnell',
    what: 'If n is congruent then two counts of solutions of quadratic equations satisfy A = 2B; if A ≠ 2B, n is not congruent. The converse would follow from the conjecture for y² = x³ − n²x.',
    sources: [SOURCES.tunnell],
  },
  {
    id: 'bgz',
    date: '1985-01-01',
    precision: 'year',
    kind: 'computation',
    status: 'proved',
    title: 'A curve of rank 3: 5077a1',
    who: 'Joe Buhler, Benedict Gross and Don Zagier',
    what: 'Proved that L(E, s) for y² + y = x³ − 7x + 6, of conductor 5077 and rank 3, vanishes to order exactly 3 at s = 1, using the Gross–Zagier formula and a computation.',
    sources: [SOURCES.bgz],
  },
  {
    id: 'gross-zagier',
    date: '1986-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'The Gross–Zagier formula',
    who: 'Benedict Gross and Don Zagier',
    what: 'L′ at the centre for a modular curve over an imaginary quadratic field equals a non-zero constant times the height of a Heegner point. When L vanishes to order exactly 1, the Heegner point has infinite order.',
    sources: [SOURCES.grossZagier],
  },
  {
    id: 'rubin',
    date: '1987-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Sha is finite for CM curves of analytic rank 0',
    who: 'Karl Rubin',
    what: 'For curves with complex multiplication and L(E, 1) ≠ 0, Sha is finite: the first curves known to have a finite Sha.',
    sources: [SOURCES.rubin],
  },
  {
    id: 'kolyvagin',
    date: '1988-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Kolyvagin’s Euler systems',
    who: 'Victor Kolyvagin',
    what: 'From a Heegner point of infinite order, a system of related points bounds the Selmer group: for modular curves of analytic rank 0 or 1, the rank equals the analytic rank and Sha is finite (with Gross–Zagier).',
    sources: [SOURCES.kolyvagin],
  },
  {
    id: 'wiles',
    date: '1995-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Semistable curves are modular',
    who: 'Andrew Wiles; Richard Taylor and Wiles',
    what: 'Every semistable elliptic curve over ℚ is modular, so Gross–Zagier and Kolyvagin apply to all of them (and Fermat’s Last Theorem follows).',
    sources: [SOURCES.wiles, SOURCES.taylorWiles],
  },
  {
    id: 'clay',
    date: '2000-05-24',
    precision: 'day',
    kind: 'milestone',
    status: 'record',
    title: 'A Millennium Prize problem',
    who: 'Clay Mathematics Institute; problem description by Andrew Wiles',
    what: 'Announced in Paris as one of seven Millennium Prize problems, with US $1 million for a solution. No prize has been awarded for it.',
    sources: [SOURCES.clayPrizes, SOURCES.clay, SOURCES.wilesDescription],
  },
  {
    id: 'bcdt',
    date: '2001-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Every curve over ℚ is modular',
    who: 'Christophe Breuil, Brian Conrad, Fred Diamond and Richard Taylor',
    what: 'Completed the modularity theorem, so “analytic rank 0 or 1 implies rank = analytic rank and Sha finite” holds for every elliptic curve over ℚ.',
    sources: [SOURCES.bcdt],
  },
  {
    id: 'dokchitser',
    date: '2006-10-01',
    precision: 'month',
    kind: 'theorem',
    status: 'proved',
    title: 'The p-parity conjecture',
    who: 'Tim and Vladimir Dokchitser',
    what: 'For every elliptic curve over ℚ and every prime p, the parity of the p-adic Selmer rank (the rank plus the part of Sha seen at p) equals the parity of the analytic rank (posted 2006, published 2010).',
    sources: [SOURCES.dokchitser],
  },
  {
    id: 'gjpst',
    date: '2009-01-01',
    precision: 'year',
    kind: 'computation',
    status: 'proved',
    title: 'The formula checked curve by curve',
    who: 'Grigor Grigorov, Andrei Jorza, Stefan Patrikis, William Stein and Corina Tarniţă',
    what: 'Verified the full formula for elliptic curves of conductor at most 1000 and rank at most 1, except for a few small primes their methods could not reach.',
    sources: [SOURCES.gjpst],
  },
  {
    id: 'bhargava-shankar',
    date: '2010-06-04',
    precision: 'day',
    kind: 'statistics',
    status: 'proved',
    title: 'The average rank is bounded',
    who: 'Manjul Bhargava and Arul Shankar',
    what: 'Ordered by height, the average size of the 2-Selmer group is 3, so the average rank is at most 1.5 (posted 2010, published 2015). Later averages for 3-, 4- and 5-Selmer groups lowered the bound.',
    sources: [SOURCES.bhargavaShankar],
  },
  {
    id: 'miller',
    date: '2010-10-12',
    precision: 'day',
    kind: 'computation',
    status: 'proved',
    title: 'The formula proved for 16,714 curves',
    who: 'Robert L. Miller',
    what: 'With computer assistance, proved the full formula for 16,714 of the 16,725 curves of analytic rank 0 or 1 and conductor below 5000.',
    sources: [SOURCES.miller],
  },
  {
    id: 'creutz-miller',
    date: '2011-05-20',
    precision: 'day',
    kind: 'computation',
    status: 'proved',
    title: 'Every curve of rank 0 or 1 below 5000',
    who: 'Brendan Creutz and Robert L. Miller',
    what: 'Second isogeny descents finished the remaining cases: the full formula holds for every elliptic curve over ℚ of rank 0 or 1 and conductor below 5000.',
    sources: [SOURCES.creutzMiller],
  },
  {
    id: 'skinner-urban',
    date: '2014-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'The main conjecture of Iwasawa theory',
    who: 'Christopher Skinner and Eric Urban',
    what: 'Proved the Iwasawa main conjectures for GL₂ for a large class of curves and primes p of good ordinary reduction, which gives the p-part of the formula for many curves of analytic rank 0.',
    sources: [SOURCES.skinnerUrban],
  },
  {
    id: 'skinner',
    date: '2014-05-28',
    precision: 'day',
    kind: 'theorem',
    status: 'proved',
    title: 'A converse to Gross–Zagier–Kolyvagin',
    who: 'Christopher Skinner',
    what: 'Under conditions at the bad primes (for example, semistable with non-split multiplicative reduction at an odd prime), rank 1 and finite Sha imply that L vanishes to order exactly 1 (posted 2014, published 2020).',
    sources: [SOURCES.skinner],
  },
  {
    id: 'zhang',
    date: '2014-01-01',
    precision: 'year',
    kind: 'theorem',
    status: 'proved',
    title: 'Kolyvagin’s conjecture and a second converse',
    who: 'Wei Zhang',
    what: 'Proved Kolyvagin’s conjecture on the indivisibility of derived Heegner points for many curves and primes, with consequences including a converse: a p-Selmer group of rank 1 implies analytic rank 1, under conditions.',
    sources: [SOURCES.zhang],
  },
  {
    id: 'bsz',
    date: '2014-07-07',
    precision: 'day',
    kind: 'statistics',
    status: 'preprint',
    title: 'Most curves satisfy the rank part',
    who: 'Manjul Bhargava, Christopher Skinner and Wei Zhang',
    what: 'Ordered by height, at least 66.48% of elliptic curves over ℚ satisfy the rank part of the conjecture: at least 16.50% have rank and analytic rank 0, and at least 20.68% rank and analytic rank 1.',
    sources: [SOURCES.bsz],
  },
  {
    id: 'jsw',
    date: '2015-12-21',
    precision: 'day',
    kind: 'theorem',
    status: 'proved',
    title: 'The p-part of the formula in rank 1',
    who: 'Dimitar Jetchev, Christopher Skinner and Xin Wan',
    what: 'For semistable curves of analytic rank 1, the p-part of the formula holds at every prime p ≥ 5 of good reduction where E[p] is irreducible (and at p = 3 under a condition) (posted 2015, published 2017).',
    sources: [SOURCES.jsw],
  },
  {
    id: 'bstw',
    date: '2024-09-02',
    precision: 'day',
    kind: 'theorem',
    status: 'preprint',
    title: 'Zeta elements, and infinite families',
    who: 'Ashay Burungale, Christopher Skinner, Ye Tian and Xin Wan',
    what: 'The main conjecture for semistable curves at supersingular primes, and the first infinite families of elliptic curves without complex multiplication for which the full conjecture holds.',
    sources: [SOURCES.bstw],
  },
  {
    id: 'burungale-tian',
    date: '2025-06-04',
    precision: 'day',
    kind: 'theorem',
    status: 'proved',
    title: 'A rank zero p-converse',
    who: 'Ashay Burungale and Ye Tian',
    what: 'For a curve with complex multiplication, a p-adic Selmer group of rank 0 forces L(E, 1) ≠ 0. With Smith’s work, half of the twists ny² = x³ − x have L(1) ≠ 0 (published 2026).',
    sources: [SOURCES.burungaleTian],
  },
  {
    id: 'open-engage',
    date: '2025-12-01',
    precision: 'day',
    kind: 'claim',
    status: 'retracted',
    title: 'A claimed proof, later retracted',
    who: 'Two authors, on Cambridge Open Engage',
    what: 'A working paper claiming a complete proof was posted without peer review. The platform now marks it retracted: its notice says the authorship is in dispute. No expert accepted it as a proof.',
    sources: [SOURCES.openEngage],
  },
  {
    id: 'banwait-huang',
    date: '2026-01-22',
    precision: 'day',
    kind: 'computation',
    status: 'preprint',
    title: 'Which curves have infinitely many good twists',
    who: 'Barinder Banwait and Xiaoyu Huang',
    what: 'Turned the hypotheses of Burungale, Skinner, Tian and Wan into an algorithm and ran it on the LMFDB: every curve of conductor at most 500,000 with infinitely many quadratic twists satisfying the full conjecture.',
    sources: [SOURCES.banwaitHuang],
  },
  {
    id: 'clay-workshop',
    date: '2026-09-21',
    precision: 'day',
    kind: 'milestone',
    status: 'record',
    title: 'A Clay workshop in Oxford',
    who: 'Organised by Christopher Skinner and Wei Zhang',
    what: '“The Birch and Swinnerton-Dyer Conjecture and Related Problems: Recent Results”, 21–25 September 2026, at the Mathematical Institute in Oxford, during the Clay Research Conference week.',
    sources: [SOURCES.clayWorkshop],
  },
  {
    id: 'openai-lean',
    date: '2026-12-19',
    precision: 'day',
    kind: 'theorem',
    status: 'checked',
    title: 'A Lean proof of the rank part',
    who: 'OpenAI; checked independently by Andrew Sutherland (MIT)',
    what: 'A computer-checked proof, nearly three million lines of Lean, that the rank equals the order of vanishing and Sha is finite for every elliptic curve over ℚ. It does not prove the formula for the leading coefficient over ℚ. The accompanying manuscripts are not yet refereed.',
    sources: [SOURCES.openaiLean, SOURCES.sutherlandCheck],
  },
  {
    id: 'clay-update',
    date: '2026-12-23',
    precision: 'day',
    kind: 'milestone',
    status: 'record',
    title: 'The Clay Institute responds',
    who: 'Clay Mathematics Institute',
    what: 'Called the 19 December release “an event of comparable importance” to the Lean proof of the Riemann hypothesis a month earlier, said the path to “the required state of rigorous human understanding will undoubtedly be arduous”, and marked the problem “Active”. The prize rules ask for publication, two years, and general acceptance.',
    sources: [SOURCES.clayUpdate, SOURCES.clay, SOURCES.clayRules],
  },
];

/** Every event, in date order. */
export const EVENTS: TimelineEvent[] = [...RAW_EVENTS].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

/** Events up to and including a date, optionally only some kinds, in date order. */
export function eventsUntil(date: string, kinds: readonly EventKind[] = EVENT_KINDS): TimelineEvent[] {
  return EVENTS.filter((e) => e.date <= date && kinds.includes(e.kind));
}

export function getEvent(id: string): TimelineEvent {
  const e = EVENTS.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown event ${id}`);
  return e;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** “1977”, “October 2006” or “24 May 2000”, as precise as the date is. */
export function formatDate(date: string, precision: Precision = 'day'): string {
  const [y, m, d] = date.split('-').map(Number);
  if (precision === 'year') return String(y);
  if (precision === 'month') return `${MONTHS[m - 1]} ${y}`;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** A date as a fractional year (1 July 2000 ≈ 2000.5), for placing it on an axis. */
export function yearFraction(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  return y + (Date.UTC(y, m - 1, d) - start) / (end - start);
}

/** The ISO date at a fractional year (the inverse of yearFraction, to the nearest day), clamped to START … AS_OF. */
export function dateFromYearFraction(y: number): string {
  const lo = yearFraction(START);
  const hi = yearFraction(AS_OF);
  if (!Number.isFinite(y) || y <= lo) return START;
  if (y >= hi) return AS_OF;
  const year = Math.floor(y);
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const day = 86400000;
  return new Date(start + Math.round(((y - year) * (end - start)) / day) * day).toISOString().slice(0, 10);
}

/** The ISO date of the first day of a year. */
export function yearStart(year: number): string {
  return `${String(Math.round(year)).padStart(4, '0')}-01-01`;
}

// ---------------------------------------------------------------------------------------------
// How many curves the full formula has been proved for
// ---------------------------------------------------------------------------------------------

export interface ProvedCount {
  date: string;
  /** Curves for which the full formula has been proved, or 'infinite' once infinite families are known. */
  count: number | 'infinite';
  /** What the count is out of, when it is a finite list. */
  of?: number;
  scope: string;
  eventId: string;
  status: EventStatus;
}

/**
 * The record, by date, of the curves for which the whole formula (Sha included) was proved: only the
 * counts the sources state. Earlier work verified the formula up to a few small primes (2009) and is
 * not counted here.
 */
export const PROVED_COUNTS: ProvedCount[] = [
  { date: '2010-10-12', count: 16714, of: 16725, scope: 'curves of analytic rank 0 or 1 and conductor below 5000', eventId: 'miller', status: 'proved' },
  { date: '2011-05-20', count: 16725, of: 16725, scope: 'every curve of rank 0 or 1 and conductor below 5000', eventId: 'creutz-miller', status: 'proved' },
  { date: '2024-09-02', count: 'infinite', scope: 'infinite families of curves without complex multiplication (preprint)', eventId: 'bstw', status: 'preprint' },
];

/** The latest count on or before a date, or null before the first one. */
export function provedCountAt(date: string): ProvedCount | null {
  let found: ProvedCount | null = null;
  for (const c of PROVED_COUNTS) if (c.date <= date) found = c;
  return found;
}

// ---------------------------------------------------------------------------------------------
// The map: analytic rank × statement
// ---------------------------------------------------------------------------------------------

/** Analytic ranks 0, 1, 2, 3 and “4 or more” (written 4). */
export const RANK_COLUMNS = [0, 1, 2, 3, 4] as const;
export type RankColumn = (typeof RANK_COLUMNS)[number];
export const STATEMENTS = ['rank', 'sha', 'ppart', 'full'] as const;
export type Statement = (typeof STATEMENTS)[number];

export const STATEMENT_LABEL: Record<Statement, string> = {
  rank: 'rank = analytic rank',
  sha: 'Sha is finite',
  ppart: 'p-part of the formula',
  full: 'the full formula',
};

/**
 * How much is proved: for every curve by published theorems, for every curve by a Lean proof not yet
 * refereed, for infinitely many or a large range, for particular curves, or nothing.
 */
export type Level = 'all' | 'lean' | 'many' | 'some' | 'open';
export const LEVELS: Level[] = ['all', 'lean', 'many', 'some', 'open'];
export const LEVEL_LABEL: Record<Level, string> = {
  all: 'proved for all curves',
  lean: 'Lean proof for all curves, not yet refereed',
  many: 'proved for many curves',
  some: 'known for particular curves',
  open: 'open',
};
const LEVEL_RANK: Record<Level, number> = { open: 0, some: 1, many: 2, lean: 3, all: 4 };

interface CellChange {
  date: string;
  level: Level;
  eventIds: string[];
  note: string;
}

export interface Cell {
  rank: RankColumn;
  statement: Statement;
  /** Changes in date order; before the first the cell is open. */
  history: CellChange[];
  /** What is known as of December 2026, precisely. */
  now: string;
}

const cell = (rank: RankColumn, statement: Statement, now: string, history: CellChange[]): Cell => ({ rank, statement, now, history });

/** The change the December 2026 Lean proof made to the rank and Sha cells it reaches. */
const LEAN_CHANGE: CellChange = { date: '2026-12-19', level: 'lean', eventIds: ['openai-lean'], note: 'Every curve, by a computer-checked proof.' };

export const CELLS: Cell[] = [
  cell(0, 'rank', 'If L(E, 1) ≠ 0 then E has rank 0, for every curve over ℚ.', [
    { date: '1977-01-01', level: 'some', eventIds: ['coates-wiles'], note: 'Curves with complex multiplication.' },
    { date: '1988-01-01', level: 'many', eventIds: ['gross-zagier', 'kolyvagin'], note: 'Modular curves.' },
    { date: '2001-01-01', level: 'all', eventIds: ['bcdt'], note: 'Every curve is modular.' },
  ]),
  cell(0, 'sha', 'If L(E, 1) ≠ 0 then Sha is finite, for every curve over ℚ.', [
    { date: '1987-01-01', level: 'some', eventIds: ['rubin'], note: 'Curves with complex multiplication.' },
    { date: '1988-01-01', level: 'many', eventIds: ['kolyvagin'], note: 'Modular curves.' },
    { date: '2001-01-01', level: 'all', eventIds: ['bcdt'], note: 'Every curve is modular.' },
  ]),
  cell(0, 'ppart', 'The p-part holds for many curves and primes, by the main conjecture of Iwasawa theory; not for every curve and prime.', [
    { date: '2014-01-01', level: 'many', eventIds: ['skinner-urban'], note: 'Good ordinary primes, under conditions.' },
  ]),
  cell(0, 'full', 'Proved for every curve of conductor below 5000, and (preprint) for infinite families; not in general.', [
    { date: '2010-10-12', level: 'some', eventIds: ['miller'], note: 'Thousands of curves of conductor below 5000.' },
    { date: '2024-09-02', level: 'many', eventIds: ['bstw'], note: 'Infinite families (preprint).' },
  ]),
  cell(1, 'rank', 'If L vanishes to order exactly 1 then E has rank 1, for every curve over ℚ.', [
    { date: '1988-01-01', level: 'many', eventIds: ['gross-zagier', 'kolyvagin'], note: 'Modular curves.' },
    { date: '2001-01-01', level: 'all', eventIds: ['bcdt'], note: 'Every curve is modular.' },
  ]),
  cell(1, 'sha', 'If L vanishes to order exactly 1 then Sha is finite, for every curve over ℚ.', [
    { date: '1988-01-01', level: 'many', eventIds: ['kolyvagin'], note: 'Modular curves.' },
    { date: '2001-01-01', level: 'all', eventIds: ['bcdt'], note: 'Every curve is modular.' },
  ]),
  cell(1, 'ppart', 'The p-part holds for semistable curves at most primes p ≥ 5; not for every curve and prime.', [
    { date: '2015-12-21', level: 'many', eventIds: ['jsw'], note: 'Semistable curves, p ≥ 5 good with E[p] irreducible.' },
  ]),
  cell(1, 'full', 'Proved for every curve of rank 1 and conductor below 5000; not in general.', [
    { date: '2010-10-12', level: 'some', eventIds: ['miller'], note: 'Curves of conductor below 5000 (finished by Creutz and Miller in 2011).' },
  ]),
  cell(2, 'rank', 'A Lean proof covers every curve; no published theorem does. For particular curves such as 389a1 the rank (from points and a descent) and the order of vanishing (an exact zero of L and a second derivative that is not zero) had each been established by computation, and agree.', [LEAN_CHANGE]),
  cell(2, 'sha', 'A Lean proof covers every curve. Before it, Sha was not known to be finite for a single curve of analytic rank 2 or more, and no published theorem says so yet.', [LEAN_CHANGE]),
  cell(2, 'ppart', 'Open: the Lean proof does not cover it. Descents can bound the p-part of Sha for particular curves, but the analytic side is known only numerically.', []),
  cell(2, 'full', 'Open: the formula is checked numerically, never proved, and the Lean proof does not cover it.', []),
  cell(3, 'rank', 'A Lean proof covers every curve; no published theorem does. For 5077a1, Buhler, Gross and Zagier proved in 1985 that the order of vanishing is exactly 3, and its rank is 3.', [
    { date: '1985-01-01', level: 'some', eventIds: ['bgz'], note: '5077a1.' },
    LEAN_CHANGE,
  ]),
  cell(3, 'sha', 'A Lean proof covers every curve; no published theorem covers any.', [LEAN_CHANGE]),
  cell(3, 'ppart', 'Open.', []),
  cell(3, 'full', 'Open: checked numerically only.', []),
  cell(4, 'rank', 'A Lean proof covers every curve, so curves with proved rank 4 and more also have analytic rank 4 and more. Before it no curve had been proved to have analytic rank that high: their L-functions only looked, numerically, as if they vanished to that order.', [LEAN_CHANGE]),
  cell(4, 'sha', 'A Lean proof covers every curve; no published theorem covers any.', [LEAN_CHANGE]),
  cell(4, 'ppart', 'Open.', []),
  cell(4, 'full', 'Open.', []),
];

export function getCell(rank: RankColumn, statement: Statement): Cell {
  const c = CELLS.find((x) => x.rank === rank && x.statement === statement);
  if (!c) throw new Error(`No cell ${rank}/${statement}`);
  return c;
}

/** The level of a cell on a date: the latest change on or before it, or open. */
export function levelAt(c: Cell, date: string): Level {
  let level: Level = 'open';
  for (const h of c.history) if (h.date <= date) level = h.level;
  return level;
}

/** Whether levels only ever rise along a history (a theorem is not unproved). */
export function isMonotone(c: Cell): boolean {
  for (let i = 1; i < c.history.length; i++) {
    if (c.history[i].date < c.history[i - 1].date) return false;
    if (LEVEL_RANK[c.history[i].level] < LEVEL_RANK[c.history[i - 1].level]) return false;
  }
  return true;
}

/** How many cells are at each level on a date. */
export function levelTally(date: string): Record<Level, number> {
  const tally: Record<Level, number> = { all: 0, lean: 0, many: 0, some: 0, open: 0 };
  for (const c of CELLS) tally[levelAt(c, date)]++;
  return tally;
}

// ---------------------------------------------------------------------------------------------
// What is known for each curve in the catalogue
// ---------------------------------------------------------------------------------------------

export interface CurveKnowledge {
  /** The rank statement for this curve. */
  rank: string;
  /** Finiteness of Sha for this curve. */
  sha: string;
  /** The full formula for this curve. */
  formula: string;
  /** Whether published theorems and computations prove rank = analytic rank, finite Sha and the formula for this curve. */
  proved: { rank: boolean; sha: boolean; formula: boolean };
  /** What the Lean proof of December 2026 covers for this curve, when it goes beyond the published theorems. */
  lean?: { rank: boolean; sha: boolean };
  eventIds: string[];
}

/** Below this conductor every curve of rank 0 or 1 satisfies the full formula (Creutz and Miller). */
export const FULL_FORMULA_CONDUCTOR_BOUND = 5000;

const HIGH_RANK: Record<string, CurveKnowledge> = {
  '389a1': {
    rank: 'Rank 2 from two independent points and a descent; L(E, 1) = 0 exactly and L″(E, 1) ≠ 0, so the two agree for this curve.',
    sha: 'Finite, by the Lean proof of December 2026; no published theorem says so. The formula predicts order 1.',
    formula: 'Checked numerically, not proved.',
    proved: { rank: true, sha: false, formula: false },
    lean: { rank: true, sha: true },
    eventIds: ['openai-lean'],
  },
  '5077a1': {
    rank: 'Rank 3 from three independent points and a descent; Buhler, Gross and Zagier proved L vanishes to order exactly 3.',
    sha: 'Finite, by the Lean proof of December 2026; no published theorem says so. The formula predicts order 1.',
    formula: 'Checked numerically, not proved.',
    proved: { rank: true, sha: false, formula: false },
    lean: { rank: true, sha: true },
    eventIds: ['bgz', 'openai-lean'],
  },
  '234446a1': {
    rank: 'Rank 4 from four independent points and a descent. L(E, 1) = 0 exactly and the odd derivatives vanish by symmetry, but L″(E, 1) = 0 is seen only numerically. That the order is exactly 4 follows from the Lean proof of December 2026.',
    sha: 'Finite, by the Lean proof of December 2026; no published theorem says so. The formula predicts order 1.',
    formula: 'Checked numerically, not proved.',
    proved: { rank: false, sha: false, formula: false },
    lean: { rank: true, sha: true },
    eventIds: ['openai-lean'],
  },
};

/**
 * What is known for a catalogue curve. Rank 0 and 1: every curve qualifies for Gross–Zagier and
 * Kolyvagin, and every catalogue curve of rank at most 1 has conductor below 5000, where Creutz and
 * Miller finished the full formula. Rank 2 and more: from the table above. Null for a curve not covered.
 */
export function curveKnowledge(entry: Pick<CatalogueEntry, 'label' | 'rank' | 'conductor' | 'sha'>): CurveKnowledge | null {
  if (entry.rank <= 1) {
    const small = entry.conductor < FULL_FORMULA_CONDUCTOR_BOUND;
    return {
      rank: entry.rank === 0 ? 'L(E, 1) ≠ 0, so the rank is 0 (Kolyvagin, with modularity).' : 'L vanishes to order exactly 1, so the rank is 1 (Gross–Zagier and Kolyvagin).',
      sha: `Proved finite (Kolyvagin); its order is ${entry.sha}.`,
      formula: small ? 'Proved: every curve of rank 0 or 1 and conductor below 5000 satisfies it (Creutz and Miller).' : 'Checked numerically.',
      proved: { rank: true, sha: true, formula: small },
      eventIds: small ? ['kolyvagin', 'creutz-miller'] : ['kolyvagin'],
    };
  }
  return HIGH_RANK[entry.label] ?? null;
}

// ---------------------------------------------------------------------------------------------
// What a proof would bring: Tunnell’s verdicts, today and under the conjecture
// ---------------------------------------------------------------------------------------------

/**
 * The status of n as a congruent number today: `not-congruent` (A ≠ 2B: proved, by Tunnell with
 * Coates–Wiles), `congruent` (a triangle was found: proved), or `pending` (A = 2B and no triangle
 * found in the search: congruent by the rank part of the conjecture for y² = x³ − n²x, which the Lean
 * proof of December 2026 covers).
 */
export type CongruentStatus = 'not-congruent' | 'congruent' | 'pending';

export interface CongruentVerdict {
  n: number;
  core: number;
  A: number;
  B: number;
  /** The sign of the functional equation of E for the squarefree part. */
  rootNumber: 1 | -1;
  today: CongruentStatus;
  /** What the rank part of the conjecture makes of n: congruent exactly when A = 2B. */
  ifConjecture: 'congruent' | 'not-congruent';
  /** The sides of a triangle found, as fractions written out, when one was found for the squarefree part. */
  triangle: [string, string, string] | null;
}

const fmt = (q: { num: bigint; den: bigint }) => (q.den === BigInt(1) ? q.num.toString() : `${q.num.toString()}/${q.den.toString()}`);

/**
 * Tunnell’s verdict on n ≥ 1 (through its squarefree part), with a search for a triangle of area
 * equal to the squarefree part when A = 2B (a triangle for the core scales to one for n). Null when n
 * is not a whole number from 1 to 100,000.
 */
export function congruentVerdict(n: number, searchLimit = 40): CongruentVerdict | null {
  if (!Number.isInteger(n) || n < 1 || n > 100000) return null;
  const { core } = squarefreePart(n);
  const counts = tunnellCounts(core);
  if (!counts) return null;
  const { A, B } = counts;
  const predicted = A === 2 * B;
  const found = predicted ? searchTriangle(core, searchLimit) : null;
  const today: CongruentStatus = !predicted ? 'not-congruent' : found ? 'congruent' : 'pending';
  return {
    n,
    core,
    A,
    B,
    rootNumber: rootNumberOfCongruentCurve(core),
    today,
    ifConjecture: predicted ? 'congruent' : 'not-congruent',
    triangle: found ? [fmt(found.triangle.a), fmt(found.triangle.b), fmt(found.triangle.c)] : null,
  };
}

export interface CongruentTally {
  upTo: number;
  notCongruent: number;
  congruent: number;
  pending: number;
}

/** Counts of the three statuses among verdicts (squarefree n only, as given). */
export function tallyVerdicts(verdicts: readonly CongruentVerdict[]): CongruentTally {
  const t: CongruentTally = { upTo: 0, notCongruent: 0, congruent: 0, pending: 0 };
  for (const v of verdicts) {
    t.upTo = Math.max(t.upTo, v.n);
    if (v.today === 'not-congruent') t.notCongruent++;
    else if (v.today === 'congruent') t.congruent++;
    else t.pending++;
  }
  return t;
}

// ---------------------------------------------------------------------------------------------
// What a disproof would look like
// ---------------------------------------------------------------------------------------------

/**
 * What theorems say about a hypothetical curve with a given rank and order of vanishing:
 * `agrees` (the two are equal: no contradiction), `excluded` (a theorem rules it out for every
 * curve), `excluded-if-sha-finite` (ruled out whenever Sha, or its p-part, is finite, so such a curve
 * would also need an infinite Sha), or `open` (no published theorem rules it out). These are verdicts of
 * published theorems; `leanExcludes` says whether the Lean proof of December 2026 rules the curve out,
 * which it does whenever the two numbers differ.
 */
export type DisproofVerdict = 'agrees' | 'excluded' | 'excluded-if-sha-finite' | 'open';

export interface HypotheticalCurve {
  rank: number;
  analyticRank: number;
  verdict: DisproofVerdict;
  /** Whether the Lean proof of the rank part rules this curve out where published theorems do not. */
  leanExcludes: boolean;
  /** Why, in a sentence. */
  why: string;
  eventIds: string[];
}

/**
 * The verdict on a curve whose rank is `rank` and whose L-function vanishes to order `analyticRank`.
 * Analytic rank 0 or 1 forces the rank (Gross–Zagier, Kolyvagin, with modularity). Otherwise: the
 * p-parity theorem makes the parity of the p^∞-Selmer rank, which is the rank when Sha is finite, equal
 * to the parity of the analytic rank; rank 1 with finite Sha forces analytic rank 1 for curves meeting
 * conditions at the bad primes (Skinner, Zhang), which the board does not assume, so it stays open; rank 0 with finite p-part of Sha forces L(E, 1) ≠ 0 for curves with complex
 * multiplication (Burungale and Tian). Null for negative or non-integer input.
 */
export function hypotheticalCurve(rank: number, analyticRank: number): HypotheticalCurve | null {
  if (!Number.isInteger(rank) || !Number.isInteger(analyticRank) || rank < 0 || analyticRank < 0) return null;
  const out = (verdict: DisproofVerdict, why: string, eventIds: string[]): HypotheticalCurve => ({
    rank,
    analyticRank,
    verdict,
    leanExcludes: verdict === 'open' || verdict === 'excluded-if-sha-finite',
    why,
    eventIds,
  });
  if (rank === analyticRank) return out('agrees', 'The rank equals the order of vanishing, as the conjecture predicts: every curve computed so far sits here.', []);
  if (analyticRank <= 1)
    return out('excluded', `If L vanishes to order ${analyticRank}, the rank is ${analyticRank}: Gross–Zagier and Kolyvagin, for every curve once modularity was proved.`, [
      'gross-zagier',
      'kolyvagin',
      'bcdt',
    ]);
  if ((rank - analyticRank) % 2 !== 0)
    return out('excluded-if-sha-finite', 'The ranks differ by an odd number. By the p-parity theorem this can only happen if Sha is infinite, so such a curve would break the conjecture twice.', ['dokchitser']);
  if (rank === 1)
    return out(
      'open',
      'There are partial results: for curves meeting conditions at the bad primes, rank 1 with a finite Sha forces the order of vanishing to be 1 (the converse theorems of Skinner and Zhang), so such a curve would need to fail those conditions or have infinite Sha.',
      ['skinner', 'zhang'],
    );
  if (rank === 0)
    return out(
      'open',
      'There are partial results: for curves with complex multiplication, rank 0 with a finite p-part of Sha forces L(E, 1) ≠ 0 (Burungale and Tian), so such a curve would need to lack complex multiplication or have infinite Sha.',
      ['burungale-tian'],
    );
  return out('open', 'No published theorem rules this out. Such a curve would disprove the conjecture; none is known, and none has turned up in any table.', []);
}
