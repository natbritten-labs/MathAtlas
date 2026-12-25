/**
 * The elaborator: it turns what people write into the full terms the kernel reads. It works out the arguments that were
 * left unsaid, by comparing types that contain gaps. It is much longer than the kernel and may have mistakes in it.
 * That is safe, because everything it produces is checked again.
 */
import { type Family, type Kernel, KernelError, fieldsOf } from './kernel';
import { type Binder, type Command, type Expr, type Span } from './parser';
import { type Decl, type Free, type Term, PROP, app, close, cnst, constants, fresh, lam, lams, metered, open, pi, pis, same, some, sort, spine, tick } from './term';
import { show } from './print';
import { runMoves } from './moves';

export class ElabError extends Error {
  constructor(message: string, public span?: Span) {
    super(message);
  }
}
interface Gap {
  type: Term;
  value?: Term;
}
const OPS: Record<string, string> = { '=': 'Eq', '∧': 'And', '∨': 'Or', '↔': 'Iff', '+': 'add', '*': 'mul', '≤': 'le' };
const nat = (n: number): Term => Array.from({ length: n }).reduce<Term>((t) => app(cnst('Nat.succ'), t), cnst('Nat.zero'));
type Ctx = readonly Free[];
/** How many nodes it may look at for one declaration. */
const NODES = 20_000_000;

/** Carry out every function call whose function is written out, everywhere in the term. */
export function beta(t: Term): Term {
  tick();
  switch (t.k) {
    case 'app': {
      const f = beta(t.f);
      const a = beta(t.a);
      return f.k === 'lam' ? beta(open(f.b, a)) : f === t.f && a === t.a ? t : { k: 'app', f, a };
    }
    case 'pi':
    case 'lam': {
      const a = beta(t.a);
      const b = beta(t.b);
      return a === t.a && b === t.b ? t : { ...t, a, b };
    }
    default: return t;
  }
}
/** Put `by` wherever `what` occurs. */
export function replace(t: Term, what: Term, by: Term): Term {
  if (same(t, what)) return by;
  if (t.k === 'app') return { k: 'app', f: replace(t.f, what, by), a: replace(t.a, what, by) };
  if (t.k === 'pi' || t.k === 'lam') return { ...t, a: replace(t.a, what, by), b: replace(t.b, what, by) };
  return t;
}
const mentions = (t: Term, x: Free) => some(t, (s) => s.k === 'free' && s.id === x.id);

export class Elaborator {
  gaps: Gap[] = [];
  constructor(readonly kernel: Kernel) {
    kernel.begin();
  }
  fail(message: string, span?: Span): never {
    throw new ElabError(message, span);
  }

  // ---------------------------------------------------------------- gaps

  /** A gap that may depend on everything in the context. */
  gap(ctx: Ctx, type: Term): Term {
    this.gaps.push({ type: pis(ctx, type) });
    return app({ k: 'meta', id: this.gaps.length - 1 }, ...ctx);
  }
  fill(gap: Term, ctx: Ctx, value: Term): void {
    const [h] = spine(gap);
    if (h.k === 'meta') this.gaps[h.id].value = lams(ctx, this.tidy(value));
  }
  /** Replace the gaps that have been filled. */
  tidy(t: Term): Term {
    if (!some(t, (s) => s.k === 'meta' && !!this.gaps[s.id].value)) return t;
    const [h, args] = spine(t);
    if (h.k === 'meta' && this.gaps[h.id].value) {
      // Give the filling its arguments here, but leave every other computation in the term alone: it may never end.
      let f = this.gaps[h.id].value!;
      const rest = [...args];
      while (f.k === 'lam' && rest.length) f = open(f.b, rest.shift()!);
      return this.tidy(app(f, ...rest));
    }
    if (t.k === 'app') return { ...t, f: this.tidy(t.f), a: this.tidy(t.a) };
    return t.k === 'pi' || t.k === 'lam' ? { ...t, a: this.tidy(t.a), b: this.tidy(t.b) } : t;
  }
  private attempt(f: () => boolean): boolean {
    const before = this.gaps.map((g) => g.value);
    if (f()) return true;
    before.forEach((v, i) => (this.gaps[i].value = v));
    return false;
  }
  whnf(t: Term): Term {
    for (;;) {
      t = this.kernel.whnf(this.tidy(t));
      const [h] = spine(t);
      if (h.k !== 'meta' || !this.gaps[h.id].value) return t;
    }
  }

