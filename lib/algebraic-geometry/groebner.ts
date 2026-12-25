/**
 * Buchberger's algorithm over the rational numbers, one step at a time, so that a page can show it
 * working, cancel it, or stop at a cap and say so.
 */
import { make, terms, type Poly, type Term } from './poly';
import { B0, B1, babs, bgcd, q, Q1, qdiv, qmul, qneg } from './rational';

export type Order = 'lex' | 'grevlex' | number;
/** Positive when a is the larger monomial. A number k means: any monomial with one of the first k letters is larger (an elimination order). */
export function comparer(order: Order): (a: readonly number[], b: readonly number[]) => number {
  const lex = (a: readonly number[], b: readonly number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };
  const block = (a: readonly number[], b: readonly number[], from: number, to: number) => {
    let d = 0;
    for (let i = from; i < to; i++) d += a[i] - b[i];
    if (d) return d;
    for (let i = to - 1; i >= from; i--) if (a[i] !== b[i]) return b[i] - a[i];
    return 0;
  };
  if (order === 'lex') return lex;
  if (order === 'grevlex') return (a, b) => block(a, b, 0, a.length);
  return (a, b) => block(a, b, 0, order) || block(a, b, order, a.length);
}

interface T {
  e: number[];
  c: bigint;
}
/** Terms in falling order with whole-number coefficients. */
type S = T[];
type Cmp = ReturnType<typeof comparer>;

const divides = (a: readonly number[], b: readonly number[]) => a.every((v, i) => v <= b[i]);
const minus = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v - b[i]);
const lcm = (a: readonly number[], b: readonly number[]) => a.map((v, i) => Math.max(v, b[i]));

function toS(p: Poly, cmp: Cmp): { s: S; scale: { n: bigint; d: bigint } } {
  let l = B1;
  for (const { c } of p.t.values()) l = (l / bgcd(l, c.d)) * c.d;
  const s = terms(p).map((t) => ({ e: [...t.e], c: t.c.n * (l / t.c.d) })).sort((a, b) => cmp(b.e, a.e));
  let g = B0;
  for (const t of s) g = bgcd(g, t.c);
  if (g > B1) for (const t of s) t.c /= g;
  return { s, scale: { n: l, d: g || B1 } };
}
const fromS = (n: number, s: S): Poly => make(n, s.map((t) => ({ e: t.e, c: q(t.c) })));
const monic = (n: number, s: S): Poly => make(n, s.map((t) => ({ e: t.e, c: q(t.c, s[0].c) })));

/** x·a − y·m·b, merged in order. */
function combine(a: S, x: bigint, b: S, y: bigint, m: readonly number[], cmp: Cmp): S {
  const out: S = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    const eb = j < b.length ? b[j].e.map((v, k) => v + m[k]) : null;
    const d = i >= a.length ? -1 : !eb ? 1 : cmp(a[i].e, eb);
    if (d > 0) {
      out.push({ e: a[i].e, c: a[i].c * x });
      i++;
    } else if (d < 0) {
      out.push({ e: eb!, c: -b[j].c * y });
      j++;
    } else {
      const c = a[i].c * x - b[j].c * y;
      if (c !== B0) out.push({ e: a[i].e, c });
      i++;
      j++;
    }
  }
  return out;
}
function strip(s: S): bigint {
  let g = B0;
  for (const t of s) {
    g = bgcd(g, t.c);
    if (g === B1) return g;
  }
  if (g > B1) for (const t of s) t.c /= g;
  return g || B1;
}

export interface Budget {
  /** Pairs to look at, terms in one polynomial, digits in one coefficient. */
  pairs?: number;
  terms?: number;
  digits?: number;
}
class OverBudget extends Error {}

