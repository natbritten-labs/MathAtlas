/**
 * The kernel: the only part of this proof assistant that has to be right. It is given finished declarations and either
 * accepts them or throws. It never searches, guesses or repairs. The parser, the elaborator, the moves and the provers
 * are all outside, and nothing they do can make it accept a term it should not.
 *
 * It is a teaching system, close in spirit to the kernels of Lean and Rocq and far smaller. See `LACKS` in facts.ts for
 * what it leaves out. The switches in `Rules` remove one safeguard each, so that the Trying to Cheat lesson can show
 * what goes wrong without it. With every switch at its default the kernel is meant to be sound.
 */
import { type Constructor, type Decl, type Free, type Term, app, close, cnst, declTerms, fresh, lams, metered, open, pi, pis, same, some, sort, spine } from './term';
import { KernelError } from './errors';
import { show } from './print';

export { KernelError };

export interface Rules {
  /** Each universe belongs to the next one up. Off: every Type is a member of itself. */
  universes: boolean;
  /** A new type may not take functions out of itself as ingredients. */
  positivity: boolean;
  /** A definition may use only names that came before it. */
  order: boolean;
  /** A proof of a mere proposition may be taken apart only to prove another proposition. */
  elimination: boolean;
  /** Every argument is checked. Off: a tempting shortcut that skips arguments the result does not mention. */
  arguments: boolean;
}
/** How many nodes the kernel may look at for one declaration: well under a second of work. */
const NODES = 20_000_000;
const STRICT: Rules = { universes: true, positivity: true, order: true, elimination: true, arguments: true };

export type RuleName = 'variable' | 'constant' | 'universe' | 'forall' | 'function' | 'apply' | 'compare' | 'compute' | 'unfold' | 'recurse' | 'inductive';
export interface Step {
  rule: RuleName;
  term: Term;
  type?: Term;
  depth: number;
}
export interface Family {
  name: string;
  params: number;
  indices: number;
  ctors: Constructor[];
  /** Whether its members may be taken apart to make data, not only proofs. */
  large: boolean;
  /** For each constructor, which of its ingredients are members of the same family. Settled once, before any parameter is given. */
  again: boolean[][];
}
export interface Entry {
  type: Term;
  value?: Term;
  kind: 'axiom' | 'def' | 'theorem' | 'type' | 'constructor' | 'recursor';
  /** For a type, its constructors and its recursor. */
  family?: Family;
}

export class Kernel {
  readonly env = new Map<string, Entry>();
  readonly decls: Decl[] = [];
  private left = 0;
  private depth = 0;
  constructor(readonly rules: Rules = STRICT, readonly budget = 400_000, public watch?: (s: Step) => void) {}

  /** A copy that can be extended without touching this one. */
  fork(rules: Partial<Rules> = {}, watch?: (s: Step) => void): Kernel {
    const k = new Kernel({ ...this.rules, ...rules }, this.budget, watch);
    for (const [name, e] of this.env) k.env.set(name, e);
    k.decls.push(...this.decls);
    return k;
  }

  /** Check one declaration and add it, or throw a KernelError. */
  add(d: Decl): void {
    metered(NODES, () => this.check(d));
  }
  private check(d: Decl): void {
    this.begin();
    for (const t of declTerms(d))
      if (some(t, (s) => s.k === 'free')) throw new KernelError(`${d.name} mentions a local that belongs to no binder`, 'variable');
    if (this.env.has(d.name)) throw new KernelError(`${d.name} is already taken`, 'constant');
    if (d.k === 'inductive') this.addInductive(d);
    else {
      this.sortOf(d.type);
      if (d.k === 'axiom') this.env.set(d.name, { type: d.type, kind: 'axiom' });
      else {
        const entry: Entry = { type: d.type, value: d.value, kind: d.theorem ? 'theorem' : 'def' };
        if (!this.rules.order) this.env.set(d.name, entry); // the switch: now the name may be used in its own proof
        try {
          const found = this.infer(d.value);
          if (!this.equal(found, d.type)) throw this.mismatch(d.value, d.type, found);
        } catch (e) {
          this.env.delete(d.name);
          throw e;
        }
        this.env.set(d.name, entry);
      }
    }
    this.decls.push(d);
  }
  /** Start counting steps again. */
  begin(): void {
    this.left = this.budget;
    this.depth = 0;
  }
  private mismatch(t: Term, wanted: Term, found: Term) {
    return new KernelError(`${show(t, 60)} has type ${show(found, 90)}, but ${show(wanted, 90)} is needed`, 'compare', t);
  }

