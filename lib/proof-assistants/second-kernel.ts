/**
 * A second checker, written separately from kernel.ts and sharing none of its code beyond the shape of a term. Where the
 * first one rewrites terms, this one runs them: a term becomes a value, functions become closures, and two types are the
 * same if their values read back the same. It is stricter in one way: it gives no reasons.
 */
import type { Decl, Term } from './term';

export interface Flaws {
  /** Compares two names by their last part only, so that Mine.False passes for False. */
  shortNames?: boolean;
  /** The same gap in the rule book as the first kernel's `universes` switch. */
  typeInType?: boolean;
}
type Value =
  | { v: 'fun'; x: string; a: Value; run: (x: Value) => Value }
  | { v: 'all'; x: string; a: Value; run: (x: Value) => Value }
  | { v: 'sort'; u: number }
  /** A local or a name applied to arguments, waiting. */
  | { v: 'wait'; head: Head; args: Value[] };
type Head = { local: number; type: Value } | { name: string; u?: number };
interface Family {
  name: string;
  params: number;
  indices: number;
  ctors: { name: string; type: Term }[];
  dataOk: boolean;
  /** Whether each part of each constructor belongs to the family, decided before the parameters are known. */
  inner: boolean[][];
}
type Known = { type: Value; body?: () => Value; family?: Family; ctor?: number; rec?: Family };
class No extends Error {}

export class SecondKernel {
  private known = new Map<string, Known>();
  private fuel = 0;
  constructor(private readonly flaws: Flaws = {}, private readonly budget = 2_000_000) {}

  /** True if the declaration is accepted. */
  accepts(d: Decl): boolean {
    this.fuel = this.budget;
    try {
      this.add(d);
      return true;
    } catch (e) {
      if (e instanceof No || e instanceof RangeError) return false;
      throw e;
    }
  }
  /** Check a whole file; the number of declarations accepted before the first refusal. */
  replay(ds: readonly Decl[]): number {
    const i = ds.findIndex((d) => !this.accepts(d));
    return i < 0 ? ds.length : i;
  }
  private no(): never {
    throw new No();
  }
  private tick() {
    if (--this.fuel < 0) this.no();
  }

  // ---------------------------------------------------------------- running terms