function reduce(p: S, basis: S[], cmp: Cmp, budget: Required<Budget>, full = true): S {
  let r = p.map((t) => ({ ...t }));
  let done = 0; // terms before this one cannot be reduced
  let steps = 0;
  const limit = BigInt(10) ** BigInt(budget.digits);
  while (done < r.length) {
    const t = r[done];
    const by = basis.find((b) => b.length && divides(b[0].e, t.e));
    if (!by) {
      if (!full) break;
      done++;
      continue;
    }
    const g = bgcd(t.c, by[0].c);
    r = combine(r, by[0].c / g, by, t.c / g, minus(t.e, by[0].e), cmp);
    if (++steps % 4 === 0) strip(r);
    if (r.length > budget.terms || (r.length && babs(r[0].c) > limit) || steps > 20000) throw new OverBudget();
  }
  strip(r);
  return r;
}

export type Step =
  | { type: 'pair'; i: number; j: number; remainder: Poly | null; size: number; waiting: number }
  | { type: 'skip'; i: number; j: number; why: 'coprime' | 'chain' };
export interface BasisResult {
  basis: Poly[];
  /** False when a cap was reached: the list then generates the same ideal but is not yet a Gröbner basis. */
  complete: boolean;
  pairs: number;
  useful: number;
}
const LIMITS: Required<Budget> = { pairs: 1500, terms: 400, digits: 220 };

/** Runs Buchberger's algorithm, yielding after every pair, and returns the reduced basis. */
export function* buchberger(generators: readonly Poly[], order: Order, budget: Budget = {}): Generator<Step, BasisResult> {
  const caps = { ...LIMITS, ...budget };
  const cmp = comparer(order);
  const n = generators[0]?.n ?? 1;
  const G: S[] = [];
  let pairs: { i: number; j: number; m: number[] }[] = [];
  let [looked, useful] = [0, 0];
  const push = (s: S) => {
    const k = G.length;
    G.push(s);
    for (let i = 0; i < k; i++) pairs.push({ i, j: k, m: lcm(G[i][0].e, s[0].e) });
  };
  const finish = (complete: boolean): BasisResult => ({ basis: (complete ? reducedBasis(G, cmp, caps) : G).map((s) => monic(n, s)).sort((a, b) => cmp(lead(a, cmp), lead(b, cmp))), complete, pairs: looked, useful });
  for (const p of generators) if (p.t.size) push(toS(p, cmp).s);
  const done = new Set<string>();
  const id = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  try {
    while (pairs.length) {
      // the pair with the smallest common multiple first
      let k = 0;
      for (let a = 1; a < pairs.length; a++) if (cmp(pairs[a].m, pairs[k].m) < 0) k = a;
      const { i, j, m } = pairs[k];
      pairs = pairs.filter((_, a) => a !== k);
      done.add(id(i, j));
      const [f, g] = [G[i], G[j]];
      if (f[0].e.every((v, a) => v === 0 || g[0].e[a] === 0)) {
        yield { type: 'skip', i, j, why: 'coprime' };
        continue;
      }
      if (G.some((h, a) => a !== i && a !== j && divides(h[0].e, m) && done.has(id(i, a)) && done.has(id(j, a)))) {
        yield { type: 'skip', i, j, why: 'chain' };
        continue;
      }
      if (++looked > caps.pairs) return finish(false);
      const c = bgcd(f[0].c, g[0].c);
      const shifted = f.map((t) => ({ e: t.e.map((v, a) => v + m[a] - f[0].e[a]), c: t.c }));
      const s = combine(shifted, g[0].c / c, g, f[0].c / c, minus(m, g[0].e), cmp);
      strip(s);
      const r = reduce(s, G, cmp, caps);
      if (r.length) {
        useful++;
        push(r);
        if (r[0].e.every((v) => v === 0)) {
          yield { type: 'pair', i, j, remainder: fromS(n, r), size: G.length, waiting: 0 };
          return { basis: [make(n, [{ e: new Array(n).fill(0), c: Q1 }])], complete: true, pairs: looked, useful };
        }
      }
      yield { type: 'pair', i, j, remainder: r.length ? monic(n, r) : null, size: G.length, waiting: pairs.length };
    }
    return finish(true);
  } catch (e) {
    if (e instanceof OverBudget) return { basis: G.map((s) => monic(n, s)), complete: false, pairs: looked, useful };
    throw e;
  }
}
function reducedBasis(G: S[], cmp: Cmp, caps: Required<Budget>): S[] {
  const keep = G.filter((g, i) => !G.some((h, j) => j !== i && divides(h[0].e, g[0].e) && (j < i || h[0].e.some((v, k) => v !== g[0].e[k]))));
  return keep.map((g, i) => reduce(g, keep.filter((_, j) => j !== i), cmp, caps));
}