  // ---------------------------------------------------------------- the typing rules

  infer(t: Term): Term {
    if (--this.left < 0) throw new KernelError('the check was stopped: it reached the limit on steps', 'limit', t);
    this.depth++;
    const type = this.rule(t);
    this.depth--;
    return type;
  }
  private rule(t: Term): Term {
    const done = (rule: RuleName, type: Term) => {
      this.watch?.({ rule, term: t, type, depth: this.depth });
      return type;
    };
    switch (t.k) {
      case 'free': return done('variable', t.type);
      case 'const': return done('constant', this.constant(t.name, t.u));
      case 'sort':
        if (!isLevel(t.u)) throw new KernelError('that is not a universe', 'universe', t);
        return done('universe', sort(this.rules.universes ? t.u + 1 : Math.max(1, t.u)));
      case 'pi': {
        const u = this.sortOf(t.a);
        const v = this.sortOf(open(t.b, fresh(t.x, t.a)));
        return done('forall', sort(v === 0 ? 0 : Math.max(u, v)));
      }
      case 'lam': {
        this.sortOf(t.a);
        const x = fresh(t.x, t.a);
        const b = this.infer(open(t.b, x));
        return done('function', pi(t.x, t.a, close(b, x), t.implicit));
      }
      case 'app': {
        const f = this.whnf(this.infer(t.f));
        if (f.k !== 'pi') throw new KernelError(`${show(t.f, 60)} is not a function, so it cannot be given ${show(t.a, 60)}`, 'apply', t);
        if (this.rules.arguments || some(open(f.b, MARK), (s) => s === MARK)) {
          const a = this.infer(t.a);
          if (!this.equal(a, f.a)) throw this.mismatch(t.a, f.a, a);
        }
        return done('apply', open(f.b, t.a));
      }
      case 'var': throw new KernelError('a variable points outside the proof', 'variable', t);
      case 'meta': throw new KernelError('the proof still has a gap in it', 'variable', t);
    }
  }
  private constant(name: string, u?: number): Term {
    const e = this.env.get(name);
    if (!e) throw new KernelError(`${name} has not been defined yet`, 'constant', cnst(name));
    if (e.kind !== 'recursor') return e.type;
    const level = u ?? 0;
    if (!isLevel(level)) throw new KernelError('that is not a universe', 'universe', cnst(name, u));
    if (level > 0 && !e.family!.large && this.rules.elimination)
      throw new KernelError(`a proof of ${e.family!.name} may be taken apart only to prove a proposition`, 'recurse', cnst(name, u));
    return this.recursorType(e.family!, level);
  }
  /** The universe a type lives in. */
  sortOf(t: Term): number {
    const s = this.whnf(this.infer(t));
    if (s.k !== 'sort') throw new KernelError(`${show(t, 60)} is not a type`, 'universe', t);
    return s.u;
  }

  // ---------------------------------------------------------------- computing