  private run(t: Term, env: readonly Value[]): Value {
    this.tick();
    switch (t.k) {
      case 'var': return env[env.length - 1 - t.i] ?? this.no();
      case 'sort': return { v: 'sort', u: t.u };
      case 'const': return { v: 'wait', head: t.u === undefined ? { name: t.name } : { name: t.name, u: t.u }, args: [] };
      case 'app': return this.apply(this.run(t.f, env), this.run(t.a, env));
      case 'lam': return { v: 'fun', x: t.x, a: this.run(t.a, env), run: (x) => this.run(t.b, [...env, x]) };
      case 'pi': return { v: 'all', x: t.x, a: this.run(t.a, env), run: (x) => this.run(t.b, [...env, x]) };
      default: return this.no();
    }
  }
  private apply(f: Value, ...xs: Value[]): Value {
    for (const x of xs) {
      if (f.v === 'fun') f = f.run(x);
      else if (f.v === 'wait') f = this.reduce({ v: 'wait', head: f.head, args: [...f.args, x] });
      else return this.no();
    }
    return f;
  }
  /** Let a recursor fire as soon as it sees a constructor. */
  private reduce(w: Extract<Value, { v: 'wait' }>): Value {
    if (!('name' in w.head)) return w;
    const fam = this.known.get(w.head.name)?.rec;
    if (!fam) return w;
    const at = fam.params + 1 + fam.ctors.length + fam.indices;
    if (w.args.length !== at + 1) return w;
    const on = this.force(w.args[at]);
    if (on.v !== 'wait' || !('name' in on.head)) return w;
    const c = this.known.get(on.head.name)?.ctor;
    if (c === undefined || !fam.ctors.some((x) => x.name === (on.head as { name: string }).name)) return w;
    this.tick();
    const given = on.args.slice(fam.params);
    const same = w.args.slice(0, fam.params + 1 + fam.ctors.length);
    const back: Value[] = [];
    let t = this.instantiate(this.known.get(fam.ctors[c].name)!.type, on.args.slice(0, fam.params));
    for (const [j, g] of given.entries()) {
      if (t.v !== 'all') return this.no();
      const again = fam.inner[c][j] ? this.recursion(t.a, fam, 0) : null;
      if (again) back.push(this.wrap(again.outer, (ys) => this.apply({ v: 'wait', head: w.head, args: [] }, ...same, ...again.at(ys), this.apply(g, ...ys))));
      t = this.force(t.run(g));
    }
    return this.apply(w.args[fam.params + 1 + c], ...given, ...back);
  }
  private instantiate(t: Value, xs: readonly Value[]): Value {
    return xs.reduce((u, x) => {
      const p = this.force(u);
      return p.v === 'all' ? p.run(x) : this.no();
    }, t);
  }
  /** If the type is (y : Y) → … → Family …, how many y there are, their types, and the indices as a function of them. */
  private recursion(t: Value, fam: Family, level: number): { outer: { x: string; a: (ys: Value[]) => Value }[]; at: (ys: Value[]) => Value[] } | null {
    const outer: { x: string; a: (ys: Value[]) => Value }[] = [];
    const follow = (ys: readonly Value[]) => ys.reduce((u, y) => (u.v === 'all' ? this.force(u.run(y)) : this.no()), this.force(t));
    let u = this.force(t);
    const ys: Value[] = [];
    while (u.v === 'all') {
      const n = ys.length;
      outer.push({ x: u.x, a: (zs) => { const p = follow(zs.slice(0, n)); return p.v === 'all' ? p.a : this.no(); } });
      const y: Value = { v: 'wait', head: { local: 1e9 + level + n, type: u.a }, args: [] };
      ys.push(y);
      u = this.force(u.run(y));
    }
    if (u.v !== 'wait' || !('name' in u.head) || u.head.name !== fam.name) return null;
    return { outer, at: (zs) => { const r = follow(zs); return r.v === 'wait' ? r.args.slice(fam.params) : this.no(); } };
  }
  private wrap(outer: { x: string; a: (ys: Value[]) => Value }[], body: (ys: Value[]) => Value, ys: Value[] = []): Value {
    if (ys.length === outer.length) return body(ys);
    return { v: 'fun', x: outer[ys.length].x, a: outer[ys.length].a(ys), run: (y) => this.wrap(outer, body, [...ys, y]) };
  }
  /** Unfold definitions until something is visible. */
  private force(t: Value): Value {
    while (t.v === 'wait') {
      const next = this.unfold(t);
      if (!next) return t;
      t = next;
    }
    return t;
  }
  private unfold(t: Extract<Value, { v: 'wait' }>): Value | null {
    if (!('name' in t.head)) return null;
    this.tick();
    const k = this.known.get(t.head.name);
    if (k?.body) return this.apply(k.body(), ...t.args);
    if (!k?.rec) return null;
    const at = k.rec.params + 1 + k.rec.ctors.length + k.rec.indices;
    if (t.args.length <= at) return null;
    const short: Value = { v: 'wait', head: t.head, args: t.args.slice(0, at + 1) };
    const r = this.reduce(short as Extract<Value, { v: 'wait' }>);
    return r === short ? null : this.apply(r, ...t.args.slice(at + 1));
  }

  // ---------------------------------------------------------------- comparing values

