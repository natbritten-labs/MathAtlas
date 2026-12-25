import { KernelError } from './errors';

/**
 * The language in which finished proofs are written. A proof, the statement it proves and every program in this module
 * are all terms. Bound variables are numbers that count binders outwards (de Bruijn, 1972), so names never matter.
 */
export type Term =
  | { k: 'var'; i: number }
  /** A local that has been taken out of its binder. It carries its own type. */
  | { k: 'free'; id: number; x: string; type: Term }
  /** A name from the environment. Only recursors use `u`, the level of the thing they produce. */
  | { k: 'const'; name: string; u?: number }
  /** Sort 0 is Prop, sort 1 is Type, sort 2 is Type 1, and so on. */
  | { k: 'sort'; u: number }
  | { k: 'pi'; x: string; a: Term; b: Term; implicit?: boolean }
  | { k: 'lam'; x: string; a: Term; b: Term; implicit?: boolean }
  | { k: 'app'; f: Term; a: Term }
  /** A gap that the elaborator has still to fill. The kernel refuses these. */
  | { k: 'meta'; id: number };

export interface Constructor {
  name: string;
  type: Term;
}
export type Decl =
  | { k: 'axiom'; name: string; type: Term }
  | { k: 'def'; name: string; type: Term; value: Term; theorem: boolean }
  | { k: 'inductive'; name: string; params: number; type: Term; ctors: Constructor[] };

export const bvar = (i: number): Term => ({ k: 'var', i });
export const cnst = (name: string, u?: number): Term => (u === undefined ? { k: 'const', name } : { k: 'const', name, u });
export const sort = (u: number): Term => ({ k: 'sort', u });
export const PROP = sort(0);
export const app = (f: Term, ...args: Term[]): Term => args.reduce((g, a): Term => ({ k: 'app', f: g, a }), f);
export const pi = (x: string, a: Term, b: Term, implicit?: boolean): Term => (implicit ? { k: 'pi', x, a, b, implicit } : { k: 'pi', x, a, b });
export const lam = (x: string, a: Term, b: Term, implicit?: boolean): Term => (implicit ? { k: 'lam', x, a, b, implicit } : { k: 'lam', x, a, b });

let nextFree = 1;
export type Free = Extract<Term, { k: 'free' }>;
export const fresh = (x: string, type: Term): Free => ({ k: 'free', id: nextFree++, x, type });

let fuel = Infinity;
/** Count one more node looked at, and stop when the allowance is used up. */
export function tick(): void {
  if (--fuel < 0) throw new KernelError('the check was stopped: the terms in it grew too large', 'limit');
}
/**
 * Do some work with an allowance of nodes to look at. Counting steps is not enough: the parts of a term are shared, so
 * thirty short steps can make one with a billion nodes. An allowance inside another one is taken out of it.
 */
export function metered<T>(nodes: number, work: () => T): T {
  const before = fuel;
  const given = Math.min(before, nodes);
  fuel = given;
  try {
    return work();
  } catch (e) {
    if (e instanceof RangeError) throw new KernelError('this is nested too deeply to be checked here', 'limit');
    throw e;
  } finally {
    fuel = before - (given - Math.max(0, fuel));
  }
}

/** Rebuild a term, passing each leaf and the number of binders above it to `leaf`. Unchanged parts are shared. */
function walk(t: Term, depth: number, leaf: (t: Term, depth: number) => Term): Term {
  tick();
  switch (t.k) {
    case 'app': {
      const f = walk(t.f, depth, leaf);
      const a = walk(t.a, depth, leaf);
      return f === t.f && a === t.a ? t : { k: 'app', f, a };
    }
    case 'pi':
    case 'lam': {
      const a = walk(t.a, depth, leaf);
      const b = walk(t.b, depth + 1, leaf);
      return a === t.a && b === t.b ? t : { ...t, a, b };
    }
    default: return leaf(t, depth);
  }
}
/** Make room for `n` more binders around a term with loose variables. */
const lift = (t: Term, n: number): Term => (n === 0 ? t : walk(t, 0, (s, d) => (s.k === 'var' && s.i >= d ? bvar(s.i + n) : s)));
/** Put `s` in place of the outermost bound variable of a binder's body. */
export const open = (body: Term, s: Term): Term =>
  walk(body, 0, (t, d) => (t.k !== 'var' || t.i < d ? t : t.i === d ? lift(s, d) : bvar(t.i - 1)));
/** The reverse: turn a free local back into the bound variable of a new binder. */
export const close = (t: Term, x: Free): Term => walk(t, 0, (s, d) => (s.k === 'free' && s.id === x.id ? bvar(d) : s.k === 'var' && s.i >= d ? bvar(s.i + 1) : s));

export const pis = (xs: readonly Free[], body: Term, implicit?: (i: number) => boolean): Term =>
  xs.reduceRight((b, x, i) => pi(x.x, x.type, close(b, x), implicit?.(i)), body);
export const lams = (xs: readonly Free[], body: Term, implicit?: (i: number) => boolean): Term =>
  xs.reduceRight((b, x, i) => lam(x.x, x.type, close(b, x), implicit?.(i)), body);

/** f a b c as [f, [a, b, c]]. */
export function spine(t: Term): [Term, Term[]] {
  const args: Term[] = [];
  while (t.k === 'app') {
    args.push(t.a);
    t = t.f;
  }
  return [t, args.reverse()];
}
/** Equal letter for letter, apart from the names of bound variables. */
export function same(a: Term, b: Term): boolean {
  tick();
  if (a === b) return true;
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'var': return a.i === (b as typeof a).i;
    case 'free':
    case 'meta': return a.id === (b as typeof a).id;
    case 'const': return a.name === (b as typeof a).name && a.u === (b as typeof a).u;
    case 'sort': return a.u === (b as typeof a).u;
    case 'app': return same(a.f, (b as typeof a).f) && same(a.a, (b as typeof a).a);
    default: return same(a.a, (b as typeof a).a) && same(a.b, (b as typeof a).b);
  }
}
export function some(t: Term, test: (t: Term) => boolean): boolean {
  tick();
  if (test(t)) return true;
  if (t.k === 'app') return some(t.f, test) || some(t.a, test);
  if (t.k === 'pi' || t.k === 'lam') return some(t.a, test) || some(t.b, test);
  return false;
}
/** Whether the variable bound just outside `body` is used in it. */
export const uses = (body: Term, depth = 0): boolean =>
  body.k === 'var' ? body.i === depth
    : body.k === 'app' ? uses(body.f, depth) || uses(body.a, depth)
      : body.k === 'pi' || body.k === 'lam' ? uses(body.a, depth) || uses(body.b, depth + 1) : false;
/** Number of nodes, up to a limit. */
export function size(t: Term, limit = Infinity): number {
  let n = 0;
  const stack = [t];
  while (stack.length && n < limit) {
    const s = stack.pop()!;
    n++;
    if (s.k === 'app') stack.push(s.f, s.a);
    else if (s.k === 'pi' || s.k === 'lam') stack.push(s.a, s.b);
  }
  return n;
}
export function constants(t: Term, into = new Set<string>()): Set<string> {
  some(t, (s) => {
    if (s.k === 'const') into.add(s.name);
    return false;
  });
  return into;
}
/** All the terms inside a declaration. */
export const declTerms = (d: Decl): Term[] => (d.k === 'axiom' ? [d.type] : d.k === 'def' ? [d.type, d.value] : [d.type, ...d.ctors.map((c) => c.type)]);
