/**
 * Proof Techniques Module Configuration
 *
 * How to prove things, with every technique practised on problems the reader works by hand in the
 * demos. The library in lib/proofs/ does the mathematics live: conjectures tested until they break,
 * truth tables and negations, algebra checked symbolically and on random values, descents,
 * factorisations, induction checks, tilings, pigeonhole labels, bijections, invariants, Ramsey
 * searches, diagonal constructions and a small proof checker.
 */
import type { LessonInfo } from './lesson-navigation';

export const PROOF_TECHNIQUES_PAGES: LessonInfo[] = [
  {
    slug: 'what-is-a-proof',
    title: 'What Is a Proof?',
    shortTitle: 'What Is a Proof?',
    description:
      'Patterns that hold for thousands of cases and then fail: Euler’s prime-generating polynomial, Fermat numbers, points on a circle, and the Pólya conjecture computed live to its first counterexample',
    demoCount: 3,
  },
  {
    slug: 'statements-and-quantifiers',
    title: 'Statements and Quantifiers',
    shortTitle: 'Statements',
    description:
      'Truth tables built by clicking, the converse, contrapositive and negation of a statement you compose, pushing ¬ through ∀ and ∃, and an ε–N game against the computer',
    demoCount: 4,
  },
  {
    slug: 'direct-proof',
    title: 'Direct Proof',
    shortTitle: 'Direct',
    description:
      'Assume, unfold the definitions, compute: parity and divisibility as algebra you can check, a proof builder whose every step is checked, and whether an identity really is one',
    demoCount: 3,
  },
  {
    slug: 'proof-by-contrapositive',
    title: 'Proof by Contrapositive',
    shortTitle: 'Contrapositive',
    description:
      'When “not Q implies not P” is the easier road: the four related statements tested on examples, and the contrapositive found live',
    demoCount: 3,
  },
  {
    slug: 'proof-by-contradiction',
    title: 'Proof by Contradiction',
    shortTitle: 'Contradiction',
    description:
      'The irrationality of √2 and of √n run as a descent on your own fraction, Euclid’s primes factored live, and how contradiction differs from contrapositive',
    demoCount: 3,
  },
  {
    slug: 'proof-by-cases',
    title: 'Proof by Cases',
    shortTitle: 'Cases',
    description: 'Splitting a claim into cases, squares modulo small numbers over every residue, and the step from checking cases by hand to checking them by computer',
    demoCount: 3,
  },
  {
    slug: 'mathematical-induction',
    title: 'Mathematical Induction',
    shortTitle: 'Induction',
    description: 'The base case and the inductive step checked on your own statement, sums and inequalities, and the broken step in “all horses are the same colour”',
    demoCount: 3,
  },
  {
    slug: 'strong-induction',
    title: 'Strong and Structural Induction',
    shortTitle: 'Strong Induction',
    description: 'Zeckendorf representations computed for any number, L-tromino tilings built by the recursive proof, and induction on trees and bracket strings',
    demoCount: 3,
  },
  {
    slug: 'well-ordering-principle',
    title: 'The Well-Ordering Principle',
    shortTitle: 'Well-Ordering',
    description: 'Minimal counterexamples, Fermat’s infinite descent, and why Euclid’s algorithm and other processes must stop',
    demoCount: 3,
  },
  {
    slug: 'pigeonhole-principle',
    title: 'The Pigeonhole Principle',
    shortTitle: 'Pigeonhole',
    description:
      'The basic and generalised principle, Erdős–Szekeres labels computed on your own sequence, equal-sum subsets among your numbers, and Dirichlet’s approximation theorem',
    demoCount: 4,
  },
  {
    slug: 'counting-two-ways',
    title: 'Counting Two Ways',
    shortTitle: 'Counting Two Ways',
    description: 'Double counting and bijective proofs: the handshake lemma on a graph you draw, Pascal’s identities, and Catalan objects matched one to one',
    demoCount: 3,
  },
  {
    slug: 'invariants',
    title: 'Invariants and Monovariants',
    shortTitle: 'Invariants',
    description: 'The 15-puzzle’s parity, dominoes on boards you cut, Hofstadter’s MU puzzle, and processes that must terminate',
    demoCount: 4,
  },
  {
    slug: 'existence-proofs',
    title: 'Existence Proofs',
    shortTitle: 'Existence',
    description: 'Constructive and non-constructive proofs, R(3, 3) = 6 checked on colourings you make, and Erdős’s random colourings',
    demoCount: 3,
  },
  {
    slug: 'diagonal-arguments',
    title: 'Diagonal Arguments',
    shortTitle: 'Diagonals',
    description: 'Cantor’s diagonal on a list you edit, Russell’s paradox, and Turing’s halting problem as one argument in three forms',
    demoCount: 3,
  },
  {
    slug: 'when-proofs-go-wrong',
    title: 'When Proofs Go Wrong',
    shortTitle: 'Broken Proofs',
    description:
      'Stepping through false proofs to find the broken line: hidden division by zero, squaring that adds solutions, the missing-square puzzle, and Kempe’s 1879 four-colour argument',
    demoCount: 4,
  },
  {
    slug: 'proofs-and-computers',
    title: 'Proofs and Computers',
    shortTitle: 'Computers',
    description: 'A tactic proof checker and a SAT solver running in your browser, and computer-assisted proofs, proof assistants and AI results from the Four Colour Theorem to 2026, dated and sourced',
    demoCount: 3,
  },
];
