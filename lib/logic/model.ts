/** Finite worlds that first-order sentences can be checked in, and a search for worlds that make sentences true. */
import { type Formula, type Term, freeVars, isBinary, isQuantified, showTerm, signature } from './formula';
import { ClauseList, type Lit } from './sat';

/** A world with things 0 … size−1. */
export interface World {
  size: number;
  holds: (p: string, args: readonly number[]) => boolean;
  /** The thing a constant or function picks out. */
  apply?: (f: string, args: readonly number[]) => number;
}
export type Env = Readonly<Record<string, number>>;

export function termValue(t: Term, w: World, env: Env): number {
  if (t.t === 'var') {
    const x = env[t.name];
    if (x === undefined) throw new Error(`${t.name} does not stand for anything yet`);
    return x;
  }
  if (!w.apply) throw new Error(`nothing here is called ${t.name}`);
  return w.apply(t.name, t.args.map((a) => termValue(a, w, env)));
}

export function truth(f: Formula, w: World, env: Env = {}): boolean {
  switch (f.k) {
    case 'top': return true;
    case 'bot': return false;
    case 'atom': {
      const args = f.args.map((a) => termValue(a, w, env));
      return f.p === '=' ? args[0] === args[1] : w.holds(f.p, args);
    }
    case 'not': return !truth(f.a, w, env);
    case 'and': return truth(f.a, w, env) && truth(f.b, w, env);
    case 'or': return truth(f.a, w, env) || truth(f.b, w, env);
    case 'imp': return !truth(f.a, w, env) || truth(f.b, w, env);
    case 'iff': return truth(f.a, w, env) === truth(f.b, w, env);
    case 'all':
      for (let i = 0; i < w.size; i++) if (!truth(f.a, w, { ...env, [f.v]: i })) return false;
      return true;
    case 'ex':
      for (let i = 0; i < w.size; i++) if (truth(f.a, w, { ...env, [f.v]: i })) return true;
      return false;
    default: throw new Error('boxes and diamonds need possible worlds');
  }
}

/* ------------------------------------------------------------ the search for a model */

export interface Table {
  arity: number;
  /** One entry for each list of arguments, the first argument counting most. */
  cells: number[];
}
export interface FoundModel {
  size: number;
  predicates: Record<string, Table>;
  functions: Record<string, Table>;
}
const index = (args: readonly number[], n: number) => args.reduce((s, a) => s * n + a, 0);
export const worldOf = (m: FoundModel): World => ({
  size: m.size,
  holds: (p, args) => m.predicates[p]?.cells[index(args, m.size)] === 1,
  apply: (f, args) => m.functions[f]?.cells[index(args, m.size)] ?? 0,
});

export type Search =
  | { status: 'found'; model: FoundModel }
  /** No model with this many things or fewer. */
  | { status: 'none'; upTo: number }
  /** Stopped early: nothing found up to `upTo`, and larger sizes were not settled. */
  | { status: 'gave-up'; upTo: number };

class TooBig extends Error {}

function tuples(n: number, r: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < r; i++) out = out.flatMap((t) => Array.from({ length: n }, (_, d) => [...t, d]));
  return out;
}

