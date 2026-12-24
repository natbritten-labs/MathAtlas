/**
 * The State of Play: where P versus NP stands, as data.
 *
 *  - TIMELINE: seventy years of results, barriers and claims, each with a
 *    status, the people, a short statement and a source.
 *  - FRONTIER: the best bounds known on each side of the question.
 *  - STATEMENTS and IMPLICATIONS: hypotheses and the proved implications
 *    between them, with a closure routine that propagates assumptions along
 *    implications and their contrapositives.
 *  - FEATURES and OBSTACLES: warning signs in a claimed proof, and the barrier
 *    or sanity check each one trips; with a 2-SAT solver (implication graph,
 *    strongly connected components) and an XOR-SAT solver (Gaussian
 *    elimination) to show two SAT-like problems that are easy.
 *
 * Every entry was checked against the source it links to. The facts were last
 * verified on 24 December 2026 (VERIFIED_ON); anything dated after that is not
 * known to this file.
 */
import { mulberry32, randomKCnf, type Assignment, type Formula } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';
import { PNP_PAGES } from '@/lib/p-versus-np-config';

/** The day the facts in this file were last checked against their sources. */
export const VERIFIED_ON = '24 December 2026';

// ---------------------------------------------------------------------------
// Statuses
// ---------------------------------------------------------------------------

/**
 *  - proved:       a theorem, published after peer review
 *  - preprint:     a proof posted publicly, not yet through peer review
 *  - lean-checked: a Lean proof that people outside the authors have re-checked; not yet refereed
 *  - not-accepted: a claimed proof that the research community rejected
 *  - conjecture:   a precise statement that nobody has proved
 *  - belief:       what most researchers expect, measured by a poll
 *  - milestone:    a question posed, a definition made, a prize announced
 */
export type Status = 'proved' | 'lean-checked' | 'preprint' | 'not-accepted' | 'conjecture' | 'belief' | 'milestone';

export const STATUSES: readonly Status[] = ['proved', 'lean-checked', 'preprint', 'not-accepted', 'conjecture', 'belief', 'milestone'];

export const STATUS_LABEL: Record<Status, string> = {
  proved: 'Proved and published',
  'lean-checked': 'Lean proof, re-checked independently, not yet refereed',
  preprint: 'Proved in a preprint, not yet peer reviewed',
  'not-accepted': 'Claimed, not accepted',
  conjecture: 'Conjecture',
  belief: 'Belief',
  milestone: 'Milestone',
};

/** The lesson of the Computational Complexity module about the October 2026 proofs against ETH. */
export const CLAIMED_REFUTATION_PATH = '/computational-complexity/a-claimed-refutation';

/** Where a `lesson` field points: a lesson of this module by slug, or the ETH lesson by path. */
export function lessonHref(lesson: string): string {
  return lesson.startsWith('/') ? lesson : `/p-versus-np/${lesson}`;
}

export function lessonTitle(lesson: string): string {
  if (lesson === CLAIMED_REFUTATION_PATH) return 'The Case Against ETH';
  return PNP_PAGES.find((p) => p.slug === lesson)?.title ?? lesson;
}

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------

export type Lane = 'question' | 'barriers' | 'lower-bounds' | 'power' | 'meta' | 'claims';

export const LANES: readonly { id: Lane; name: string; blurb: string }[] = [
  { id: 'question', name: 'The question', blurb: 'How the problem came to be asked' },
  { id: 'barriers', name: 'Barriers', blurb: 'Theorems about why proofs fail' },
  { id: 'lower-bounds', name: 'Lower bounds', blurb: 'Hardness that has actually been proved' },
  { id: 'power', name: 'Unexpected power', blurb: 'Algorithms and proof systems stronger than expected' },
  { id: 'meta', name: 'Meta-complexity', blurb: 'The hardness of measuring hardness' },
  { id: 'claims', name: 'Claims', blurb: 'Announced solutions and what became of them' },
];

export interface TimelineEntry {
  id: string;
  lane: Lane;
  /** The year the result was announced or first published. */
  year: number;
  /** The last year, for work spread over several papers. */
  endYear?: number;
  title: string;
  people: string;
  /** Two sentences at most. */
  statement: string;
  status: Status;
  source: string;
  sourceLabel: string;
  /** A slug of this module, or CLAIMED_REFUTATION_PATH. */
  lesson?: string;
}

