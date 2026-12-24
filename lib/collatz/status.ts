/**
 * Where the Collatz conjecture stands, as of 24 December 2026: a dated status board.
 *
 * Sources, checked 13 December 2026, and for the positive-proportion result 24 December 2026: J. C. Lagarias, "The 3x + 1 problem and its generalizations",
 * Amer. Math. Monthly 92 (1985) 3–23, and "The 3x + 1 problem: an overview" (in The Ultimate
 * Challenge: The 3x + 1 Problem, AMS 2010; arXiv:2111.02635); T. Tao, Forum Math. Pi 10 (2022) e12
 * (arXiv:1909.03562, whose introduction states the Allouche, Korec and Krasikov–Lagarias results);
 * D. Barina, J. Supercomputing 81 (2025) article 810; C. Hercher, J. Integer Sequences 26 (2023)
 * article 23.3.5; the bbchallenge wiki and arXiv:2509.12337; K. Lau, "Explicit positive lower density for the
 * Collatz Conjecture", Hexagon (hexagonmath.org) 2610.00249 (v1 14 October 2026), and its Lean formalisation
 * at github.com/AxiomMath/CollatzPositiveDensity; L. de Moura, "Postmortem for kernel soundness bug #14576"
 * (1 August 2026); the Palomar registry, which re-checks submitted Lean proofs (palomar-registry.org, entries
 * PALOMAR-2026-10-15-000013 and PALOMAR-2026-12-11-000043), cited by google-deepmind/formal-conjectures. Each card carries its own date because statuses age.
 */

export const AS_OF = '2026-12-24';

/** 'lean': a Lean proof that an identified outside party has re-run and compared with the claim, not yet refereed. */
export type Status = 'proved' | 'lean' | 'checked' | 'open' | 'invalid';

export const STATUS_LABELS: Record<Status, string> = {
  proved: 'Proved',
  lean: 'Lean proof, re-checked independently, not yet refereed',
  checked: 'Checked by computer',
  open: 'Open',
  invalid: 'Shown invalid',
};

export type Topic = 'almost-all' | 'cycles' | 'computation' | 'logic' | 'statistics' | 'conjecture';

export const TOPIC_LABELS: Record<Topic, string> = {
  conjecture: 'The conjecture',
  'almost-all': 'Almost all n',
  cycles: 'Cycles',
  computation: 'Computation',
  logic: 'Logic and machines',
  statistics: 'Statistics',
};

export interface StatusCard {
  id: string;
  title: string;
  status: Status;
  topic: Topic;
  /** ISO date (YYYY, YYYY-MM or YYYY-MM-DD) of the result, claim or check. */
  date: string;
  source: string;
  summary: string;
}

