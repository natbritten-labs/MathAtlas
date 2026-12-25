/** Ways to try to fool the kernel. Each is stopped by one rule, and goes through if that rule is switched off. */
import type { Rules } from './kernel';

export interface Cheat {
  id: string;
  title: string;
  /** What the cheat tries, in a sentence. */
  idea: string;
  source: string;
  /** The rule that stops it. Without one, nothing is broken and the trick is only reported. */
  guard?: keyof Rules;
  caught: string;
  through: string;
}
/** Hurkens' short form of Girard's paradox (1995), written out in this module's language. */
export const HURKENS = `inductive Empty : Type
def Pow (S : Type) : Type := S → Type
def U : Type := ∀ X : Type, (Pow (Pow X) → X) → Pow (Pow X)
def tau (t : Pow (Pow U)) : U :=
  fun X f p => t (fun x => p (f (x X f)))
def sigma (s : U) : Pow (Pow U) := s U tau
def Delta : Pow U := fun y =>
  (∀ p : Pow U, sigma y p → p (tau (sigma y))) → Empty
def Omega : U := tau (fun p => ∀ x : U, sigma x p → p x)
def loop : Empty :=
  (fun (t : ∀ p : Pow U, (∀ x : U, sigma x p → p x) → p Omega) =>
    t Delta
      (fun x a b => b Delta a (fun (p : Pow U) => b (fun (y : U) => p (tau (sigma y)))))
      (fun (p : Pow U) => t (fun (y : U) => p (tau (sigma y)))))
  (fun p a => a Omega (fun (x : U) => a (tau (sigma x))))
theorem oops : 0 = 1 := match loop with`;

export const CHEATS: readonly Cheat[] = [
  {
    id: 'circle', title: 'Assume what you want to prove', guard: 'order',
    idea: 'The proof of 0 = 1 is … the proof of 0 = 1.',
    source: 'theorem oops : 0 = 1 := oops',
    caught: 'A name can be used only after its own definition has been accepted, so a proof cannot lean on itself.',
    through: 'With that rule gone, every statement proves itself.',
  },
  {
    id: 'endless', title: 'Compute forever', guard: 'order',
    idea: 'Let f n be one more than f n. No number is like that, but the definition says so.',
    source: `def f (n : Nat) : Nat := Nat.succ (f n)
theorem never (n : Nat) : n ≠ Nat.succ n := by
  induction n
  exact zero_ne_succ 0
  intro h
  exact ih (succ_injective h)
theorem oops : 0 = 1 := False.elim (never (f 0) Eq.refl)`,
    caught: 'It is the same rule as for a circular proof. In this kernel a definition cannot call itself. Recursion has to go through a recursor, and a recursor always stops.',
    through: 'The kernel now believes that f 0 = f 0 + 1. No number equals its own successor, and from that contradiction anything follows, 0 = 1 included.',
  },
  {
    id: 'eats-itself', title: 'A type that eats itself', guard: 'positivity',
    idea: 'Build a type from the functions that refute it.',
    source: `inductive Liar : Type
  | mk : (Liar → False) → Liar
def refute (x : Liar) : False := match x with | mk f => f x
theorem oops : 0 = 1 := False.elim (refute (Liar.mk refute))`,
    caught: 'Liar stands to the left of an arrow in its own ingredients. The kernel lets a type use itself only as something already built.',
    through: 'A Liar contains a proof that there are no Liars. Applied to itself, it proves False. This is the liar paradox as a data type.',
  },
  {
    id: 'type-in-type', title: 'The type of all types', guard: 'universes',
    idea: 'Let Type be a member of itself, and rebuild a paradox about well-ordered sets.',
    source: HURKENS,
    caught: 'Pow S would live in Type 1, one floor above Type. Each universe is a member of the next one, and none is a member of itself.',
    through: 'With Type inside Type, sixteen lines give a member of a type that has none. Jean-Yves Girard found the paradox in 1972, and this short form is due to Antonius Hurkens (1995).',
  },
  {
    id: 'peek', title: 'Look inside a proof', guard: 'elimination',
    idea: 'A proof of “A or B” says which one holds. Use it to make a number.',
    source: `def which (h : 0 = 0 ∨ 1 = 1) : Nat :=
  match h with | inl a => 0 | inr b => 1`,
    caught: 'In this kernel, as in Lean’s, a proof of “or” may be taken apart only to prove something else, never to produce data.',
    through: 'Nothing false follows here at once. But Lean treats all proofs of the same statement as equal. There, this function would make 0 equal to 1.',
  },
  {
    id: 'axiom', title: 'Just assume it',
    idea: 'Declare the statement to be an axiom.',
    source: `axiom wishful : 0 = 1
theorem oops : 0 = 1 := wishful`,
    caught: '',
    through: 'Nothing is wrong with the proof, and no rule is broken. An axiom may say anything. What protects you is the list of assumptions: read it.',
  },
  {
    id: 'sorry', title: 'Say sorry',
    idea: 'Leave out the difficult step, far from the headline.',
    source: `theorem hard_step (n : Nat) : n + 1 = n := sorry
theorem oops : 0 = 1 := symm (hard_step 0)`,
    caught: '',
    through: 'The word sorry marks a step still to be proved. It counts as an assumption, and the mark spreads to everything that uses it.',
  },
];