export const TIMELINE: TimelineEntry[] = [
  {
    id: 'godel-letter',
    lane: 'question',
    year: 1956,
    title: 'Gödel’s letter',
    people: 'Kurt Gödel, writing to John von Neumann',
    statement:
      'Gödel asks how many steps a machine needs to decide whether a formula has a proof of length n, and remarks that if about n or n² steps were enough, the mental work of mathematicians could be replaced by a machine. The letter was not widely known until the late 1980s.',
    status: 'milestone',
    source: 'https://doi.org/10.1145/129712.129771',
    sourceLabel: 'Sipser, The history and status of the P versus NP question (1992), which reprints the letter',
    lesson: 'if-p-equals-np',
  },
  {
    id: 'polynomial-time',
    lane: 'question',
    year: 1965,
    title: 'Polynomial time means feasible',
    people: 'Alan Cobham; Jack Edmonds',
    statement:
      'Cobham and Edmonds independently single out polynomial running time as the mathematical meaning of an efficient algorithm. Edmonds’s matching algorithm is the first example argued for in those terms.',
    status: 'milestone',
    source: 'https://doi.org/10.4153/CJM-1965-045-4',
    sourceLabel: 'Edmonds, Paths, trees, and flowers (1965)',
    lesson: 'what-is-a-computation',
  },
  {
    id: 'cook',
    lane: 'question',
    year: 1971,
    title: 'Satisfiability is NP-complete',
    people: 'Stephen Cook',
    statement:
      'Every problem whose solutions can be checked in polynomial time reduces to satisfiability. So one problem stands for the whole class, and the question P versus NP is stated for the first time.',
    status: 'proved',
    source: 'https://doi.org/10.1145/800157.805047',
    sourceLabel: 'Cook, The complexity of theorem-proving procedures (1971)',
    lesson: 'cook-levin',
  },
  {
    id: 'karp',
    lane: 'question',
    year: 1972,
    title: 'Twenty-one NP-complete problems',
    people: 'Richard Karp',
    statement:
      'Karp reduces satisfiability to twenty-one problems from graph theory, scheduling and optimisation. NP-completeness turns out to be everywhere.',
    status: 'proved',
    source: 'https://doi.org/10.1007/978-1-4684-2001-2_9',
    sourceLabel: 'Karp, Reducibility among combinatorial problems (1972)',
    lesson: 'the-web-of-reductions',
  },
  {
    id: 'levin',
    lane: 'question',
    year: 1973,
    title: 'Universal search problems',
    people: 'Leonid Levin',
    statement:
      'Working independently in the Soviet Union, Levin proves that six search problems, satisfiability among them, are universal: each is as hard as any search problem with checkable answers.',
    status: 'proved',
    source: 'https://www.mathnet.ru/eng/ppi914',
    sourceLabel: 'Levin, Universal sequential search problems (1973)',
    lesson: 'cook-levin',
  },
  {
    id: 'clay',
    lane: 'question',
    year: 2000,
    title: 'A Millennium Prize Problem',
    people: 'Clay Mathematics Institute',
    statement:
      'P versus NP is named one of seven Millennium Prize Problems, with one million dollars for a solution. The prize has not been awarded.',
    status: 'milestone',
    source: 'https://www.claymath.org/millennium/p-vs-np/',
    sourceLabel: 'Clay Mathematics Institute, P vs NP',
  },
  {
    id: 'relativisation',
    lane: 'barriers',
    year: 1975,
    title: 'Relativisation',
    people: 'Theodore Baker, John Gill, Robert Solovay',
    statement:
      'There is an oracle relative to which P = NP and another relative to which P ≠ NP. So no argument that works unchanged when every machine is given an oracle can settle the question.',
    status: 'proved',
    source: 'https://doi.org/10.1137/0204037',
    sourceLabel: 'Baker, Gill and Solovay, Relativizations of the P =? NP question (1975)',
    lesson: 'the-barriers',
  },
  {
    id: 'natural-proofs',
    lane: 'barriers',
    year: 1994,
    title: 'Natural proofs',
    people: 'Alexander Razborov, Steven Rudich',
    statement:
      'The circuit lower bound proofs of the 1980s all rest on a property that is easy to check and that most functions have. If strong pseudorandom functions exist, no proof of that kind can show that NP needs large circuits.',
    status: 'proved',
    source: 'https://doi.org/10.1006/jcss.1997.1494',
    sourceLabel: 'Razborov and Rudich, Natural proofs (1994; journal version 1997)',
    lesson: 'the-barriers',
  },
  {
    id: 'algebrisation',
    lane: 'barriers',
    year: 2008,
    title: 'Algebrisation',
    people: 'Scott Aaronson, Avi Wigderson',
    statement:
      'Arithmetisation, the technique behind IP = PSPACE, gets past relativisation. Aaronson and Wigderson show that this technique on its own still cannot separate P from NP.',
    status: 'proved',
    source: 'https://doi.org/10.1145/1490270.1490272',
    sourceLabel: 'Aaronson and Wigderson, Algebrization: a new barrier in complexity theory (2008; journal version 2009)',
    lesson: 'the-barriers',
  },
  {
    id: 'parity',
    lane: 'lower-bounds',
    year: 1981,
    endYear: 1986,
    title: 'Parity is not in AC⁰',
    people: 'Merrick Furst, James Saxe, Michael Sipser; Miklós Ajtai; Andrew Yao; Johan Håstad',
    statement:
      'Circuits of constant depth need exponentially many gates to compute the parity of their inputs. It is a lower bound for a real, if weak, model of computation, and Håstad’s version is nearly tight.',
    status: 'proved',
    source: 'https://doi.org/10.1145/12130.12132',
    sourceLabel: 'Håstad, Almost optimal lower bounds for small depth circuits (1986)',
    lesson: 'circuits',
  },
  {
    id: 'monotone-clique',
    lane: 'lower-bounds',
    year: 1985,
    title: 'Monotone circuits for Clique',
    people: 'Alexander Razborov',
    statement:
      'Circuits built only from AND and OR gates, with no negations, need more than polynomially many gates to decide whether a graph has a large clique. Removing the restriction on negations is the step nobody has managed.',
    status: 'proved',
    source: 'https://www.mathnet.ru/eng/dan9192',
    sourceLabel: 'Razborov, Lower bounds on the monotone complexity of some Boolean functions (1985)',
  },
  {
    id: 'acc',
    lane: 'lower-bounds',
    year: 2011,
    title: 'NEXP is not in ACC⁰',
    people: 'Ryan Williams',
    statement:
      'Constant-depth circuits with counting gates cannot compute every problem in nondeterministic exponential time. The proof turns a slightly faster satisfiability algorithm for such circuits into a lower bound against them.',
    status: 'proved',
    source: 'https://doi.org/10.1145/2559903',
    sourceLabel: 'Williams, Nonuniform ACC circuit lower bounds (2011; journal version 2014)',
    lesson: 'the-barriers',
  },
  {
    id: 'nqp-acc',
    lane: 'lower-bounds',
    year: 2018,
    title: 'The ACC⁰ bound, brought lower',
    people: 'Cody Murray, Ryan Williams',
    statement:
      'The same method is pushed from nondeterministic exponential time down to nondeterministic quasi-polynomial time. That is still far above NP, and the circuits are still far weaker than general ones.',
    status: 'proved',
    source: 'https://doi.org/10.1145/3188745.3188910',
    sourceLabel: 'Murray and Williams, Circuit lower bounds for nondeterministic quasi-polytime (2018)',
  },
  {
    id: 'range-avoidance',
    lane: 'lower-bounds',
    year: 2023,
    title: 'Near-maximal circuit lower bounds',
    people: 'Lijie Chen, Shuichi Hirahara, Hanlin Ren; Zeyong Li',
    statement:
      'A problem in symmetric exponential time, a class a little above exponential time, needs circuits of size 2ⁿ/n, almost the largest any function can need. The proof solves a search problem called range avoidance.',
    status: 'proved',
    source: 'https://arxiv.org/abs/2309.12912',
    sourceLabel: 'Chen, Hirahara and Ren, Symmetric exponential time requires near-maximum circuit size (2023; STOC 2024)',
  },
  {
    id: 'ren-williams',
    lane: 'lower-bounds',
    year: 2026,
    title: 'Near-maximal bounds, one class lower',
    people: 'Hanlin Ren, Ryan Williams',
    statement:
      'A preprint proves the 2ⁿ/n circuit lower bound for exponential time with a Merlin–Arthur oracle and one bit of advice. Proving it for plain exponential time, let alone NP, remains open.',
    status: 'preprint',
    source: 'https://eccc.weizmann.ac.il/report/2026/118/',
    sourceLabel: 'Ren and Williams, ECCC report TR26-118 (July 2026)',
  },
  {
    id: 'four-n',
    lane: 'lower-bounds',
    year: 2026,
    title: 'General circuits: from 3.1n towards 4n',
    people: 'Om Swostik Mishra, Rahul Santhanam',
    statement:
      'A preprint claims an explicit function that needs general circuits of about 3.5n gates, raised to about 4n in a revision of 3 November 2026. The best published bound is 3.1n, by Jiatu Li and Tianqi Yang in 2022; either way the bound is linear, and P ≠ NP needs more than any polynomial.',
    status: 'preprint',
    source: 'https://eccc.weizmann.ac.il/report/2026/260/',
    sourceLabel: 'Mishra and Santhanam, ECCC report TR26-260 (October 2026, revised November 2026)',
    lesson: 'circuits',
  },
  {
    id: 'vp-vnp',
    lane: 'lower-bounds',
    year: 2026,
    title: 'VP ≠ VNP: an algebraic cousin',
    people: 'Claude (Anthropic); an OpenAI model, separately',
    statement:
      'Over every field, circuits that only add and multiply need more than polynomially many gates for some easily described polynomials, and for the permanent wherever it differs from the determinant; Carlos Toledo re-ran Anthropic’s Lean proof, and neither paper is refereed yet. Leslie Valiant asked the question in 1979, and it concerns arithmetic circuits: a yes does not imply P ≠ NP.',
    status: 'lean-checked',
    source: 'https://github.com/anthropics/formal-math/tree/main/vp-vnp',
    sourceLabel: 'anthropics/formal-math, vp-vnp (November 2026)',
    lesson: 'circuits',
  },
  {
    id: 'primality-tests',
    lane: 'power',
    year: 1976,
    endYear: 1980,
    title: 'Primality by coin flips',
    people: 'Gary Miller; Robert Solovay, Volker Strassen; Michael Rabin',
    statement:
      'Random choices decide in polynomial time whether a number is prime, with an error as small as you like. Randomness looks like real extra power.',
    status: 'proved',
    source: 'https://doi.org/10.1137/0206006',
    sourceLabel: 'Solovay and Strassen, A fast Monte-Carlo test for primality (1977)',
    lesson: 'randomness',
  },
  {
    id: 'ip-pspace',
    lane: 'power',
    year: 1990,
    title: 'IP = PSPACE',
    people: 'Carsten Lund, Lance Fortnow, Howard Karloff, Noam Nisan; Adi Shamir',
    statement:
      'A verifier who flips coins and questions a prover can be convinced of anything computable in polynomial space. The proof does not relativise, the first sign that the 1975 barrier could be passed.',
    status: 'proved',
    source: 'https://doi.org/10.1145/146585.146609',
    sourceLabel: 'Shamir, IP = PSPACE (1990; journal version 1992)',
    lesson: 'interactive-proofs',
  },
  {
    id: 'pcp',
    lane: 'power',
    year: 1992,
    title: 'The PCP theorem',
    people: 'Sanjeev Arora, Shmuel Safra; Arora, Carsten Lund, Rajeev Motwani, Madhu Sudan, Mario Szegedy',
    statement:
      'Every NP certificate can be rewritten so that reading a constant number of randomly chosen bits is enough to check it. Hardness of approximation follows.',
    status: 'proved',
    source: 'https://doi.org/10.1145/278298.278306',
    sourceLabel: 'Arora, Lund, Motwani, Sudan and Szegedy, Proof verification and the hardness of approximation problems (1992; journal version 1998)',
    lesson: 'hardness-of-approximation',
  },
  {
    id: 'shor',
    lane: 'power',
    year: 1994,
    title: 'Quantum factoring',
    people: 'Peter Shor',
    statement:
      'A quantum computer factors integers and computes discrete logarithms in polynomial time. Neither problem is known or believed to be NP-complete, and no quantum algorithm for an NP-complete problem is known.',
    status: 'proved',
    source: 'https://doi.org/10.1137/S0097539795293172',
    sourceLabel: 'Shor, Polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer (1994; journal version 1997)',
    lesson: 'quantum',
  },
  {
    id: 'aks',
    lane: 'power',
    year: 2002,
    title: 'PRIMES is in P',
    people: 'Manindra Agrawal, Neeraj Kayal, Nitin Saxena',
    statement:
      'Primality can be decided in polynomial time with no coin flips at all. A problem long suspected of sitting outside P turns out to be inside it.',
    status: 'proved',
    source: 'https://doi.org/10.4007/annals.2004.160.781',
    sourceLabel: 'Agrawal, Kayal and Saxena, PRIMES is in P (2002; journal version 2004)',
    lesson: 'randomness',
  },
  {
    id: 'graph-isomorphism',
    lane: 'power',
    year: 2015,
    title: 'Graph isomorphism in quasi-polynomial time',
    people: 'László Babai',
    statement:
      'Whether two graphs are the same up to relabelling can be decided in quasi-polynomial time, far below the exponential time NP-complete problems seem to need. Whether the problem is in P is still open.',
    status: 'proved',
    source: 'https://arxiv.org/abs/1512.03547',
    sourceLabel: 'Babai, Graph isomorphism in quasipolynomial time (2015; STOC 2016)',
    lesson: 'between-and-beyond',
  },
  {
    id: 'mip-re',
    lane: 'power',
    year: 2020,
    title: 'MIP* = RE',
    people: 'Zhengfeng Ji, Anand Natarajan, Thomas Vidick, John Wright, Henry Yuen',
    statement:
      'A verifier questioning two provers who share quantum entanglement can check the answer to any problem a computer can recognise, the halting problem included. The final version, accepted by the Annals of Mathematics, was posted in October 2026.',
    status: 'proved',
    source: 'https://arxiv.org/abs/2001.04383',
    sourceLabel: 'Ji, Natarajan, Vidick, Wright and Yuen, MIP* = RE (2020)',
    lesson: 'interactive-proofs',
  },
  {
    id: 'square-root-space',
    lane: 'power',
    year: 2025,
    title: 'Time simulated in square-root space',
    people: 'Ryan Williams',
    statement:
      'Any computation that takes time t can be redone using only about √(t log t) cells of memory. The best bound before it, t/log t, had stood since 1975.',
    status: 'proved',
    source: 'https://arxiv.org/abs/2502.17779',
    sourceLabel: 'Williams, Simulating time with square-root space (STOC 2025)',
  },
  {
    id: 'three-sum',
    lane: 'power',
    year: 2026,
    title: 'Two fine-grained hypotheses challenged',
    people: 'Josh Alman, Virginia Vassilevska Williams',
    statement:
      'A preprint gives algorithms for 3SUM in time about n to the power 1.9992 and for all-pairs shortest paths in about n to the power 2.9995, which would refute two hypotheses that a large part of fine-grained complexity was built on; it has a Lean formalisation, and we found no independent check of it. Both problems were already in P, so this says nothing direct about P versus NP.',
    status: 'preprint',
    source: 'https://arxiv.org/abs/2610.06783',
    sourceLabel: 'Alman and Vassilevska Williams, arXiv:2610.06783 (October 2026)',
  },
  {
    id: 'unique-games',
    lane: 'power',
    year: 2026,
    title: 'Unique Games: a Lean proof',
    people: 'An OpenAI model',
    statement:
      'A proof of Subhash Khot’s 2002 conjecture, and with it that the simple factor-2 algorithm for vertex cover and the Goemans–Williamson algorithm for Max Cut cannot be improved unless P = NP. MathVet, an independent reviewer, re-ran the Lean check, Ariel Elboim wrote a short version of the proof, and none of it is refereed yet.',
    status: 'lean-checked',
    source: 'https://github.com/openai/math/blob/main/lean/docs/102.md',
    sourceLabel: 'openai/math, family 102 (October 2026)',
    lesson: 'hardness-of-approximation',
  },
  {
    id: 'eth-lean',
    lane: 'power',
    year: 2026,
    title: 'Two Lean proofs against ETH',
    people: 'An unnamed OpenAI model; Claude (Anthropic)',
    statement:
      'In late October 2026, hours apart, two AI laboratories each release a machine-written paper with a Lean proof that 3-SAT can be solved in sub-exponential time, which would make the Exponential Time Hypothesis false; Totó Busnello and Carlos Toledo each re-ran both, and neither is refereed yet. A sub-exponential algorithm is not a polynomial one, so P versus NP is exactly as open as before.',
    status: 'lean-checked',
    source: 'https://ethdiscussion.blog/2026/10/30/lean-replications/',
    sourceLabel: 'ETH: Community Examination and Discussion, Lean replications (30 October 2026)',
    lesson: CLAIMED_REFUTATION_PATH,
  },
  {
    id: 'hirahara-2018',
    lane: 'meta',
    year: 2018,
    title: 'Worst case to average case for circuit minimisation',
    people: 'Shuichi Hirahara',
    statement:
      'If approximating the size of the smallest circuit for a truth table is hard in the worst case, it is also hard on average. The reduction is not black-box, which is how it avoids a known obstacle to results of this kind.',
    status: 'proved',
    source: 'https://doi.org/10.1109/FOCS.2018.00032',
    sourceLabel: 'Hirahara, Non-black-box worst-case to average-case reductions within NP (2018)',
  },
  {
    id: 'liu-pass',
    lane: 'meta',
    year: 2020,
    title: 'One-way functions from Kolmogorov complexity',
    people: 'Yanyi Liu, Rafael Pass',
    statement:
      'One-way functions exist exactly when time-bounded Kolmogorov complexity is mildly hard to compute on average. All of private-key cryptography is tied to the hardness of one natural problem.',
    status: 'proved',
    source: 'https://doi.org/10.1109/FOCS46700.2020.00118',
    sourceLabel: 'Liu and Pass, On one-way functions and Kolmogorov complexity (2020)',
    lesson: 'cryptography',
  },
  {
    id: 'partial-mcsp',
    lane: 'meta',
    year: 2022,
    title: 'Partial circuit minimisation is NP-hard',
    people: 'Shuichi Hirahara',
    statement:
      'Finding the smallest circuit consistent with a partly specified truth table is NP-hard under randomised reductions. Whether the fully specified problem is NP-hard is a long-standing open question.',
    status: 'proved',
    source: 'https://doi.org/10.1109/FOCS54457.2022.00095',
    sourceLabel: 'Hirahara, NP-hardness of learning programs and partial MCSP (2022)',
  },
  {
    id: 'deolalikar',
    lane: 'claims',
    year: 2010,
    title: 'Deolalikar’s manuscript',
    people: 'Vinay Deolalikar',
    statement:
      'A manuscript claiming P ≠ NP is circulated in August 2010 and examined in the open, on blogs and a shared wiki, by many of the field’s leading researchers. Within about a week they had found gaps that were never repaired, and the proof was not accepted.',
    status: 'not-accepted',
    source: 'https://rjlipton.com/2010/08/08/a-proof-that-p-is-not-equal-to-np/',
    sourceLabel: 'Lipton, A proof that P is not equal to NP? (8 August 2010)',
  },
  {
    id: 'xu-zhou',
    lane: 'claims',
    year: 2025,
    title: 'A published claim, contradicted',
    people: 'Ke Xu, Guangyan Zhou',
    statement:
      'A journal publishes a paper claiming a result stronger than P ≠ NP. Experts point out that its main theorem is contradicted by an algorithm published in 2005, and that the proof assumes every algorithm works in one particular way; the journal declined to retract it.',
    status: 'not-accepted',
    source: 'https://blog.computationalcomplexity.org/2025/08/some-thoughts-on-journals-refereeing.html',
    sourceLabel: 'Allender, guest post on the Computational Complexity blog (4 August 2025)',
  },
];