export const STATUS_CARDS: readonly StatusCard[] = [
  {
    id: 'conjecture',
    title: 'Every orbit reaches 1',
    status: 'open',
    topic: 'conjecture',
    date: AS_OF,
    source: 'Posed by L. Collatz in the 1930s; J. C. Lagarias, Amer. Math. Monthly 92 (1985)',
    summary: 'No proof and no counterexample. A counterexample would be a start whose orbit either diverges to infinity or falls into a cycle other than 1 → 4 → 2 → 1.',
  },
  {
    id: 'terras',
    title: 'Almost every n eventually drops below itself',
    status: 'proved',
    topic: 'almost-all',
    date: '1976',
    source: 'R. Terras, Acta Arith. 30 (1976) 241–252; C. J. Everett, Adv. Math. 25 (1977) 42–45',
    summary: 'The starts whose orbit eventually falls below the start have natural density 1. Proved independently by Terras and by Everett.',
  },
  {
    id: 'allouche',
    title: 'Almost every orbit falls below n^0.869',
    status: 'proved',
    topic: 'almost-all',
    date: '1979',
    source: 'J.-P. Allouche, Séminaire de Théorie des Nombres de Bordeaux 1978–79, exp. 9',
    summary: 'For any θ > 3/2 − log 2/log 3 ≈ 0.869, almost every n (natural density) has an orbit value below n^θ.',
  },
  {
    id: 'korec',
    title: 'Almost every orbit falls below n^0.7925',
    status: 'proved',
    topic: 'almost-all',
    date: '1994',
    source: 'I. Korec, “A density estimate for the 3x + 1 problem”, Math. Slovaca 44 (1994) 85–89',
    summary: 'For any θ > log 3/log 4 ≈ 0.7925, almost every n (natural density) has an orbit value below n^θ.',
  },
  {
    id: 'krasikov-lagarias',
    title: 'At least x^0.84 numbers up to x reach 1',
    status: 'proved',
    topic: 'almost-all',
    date: '2003',
    source: 'I. Krasikov and J. C. Lagarias, Acta Arith. 109 (2003) 237–258',
    summary: 'For all large x, at least x^0.84 of the numbers n ≤ x have orbits reaching 1, by computer-assisted difference inequalities. Not a positive proportion.',
  },
  {
    id: 'tao',
    title: 'Almost all orbits attain almost bounded values',
    status: 'proved',
    topic: 'almost-all',
    date: '2019-09-08',
    source: 'T. Tao, arXiv:1909.03562 (8 September 2019); Forum Math. Pi 10 (2022) e12',
    summary: 'For any f(N) → ∞, however slowly, the orbit of almost every N (in logarithmic density) falls below f(N).',
  },
  {
    id: 'verification',
    title: 'Every start below 2⁷¹ reaches 1',
    status: 'checked',
    topic: 'computation',
    date: '2025-01-15',
    source: 'D. Barina, “Improved verification limit for the convergence of the Collatz conjecture”, J. Supercomputing 81 (2025) art. 810 (online 2 May 2025)',
    summary: 'Every n < 2⁷¹ ≈ 2.36 × 10²¹ reaches 1; the run passed 2⁷¹ on 15 January 2025.',
  },
  {
    id: 'steiner',
    title: 'No cycle with a single rise and fall',
    status: 'proved',
    topic: 'cycles',
    date: '1977',
    source: 'R. P. Steiner, “A theorem on the Syracuse problem”, Proc. 7th Manitoba Conf. on Numerical Math. and Computing (1977), Congr. Numer. 20 (1978) 553–559',
    summary: 'The only cycle made of one run of odd steps followed by one run of halvings (a 1-cycle) is 1 → 4 → 2 → 1.',
  },
  {
    id: 'm-cycles',
    title: 'No m-cycles for m ≤ 91',
    status: 'proved',
    topic: 'cycles',
    date: '2023-03-15',
    source: 'C. Hercher, J. Integer Sequences 26 (2023) art. 23.3.5; corrigendum of 14 June 2026 repairs a step in the proof; the main result stands',
    summary: 'A non-trivial cycle needs at least 92 separate runs of rises and falls, extending Simons and de Weger’s m ≤ 68 (Acta Arith. 117, 2005).',
  },
  {
    id: 'cycle-length',
    title: 'A non-trivial cycle would be enormous',
    status: 'checked',
    topic: 'cycles',
    date: '2025-05-02',
    source: 'D. Barina, J. Supercomputing 81 (2025) art. 810, §6',
    summary: 'With every start below 2⁷¹ checked, a cycle other than 1 → 4 → 2 → 1 needs at least 355,504,839,929 Collatz steps.',
  },
  {
    id: 'conway',
    title: 'Generalised Collatz problems are undecidable',
    status: 'proved',
    topic: 'logic',
    date: '1972',
    source: 'J. H. Conway, “Unpredictable iterations”, Proc. 1972 Number Theory Conf., Boulder, 49–52',
    summary: 'No algorithm decides, for every map that multiplies n by a fixed rational on each residue class, whether the orbit of a given start reaches a power of 2. Says nothing about 3n + 1 itself.',
  },
  {
    id: 'kurtz-simon',
    title: 'The general problem is Π⁰₂-complete',
    status: 'proved',
    topic: 'logic',
    date: '2007',
    source: 'S. A. Kurtz and J. Simon, TAMC 2007, LNCS 4484, 542–553',
    summary: 'Deciding whether every orbit of a generalised Collatz map reaches 1 is exactly as hard as deciding whether a program halts on every input.',
  },
  {
    id: 'de-mol',
    title: 'A 2-tag system computes the Collatz function',
    status: 'proved',
    topic: 'logic',
    date: '2008',
    source: 'L. De Mol, Theoretical Computer Science 390 (2008) 92–101',
    summary: 'The rules a → bc, b → a, c → aaa turn aⁿ into a^{T(n)}, so the conjecture is a question about one tiny tag system.',
  },
  {
    id: 'bb5',
    title: 'BB(5) = 47,176,870',
    status: 'proved',
    topic: 'logic',
    date: '2024-07-02',
    source: 'The bbchallenge Collaboration, announced 2 July 2024; arXiv:2509.12337 (September 2025), proof in Coq',
    summary: 'Every five-state machine that halts does so within 47,176,870 steps. Settling it meant proving many Collatz-like machines never halt.',
  },
  {
    id: 'antihydra',
    title: 'Does Antihydra halt?',
    status: 'open',
    topic: 'logic',
    date: '2024-06-28',
    source: 'bbchallenge wiki, “Antihydra” (first reported 28 June 2024)',
    summary: 'A six-state machine that halts exactly when a ⌊3b/2⌋ + 2 iteration produces more than twice as many odd values as even ones. Finding BB(6) requires answering it.',
  },
  {
    id: 'benford',
    title: 'Orbits approximately follow Benford’s law',
    status: 'proved',
    topic: 'statistics',
    date: '2006',
    source: 'J. C. Lagarias and K. Soundararajan, J. London Math. Soc. 74 (2006) 289–303',
    summary: 'For most seeds below 2^N, the first N iterates have leading digits close to Benford’s law, with discrepancy at most 2N^(−1/36).',
  },
  {
    id: 'lean-disproof',
    title: 'A Lean “disproof” accepted by a kernel bug',
    status: 'invalid',
    topic: 'conjecture',
    date: '2026-07-25',
    source: 'L. de Moura, “Postmortem for kernel soundness bug #14576” (1 August 2026); lean4 issue 14576',
    summary: 'An AI-assisted Lean file claiming the conjecture is false was accepted by Lean’s kernel. It exploited a soundness bug, fixed the day it was reported (28 July), and is not a valid proof.',
  },
  {
    id: 'positive-density',
    title: 'A positive proportion reach 1 in logarithmic time',
    status: 'lean',
    topic: 'almost-all',
    date: '2026-10-14',
    source: 'K. Lau (Axiom Math), “Explicit positive lower density for the Collatz Conjecture”, Hexagon (hexagonmath.org, an unrefereed repository) 2610.00249 (v1 14 October 2026, v2 21 October); L. Mazur, manuscript of 6 September 2026 (proofatlas.ai); Lean code at github.com/AxiomMath/CollatzPositiveDensity, re-checked by the Palomar registry (PALOMAR-2026-10-15-000013); R. Banthia, PALOMAR-2026-12-11-000043',
    summary:
      'A fixed proportion of starts, at least 1/2^(2^(2^163)), reach 1 within about 10.46 ln n steps. It makes explicit the constants of Lech Mazur’s manuscript of September 2026, and Rahil Banthia raised the proportion to 1/2^(2^(2^116)) in December. Both have Lean proofs re-checked by Palomar, a registry run by the Lean Focused Research Organization and ICARM. The papers are unrefereed, and none of this proves the conjecture.',
  },
];

