/**
 * The facts behind /great-problems. This file is the only place they live.
 *
 * When news breaks, edit the problem's entry (status, verdict, detail, parts,
 * lastChange, lastChecked, sources) and add one line to TIMELINE. The tests in
 * __tests__/great-problems check the dates, links and ids. CONTRIBUTING.md
 * explains what each status means and what evidence it needs.
 *
 * Dates are YYYY-MM-DD, or YYYY-MM or YYYY when the day isn't known or doesn't
 * matter. Powers may be written 10^18; the page and the metadata format them.
 */

export type ProblemStatus = 'proved' | 'disproved' | 'lean' | 'claimed' | 'open';

export type ProblemField = 'numbers' | 'geometry' | 'algebra' | 'analysis' | 'computing';

interface Source {
  label: string;
  url: string;
}

export interface GreatProblem {
  /** The #anchor on the page. Shared links depend on it, so don't change it. */
  id: string;
  name: string;
  field: ProblemField;
  /** The question in one plain sentence. */
  question: string;
  /** Status of the question as asked. Where the answer is split, `parts` carries the rest. */
  status: ProblemStatus;
  /** A few words answering “is it solved?”. */
  verdict: string;
  /** One to three sentences: what is proved, what is claimed, what is open. */
  detail: string;
  /** For a problem that is only partly settled, the status of each piece. */
  parts?: readonly { label: string; status: ProblemStatus }[];
  /** When the question was asked, for the chart. */
  posed: { year: number; note: string };
  /** The year of the proof, disproof or Lean proof. Omit while the question is claimed or open. */
  settled?: number;
  /** The latest dated event that changed what is known, and what it was. */
  lastChange: { date: string; what: string };
  lastChecked: string;
  /** For the seven Millennium Prize Problems: whether the Clay Mathematics Institute has recognised a solution. */
  clay?: string;
  /** Any other prize, with its conditions. */
  prize?: string;
  /** Where to read about it here. Shown only when the module is registered and enabled. */
  read?: { moduleId: string; slug?: string };
  sources: readonly Source[];
}

export interface TimelineEvent {
  date: string;
  /** Ids of the problems it concerns. */
  problems: readonly string[];
  text: string;
  source: Source;
}

const CLAY_PROBLEMS: Source = {
  label: 'Clay Mathematics Institute, Millennium Prize Problems',
  url: 'https://www.claymath.org/millennium-problems/',
};
const CLAY_STATEMENT: Source = {
  label: 'Clay Mathematics Institute, statement of 23 December 2026',
  url: 'https://www.claymath.org/news/millennium-prize-problems-update-2/',
};
const OPENAI_HISTORY: Source = {
  label: 'OpenAI, dated record of its mathematics releases',
  url: 'https://github.com/openai/math/blob/main/history.md',
};
const MATHVET: Source = {
  label: 'MathVet, outside re-runs of OpenAI’s Lean proofs',
  url: 'https://github.com/mathvet/mathvet',
};
const SUTHERLAND_ALPOGE: Source = {
  label: 'Andrew Sutherland (MIT), checks of the proofs by Alpöge, a colleague and Claude',
  url: 'https://math.mit.edu/~drew/alpoge-anon-claude/',
};

