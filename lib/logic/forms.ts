/** Negation, conjunctive and disjunctive normal forms, one law at a time or all at once, and Tseitin's short cut. */
import { type Formula, type Path, BOT, TOP, and, atom, imp, isBinary, not, or, replaceAt, show, walk } from './formula';
import type { Clause, Lit } from './sat';

export type Goal = 'cnf' | 'dnf';
export interface Law {
  id: string;
  name: string;
  to: Formula;
}
/** The rewriting laws that apply at the top of this formula, on the way to the chosen form. */
export function lawsAt(f: Formula, goal: Goal): Law[] {
  const out: Law[] = [];
  const add = (id: string, name: string, to: Formula) => out.push({ id, name, to });
  if (f.k === 'iff') {
    if (goal === 'cnf') add('iff', 'split ↔ into two arrows', and(imp(f.a, f.b), imp(f.b, f.a)));
    else add('iff', 'split ↔ into two cases', or(and(f.a, f.b), and(not(f.a), not(f.b))));
  }
  if (f.k === 'imp') add('imp', 'an arrow is ¬ or', or(not(f.a), f.b));
  if (f.k === 'not') {
    const g = f.a;
    if (g.k === 'not') add('double', 'two negations cancel', g.a);
    if (g.k === 'and') add('morgan', 'De Morgan', or(not(g.a), not(g.b)));
    if (g.k === 'or') add('morgan', 'De Morgan', and(not(g.a), not(g.b)));
    if (g.k === 'imp') add('morgan', 'an arrow fails one way', and(g.a, not(g.b)));
    if (g.k === 'top') add('const', '¬⊤ is ⊥', BOT);
    if (g.k === 'bot') add('const', '¬⊥ is ⊤', TOP);
  }
  const [outer, inner] = goal === 'cnf' ? (['or', 'and'] as const) : (['and', 'or'] as const);
  if (f.k === outer) {
    if (f.b.k === inner) add('spread', `spread ${outer === 'or' ? '∨' : '∧'} over ${inner === 'and' ? '∧' : '∨'}`, { k: inner, a: { k: outer, a: f.a, b: f.b.a }, b: { k: outer, a: f.a, b: f.b.b } });
    else if (f.a.k === inner) add('spread', `spread ${outer === 'or' ? '∨' : '∧'} over ${inner === 'and' ? '∧' : '∨'}`, { k: inner, a: { k: outer, a: f.a.a, b: f.b }, b: { k: outer, a: f.a.b, b: f.b } });
  }
  return out;
}
export interface Spot {
  path: Path;
  law: Law;
}
export function spots(f: Formula, goal: Goal): Spot[] {
  const out: Spot[] = [];
  walk(f, (g, path) => lawsAt(g, goal).forEach((law) => out.push({ path, law })));
  return out;
}
export const applyLaw = (f: Formula, s: Spot): Formula => replaceAt(f, s.path, s.law.to);
/** Arrows and negations first, so that spreading starts from a formula where it can finish. */
export function nextSpot(f: Formula, goal: Goal): Spot | null {
  const all = spots(f, goal);
  return all.find((s) => s.law.id !== 'spread') ?? all[0] ?? null;
}

/** Negations on letters only, no arrows. */
export function nnf(f: Formula, positive = true): Formula {
  switch (f.k) {
    case 'atom': return positive ? f : not(f);
    case 'top': return positive ? TOP : BOT;
    case 'bot': return positive ? BOT : TOP;
    case 'not': return nnf(f.a, !positive);
    case 'and': return (positive ? and : or)(nnf(f.a, positive), nnf(f.b, positive));
    case 'or': return (positive ? or : and)(nnf(f.a, positive), nnf(f.b, positive));
    case 'imp': return positive ? or(nnf(f.a, false), nnf(f.b)) : and(nnf(f.a), nnf(f.b, false));
    case 'iff': return positive ? and(or(nnf(f.a, false), nnf(f.b)), or(nnf(f.b, false), nnf(f.a))) : and(or(nnf(f.a), nnf(f.b)), or(nnf(f.a, false), nnf(f.b, false)));
    default: throw new Error('only connectives have these normal forms');
  }
}

