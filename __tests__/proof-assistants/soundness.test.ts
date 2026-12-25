import { describe, expect, it } from 'vitest';
import { DAMAGE, type Damage, damage, seeded } from '@/lib/proof-assistants/sabotage';
import { HALVES, VECTORS } from '@/lib/proof-assistants/samples';
import { Kernel, KernelError } from '@/lib/proof-assistants/kernel';
import { SecondKernel } from '@/lib/proof-assistants/second-kernel';
import { Position, playable } from '@/lib/proof-assistants/game';
import { arithmeticKernel, checkFile, messageOf, readTerm } from '@/lib/proof-assistants/session';
import { run } from '@/lib/proof-assistants/reduce';
import { type Decl, type Term, app, bvar, cnst, lam, pi, sort } from '@/lib/proof-assistants/term';

const lines = (src: string) => {
  const r = checkFile(src, arithmeticKernel());
  expect(r.syntax).toBeUndefined();
  return r.lines;
};
const NAT = cnst('Nat');
/** Hand a declaration straight to both kernels. */
const both = (...ds: Decl[]): [boolean, boolean] => {
  const k = arithmeticKernel().fork();
  const second = new SecondKernel();
  second.replay(k.decls);
  const first = ds.every((d) => {
    try {
      k.add(d);
      return true;
    } catch (e) {
      if (!(e instanceof KernelError)) throw e;
      return false;
    }
  });
  return [first, ds.every((d) => second.accepts(d))];
};

describe('proofs of False that both kernels once accepted', () => {
  it('a type used to say which of its own members is being made', () => {
    const src = `inductive R : Prop → Prop | mk : R (∀ q : Prop, R q → q → False)
def P : Prop := ∀ q : Prop, R q → q → False
theorem no : P → False := fun h => h P R.mk h
theorem yes : P := fun q r => R.ind (fun q _ => q → False) no q r
theorem oops : False := no yes`;
    const [first, ...rest] = lines(src);
    expect(first.stage).toBe('kernel');
    expect(first.message).toContain('uses R to describe its own result');
    expect(rest.some((l) => l.ok)).toBe(false);
    expect(both(first.decl!)).toEqual([false, false]);
  });
  it('a constructor called rec, which its own recursor then replaced', () => {
    const src = `inductive T : Type | mk : T | rec : False → Nat → Nat → Nat → T
def D : T → Prop := @T.rec.{1} (fun _ => Prop) True (fun p a b c => False)
theorem all : ∀ t : T, D t := @T.ind (fun t => D t) True.intro (fun p a b c => p)
def twist : T → T := fun x => @T.rec.{1} (fun _ => T) T.mk (fun p a b c => T.mk) x
theorem oops : T → False := fun x => all (twist x)`;
    const ls = lines(src);
    expect(ls.some((l) => l.ok)).toBe(false);
    expect(both(ls[0].decl!)).toEqual([false, false]);
  });
  it('a definition that takes the recursor’s name first', () => {
    const ls = lines('def T.rec : Nat := 0\ninductive T : Type | mk : T');
    expect(ls.map((l) => l.ok)).toEqual([true, false]);
    expect(both(...ls.map((l) => l.decl!))).toEqual([false, false]);
  });
  it('a box in a box, whose content was taken for a smaller member', () => {
    const src = `inductive Box (A : Type) : Type | mk : A → Box A
def P (A : Type) (b : Box A) : (Prop → Prop) → Prop → Prop := @Box.rec.{1} A (fun _ => (Prop → Prop) → Prop → Prop) (fun a X Y => Y) b
theorem fair (A : Type) (b : Box A) : ∀ (X : Prop → Prop) (Y : Prop), Y → P A b X Y := @Box.ind A (fun b => ∀ (X : Prop → Prop) (Y : Prop), Y → P A b X Y) (fun a X Y h => h) b
theorem oops : False := fair (Box Nat) (@Box.mk (Box Nat) (@Box.mk Nat 0)) (fun _ => False) True True.intro`;
    const ls = lines(src);
    expect(ls.map((l) => l.ok)).toEqual([true, true, true, false]);
    const box = app(cnst('Box.mk'), app(cnst('Box'), NAT), app(cnst('Box.mk'), NAT, cnst('Nat.zero')));
    const oops: Decl = { k: 'def', name: 'oops', theorem: true, type: cnst('False'), value: app(cnst('fair'), app(cnst('Box'), NAT), box, lam('_', sort(0), cnst('False')), cnst('True'), cnst('True.intro')) };
    expect(both(...ls.slice(0, 3).map((l) => l.decl!))).toEqual([true, true]);
    expect(both(...ls.slice(0, 3).map((l) => l.decl!), oops)).toEqual([false, false]);
  });
});