  /** Compute until the outermost symbol is settled. */
  whnf(t: Term): Term {
    for (;;) {
      const next = this.step(t, true);
      if (!next) return t;
      t = next;
    }
  }
  /** One step of computation at the head of the term, or null if there is none. */
  step(t: Term, unfold: boolean): Term | null {
    if (--this.left < 0) throw new KernelError('the check was stopped: it reached the limit on steps', 'limit', t);
    const [head, args] = spine(t);
    if (head.k === 'lam' && args.length) {
      this.watch?.({ rule: 'compute', term: t, depth: this.depth });
      return app(open(head.b, args[0]), ...args.slice(1));
    }
    if (head.k !== 'const') return null;
    const e = this.env.get(head.name);
    if (e?.kind === 'recursor') return this.recurse(t, head, args, e.family!);
    if (!e?.value || !unfold) return null;
    this.watch?.({ rule: 'unfold', term: head, depth: this.depth });
    return app(e.value, ...args);
  }
  private recurse(t: Term, head: Term, args: Term[], f: Family): Term | null {
    const main = f.params + 1 + f.ctors.length + f.indices;
    if (args.length <= main) return null;
    const [c, given] = spine(this.whnf(args[main]));
    const i = c.k === 'const' ? f.ctors.findIndex((x) => x.name === c.name) : -1;
    if (i < 0) return null;
    const names = fieldsOf(f, i, args.slice(0, f.params)).fields;
    if (given.length !== f.params + names.length) return null; // a constructor still waiting for its ingredients
    this.watch?.({ rule: 'recurse', term: t, depth: this.depth });
    const fixed = args.slice(0, f.params + 1 + f.ctors.length);
    const fields = given.slice(f.params);
    const again = names.flatMap((x, j) => {
      const r = this.recursive(x.type, f, i, j);
      return r ? [lams(r.ys, app(head, ...fixed, ...r.indices, app(fields[j], ...r.ys)))] : [];
    });
    // The calls just built mention the constructor's own locals. Replace those by the fields it was really given.
    const swap = (s: Term) => names.reduce((u, x, j) => open(close(u, x), fields[j]), s);
    return app(args[f.params + 1 + i], ...fields, ...again.map(swap), ...args.slice(main + 1));
  }

  // ---------------------------------------------------------------- comparing two types

  /** For use outside a check: whether two terms agree, or null if it takes too long to say. */
  agree(a: Term, b: Term): boolean | null {
    this.begin();
    try {
      return metered(NODES, () => this.equal(a, b));
    } catch (e) {
      if (e instanceof KernelError) return null;
      throw e;
    }
  }
  equal(a: Term, b: Term): boolean {
    this.watch?.({ rule: 'compare', term: a, type: b, depth: this.depth });
    return this.conv(a, b);
  }
  private conv(a: Term, b: Term): boolean {
    if (--this.left < 0) throw new KernelError('the check was stopped: it reached the limit on steps', 'limit', a);
    if (same(a, b)) return true;
    a = this.settle(a);
    b = this.settle(b);
    for (;;) {
      if (this.match(a, b)) return true;
      // Unfold a definition on one side, the side that computes to something first, and try again.
      const [x, y] = [this.delta(a), this.delta(b)];
      if (!x && !y) return false;
      const later = !y || (x && this.rank(a) >= this.rank(b));
      if (later) a = this.settle(x!);
      else b = this.settle(y!);
    }
  }
  /** Compute without unfolding definitions. */
  settle(t: Term): Term {
    for (;;) {
      const next = this.step(t, false);
      if (!next) return t;
      t = next;
    }
  }
  delta(t: Term): Term | null {
    const [h] = spine(t);
    return h.k === 'const' && this.env.get(h.name)?.value ? this.step(t, true) : null;
  }
  rank(t: Term): number {
    const [h] = spine(t);
    return h.k === 'const' ? this.order.get(h.name) ?? this.env.size : 0;
  }
  private get order(): Map<string, number> {
    if (this.ranks.size !== this.env.size) this.ranks = new Map([...this.env.keys()].map((n, i) => [n, i]));
    return this.ranks;
  }
  private ranks = new Map<string, number>();
  private match(a: Term, b: Term): boolean {
    if (a.k === 'lam' || b.k === 'lam') {
      if (a.k === 'lam' && b.k === 'lam' && !this.conv(a.a, b.a)) return false;
      const x = fresh(a.k === 'lam' ? a.x : 'x', a.k === 'lam' ? a.a : (b as typeof a & { a: Term }).a);
      return this.conv(a.k === 'lam' ? open(a.b, x) : app(a, x), b.k === 'lam' ? open(b.b, x) : app(b, x));
    }
    if (a.k === 'pi' && b.k === 'pi') {
      const x = fresh(a.x, a.a);
      return this.conv(a.a, b.a) && this.conv(open(a.b, x), open(b.b, x));
    }
    if (a.k === 'sort' && b.k === 'sort') return a.u === b.u || (!this.rules.universes && a.u > 0 && b.u > 0);
    const [f, xs] = spine(a);
    const [g, ys] = spine(b);
    if (f.k !== g.k || xs.length !== ys.length || f.k === 'pi' || f.k === 'sort') return false;
    return same(f, g) && xs.every((x, i) => this.conv(x, ys[i]));
  }