  /** Make two terms equal by filling gaps. With `sure`, fill only the gaps that have a single best answer. */
  unify(a: Term, b: Term, sure = false): boolean {
    this.sure = sure;
    const ok = this.attempt(() => this.same(a, b));
    this.sure = false;
    return ok;
  }
  private sure = false;
  private same(a: Term, b: Term): boolean {
    a = this.kernel.settle(this.tidy(a));
    b = this.kernel.settle(this.tidy(b));
    for (;;) {
      if (same(a, b)) return true;
      const [f, xs] = spine(a);
      const [g, ys] = spine(b);
      if (f.k === 'meta' && g.k === 'meta' && f.id === g.id && xs.every((x, i) => same(x, ys[i]))) return true;
      if (f.k === 'meta' && this.solve(f.id, xs, b)) return true;
      if (g.k === 'meta' && this.solve(g.id, ys, a)) return true;
      if (this.attempt(() => this.match(a, b))) return true;
      const x = this.kernel.delta(a);
      const y = this.kernel.delta(b);
      if (!x && !y) return false;
      if (!y || (x && this.kernel.rank(a) >= this.kernel.rank(b))) a = this.kernel.settle(this.tidy(x!));
      else b = this.kernel.settle(this.tidy(y));
    }
  }
  private match(a: Term, b: Term): boolean {
    if (a.k === 'lam' || b.k === 'lam') {
      const l = a.k === 'lam' ? a : (b as Extract<Term, { k: 'lam' }>);
      if (a.k === 'lam' && b.k === 'lam' && !this.same(a.a, b.a)) return false;
      const x = fresh(l.x, l.a);
      return this.same(a.k === 'lam' ? open(a.b, x) : app(a, x), b.k === 'lam' ? open(b.b, x) : app(b, x));
    }
    if (a.k === 'pi' && b.k === 'pi') {
      if (!this.same(a.a, b.a)) return false;
      const x = fresh(a.x, a.a);
      return this.same(open(a.b, x), open(b.b, x));
    }
    // Universe levels are left for the kernel to judge.
    if (a.k === 'sort' && b.k === 'sort') return a.u === b.u || (a.u > 0 && b.u > 0);
    const [f, xs] = spine(a);
    const [g, ys] = spine(b);
    if (!same(f, g) || f.k === 'pi' || f.k === 'sort' || xs.length !== ys.length) return false;
    return xs.every((x, i) => this.same(x, ys[i]));
  }
  /** ?gap x y … = t, where x, y … are different locals, has one best answer: the function that returns t. */
  private solve(id: number, args: Term[], t: Term): boolean {
    args = args.map((a) => this.tidy(a));
    t = this.tidy(t);
    if (some(t, (s) => s.k === 'meta' && s.id === id)) return false;
    const xs = args.filter((a): a is Free => a.k === 'free');
    if (xs.length === args.length && new Set(xs.map((x) => x.id)).size === xs.length) {
      const known = new Set(xs.map((x) => x.id));
      if (some(t, (s) => s.k === 'free' && !known.has(s.id))) return false;
      this.gaps[id].value = lams(xs, t);
      return true;
    }
    // Otherwise try the plainest reading: ?gap … a = f b if ?gap … = f and a = b.
    if (this.sure || t.k !== 'app' || !args.length) return false;
    const fun = app({ k: 'meta', id }, ...args.slice(0, -1));
    const { f, a } = t;
    return this.attempt(() => this.same(args[args.length - 1], a) && this.same(fun, f));
  }

  /** The type of a term that is already known to make sense. */
  typeOf(t: Term): Term {
    switch (t.k) {
      case 'free': return t.type;
      case 'const': return this.kernel.infer(t);
      case 'sort': return sort(t.u + 1);
      case 'meta': return this.gaps[t.id].type;
      case 'app': {
        const f = this.whnf(this.typeOf(t.f));
        return f.k === 'pi' ? open(f.b, t.a) : this.fail('that is not a function');
      }
      case 'lam': {
        const x = fresh(t.x, t.a);
        return pi(t.x, t.a, close(this.typeOf(open(t.b, x)), x), t.implicit);
      }
      case 'pi': {
        const v = this.level(open(t.b, fresh(t.x, t.a)));
        return sort(v === 0 ? 0 : Math.max(v, this.level(t.a)));
      }
      default: return this.fail('a loose variable');
    }
  }
  /** The universe a type lives in. An undecided one is taken to be a proposition. */
  level(type: Term): number {
    const s = this.whnf(this.typeOf(type));
    return s.k === 'sort' ? s.u : 0;
  }