describe('other ways in', () => {
  it.each([
    ['a type that holds every type', 'inductive V : Type | mk : ∀ A : Type, A → V'],
    ['a type parameter one floor too high', 'inductive V (A : Type 1) : Type | mk : A → V A'],
    ['itself on the left of an arrow, behind a name', 'def Neg (A : Type) : Type := A → False\ninductive V : Type | mk : Neg V → V'],
    ['itself twice to the left', 'inductive V : Type | mk : ((V → Prop) → Prop) → V'],
    ['itself as an argument to an unknown', 'inductive V (F : Type → Type) : Type | mk : F (V F) → V F'],
    ['itself as its own index', 'inductive V : Type → Type | mk : V (V Nat) → V Nat'],
    ['a parameter that changes on the way down', 'inductive V (A : Type) : Type | mk : V (V A) → V A'],
    ['a constructor for something else', 'inductive V : Type | mk : Nat'],
    ['data out of “there exists”', 'def V (h : ∃ n : Nat, n = n) : Nat := match h with | intro n e => n'],
    ['a type out of “or”', 'def V (h : True ∨ True) : Type := match h with | inl a => Nat | inr b => True → Nat'],
    ['a statement out of a proof', 'inductive B : Prop | mk : Prop → B\ndef V (b : B) : Prop := match b with | mk p => p'],
    ['a loop between two names', 'theorem U : False := V\ntheorem V : False := U'],
    ['the paradox one floor up', 'def V : Type 1 := ∀ X : Type 1, X → X'],
  ])('refuses %s', (_, src) => {
    const l = lines(src).at(-1)!;
    expect(l.ok).toBe(false);
    if (l.decl) expect(both(...lines(src).slice(0, -1).filter((x) => x.ok).map((x) => x.decl!), l.decl)).toEqual([false, false]);
  });
  it('does not confuse a local name with a global one', () => {
    const [l] = lines('theorem t (False : Prop) (h : False) : ¬True → False := fun _ => h');
    expect(l.ok).toBe(true);
    // The local False is one thing and the False inside ¬ is another.
    expect(lines('theorem t (False : Prop) (h : False) : ¬True := fun _ => h')[0].ok).toBe(false);
  });
  it('does not capture variables', () => {
    expect(lines('theorem t : ∀ x y : Nat, (fun (a : Nat) (y : Nat) => a) y x = x := fun x y => Eq.refl')[0].ok).toBe(false);
    expect(lines('theorem t : ∀ x y : Nat, (fun (a : Nat) (y : Nat) => a) y x = y := fun x y => Eq.refl')[0].ok).toBe(true);
  });
  it('uses eta for functions and only for them', () => {
    expect(lines('theorem t (f : Nat → Nat) : (fun x => f x) = f := Eq.refl')[0].ok).toBe(true);
    expect(lines('theorem t (f g : Nat → Nat) : (fun x => f x) = g := Eq.refl')[0].ok).toBe(false);
    expect(lines('theorem t (f : Nat → Nat → Nat) : (fun x y => f y x) = f := Eq.refl')[0].ok).toBe(false);
  });
  it('refuses what no text can say', () => {
    const def = (type: Term, value: Term): Decl => ({ k: 'def', name: 'x', theorem: true, type, value });
    for (const u of [-1, 0.5, NaN, Infinity]) {
      expect(both({ k: 'axiom', name: 'x', type: sort(u) }), `Sort ${u}`).toEqual([false, false]);
      expect(both(def(sort(1), cnst('Nat.rec', u))), `level ${u}`).toEqual([false, false]);
      expect(both({ k: 'inductive', name: 'X', params: u, type: sort(1), ctors: [] }), `${u} parameters`).toEqual([false, false]);
    }
    expect(both(def(cnst('False'), bvar(0)))).toEqual([false, false]);
    expect(both(def(cnst('False'), { k: 'meta', id: 0 }))).toEqual([false, false]);
    expect(both(def(pi('p', sort(0), bvar(1)), lam('p', sort(0), bvar(0))))).toEqual([false, false]);
    expect(both({ k: 'inductive', name: 'X', params: 1, type: sort(1), ctors: [] })).toEqual([false, false]);
  });
  it('names the gap wherever sorry is hidden', () => {
    expect(lines('def Odd : Prop := (fun (h : 0 = 1) => True) sorry\ntheorem t : Odd → Odd := fun h => h').at(-1)!.assumes).toEqual(['sorry']);
    expect(lines('def n : Nat := sorry')[0].message).toContain('sorry stands for a missing proof');
  });
});