  // ---------------------------------------------------------------- inductive types

  private addInductive(d: Extract<Decl, { k: 'inductive' }>): void {
    if (!isLevel(d.params)) throw new KernelError(`${d.name} must say how many parameters it has`, 'inductive');
    this.sortOf(d.type);
    const params: Free[] = [];
    let t = this.whnf(d.type);
    let indices = 0;
    while (t.k === 'pi') {
      const x = fresh(t.x, t.a);
      if (params.length < d.params) params.push(x);
      else indices++;
      t = this.whnf(open(t.b, x));
    }
    if (t.k !== 'sort' || params.length < d.params) throw new KernelError(`${d.name} must end in Prop or Type`, 'inductive');
    const level = t.u;
    this.env.set(d.name, { type: d.type, kind: 'type' });
    const family: Family = { name: d.name, params: d.params, indices, ctors: d.ctors, large: level > 0, again: [] };
    try {
      let facts = true;
      if (this.env.has(`${d.name}.rec`)) throw new KernelError(`${d.name}.rec is already taken`, 'constant');
      for (const [i, c] of d.ctors.entries()) {
        if (this.env.has(c.name) || d.ctors.findIndex((x) => x.name === c.name) !== i || c.name === `${d.name}.rec`) throw new KernelError(`${c.name} is already taken`, 'constant');
        this.sortOf(c.type);
        const { fields, result, head } = fieldsOf(family, i, params);
        if (!head) throw new KernelError(`${c.name} does not produce a member of ${d.name}`, 'inductive', c.type);
        // A type may not be used to say which member of the family is being made: ¬(R p) as the index of R proves False.
        if (result.some((r) => mentionsName(r, d.name))) throw new KernelError(`${c.name} uses ${d.name} to describe its own result`, 'inductive', c.type);
        for (const x of fields) {
          const u = this.sortOf(x.type);
          if (level > 0 && u > level && this.rules.universes)
            throw new KernelError(`an ingredient of ${c.name} lives in a larger universe than ${d.name}`, 'universe', x.type);
          if (u > 0 && !result.some((r) => r === x)) facts = false;
          this.positive(x.type, d.name, c.name, params);
        }
        family.again.push(fields.map((x) => this.endsIn(x.type, family)));
      }
      family.large ||= d.ctors.length === 0 || (d.ctors.length === 1 && facts);
    } catch (e) {
      this.env.delete(d.name);
      throw e;
    }
    this.watch?.({ rule: 'inductive', term: cnst(d.name), type: d.type, depth: 0 });
    this.env.set(d.name, { type: d.type, kind: 'type', family });
    for (const c of d.ctors) this.env.set(c.name, { type: c.type, kind: 'constructor', family });
    this.env.set(`${d.name}.rec`, { type: d.type, kind: 'recursor', family });
  }
  /** The type may appear in an ingredient only as its final result: never on the left of an arrow. */
  private positive(t: Term, name: string, ctor: string, params: readonly Term[]): void {
    const itself = (s: Term) => mentionsName(s, name);
    let s = this.whnf(t);
    while (s.k === 'pi') {
      if (itself(s.a)) {
        if (this.rules.positivity) throw new KernelError(`${ctor} would take a function that eats ${name}, the very type being defined`, 'inductive', t);
        return;
      }
      s = this.whnf(open(s.b, fresh(s.x, s.a)));
    }
    if (!itself(s)) return;
    const [h, args] = spine(s);
    if (h.k !== 'const' || h.name !== name || params.some((p, i) => !same(p, args[i])) || args.some(itself)) throw new KernelError(`${name} appears in ${ctor} in a place this kernel does not allow`, 'inductive', t);
  }
  /** Whether an ingredient is a member of the family, or a function that ends in one. */
  private endsIn(type: Term, f: Family): boolean {
    let t = this.whnf(type);
    while (t.k === 'pi') t = this.whnf(open(t.b, fresh(t.x, t.a)));
    const [h] = spine(t);
    return h.k === 'const' && h.name === f.name;
  }
  /** If ingredient j of constructor i has type (y : Y) → … → F params indices, the y and the indices. */
  private recursive(type: Term, f: Family, i: number, j: number): { ys: Free[]; indices: Term[] } | null {
    // The type alone cannot tell. In Box (Box Nat) the ingredient is a Box, but only because the parameter is one.
    if (!f.again[i][j]) return null;
    const ys: Free[] = [];
    let t = this.whnf(type);
    while (t.k === 'pi') {
      const y = fresh(t.x, t.a);
      ys.push(y);
      t = this.whnf(open(t.b, y));
    }
    return { ys, indices: spine(t)[1].slice(f.params) };
  }
  /** The recursor's type: a motive, a case for each constructor, and then the thing to take apart. */
  recursorType(f: Family, level: number): Term {
    const { params, indices } = this.locals(this.env.get(f.name)!.type, f);
    const x = fresh('t', app(cnst(f.name), ...params, ...indices));
    const motive = fresh('motive', pis([...indices, x], sort(level)));
    const cases = f.ctors.map((c, i) => {
      const { fields, result } = fieldsOf(f, i, params);
      const again = fields.flatMap((y, j) => {
        const r = this.recursive(y.type, f, i, j);
        return r ? [fresh(`${y.x}_ih`, pis(r.ys, app(motive, ...r.indices, app(y, ...r.ys))))] : [];
      });
      return fresh(c.name.split('.').pop()!, pis([...fields, ...again], app(motive, ...result, app(cnst(c.name), ...params, ...fields))));
    });
    return pis([...params, motive, ...cases, ...indices, x], app(motive, ...indices, x), (i) => i < params.length);
  }
  private locals(type: Term, f: Family): { params: Free[]; indices: Free[] } {
    const all: Free[] = [];
    let t = type;
    while (all.length < f.params + f.indices) {
      if (t.k !== 'pi') t = this.whnf(t);
      const { x: name, a, b } = t as Extract<Term, { k: 'pi' }>;
      const x = fresh(name, a);
      all.push(x);
      t = open(b, x);
    }
    return { params: all.slice(0, f.params), indices: all.slice(f.params) };
  }
}

const MARK: Term = { k: 'const', name: ' mark' };
const isLevel = (u: number) => Number.isInteger(u) && u >= 0;
const mentionsName = (t: Term, name: string) => some(t, (x) => x.k === 'const' && x.name === name);

/** The ingredients of a constructor, and the indices of what it makes. */
export function fieldsOf(f: { name: string; params: number; ctors: Constructor[] }, i: number, params: readonly Term[]): { fields: Free[]; result: Term[]; head: boolean } {
  let t = f.ctors[i].type;
  for (const p of params) t = t.k === 'pi' ? open(t.b, p) : t;
  const fields: Free[] = [];
  while (t.k === 'pi') {
    const x = fresh(t.x, t.a);
    fields.push(x);
    t = open(t.b, x);
  }
  const [h, args] = spine(t);
  const head = h.k === 'const' && h.name === f.name && params.every((p, j) => args[j] !== undefined && same(args[j], p));
  return { fields, result: args.slice(params.length), head };
}
