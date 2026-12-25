/** The rule behind this site's status labels, and what each check leaves to be believed. */
import type { ProblemStatus } from '@/lib/great-problems/data';

export interface Evidence {
  released: 'nothing' | 'paper' | 'lean';
  shows: 'yes' | 'no';
  /** Who outside the work ran the Lean check again. */
  rerun: 'nobody' | 'anonymous' | 'named';
  /** Whether that person compared the formal statement with the claim. */
  compared: boolean;
  /** Refereed, or accepted by mathematicians in another way. */
  accepted: boolean;
}
export function labelFor(e: Evidence): { status: ProblemStatus; why: string } {
  if (e.released === 'nothing') return { status: 'open', why: 'There is nothing to check yet. An announcement alone changes no label.' };
  if (e.accepted) return e.shows === 'yes' ? { status: 'proved', why: 'Mathematicians have read the argument and accept it. That is the oldest test, and still the last one.' } : { status: 'disproved', why: 'The counterexample has been confirmed.' };
  if (e.released === 'paper') return { status: 'claimed', why: 'There is an argument, and the people who can judge it have not finished.' };
  if (e.rerun === 'named' && e.compared) return { status: 'lean', why: 'A named outsider ran the check again and compared the statement with the claim. The label says so, and also that no referee has reported.' };
  return {
    status: 'claimed',
    why: e.rerun === 'named' ? 'The files pass for a named outsider. But nobody outside has said that the formal statement is the one that was claimed.'
      : e.rerun === 'anonymous' ? 'Somebody ran the check again and did not say who they are. We cannot tell whether they had a part in the work, so it does not count here.'
        : 'So far we have only the authors’ word that the files pass and say the right thing.',
  };
}

export type Route = 'paper' | 'lean';
export interface Action {
  id: string;
  route: Route;
  label: string;
}
export const ACTIONS: readonly Action[] = [
  { id: 'referee', route: 'paper', label: 'Have it refereed' },
  { id: 'seminar', route: 'paper', label: 'Spend a year on it with colleagues' },
  { id: 'cited', route: 'paper', label: 'Read the papers it cites' },
  { id: 'rebuild', route: 'lean', label: 'Build it on your own machine' },
  { id: 'axioms', route: 'lean', label: 'Print the axioms' },
  { id: 'second', route: 'lean', label: 'Run an independent kernel' },
  { id: 'verified', route: 'lean', label: 'Run a kernel that is proved correct' },
  { id: 'question', route: 'lean', label: 'Compare it with a question file' },
  { id: 'read', route: 'lean', label: 'Read the statement and its definitions' },
];
export interface Belief {
  id: string;
  route: Route;
  text: string;
  /** The actions that settle it. Any one is enough. Without any, it stays whatever you do. */
  by: readonly string[];
  then: string;
}
export const BELIEFS: readonly Belief[] = [
  { id: 'steps', route: 'paper', text: 'Every step follows, including those marked “clearly”.', by: ['seminar', 'referee'], then: 'Somebody with nothing to gain went through the steps.' },
  { id: 'cited', route: 'paper', text: 'The results it quotes are right, and are quoted correctly.', by: ['cited'], then: 'You looked them up. They quote others in turn.' },
  { id: 'care', route: 'paper', text: 'The people who read it were awake that day.', by: [], then: '' },
  { id: 'report', route: 'lean', text: 'The files pass, as the authors say.', by: ['rebuild'], then: 'You saw it yourself.' },
  { id: 'hidden', route: 'lean', text: 'Nothing was assumed in passing.', by: ['axioms'], then: 'The list has the three standard axioms and no others.' },
  { id: 'kernel', route: 'lean', text: 'The kernel has no mistake that this proof makes use of.', by: ['second', 'verified'], then: 'The same mistake would have to be in both, or a second one would have to fit.' },
  { id: 'same', route: 'lean', text: 'The theorem in the files is the one in the headline.', by: ['question', 'read'], then: 'The final statement and its definitions were looked at.' },
  { id: 'means', route: 'lean', text: 'The formal statement says what people mean by it.', by: ['read'], then: 'You read it. This is the part that only a person can do.' },
  { id: 'rules', route: 'lean', text: 'The rules of type theory, with the three axioms, do not contradict themselves.', by: [], then: '' },
  { id: 'machine', route: 'lean', text: 'Computers do not make the same slip twice in your favor.', by: [], then: '' },
];

export interface Vouching {
  can: boolean | 'worthless';
  why: string;
}
/** Can a system with `m` floors of universes prove that one with `n` floors is free of contradiction? */
export function vouch(m: number, n: number, broken: boolean): Vouching {
  if (broken) return { can: 'worthless', why: 'If the system on top has a contradiction in it, it proves everything, and so it proves this too. A proof of consistency is worth no more than the system it was made in.' };
  if (m > n) return { can: true, why: `With ${m} ${m === 1 ? 'floor' : 'floors'} one can build a model of the system with ${n}, a small world in which all its rules hold. A system that holds in some world has no contradiction.` };
  return { can: false, why: m === n ? 'This is Gödel’s second theorem. A system of this kind that has no contradiction cannot prove that it has none.' : 'It cannot vouch for itself, so it certainly cannot vouch for a stronger system that contains it.' };
}
