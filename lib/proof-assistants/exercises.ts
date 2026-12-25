/** Goals for the proof board, with one solution each. The prover learns from some of the same solutions. */
export interface Exercise {
  id: string;
  title: string;
  goal: string;
  lemmas?: string[];
  solution: string[];
  hint: string;
}
export const LOGIC_GOALS: readonly Exercise[] = [
  { id: 'swap', title: 'And, the other way round', goal: '∀ p q : Prop, p ∧ q → q ∧ p', solution: ['intro p q h', 'cases h with a b', 'constructor', 'exact b', 'exact a'], hint: 'Bring everything in, take the “and” apart, then build the new one.' },
  { id: 'chain', title: 'One step after another', goal: '∀ p q r : Prop, (p → q) → (q → r) → p → r', solution: ['intro p q r f g x', 'apply g', 'apply f', 'exact x'], hint: 'Work backwards from r. Which fact ends in r?' },
  { id: 'orswap', title: 'Either order', goal: '∀ p q : Prop, p ∨ q → q ∨ p', solution: ['intro p q h', 'cases h with a b', 'right', 'exact a', 'left', 'exact b'], hint: 'Taking an “or” apart leaves two goals, one for each case.' },
  { id: 'contra', title: 'Backwards with nots', goal: '∀ p q : Prop, (p → q) → ¬q → ¬p', solution: ['intro p q f n x', 'apply n', 'apply f', 'exact x'], hint: '¬p means “p leads to False”, so you can bring in p as well.' },
  { id: 'nn', title: 'Not not maybe', goal: '∀ p : Prop, ¬¬(p ∨ ¬p)', solution: ['intro p h', 'apply h', 'right', 'intro x', 'apply h', 'left', 'exact x'], hint: 'You may use the same fact twice. Claim “not p” first, and change your mind when you are handed a p.' },
  { id: 'dist', title: 'Sharing out', goal: '∀ p q r : Prop, p ∧ (q ∨ r) → (p ∧ q) ∨ (p ∧ r)', solution: ['intro p q r h', 'cases h with a b', 'cases b with c d', 'left', 'constructor', 'exact a', 'exact c', 'right', 'constructor', 'exact a', 'exact d'], hint: 'Do not choose left or right until you know which of q and r you have.' },
  { id: 'exall', title: 'Nobody and somebody', goal: '∀ P : Nat → Prop, (∃ n : Nat, P n) → ¬(∀ n : Nat, ¬P n)', solution: ['intro P h f', 'cases h with n x', 'apply f', 'exact x'], hint: 'Take the “there exists” apart to get the number it is about.' },
];
export const NUMBER_GOALS: readonly Exercise[] = [
  { id: 'zero', title: 'Zero in front', goal: '∀ n : Nat, 0 + n = n', solution: ['intro n', 'induction n', 'rfl', 'compute', 'rw [ih]'], hint: 'n + 0 is n by definition. 0 + n is not, so it needs induction.' },
  { id: 'succ', title: 'Moving a one', goal: '∀ m n : Nat, Nat.succ m + n = Nat.succ (m + n)', solution: ['intro m n', 'induction n', 'rfl', 'compute', 'rw [ih]'], hint: 'Addition was defined by its second number, so do induction on that one.' },
  { id: 'comm', title: 'Any order', goal: '∀ m n : Nat, m + n = n + m', lemmas: ['zero_add', 'succ_add'], solution: ['intro m n', 'induction n', 'rw [zero_add]', 'rfl', 'compute', 'rw [ih]', 'rw [succ_add]'], hint: 'The two lemmas on offer are exactly the two gaps you will meet.' },
  { id: 'even', title: 'Doubles', goal: '∀ n : Nat, ∃ m : Nat, m = n + n', solution: ['intro n', 'exists n + n', 'rfl'], hint: 'Name the number first, then prove that it works. Type a move if no button says what you want.' },
  { id: 'cancel', title: 'Take one off', goal: '∀ m n : Nat, m + 1 = n + 1 → m = n', lemmas: ['succ_injective'], solution: ['intro m n h', 'apply succ_injective', 'exact h'], hint: 'm + 1 computes to the successor of m, so the lemma fits.' },
  { id: 'nofix', title: 'No number follows itself', goal: '∀ n : Nat, n ≠ Nat.succ n', lemmas: ['zero_ne_succ', 'succ_injective'], solution: ['intro n', 'induction n', 'apply zero_ne_succ', 'intro h', 'apply ih', 'apply succ_injective', 'exact h'], hint: 'Induction. In the second case, strip one successor from each side.' },
  { id: 'assoc', title: 'Brackets do not matter', goal: '∀ a b c : Nat, a + b + c = a + (b + c)', solution: ['intro a b c', 'induction c', 'rfl', 'compute', 'rw [ih]'], hint: 'Induction on the last number.' },
  { id: 'zeromul', title: 'Zero times', goal: '∀ n : Nat, 0 * n = 0', solution: ['intro n', 'induction n', 'rfl', 'compute', 'exact ih'], hint: 'Induction, then compute.' },
];

/** What the prover may reach for, whatever the goal. Most of it is no use most of the time. */
export const TOOLBOX: readonly string[] = ['zero_add', 'succ_add', 'add_comm', 'add_assoc', 'zero_mul', 'mul_one', 'mul_add', 'succ_injective', 'zero_ne_succ', 'symm', 'False.elim'];
