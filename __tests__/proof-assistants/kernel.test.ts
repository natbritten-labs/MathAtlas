import { describe, expect, it } from 'vitest';
import { arithmeticKernel, basicKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { print } from '@/lib/proof-assistants/print';
import { SecondKernel } from '@/lib/proof-assistants/second-kernel';
import { app, cnst } from '@/lib/proof-assistants/term';
import type { Rules } from '@/lib/proof-assistants/kernel';

const run = (src: string, rules?: Partial<Rules>) => {
  const r = checkFile(src, arithmeticKernel(), rules);
  if (r.syntax) throw new Error(r.syntax.message);
  return r.lines;
};
const last = (src: string, rules?: Partial<Rules>) => run(src, rules).at(-1)!;

describe('the library', () => {
  it('is accepted by the kernel and assumes nothing', () => {
    expect(basicKernel().env.size).toBeGreaterThan(30);
    expect(last('theorem t (m n : Nat) : m + n = n + m := add_comm m n').assumes).toEqual([]);
  });
});

describe('proofs that should pass', () => {
  it.each([
    'theorem t (p q : Prop) (h : p ∧ q) : q ∧ p := And.intro (And.right h) (And.left h)',
    'theorem t (p q : Prop) (h : p ∨ q) : q ∨ p := match h with | inl a => Or.inr a | inr b => Or.inl b',
    'theorem t : 2 + 2 = 4 := Eq.refl',
    'theorem t : 12 * 12 = 144 := Eq.refl',
    'theorem t : ∀ n : Nat, ∃ m : Nat, m = n + n := fun n => Exists.intro (n + n) Eq.refl',
    'theorem t (p q r : Prop) (f : p → q) (g : q → r) : p → r := fun x => g (f x)',
    'theorem t (p : Prop) (h : p) : ¬¬p := fun n => n h',
    'theorem t : 0 ≠ 1 := zero_ne_succ 0',
    'theorem t (p q : Prop) : p ∧ q → q ∧ p := by\n  intro h\n  cases h with a b\n  constructor\n  exact b\n  exact a',
    'theorem t (p q : Prop) (h : p ∨ q) : q ∨ p := by\n  cases h with a b\n  right\n  assumption\n  left\n  assumption',
    'theorem t (a b c : Nat) : a + b + c = c + b + a := by\n  rw [add_comm (a + b) c]\n  rw [add_comm a b]\n  rw [← add_assoc]',
    'theorem t (n : Nat) : 0 + n = n := by\n  induction n with k hk\n  rfl\n  compute\n  rw [hk]',
    'theorem t (P : Nat → Prop) (h : ∀ n : Nat, P n) : ∃ n : Nat, P n := by\n  exists 3\n  exact h 3',
    'theorem t (p q : Prop) (a : p) (b : q) : p ∧ q := by\n  apply And.intro\n  exact a\n  exact b',
    'inductive List (A : Type) | nil : List A | cons : A → List A → List A\ndef len {A : Type} (l : List A) : Nat := match l with | nil => 0 | cons a t ih => ih + 1\ntheorem t : len (List.cons 4 (List.cons 7 List.nil)) = 2 := Eq.refl',
    'inductive Vec (A : Type) : Nat → Type | nil : Vec A 0 | cons : ∀ {n : Nat}, A → Vec A n → Vec A (n + 1)\ndef v : Vec Nat 2 := Vec.cons 1 (Vec.cons 2 Vec.nil)',
    'theorem t (m n : Nat) (h : m = n) : n = m := by\n  rw [h]',
    'theorem t (p q : Prop) (h : p → q) (n : ¬q) : ¬p := by\n  intro x\n  apply n\n  apply h\n  exact x',
  ])('%s', (src) => {
    for (const l of run(src)) expect(l.message ?? 'ok', src).toBe('ok');
  });
});

describe('proofs that should fail', () => {
  it.each([
    ['theorem t : 2 + 2 = 5 := Eq.refl', 'elaborator'],
    ['theorem t (p q : Prop) (h : p ∨ q) : p := match h with | inl a => a | inr b => b', 'elaborator'],
    ['theorem oops : False := oops', 'kernel'],
    ['def f (n : Nat) : Nat := Nat.succ (f n)', 'kernel'],
    ['inductive Bad : Type | mk : (Bad → False) → Bad', 'kernel'],
    ['inductive Big : Type | mk : Type → Big', 'kernel'],
    ['def pick (h : 0 = 0 ∨ 1 = 1) : Nat := match h with | inl a => 0 | inr b => 1', 'kernel'],
    ['def T : Type := Type', 'kernel'],
  ])('%s', (src, stage) => {
    expect(last(src)).toMatchObject({ ok: false, stage });
  });
});

describe('each switch lets one cheat through', () => {
  it('circular proof', () => expect(last('theorem oops : False := oops', { order: false }).ok).toBe(true));
  it('endless recursion gives 0 = 1', () => {
    const src = `def f (n : Nat) : Nat := Nat.succ (f n)
theorem step (n : Nat) : n ≠ Nat.succ n := by
  induction n
  exact zero_ne_succ 0
  intro h
  exact ih (succ_injective h)
theorem oops : 0 = 1 := False.elim (step (f 0) Eq.refl)`;
    expect(run(src, { order: false }).map((l) => l.message)).toEqual([undefined, undefined, undefined]);
  });
  it('a type that contains its own refutations', () => {
    const src = `inductive Bad : Type | mk : (Bad → False) → Bad
def no (b : Bad) : False := match b with | mk f => f b
theorem oops : False := no (Bad.mk no)`;
    expect(run(src, { positivity: false }).map((l) => l.message)).toEqual([undefined, undefined, undefined]);
  });
  it('an argument nobody looked at', () => {
    // From False anything follows, and here the number 0 stands where the proof of False should be.
    const wrong = { k: 'def' as const, name: 'oops', theorem: true, type: cnst('False'), value: app(cnst('False.elim'), cnst('False'), cnst('Nat.zero')) };
    expect(() => arithmeticKernel().fork().add(wrong)).toThrow('0 has type Nat, but False is needed');
    expect(() => arithmeticKernel().fork({ arguments: false }).add(wrong)).not.toThrow();
  });
});

it('prints what it reads', () => {
  for (const s of ['∀ (p q : Prop), p ∧ q → q ∧ p', '∃ (n : Nat), n + 2 * n = 6', '¬(1 = 2) ∨ 3 ≤ 4', '∀ (a b c : Nat), a + (b + c) = a + b + c'])
    expect(print(readTerm(s, arithmeticKernel()).term)).toBe(s);
});

describe('the second kernel', () => {
  it('accepts the whole library', () => {
    const ds = arithmeticKernel().decls;
    const n = new SecondKernel().replay(ds);
    expect(ds[n]?.name).toBeUndefined();
  });
  it.each([
    ['inductive List (A : Type) | nil : List A | cons : A → List A → List A\ndef len {A : Type} (l : List A) : Nat := match l with | nil => 0 | cons a t ih => ih + 1\ntheorem t : len (List.cons 4 (List.cons 7 List.nil)) = 2 := Eq.refl'],
    ['inductive Vec (A : Type) : Nat → Type | nil : Vec A 0 | cons : ∀ {n : Nat}, A → Vec A n → Vec A (n + 1)\ndef v : Vec Nat 2 := Vec.cons 1 (Vec.cons 2 Vec.nil)\ndef len {A : Type} {n : Nat} (v : Vec A n) : Nat := match v with | nil => 0 | cons m a w ih => ih + 1\ntheorem t : len v = 2 := Eq.refl'],
    ['inductive Tree : Type | leaf : Tree | node : (Nat → Tree) → Tree\ndef first (t : Tree) : Nat := match t with | leaf => 0 | node f ih => Nat.succ (ih 0)\ntheorem t : first (Tree.node (fun n => Tree.leaf)) = 1 := Eq.refl'],
    ['theorem t : 12 * 12 = 144 := Eq.refl'],
  ])('agrees on %s', (src) => {
    const r = checkFile(src, arithmeticKernel());
    expect(r.lines.map((l) => l.message)).toEqual(r.lines.map(() => undefined));
    expect(new SecondKernel().replay(r.kernel.decls)).toBe(r.kernel.decls.length);
  });
});