  // ---------------------------------------------------------------- from syntax to terms

  type(ctx: Ctx, e: Expr): Term {
    const [t, s] = this.infer(ctx, e);
    const w = this.whnf(s);
    if (w.k !== 'sort' && !this.unify(w, PROP)) this.fail(`${show(this.tidy(t), 60)} is not a statement or a type`, e);
    return t;
  }
  check(ctx: Ctx, e: Expr, want: Term): Term {
    switch (e.k) {
      case 'hole': return this.gap(ctx, want);
      case 'sorry':
        if (this.level(want) > 0) this.fail(`sorry stands for a missing proof, and here something of type ${show(this.tidy(want), 60)} is wanted`, e);
        return app(cnst('sorry'), want);
      case 'by': return runMoves(this, ctx, want, e);
      case 'match': return this.matchOn(ctx, e, want);
      case 'fun': {
        const w = this.whnf(want);
        if (spine(w)[0].k === 'meta') break; // nothing is known about the type yet, so the function has to say it
        if (w.k !== 'pi') this.fail(`a function is written here, but ${show(w, 80)} is wanted`, e);
        const [b, ...rest] = e.bs;
        if (w.implicit && !b.implicit) break;
        if (b.type) {
          const a = this.type(ctx, b.type);
          if (!this.unify(a, w.a)) this.fail(`${b.x} is said to be of type ${show(this.tidy(a), 60)}, but ${show(this.tidy(w.a), 60)} is wanted`, b.type);
        }
        const x = fresh(b.x, w.a);
        const body = this.check([...ctx, x], rest.length ? { ...e, bs: rest } : e.body, open(w.b, x));
        return lam(x.x, w.a, close(this.tidy(body), x), w.implicit);
      }
    }
    const w = this.whnf(want);
    if (w.k === 'pi' && w.implicit) {
      const x = fresh(w.x, w.a);
      return lam(w.x, w.a, close(this.tidy(this.check([...ctx, x], e, open(w.b, x))), x), true);
    }
    const [t, found] = this.infer(ctx, e, want);
    if (!this.unify(found, want)) this.fail(`${this.words(t)} has type ${show(this.tidy(found), 110)}, but ${show(this.tidy(want), 110)} is wanted`, e);
    return t;
  }
  private words = (t: Term) => show(this.tidy(t), 60);

