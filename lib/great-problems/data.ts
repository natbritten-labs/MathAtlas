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
  label: 'MathVet, independent re-runs of the Lean proofs',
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
      'Levent Alpöge, working with Claude, released a Lean proof that several outside teams have re-checked. No refereed paper has appeared yet. A later Lean proof from OpenAI covers the zeta functions of all number fields; the “grand” version, for every automorphic L-function, is open.',
    posed: { year: 1859, note: 'Bernhard Riemann, 1859' },
    settled: 2026,
    lastChange: { date: '2026-11-20', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    clay: 'No solution recognised yet. The Institute lists the problem as active and has called the proof “a moment of enormous historic significance”.',
    read: { moduleId: 'riemann-hypothesis', slug: 'the-state-of-play' },
    sources: [
      { label: 'Levent Alpöge, announcement', url: 'https://alpo.ge/remark.pdf' },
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
    verdict: 'The rank part has a Lean proof; the full formula is open',
    detail:
      'OpenAI’s Lean proof shows that the rank of every elliptic curve over the rational numbers equals the order of vanishing of its L-function, and that the Tate–Shafarevich group is finite. The refereed theorems cover curves of analytic rank 0 and 1. The exact formula for the leading coefficient is still open in general.',
    parts: [
      { label: 'Rank equals order of vanishing, analytic rank 0 or 1', status: 'proved' },
      { label: 'Rank equals order of vanishing, every curve over the rationals', status: 'lean' },
      { label: 'Formula for the leading coefficient, every curve', status: 'open' },
    ],
    posed: { year: 1965, note: 'Bryan Birch and Peter Swinnerton-Dyer, in print by 1965' },
    settled: 2026,
    lastChange: { date: '2026-12-19', what: 'Lean proof of the rank statement released' },
    lastChecked: '2026-12-24',
    clay: 'No solution recognised yet. The Institute lists the problem as active.',
    read: { moduleId: 'birch-swinnerton-dyer', slug: 'where-it-stands' },
    sources: [
      { label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/openai-bsd/' },
      OPENAI_HISTORY,
      { label: 'Clay Mathematics Institute, problem page', url: 'https://www.claymath.org/millennium/birch-and-swinnerton-dyer-conjecture/' },
      CLAY_STATEMENT,
    ],
  },
  {
    id: 'navier-stokes',
    name: 'Navier–Stokes problem',
    field: 'analysis',
    question: 'Can a smoothly flowing fluid in three dimensions, obeying the standard equations, develop a point of infinite speed?',
    status: 'claimed',
    verdict: 'Claimed: yes, it can',
    detail:
      'Two separate claims say that smooth flows can break down. OpenAI’s, from September 2026, pushes the fluid with a smooth force, which the prize rules allow; its Lean proof has been rebuilt by an outside reader, and a preprint reports that the written argument and the Lean one differ at a step. Alpöge and Buckmaster’s, from November, needs no force. In two dimensions, smooth flow never breaks down, and that is a theorem.',
    parts: [
      { label: 'Flow stays smooth in two dimensions', status: 'proved' },
      { label: 'Breakdown in three dimensions, with a smooth force', status: 'lean' },
      { label: 'Breakdown in three dimensions, with no force', status: 'claimed' },
    ],
    posed: { year: 1934, note: 'Jean Leray, 1934' },
    lastChange: { date: '2026-11-20', what: 'Breakdown without a force claimed' },
    lastChecked: '2026-12-24',
    clay: 'No solution recognised yet. The Institute lists the problem as active.',
    read: { moduleId: 'navier-stokes', slug: 'the-state-of-the-problem' },
    sources: [
      { label: 'OpenAI, announcement of 8 September 2026', url: 'https://openai.com/index/navier-stokes-solution/' },
      { label: 'Outside rebuild of OpenAI’s Lean proof', url: 'https://zenodo.org/records/23286556' },
      { label: 'Preprint comparing the written and Lean proofs', url: 'https://arxiv.org/abs/2610.08144' },
      { label: 'Alpöge and Buckmaster, paper and Lean files', url: 'https://github.com/tristanbuckmaster/navier-stokes' },
      { label: 'Clay Mathematics Institute, problem page', url: 'https://www.claymath.org/millennium/navier-stokes-equation/' },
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
      'In October 2026 OpenAI and Anthropic each released Lean proofs that a standard hard problem, 3-SAT, can be solved faster than the exponential time hypothesis allows. An independent review is under way. Even if the proofs stand, the new methods are far slower than “quick” in the sense of P, so they don’t settle this question.',
    posed: { year: 1971, note: 'Stephen Cook, 1971' },
    lastChange: { date: '2026-10-26', what: 'Faster 3-SAT algorithms claimed; P versus NP itself is unchanged' },
    lastChecked: '2026-12-24',
    clay: 'Unsolved.',
    read: { moduleId: 'p-versus-np', slug: 'the-state-of-play' },
    sources: [
      { label: 'Review group’s site on the 3-SAT claims', url: 'https://ethdiscussion.blog/' },
      { label: 'Anthropic, 3-SAT paper and Lean files', url: 'https://github.com/anthropics/formal-math/tree/main/eth' },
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
      'It is known in dimension three and below, and Eyal Markman’s preprint proves it for abelian varieties of dimension four. OpenAI claims it for abelian varieties with complex multiplication, with a Lean proof that we haven’t found an outside check of. OpenAI withdrew a second claim, about products of K3 surfaces, in October 2026.',
    parts: [
      { label: 'Dimension at most three', status: 'proved' },
      { label: 'Abelian varieties with complex multiplication', status: 'claimed' },
      { label: 'The general conjecture', status: 'open' },
    ],
    posed: { year: 1950, note: 'William Hodge, 1950' },
    lastChange: { date: '2026-11-23', what: 'New preprint on further special cases; the general conjecture is unchanged' },
    lastChecked: '2026-12-24',
    clay: 'Unsolved.',
    read: { moduleId: 'hodge-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Markman, abelian fourfolds', url: 'https://arxiv.org/abs/2502.03415' },
      { label: 'Floccari and Fu, generalized Kummer varieties', url: 'https://arxiv.org/abs/2610.31740' },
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
    verdict: 'Half: existence has a Lean proof, the mass gap is open',
    detail:
      'OpenAI’s Lean construction gives a four-dimensional quantum Yang–Mills theory for every compact simple gauge group. A group of physicists and mathematicians chaired by David Gross judged it to be a proof, and said that earlier work deserved more credit. It doesn’t show that the theory is unique, and says nothing about the mass gap. The prize needs both halves.',
    parts: [
      { label: 'Existence of the theory', status: 'lean' },
      { label: 'The mass gap', status: 'open' },
    ],
    posed: { year: 2000, note: 'Stated as a prize problem in 2000; the theory dates from 1954' },
    lastChange: { date: '2026-11-10', what: 'Outside group judged the existence construction to be a proof' },
    lastChecked: '2026-12-24',
    clay: 'Unsolved.',
    read: { moduleId: 'yang-mills', slug: 'the-state-of-the-problem' },
    sources: [
      { label: 'Yang–Mills working group, assessment', url: 'https://github.com/yang-mills-group/YM' },
      {
        label: 'Yang–Mills working group, statements',
        url: 'https://www.kitp.ucsb.edu/statement-by-the-yangmills-working-group',
      },
      OPENAI_HISTORY,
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
      'Grigori Perelman proved it with Ricci flow, building on Richard Hamilton’s work. Stephen Smale had settled dimensions five and up in the early 1960s and Michael Freedman dimension four in 1982, in both cases up to continuous deformation. The smooth version in dimension four is a separate question, listed below.',
    posed: { year: 1904, note: 'Henri Poincaré, 1904' },
    settled: 2003,
    lastChange: { date: '2010-03-18', what: 'Clay Millennium Prize awarded' },
    lastChecked: '2026-12-24',
    clay: 'Solved. The prize was awarded to Perelman on 18 March 2010, and he declined it. It is the only one of the seven awarded so far.',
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
      'Both proofs give an exotic four-dimensional sphere: the same shape as the ordinary one, but with no smooth match between them. One is from OpenAI; the other was produced by Levent Alpöge at Anthropic and posted by Ciprian Manolescu. They share no code, and Andrew Sutherland has re-checked both. How many exotic spheres there are is not known.',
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
      'Andrew Wiles proved that they can’t, with a key step written jointly with Richard Taylor. In September 2026 Anthropic released a complete Lean version of the proof, which has been re-checked by others.',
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
      'OpenAI and a group of Alpöge, an unnamed colleague and Claude released separate Lean proofs on the same day, and Andrew Sutherland has re-checked both. Shinichi Mochizuki’s proof, announced in 2012 and published in 2021, remains disputed; the December proofs don’t settle whether his argument works.',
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
      'OpenAI’s Lean proof has been re-checked by Andrew Sutherland. Fermat’s Last Theorem follows from the result as a special case, which gives it a second Lean proof.',
    posed: { year: 1993, note: 'Andrew Beal, 1993' },
    settled: 2026,
    lastChange: { date: '2026-12-14', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    prize:
      'The Beal Prize is $1,000,000, held by the American Mathematical Society, for a proof or a counterexample published in a refereed and respected mathematics publication. We found no announcement of an award.',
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
      'It is proved that infinitely many pairs of primes differ by at most 246, after Yitang Zhang’s breakthrough of 2013. Several claims from the second half of 2026 lower the figure, the lowest to 176, and none of them has been refereed. None reaches two.',
    parts: [
      { label: 'Infinitely many gaps of at most 246', status: 'proved' },
      { label: 'Infinitely many gaps of at most 176', status: 'claimed' },
      { label: 'Infinitely many gaps of 2', status: 'open' },
    ],
    posed: { year: 1849, note: 'Alphonse de Polignac, 1849, as part of a wider conjecture' },
    lastChange: { date: '2026-12-02', what: 'Gap of 176 claimed; the conjecture itself is unchanged' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'twin-primes', slug: 'where-it-stands' },
    sources: [
      { label: 'Polymath, the bound 246', url: 'https://arxiv.org/abs/1407.4897' },
      { label: 'Song and Yue, the claimed bound 176', url: 'https://arxiv.org/abs/2612.03693' },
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
      'It has been checked by computer for every even number up to 4×10^18. The weaker statement, that every odd number above five is the sum of three primes, was proved by Harald Helfgott in 2013 and has since been formally verified. A December 2026 preprint claims that every even number from four up is a prime plus a number with at most two prime factors.',
    parts: [
      { label: 'Odd numbers as sums of three primes', status: 'proved' },
      { label: 'Even numbers as a prime plus a product of at most two primes, without exception', status: 'claimed' },
      { label: 'Even numbers as sums of two primes', status: 'open' },
    ],
    posed: { year: 1742, note: 'Christian Goldbach, in a letter to Leonhard Euler, 1742' },
    lastChange: { date: '2026-12-01', what: 'Preprint on a prime plus a product of at most two primes; the conjecture is unchanged' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'goldbach-conjecture' },
    sources: [
      { label: 'Oliveira e Silva, computer verification', url: 'https://sweet.ua.pt/tos/goldbach.html' },
      { label: 'Helfgott, three primes', url: 'https://arxiv.org/abs/1312.7748' },
      { label: 'December 2026 preprint', url: 'https://arxiv.org/abs/2612.02559' },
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
      'Every starting number below 2^71 has been checked. Terence Tao proved in 2019 that almost all starting numbers, in a precise sense, reach values almost as low as you like. An October 2026 claim says that a positive share of all numbers reach 1. A Lean “disproof” that circulated in July 2026 was invalid: it relied on a bug in Lean.',
    posed: { year: 1937, note: 'Lothar Collatz, 1937' },
    lastChange: { date: '2026-10-14', what: 'Claim that a positive share of numbers reach 1; the conjecture is unchanged' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'collatz-conjecture', slug: 'where-it-stands' },
    sources: [
      { label: 'Tao, almost all orbits', url: 'https://arxiv.org/abs/1909.03562' },
      { label: 'Lau and Axiom, the positive share claim', url: 'https://github.com/AxiomMath/CollatzPositiveDensity' },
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
      'Roy Davies proved it in the plane in 1971. Hong Wang and Joshua Zahl’s proof in three dimensions, from February 2025, is widely accepted. OpenAI’s Lean proof of October 2026 covers every dimension, and MathVet, an independent project, has re-run it.',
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
    name: 'Four colour theorem',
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
      'The published theorems cover sequences in which each term depends on at most four before it. The Lean proof by Alpöge, an unnamed colleague and Claude covers every length, with an explicit limit on how far you need to look, and Andrew Sutherland has re-checked it.',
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
      'Levent Alpöge posted a counterexample in three variables on 19 July 2026, found by Claude. It can be checked by direct calculation, and has been formally verified in Isabelle. Counterexamples in every higher dimension follow. The case of two variables is still open.',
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
    question: 'How many colours do you need to paint the plane so that no two points one unit apart match?',
    status: 'open',
    verdict: 'Not yet: six or seven',
    detail:
      'Seven colours are enough. Aubrey de Grey showed in 2018 that four are not, and OpenAI’s Lean proof, re-run by MathVet, says that five are not either. Whether the answer is six or seven is open.',
    parts: [
      { label: 'Seven colours are enough', status: 'proved' },
      { label: 'Four colours are not enough', status: 'proved' },
      { label: 'Five colours are not enough', status: 'lean' },
      { label: 'Six or seven', status: 'open' },
    ],
    posed: { year: 1950, note: 'Edward Nelson, 1950' },
    lastChange: { date: '2026-10-06', what: 'Lean proof that five colours are not enough released' },
    lastChecked: '2026-12-24',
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
      'OpenAI’s Lean proof has been re-checked by Andrew Sutherland. One consequence is that no polynomial equation with whole-number coefficients links e and π, so e + π and eπ are both irrational.',
    posed: { year: 1966, note: 'Stephen Schanuel; published by Serge Lang in 1966' },
    settled: 2026,
    lastChange: { date: '2026-12-12', what: 'Lean proof released' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'skolem-problem', slug: 'skolem-meets-schanuel' },
    sources: [{ label: 'Andrew Sutherland (MIT), checks of the proof', url: 'https://math.mit.edu/~drew/schanuel/' }, OPENAI_HISTORY],
  },
  {
    id: 'unique-games-conjecture',
    name: 'Unique games conjecture',
    field: 'computing',
    question: 'Is it hard even to approximate the best answer to a certain simple kind of constraint puzzle?',
    status: 'lean',
    verdict: 'Yes, according to a Lean proof',
    detail:
      'If it holds, the best known approximation methods for several standard problems, such as splitting a network in two, can’t be improved unless P = NP. OpenAI’s Lean proof has been re-run by MathVet.',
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
      'Thomas Hales’s proof relied on long computer calculations, and a formal proof was completed in 2014. The best packings are also known in dimensions 8 and 24, through work begun by Maryna Viazovska in 2016. In most other dimensions the question is open.',
    parts: [
      { label: 'Three dimensions', status: 'proved' },
      { label: 'Dimensions 8 and 24', status: 'proved' },
      { label: 'Most other dimensions', status: 'open' },
    ],
    posed: { year: 1611, note: 'Johannes Kepler, 1611' },
    settled: 1998,
    lastChange: { date: '2017', what: 'Formal proof published' },
    lastChecked: '2026-12-24',
    read: { moduleId: 'sphere-packing', slug: 'keplers-conjecture' },
    sources: [
      { label: 'Hales, Annals of Mathematics, 2005', url: 'https://annals.math.princeton.edu/2005/162-3/p01' },
      { label: 'Hales and others, the formal proof', url: 'https://doi.org/10.1017/fmp.2017.1' },
      { label: 'Viazovska, dimension 8', url: 'https://annals.math.princeton.edu/2017/185-3/p07' },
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
    date: '2026-12-02',
    problems: ['twin-primes'],
    text: 'A preprint claims that infinitely many pairs of primes differ by at most 176. The refereed figure is 246.',
    source: { label: 'Preprint', url: 'https://arxiv.org/abs/2612.03693' },
  },
  {
    date: '2026-11-20',
    problems: ['riemann-hypothesis'],
    text: 'Levent Alpöge, working with Claude, releases a Lean proof of the Riemann hypothesis. Outside checks finish over the following days.',
    source: { label: 'Independent checks', url: 'https://math.mit.edu/~drew/grh/' },
  },
  {
    date: '2026-11-20',
    problems: ['navier-stokes'],
    text: 'Alpöge and Tristan Buckmaster claim that a smooth fluid can break down with no force acting on it.',
    source: { label: 'Paper and files', url: 'https://github.com/tristanbuckmaster/navier-stokes' },
  },
  {
    date: '2026-11-10',
    problems: ['yang-mills'],
    text: 'A group chaired by David Gross judges OpenAI’s construction of quantum Yang–Mills theory to be a proof. The mass gap is untouched.',
    source: { label: 'Assessment', url: 'https://github.com/yang-mills-group/YM' },
  },
  {
    date: '2026-10-26',
    problems: ['yang-mills', 'kakeya-conjecture'],
    text: 'OpenAI releases Lean proofs of the existence half of the Yang–Mills problem and of the Kakeya conjecture in every dimension.',
    source: OPENAI_HISTORY,
  },
  {
    date: '2026-10-26',
    problems: ['p-versus-np'],
    text: 'OpenAI and Anthropic claim faster algorithms for 3-SAT than the exponential time hypothesis allows. P versus NP stays open.',
    source: { label: 'Review group', url: 'https://ethdiscussion.blog/' },
  },
  {
    date: '2026-10-06',
    problems: ['unique-games-conjecture', 'chromatic-number-of-the-plane'],
    text: 'OpenAI releases Lean proofs of the unique games conjecture and that five colours are not enough for the plane.',
    source: OPENAI_HISTORY,
  },
  {
    date: '2026-09-08',
    problems: ['navier-stokes'],
    text: 'OpenAI claims that a fluid pushed by a smooth force can break down.',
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
    date: '2026-07-19',
    problems: ['jacobian-conjecture'],
    text: 'Levent Alpöge posts a counterexample to the Jacobian conjecture in three variables, found by Claude.',
    source: { label: 'Formal check', url: 'https://isa-afp.org/entries/Jacobian_Counterexample.html' },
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
    text: 'Aubrey de Grey shows that four colours are not enough for the plane.',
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
    date: '2010-03-18',
    problems: ['poincare-conjecture'],
    text: 'The Clay Mathematics Institute awards its first Millennium Prize, to Grigori Perelman. He declines it.',
    source: {
      label: 'Announcement',
      url: 'https://www.claymath.org/wp-content/uploads/2022/06/Poincare-press-release.pdf',
    },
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