/** The entries known by the end of `year`. */
export function knownBy(year: number, entries: readonly TimelineEntry[] = TIMELINE): TimelineEntry[] {
  return entries.filter((e) => e.year <= year);
}

/** How many entries of each lane were known by the end of `year`. */
export function countsByLane(year: number, entries: readonly TimelineEntry[] = TIMELINE): Record<Lane, number> {
  const counts: Record<Lane, number> = { question: 0, barriers: 0, 'lower-bounds': 0, power: 0, meta: 0, claims: 0 };
  for (const e of knownBy(year, entries)) counts[e.lane]++;
  return counts;
}

export const FIRST_YEAR = TIMELINE.reduce((min, e) => Math.min(min, e.year), Infinity);
export const LAST_YEAR = TIMELINE.reduce((max, e) => Math.max(max, e.endYear ?? e.year), -Infinity);

// ---------------------------------------------------------------------------
// The October 2026 proofs against ETH: status as verified
// ---------------------------------------------------------------------------

export interface DatedFact {
  /** A date as written in prose, e.g. "26 October 2026". */
  date: string;
  text: string;
  source: string;
  sourceLabel: string;
}

/**
 * What the sources said about the two sub-exponential 3-SAT algorithms, oldest
 * first, up to VERIFIED_ON. No source reported an error, and neither paper has
 * been through peer review.
 */
export const ETH_CLAIM_STATUS: DatedFact[] = [
  {
    date: '26 October 2026',
    text: 'OpenAI adds “The Exponential Time Hypothesis is False” and a Lean formalisation to its public repository, and says an independent working group led by Russell Impagliazzo, Ramamohan Paturi and Ryan Williams will examine and explain the proof.',
    source: 'https://github.com/openai/math/blob/main/history.md',
    sourceLabel: 'openai/math, history.md',
  },
  {
    date: '26 October 2026',
    text: 'The working group opens a public blog and writes that its involvement “should not be taken as certification of the claim”.',
    source: 'https://ethdiscussion.blog/2026/10/26/eth-refutation-examination-and-discussion/',
    sourceLabel: 'ETH: Community Examination and Discussion',
  },
  {
    date: '27 October 2026',
    text: 'At 03:07 UTC, the evening of 26 October in the United States, Anthropic adds “A 2ᵒ⁽ⁿ⁾ Time Algorithm for 3-SAT”, credited to Claude, and its Lean formalisation to its public repository. Its own notes say that no machine checks that the formal statement says what the paper says.',
    source: 'https://github.com/anthropics/formal-math/tree/main/eth',
    sourceLabel: 'anthropics/formal-math, eth',
  },
  {
    date: '30 October 2026',
    text: 'The working group’s blog reports that outside readers have compiled the Lean proofs themselves. Compiling confirms that each proof matches its formal statement, not that the statement is the hypothesis.',
    source: 'https://ethdiscussion.blog/2026/10/30/lean-replications/',
    sourceLabel: 'ETH: Community Examination and Discussion, Lean replications',
  },
  {
    date: '19 November 2026',
    text: 'UC San Diego describes the review, now covering both claims, as still under way, with conferences planned; it speaks of what would follow “if the findings hold”.',
    source: 'https://today.ucsd.edu/story/computer-scientists-facilitating-an-independent-review-of-a-high-profile-open-ai-and-anthropic-resul',
    sourceLabel: 'UC San Diego Today',
  },
  {
    date: '21 November 2026',
    text: 'Neither repository has withdrawn or amended its paper, and we found no public report of an error.',
    source: 'https://ethdiscussion.blog/',
    sourceLabel: 'ETH: Community Examination and Discussion (checked with both repositories)',
  },
  {
    date: '27 November 2026',
    text: 'Noam Mazor and Rafael Pass post “Counting from Geographic Information Retrieval: An Elementary Refutation of ETH”, a different proof, not yet refereed.',
    source: 'https://eccc.weizmann.ac.il/report/2026/347/',
    sourceLabel: 'ECCC report TR26-347',
  },
  {
    date: '21 December 2026',
    text: 'Quanta Magazine treats the hypothesis as disproved, after interviews with Impagliazzo, Williams and others in the field.',
    source: 'https://www.quantamagazine.org/disproof-of-a-flagship-hypothesis-leaves-computer-scientists-reeling-20261221/',
    sourceLabel: 'Klarreich, Quanta Magazine',
  },
  {
    date: '24 December 2026',
    text: 'Carlos Toledo’s audit reports running both Lean proofs through two independent kernels, and a proof in Lean that each formal statement contradicts the textbook hypothesis in that paper’s own machine model.',
    source: 'https://carlostoledo.co/eth',
    sourceLabel: 'Carlos Toledo, ETH check',
  },
  {
    date: '24 December 2026',
    text: 'Ryan Williams’s lecture notes give a self-contained proof that the strong hypothesis fails and say of ETH and SETH that “both hypotheses are now false”. The working group has published no formal verdict, and no paper has been refereed yet.',
    source: 'https://people.csail.mit.edu/rrw/ai-findings/eth-notes.pdf',
    sourceLabel: 'Williams, notes on the refutation of ETH',
  },
];

