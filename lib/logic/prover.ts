/** Automatic help: a goal-directed search for natural-deduction proofs, trying short ones first. Its answers go to the kernel. */
import { type Formula, type Term, BOT, allNames, freshName, imp, isQuantified, key, not, showTerm, subst, termVars, v, walk } from './formula';
import { type Context, type Proof, parts } from './kernel';

export interface SearchOptions {
  classical: boolean;
  /** Give up after looking at this many goals. */
  budget?: number;
  maxDepth?: number;
}
export type ProofSearch =
  | { status: 'proved'; proof: Proof; looked: number }
  /** Every way was tried and none works: only possible without quantifiers. */
  | { status: 'unprovable'; looked: number }
  | { status: 'gave-up'; looked: number };
class OutOfBudget extends Error {}

interface Hyp {
  h: string;
  f: Formula;
  k: string;
}

/** Terms already mentioned, which are the ones worth trying. */
function termsIn(fs: readonly Formula[]): Term[] {
  const out = new Map<string, Term>();
  for (const f of fs) {
    const bound: string[] = [];
    const term = (t: Term) => {
      if (![...termVars(t)].some((x) => bound.includes(x))) out.set(showTerm(t), t);
      if (t.t === 'fn') t.args.forEach(term);
    };
    const go = (g: Formula) => {
      if (g.k === 'atom') g.args.forEach(term);
      else if (isQuantified(g)) {
        bound.push(g.v);
        go(g.a);
        bound.pop();
      } else {
        if ('a' in g) go(g.a);
        if ('b' in g) go(g.b);
      }
    };
    go(f);
  }
  return [...out.values()].sort((a, b) => showTerm(a).length - showTerm(b).length);
}

function search(hyps: Context, goal: Formula, classical: boolean, maxDepth: number, budget: { left: number }): { proof: Proof | null; cut: boolean } {
  let cut = false;
  let names = 0;
  const used = new Set(hyps.map(([h]) => h));
  const name = () => {
    let h: string;
    do h = `h${++names}`;
    while (used.has(h));
    return h;
  };
  const fresh = (base: string, ctx: readonly Hyp[], g: Formula) => freshName(base, new Set([...ctx.flatMap((x) => [...allNames(x.f)]), ...allNames(g)]));
  const has = (ctx: readonly Hyp[], f: Formula) => {
    const k = key(f);
    return ctx.find((x) => x.k === k);
  };
  const hyp = (x: Hyp): Proof => ({ r: 'hyp', h: x.h });
  const mk = (h: string, f: Formula): Hyp => ({ h, f, k: key(f) });
  /** `done` lists hypotheses already taken apart; `path` the goals being worked on since the hypotheses last grew. */
  const go = (ctx: readonly Hyp[], g: Formula, depth: number, done: ReadonlySet<string>, path: ReadonlySet<string>): Proof | null => {
    if (--budget.left < 0) throw new OutOfBudget();
    const direct = has(ctx, g);
    if (direct) return hyp(direct);
    const absurd = ctx.find((x) => x.f.k === 'bot');
    if (absurd) return { r: 'botE', p: hyp(absurd), f: g };
    if (g.k === 'top') return { r: 'topI' };
    const add = (f: Formula, p: Proof, extra: ReadonlySet<string> = done): Proof | null => {
      const x = mk(name(), f);
      const q = go([...ctx, x], g, depth, extra, new Set());
      return q && { r: 'have', h: x.h, f, p, q };
    };
    // Steps that never lose anything.
    for (const x of ctx) {
      const f = x.f;
      if (f.k === 'and') {
        if (!has(ctx, f.a)) return add(f.a, { r: 'andE1', p: hyp(x) });
        if (!has(ctx, f.b)) return add(f.b, { r: 'andE2', p: hyp(x) });
      } else if (f.k === 'iff') {
        if (!has(ctx, imp(f.a, f.b))) return add(imp(f.a, f.b), { r: 'iffE1', p: hyp(x) });
        if (!has(ctx, imp(f.b, f.a))) return add(imp(f.b, f.a), { r: 'iffE2', p: hyp(x) });
      } else if (f.k === 'imp') {
        const a = has(ctx, f.a);
        if (a && !has(ctx, f.b)) return add(f.b, { r: 'impE', p: hyp(x), q: hyp(a) });
      } else if (f.k === 'not') {
        const a = has(ctx, f.a);
        if (a) return g.k === 'bot' ? { r: 'notE', p: hyp(x), q: hyp(a) } : { r: 'botE', p: { r: 'notE', p: hyp(x), q: hyp(a) }, f: g };
      }
    }
    if (g.k === 'imp' || g.k === 'not') {
      const x = mk(name(), g.a);
      // Supposing something already known adds nothing, and must not reset the watch for going round in circles.
      const old = has(ctx, g.a);
      const p = go(old ? ctx : [...ctx, x], g.k === 'imp' ? g.b : BOT, depth, done, old ? path : new Set());
      return p && { r: g.k === 'imp' ? 'impI' : 'notI', h: x.h, f: g.a, p };
    }
    if (g.k === 'all') {
      const x = fresh(g.v, ctx, g);
      const p = go(ctx, subst(g.a, g.v, v(x)), depth, done, path);
      return p && { r: 'allI', x, v: g.v, f: g.a, p };
    }
    for (const x of ctx)
      if (x.f.k === 'ex' && !done.has(x.h)) {
        const y = fresh(x.f.v, ctx, g);
        const z = mk(name(), subst(x.f.a, x.f.v, v(y)));
        const q = go([...ctx, z], g, depth, new Set([...done, x.h]), new Set());
        return q && { r: 'exE', p: hyp(x), x: y, h: z.h, q };
      }
    if (g.k === 'and' || g.k === 'iff') {
      const [a, b] = g.k === 'and' ? [g.a, g.b] : [imp(g.a, g.b), imp(g.b, g.a)];
      const p = go(ctx, a, depth, done, path);
      const q = p && go(ctx, b, depth, done, path);
      return q && { r: g.k === 'and' ? 'andI' : 'iffI', p: p!, q };
    }
    for (const x of ctx)
      if (x.f.k === 'or' && !has(ctx, x.f.a) && !has(ctx, x.f.b)) {
        const a = mk(name(), x.f.a);
        const b = mk(name(), x.f.b);
        const q = go([...ctx, a], g, depth, done, new Set());
        const s = q && go([...ctx, b], g, depth, done, new Set());
        return s && { r: 'orE', p: hyp(x), h: a.h, q: q!, k: b.h, s };
      }
    // From here on there are choices.
    const here = key(g);
    if (path.has(here)) return null;
    if (depth === 0) {
      cut = true;
      return null;
    }
    const next = new Set([...path, here]);
    const d = depth - 1;
    if (g.k === 'or') {
      const p = go(ctx, g.a, d, done, next);
      if (p) return { r: 'orI1', p, f: g.b };
      const q = go(ctx, g.b, d, done, next);
      if (q) return { r: 'orI2', p: q, f: g.a };
    }
    let terms: Term[] | null = null;
    const known = () => {
      terms ??= termsIn([...ctx.map((x) => x.f), g]);
      return terms.length ? terms.slice(0, 12) : [v(fresh('x', ctx, g))];
    };
    if (g.k === 'ex')
      for (const t of known()) {
        const p = go(ctx, subst(g.a, g.v, t), d, done, next);
        if (p) return { r: 'exI', f: g, t, p };
      }
    for (const x of ctx) {
      const f = x.f;
      if (f.k === 'all')
        for (const t of known()) {
          const inst = subst(f.a, f.v, t);
          if (has(ctx, inst)) continue;
          const y = mk(name(), inst);
          const q = go([...ctx, y], g, d, done, new Set());
          if (q) return { r: 'have', h: y.h, f: inst, p: { r: 'allE', p: hyp(x), t }, q };
        }
      if (f.k === 'imp' && !has(ctx, f.b)) {
        const p = go(ctx, f.a, d, done, next);
        if (p) {
          const y = mk(name(), f.b);
          const q = go([...ctx, y], g, d, done, new Set());
          if (q) return { r: 'have', h: y.h, f: f.b, p: { r: 'impE', p: hyp(x), q: p }, q };
        }
      }
      if (f.k === 'not') {
        const p = go(ctx, f.a, d, done, next);
        if (p) return g.k === 'bot' ? { r: 'notE', p: hyp(x), q: p } : { r: 'botE', p: { r: 'notE', p: hyp(x), q: p }, f: g };
      }
    }
    if (classical && g.k !== 'bot' && !has(ctx, not(g))) {
      const x = mk(name(), not(g));
      const p = go([...ctx, x], BOT, d, done, new Set());
      if (p) return { r: 'raa', h: x.h, f: g, p };
    }
    return null;
  };
  return { proof: go(hyps.map(([h, f]) => mk(h, f)), goal, maxDepth, new Set(), new Set()), cut };
}

