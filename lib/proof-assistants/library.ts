/** The library that every page starts from, written in the module's own language and checked by its own kernel. */
export const BASICS = `
inductive True : Prop
  | intro : True
inductive False : Prop
inductive And (p q : Prop) : Prop
  | intro : p → q → And p q
inductive Or (p q : Prop) : Prop
  | inl : p → Or p q
  | inr : q → Or p q
inductive Iff (p q : Prop) : Prop
  | intro : (p → q) → (q → p) → Iff p q
inductive Nat : Type
  | zero : Nat
  | succ : Nat → Nat
inductive Eq {A : Type} (a : A) : A → Prop
  | refl : Eq a a
inductive Exists {A : Type} (P : A → Prop) : Prop
  | intro : ∀ (x : A), P x → Exists P

def add (m n : Nat) : Nat := match n with
  | zero => m
  | succ k ih => Nat.succ ih
def mul (m n : Nat) : Nat := match n with
  | zero => 0
  | succ k ih => ih + m
def le (m n : Nat) : Prop := ∃ k : Nat, m + k = n

theorem And.left {p q : Prop} (h : p ∧ q) : p := match h with | intro a b => a
theorem And.right {p q : Prop} (h : p ∧ q) : q := match h with | intro a b => b
theorem False.elim {p : Prop} (h : False) : p := match h with
theorem Iff.mp {p q : Prop} (h : p ↔ q) : p → q := match h with | intro f g => f
theorem Iff.mpr {p q : Prop} (h : p ↔ q) : q → p := match h with | intro f g => g

theorem rewrite {A : Type} {a b : A} (P : A → Prop) (h : a = b) (x : P b) : P a :=
  Eq.ind (fun (y : A) (t : a = y) => P y → P a) (fun z => z) b h x
theorem rewrite_back {A : Type} {a b : A} (P : A → Prop) (h : a = b) (x : P a) : P b :=
  Eq.ind (fun (y : A) (t : a = y) => P y) x b h
theorem symm {A : Type} {a b : A} (h : a = b) : b = a := rewrite_back (fun y => y = a) h Eq.refl
theorem trans {A : Type} {a b c : A} (h : a = b) (g : b = c) : a = c := rewrite_back (fun y => a = y) g h
theorem congr {A B : Type} (f : A → B) {a b : A} (h : a = b) : f a = f b := rewrite_back (fun y => f a = f y) h Eq.refl

def pred (n : Nat) : Nat := match n with | zero => 0 | succ k ih => k
def positive (n : Nat) : Prop := match n with | zero => False | succ k ih => True
theorem zero_ne_succ (n : Nat) : 0 ≠ Nat.succ n := fun h => rewrite positive h True.intro
theorem succ_injective {m n : Nat} (h : Nat.succ m = Nat.succ n) : m = n := congr pred h
`;
export const ARITHMETIC = `
theorem add_zero (n : Nat) : n + 0 = n := Eq.refl
theorem add_succ (m n : Nat) : m + Nat.succ n = Nat.succ (m + n) := Eq.refl
theorem zero_add (n : Nat) : 0 + n = n := by
  induction n
  rfl
  compute
  rw [ih]
theorem succ_add (m n : Nat) : Nat.succ m + n = Nat.succ (m + n) := by
  induction n
  rfl
  compute
  rw [ih]
theorem add_comm (m n : Nat) : m + n = n + m := by
  induction n
  rw [zero_add]
  rfl
  compute
  rw [ih]
  rw [succ_add]
theorem add_assoc (a b c : Nat) : a + b + c = a + (b + c) := by
  induction c
  rfl
  compute
  rw [ih]
theorem mul_zero (n : Nat) : n * 0 = 0 := Eq.refl
theorem mul_succ (m n : Nat) : m * Nat.succ n = m * n + m := Eq.refl
theorem zero_mul (n : Nat) : 0 * n = 0 := by
  induction n
  rfl
  compute
  exact ih
theorem mul_one (n : Nat) : n * 1 = n := zero_add n
theorem mul_add (a b c : Nat) : a * (b + c) = a * b + a * c := by
  induction c
  rfl
  compute
  rw [ih]
  rw [add_assoc]
`;
