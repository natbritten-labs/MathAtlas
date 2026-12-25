/**
 * The moves of the proof assistant (tactics, in the usual jargon). Each fills one gap in the proof and may leave new
 * ones. Moves are not trusted either: a finished proof is a term like any other, and the kernel checks it.
 */
import { ElabError, type Elaborator, beta, replace } from './elaborate';
import type { Expr, Move, Span } from './parser';
import { type Free, type Term, app, close, cnst, constants, fresh, lam, open, same, some, spine, uses } from './term';
import { show } from './print';

export interface Goal {
  gap: Term;
  ctx: readonly Free[];
  type: Term;
}
const freeName = (ctx: readonly Free[], x: string): string => {
  let name = x === '_' ? 'h' : x;
  while (ctx.some((y) => y.x === name)) name += '′';
  return name;
};

/** Perform one move on the first goal. Returns the goals that are left. */
export function perform(el: Elaborator, goals: readonly Goal[], m: Move): Goal[] {
  const [g, ...rest] = goals;
  if (!g) throw new ElabError('there is nothing left to prove', m);
  const { ctx } = g;
  const type = el.tidy(g.type);
  const goal = (c: readonly Free[], t: Term): Goal => ({ gap: el.gap(c, t), ctx: c, type: t });
  const fill = (t: Term) => el.fill(g.gap, ctx, t);
  const fail = (s: string, at: Span = m): never => {
    throw new ElabError(s, at);
  };
  /** Use `t : type`, leaving a goal for each argument that the target does not settle. */
  const supply = (t: Term, found: Term, at: Span): Goal[] => {
    const made: Goal[] = [];
    for (let i = 0; i < 24; i++) {
      if (!(i === 0 && found.k === 'pi' && type.k !== 'pi') && el.unify(found, type)) {
        fill(t);
        const left = made.filter((x) => spine(el.tidy(x.gap))[0].k === 'meta').map((x) => ({ ...x, type: el.tidy(x.type) }));
        // A gap that another goal mentions, such as which number, is settled by proving that goal.
        const id = (x: Goal) => (spine(el.tidy(x.gap))[0] as Extract<Term, { k: 'meta' }>).id;
        return left.filter((x) => !left.some((y) => y !== x && some(y.type, (s) => s.k === 'meta' && s.id === id(x))));
      }
      const p = found.k === 'pi' ? found : el.whnf(found);
      if (p.k !== 'pi') break;
      const next = goal(ctx, p.a);
      made.push(next);
      t = app(t, next.gap);
      found = open(p.b, next.gap);
    }
    return fail(`that ends in ${show(el.tidy(found), 90)}, which does not match the goal ${show(type, 90)}`, at);
  };
  const byName = (name: string): Goal[] => supply(cnst(name), el.typeOf(cnst(name)), m);

  switch (m.m) {
    case 'intro': {
      let c = [...ctx];
      let t = type;
      const xs: Free[] = [];
      const names = m.xs?.length ? m.xs : [undefined];
      for (const n of names) {
        const p = t.k === 'pi' ? t : el.whnf(t);
        if (p.k !== 'pi') return fail(`the goal ${show(t, 90)} is not a “for all” or an “if … then”, so there is nothing to bring in`);
        const x = fresh(n ?? freeName(c, uses(p.b) ? p.x : p.x === '_' ? 'h' : p.x), p.a);
        xs.push(x);
        c = [...c, x];
        t = open(p.b, x);
      }
      const next = goal(c, t);
      fill(xs.reduceRight((b, x) => lam(x.x, x.type, close(b, x)), next.gap));
      return [next, ...rest];
    }
    case 'exact': {
      const t = el.check(ctx, m.e!, type);
      fill(el.finish(t, m.e));
      return rest;
    }
    case 'apply': {
      const [t, found] = el.inferOpen(ctx, m.e!);
      return [...supply(t, el.tidy(found), m.e!), ...rest];
    }
    case 'assumption': {
      for (const x of [...ctx].reverse())
        if (el.unify(x.type, type)) {
          fill(x);
          return rest;
        }
      return fail('nothing you know is exactly the goal');
    }
    case 'rfl': {
      const w = el.whnf(type);
      const [h, args] = spine(w);
      if (h.k !== 'const' || h.name !== 'Eq' || args.length !== 3) return fail('rfl proves equations, and the goal is not one');
      if (!el.unify(args[1], args[2])) return fail(`the two sides, ${show(args[1], 60)} and ${show(args[2], 60)}, do not compute to the same thing`);
      fill(app(cnst('Eq.refl'), args[0], args[1]));
      return rest;
    }
    case 'constructor':
    case 'left':
    case 'right': {
      const [h] = spine(el.whnf(type));
      const f = h.k === 'const' ? el.kernel.env.get(h.name)?.family : undefined;
      if (!f || h.k !== 'const') return fail(`${show(type, 90)} is not put together from pieces`);
      if (m.m === 'constructor') {
        if (f.ctors.length !== 1) return fail(f.ctors.length ? `${f.name} can be made in ${f.ctors.length} ways: say which one to apply` : `nothing makes ${f.name}`);
        return [...byName(f.ctors[0].name), ...rest];
      }
      if (f.ctors.length !== 2) return fail('left and right are for a goal with two ways to win, such as an “or”');
      return [...byName(f.ctors[m.m === 'left' ? 0 : 1].name), ...rest];
    }
    case 'exists': {
      const [h, args] = spine(el.whnf(type));
      if (h.k !== 'const' || h.name !== 'Exists') return fail('the goal is not a “there exists”');
      const t = el.finish(el.check(ctx, m.e!, args[0]), m.e);
      const next = goal(ctx, beta(app(args[1], t)));
      fill(app(cnst('Exists.intro'), args[0], args[1], t, next.gap));
      return [next, ...rest];
    }
    case 'have': {
      const t = el.finish(el.type(ctx, m.type!), m.type);
      const first = goal(ctx, t);
      const x = fresh(m.xs![0], t);
      const then = goal([...ctx, x], type);
      fill(app(lam(x.x, t, close(then.gap, x)), first.gap));
      return [first, then, ...rest];
    }
    case 'cases':
    case 'induction': {
      const [on] = el.infer(ctx, m.e!);
      const next: Goal[] = [];
      let used = 0;
      // The parts of a number n are numbers, and one of them may as well take over its name.
      const spare = on.k === 'free' && el.level(on.type) > 0 ? on.x : 'h';
      fill(
        el.eliminate(ctx, on, type, m.e, (_f, _i, kept, shape, open) => {
          const given = m.xs ?? [];
          const names = shape.fields.map((x) => given[used++] ?? freeName(kept, x === '_' ? spare : x));
          // Without induction the extra knowledge is still there in the term, but it is left out of the names.
          const again = shape.again.map((x) => (m.m === 'induction' ? given[used++] ?? (shape.again.length === 1 ? freeName(kept, 'ih') : x) : `_${x}`));
          const c = open([...names, ...again]);
          const g2 = goal(c.ctx, beta(el.tidy(c.type)));
          next.push(g2);
          return c.close(g2.gap);
        }, true),
      );
      return [...next, ...rest];
    }
    case 'rw': {
      let [t, found] = el.inferOpen(ctx, m.e!);
      for (let i = 0; ; i++) {
        found = found.k === 'pi' ? found : el.whnf(found);
        if (found.k !== 'pi' || i > 24) break;
        const gap = el.gap(ctx, found.a);
        t = app(t, gap);
        found = open(found.b, gap);
      }
      const [h, args] = spine(found);
      if (h.k !== 'const' || h.name !== 'Eq') return fail(`rw needs an equation, and this is ${show(el.tidy(found), 90)}`, m.e);
      const [A, l, r] = args;
      const [from, to] = m.back ? [r, l] : [l, r];
      let hit: Term | null = null;
      const look = (s: Term): boolean => {
        const flexible = spine(el.tidy(from))[0].k === 'meta';
        if (!flexible && !some(s, (x) => x.k === 'var') && shape(s) === shape(el.tidy(from)) && el.unify(from, s)) {
          hit = s;
          return true;
        }
        if (s.k === 'app') return look(s.f) || look(s.a);
        return (s.k === 'pi' || s.k === 'lam') && (look(s.a) || look(s.b));
      };
      if (!look(type)) return fail(`${show(el.tidy(from), 60)} does not appear in the goal`, m.e);
      const x = fresh('x', A);
      const P = lam('x', el.tidy(A), close(replace(type, hit!, x), x));
      if (some(el.tidy(to), (s) => s.k === 'meta')) return fail('part of the equation is still undecided. Say which numbers to use', m.e);
      const next = goal(ctx, beta(app(P, el.tidy(to))));
      fill(app(cnst(m.back ? 'rewrite_back' : 'rewrite'), el.tidy(A), el.tidy(l), el.tidy(r), P, el.finish(t, m.e), next.gap));
      const [e, sides] = spine(el.tidy(next.type));
      if (e.k === 'const' && e.name === 'Eq' && same(sides[1], sides[2])) {
        el.fill(next.gap, ctx, app(cnst('Eq.refl'), sides[0], sides[1]));
        return rest;
      }
      return [next, ...rest];
    }
    case 'compute': {
      const t = simplify(el, type);
      if (same(t, type)) return fail('there is nothing to compute here');
      const next = goal(ctx, t);
      fill(next.gap);
      return [next, ...rest];
    }
    case 'sorry':
      fill(app(cnst('sorry'), type));
      return rest;
  }
}
const shape = (t: Term): string => {
  const [h, args] = spine(t);
  return `${h.k === 'const' ? h.name : h.k === 'free' ? h.id : h.k}/${args.length}`;
};

