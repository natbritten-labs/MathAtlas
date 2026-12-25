/**
 * Proof Assistants module configuration.
 *
 * How a computer checks a proof, and why you should or should not believe it. The library in lib/proof-assistants/ is a
 * small working proof assistant: a parser, an elaborator, moves, a prover, a kernel and a second kernel written another
 * way. It is a teaching system and not Lean. Facts that will date are in lib/proof-assistants/facts.ts.
 */
import type { LessonInfo } from './lesson-navigation';

export const PROOF_ASSISTANTS_PAGES: LessonInfo[] = [
  { slug: 'what-is-a-formal-proof', title: 'What Is a Formal Proof?', shortTitle: 'Formal Proofs', description: 'Write a small proof and have it checked as you type, unfold one line into everything the checker sees, and meet the systems that came before Lean', demoCount: 3 },
  { slug: 'propositions-as-types', title: 'Propositions as Types', shortTitle: 'Types', description: 'Fit typed pieces together until one of them is a proof, count the members of a statement, and read one tree as a proof and as a program', demoCount: 3 },
  { slug: 'functions-that-prove', title: 'Functions That Prove', shortTitle: 'Programs', description: 'Run a proof step by step on real input, see an axiom bring it to a halt, and list every program of a given type', demoCount: 3 },
  { slug: 'for-all-and-exists', title: 'For All and There Exists', shortTitle: 'Quantifiers', description: 'Feed numbers to a proof and take the evidence out, put a length into a type, and swap two quantifiers on a grid', demoCount: 3 },
  { slug: 'equality', title: 'Equality', shortTitle: 'Equality', description: 'Find out what is equal by computing alone, carry one expression to another law by law, and prove that two numbers differ', demoCount: 3 },
  { slug: 'numbers-from-nothing', title: 'Numbers from Nothing', shortTitle: 'New Types', description: 'Pick constructors and watch a type grow, invent arithmetic from two lines, and read the induction rule of a type you typed in', demoCount: 3 },
  { slug: 'induction-is-recursion', title: 'Induction Is Recursion', shortTitle: 'Induction', description: 'Unroll a proof by induction for any number, rescue one that gets stuck by proving more, and look for a measure that always goes down', demoCount: 3 },
  { slug: 'tactics', title: 'Proving by Moves', shortTitle: 'Moves', description: 'Prove statements about logic and numbers move by move while the proof is written beside you, and see how much one short move stands for', demoCount: 3 },
  { slug: 'the-kernel', title: 'The Kernel', shortTitle: 'Kernel', description: 'See the rules of a real checker light up beside its code, damage proofs at random, and meet Milner’s idea of a door only theorems pass', demoCount: 3 },
  { slug: 'trying-to-cheat', title: 'Trying to Cheat', shortTitle: 'Cheating', description: 'Seven ways to fool a kernel into a false proof. Switch off one safeguard at a time, run Girard’s paradox, and trace what a theorem rests on', demoCount: 3 },
  { slug: 'when-the-checker-was-wrong', title: 'When the Checker Was Wrong', shortTitle: 'Checker Bugs', description: 'Play two flawed checkers against each other, see when a second one helps, read the public bug lists, and hunt for a fault with random proofs', demoCount: 4 },
  { slug: 'did-you-prove-the-right-thing', title: 'Did You Prove the Right Thing?', shortTitle: 'Statements', description: 'Audit formal versions of famous theorems, change what “prime” means and see whether anything notices, and divide by zero', demoCount: 3 },
  { slug: 'the-library', title: 'The Library', shortTitle: 'Mathlib', description: 'Explore the 8,791 files of Mathlib as a map, see what famous theorems stand on, and check the whole library with any number of workers', demoCount: 3 },
  { slug: 'machines-that-find-proofs', title: 'Machines That Find Proofs', shortTitle: 'Provers', description: 'Watch a prover search, teach it habits from solved examples, and reward it for the wrong thing', demoCount: 3 },
  { slug: 'a-million-lines', title: 'A Million Lines', shortTitle: 'Huge Proofs', description: 'What was checked in the giant proofs of 2026 and what was not, how to judge an answer without reading it, and what names are for', demoCount: 3 },
  { slug: 'trusting-a-proof', title: 'Trusting a Proof', shortTitle: 'Trust', description: 'Turn evidence into an honest label, see what is left to believe, and ask who checks the checker', demoCount: 3 },
];