  infer(ctx: Ctx, e: Expr, want?: Term): [Term, Term] {
    switch (e.k) {
      case 'name':
      case 'app': return this.call(ctx, e, want);
      case 'num': return [nat(e.n), cnst('Nat')];
      case 'sort': return [sort(e.u), sort(e.u + 1)];
      case 'op': {
        if (e.op === '≠') return [pi('_', this.infer(ctx, { ...e, op: '=' })[0], cnst('False')), PROP];
        if (!OPS[e.op]) return this.fail(`the library here does not define ${e.op}`, e);
        return this.call(ctx, { k: 'app', f: { k: 'app', f: { k: 'name', name: OPS[e.op], from: e.from, to: e.to }, a: e.a, from: e.from, to: e.a.to }, a: e.b, from: e.from, to: e.to }, want);
      }
      case 'not': return [pi('_', this.type(ctx, e.a), cnst('False')), PROP];
      case 'arrow': {
        const a = this.type(ctx, e.a);
        const b = this.type(ctx, e.b);
        const t = pi('_', a, close(b, fresh('_', a)));
        return [t, this.typeOf(t)];
      }
      case 'all': {
        const t = this.binders(ctx, e.bs, (c, xs) => pis(xs, this.type(c, e.body), (i) => e.bs[i].implicit));
        return [t, this.typeOf(t)];
      }
      case 'ex': {
        const t = this.binders(ctx, e.bs, (c, xs) => xs.reduceRight((b, x) => app(cnst('Exists'), x.type, lam(x.x, x.type, close(this.tidy(b), x))), this.type(c, e.body)));
        return [t, PROP];
      }
      case 'fun': {
        let body: Term = PROP;
        const t = this.binders(ctx, e.bs, (c, xs) => {
          const [b, type] = this.infer(c, e.body);
          body = pis(xs, this.tidy(type), (i) => e.bs[i].implicit);
          return lams(xs, this.tidy(b), (i) => e.bs[i].implicit);
        });
        return [t, body];
      }
      case 'as': {
        const type = this.type(ctx, e.type);
        return [this.check(ctx, e.a, type), type];
      }
      default: {
        if (want) return [this.check(ctx, e, want), want];
        return this.fail('say what this should prove or produce, as in (… : type)', e);
      }
    }
  }
  binders<T>(ctx: Ctx, bs: readonly Binder[], then: (ctx: Ctx, xs: Free[]) => T): T {
    const xs: Free[] = [];
    for (const b of bs) {
      const c = [...ctx, ...xs];
      xs.push(fresh(b.x, b.type ? this.tidy(this.type(c, b.type)) : this.gap(c, sort(1))));
    }
    const out = then([...ctx, ...xs], xs);
    return out;
  }
  head(ctx: Ctx, e: Extract<Expr, { k: 'name' }>): Term {
    for (let i = ctx.length - 1; i >= 0; i--) if (ctx[i].x === e.name) return ctx[i];
    if (this.kernel.env.has(e.name)) return e.name.endsWith('.rec') ? cnst(e.name, e.level ?? 1) : cnst(e.name);
    const rec = e.name.replace(/\.ind$/, '.rec');
    if (rec !== e.name && this.kernel.env.has(rec)) return cnst(rec, 0);
    return this.fail(`nothing here is called ${e.name}`, e);
  }
  /** A name given some arguments. Unsaid arguments become gaps, which the other arguments then fill. */
  private call(ctx: Ctx, e: Expr, want?: Term, whole = true): [Term, Term] {
    const args: Expr[] = [];
    let h = e;
    while (h.k === 'app') {
      args.unshift(h.a);
      h = h.f;
    }
    const explicit = h.k === 'name' && h.explicit;
    let t: Term;
    let type: Term;
    if (h.k === 'name') {
      t = this.head(ctx, h);
      type = this.typeOf(t);
    } else [t, type] = this.infer(ctx, h);
    const todo: { gap: Term; e: Expr; type: Term }[] = [];
    const settle = (x: (typeof todo)[number]) => {
      const a = this.check(ctx, x.e, this.tidy(x.type));
      if (!this.unify(x.gap, a)) this.fail(`${this.words(a)} does not fit with the other arguments: ${this.words(x.gap)} was expected`, x.e);
    };
    /** Read the arguments collected so far, the clearest first: each one says something about the others. */
    const settleAll = () => {
      while (todo.length) {
        const vague = ({ e: x, type: t }: (typeof todo)[number]): number => {
          const type = this.tidy(t);
          const undecided = some(type, (s) => s.k === 'meta');
          if (undecided && spine(type)[0].k === 'meta') return 2;
          return undecided && (x.k === 'by' || x.k === 'match' || (x.k === 'fun' && x.bs.some((b) => !b.type))) ? 1 : 0;
        };
        const scores = todo.map(vague);
        const [x] = todo.splice(scores.indexOf(Math.min(...scores)), 1);
        settle(x);
      }
    };
    let i = 0;
    for (;;) {
      let next: Term = type.k === 'pi' ? type : i < args.length ? this.whnf(type) : type;
      if (next.k !== 'pi' && i < args.length && todo.length) {
        settleAll();
        next = this.whnf(type);
      }
      if (next.k !== 'pi') break;
      if (next.implicit && !explicit) {
        if (i >= args.length && !whole) break;
      } else if (i >= args.length) break;
      const g = this.gap(ctx, next.a);
      if (!next.implicit || explicit) todo.push({ gap: g, e: args[i++], type: next.a });
      t = app(t, g);
      type = open(next.b, g);
    }
    if (i < args.length) this.fail(`${this.words(t)} is not a function, so it cannot be given ${args.length - i === 1 ? 'another argument' : 'more arguments'}`, args[i]);
    if (want && todo.length) this.unify(type, want, true);
    settleAll();
    return [this.tidy(t), this.tidy(type)];
  }
  /** Like infer, but leaves trailing unsaid arguments to the caller. */
  inferOpen(ctx: Ctx, e: Expr): [Term, Term] {
    return e.k === 'name' || e.k === 'app' ? this.call(ctx, e, undefined, false) : this.infer(ctx, e);
  }