// ---------------------------------------------------------------------------
// The frontier: the best bounds known on each side
// ---------------------------------------------------------------------------

export type FrontierSide = 'algorithms' | 'lower-bounds' | 'hypotheses';

export interface FrontierResult {
  id: string;
  side: FrontierSide;
  year: number;
  title: string;
  /** The bound itself, short enough for a table cell. */
  bound: string;
  people: string;
  statement: string;
  status: Status;
  source: string;
  sourceLabel: string;
}

export const FRONTIER: FrontierResult[] = [
  {
    id: '3sat-randomised',
    side: 'algorithms',
    year: 2021,
    title: 'Fastest published 3-SAT algorithm',
    bound: 'about 1.307ⁿ',
    people: 'Paturi, Pudlák, Saks, Zane; Hertli; Hansen, Kaplan, Zamir, Zwick; Scheder',
    statement:
      'The randomised PPSZ algorithm and its refinements solve 3-SAT on n variables in about 1.307ⁿ steps. Since 2011 the base has moved only in its fourth decimal place.',
    status: 'proved',
    source: 'https://arxiv.org/abs/2207.11071',
    sourceLabel: 'Scheder, PPSZ is better than you think (FOCS 2021)',
  },
  {
    id: '3sat-deterministic',
    side: 'algorithms',
    year: 2018,
    title: 'Fastest published 3-SAT algorithm without coin flips',
    bound: 'about 1.328ⁿ',
    people: 'Sixue Liu',
    statement: 'The best deterministic bound, from derandomised local search combined with branching.',
    status: 'proved',
    source: 'https://arxiv.org/abs/1804.07901',
    sourceLabel: 'Liu, Chain, generalization of covering code, and deterministic algorithm for k-SAT (ICALP 2018)',
  },
  {
    id: '3sat-subexponential',
    side: 'algorithms',
    year: 2026,
    title: 'Sub-exponential 3-SAT',
    bound: '2 to a power that is a vanishing fraction of n',
    people: 'An unnamed OpenAI model; Claude (Anthropic)',
    statement:
      'Two machine-written papers with Lean proofs, re-checked independently but not yet refereed, say that 3-SAT can be solved in time 2 to the power n·(log log n)/√(log n), up to a constant in the exponent. It overtakes the algorithms above only for astronomically large n, and it is not polynomial time.',
    status: 'lean-checked',
    source: 'https://github.com/anthropics/formal-math/tree/main/eth',
    sourceLabel: 'anthropics/formal-math, eth (see also openai/math)',
  },
  {
    id: 'circuit-published',
    side: 'lower-bounds',
    year: 2022,
    title: 'Largest published circuit lower bound for an explicit function',
    bound: '3.1n − o(n) gates',
    people: 'Jiatu Li, Tianqi Yang',
    statement:
      'Some explicit function on n bits needs at least 3.1n gates, in circuits with no restriction on depth or gate type. Showing P ≠ NP by circuits would need a bound growing faster than every polynomial.',
    status: 'proved',
    source: 'https://eccc.weizmann.ac.il/report/2021/023/',
    sourceLabel: 'Li and Yang, 3.1n − o(n) circuit lower bounds for explicit functions (STOC 2022)',
  },
  {
    id: 'circuit-preprint',
    side: 'lower-bounds',
    year: 2026,
    title: 'The same bound, in a preprint',
    bound: '4n − O(log n) gates',
    people: 'Om Swostik Mishra, Rahul Santhanam',
    statement: 'Posted in October 2026 with 3.5n and revised to 4n on 3 November 2026. Not yet peer reviewed.',
    status: 'preprint',
    source: 'https://eccc.weizmann.ac.il/report/2026/260/',
    sourceLabel: 'Mishra and Santhanam, ECCC report TR26-260',
  },
  {
    id: 'circuit-near-max',
    side: 'lower-bounds',
    year: 2023,
    title: 'Smallest class known to need near-maximal circuits',
    bound: '2ⁿ/n gates, for symmetric exponential time',
    people: 'Chen, Hirahara, Ren; Li',
    statement:
      'Exponential-size lower bounds are known only for classes well above NP. For NP itself, nothing better than the linear bound above is known.',
    status: 'proved',
    source: 'https://arxiv.org/abs/2310.17762',
    sourceLabel: 'Li, Symmetric exponential time requires near-maximum circuit size: simplified, truly uniform (2023)',
  },
  {
    id: 'arithmetic-circuits',
    side: 'lower-bounds',
    year: 2026,
    title: 'Arithmetic circuits for the permanent',
    bound: 'm to the power c·(log m)^(1/3) gates',
    people: 'Claude (Anthropic); an OpenAI model',
    statement:
      'For the m × m permanent over any field where 1 + 1 ≠ 0, using only additions and multiplications. This grows faster than every polynomial, but arithmetic circuits are a different model from the Boolean ones above, and the bound does not carry over.',
    status: 'lean-checked',
    source: 'https://github.com/anthropics/formal-math/tree/main/vp-vnp',
    sourceLabel: 'anthropics/formal-math, vp-vnp',
  },
  {
    id: 'acc-frontier',
    side: 'lower-bounds',
    year: 2018,
    title: 'Strongest circuit class with a superpolynomial bound',
    bound: 'ACC⁰, against nondeterministic quasi-polynomial time',
    people: 'Murray, Williams',
    statement: 'For Boolean circuits, constant depth with counting gates is as far as superpolynomial lower bounds reach.',
    status: 'proved',
    source: 'https://eccc.weizmann.ac.il/report/2017/188/',
    sourceLabel: 'Murray and Williams, ECCC report TR17-188',
  },
  {
    id: 'eth',
    side: 'hypotheses',
    year: 1999,
    title: 'The Exponential Time Hypothesis',
    bound: 'for some δ > 0, 3-SAT needs 2 to the δn steps',
    people: 'Russell Impagliazzo, Ramamohan Paturi',
    statement: 'Stronger than P ≠ NP, and the basis of many conditional lower bounds. Lean proofs of October 2026 say that it is false: the status shown is that of its negation.',
    status: 'lean-checked',
    source: 'https://ethdiscussion.blog/2026/10/30/lean-replications/',
    sourceLabel: 'ETH: Community Examination and Discussion; the hypothesis is from Impagliazzo and Paturi, On the complexity of k-SAT (1999)',
  },
  {
    id: 'belief',
    side: 'hypotheses',
    year: 2019,
    title: 'What researchers expect',
    bound: '88% answered P ≠ NP',
    people: 'William Gasarch’s third poll',
    statement: 'Up from 61% in 2002 and 83% in 2012. A poll measures opinion; it is not evidence about the mathematics.',
    status: 'belief',
    source: 'https://www.cs.umd.edu/users/gasarch/BLOGPAPERS/pollpaper3.pdf',
    sourceLabel: 'Gasarch, The third P =? NP poll (2019)',
  },
];

// ---------------------------------------------------------------------------
// Statements and the proved implications between them
// ---------------------------------------------------------------------------

export type StatementId =
  | 'p-eq-np'
  | 'p-neq-np'
  | 'sat-poly'
  | 'np-eq-conp'
  | 'ph-collapses'
  | 'np-in-ppoly'
  | 'owf'
  | 'pkc'
  | 'p-eq-bpp'
  | 'eth'
  | 'seth'
  | 'subexp-3sat'
  | 'np-not-in-bqp'
  | 'e-needs-circuits';

export interface Statement {
  id: StatementId;
  /** Short label for a node. */
  name: string;
  /** The statement in words. */
  meaning: string;
}