export function lead(p: Poly, order: Order | Cmp): readonly number[] {
  const cmp = typeof order === 'function' ? order : comparer(order);
  return terms(p).reduce<readonly number[] | null>((m, t) => (!m || cmp(t.e, m) > 0 ? t.e : m), null) ?? [];
}
export const byOrder = (order: Order) => {
  const cmp = comparer(order);
  return (a: Term, b: Term) => cmp(b.e, a.e);
};

export function groebner(generators: readonly Poly[], order: Order, budget?: Budget): BasisResult {
  const run = buchberger(generators, order, budget);
  for (;;) {
    const r = run.next();
    if (r.done) return r.value;
  }
}

/** The remainder of p after division by a Gröbner basis. It is zero exactly when p is in the ideal. */
export function normalForm(p: Poly, basis: readonly Poly[], order: Order): Poly {
  const cmp = comparer(order);
  const lead = basis.filter((b) => b.t.size).map((b) => ({ p: b, e: terms(b).reduce((m, t) => (cmp(t.e, m.e) > 0 ? t : m)) }));
  let [r, out] = [p, make(p.n, [])];
  for (let i = 0; r.t.size && i < 20000; i++) {
    const t = terms(r).reduce((m, v) => (cmp(v.e, m.e) > 0 ? v : m));
    const by = lead.find((b) => divides(b.e.e, t.e));
    if (by) {
      const c = qneg(qdiv(t.c, by.e.c));
      const m = minus(t.e, by.e.e);
      r = make(p.n, [...r.t.values(), ...terms(by.p).map((v) => ({ e: v.e.map((k, a) => k + m[a]), c: qmul(v.c, c) }))]);
    } else {
      out = make(p.n, [...out.t.values(), t]);
      r = make(p.n, [...r.t.values(), { e: t.e, c: qneg(t.c) }]);
    }
  }
  return out;
}
export const isOne = (basis: readonly Poly[]) => basis.some((b) => b.t.size === 1 && terms(b)[0].e.every((v) => v === 0));

/** The monomials that are no multiple of a leading term, when there are finitely many: a basis of the quotient ring. */
export function standardMonomials(basis: readonly Poly[], order: Order, cap = 200): number[][] | null {
  if (isOne(basis)) return [];
  if (!basis.length) return null;
  const n = basis[0].n;
  const leads = basis.map((b) => lead(b, order));
  for (let i = 0; i < n; i++) if (!leads.some((e) => e.every((v, k) => (k === i ? v > 0 : v === 0)))) return null;
  const out: number[][] = [];
  const walk = (e: number[], from: number) => {
    if (out.length > cap || leads.some((l) => divides(l, e))) return;
    out.push(e);
    for (let i = from; i < n; i++) walk(e.map((v, k) => v + +(k === i)), i);
  };
  walk(new Array(n).fill(0), 0);
  return out.length > cap ? null : out;
}

/** The dimension of the solution set over the complex numbers: −1 when there are no solutions. */
export function dimension(basis: readonly Poly[], order: Order): number {
  if (isOne(basis)) return -1;
  const n = basis[0]?.n ?? 0;
  const supports = basis.map((b) => lead(b, order).reduce((m, v, i) => (v ? m | (1 << i) : m), 0));
  let best = 0;
  for (let set = 0; set < 1 << n; set++) {
    let size = 0;
    for (let i = 0; i < n; i++) size += (set >> i) & 1;
    if (size > best && supports.every((s) => (s & ~set) !== 0)) best = size;
  }
  return best;
}