  private same(a: Value, b: Value, n: number): boolean {
    this.tick();
    if (a === b) return true;
    if (a.v === 'wait' && b.v === 'wait' && this.stuck(a, b, n)) return true;
    const x = a.v === 'wait' ? this.unfold(a) : null;
    const y = b.v === 'wait' ? this.unfold(b) : null;
    if (x || y) return this.same(x ? this.force(x) : a, y ? this.force(y) : b, n);
    if (a.v === 'sort' && b.v === 'sort') return a.u === b.u || (!!this.flaws.typeInType && a.u > 0 && b.u > 0);
    if (a.v === 'all' && b.v === 'all') {
      const z = this.local(n, a.a);
      return this.same(a.a, b.a, n) && this.same(a.run(z), b.run(z), n + 1);
    }
    if (a.v === 'fun' || b.v === 'fun') {
      const z = this.local(n, a.v === 'fun' ? a.a : (b as typeof a & { a: Value }).a);
      if (a.v === 'sort' || b.v === 'sort' || a.v === 'all' || b.v === 'all') return false;
      if (a.v === 'fun' && b.v === 'fun' && !this.same(a.a, b.a, n)) return false;
      return this.same(this.apply(a, z), this.apply(b, z), n + 1);
    }
    return false;
  }
  private stuck(a: Extract<Value, { v: 'wait' }>, b: Extract<Value, { v: 'wait' }>, n: number): boolean {
    if (a.args.length !== b.args.length || !this.sameHead(a.head, b.head)) return false;
    return a.args.every((x, i) => this.same(x, b.args[i], n));
  }
  private sameHead(a: Head, b: Head): boolean {
    if ('local' in a || 'local' in b) return 'local' in a && 'local' in b && a.local === b.local;
    if (a.u !== b.u) return false;
    const last = (s: string) => s.slice(s.lastIndexOf('.') + 1);
    return a.name === b.name || (!!this.flaws.shortNames && last(a.name) === last(b.name));
  }
  private local = (n: number, type: Value): Value => ({ v: 'wait', head: { local: n, type }, args: [] });

  // ---------------------------------------------------------------- types

  private type(t: Term, env: readonly Value[], types: readonly Value[]): Value {
    this.tick();
    switch (t.k) {
      case 'var': return types[types.length - 1 - t.i] ?? this.no();
      case 'sort': return !Number.isInteger(t.u) || t.u < 0 ? this.no() : { v: 'sort', u: this.flaws.typeInType ? Math.max(1, t.u) : t.u + 1 };
      case 'const': {
        const k = this.known.get(t.name) ?? this.no();
        return k.rec ? this.recursor(k.rec, t.u ?? 0) : k.type;
      }
      case 'lam': {
        this.universe(t.a, env, types);
        const a = this.run(t.a, env);
        const x = this.local(env.length, a);
        // The result type is found with a stand-in, then rebuilt for whatever is really given.
        const shape = this.readBack(this.type(t.b, [...env, x], [...types, a]), env.length + 1);
        return { v: 'all', x: t.x, a, run: (y) => this.run(shape, [...env, y]) };
      }
      case 'pi': {
        const u = this.universe(t.a, env, types);
        const a = this.run(t.a, env);
        const v = this.universe(t.b, [...env, this.local(env.length, a)], [...types, a]);
        return { v: 'sort', u: v === 0 ? 0 : Math.max(u, v) };
      }
      case 'app': {
        const f = this.force(this.type(t.f, env, types));
        if (f.v !== 'all') return this.no();
        if (!this.same(this.type(t.a, env, types), f.a, env.length)) return this.no();
        return f.run(this.run(t.a, env));
      }
      default: return this.no();
    }
  }
  private universe(t: Term, env: readonly Value[], types: readonly Value[]): number {
    const s = this.force(this.type(t, env, types));
    return s.v === 'sort' ? s.u : this.no();
  }
  /** Turn a value back into a term, for `n` locals in scope. */
  private readBack(t: Value, n: number): Term {
    this.tick();
    switch (t.v) {
      case 'sort': return { k: 'sort', u: t.u };
      case 'fun':
      case 'all': return { k: t.v === 'fun' ? 'lam' : 'pi', x: t.x, a: this.readBack(t.a, n), b: this.readBack(t.run(this.local(n, t.a)), n + 1) };
      default: {
        const h: Term = 'local' in t.head ? { k: 'var', i: n - 1 - t.head.local } : t.head.u === undefined ? { k: 'const', name: t.head.name } : { k: 'const', name: t.head.name, u: t.head.u };
        return t.args.reduce<Term>((f, a) => ({ k: 'app', f, a: this.readBack(a, n) }), h);
      }
    }
  }