/** Look for a proof, constructive ones first, then with proof by contradiction if that is allowed. */
export function prove(hyps: Context, goal: Formula, { classical, budget = 60_000, maxDepth = 14 }: SearchOptions): ProofSearch {
  let quantified = false;
  for (const f of [goal, ...hyps.map(([, h]) => h)]) walk(f, (g) => (quantified ||= isQuantified(g)));
  let looked = 0;
  let exhausted = false;
  for (const mode of classical ? [false, true] : [false]) {
    const purse = { left: classical && !mode ? Math.floor(budget / 4) : budget };
    const start = purse.left;
    exhausted = false;
    try {
      for (let d = 0; d <= maxDepth; d++) {
        const r = search(hyps, goal, mode, d, purse);
        if (r.proof) return { status: 'proved', proof: tidy(r.proof), looked: looked + start - purse.left };
        if (!r.cut) {
          exhausted = true;
          break;
        }
      }
    } catch (e) {
      if (!(e instanceof OutOfBudget)) throw e;
    }
    looked += start - Math.max(0, purse.left);
  }
  return { status: exhausted && !quantified ? 'unprovable' : 'gave-up', looked };
}

const uses = (p: Proof, h: string): number => {
  if (p.r === 'hyp') return p.h === h ? 1 : 0;
  return parts(p).reduce((n, q) => n + uses(q, h), 0);
};
export function mapParts(p: Proof, f: (q: Proof) => Proof): Proof {
  if (!('p' in p)) return p;
  const out = { ...p, p: f(p.p) } as Proof;
  if ('q' in out) out.q = f(out.q);
  if ('s' in out) out.s = f(out.s);
  return out;
}
/** Put a proof in place of a hypothesis. Names of hypotheses are never reused by the search, so nothing is captured. */
export const plug = (p: Proof, h: string, by: Proof): Proof => (p.r === 'hyp' ? (p.h === h ? by : p) : mapParts(p, (q) => plug(q, h, by)));

/** Drop named steps that are used at most once or are too short to be worth a name, and skip unused ones. */
function tidy(p: Proof): Proof {
  const q = mapParts(p, tidy);
  if (q.r !== 'have') return q;
  const n = uses(q.q, q.h);
  if (n === 0) return q.q;
  const short = q.p.r === 'hyp' || ('p' in q.p && !('q' in q.p) && q.p.p.r === 'hyp') || ('q' in q.p && q.p.r !== 'have' && q.p.p.r === 'hyp' && q.p.q.r === 'hyp');
  return n === 1 || short ? plug(q.q, q.h, q.p) : q;
}