  // ---------------------------------------------------------------- taking things apart

  /**
   * Use the recursor of the type of `on` to prove `want`. Each case is handed to `then`, which returns its proof.
   * Facts in the context that mention `on` are carried along. With `tidyUp`, what was taken apart leaves the context.
   */
  eliminate(ctx: Ctx, on: Term, want: Term, span: Span | undefined, then: (f: Family, i: number, ctx: Ctx, names: { fields: string[]; again: string[] }, goal: (xs: string[]) => { ctx: Ctx; type: Term; close: (t: Term) => Term }) => Term, tidyUp = false): Term {
    on = this.tidy(on);
    want = this.tidy(want);
    const type = this.whnf(this.typeOf(on));
    const [h, args] = spine(type);
    const f = h.k === 'const' ? this.kernel.env.get(h.name)?.family : undefined;
    if (!f || h.k !== 'const' || this.kernel.env.get(h.name)!.kind !== 'type') return this.fail(`${show(type, 60)} was not built from cases, so it cannot be taken apart`, span);
    const params = args.slice(0, f.params);
    const indices = args.slice(f.params);
    const vars = [...indices, on].filter((x): x is Free => x.k === 'free');
    if (indices.some((x) => x.k !== 'free') || new Set(vars.map((v) => v.id)).size !== vars.length) return this.fail(`${show(type, 60)} is too special to take apart here. Use rw for an equation`, span);
    const carried = ctx.filter((x) => !vars.includes(x) && vars.some((v) => mentions(x.type, v)));
    const goal = pis(carried, want);
    let body = goal;
    const ys: Free[] = [];
    let t = open2(this.kernel.env.get(f.name)!.type, params);
    for (const ix of indices) {
      t = this.kernel.whnf(t);
      const y = fresh((ix as Free).x, (t as Extract<Term, { k: 'pi' }>).a);
      ys.push(y);
      body = replace(body, ix, y);
      t = open((t as Extract<Term, { k: 'pi' }>).b, y);
    }
    const y = fresh(on.k === 'free' ? on.x : 't', app(cnst(f.name), ...params, ...ys));
    body = replace(body, on, y);
    const motive = lams([...ys, y], body);
    const level = this.level(goal);
    let rec = this.kernel.recursorType(f, level);
    for (const a of [...params, motive]) rec = open((rec as Extract<Term, { k: 'pi' }>).b, a);
    const cases = f.ctors.map((_, i) => {
      const { fields } = fieldsOf(f, i, params);
      const again = fields.filter((_, j) => f.again[i][j]);
      const shape = { fields: fields.map((x) => x.x), again: again.map((x) => `${x.x}_ih`) };
      const start = beta((rec as Extract<Term, { k: 'pi' }>).a);
      const kept = tidyUp ? ctx.filter((x) => !vars.includes(x) && !carried.includes(x)) : ctx;
      const out = then(f, i, kept, shape, (xs) => {
        let u = start;
        const news: Free[] = [];
        for (let j = 0; j < fields.length + again.length + carried.length; j++) {
          const p = (u.k === 'pi' ? u : this.whnf(u)) as Extract<Term, { k: 'pi' }>;
          const x = fresh(xs[j] ?? (j < fields.length ? shape.fields[j] : j < fields.length + again.length ? shape.again[j - fields.length] : carried[j - fields.length - again.length].x), p.a);
          news.push(x);
          u = open(p.b, x);
        }
        return { ctx: [...kept, ...news], type: u, close: (t) => lams(news, this.tidy(t)) };
      });
      rec = open((rec as Extract<Term, { k: 'pi' }>).b, out);
      return out;
    });
    return app(cnst(`${f.name}.rec`, level), ...params, motive, ...cases, ...indices, on, ...carried);
  }
  private matchOn(ctx: Ctx, e: Extract<Expr, { k: 'match' }>, want: Term): Term {
    const [on] = this.infer(ctx, e.on);
    const used = new Set<string>();
    const out = this.eliminate(ctx, on, want, e.on, (f, i, _kept, shape, goal) => {
      const short = f.ctors[i].name.split('.').pop()!;
      const c = e.cases.find((x) => x.ctor === short || x.ctor === f.ctors[i].name);
      if (!c) return this.fail(`the case ${short} is missing`, e);
      used.add(c.ctor);
      const room = shape.fields.length + shape.again.length;
      if (c.xs.length > room || c.xs.length < shape.fields.length) this.fail(`${short} brings ${shape.fields.length} ${shape.fields.length === 1 ? 'thing' : 'things'}${shape.again.length ? `, and ${shape.again.length} more for what is already known about them` : ''}`, c);
      const g = goal(c.xs);
      return g.close(this.check(g.ctx, c.body, g.type));
    });
    const extra = e.cases.find((c) => !used.has(c.ctor));
    if (extra) this.fail(`there is no case called ${extra.ctor}`, extra);
    return out;
  }
  finish(t: Term, span?: Span): Term {
    t = this.tidy(t);
    if (some(t, (s) => s.k === 'meta')) this.fail('something was left unsaid that cannot be worked out from the rest', span);
    return t;
  }
}
const open2 = (t: Term, args: readonly Term[]): Term => args.reduce((u, a) => (u.k === 'pi' ? open(u.b, a) : u), t);