  // ---------------------------------------------------------------- declarations

  private add(d: Decl): void {
    if (this.known.has(d.name)) this.no();
    this.universe(d.type, [], []);
    const type = this.run(d.type, []);
    if (d.k === 'axiom') this.known.set(d.name, { type });
    else if (d.k === 'def') {
      if (!this.same(this.type(d.value, [], []), type, 0)) this.no();
      this.known.set(d.name, { type, body: () => this.run(d.value, []) });
    } else this.family(d, type);
  }
  private family(d: Extract<Decl, { k: 'inductive' }>, type: Value): void {
    let t = this.force(type);
    let arity = 0;
    const locals: Value[] = [];
    while (t.v === 'all') {
      const x = this.local(arity++, t.a);
      if (locals.length < d.params) locals.push(x);
      t = this.force(t.run(x));
    }
    if (t.v !== 'sort' || arity < d.params) this.no();
    const level = (t as Extract<Value, { v: 'sort' }>).u;
    const fam: Family = { name: d.name, params: d.params, indices: arity - d.params, ctors: d.ctors, dataOk: level > 0, inner: [] };
    if (!Number.isInteger(d.params) || d.params < 0 || this.known.has(`${d.name}.rec`) || d.ctors.some((c) => c.name === `${d.name}.rec`)) this.no();
    this.known.set(d.name, { type, family: fam });
    try {
      let simple = d.ctors.length < 2;
      const names = new Set<string>();
      for (const c of d.ctors) {
        if (this.known.has(c.name) || names.has(c.name)) this.no();
        names.add(c.name);
        this.universe(c.type, [], []);
        let u = this.force(this.instantiate(this.run(c.type, []), locals));
        let n = d.params;
        const loose: number[] = [];
        const inner: boolean[] = [];
        while (u.v === 'all') {
          const s = this.force(this.typeOfValue(u.a, n));
          const v = s.v === 'sort' ? s.u : this.no();
          if (level > 0 && v > level && !this.flaws.typeInType) this.no();
          if (v > 0) loose.push(n);
          this.ingredient(u.a, d.name, locals, n);
          inner.push(this.recursion(u.a, fam, n) !== null);
          u = this.force(u.run(this.local(n++, u.a)));
        }
        if (u.v !== 'wait' || !('name' in u.head) || u.head.name !== d.name) this.no();
        fam.inner.push(inner);
        const args = (u as Extract<Value, { v: 'wait' }>).args;
        if (args.some((a) => this.occurs(a, d.name, n))) this.no();
        if (locals.some((p, i) => !this.same(p, args[i], n))) this.no();
        const pinned = args.slice(d.params).flatMap((a) => (a.v === 'wait' && 'local' in a.head && !a.args.length ? [a.head.local] : []));
        if (loose.some((l) => !pinned.includes(l))) simple = false;
      }
      fam.dataOk ||= simple;
    } catch (e) {
      this.known.delete(d.name);
      throw e;
    }
    d.ctors.forEach((c, i) => this.known.set(c.name, { type: this.run(c.type, []), ctor: i }));
    this.known.set(`${d.name}.rec`, { type, rec: fam });
  }
  private typeOfValue(t: Value, n: number): Value {
    const env: Value[] = [];
    const types: Value[] = [];
    // Rebuild the scope from the locals the value mentions.
    const found = new Map<number, Value>();
    const look = (x: Value, m: number): void => {
      if (x.v === 'wait') {
        if ('local' in x.head && x.head.local < n && !found.has(x.head.local)) {
          found.set(x.head.local, x.head.type);
          look(x.head.type, m);
        }
        x.args.forEach((a) => look(a, m));
      } else if (x.v !== 'sort') {
        look(x.a, m);
        look(x.run(this.local(m, x.a)), m + 1);
      }
    };
    look(t, n);
    for (let i = 0; i < n; i++) {
      const type = found.get(i) ?? { v: 'sort', u: 0 };
      env.push(this.local(i, type));
      types.push(type);
    }
    return this.type(this.readBack(t, n), env, types);
  }
  private occurs(t: Value, name: string, n: number): boolean {
    if (t.v === 'sort') return false;
    if (t.v === 'wait') return ('name' in t.head && t.head.name === name) || t.args.some((a) => this.occurs(a, name, n));
    return this.occurs(t.a, name, n) || this.occurs(t.run(this.local(n, t.a)), name, n + 1);
  }
  private ingredient(t: Value, name: string, params: readonly Value[], n: number): void {
    t = this.force(t);
    while (t.v === 'all') {
      if (this.occurs(t.a, name, n)) this.no();
      t = this.force(t.run(this.local(n++, t.a)));
    }
    if (!this.occurs(t, name, n)) return;
    if (t.v !== 'wait' || !('name' in t.head) || t.head.name !== name) this.no();
    const { args } = t as Extract<Value, { v: 'wait' }>;
    if (args.some((a) => this.occurs(a, name, n)) || params.some((p, i) => !this.same(p, args[i], n))) this.no();
  }
  private recursor(f: Family, u: number): Value {
    if (!Number.isInteger(u) || u < 0 || (u > 0 && !f.dataOk)) this.no();
    const arrows = (t: Value, count: number, then: (xs: Value[]) => Value, xs: Value[] = []): Value => {
      if (count === 0) return then(xs);
      const p = this.force(t);
      return p.v === 'all' ? { v: 'all', x: p.x, a: p.a, run: (x) => arrows(p.run(x), count - 1, then, [...xs, x]) } : this.no();
    };
    const self = (...xs: Value[]) => this.apply({ v: 'wait', head: { name: f.name }, args: [] }, ...xs);
    const all = (x: string, a: Value, run: (x: Value) => Value): Value => ({ v: 'all', x, a, run });
    const whole = this.known.get(f.name)!.type;
    return arrows(whole, f.params, (ps) => {
      const rest = this.instantiate(whole, ps);
      const motive = arrows(rest, f.indices, (is) => all('t', self(...ps, ...is), () => ({ v: 'sort', u })));
      return all('motive', motive, (m) => {
        const cases = (i: number): Value => {
          if (i === f.ctors.length) return arrows(rest, f.indices, (is) => all('t', self(...ps, ...is), (t) => this.apply(m, ...is, t)));
          return all(f.ctors[i].name, this.minor(f, i, ps, m), () => cases(i + 1));
        };
        return cases(0);
      });
    });
  }
  private minor(f: Family, i: number, ps: Value[], m: Value): Value {
    const go = (t: Value, xs: Value[], again: [Value | null, Value][]): Value => {
      const p = this.force(t);
      if (p.v === 'all') return { v: 'all', x: p.x, a: p.a, run: (x) => go(p.run(x), [...xs, x], [...again, [f.inner[i][xs.length] ? p.a : null, x]]) };
      if (p.v !== 'wait') return this.no();
      const goal = this.apply(m, ...p.args.slice(f.params), this.apply({ v: 'wait', head: { name: f.ctors[i].name }, args: [] }, ...ps, ...xs));
      return again.reduceRight<Value>((g, [a, x]) => {
        const r = a && this.recursion(a, f, 0);
        if (!r) return g;
        const ih = (ys: Value[]): Value => (ys.length === r.outer.length ? this.apply(m, ...r.at(ys), this.apply(x, ...ys)) : { v: 'all', x: r.outer[ys.length].x, a: r.outer[ys.length].a(ys), run: (y) => ih([...ys, y]) });
        return { v: 'all', x: 'ih', a: ih([]), run: () => g };
      }, goal);
    };
    return go(this.instantiate(this.run(f.ctors[i].type, []), ps), [], []);
  }
}