/** A date string as a sortable number (milliseconds), or NaN if malformed. */
export function dateValue(date: string): number {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(date);
  if (!m) return NaN;
  const month = m[2] ? Number(m[2]) : 1;
  const day = m[3] ? Number(m[3]) : 1;
  if (month < 1 || month > 12 || day < 1 || day > 31) return NaN;
  return Date.UTC(Number(m[1]), month - 1, day);
}

/** Cards with one of the given statuses and topics, newest first. */
export function filterCards(cards: readonly StatusCard[], statuses: ReadonlySet<Status>, topics: ReadonlySet<Topic>): StatusCard[] {
  return cards.filter((c) => statuses.has(c.status) && topics.has(c.topic)).sort((a, b) => dateValue(b.date) - dateValue(a.date));
}

/** A date for display: "2019", "July 2024" or "2 July 2024". */
export function formatDate(date: string): string {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(date);
  if (!m) return date;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  if (!m[2]) return m[1];
  const month = months[Number(m[2]) - 1];
  return m[3] ? `${Number(m[3])} ${month} ${m[1]}` : `${month} ${m[1]}`;
}

/** Prizes offered for a solution, as recorded by Lagarias (1985). */
export const PRIZES: readonly { who: string; amount: string; when: string }[] = [
  { who: 'H. S. M. Coxeter', amount: '$50', when: '1970' },
  { who: 'Paul Erdős', amount: '$500', when: 'before 1985' },
  { who: 'Bryan Thwaites', amount: '£1,000', when: 'by 1985' },
];