/** Turn a command into a declaration, ready for the kernel. */
export const elaborate = (c: Command, kernel: Kernel): Decl => metered(NODES, () => build(c, kernel));
function build(c: Command, kernel: Kernel): Decl {
  const inner = kernel.fork();
  const el = new Elaborator(inner);
  try {
    if (c.k === 'inductive') {
      return el.binders([], c.bs, (ctx, ps) => {
        const type = el.finish(pis(ps, el.type(ctx, c.type), (i) => c.bs[i].implicit), c.type);
        inner.env.set(c.name, { type, kind: 'axiom' });
        const ctors = c.ctors.map((k) => {
          return { name: k.name, type: el.finish(pis(ps, el.type(ctx, k.type), () => true), k.type) };
        });
        return { k: 'inductive' as const, name: c.name, params: ps.length, type, ctors };
      });
    }
    return el.binders([], c.bs, (ctx, xs): Decl => {
      const hide = (i: number) => c.bs[i].implicit;
      if (c.k === 'axiom') return { k: 'axiom', name: c.name, type: el.finish(pis(xs, el.type(ctx, c.type), hide), c.type) };
      let type: Term;
      let value: Term;
      if (c.type) {
        const want = el.tidy(el.type(ctx, c.type));
        const whole = pis(xs, want, hide);
        // The name being defined is known here, so that it is the kernel that refuses a circle.
        if (!some(whole, (s) => s.k === 'meta')) inner.env.set(c.name, { type: whole, kind: 'axiom' });
        value = el.check(ctx, c.value, want);
        type = want;
      } else [value, type] = el.infer(ctx, c.value);
      type = el.finish(pis(xs, el.tidy(type), hide), c.type ?? c.value);
      return { k: 'def', name: c.name, type, value: el.finish(lams(xs, el.tidy(value), hide), c.value), theorem: c.k === 'theorem' };
    });
  } catch (e) {
    // Trouble while working something out is reported as the elaborator's, whichever part noticed it.
    if (e instanceof KernelError && e.rule !== 'limit') throw new ElabError(e.message, c);
    throw e;
  }
}

/** Everything a declaration rests on that was assumed and not proved, including through the theorems it uses. */
export function assumptions(kernel: Kernel, name: string): string[] {
  const seen = new Set<string>();
  const out = new Set<string>();
  const visit = (n: string) => {
    if (seen.has(n)) return;
    seen.add(n);
    const e = kernel.env.get(n);
    if (!e) return;
    if (e.kind === 'axiom') out.add(n);
    constants(e.type).forEach(visit);
    if (e.value) constants(e.value).forEach(visit);
    e.family?.ctors.forEach((c) => constants(c.type).forEach(visit));
  };
  visit(name);
  return [...out];
}
