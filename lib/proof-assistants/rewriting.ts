/** Carry one expression to another by the laws of arithmetic, one place at a time, keeping a proof of every step. */
import type { Kernel } from './kernel';
import { print } from './print';
import { arithmeticKernel, readTerm } from './session';
import { type Free, type Term, app, close, cnst, fresh, lam, lams, open, pis, same, spine } from './term';

const NAT = cnst('Nat');
const ZERO = cnst('Nat.zero');
const add = (a: Term, b: Term) => app(cnst('add'), a, b);
const mul = (a: Term, b: Term) => app(cnst('mul'), a, b);
const parts = (t: Term, op: string): [Term, Term] | null => {
  const [h, xs] = spine(t);
  return h.k === 'const' && h.name === op && xs.length === 2 ? [xs[0], xs[1]] : null;
};
export interface Law {
  id: string;
  label: string;
  /** The new expression and the name and arguments of the theorem used, or null if the law does not fit. */
  use: (t: Term) => { to: Term; by: Term; back?: boolean } | null;
}
export const LAWS: readonly Law[] = [
  { id: 'comm', label: 'x + y = y + x', use: (t) => { const p = parts(t, 'add'); return p && { to: add(p[1], p[0]), by: app(cnst('add_comm'), ...p) }; } },
  { id: 'assoc', label: 'x + y + z = x + (y + z)', use: (t) => { const p = parts(t, 'add'); const q = p && parts(p[0], 'add'); return q && { to: add(q[0], add(q[1], p[1])), by: app(cnst('add_assoc'), ...q, p[1]) }; } },
  { id: 'back', label: 'x + (y + z) = x + y + z', use: (t) => { const p = parts(t, 'add'); const q = p && parts(p[1], 'add'); return q && { to: add(add(p[0], q[0]), q[1]), by: app(cnst('add_assoc'), p[0], ...q), back: true }; } },
  { id: 'zero', label: 'x + 0 = x', use: (t) => { const p = parts(t, 'add'); return p && same(p[1], ZERO) ? { to: p[0], by: app(cnst('add_zero'), p[0]) } : null; } },
  { id: 'share', label: 'x · (y + z) = x · y + x · z', use: (t) => { const p = parts(t, 'mul'); const q = p && parts(p[1], 'add'); return q && { to: add(mul(p[0], q[0]), mul(p[0], q[1])), by: app(cnst('mul_add'), p[0], ...q) }; } },
  { id: 'one', label: 'x · 1 = x', use: (t) => { const p = parts(t, 'mul'); return p && same(p[1], app(cnst('Nat.succ'), ZERO)) ? { to: p[0], by: app(cnst('mul_one'), p[0]) } : null; } },
];
export interface Place {
  term: Term;
  /** Rebuild the whole with something else here. */
  wrap: (t: Term) => Term;
}
/** Every sum and product inside an expression, the whole first. */
export function places(t: Term): Place[] {
  for (const [op, make] of [['add', add], ['mul', mul]] as const) {
    const p = parts(t, op);
    if (p) return [{ term: t, wrap: (x) => x }, ...places(p[0]).map((q) => ({ term: q.term, wrap: (x: Term) => make(q.wrap(x), p[1]) })), ...places(p[1]).map((q) => ({ term: q.term, wrap: (x: Term) => make(p[0], q.wrap(x)) }))];
  }
  return [];
}
const flip = (a: Term, b: Term, proof: Term) => app(cnst('symm'), NAT, a, b, proof);
export function rewriteAt(place: Place, law: Law): { to: Term; proof: Term } | null {
  const r = law.use(place.term);
  if (!r) return null;
  const x = fresh('x', NAT);
  const by = r.back ? flip(r.to, place.term, r.by) : r.by;
  return { to: place.wrap(r.to), proof: app(cnst('congr'), NAT, NAT, lam('x', NAT, close(place.wrap(x), x)), place.term, r.to, by) };
}
export interface Puzzle {
  id: string;
  label: string;
  letters: string;
  from: string;
  to: string;
  laws: readonly string[];
}
export const PUZZLES: readonly Puzzle[] = [
  { id: 'three', label: 'Three in reverse', letters: 'a b c', from: 'a + b + c', to: 'c + b + a', laws: ['comm', 'assoc', 'back'] },
  { id: 'middle', label: 'Swap the middle', letters: 'a b c d', from: '(a + b) + (c + d)', to: '(a + c) + (b + d)', laws: ['comm', 'assoc', 'back'] },
  { id: 'zero', label: 'Lose a zero', letters: 'a b c', from: 'a + (b + 0) + c', to: 'b + (a + c)', laws: ['comm', 'assoc', 'back', 'zero'] },
  { id: 'share', label: 'Multiply out', letters: 'a b', from: 'a * (b + 1) + b', to: 'b + (a + a * b)', laws: ['comm', 'assoc', 'back', 'share', 'one'] },
];
export interface Board {
  kernel: Kernel;
  locals: Free[];
  from: Term;
  to: Term;
}
export function board(p: Puzzle): Board {
  const kernel = arithmeticKernel();
  const read = (s: string) => readTerm(`fun (${p.letters} : Nat) => ${s}`, kernel).term;
  const locals: Free[] = [];
  let [from, to] = [read(p.from), read(p.to)];
  while (from.k === 'lam' && to.k === 'lam') {
    const x = fresh(from.x, from.a);
    locals.push(x);
    [from, to] = [open(from.b, x), open(to.b, x)];
  }
  return { kernel, locals, from, to };
}
/** Fewest steps to the goal from every expression that can be reached, by searching outwards from the goal's side. */
export function distances(b: Board, laws: readonly Law[], limit = 3000): Map<string, number> {
  // The laws are used forwards here and the arrows then followed back, because some laws only shorten.
  const edges = new Map<string, string[]>();
  const queue = [b.from];
  const seen = new Set([print(b.from)]);
  while (queue.length && seen.size < limit) {
    const t = queue.shift()!;
    for (const p of places(t)) for (const l of laws) {
      const r = rewriteAt(p, l);
      if (!r) continue;
      const k = print(r.to);
      edges.set(k, [...(edges.get(k) ?? []), print(t)]);
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(r.to);
      }
    }
  }
  const out = new Map([[print(b.to), 0]]);
  const back = [print(b.to)];
  while (back.length) {
    const k = back.shift()!;
    for (const e of edges.get(k) ?? []) if (!out.has(e)) {
      out.set(e, out.get(k)! + 1);
      back.push(e);
    }
  }
  return out;
}
/** Join the steps into one proof and have the kernel check it. */
export function certify(b: Board, steps: readonly { to: Term; proof: Term }[]): boolean {
  let at = b.from;
  let proof: Term = app(cnst('Eq.refl'), NAT, b.from);
  for (const s of steps) {
    proof = app(cnst('trans'), NAT, b.from, at, s.to, proof, s.proof);
    at = s.to;
  }
  try {
    b.kernel.fork().add({ k: 'def', name: 'yours', theorem: true, type: pis(b.locals, app(cnst('Eq'), NAT, b.from, b.to)), value: lams(b.locals, proof) });
    return true;
  } catch {
    return false;
  }
}