/** A clause or term as a sorted list like ["p", "¬q"]. */
export type Block = readonly string[];
const flip = (l: string) => (l[0] === '¬' ? l.slice(1) : `¬${l}`);
export interface Blocks {
  blocks: Block[];
  /** How many the plain spreading of the formula makes, before repeats and useless ones are dropped. */
  raw: number;
  /** Work stopped at the limit; `raw` is still exact. */
  cut: boolean;
}
/** Conjunctive form as clauses, or disjunctive form as terms, dropping repeats, useless blocks and blocks that contain another. */
export function blocks(f: Formula, goal: Goal, limit = 2000): Blocks {
  const g = nnf(f);
  const [join, spread] = goal === 'cnf' ? ['and', 'or'] : ['or', 'and'];
  const count = (h: Formula): number => (h.k === join && isBinary(h) ? count(h.a) + count(h.b) : h.k === spread && isBinary(h) ? count(h.a) * count(h.b) : h.k === (goal === 'cnf' ? 'top' : 'bot') ? 0 : 1);
  let cut = false;
  const tidy = (bs: Set<string>[]): Set<string>[] => {
    const useful = bs.filter((b) => ![...b].some((l) => b.has(flip(l)))).sort((a, b) => a.size - b.size);
    const out: Set<string>[] = [];
    for (const b of useful) if (!out.some((o) => [...o].every((l) => b.has(l)))) out.push(b);
    return out;
  };
  const go = (h: Formula): Set<string>[] => {
    if (cut) return [];
    if (h.k === join && isBinary(h)) return tidy([...go(h.a), ...go(h.b)]);
    if (h.k === spread && isBinary(h)) {
      const a = go(h.a);
      const b = go(h.b);
      if (a.length * b.length > limit * 8) {
        cut = true;
        return [];
      }
      const out = tidy(a.flatMap((x) => b.map((y) => new Set([...x, ...y]))));
      if (out.length > limit) cut = true;
      return out;
    }
    if (h.k === 'top') return goal === 'cnf' ? [] : [new Set()];
    if (h.k === 'bot') return goal === 'cnf' ? [new Set()] : [];
    return [new Set([show(h)])];
  };
  const out = go(g).map((b) => [...b].sort((x, y) => x.replace('¬', '').localeCompare(y.replace('¬', ''))));
  return { blocks: cut ? [] : out, raw: count(g), cut };
}
export function fromBlocks(bs: readonly Block[], goal: Goal): Formula {
  const letter = (l: string) => (l[0] === '¬' ? not(atom(l.slice(1))) : atom(l));
  const [inner, outer] = goal === 'cnf' ? ([or, and] as const) : ([and, or] as const);
  const [none, nothing] = goal === 'cnf' ? [TOP, BOT] : [BOT, TOP];
  return bs.length ? bs.map((b) => (b.length ? b.map(letter).reduce(inner) : nothing)).reduce(outer) : none;
}

export interface Tseitin {
  clauses: Lit[][];
  /** Names by variable: the letters first, then one helper for each connective. */
  names: string[];
  helpers: { name: string; stands: string }[];
}
/** G. S. Tseitin, 1968: name every connective with a new letter. The clauses grow in step with the formula. */
export function tseitin(f: Formula): Tseitin {
  const names: string[] = [];
  const index = new Map<string, number>();
  const helpers: Tseitin['helpers'] = [];
  const clauses: Lit[][] = [];
  const variable = (n: string) => {
    let i = index.get(n);
    if (i === undefined) {
      i = names.push(n) - 1;
      index.set(n, i);
    }
    return i;
  };
  walk(f, (g) => g.k === 'atom' && variable(g.p));
  const helper = (g: Formula): Lit => {
    const name = `h${helpers.length + 1}`;
    helpers.push({ name, stands: show(g) });
    return 2 * variable(`\u0000${name}`);
  };
  const go = (g: Formula): Lit => {
    if (g.k === 'atom') return 2 * variable(g.p);
    if (g.k === 'not') return go(g.a) ^ 1;
    if (g.k === 'top' || g.k === 'bot') {
      const h = helper(g);
      clauses.push([g.k === 'top' ? h : h ^ 1]);
      return h;
    }
    if (!isBinary(g)) throw new Error('only connectives can be named this way');
    let a = go(g.a);
    const b = go(g.b);
    const h = helper(g);
    if (g.k === 'iff') clauses.push([h ^ 1, a ^ 1, b], [h ^ 1, a, b ^ 1], [h, a, b], [h, a ^ 1, b ^ 1]);
    else if (g.k === 'and') clauses.push([h ^ 1, a], [h ^ 1, b], [h, a ^ 1, b ^ 1]);
    else {
      if (g.k === 'imp') a ^= 1;
      clauses.push([h ^ 1, a, b], [h, a ^ 1], [h, b ^ 1]);
    }
    return h;
  };
  clauses.push([go(f)]);
  return { clauses, names: names.map((n) => n.replace('\u0000', '')), helpers };
}
export const litText = (l: Lit, names: readonly string[]): string => `${l & 1 ? '¬' : ''}${names[l >> 1] ?? `x${(l >> 1) + 1}`}`;
export const clauseText = (c: Clause, names: readonly string[]): string => (c.length ? c.map((l) => litText(l, names)).join(' ∨ ') : '⊥');