export const GREAT_PROBLEMS: readonly GreatProblem[] = [
  {
    id: 'riemann-hypothesis',
    name: 'Riemann hypothesis',
    field: 'numbers',
    question: 'Do all the nontrivial zeros of the zeta function, which control how the primes are spread out, lie on one straight line?',
    status: 'proved',
    verdict: 'Yes, proved in November 2026',
    detail:
      'Levent Alpöge, working with Claude, released a proof written in Lean. The two groups that maintain Lean and its mathematics library certified the next day that the statement and the proof are correct, and Andrew Sutherland’s fuller checks have all passed. No refereed paper has appeared yet. A later Lean proof from OpenAI covers the zeta functions of all number fields. The “grand” version, for every automorphic L-function, is open.',
    posed: { year: 1859, note: 'Bernhard Riemann, 1859' },
    settled: 2026,
    lastChange: { date: '2026-11-20', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    clay:
      'No prize yet. The Institute lists the problem as active and called the announcement “a moment of enormous historic significance”.',
    read: { moduleId: 'riemann-hypothesis', slug: 'the-state-of-play' },
    sources: [
      { label: 'Levent Alpöge, announcement', url: 'https://alpo.ge/remark.pdf' },
      { label: 'Lean FRO and Mathlib Initiative, joint statement', url: 'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/' },
      { label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/grh/' },
      { label: 'Andrew Sutherland (MIT), checks for number fields', url: 'https://math.mit.edu/~drew/erh/' },
      CLAY_STATEMENT,
    ],
  },
  {
    id: 'birch-swinnerton-dyer',
    name: 'Birch and Swinnerton-Dyer conjecture',
    field: 'numbers',
    question: 'Can you tell how many rational points an elliptic curve has from the behaviour of its L-function at a single point?',
    status: 'lean',
    verdict: 'The main claim, about rank, has a Lean proof; the full formula is open',
    detail:
      'The prize problem asks whether the rank of an elliptic curve, which measures how many rational points it has, equals the order of vanishing of its L-function. OpenAI’s Lean proof says yes for every curve over the rational numbers, and Andrew Sutherland has re-checked it. A stronger form of the conjecture also predicts the leading coefficient exactly.',
    parts: [
      { label: 'Rank equals order of vanishing, analytic rank 0 or 1', status: 'proved' },
      { label: 'Rank equals order of vanishing, every curve over the rationals', status: 'lean' },
      { label: 'Formula for the leading coefficient, every curve', status: 'open' },
    ],
    posed: { year: 1965, note: 'Bryan Birch and Peter Swinnerton-Dyer, in print by 1965' },
    settled: 2026,
    lastChange: { date: '2026-12-19', what: 'Lean proof of the rank statement released' },
    lastChecked: '2026-12-24',
    clay: 'No prize yet. The Institute lists the problem as active.',
    read: { moduleId: 'birch-swinnerton-dyer', slug: 'where-it-stands' },
    sources: [
      { label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/openai-bsd/' },
      OPENAI_HISTORY,
      { label: 'Andrew Wiles, the official problem', url: 'https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf' },
      CLAY_STATEMENT,
    ],
  },
  {
    id: 'navier-stokes',
    name: 'Navier–Stokes problem',
    field: 'analysis',
    question:
      'Can a smooth three-dimensional flow, with a smooth force acting on it or none at all, develop a point of infinite speed?',
    status: 'lean',
    verdict: 'Yes with a smooth force, according to a Lean proof; without one, only claimed',
    detail:
      'The prize goes for proving any one of four statements: A and B say that a flow left alone stays smooth, C and D that a flow under a smooth force can break down. OpenAI’s Lean proof is of C and D. Google DeepMind’s collection of formal problems lists both as solved by it, an outside researcher, Deep Bhattacharjee, has re-run it, and Zhen Lei and Xiao Ren have posted a simpler proof of their own. OpenAI’s written argument differs from the Lean one in places, another preprint finds. Alpöge and Buckmaster claim breakdown with no force, but part of their computation hasn’t been released.',
    parts: [
      { label: 'Flow stays smooth in two dimensions', status: 'proved' },
      { label: 'Breakdown with a smooth force (C and D)', status: 'lean' },
      { label: 'Breakdown with no force (A and B are false)', status: 'claimed' },
    ],
    posed: { year: 1934, note: 'Jean Leray, 1934' },
    settled: 2026,
    lastChange: { date: '2026-11-20', what: 'Breakdown without a force claimed' },
    lastChecked: '2026-12-24',
    clay: 'No prize yet. The Institute lists the problem as active.',
    read: { moduleId: 'navier-stokes', slug: 'the-state-of-the-problem' },
    sources: [
      { label: 'OpenAI, announcement of 8 September 2026', url: 'https://openai.com/index/navier-stokes-solution/' },
      { label: 'Google DeepMind, Formal Conjectures, listing C and D as solved', url: 'https://github.com/google-deepmind/formal-conjectures/blob/main/FormalConjectures/Millennium/NavierStokes.lean' },
      { label: 'Deep Bhattacharjee, outside rebuild of OpenAI’s Lean proof', url: 'https://zenodo.org/records/23286556' },
      { label: 'Lei and Ren, a simplified proof', url: 'https://arxiv.org/abs/2611.41379' },
      { label: 'Bastounis, Circelli and Hansen, the written and Lean proofs compared', url: 'https://arxiv.org/abs/2610.08144' },
      { label: 'Alpöge and Buckmaster, paper and Lean files', url: 'https://github.com/tristanbuckmaster/navier-stokes' },
      { label: 'Charles Fefferman, the official problem', url: 'https://www.claymath.org/wp-content/uploads/2022/06/navierstokes.pdf' },
    ],
  },
  {
    id: 'p-versus-np',
    name: 'P versus NP',
    field: 'computing',
    question: 'If a computer can quickly check a solution to a problem, can it always find one quickly too?',
    status: 'open',
    verdict: 'Still open',
    detail:
      'Two nearby results made news in 2026, both from OpenAI and Anthropic with Lean proofs. One says that a standard hard problem, 3-SAT, can be solved faster than the exponential time hypothesis allows, though still far too slowly to count as “quick”; an outside reader, Totó Busnello, has re-run both proofs. The other says that VP and VNP, algebraic cousins of P and NP, are different; Carlos Toledo, who audits AI-made proofs, has re-checked Anthropic’s version. None of this is refereed yet, and it doesn’t settle this question.',
    posed: { year: 1971, note: 'Stephen Cook, 1971' },
    lastChange: { date: '2026-11-23', what: 'Proofs that VP and VNP differ released; P versus NP itself is unchanged' },
    lastChecked: '2026-12-24',
    clay: 'Unsolved.',
    read: { moduleId: 'p-versus-np', slug: 'the-state-of-play' },
    sources: [
      { label: 'Outside re-runs of the 3-SAT proofs', url: 'https://ethdiscussion.blog/2026/10/30/lean-replications/' },
      { label: 'Carlos Toledo, re-check of Anthropic’s VP and VNP proof', url: 'https://carlostoledo.co/vp-vnp' },
      { label: 'Anthropic, papers and Lean files', url: 'https://github.com/anthropics/formal-math' },
      OPENAI_HISTORY,
      { label: 'Clay Mathematics Institute, problem page', url: 'https://www.claymath.org/millennium/p-vs-np/' },
    ],
  },
  {
    id: 'hodge-conjecture',
    name: 'Hodge conjecture',
    field: 'geometry',
    question: 'On a smooth space cut out by polynomial equations, does every hole of a certain kind come from smaller spaces cut out by polynomials?',
    status: 'open',
    verdict: 'Open in general',
    detail:
      'Eyal Markman’s preprint proves it for abelian varieties of dimension four. OpenAI has a Lean proof for abelian varieties with complex multiplication. We haven’t found an outside re-run of it, but Pol van Hoften and Jack Sempliner have since written their own proof, following OpenAI’s. In October 2026 OpenAI withdrew a separate claim about products of K3 surfaces.',
    parts: [
      { label: 'Dimension at most three', status: 'proved' },
      { label: 'Abelian varieties with complex multiplication', status: 'claimed' },
      { label: 'The general conjecture', status: 'open' },
    ],
    posed: { year: 1950, note: 'William Hodge, 1950' },
    lastChange: { date: '2026-12-09', what: 'Preprint covers more generalized Kummer varieties; the general conjecture is unchanged' },
    lastChecked: '2026-12-24',
    clay: 'Unsolved.',
    read: { moduleId: 'hodge-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Markman, abelian fourfolds', url: 'https://arxiv.org/abs/2502.03415' },
      { label: 'van Hoften and Sempliner, complex multiplication', url: 'https://hexagonmath.org/2610.00259v2' },
      { label: 'Floccari and Fu, generalized Kummer varieties', url: 'https://arxiv.org/abs/2610.31740' },
      { label: 'Floccari and Fu, the remaining dimensions', url: 'https://arxiv.org/abs/2612.14964' },
      OPENAI_HISTORY,
      { label: 'Clay Mathematics Institute, problem page', url: 'https://www.claymath.org/millennium/hodge-conjecture/' },
    ],
  },
  {
    id: 'yang-mills',
    name: 'Yang–Mills existence and mass gap',
    field: 'analysis',
    question: 'Can the quantum theory behind the nuclear forces be built rigorously in four dimensions, and does it give its lightest particle a mass above zero?',
    status: 'open',
    verdict: 'Open: one version of the theory has been built, but the mass gap is untouched',
    detail:
      'OpenAI’s Lean proof constructs a four-dimensional theory for every compact simple gauge group. A group chaired by the physicist David Gross re-checked it and judged that the theory meets the standard axioms. It isn’t shown to be the only one: experts told Quanta that the construction is strong at short distances and says much less at long ones. The prize also needs the mass gap.',
    parts: [
      { label: 'A theory that meets the axioms', status: 'lean' },
      { label: 'That the theory is unique at long distances', status: 'open' },
      { label: 'The mass gap', status: 'open' },
    ],
    posed: { year: 2000, note: 'Stated as a prize problem in 2000; the theory dates from 1954' },
    lastChange: { date: '2026-11-10', what: 'Outside group re-checked and accepted OpenAI’s construction' },
    lastChecked: '2026-12-24',
    clay: 'Unsolved.',
    read: { moduleId: 'yang-mills', slug: 'the-state-of-the-problem' },
    sources: [
      { label: 'Yang–Mills working group, assessment', url: 'https://github.com/yang-mills-group/YM' },
      {
        label: 'Yang–Mills working group, statements',
        url: 'https://www.kitp.ucsb.edu/statement-by-the-yangmills-working-group',
      },
      {
        label: 'Quanta Magazine, 9 December 2026',
        url: 'https://www.quantamagazine.org/ai-comes-for-quantum-field-theory-partially-solving-yang-mills-millennium-problem-20261209',
      },
      { label: 'Clay Mathematics Institute, problem page', url: 'https://www.claymath.org/millennium/yang-mills-the-maths-gap/' },
    ],
  },
  {
    id: 'poincare-conjecture',
    name: 'Poincaré conjecture',
    field: 'geometry',
    question: 'If every loop in a finite three-dimensional space without edges can be shrunk to a point, is the space a three-dimensional sphere?',
    status: 'proved',
    verdict: 'Yes, proved in 2002–03',
    detail:
      'Grigori Perelman proved it with Ricci flow, building on Richard Hamilton’s work. Stephen Smale had settled dimensions five and up in the early 1960s, and Michael Freedman dimension four in 1982, for shape alone. Asking for smoothness as well makes dimension four a separate question, listed below.',
    posed: { year: 1904, note: 'Henri Poincaré, 1904' },
    settled: 2003,
    lastChange: { date: '2010-03-18', what: 'Clay Millennium Prize awarded' },
    lastChecked: '2026-12-24',
    clay:
      'Solved. Awarded to Perelman on 18 March 2010, who declined it. It is the only one of the seven awarded so far.',
    read: { moduleId: 'poincare-conjecture' },
    sources: [
      { label: 'Perelman, first of three preprints', url: 'https://arxiv.org/abs/math/0211159' },
      {
        label: 'Clay Mathematics Institute, prize announcement',
        url: 'https://www.claymath.org/wp-content/uploads/2022/06/Poincare-press-release.pdf',
      },
    ],
  },
  {
    id: 'smooth-poincare-dimension-four',
    name: 'Smooth Poincaré conjecture in dimension four',
    field: 'geometry',
    question: 'Is every smooth four-dimensional space with the shape of a sphere also the same as the ordinary sphere for the purposes of calculus?',
    status: 'lean',
    verdict: 'No, according to two Lean proofs',
    detail:
      'Each proof gives an exotic sphere: it can be matched to the ordinary one, but never smoothly. One is from OpenAI. The other was produced by Levent Alpöge at Anthropic and posted by Ciprian Manolescu. They share no code, and Andrew Sutherland has re-checked both. An OpenAI paper also claims infinitely many exotic spheres, which the Lean proofs don’t cover.',
    posed: { year: 1956, note: 'A separate question since John Milnor found exotic spheres in dimension seven, 1956' },
    settled: 2026,
    lastChange: { date: '2026-12-07', what: 'Second, independent Lean proof posted' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'poincare-conjecture', slug: 'what-remains' },
    sources: [
      { label: 'Andrew Sutherland (MIT), checks of both proofs', url: 'https://math.mit.edu/~drew/exotic4sphere/' },
      { label: 'Second proof, posted by Ciprian Manolescu', url: 'https://github.com/manolesc/ExoticFourSphere' },
      OPENAI_HISTORY,
    ],
  },
  {
    id: 'fermats-last-theorem',
    name: 'Fermat’s Last Theorem',
    field: 'numbers',
    question: 'Can two whole-number cubes, fourth powers or any higher powers add up to another of the same power?',
    status: 'proved',
    verdict: 'No, proved in 1995',
    detail:
      'Andrew Wiles proved that they can’t, with a key step written jointly with Richard Taylor. In September 2026 Anthropic released a complete Lean version, which Kevin Buzzard and Andrew Sutherland have re-checked.',
    posed: { year: 1637, note: 'Pierre de Fermat, about 1637' },
    settled: 1995,
    lastChange: { date: '2026-09-04', what: 'Complete Lean proof announced' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'fermats-last-theorem', slug: 'checked-by-machine' },
    sources: [
      { label: 'Wiles, Annals of Mathematics, 1995', url: 'https://annals.math.princeton.edu/1995/141-3/p01' },
      {
        label: 'Kevin Buzzard on the Lean proof',
        url: 'https://xenaproject.wordpress.com/2026/09/04/flt-anthropic-has-beaten-me-to-it/',
      },
      { label: 'Andrew Sutherland (MIT), checks of the Lean proof', url: 'https://math.mit.edu/~drew/flt/' },
    ],
  },
  {
    id: 'abc-conjecture',
    name: 'abc conjecture',
    field: 'numbers',
    question: 'When two numbers with no common factor add up to a third, must the three have plenty of different prime factors between them?',
    status: 'lean',
    verdict: 'Yes, according to two Lean proofs',
    detail:
      'One is from OpenAI; the other is from Levent Alpöge, an unnamed colleague and Claude. Both came out on the same day, and Andrew Sutherland has re-checked both. They don’t settle the long dispute over Shinichi Mochizuki’s proof, announced in 2012 and published in 2021.',
    posed: { year: 1985, note: 'Joseph Oesterlé and David Masser, 1985' },
    settled: 2026,
    lastChange: { date: '2026-12-12', what: 'Two Lean proofs released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'abc-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Andrew Sutherland (MIT), checks of OpenAI’s proof', url: 'https://math.mit.edu/~drew/abc/' },
      SUTHERLAND_ALPOGE,
    ],
  },
  {
    id: 'beal-conjecture',
    name: 'Beal conjecture',
    field: 'numbers',
    question: 'If A^x + B^y = C^z in positive whole numbers, with every power at least three, must A, B and C share a prime factor?',
    status: 'lean',
    verdict: 'Yes, according to a Lean proof',
    detail:
      'The proof is OpenAI’s, and Andrew Sutherland has re-checked it. Fermat’s Last Theorem follows as a special case.',
    posed: { year: 1993, note: 'Andrew Beal, 1993' },
    settled: 2026,
    lastChange: { date: '2026-12-14', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    prize:
      '$1,000,000, held by the American Mathematical Society, for a proof or counterexample published in a refereed and respected mathematics publication. We found no announcement of an award.',
    read: { moduleId: 'abc-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/beal/' },
      { label: 'American Mathematical Society, Beal Prize', url: 'https://www.ams.org/beal-prize' },
      { label: 'R. Daniel Mauldin, the conjecture and prize', url: 'https://sites.math.unt.edu/~mauldin/beal.html' },
    ],
  },
  {
    id: 'twin-primes',
    name: 'Twin prime conjecture',
    field: 'numbers',
    question: 'Are there infinitely many pairs of primes that differ by two, like 11 and 13?',
    status: 'open',
    verdict: 'Still open',
    detail:
      'Yitang Zhang proved in 2013 that some gap between primes occurs infinitely often, and by 2014 the gap was down to 246 or less. Since August 2026 a run of manuscripts, many of them written with AI, has claimed smaller gaps, down to 156 by 15 December. We haven’t found a full outside check of any of them, and none reaches two.',
    parts: [
      { label: 'Infinitely many gaps of at most 246', status: 'proved' },
      { label: 'Smaller gaps, in several 2026 manuscripts', status: 'claimed' },
      { label: 'Infinitely many gaps of 2', status: 'open' },
    ],
    posed: { year: 1849, note: 'Alphonse de Polignac, 1849, as part of a wider conjecture' },
    lastChange: { date: '2026-08-31', what: 'First of a run of claims below 246; the conjecture itself is unchanged' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'twin-primes', slug: 'where-it-stands' },
    sources: [
      { label: 'Polymath, the bound 246', url: 'https://arxiv.org/abs/1407.4897' },
      { label: 'Stadlmann, the first claim below 246', url: 'https://arxiv.org/abs/2608.31126' },
      { label: 'Jihao Liu, the claim of 156', url: 'https://jihaoliu.org/abs/2612.0029/' },
      { label: 'MathWorld, running list of the claims', url: 'https://mathworld.wolfram.com/BoundedGapsBetweenPrimes.html' },
      { label: 'Zhang, Annals of Mathematics, 2014', url: 'https://doi.org/10.4007/annals.2014.179.3.7' },
    ],
  },
  {
    id: 'goldbach-conjecture',
    name: 'Goldbach’s conjecture',
    field: 'numbers',
    question: 'Is every even number greater than two the sum of two primes?',
    status: 'open',
    verdict: 'Still open',
    detail:
      'It has been checked by computer for every even number up to 4×10^18. Harald Helfgott’s 2013 proof that every odd number above five is a sum of three primes was corrected and expanded over the years, and has been checked in Lean, taking two large computations as given. Two preprints of December 2026 claim that every even number from four up is a prime plus a number with at most two prime factors.',
    parts: [
      { label: 'Odd numbers as sums of three primes', status: 'proved' },
      { label: 'Even numbers as a prime plus at most two primes multiplied', status: 'claimed' },
      { label: 'Even numbers as sums of two primes', status: 'open' },
    ],
    posed: { year: 1742, note: 'Christian Goldbach, in a letter to Leonhard Euler, 1742' },
    lastChange: { date: '2026-12-01', what: 'Preprint on a nearby statement; the conjecture itself is unchanged' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'goldbach-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Oliveira e Silva, computer verification', url: 'https://sweet.ua.pt/tos/goldbach.html' },
      { label: 'Helfgott, three primes', url: 'https://arxiv.org/abs/1312.7748' },
      { label: 'Li and Shen, a prime plus at most two primes multiplied', url: 'https://arxiv.org/abs/2612.02559' },
      { label: 'The “Our Goldbach” project, the same claim', url: 'https://arxiv.org/abs/2612.38135' },
      {
        label: 'Quanta Magazine on the formal check of Helfgott’s proof',
        url: 'https://www.quantamagazine.org/updates/transformation/ais-ability-to-autoformalize-proofs-is-changing-math/',
      },
    ],
  },
  {
    id: 'collatz-conjecture',
    name: 'Collatz conjecture',
    field: 'numbers',
    question: 'If you halve even numbers and send each odd n to 3n + 1, do you always reach 1?',
    status: 'open',
    verdict: 'Still open',
    detail:
      'Every starting number below 2^71 has been checked. Terence Tao proved in 2019 that almost all starting numbers, in a precise sense, reach values almost as low as you like. In 2026 Lech Mazur claimed that a fixed share of all numbers reach 1. Kenny Lau of Axiom Math and then Rahil Banthia gave Lean proofs with explicit, extremely small shares, and the Palomar registry has re-run both. A Lean “disproof” from July 2026 was invalid: it relied on a bug in Lean, since fixed.',
    parts: [
      { label: 'A fixed, extremely small share of numbers reach 1', status: 'lean' },
      { label: 'Every number reaches 1', status: 'open' },
    ],
    posed: { year: 1937, note: 'Lothar Collatz, 1937' },
    lastChange: { date: '2026-12-11', what: 'Larger share of numbers that reach 1 registered; the conjecture itself is unchanged' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'collatz-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Tao, almost all orbits', url: 'https://arxiv.org/abs/1909.03562' },
      { label: 'Lau, an explicit share, after Mazur', url: 'https://hexagonmath.org/2610.00249v2' },
      { label: 'Palomar registry, check of Lau’s proof', url: 'https://palomar-registry.org/entry?id=PALOMAR-2026-10-15-000013&version=1' },
      { label: 'Palomar registry, check of Banthia’s proof', url: 'https://palomar-registry.org/entry?id=PALOMAR-2026-12-11-000043&version=1' },
      { label: 'Barina, computer verification, 2025', url: 'https://doi.org/10.1007/s11227-025-07337-0' },
    ],
  },
  {
    id: 'kakeya-conjecture',
    name: 'Kakeya conjecture',
    field: 'geometry',
    question: 'A set that holds a needle pointing in every direction can have zero volume, but must it still have the full dimension of the space?',
    status: 'lean',
    verdict: 'Yes in two and three dimensions; a Lean proof covers the rest',
    detail:
      'Roy Davies proved it in the plane in 1971. Hong Wang and Joshua Zahl’s proof in three dimensions, from February 2025, is widely accepted. OpenAI’s Lean proof covers every dimension. MathVet, an independent reviewer, has re-run it and judged that it proves what is claimed.',
    parts: [
      { label: 'Dimensions two and three', status: 'proved' },
      { label: 'Dimension four and up', status: 'lean' },
    ],
    posed: { year: 1917, note: 'Sōichi Kakeya’s needle question, 1917; the question about dimension came later' },
    settled: 2026,
    lastChange: { date: '2026-10-26', what: 'Lean proof for every dimension released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'kakeya-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Wang and Zahl, three dimensions', url: 'https://arxiv.org/abs/2502.17655' },
      { label: 'OpenAI, what the Lean proof covers', url: 'https://github.com/openai/math/blob/main/lean/docs/079.md' },
      MATHVET,
    ],
  },
  {
    id: 'four-colour-theorem',
    name: 'Four color theorem',
    field: 'computing',
    question: 'Can every flat map be coloured with four colours so that neighbouring regions always differ?',
    status: 'proved',
    verdict: 'Yes, proved in 1976',
    detail:
      'Kenneth Appel and Wolfgang Haken’s proof was the first famous one to depend on a computer, which worked through a long list of cases. Georges Gonthier had the whole argument checked by the Coq proof assistant in 2005.',
    posed: { year: 1852, note: 'Francis Guthrie, 1852' },
    settled: 1976,
    lastChange: { date: '2005', what: 'Whole proof checked in Coq' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'four-color-theorem', slug: 'computer-assisted-proof' },
    sources: [
      { label: 'Appel and Haken, Every Planar Map Is Four Colorable', url: 'https://doi.org/10.1090/conm/098' },
      { label: 'Gonthier, The Four Colour Theorem: Engineering of a Formal Proof', url: 'https://doi.org/10.1007/978-3-540-87827-8_28' },
    ],
  },
  {
    id: 'skolem-problem',
    name: 'Skolem problem',
    field: 'computing',
    question: 'Is there a method that always decides whether a sequence built like the Fibonacci numbers ever hits zero?',
    status: 'lean',
    verdict: 'Yes, according to a Lean proof',
    detail:
      'The proof is by Levent Alpöge, an unnamed colleague and Claude, and Andrew Sutherland has re-checked it. It gives an explicit limit on how far along the sequence you need to look.',
    parts: [
      { label: 'Each term depends on at most four before it', status: 'proved' },
      { label: 'Any number of earlier terms', status: 'lean' },
    ],
    posed: { year: 1934, note: 'Grew out of a theorem of Thoralf Skolem, 1934' },
    settled: 2026,
    lastChange: { date: '2026-12-12', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'skolem-problem', slug: 'where-it-stands' },
    sources: [SUTHERLAND_ALPOGE, { label: 'Bacik, published results up to order four', url: 'https://arxiv.org/abs/2409.01221' }],
  },
  {
    id: 'jacobian-conjecture',
    name: 'Jacobian conjecture',
    field: 'algebra',
    question: 'If a polynomial map never squashes space at any point, because its Jacobian is a nonzero constant, can it always be undone by another polynomial map?',
    status: 'disproved',
    verdict: 'No in three or more variables; open in two',
    detail:
      'Levent Alpöge, working with Claude, posted a counterexample in three variables. It can be checked by direct calculation, and has been formally verified in Isabelle. It gives counterexamples in every higher dimension too.',
    parts: [
      { label: 'Three or more variables', status: 'disproved' },
      { label: 'Two variables', status: 'open' },
    ],
    posed: { year: 1939, note: 'Ott-Heinrich Keller, 1939; two variables, Ludwig Kraus, 1884' },
    settled: 2026,
    lastChange: { date: '2026-07-19', what: 'Counterexample in three variables posted' },
    lastChecked: '2026-12-24',
    sources: [
      { label: 'Archive of Formal Proofs, the counterexample', url: 'https://isa-afp.org/entries/Jacobian_Counterexample.html' },
      { label: 'Counterexamples in dimensions above two', url: 'https://arxiv.org/abs/2608.00222' },
    ],
  },
  {
    id: 'chromatic-number-of-the-plane',
    name: 'Chromatic number of the plane',
    field: 'computing',
    question: 'How many colors do you need to paint the plane so that no two points one unit apart match?',
    status: 'open',
    verdict: 'Not settled: six or seven, if a Lean proof holds up',
    detail:
      'Seven colors are enough, and Aubrey de Grey showed in 2018 that four are not. OpenAI’s Lean proof says that five are not enough either. MathVet, an independent reviewer, has re-run it and judged that it proves what is claimed.',
    parts: [
      { label: 'Seven colors are enough', status: 'proved' },
      { label: 'Four colors are not enough', status: 'proved' },
      { label: 'Five colors are not enough', status: 'lean' },
      { label: 'Six or seven', status: 'open' },
    ],
    posed: { year: 1950, note: 'Edward Nelson, 1950' },
    lastChange: { date: '2026-10-06', what: 'Lean proof that five colors are not enough released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'coloring-the-plane', slug: 'where-it-stands' },
    sources: [
      { label: 'de Grey, at least five', url: 'https://arxiv.org/abs/1804.02385' },
      { label: 'OpenAI, what the Lean proof covers', url: 'https://github.com/openai/math/blob/main/lean/docs/158.md' },
      MATHVET,
    ],
  },
  {
    id: 'odd-perfect-numbers',
    name: 'Odd perfect numbers',
    field: 'numbers',
    question: 'A perfect number, like 6 = 1 + 2 + 3, is the sum of its smaller divisors; can one be odd?',
    status: 'open',
    verdict: 'Still open',
    detail:
      'Nobody has found one or ruled them out. Pascal Ochem and Michaël Rao proved in 2012 that an odd perfect number must be larger than 10^1500, and say on their website that they have since pushed the calculation to 10^2200.',
    posed: { year: 1638, note: 'Perfect numbers are ancient; René Descartes discussed odd ones in a letter of 1638' },
    lastChange: { date: '2012', what: 'Lower limit of 10^1500 published' },
    lastChecked: '2026-12-24',
    sources: [
      { label: 'Ochem and Rao, Mathematics of Computation, 2012', url: 'https://doi.org/10.1090/S0025-5718-2012-02563-4' },
      { label: 'Pascal Ochem, later calculations', url: 'https://www.lirmm.fr/~ochem/opn/' },
    ],
  },
  {
    id: 'schanuel-conjecture',
    name: 'Schanuel’s conjecture',
    field: 'numbers',
    question: 'Are numbers built from exponentials, like e and π, as free of algebraic relations as they could possibly be?',
    status: 'lean',
    verdict: 'Yes, according to a Lean proof',
    detail:
      'The proof is OpenAI’s, and Andrew Sutherland has re-checked it. If it holds up, no polynomial equation with whole-number coefficients links e and π, so e + π and eπ are both irrational.',
    posed: { year: 1966, note: 'Stephen Schanuel; published by Serge Lang in 1966' },
    settled: 2026,
    lastChange: { date: '2026-12-12', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'skolem-problem', slug: 'skolem-meets-schanuel' },
    sources: [{ label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/schanuel/' }, OPENAI_HISTORY],
  },
  {
    id: 'matrix-multiplication-exponent',
    name: 'Exponent of matrix multiplication',
    field: 'computing',
    question: 'How fast can two n × n matrices be multiplied: what is the exponent ω for which about n^ω steps suffice?',
    status: 'lean',
    verdict: 'Exactly 9/4, according to Lean proofs',
    detail:
      'OpenAI’s proof that ω ≤ 9/4 (October 2026) has been re-run by MathVet and proved again by four outside groups. Its proof that ω ≥ 9/4 (November 2026) has one outside check, by Carlos Toledo; its Lean development covers programs without division and leaves the explicit gate count unformalized. Neither is refereed; the refereed bounds are 2 ≤ ω ≤ 2.371339.',
    parts: [
      { label: 'ω ≤ 9/4', status: 'lean' },
      { label: 'ω ≥ 9/4', status: 'lean' },
    ],
    posed: { year: 1969, note: 'Volker Strassen, 1969' },
    settled: 2026,
    lastChange: { date: '2026-11-24', what: 'Lean proof that ω is at least 9/4 released' },
    lastChecked: '2026-12-25',
    read: { moduleId: 'fast-multiplication', slug: 'where-it-stands' },
    sources: [
      { label: 'Strassen, Gaussian elimination is not optimal, 1969', url: 'https://doi.org/10.1007/BF02165411' },
      { label: 'OpenAI, ω ≤ 9/4', url: 'https://github.com/openai/math/blob/main/preprints/Matrix-Multiplication-Nine-Fourths-October-2-2026/paper.pdf' },
      { label: 'MathVet, re-run of the upper bound', url: 'https://github.com/mathvet/mathvet/blob/main/reviews/openai-math/fidelity-table.csv' },
      { label: 'Amanov, van den Berg and Zuiddam, an outside proof', url: 'https://arxiv.org/abs/2610.30054' },
      { label: 'OpenAI, the exponent is 9/4', url: 'https://github.com/openai/math/blob/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf' },
      { label: 'OpenAI, what the Lean proof covers', url: 'https://github.com/openai/math/blob/main/lean/docs/379.md' },
      { label: 'Carlos Toledo, re-check of the lower bound', url: 'https://carlostoledo.co/omega/' },
    ],
  },
  {
    id: 'unique-games-conjecture',
    name: 'Unique games conjecture',
    field: 'computing',
    question: 'Is it hard even to approximate the best answer to a certain simple kind of constraint puzzle?',
    status: 'lean',
    verdict: 'Yes, according to a Lean proof',
    detail:
      'If so, the best known approximation methods for several standard problems, such as splitting a network in two, can’t be improved unless P = NP. The proof is OpenAI’s. MathVet, an independent reviewer, has re-run it and judged that it proves what is claimed.',
    posed: { year: 2002, note: 'Subhash Khot, 2002' },
    settled: 2026,
    lastChange: { date: '2026-10-06', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'p-versus-np', slug: 'hardness-of-approximation' },
    sources: [
      { label: 'Khot, the conjecture, 2002', url: 'https://doi.org/10.1145/509907.510017' },
      { label: 'OpenAI, what the Lean proof covers', url: 'https://github.com/openai/math/blob/main/lean/docs/102.md' },
      MATHVET,
    ],
  },
  {
    id: 'kepler-conjecture',
    name: 'Kepler conjecture',
    field: 'geometry',
    question: 'Is the greengrocer’s pyramid the densest way to stack equal spheres?',
    status: 'proved',
    verdict: 'Yes, proved in 1998',
    detail:
      'Thomas Hales’s proof relied on long computer calculations, and a formal proof was completed in 2014. Maryna Viazovska solved dimension 8 in 2016, and dimension 24 with colleagues days later.',
    parts: [
      { label: 'Three dimensions', status: 'proved' },
      { label: 'Dimensions 8 and 24', status: 'proved' },
      { label: 'Most other dimensions', status: 'open' },
    ],
    posed: { year: 1611, note: 'Johannes Kepler, 1611' },
    settled: 1998,
    lastChange: { date: '2026-03', what: 'Proofs in dimensions 8 and 24 fully checked in Lean' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'sphere-packing', slug: 'keplers-conjecture' },
    sources: [
      { label: 'Hales, Annals of Mathematics, 2005', url: 'https://annals.math.princeton.edu/2005/162-3/p01' },
      { label: 'Hales and others, the formal proof', url: 'https://doi.org/10.1017/fmp.2017.1' },
      { label: 'Viazovska, dimension 8', url: 'https://annals.math.princeton.edu/2017/185-3/p07' },
      { label: 'EPFL, the Lean check of dimensions 8 and 24', url: 'https://actu.epfl.ch/news/prof-viazovska-s-proofs-of-sphere-packing-formaliz/' },
      { label: 'Cohn and others, dimension 24', url: 'https://annals.math.princeton.edu/2017/185-3/p08' },
    ],
  },
];

/** Newest first. The page shows the current year in full and folds the rest away. */
export const TIMELINE: readonly TimelineEvent[] = [
  {
    date: '2026-12-23',
    problems: ['riemann-hypothesis', 'birch-swinnerton-dyer'],
    text: 'The Clay Mathematics Institute calls the Riemann announcement “a moment of enormous historic significance” and the Birch and Swinnerton-Dyer release “an event of comparable importance”. It announces no prize.',
    source: CLAY_STATEMENT,
  },
  {
    date: '2026-12-19',
    problems: ['birch-swinnerton-dyer'],
    text: 'OpenAI releases a Lean proof that rank equals order of vanishing for every elliptic curve over the rationals.',
    source: { label: 'Independent checks', url: 'https://math.mit.edu/~drew/openai-bsd/' },
  },
  {
    date: '2026-12-14',
    problems: ['beal-conjecture', 'fermats-last-theorem'],
    text: 'OpenAI releases a Lean proof of the Beal conjecture, which also gives a second Lean proof of Fermat’s Last Theorem.',
    source: { label: 'Independent checks', url: 'https://math.mit.edu/~drew/beal/' },
  },
  {
    date: '2026-12-12',
    problems: ['abc-conjecture', 'schanuel-conjecture', 'riemann-hypothesis'],
    text: 'OpenAI releases Lean proofs of the abc conjecture, Schanuel’s conjecture and the Riemann hypothesis for the zeta functions of all number fields.',
    source: OPENAI_HISTORY,
  },
  {
    date: '2026-12-12',
    problems: ['abc-conjecture', 'skolem-problem'],
    text: 'Alpöge, an unnamed colleague and Claude release the Lean proofs behind statements announced on 7 December, including the abc conjecture and the Skolem problem.',
    source: SUTHERLAND_ALPOGE,
  },
  {
    date: '2026-12-11',
    problems: ['collatz-conjecture'],
    text: 'The Palomar registry accepts Rahil Banthia’s Lean proof that a larger, still extremely small, share of numbers reach 1 under the Collatz rule.',
    source: { label: 'Registry entry', url: 'https://palomar-registry.org/entry?id=PALOMAR-2026-12-11-000043&version=1' },
  },
  {
    date: '2026-12-09',
    problems: ['hodge-conjecture'],
    text: 'Salvatore Floccari and Lie Fu post a preprint proving the Hodge conjecture for the generalized Kummer varieties their earlier one left out, those of dimension not divisible by four.',
    source: { label: 'Preprint', url: 'https://arxiv.org/abs/2612.14964' },
  },
  {
    date: '2026-12-07',
    problems: ['smooth-poincare-dimension-four'],
    text: 'A second Lean proof that exotic four-dimensional spheres exist is posted. It shares no code with the first.',
    source: { label: 'Proof', url: 'https://github.com/manolesc/ExoticFourSphere' },
  },
  {
    date: '2026-12-04',
    problems: ['smooth-poincare-dimension-four'],
    text: 'OpenAI releases a Lean proof that the smooth Poincaré conjecture fails in dimension four.',
    source: { label: 'Independent checks', url: 'https://math.mit.edu/~drew/exotic4sphere/' },
  },
  {
    date: '2026-12-01',
    problems: ['goldbach-conjecture'],
    text: 'Nero Ziyu Li and Zihao Shen claim that every even number from four up is a prime plus a number with at most two prime factors.',
    source: { label: 'Preprint', url: 'https://arxiv.org/abs/2612.02559' },
  },
  {
    date: '2026-11-24',
    problems: ['matrix-multiplication-exponent'],
    text: 'OpenAI releases a Lean proof that the exponent of matrix multiplication is at least 9/4, matching its October upper bound, so that ω = 9/4.',
    source: { label: 'Independent check', url: 'https://carlostoledo.co/omega/' },
  },
  {
    date: '2026-11-23',
    problems: ['p-versus-np'],
    text: 'Anthropic and OpenAI each release a proof that VP and VNP, algebraic cousins of P and NP, are different. P versus NP stays open.',
    source: { label: 'OpenAI’s record', url: 'https://github.com/openai/math/blob/main/history.md' },
  },
  {
    date: '2026-11-23',
    problems: ['hodge-conjecture'],
    text: 'Salvatore Floccari and Lie Fu complete a preprint proving the Hodge conjecture for one more family of spaces, the generalized Kummer varieties of dimension divisible by four.',
    source: { label: 'Preprint', url: 'https://arxiv.org/abs/2610.31740' },
  },
  {
    date: '2026-11-20',
    problems: ['riemann-hypothesis'],
    text: 'Levent Alpöge, working with Claude, releases a Lean proof of the Riemann hypothesis. The groups that maintain Lean and its mathematics library certify it the next day.',
    source: { label: 'Independent checks', url: 'https://math.mit.edu/~drew/grh/' },
  },
  {
    date: '2026-11-20',
    problems: ['navier-stokes'],
    text: 'Alpöge and Tristan Buckmaster claim that a smooth flow can break down with no force acting on it.',
    source: { label: 'Paper and files', url: 'https://github.com/tristanbuckmaster/navier-stokes' },
  },
  {
    date: '2026-11-10',
    problems: ['yang-mills'],
    text: 'A group chaired by David Gross accepts OpenAI’s construction of a quantum Yang–Mills theory. It isn’t shown to be unique, and the mass gap is untouched.',
    source: { label: 'Assessment', url: 'https://github.com/yang-mills-group/YM' },
  },
  {
    date: '2026-10-26',
    problems: ['yang-mills', 'kakeya-conjecture'],
    text: 'OpenAI announces Lean proofs that a quantum Yang–Mills theory exists and that the Kakeya conjecture holds in every dimension.',
    source: {
      label: 'Announcement',
      url: 'https://openai.com/index/building-scientific-understanding-with-academic-communities/',
    },
  },
  {
    date: '2026-10-26',
    problems: ['p-versus-np'],
    text: 'OpenAI and Anthropic each release a proof that 3-SAT can be solved faster than the exponential time hypothesis allows. P versus NP stays open.',
    source: { label: 'Review group', url: 'https://ethdiscussion.blog/' },
  },
  {
    date: '2026-10-14',
    problems: ['collatz-conjecture'],
    text: 'Kenny Lau of Axiom Math posts a Lean proof that an explicit share of all numbers reach 1 under the Collatz rule, building on a September manuscript by Lech Mazur.',
    source: { label: 'Lean files', url: 'https://github.com/AxiomMath/CollatzPositiveDensity' },
  },
  {
    date: '2026-10-06',
    problems: ['unique-games-conjecture', 'chromatic-number-of-the-plane'],
    text: 'OpenAI releases Lean proofs of the unique games conjecture and that five colors are not enough for the plane.',
    source: OPENAI_HISTORY,
  },
  {
    date: '2026-09-08',
    problems: ['navier-stokes'],
    text: 'OpenAI releases a Lean proof that a fluid pushed by a smooth force can break down.',
    source: { label: 'Announcement', url: 'https://openai.com/index/navier-stokes-solution/' },
  },
  {
    date: '2026-09-04',
    problems: ['fermats-last-theorem'],
    text: 'A complete Lean proof of Fermat’s Last Theorem, from Anthropic, is made public.',
    source: {
      label: 'Kevin Buzzard',
      url: 'https://xenaproject.wordpress.com/2026/09/04/flt-anthropic-has-beaten-me-to-it/',
    },
  },
  {
    date: '2026-08-31',
    problems: ['twin-primes'],
    text: 'Julia Stadlmann posts a preprint lowering the known gap between primes from 246 to 240. Others soon claim smaller figures, down to 156 by 15 December.',
    source: { label: 'Preprint', url: 'https://arxiv.org/abs/2608.31126' },
  },
  {
    date: '2026-07-19',
    problems: ['jacobian-conjecture'],
    text: 'Levent Alpöge, working with Claude, posts a counterexample to the Jacobian conjecture in three variables.',
    source: { label: 'Account by Shuhong Gao', url: 'https://arxiv.org/abs/2608.00222' },
  },
  {
    date: '2026-03',
    problems: ['kepler-conjecture'],
    text: 'Viazovska’s sphere packing proofs in dimensions 8 and 24 are fully checked in Lean.',
    source: { label: 'EPFL', url: 'https://actu.epfl.ch/news/prof-viazovska-s-proofs-of-sphere-packing-formaliz/' },
  },
  {
    date: '2025-02-24',
    problems: ['kakeya-conjecture'],
    text: 'Hong Wang and Joshua Zahl post a proof of the Kakeya conjecture in three dimensions.',
    source: { label: 'Paper', url: 'https://arxiv.org/abs/2502.17655' },
  },
  {
    date: '2018-04',
    problems: ['chromatic-number-of-the-plane'],
    text: 'Aubrey de Grey shows that four colors are not enough for the plane.',
    source: { label: 'Paper', url: 'https://arxiv.org/abs/1804.02385' },
  },
  {
    date: '2016-03',
    problems: ['kepler-conjecture'],
    text: 'Maryna Viazovska finds the densest sphere packing in dimension 8. Dimension 24 follows within days.',
    source: { label: 'Paper', url: 'https://arxiv.org/abs/1603.04246' },
  },
  {
    date: '2013',
    problems: ['twin-primes', 'goldbach-conjecture'],
    text: 'Yitang Zhang proves that some gap between primes occurs infinitely often. Harald Helfgott proves that every odd number above five is a sum of three primes.',
    source: { label: 'Zhang’s paper', url: 'https://doi.org/10.4007/annals.2014.179.3.7' },
  },
  {
    date: '2012',
    problems: ['odd-perfect-numbers'],
    text: 'Pascal Ochem and Michaël Rao prove that an odd perfect number must be larger than 10^1500.',
    source: { label: 'Paper', url: 'https://doi.org/10.1090/S0025-5718-2012-02563-4' },
  },
  {
    date: '2010-03-18',
    problems: ['poincare-conjecture'],
    text: 'The Clay Mathematics Institute awards its first Millennium Prize, to Grigori Perelman. He declines it.',
    source: {
      label: 'Announcement',
      url: 'https://www.claymath.org/wp-content/uploads/2022/06/Poincare-press-release.pdf',
    },
  },
  {
    date: '2005',
    problems: ['four-colour-theorem'],
    text: 'Georges Gonthier has the whole proof of the four colour theorem checked by the Coq proof assistant.',
    source: { label: 'Paper', url: 'https://doi.org/10.1007/978-3-540-87827-8_28' },
  },
  {
    date: '2002-11',
    problems: ['poincare-conjecture'],
    text: 'Perelman posts the first of three papers proving the Poincaré conjecture.',
    source: { label: 'Paper', url: 'https://arxiv.org/abs/math/0211159' },
  },
  {
    date: '2000-05-24',
    problems: [
      'riemann-hypothesis',
      'birch-swinnerton-dyer',
      'navier-stokes',
      'p-versus-np',
      'hodge-conjecture',
      'yang-mills',
      'poincare-conjecture',
    ],
    text: 'The Clay Mathematics Institute announces the seven Millennium Prize Problems in Paris, with $1 million for each.',
    source: CLAY_PROBLEMS,
  },
  {
    date: '1998',
    problems: ['kepler-conjecture'],
    text: 'Thomas Hales announces a proof of the Kepler conjecture. It is published in 2005.',
    source: { label: 'Paper', url: 'https://annals.math.princeton.edu/2005/162-3/p01' },
  },
  {
    date: '1995-05',
    problems: ['fermats-last-theorem'],
    text: 'Andrew Wiles’s proof of Fermat’s Last Theorem is published.',
    source: { label: 'Paper', url: 'https://annals.math.princeton.edu/1995/141-3/p01' },
  },
  {
    date: '1976',
    problems: ['four-colour-theorem'],
    text: 'Kenneth Appel and Wolfgang Haken prove the four colour theorem with the help of a computer.',
    source: { label: 'Full account, 1989', url: 'https://doi.org/10.1090/conm/098' },
  },
];