export const STATEMENTS: Statement[] = [
  { id: 'p-eq-np', name: 'P = NP', meaning: 'Every problem whose answers can be checked in polynomial time can be solved in polynomial time.' },
  { id: 'p-neq-np', name: 'P ≠ NP', meaning: 'Some problem with checkable answers cannot be solved in polynomial time.' },
  { id: 'sat-poly', name: 'SAT has a polynomial-time algorithm', meaning: 'Some algorithm decides satisfiability in a number of steps bounded by a polynomial in the size of the formula.' },
  { id: 'np-eq-conp', name: 'NP = co-NP', meaning: 'Whenever “yes” answers have short proofs, “no” answers do too.' },
  { id: 'ph-collapses', name: 'The polynomial hierarchy collapses', meaning: 'Beyond some fixed number, extra alternations of “there exists” and “for all” add no power.' },
  { id: 'np-in-ppoly', name: 'NP ⊆ P/poly', meaning: 'Every NP problem has circuits of polynomial size, a different one for each input length.' },
  { id: 'owf', name: 'One-way functions exist', meaning: 'Some function is easy to compute and hard to invert on almost all inputs.' },
  { id: 'pkc', name: 'Public-key cryptography exists', meaning: 'Two parties with no shared secret can communicate privately over a public channel.' },
  { id: 'p-eq-bpp', name: 'P = BPP', meaning: 'Every efficient algorithm that flips coins can be replaced by an efficient one that does not.' },
  { id: 'eth', name: 'Exponential Time Hypothesis', meaning: 'For some δ > 0, no algorithm solves 3-SAT on n variables in 2 to the δn steps.' },
  { id: 'seth', name: 'Strong Exponential Time Hypothesis', meaning: 'For every ε > 0 there is a clause width k for which k-SAT cannot be solved in 2 to the (1 − ε)n steps.' },
  { id: 'subexp-3sat', name: '3-SAT has a sub-exponential algorithm', meaning: 'For every δ > 0, some algorithm solves 3-SAT on n variables in 2 to the δn steps. This is exactly “ETH is false”.' },
  { id: 'np-not-in-bqp', name: 'NP ⊄ BQP', meaning: 'Some NP problem cannot be solved in polynomial time even by a quantum computer.' },
  { id: 'e-needs-circuits', name: 'E needs exponential circuits', meaning: 'Some problem solvable in time 2 to the O(n) needs circuits of size 2 to the δn for some δ > 0.' },
];