/* ------------------------------------------------------------ the smallest sum of blocks */

/** A block of cells of a table on n switches: the bits in `care` must match `bits`. */
export interface Cube {
  care: number;
  bits: number;
}
export const covers = (c: Cube, cell: number): boolean => (cell & c.care) === c.bits;
/** Every largest all-on block, after Quine (1952) and McCluskey (1956). */
export function primes(on: readonly number[], n: number): Cube[] {
  let layer = new Map<string, Cube>(on.map((b) => [`${(1 << n) - 1}:${b}`, { care: (1 << n) - 1, bits: b }]));
  const out: Cube[] = [];
  while (layer.size) {
    const next = new Map<string, Cube>();
    for (const c of layer.values()) {
      let merged = false;
      for (let i = 0; i < n; i++) {
        const b = 1 << i;
        if (!(c.care & b) || !layer.has(`${c.care}:${c.bits ^ b}`)) continue;
        merged = true;
        const d = { care: c.care & ~b, bits: c.bits & ~b };
        next.set(`${d.care}:${d.bits}`, d);
      }
      if (!merged) out.push(c);
    }
    layer = next;
  }
  return out;
}
const ones = (x: number) => {
  let n = 0;
  for (; x; x &= x - 1) n++;
  return n;
};
/** The fewest blocks that cover exactly the cells that are on; among those, the fewest letters. Exact search, meant for n ≤ 4. */
export function minimalCover(on: readonly number[], n: number): Cube[] {
  const ps = primes(on, n);
  const mask = (c: Cube) => on.reduce((m, cell, i) => (covers(c, cell) ? m | (1 << i) : m), 0);
  const masks = ps.map(mask);
  const full = on.length >= 31 ? -1 : (1 << on.length) - 1;
  let best: number[] | null = null;
  let bestCost = Infinity;
  const go = (done: number, chosen: number[], cost: number) => {
    if (cost >= bestCost) return;
    if (done === full) {
      best = [...chosen];
      bestCost = cost;
      return;
    }
    let cell = -1;
    let options: number[] = [];
    for (let i = 0; i < on.length; i++) {
      if (done & (1 << i)) continue;
      const o = ps.map((_, j) => j).filter((j) => masks[j] & (1 << i));
      if (cell < 0 || o.length < options.length) [cell, options] = [i, o];
    }
    for (const j of options.sort((a, b) => ones(masks[b] & ~done) - ones(masks[a] & ~done))) {
      chosen.push(j);
      go(done | masks[j], chosen, cost + 100 + ones(ps[j].care));
      chosen.pop();
    }
  };
  go(0, [], 0);
  return (best ?? []).map((j) => ps[j]);
}
export function cubeText(c: Cube, names: readonly string[]): string {
  const n = names.length;
  const parts = names.flatMap((x, i) => (c.care & (1 << (n - 1 - i)) ? [c.bits & (1 << (n - 1 - i)) ? x : `¬${x}`] : []));
  return parts.length ? parts.join(' ∧ ') : '⊤';
}