/** Turn "these sentences are true in a world of n things" into clauses and ask the solver. */
function ofSize(sentences: readonly Formula[], n: number, maxConflicts: number, maxClauses: number): FoundModel | 'none' | 'gave-up' {
  const sig = signature(sentences);
  if ('error' in sig) throw new Error(sig.error);
  const cl = new ClauseList();
  const T = cl.fresh();
  cl.add(T);
  const add = (...ls: Lit[]) => {
    if (cl.clauses.length > maxClauses) throw new TooBig();
    cl.add(...ls);
  };
  const base = new Map<string, Lit>();
  for (const [p, r] of sig.predicates) if (p !== '=') {
    base.set(p, 2 * cl.count);
    cl.count += n ** r;
  }
  const fbase = new Map<string, Lit>();
  let constants = 0;
  for (const [f, r] of sig.functions) {
    fbase.set(f, 2 * cl.count);
    cl.count += n ** (r + 1);
    for (let i = 0; i < n ** r; i++) cl.exactlyOne(Array.from({ length: n }, (_, d) => fbase.get(f)! + 2 * (i * n + d)));
    // Things are interchangeable, so the first constant may as well be thing 1, the second thing 1 or 2, and so on.
    if (r === 0) {
      for (let d = constants + 1; d < n; d++) add((fbase.get(f)! + 2 * d) ^ 1);
      constants++;
    }
  }
  const memo = new Map<string, Lit[]>();
  /** One literal for each value the term may take. */
  const value = (t: Term, env: Env): Lit[] => {
    if (t.t === 'var') return Array.from({ length: n }, (_, d) => (env[t.name] === d ? T : T ^ 1));
    const k = `${showTerm(t)}|${[...new Set(varsIn(t))].map((x) => env[x]).join()}`;
    const known = memo.get(k);
    if (known) return known;
    const at = fbase.get(t.name)!;
    let out: Lit[];
    if (t.args.every((a) => a.t === 'var')) {
      const i = index(t.args.map((a) => env[a.name]), n);
      out = Array.from({ length: n }, (_, d) => at + 2 * (i * n + d));
    } else {
      const args = t.args.map((a) => value(a, env));
      out = Array.from({ length: n }, () => cl.fresh());
      cl.exactlyOne(out);
      for (const tup of tuples(n, args.length)) {
        const when = tup.map((d, j) => args[j][d] ^ 1);
        if (when.includes(T)) continue;
        const i = index(tup, n);
        for (let d = 0; d < n; d++) add(...when, (at + 2 * (i * n + d)) ^ 1, out[d]);
      }
    }
    memo.set(k, out);
    return out;
  };
  const join = (ls: Lit[], both: boolean): Lit => {
    // both: all of them; otherwise: at least one.
    const zero = both ? T ^ 1 : T;
    if (ls.includes(zero)) return zero;
    const rest = [...new Set(ls.filter((l) => l !== (zero ^ 1)))];
    if (!rest.length) return zero ^ 1;
    if (rest.length === 1) return rest[0];
    const h = cl.fresh();
    if (both) {
      for (const l of rest) add(h ^ 1, l);
      add(h, ...rest.map((l) => l ^ 1));
    } else {
      for (const l of rest) add(h, l ^ 1);
      add(h ^ 1, ...rest);
    }
    return h;
  };
  const go = (f: Formula, env: Env): Lit => {
    if (f.k === 'top') return T;
    if (f.k === 'bot') return T ^ 1;
    if (f.k === 'not') return go(f.a, env) ^ 1;
    if (isQuantified(f)) return join(Array.from({ length: n }, (_, d) => go(f.a, { ...env, [f.v]: d })), f.k === 'all');
    if (isBinary(f)) {
      const a = go(f.a, env);
      const b = go(f.b, env);
      if (f.k === 'and') return join([a, b], true);
      if (f.k === 'or') return join([a, b], false);
      if (f.k === 'imp') return join([a ^ 1, b], false);
      return join([join([a ^ 1, b], false), join([a, b ^ 1], false)], true);
    }
    if (f.k !== 'atom') throw new Error('boxes and diamonds need possible worlds');
    if (f.p !== '=' && f.args.every((a) => a.t === 'var')) return base.get(f.p)! + 2 * index(f.args.map((a) => env[a.name]), n);
    const args = f.args.map((a) => value(a, env));
    if (f.p === '=') return join(Array.from({ length: n }, (_, d) => join([args[0][d], args[1][d]], true)), false);
    return join(tuples(n, args.length).map((tup) => join([...tup.map((d, j) => args[j][d]), base.get(f.p)! + 2 * index(tup, n)], true)), false);
  };
  for (const s of sentences) add(go(s, {}));
  const r = cl.solve({ maxConflicts });
  if (r.status !== 'sat') return r.status === 'unsat' ? 'none' : 'gave-up';
  const bit = (l: Lit) => (r.model![l >> 1] ? 1 : 0);
  const model: FoundModel = { size: n, predicates: {}, functions: {} };
  for (const [p, l] of base) {
    const arity = sig.predicates.get(p)!;
    model.predicates[p] = { arity, cells: Array.from({ length: n ** arity }, (_, i) => bit(l + 2 * i)) };
  }
  for (const [f, l] of fbase) {
    const arity = sig.functions.get(f)!;
    model.functions[f] = { arity, cells: Array.from({ length: n ** arity }, (_, i) => Array.from({ length: n }, (_, d) => d).find((d) => bit(l + 2 * (i * n + d))) ?? 0) };
  }
  const w = worldOf(model);
  if (!sentences.every((s) => truth(s, w))) throw new Error('the search returned a world that breaks a sentence');
  return model;
}
const varsIn = (t: Term): string[] => (t.t === 'var' ? [t.name] : t.args.flatMap(varsIn));

/** The smallest world in which every sentence is true, looking at sizes up to `max`. */
export function findModel(sentences: readonly Formula[], max: number, { maxConflicts = 20_000, maxClauses = 60_000, from = 1 } = {}): Search {
  for (const s of sentences) if (freeVars(s).size) throw new Error(`${[...freeVars(s)][0]} is not bound by a quantifier`);
  let settled = from - 1;
  for (let n = from; n <= max; n++) {
    try {
      const r = ofSize(sentences, n, maxConflicts, maxClauses);
      if (r === 'gave-up') return { status: 'gave-up', upTo: settled };
      if (r !== 'none') return { status: 'found', model: r };
      settled = n;
    } catch (e) {
      if (e instanceof TooBig) return { status: 'gave-up', upTo: settled };
      throw e;
    }
  }
  return { status: 'none', upTo: max };
}
