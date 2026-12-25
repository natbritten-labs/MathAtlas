/** Longer texts in the module's own language, used by several lessons and checked in the tests. */

export const HALVES = `theorem halves (n : Nat) : ∃ m : Nat, n = m + m ∨ n = Nat.succ (m + m) :=
  match n with
  | zero => Exists.intro 0 (Or.inl Eq.refl)
  | succ k ih => match ih with
    | intro m h => match h with
      | inl even => Exists.intro m (Or.inr (congr Nat.succ even))
      | inr odd => Exists.intro (Nat.succ m)
          (Or.inl (congr Nat.succ (trans odd (symm (succ_add m m)))))`;

/** Lists that carry their length in their type. */
export const VECTORS = `inductive Vec : Nat → Type
  | nil : Vec 0
  | cons : ∀ {n : Nat}, Nat → Vec n → Vec (Nat.succ n)
def append {m n : Nat} (v : Vec m) (w : Vec n) : Vec (n + m) := match v with
  | nil => w
  | cons k x rest ih => Vec.cons x ih
def First (n : Nat) : Type := match n with | zero => True → Nat | succ k ih => Nat
def first {n : Nat} (v : Vec (Nat.succ n)) : Nat :=
  Vec.rec (fun (m : Nat) (w : Vec m) => First m) (fun t => 0) (fun k x rest ih => x) (Nat.succ n) v
def Rest (n : Nat) : Type := match n with | zero => True → Nat | succ k ih => Vec k
def rest {n : Nat} (v : Vec (Nat.succ n)) : Vec n :=
  Vec.rec (fun (m : Nat) (w : Vec m) => Rest m) (fun t => 0) (fun k x tail ih => tail) (Nat.succ n) v
def same_length {n : Nat} (v w : Vec n) : Nat := n
def a : Vec 2 := Vec.cons 3 (Vec.cons 1 Vec.nil)
def b : Vec 3 := Vec.cons 4 (Vec.cons 1 (Vec.cons 5 Vec.nil))`;