describe('the recursor', () => {
  it('sees a member of the family behind a definition', () => {
    const src = `def Same (A : Type) : Type := A
inductive N : Type | z : N | s : Same N → N
def size (n : N) : Nat := match n with | z => 0 | s m ih => ih + 1
theorem t : size (N.s (N.s N.z)) = 2 := Eq.refl`;
    const ls = lines(src);
    expect(ls.map((l) => l.message)).toEqual(ls.map(() => undefined));
    expect(both(...ls.map((l) => l.decl!))).toEqual([true, true]);
  });
  it('works for a family whose type is hidden behind a name', () => {
    const src = `def Pred : Type := Nat → Prop
inductive Even : Pred | z : Even 0 | s : ∀ n : Nat, Even n → Even (n + 2)
theorem t (n : Nat) (h : Even n) : Even n := @Even.ind (fun n _ => Even n) Even.z (fun n h ih => Even.s n ih) n h`;
    const ls = lines(src);
    expect(ls.map((l) => l.message)).toEqual(ls.map(() => undefined));
    expect(both(...ls.map((l) => l.decl!))).toEqual([true, true]);
  });
});

const FAMILIES = `${HALVES}
${VECTORS}
inductive List (A : Type) : Type | nil : List A | cons : A → List A → List A
def len (A : Type) (l : List A) : Nat := match l with | nil => 0 | cons a t ih => ih + 1
theorem lists : len (List Nat) (List.cons (List.cons 3 List.nil) List.nil) = 1 := Eq.refl
inductive Acc (A : Type) (r : A → A → Prop) : A → Prop | intro : ∀ x : A, (∀ y : A, r y x → Acc A r y) → Acc A r x
inductive W (A : Type) (B : A → Type) : Type | sup : ∀ a : A, (B a → W A B) → W A B
inductive Even : Nat → Prop | z : Even 0 | ss : ∀ n : Nat, Even n → Even (n + 2)
inductive Sig (A : Type) (B : A → Prop) : Type | mk : ∀ a : A, B a → Sig A B`;

it('gives two kernels the same opinion of damaged types and statements, not only of damaged proofs', () => {
  const r = checkFile(FAMILIES, arithmeticKernel());
  expect(r.lines.filter((l) => !l.ok).map((l) => l.message)).toEqual([]);
  const base = new Kernel(undefined, 60_000);
  for (const [n, e] of r.kernel.env) base.env.set(n, e);
  const second = new SecondKernel();
  expect(second.replay(r.kernel.decls)).toBe(r.kernel.decls.length);
  const kinds = Object.keys(DAMAGE) as Damage[];
  const names = [...base.env.keys()];
  const rng = seeded(11);
  const rename = (t: Term, from: string, to: string): Term =>
    t.k === 'const' && (t.name === from || t.name.startsWith(`${from}.`)) ? { ...t, name: to + t.name.slice(from.length) }
      : t.k === 'app' ? { ...t, f: rename(t.f, from, to), a: rename(t.a, from, to) }
        : t.k === 'pi' || t.k === 'lam' ? { ...t, a: rename(t.a, from, to), b: rename(t.b, from, to) } : t;
  const odd: string[] = [];
  const seen = { accepted: 0, types: 0 };
  for (let n = 0; n < 12_000; n++) {
    const d = r.kernel.decls[1 + Math.floor(rng() * (r.kernel.decls.length - 1))];
    const kind = kinds[n % kinds.length];
    const name = `X${n}`;
    let hurt: Decl;
    if (d.k === 'inductive') {
      const at = Math.floor(rng() * (d.ctors.length + 1)); // the last choice damages the type itself
      const change = (t: Term, i: number) => rename(i === at ? damage(t, kind, rng, [...names, d.name, d.name]) : t, d.name, name);
      hurt = { ...d, name, type: change(d.type, d.ctors.length), ctors: d.ctors.map((c, i) => ({ name: c.name.replace(d.name, name), type: change(c.type, i) })) };
    } else if (d.k === 'def') hurt = rng() < 0.6 ? { ...d, name, value: damage(d.value, kind, rng, names) } : { ...d, name, type: damage(d.type, kind, rng, names) };
    else continue;
    const k = base.fork();
    let first = true;
    try {
      k.add(hurt);
    } catch (e) {
      if (!(e instanceof KernelError)) throw e;
      if (e.rule === 'limit') continue;
      first = false;
    }
    if (second.accepts(hurt) !== first) odd.push(`${d.name} ${kind} ${n}: first ${first}`);
    if (!first) continue;
    seen.accepted++;
    if (hurt.k !== 'inductive') continue;
    seen.types++;
    // The rule made for a new type must itself be well formed, and the same in both kernels.
    const f = k.env.get(name)!.family!;
    for (const level of f.large ? [0, 1] : [0]) {
      const rule: Decl = { k: 'def', name: `${name} rule ${level}`, type: k.recursorType(f, level), value: cnst(`${name}.rec`, level), theorem: false };
      expect(() => k.add(rule), name).not.toThrow();
      if (!second.accepts(rule)) odd.push(`the rule of ${name}`);
    }
  }
  expect(odd).toEqual([]);
  expect(seen.accepted).toBeGreaterThan(1000);
  expect(seen.types).toBeGreaterThan(200);
}, 60_000);

