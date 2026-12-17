/**
 * Theory of Computation Module Configuration
 *
 * What can a machine compute at all? Every machine in the module runs live in lib/computation/:
 * finite automata with the subset construction and minimisation, regular expressions both ways,
 * grammars with CYK parsing, pushdown automata, single- and multi-tape Turing machines, counter
 * machines, the lambda calculus and SKI combinators, universal machines, the halting problem's
 * diagonal, Post correspondence and other undecidable puzzles, busy beavers, cellular automata and
 * tag systems, LZ77 as a bound on Kolmogorov complexity, and oracles beyond Turing machines.
 */
import type { LessonInfo } from './lesson-navigation';

export const THEORY_OF_COMPUTATION_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-computation',
    title: 'What Is Computation?',
    shortTitle: 'What Is Computation?',
    description:
      'Hilbert and Ackermann asked for a mechanical method to decide any statement of logic. Run a turnstile, add by table lookup and step a Turing machine by hand, and see why Turing and Church needed a precise definition before they could say no',
    demoCount: 3,
  },
  {
    slug: 'finite-automata',
    title: 'Finite Automata',
    shortTitle: 'Finite Automata',
    description:
      'Build a machine with finitely many states by tapping, feed it strings and watch the state light up. Divisibility machines, and minimisation with the merged states highlighted',
    demoCount: 3,
  },
  {
    slug: 'nondeterminism',
    title: 'Nondeterminism',
    shortTitle: 'Nondeterminism',
    description:
      'Run a machine that can be in many states at once, turn it into an ordinary one by the subset construction, and measure the 2ⁿ blow-up for “the n-th symbol from the end is 1”',
    demoCount: 3,
  },
  {
    slug: 'regular-expressions',
    title: 'Regular Expressions',
    shortTitle: 'Regular Expressions',
    description:
      'Kleene’s theorem both ways: type a regular expression and see its Thompson automaton and minimal DFA, then eliminate states to turn a machine back into an expression. And where the regexes in real software go beyond regular',
    demoCount: 3,
  },
  {
    slug: 'the-limits-of-finite-memory',
    title: 'The Limits of Finite Memory',
    shortTitle: 'Finite Memory',
    description:
      'Myhill–Nerode’s distinguishing suffixes found live, the pumping lemma as a game against your own machine, and aⁿbⁿ defeating every finite automaton up to a size',
    demoCount: 3,
  },
  {
    slug: 'grammars-and-stacks',
    title: 'Grammars and Stacks',
    shortTitle: 'Grammars and Stacks',
    description:
      'Type a grammar, derive its strings and parse with CYK. Two parse trees for one expression, a pushdown automaton with its stack animated, and the Chomsky hierarchy as a map of machines',
    demoCount: 3,
  },
  {
    slug: 'turing-machines',
    title: 'Turing Machines',
    shortTitle: 'Turing Machines',
    description:
      'A tape, a head and a table of rules. Step through binary increment, palindromes, addition and copying, edit the rules yourself, and measure what a second tape saves',
    demoCount: 3,
  },
  {
    slug: 'the-church-turing-thesis',
    title: 'The Church–Turing Thesis',
    shortTitle: 'Church–Turing',
    description:
      'One function computed by a Turing machine, a register machine, Minsky’s two-counter machine, μ-recursion and a lambda term. Every reasonable model computes the same functions, and the thesis says that is all there is',
    demoCount: 3,
  },
  {
    slug: 'lambda-calculus',
    title: 'The Lambda Calculus',
    shortTitle: 'Lambda Calculus',
    description:
      'Type terms and watch β-reduction step by step: Church numerals and booleans, the Y combinator producing recursion, a term with no normal form, two evaluation orders, and everything again in S and K',
    demoCount: 3,
  },
  {
    slug: 'universal-machines',
    title: 'Universal Machines',
    shortTitle: 'Universal Machines',
    description:
      'Machines are data. Encode a machine as a number, run it on a universal machine that reads its description from the tape, and meet the smallest universal machines known',
    demoCount: 3,
  },
  {
    slug: 'the-halting-problem',
    title: 'The Halting Problem',
    shortTitle: 'Halting Problem',
    description:
      'Propose a halting checker and watch the page build the program that defeats it, along the diagonal. Programs that print themselves, and Kleene’s recursion theorem',
    demoCount: 3,
  },
  {
    slug: 'reductions-and-rices-theorem',
    title: 'Reductions and Rice’s Theorem',
    shortTitle: 'Rice’s Theorem',
    description:
      'Turn the halting problem into other questions, see why every non-trivial question about what a program does is undecidable, and enumerate a semi-decidable set live',
    demoCount: 3,
  },
  {
    slug: 'undecidable-puzzles',
    title: 'Undecidable Puzzles',
    shortTitle: 'Undecidable Puzzles',
    description:
      'Undecidability far from computers: Post’s correspondence dominoes with a search that finds or gives up, Wang tiles, Hilbert’s tenth problem, the word problem for groups and mortal matrices',
    demoCount: 4,
  },
  {
    slug: 'the-busy-beaver',
    title: 'The Busy Beaver',
    shortTitle: 'Busy Beaver',
    description:
      'Enumerate and run every two- and three-state machine, find the champions, run BB(5)’s 47,176,870 steps, and see why the busy beaver outgrows every computable function and escapes ZFC',
    demoCount: 3,
  },
  {
    slug: 'tiny-universal-systems',
    title: 'Tiny Universal Systems',
    shortTitle: 'Tiny Universal Systems',
    description:
      'All 256 elementary cellular automata, Rule 110 and its gliders, tag systems and cyclic tag systems, and the accidental Turing-completeness of a card game',
    demoCount: 3,
  },
  {
    slug: 'kolmogorov-complexity',
    title: 'Kolmogorov Complexity',
    shortTitle: 'Kolmogorov Complexity',
    description:
      'The length of the shortest program that prints a string. Compression as an upper bound, why most strings are incompressible, why no program can compute it, and Chaitin’s Ω',
    demoCount: 3,
  },
  {
    slug: 'beyond-turing-machines',
    title: 'Beyond Turing Machines',
    shortTitle: 'Beyond Turing',
    description:
      'Oracle machines and Turing degrees, the arithmetical hierarchy with real questions placed on it, Post’s problem, hypercomputation, and what physics allows',
    demoCount: 3,
  },
];