/** Compute inside a goal, but only where a definition gets somewhere, and write the answer with the names it had. */
function simplify(el: Elaborator, t: Term): Term {
  t = beta(t);
  if (t.k === 'pi' || t.k === 'lam') {
    const a = simplify(el, t.a);
    const x = fresh(t.x, a);
    return { ...t, a, b: close(simplify(el, open(t.b, x)), x) };
  }
  if (t.k !== 'app') return t;
  const [h, raw] = spine(t);
  const args = raw.map((a) => simplify(el, a));
  const now = app(h, ...args);
  if (h.k !== 'const') return now;
  const value = el.kernel.env.get(h.name)?.value;
  if (!value) return now;
  const out = el.kernel.settle(app(value, ...args));
  // Fold what is left of the recursion back into the name it came from.
  let folded = beta(out);
  args.forEach((a, i) => {
    const [c, given] = spine(a);
    if (c.k !== 'const' || el.kernel.env.get(c.name)?.kind !== 'constructor') return;
    for (const y of given) {
      const smaller = args.map((z, j) => (j === i ? y : z));
      // First with all the arguments, then with fewer, for a function that returns a function.
      for (let n = args.length; n > i; n--) {
        const written = el.kernel.settle(app(value, ...smaller.slice(0, n)));
        if (written.k !== 'free' && written.k !== 'const') folded = replace(folded, beta(written), app(h, ...smaller.slice(0, n)));
      }
    }
  });
  const [k] = spine(folded);
  if (k.k === 'const' && el.kernel.env.get(k.name)?.kind === 'recursor') return now;
  return same(folded, now) || constants(folded).size > 12 ? now : simplify(el, folded);
}

export function runMoves(el: Elaborator, ctx: readonly Free[], want: Term, e: Extract<Expr, { k: 'by' }>): Term {
  const root = el.gap(ctx, want);
  let goals: Goal[] = [{ gap: root, ctx, type: want }];
  for (const m of e.moves) goals = perform(el, goals, m);
  if (goals.length) throw new ElabError(`${goals.length === 1 ? 'one goal is' : `${goals.length} goals are`} left. The first is ${show(el.tidy(goals[0].type), 110)}`, { from: e.to - 1, to: e.to });
  return el.tidy(root);
}