describe('nothing hangs', () => {
  const nest = (n: number, inner: string) => `${'(fun x : Prop => x ∧ x) ('.repeat(n)}${inner}${')'.repeat(n)}`;
  it.each([
    ['a term that doubles thirty times', `theorem t : ${nest(30, 'True')} := True.intro`],
    ['the same, by moves', `theorem t : ${nest(30, 'True')} := by\n  compute\n  constructor`],
    ['two of them to compare', `theorem t (h : ${nest(30, 'True')}) : ${nest(30, 'False')} := h`],
    ['Ackermann’s function', 'def ack (m : Nat) : Nat → Nat := match m with | zero => Nat.succ | succ j f => fun n => match n with | zero => f 1 | succ i r => f r\ntheorem t : ack 4 2 = 0 := Eq.refl'],
    ['a very long sum', `theorem t : ${'1 + '.repeat(2900)}1 = 0 := Eq.refl`],
    ['thousands of names', `theorem t (${'a '.repeat(5800)}: Nat) : True := True.intro`],
    ['large numbers', 'theorem t : 499 * 500 = 500 * 499 := Eq.refl'],
    ['hundreds of heavy lines', Array.from({ length: 150 }, (_, i) => `theorem t${i} : ${nest(25, 'True')} := True.intro`).join('\n').slice(0, 11_000).replace(/\n[^\n]*$/, '')],
  ])('%s', (_, src) => {
    const start = performance.now();
    const r = checkFile(src, arithmeticKernel());
    expect(performance.now() - start).toBeLessThan(6000); // a fraction of a second on a quiet machine
    expect(r.syntax).toBeUndefined();
    expect(r.lines.at(-1)!.stage).toBe('limit');
    expect(checkFile('theorem fine : 1 = 1 := Eq.refl', arithmeticKernel()).lines[0].ok).toBe(true);
  });
  it('stops a run, a move and a comparison as well', () => {
    const k = arithmeticKernel();
    const big = '(fun x : Nat => x + x) ('.repeat(14) + '1' + ')'.repeat(14);
    const { term } = readTerm(big, k);
    expect(run(term, k, 2000).finished).toBe(false);
    expect(k.fork().agree(term, cnst('Nat.zero'))).not.toBe(true);
    expect(() => Position.start(nest(30, 'True'), k)).toThrow('stopped');
    const p = Position.start(`(fun P : Prop => P → P) (100 * 100 = 1)`, k).playAll(['intro']);
    expect(p.left).toBe(1);
    expect(Array.isArray(playable(p))).toBe(true);
  });
  it('checks a single term with the kernel too', () => {
    const k = arithmeticKernel();
    expect(() => readTerm('Nat.rec.{9}', k)).not.toThrow();
    let said = '';
    try {
      readTerm('(fun (A : Type) (a : A) => a) Type', k);
    } catch (e) {
      said = messageOf(e);
    }
    expect(said).not.toBe('');
  });
});

it('does not call a proof with sorry in it proved', () => {
  const p = Position.start('0 = 1', arithmeticKernel()).playAll(['exact sorry']);
  expect(p.done).toBe(true);
  expect(p.submit()).toMatchObject({ ok: true, assumes: ['sorry'] });
});