export function statementById(id: StatementId): Statement {
  const s = STATEMENTS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown statement ${id}`);
  return s;
}

/** A statement asserted true or asserted false. */
export interface Literal {
  id: StatementId;
  value: boolean;
}

export interface Implication {
  id: string;
  from: Literal;
  to: Literal;
  /** True if the converse is also proved (or true by definition): the two literals are the same statement. */
  equivalence?: boolean;
  /** The theorem, in a phrase. */
  theorem: string;
  /** Why it holds, in a sentence. */
  why: string;
  people: string;
  year: number;
  source: string;
  sourceLabel: string;
}

const T = (id: StatementId): Literal => ({ id, value: true });
const F = (id: StatementId): Literal => ({ id, value: false });

const COOK = 'https://doi.org/10.1145/800157.805047';
const STOCKMEYER = 'https://doi.org/10.1016/0304-3975(76)90061-X';
const IMPAGLIAZZO_PATURI = 'https://doi.org/10.1006/jcss.2000.1727';

export const IMPLICATIONS: Implication[] = [
  {
    id: 'negation',
    from: T('p-neq-np'),
    to: F('p-eq-np'),
    equivalence: true,
    theorem: 'Definition',
    why: 'P ≠ NP is the negation of P = NP.',
    people: 'Cook',
    year: 1971,
    source: COOK,
    sourceLabel: 'Cook (1971)',
  },
  {
    id: 'cook-levin',
    from: T('p-eq-np'),
    to: T('sat-poly'),
    equivalence: true,
    theorem: 'Cook–Levin theorem',
    why: 'SAT is in NP, and every NP problem reduces to it in polynomial time, so SAT is easy exactly when all of NP is.',
    people: 'Cook; Levin',
    year: 1971,
    source: COOK,
    sourceLabel: 'Cook (1971)',
  },
  {
    id: 'eth-negation',
    from: T('subexp-3sat'),
    to: F('eth'),
    equivalence: true,
    theorem: 'Definition',
    why: 'ETH says some exponential rate δ cannot be beaten; a sub-exponential algorithm beats every rate.',
    people: 'Impagliazzo, Paturi',
    year: 1999,
    source: IMPAGLIAZZO_PATURI,
    sourceLabel: 'Impagliazzo and Paturi (1999)',
  },
  {
    id: 'complement',
    from: T('p-eq-np'),
    to: T('np-eq-conp'),
    theorem: 'P is closed under complement',
    why: 'If NP = P then co-NP = co-P = P as well.',
    people: 'Meyer, Stockmeyer',
    year: 1972,
    source: STOCKMEYER,
    sourceLabel: 'Stockmeyer, The polynomial-time hierarchy (1976)',
  },
  {
    id: 'ph-from-p-np',
    from: T('p-eq-np'),
    to: T('ph-collapses'),
    theorem: 'The hierarchy collapses to P',
    why: 'Each level is NP with an oracle for the level below; if NP = P the levels fall one by one.',
    people: 'Meyer, Stockmeyer',
    year: 1972,
    source: STOCKMEYER,
    sourceLabel: 'Stockmeyer, The polynomial-time hierarchy (1976)',
  },
  {
    id: 'ph-from-np-conp',
    from: T('np-eq-conp'),
    to: T('ph-collapses'),
    theorem: 'The hierarchy collapses to its first level',
    why: 'If “there exists” can be traded for “for all”, adjacent quantifiers merge.',
    people: 'Meyer, Stockmeyer',
    year: 1972,
    source: STOCKMEYER,
    sourceLabel: 'Stockmeyer, The polynomial-time hierarchy (1976)',
  },
  {
    id: 'p-in-ppoly',
    from: T('p-eq-np'),
    to: T('np-in-ppoly'),
    theorem: 'P ⊆ P/poly',
    why: 'A polynomial-time algorithm unrolls into polynomial-size circuits.',
    people: 'Standard; see Karp, Lipton',
    year: 1980,
    source: 'https://doi.org/10.1145/800141.804678',
    sourceLabel: 'Karp and Lipton, Some connections between nonuniform and uniform complexity classes (1980)',
  },
  {
    id: 'karp-lipton',
    from: T('np-in-ppoly'),
    to: T('ph-collapses'),
    theorem: 'Karp–Lipton theorem',
    why: 'If NP has polynomial-size circuits, the hierarchy collapses to its second level.',
    people: 'Karp, Lipton',
    year: 1980,
    source: 'https://doi.org/10.1145/800141.804678',
    sourceLabel: 'Karp and Lipton, Some connections between nonuniform and uniform complexity classes (1980)',
  },
  {
    id: 'bpp-in-ph',
    from: T('p-eq-np'),
    to: T('p-eq-bpp'),
    theorem: 'Sipser–Gács–Lautemann theorem',
    why: 'BPP lies inside the second level of the hierarchy, and the hierarchy is P when P = NP.',
    people: 'Sipser, Gács; Lautemann',
    year: 1983,
    source: 'https://doi.org/10.1016/0020-0190(83)90044-3',
    sourceLabel: 'Lautemann, BPP and the polynomial hierarchy (1983)',
  },
  {
    id: 'owf-needs-hardness',
    from: T('owf'),
    to: T('p-neq-np'),
    theorem: 'Inverting is an NP search',
    why: 'A candidate input can be checked by computing the function, so if P = NP every efficiently computable function can be inverted.',
    people: 'Impagliazzo',
    year: 1995,
    source: 'https://doi.org/10.1109/SCT.1995.514853',
    sourceLabel: 'Impagliazzo, A personal view of average-case complexity (1995)',
  },
  {
    id: 'pkc-needs-owf',
    from: T('pkc'),
    to: T('owf'),
    theorem: 'One-way functions are necessary',
    why: 'Generating a key pair is a function that must be hard to invert.',
    people: 'Impagliazzo, Luby',
    year: 1989,
    source: 'https://doi.org/10.1109/SFCS.1989.63483',
    sourceLabel: 'Impagliazzo and Luby, One-way functions are essential for complexity based cryptography (1989)',
  },
  {
    id: 'eth-gives-p-neq-np',
    from: T('eth'),
    to: T('p-neq-np'),
    theorem: 'Exponential is not polynomial',
    why: 'If 3-SAT needs exponential time it certainly has no polynomial-time algorithm.',
    people: 'Impagliazzo, Paturi',
    year: 1999,
    source: IMPAGLIAZZO_PATURI,
    sourceLabel: 'Impagliazzo and Paturi (1999)',
  },
  {
    id: 'seth-gives-eth',
    from: T('seth'),
    to: T('eth'),
    theorem: 'Sparsification lemma',
    why: 'If 3-SAT had a sub-exponential algorithm then, by sparsification, the best rate for k-SAT would stay bounded away from 1.',
    people: 'Impagliazzo, Paturi, Zane',
    year: 2001,
    source: 'https://doi.org/10.1006/jcss.2001.1774',
    sourceLabel: 'Impagliazzo, Paturi and Zane, Which problems have strongly exponential complexity? (2001)',
  },
  {
    id: 'hardness-vs-randomness',
    from: T('e-needs-circuits'),
    to: T('p-eq-bpp'),
    theorem: 'Impagliazzo–Wigderson theorem',
    why: 'A hard function can be stretched into bits that fool every efficient algorithm, so the coins can be replaced.',
    people: 'Impagliazzo, Wigderson',
    year: 1997,
    source: 'https://doi.org/10.1145/258533.258590',
    sourceLabel: 'Impagliazzo and Wigderson, P = BPP if E requires exponential circuits (1997)',
  },
  {
    id: 'p-in-bqp',
    from: T('np-not-in-bqp'),
    to: T('p-neq-np'),
    theorem: 'P ⊆ BQP',
    why: 'A quantum computer can run any classical algorithm, so if NP = P then NP is inside BQP.',
    people: 'Bernstein, Vazirani',
    year: 1993,
    source: 'https://doi.org/10.1137/S0097539796300921',
    sourceLabel: 'Bernstein and Vazirani, Quantum complexity theory (1993; journal version 1997)',
  },
];

export const literalKey = (l: Literal): string => `${l.value ? '+' : '-'}${l.id}`;
export const negate = (l: Literal): Literal => ({ id: l.id, value: !l.value });

/** How a literal looks in a sentence: the statement's name, or its denial. */
export function literalText(l: Literal): string {
  const name = statementById(l.id).name;
  if (l.value) return name;
  switch (l.id) {
    case 'p-eq-np':
      return 'P ≠ NP';
    case 'p-neq-np':
      return 'P = NP';
    case 'sat-poly':
      return 'SAT has no polynomial-time algorithm';
    case 'np-eq-conp':
      return 'NP ≠ co-NP';
    case 'ph-collapses':
      return 'The polynomial hierarchy does not collapse';
    case 'np-in-ppoly':
      return 'NP ⊄ P/poly';
    case 'owf':
      return 'No one-way functions exist';
    case 'pkc':
      return 'No public-key cryptography exists';
    case 'p-eq-bpp':
      return 'P ≠ BPP';
    case 'eth':
      return 'ETH is false';
    case 'seth':
      return 'SETH is false';
    case 'subexp-3sat':
      return '3-SAT has no sub-exponential algorithm';
    case 'np-not-in-bqp':
      return 'NP ⊆ BQP';
    case 'e-needs-circuits':
      return 'E has sub-exponential circuits';
  }
}

/** One directed inference between literals, with the implication it comes from. */
export interface Inference {
  from: Literal;
  to: Literal;
  implication: Implication;
  /** True if this is the contrapositive (or, for an equivalence, the converse) of the implication as stated. */
  reversed: boolean;
}

/**
 * Every inference the implications license: each implication A ⇒ B also gives
 * ¬B ⇒ ¬A, and an equivalence gives B ⇒ A and ¬A ⇒ ¬B as well.
 */
export function inferences(implications: readonly Implication[] = IMPLICATIONS): Inference[] {
  const out: Inference[] = [];
  for (const implication of implications) {
    const { from, to } = implication;
    out.push({ from, to, implication, reversed: false });
    out.push({ from: negate(to), to: negate(from), implication, reversed: true });
    if (implication.equivalence) {
      out.push({ from: to, to: from, implication, reversed: true });
      out.push({ from: negate(from), to: negate(to), implication, reversed: false });
    }
  }
  return out;
}

/** A step of a derivation: a literal, and the inference that produced it (null for an assumption). */
export interface ChainStep {
  literal: Literal;
  via: Inference | null;
}

interface Contradiction {
  statement: StatementId;
  /** From an assumption to "statement is true". */
  chainTrue: ChainStep[];
  /** From an assumption to "statement is false". */
  chainFalse: ChainStep[];
}

export interface Closure {
  /** Statements forced true or false, assumptions included. Absent means undetermined. */
  values: Map<StatementId, boolean>;
  /** For each forced statement, the chain from an assumption to it. */
  chains: Map<StatementId, ChainStep[]>;
  /** Statements nothing is forced about. */
  open: StatementId[];
  /** The first clash found, or null if the assumptions are consistent with every proved implication. */
  contradiction: Contradiction | null;
}

/**
 * Propagate assumptions along proved implications and their contrapositives
 * (breadth-first, so each chain is a shortest one). A statement nothing
 * reaches stays open: implications run one way.
 */
export function closure(assumptions: readonly Literal[], implications: readonly Implication[] = IMPLICATIONS): Closure {
  const rules = inferences(implications);
  const bySource = new Map<string, Inference[]>();
  for (const rule of rules) {
    const key = literalKey(rule.from);
    const list = bySource.get(key);
    if (list) list.push(rule);
    else bySource.set(key, [rule]);
  }

  const parent = new Map<string, Inference | null>();
  const queue: Literal[] = [];
  let contradiction: Contradiction | null = null;

  const chainTo = (l: Literal): ChainStep[] => {
    const steps: ChainStep[] = [];
    let cur: Literal | null = l;
    while (cur) {
      const via: Inference | null = parent.get(literalKey(cur)) ?? null;
      steps.push({ literal: cur, via });
      cur = via ? via.from : null;
    }
    return steps.reverse();
  };

  const derive = (l: Literal, via: Inference | null) => {
    if (parent.has(literalKey(l))) return;
    parent.set(literalKey(l), via);
    queue.push(l);
    if (!contradiction && parent.has(literalKey(negate(l)))) {
      const yes = l.value ? l : negate(l);
      contradiction = { statement: l.id, chainTrue: chainTo(yes), chainFalse: chainTo(negate(yes)) };
    }
  };

  for (const a of assumptions) derive(a, null);
  for (let head = 0; head < queue.length; head++) {
    const l = queue[head];
    for (const rule of bySource.get(literalKey(l)) ?? []) derive(rule.to, rule);
  }

  const values = new Map<StatementId, boolean>();
  const chains = new Map<StatementId, ChainStep[]>();
  // The first literal derived for a statement wins; a clash is reported separately.
  for (const l of queue) {
    if (values.has(l.id)) continue;
    values.set(l.id, l.value);
    chains.set(l.id, chainTo(l));
  }
  const open = STATEMENTS.map((s) => s.id).filter((id) => !values.has(id));
  return { values, chains, open, contradiction };
}

export interface Preset {
  id: string;
  name: string;
  assumptions: Literal[];
  /** What to look for. */
  watch: string;
}

export const PRESETS: Preset[] = [
  {
    id: 'p-eq-np',
    name: 'P = NP',
    assumptions: [T('p-eq-np')],
    watch: 'Cryptography, ETH and SETH all fall, and the hierarchy collapses. One assumption decides almost the whole map.',
  },
  {
    id: 'eth-false',
    name: 'ETH is false',
    assumptions: [F('eth')],
    watch: 'Only SETH falls with it. P = NP, P ≠ NP, cryptography and everything else stay open. This is what the Lean proofs of October 2026, not yet refereed, would settle.',
  },
  {
    id: 'owf',
    name: 'One-way functions exist',
    assumptions: [T('owf')],
    watch: 'P ≠ NP follows, but public-key cryptography and ETH do not: each asks for more.',
  },
  {
    id: 'no-collapse',
    name: 'The hierarchy does not collapse',
    assumptions: [F('ph-collapses')],
    watch: 'P ≠ NP, NP ≠ co-NP and NP ⊄ P/poly all follow. This is why “the hierarchy does not collapse” is such a useful belief.',
  },
];

// ---------------------------------------------------------------------------
// Reading a claimed proof: warning signs and the obstacles they trip
// ---------------------------------------------------------------------------

export type ObstacleId =
  | 'relativisation'
  | 'natural-proofs'
  | 'algebrisation'
  | 'proves-too-much'
  | 'one-algorithm'
  | 'no-implementation'
  | 'no-account';

export interface Obstacle {
  id: ObstacleId;
  name: string;
  kind: 'barrier' | 'sanity check';
  /** What goes wrong, in a sentence or two. */
  verdict: string;
  /** The theorem or fact behind it. */
  theorem: string;
  people: string;
  year: number;
  source: string;
  sourceLabel: string;
  lesson?: string;
}

const EIGHT_SIGNS = 'https://scottaaronson.blog/?p=458';

export const OBSTACLES: Obstacle[] = [
  {
    id: 'relativisation',
    name: 'Relativisation',
    kind: 'barrier',
    verdict:
      'The same argument would go through with an oracle attached to every machine. But relative to some oracles P = NP and relative to others P ≠ NP, so the argument would prove a false statement in one of those worlds.',
    theorem: 'There are oracles A and B with P = NP relative to A and P ≠ NP relative to B.',
    people: 'Baker, Gill, Solovay',
    year: 1975,
    source: 'https://doi.org/10.1137/0204037',
    sourceLabel: 'Baker, Gill and Solovay (1975)',
    lesson: 'the-barriers',
  },
  {
    id: 'natural-proofs',
    name: 'Natural proofs',
    kind: 'barrier',
    verdict:
      'A property that is easy to check, that most functions have and that no easy function has would also tell random functions apart from pseudorandom ones. If strong pseudorandom functions exist, there is no such property.',
    theorem: 'If pseudorandom functions of sufficient strength exist, no natural proof shows that NP needs superpolynomial circuits.',
    people: 'Razborov, Rudich',
    year: 1994,
    source: 'https://doi.org/10.1006/jcss.1997.1494',
    sourceLabel: 'Razborov and Rudich (1994)',
    lesson: 'the-barriers',
  },
  {
    id: 'algebrisation',
    name: 'Algebrisation',
    kind: 'barrier',
    verdict:
      'Low-degree extensions get round relativisation, which is how IP = PSPACE was proved. But there are oracles with low-degree extensions relative to which the question goes either way, so this technique alone cannot settle it.',
    theorem: 'Any proof of P ≠ NP, or of P = NP, needs a technique that does not algebrise.',
    people: 'Aaronson, Wigderson',
    year: 2008,
    source: 'https://doi.org/10.1145/1490270.1490272',
    sourceLabel: 'Aaronson and Wigderson (2008)',
    lesson: 'the-barriers',
  },
  {
    id: 'proves-too-much',
    name: 'It proves too much',
    kind: 'sanity check',
    verdict:
      'An argument that never uses what separates 3-SAT from 2-SAT or XOR-SAT would show those are hard too. They are not: both are solved in polynomial time, below, as you watch.',
    theorem: '2-SAT is solved in linear time by strongly connected components; XOR-SAT by Gaussian elimination; only a few special kinds of satisfiability problem are easy, and those two are among them.',
    people: 'Aspvall, Plass, Tarjan; Schaefer',
    year: 1979,
    source: 'https://doi.org/10.1016/0020-0190(79)90002-4',
    sourceLabel: 'Aspvall, Plass and Tarjan, A linear-time algorithm for testing the truth of certain quantified Boolean formulas (1979)',
  },
  {
    id: 'one-algorithm',
    name: 'One algorithm is not all algorithms',
    kind: 'sanity check',
    verdict:
      'Showing that one method, or one family of methods, is slow says nothing about the methods nobody has thought of. Subset Sum looks as if it needs all 2ⁿ subsets, yet it has been solvable in about 2 to the n/2 steps since 1974.',
    theorem: 'Subset Sum on n numbers can be solved in about 2 to the n/2 steps by splitting the numbers into two halves.',
    people: 'Horowitz, Sahni',
    year: 1974,
    source: 'https://doi.org/10.1145/321812.321823',
    sourceLabel: 'Horowitz and Sahni, Computing partitions with applications to the knapsack problem (1974)',
  },
  {
    id: 'no-implementation',
    name: 'No working program',
    kind: 'sanity check',
    verdict:
      'A polynomial-time SAT algorithm is a program. If it works, it can be run on the public benchmarks on which solvers are compared every year, and nobody needs to read the proof first.',
    theorem: 'The SAT Competition has published benchmark formulas and solver results every year or two since 2002.',
    people: 'SAT Competition organisers',
    year: 2002,
    source: 'https://satcompetition.github.io/',
    sourceLabel: 'The International SAT Competition',
  },
  {
    id: 'no-account',
    name: 'No account of the barriers',
    kind: 'sanity check',
    verdict:
      'Three theorems rule out whole families of arguments. A serious attempt says which step of the proof escapes each of them, and why earlier attempts along the same lines failed.',
    theorem: 'Experts’ published checklists ask first for exactly this overview.',
    people: 'Aaronson',
    year: 2010,
    source: EIGHT_SIGNS,
    sourceLabel: 'Aaronson, Eight signs a claimed P ≠ NP proof is wrong (13 August 2010)',
    lesson: 'the-barriers',
  },
];

export type FeatureId =
  | 'works-with-oracles'
  | 'checkable-property'
  | 'only-arithmetisation'
  | 'covers-easy-problems'
  | 'no-distinguishing-property'
  | 'no-implementation'
  | 'one-algorithm'
  | 'no-explanation';

/** The live exhibit shown for a feature, if there is one. */
export type Exhibit = 'oracle' | 'two-sat' | 'xor-sat' | 'search';

export interface Feature {
  id: FeatureId;
  /** The description of the proof attempt, as a toggle label. */
  label: string;
  /** Whether the sign applies to proofs of P ≠ NP, of P = NP, or both. */
  appliesTo: 'P ≠ NP' | 'P = NP' | 'either';
  obstacle: ObstacleId;
  exhibit?: Exhibit;
}

export const FEATURES: Feature[] = [
  {
    id: 'works-with-oracles',
    label: 'Every step would still work if all the machines could consult an oracle',
    appliesTo: 'either',
    obstacle: 'relativisation',
    exhibit: 'oracle',
  },
  {
    id: 'checkable-property',
    label: 'It finds an easily checked property that most functions have and easy functions lack',
    appliesTo: 'P ≠ NP',
    obstacle: 'natural-proofs',
  },
  {
    id: 'only-arithmetisation',
    label: 'Its only non-relativising step is turning formulas into low-degree polynomials',
    appliesTo: 'either',
    obstacle: 'algebrisation',
  },
  {
    id: 'covers-easy-problems',
    label: 'The same reasoning would show 2-SAT, linear programming or matching are hard',
    appliesTo: 'P ≠ NP',
    obstacle: 'proves-too-much',
    exhibit: 'two-sat',
  },
  {
    id: 'no-distinguishing-property',
    label: 'It never uses anything that separates NP-complete problems from XOR-SAT',
    appliesTo: 'P ≠ NP',
    obstacle: 'proves-too-much',
    exhibit: 'xor-sat',
  },
  {
    id: 'no-implementation',
    label: 'It claims a fast SAT algorithm but no program that beats existing solvers',
    appliesTo: 'P = NP',
    obstacle: 'no-implementation',
  },
  {
    id: 'one-algorithm',
    label: 'It argues from one method (“any algorithm must try all subsets”) to all algorithms',
    appliesTo: 'P ≠ NP',
    obstacle: 'one-algorithm',
    exhibit: 'search',
  },
  {
    id: 'no-explanation',
    label: 'It does not say why earlier attempts failed and this one does not',
    appliesTo: 'either',
    obstacle: 'no-account',
  },
];

export function obstacleById(id: ObstacleId): Obstacle {
  const o = OBSTACLES.find((x) => x.id === id);
  if (!o) throw new Error(`unknown obstacle ${id}`);
  return o;
}

/** The obstacles a set of features trips, in the order of OBSTACLES, each with the features that trip it. */
export function inspect(selected: readonly FeatureId[]): { obstacle: Obstacle; features: Feature[] }[] {
  const chosen = FEATURES.filter((f) => selected.includes(f.id));
  return OBSTACLES.map((obstacle) => ({ obstacle, features: chosen.filter((f) => f.obstacle === obstacle.id) })).filter(
    (hit) => hit.features.length > 0,
  );
}

// ---------------------------------------------------------------------------
// History as data
// ---------------------------------------------------------------------------

/**
 * Gerhard Woeginger's "P-versus-NP page", a list of papers claiming to settle
 * the question, last revised in September 2016. The counts are of the tags on the page; one entry carries both the
 * "Equal" and the "Not equal" tag.
 */
export const WOEGINGER_LIST = {
  entries: 116,
  equal: 62,
  notEqual: 50,
  undecidable: 3,
  firstYear: 1986,
  lastYear: 2016,
  source: 'https://wscor.win.tue.nl/woeginger/P-versus-NP.htm',
  sourceLabel: 'Woeginger, The P-versus-NP page',
};

/** Scott Aaronson's 2010 checklist, paraphrased: each sign and the feature of the inspector closest to it. */
export const EIGHT_SIGNS_PARAPHRASED: { sign: string; feature?: FeatureId }[] = [
  { sign: 'The author cannot say why the proof fails for 2-SAT, XOR-SAT and other easy relatives.', feature: 'no-distinguishing-property' },
  { sign: 'The proof does not “know about” the known algorithmic techniques, such as dynamic programming and linear programming.', feature: 'covers-easy-problems' },
  { sign: 'It does not prove any weaker new lower bound on the way.' },
  { sign: 'It does not recover the lower bounds already known, for constant-depth and monotone circuits, as special cases.' },
  { sign: 'It is not laid out as lemmas, theorems and proofs that can be checked one at a time.' },
  { sign: 'It has no overview explaining how it gets past the known barriers.', feature: 'no-explanation' },
  { sign: 'It leans on subtle results of descriptive complexity, where small changes of encoding matter.' },
  { sign: 'The tone is overconfident, with philosophy and acknowledgements in a first draft.' },
];

export const EIGHT_SIGNS_SOURCE = { source: EIGHT_SIGNS, sourceLabel: 'Aaronson, Eight signs a claimed P ≠ NP proof is wrong (13 August 2010)' };

/** What a machine-checked proof does and does not establish. */
export const LEAN_GUARANTEES: { holds: boolean; text: string }[] = [
  { holds: true, text: 'Every step of the proof follows from the one before by the rules of logic.' },
  { holds: true, text: 'The formal statement follows from the definitions and the standard axioms, with nothing assumed on the side.' },
  { holds: true, text: 'Anyone can rerun the check; it does not depend on trusting the author, human or machine.' },
  { holds: false, text: 'That the formal statement says what the paper’s sentence says. People check that, by reading the definitions.' },
  { holds: false, text: 'That the machine model and the encoding of inputs in the definitions match what the claim is about.' },
  { holds: false, text: 'That the result means what the headline says, or has the consequences claimed for it.' },
];

// ---------------------------------------------------------------------------
// Two easy relatives of 3-SAT
// ---------------------------------------------------------------------------

export interface TwoSatResult {
  satisfiable: boolean;
  solution: Assignment | null;
  /** Elementary operations: edges built, vertices visited, edges scanned, variables assigned. */
  operations: number;
  /** For an unsatisfiable formula, a variable that implies its own negation and back. */
  conflict: number | null;
}

/** The solver never uses more than this many operations on n variables and m clauses. */
export function twoSatOperationBound(n: number, m: number): number {
  return 3 * n + 4 * m;
}

/**
 * 2-SAT by Aspvall, Plass and Tarjan's method. A clause (a ∨ b) says "if not
 * a then b" and "if not b then a"; draw those as arrows between the 2n
 * literals. The formula is satisfiable exactly when no variable lies in the
 * same strongly connected component as its negation, and then setting each
 * variable by the order of the components satisfies every clause.
 *
 * Clauses must have one or two literals; a one-literal clause (a) is (a ∨ a).
 */
export function solveTwoSat(formula: Formula): TwoSatResult {
  const n = formula.n;
  const size = 2 * n;
  // Literal +v is vertex 2(v−1); −v is vertex 2(v−1)+1. Negation flips the last bit.
  const vertex = (lit: number) => 2 * (Math.abs(lit) - 1) + (lit < 0 ? 1 : 0);
  let operations = 0;

  // Adjacency in compressed form: two arrows per clause.
  const degree = new Int32Array(size + 1);
  const arrows: [number, number][] = [];
  for (const clause of formula.clauses) {
    if (clause.length < 1 || clause.length > 2) throw new Error('solveTwoSat needs clauses of one or two literals');
    const a = vertex(clause[0]);
    const b = vertex(clause[clause.length - 1]);
    arrows.push([a ^ 1, b], [b ^ 1, a]);
    operations += 2;
  }
  for (const [from] of arrows) degree[from + 1]++;
  for (let i = 0; i < size; i++) degree[i + 1] += degree[i];
  const start = degree;
  const fill = start.slice(0, size);
  const targets = new Int32Array(arrows.length);
  for (const [from, to] of arrows) targets[fill[from]++] = to;

  // Tarjan's algorithm, iteratively. Components are numbered in reverse topological order.
  const index = new Int32Array(size).fill(-1);
  const low = new Int32Array(size);
  const component = new Int32Array(size).fill(-1);
  const onStack = new Uint8Array(size);
  const stack: number[] = [];
  const cursor = new Int32Array(size);
  let counter = 0;
  let components = 0;
  for (let root = 0; root < size; root++) {
    if (index[root] !== -1) continue;
    const path = [root];
    index[root] = low[root] = counter++;
    stack.push(root);
    onStack[root] = 1;
    cursor[root] = start[root];
    operations++;
    while (path.length) {
      const v = path[path.length - 1];
      if (cursor[v] < start[v + 1]) {
        const w = targets[cursor[v]++];
        operations++;
        if (index[w] === -1) {
          index[w] = low[w] = counter++;
          stack.push(w);
          onStack[w] = 1;
          cursor[w] = start[w];
          path.push(w);
          operations++;
        } else if (onStack[w]) {
          low[v] = Math.min(low[v], index[w]);
        }
      } else {
        path.pop();
        if (path.length) {
          const u = path[path.length - 1];
          low[u] = Math.min(low[u], low[v]);
        }
        if (low[v] === index[v]) {
          let w: number;
          do {
            w = stack.pop() as number;
            onStack[w] = 0;
            component[w] = components;
          } while (w !== v);
          components++;
        }
      }
    }
  }

  const solution: Assignment = [false];
  for (let v = 1; v <= n; v++) {
    operations++;
    const yes = component[2 * (v - 1)];
    const no = component[2 * (v - 1) + 1];
    if (yes === no) return { satisfiable: false, solution: null, operations, conflict: v };
    // The component later in topological order (smaller Tarjan number) is the one to make true.
    solution.push(yes < no);
  }
  return { satisfiable: true, solution, operations, conflict: null };
}

/** A system of XOR equations: each says that an odd (rhs 1) or even (rhs 0) number of its variables are true. */
export interface XorSystem {
  n: number;
  /** Variables are 1..n, as in a CNF formula. */
  equations: { variables: number[]; rhs: 0 | 1 }[];
}

export interface XorResult {
  satisfiable: boolean;
  solution: Assignment | null;
  /** Row operations: one per equation examined against a pivot. */
  operations: number;
  /** The number of independent equations. A satisfiable system has 2^(n − rank) solutions. */
  rank: number;
}

/** Gaussian elimination never uses more than this many row operations on n variables and m equations. */
export function xorOperationBound(n: number, m: number): number {
  return n * m;
}

export const XOR_MAX_VARIABLES = 30;

/** XOR-SAT by Gaussian elimination over the field with two elements. Rows are bitmasks, so n ≤ 30. */
export function solveXorSat(system: XorSystem): XorResult {
  const { n } = system;
  if (n > XOR_MAX_VARIABLES) throw new Error(`solveXorSat handles at most ${XOR_MAX_VARIABLES} variables`);
  // Bit v−1 holds variable v; bit n holds the right-hand side.
  const rows = system.equations.map((eq) => {
    let mask = 0;
    for (const v of eq.variables) mask ^= 2 ** (v - 1);
    return mask + eq.rhs * 2 ** n;
  });
  const bit = (row: number, k: number) => Math.floor(row / 2 ** k) % 2;
  const xor = (a: number, b: number) => {
    // Rows can use bit 30, so split below it to stay clear of 32-bit signed arithmetic.
    const high = (Math.floor(a / 2 ** 15) ^ Math.floor(b / 2 ** 15)) >>> 0;
    const lowBits = ((a % 2 ** 15) ^ (b % 2 ** 15)) >>> 0;
    return high * 2 ** 15 + lowBits;
  };
  let operations = 0;
  let rank = 0;
  const pivotOf: number[] = [];
  for (let col = 0; col < n && rank < rows.length; col++) {
    let pivot = -1;
    for (let r = rank; r < rows.length; r++) {
      if (bit(rows[r], col)) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;
    [rows[rank], rows[pivot]] = [rows[pivot], rows[rank]];
    for (let r = 0; r < rows.length; r++) {
      if (r === rank) continue;
      operations++;
      if (bit(rows[r], col)) rows[r] = xor(rows[r], rows[rank]);
    }
    pivotOf.push(col);
    rank++;
  }
  // A row reading 0 = 1 means no solution.
  for (let r = rank; r < rows.length; r++) {
    if (rows[r] !== 0) return { satisfiable: false, solution: null, operations, rank };
  }
  const solution: Assignment = new Array<boolean>(n + 1).fill(false);
  pivotOf.forEach((col, r) => {
    solution[col + 1] = bit(rows[r], n) === 1;
  });
  return { satisfiable: true, solution, operations, rank };
}

export function xorSatisfied(system: XorSystem, assignment: Assignment): boolean {
  return system.equations.every((eq) => eq.variables.reduce((sum, v) => sum + (assignment[v] ? 1 : 0), 0) % 2 === eq.rhs);
}

/** m random XOR equations, each on `width` distinct variables with a random right-hand side. */
export function randomXorSystem(n: number, m: number, width: number, rng: () => number): XorSystem {
  const equations: XorSystem['equations'] = [];
  for (let i = 0; i < m; i++) {
    const variables = new Set<number>();
    while (variables.size < Math.min(width, n)) variables.add(1 + Math.floor(rng() * n));
    equations.push({ variables: [...variables].sort((a, b) => a - b), rhs: rng() < 0.5 ? 0 : 1 });
  }
  return { n, equations };
}

// ---------------------------------------------------------------------------
// The same question at width two and width three
// ---------------------------------------------------------------------------

/** Sizes for the side-by-side runs. The cap keeps the slowest DPLL run to a few milliseconds. */
export const COMPARISON_SIZES = [10, 20, 30, 40, 50, 60];
/** Clauses per variable at which random 3-SAT is hardest for known solvers (an empirical figure). */
const THREE_SAT_RATIO = 4.26;
/** DPLL gives up after this many branching decisions. */
export const COMPARISON_NODE_CAP = 20000;

export interface Comparison {
  n: number;
  /** 2-SAT: n random two-literal clauses, the ratio at which random 2-SAT turns from satisfiable to not. */
  twoSatClauses: number;
  twoSatOperations: number;
  twoSatBound: number;
  twoSatSatisfiable: boolean;
  /** 3-SAT: about 4.26 n random three-literal clauses. */
  threeSatClauses: number;
  /** Branching decisions DPLL made. Each one costs at least a pass over the clauses. */
  threeSatDecisions: number;
  threeSatSatisfiable: boolean;
  threeSatCutOff: boolean;
}

/**
 * One random 2-SAT formula and one random 3-SAT formula on the same number of
 * variables, each solved by the method known for it: strongly connected
 * components for width two, DPLL search for width three.
 */
export function compareWidths(n: number, seed: number): Comparison {
  const rng = mulberry32(seed * 7919 + n);
  const two = randomKCnf(n, n, 2, rng);
  const threeSatClauses = Math.round(THREE_SAT_RATIO * n);
  const three = randomKCnf(n, threeSatClauses, 3, rng);
  const easy = solveTwoSat(two);
  const hard = dpll(three, { maxNodes: COMPARISON_NODE_CAP });
  return {
    n,
    twoSatClauses: n,
    twoSatOperations: easy.operations,
    twoSatBound: twoSatOperationBound(n, n),
    twoSatSatisfiable: easy.satisfiable,
    threeSatClauses,
    threeSatDecisions: hard.nodes,
    threeSatSatisfiable: hard.satisfiable,
    threeSatCutOff: hard.aborted,
  };
}

/** The middle value of a list (the upper middle for an even count); 0 for an empty list. */
export function median(values: readonly number[]): number {
  if (!values.length) return 0;
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

/** A large 2-SAT formula solved outright: n variables and n clauses. */
export function bigTwoSat(n: number, seed: number): { n: number; clauses: number; operations: number; bound: number; satisfiable: boolean } {
  const result = solveTwoSat(randomKCnf(n, n, 2, mulberry32(seed * 104729 + n)));
  return { n, clauses: n, operations: result.operations, bound: twoSatOperationBound(n, n), satisfiable: result.satisfiable };
}
