/** Truth tables, functions of a few switches as bit masks, and what a set of connectives can and cannot build. */
import { type Formula, atom, isBinary, letters, not, show } from './formula';

export type Row = Readonly<Record<string, boolean>>;

export function value(f: Formula, row: Row): boolean {
  switch (f.k) {
    case 'atom': return row[f.p] ?? false;
    case 'top': return true;
    case 'bot': return false;
    case 'not': return !value(f.a, row);
    case 'and': return value(f.a, row) && value(f.b, row);
    case 'or': return value(f.a, row) || value(f.b, row);
    case 'imp': return !value(f.a, row) || value(f.b, row);
    case 'iff': return value(f.a, row) === value(f.b, row);
    default: throw new Error(`${f.k} has no truth table`);
  }
}

/** Row i of the table for these letters: all true first, all false last. */
export const rowOf = (names: readonly string[], i: number): Row => Object.fromEntries(names.map((n, j) => [n, !((i >> (names.length - 1 - j)) & 1)]));

/** One truth value for each row. At most twelve letters. */
export function column(f: Formula, names: readonly string[] = letters(f)): Uint8Array {
  if (names.length > 12) throw new Error('too many letters for a table');
  const n = names.length;
  const place = new Map(names.map((x, j) => [x, n - 1 - j]));
  const go = (g: Formula): Uint8Array => {
    const out = new Uint8Array(1 << n);
    if (g.k === 'atom') {
      const j = place.get(g.p);
      if (j !== undefined) for (let i = 0; i < out.length; i++) out[i] = (i >> j) & 1 ? 0 : 1;
    } else if (g.k === 'top') out.fill(1);
    else if (g.k === 'not') go(g.a).forEach((x, i) => (out[i] = 1 - x));
    else if (isBinary(g)) {
      const a = go(g.a);
      const b = go(g.b);
      for (let i = 0; i < out.length; i++) out[i] = g.k === 'and' ? a[i] & b[i] : g.k === 'or' ? a[i] | b[i] : g.k === 'imp' ? (1 - a[i]) | b[i] : a[i] === b[i] ? 1 : 0;
    } else if (g.k !== 'bot') throw new Error(`${g.k} has no truth table`);
    return out;
  };
  return go(f);
}

export type Kind = 'tautology' | 'contradiction' | 'contingent';
export function kind(f: Formula): Kind {
  const c = column(f);
  const on = c.reduce((s, x) => s + x, 0);
  return on === c.length ? 'tautology' : on === 0 ? 'contradiction' : 'contingent';
}
export const isTautology = (f: Formula): boolean => kind(f) === 'tautology';
export const equivalent = (f: Formula, g: Formula): boolean => {
  const names = letters(f, g);
  const b = column(g, names);
  return column(f, names).every((x, i) => x === b[i]);
};

/* ------------------------------------------------------------ the sixteen connectives */

export interface Tool {
  id: string;
  sign: string;
  name: string;
  /** Number of inputs: 0, 1 or 2. */
  arity: 0 | 1 | 2;
  of: (a: number, b: number) => number;
}
/** Functions of p and q as four bits: bit 3 is p, q both true, then p only, q only, neither. */
const FULL = 15;
export const TOOLS: readonly Tool[] = [
  { id: 'not', sign: '¬', name: 'not', arity: 1, of: (a) => FULL & ~a },
  { id: 'and', sign: '∧', name: 'and', arity: 2, of: (a, b) => a & b },
  { id: 'or', sign: '∨', name: 'or', arity: 2, of: (a, b) => a | b },
  { id: 'imp', sign: '→', name: 'if … then', arity: 2, of: (a, b) => (FULL & ~a) | b },
  { id: 'iff', sign: '↔', name: 'exactly when', arity: 2, of: (a, b) => FULL & ~(a ^ b) },
  { id: 'xor', sign: '⊕', name: 'one, not both', arity: 2, of: (a, b) => a ^ b },
  { id: 'nand', sign: '↑', name: 'not both', arity: 2, of: (a, b) => FULL & ~(a & b) },
  { id: 'nor', sign: '↓', name: 'neither', arity: 2, of: (a, b) => FULL & ~(a | b) },
  { id: 'bot', sign: '⊥', name: 'always false', arity: 0, of: () => 0 },
  { id: 'top', sign: '⊤', name: 'always true', arity: 0, of: () => FULL },
];
export interface Built {
  mask: number;
  /** Signs used. */
  cost: number;
  text: string;
}
/** Everything that can be built from p and q with these tools, each in the fewest signs. */
export function reachable(ids: readonly string[]): Map<number, Built> {
  const tools = TOOLS.filter((t) => ids.includes(t.id));
  const best = new Map<number, Built>([[12, { mask: 12, cost: 0, text: 'p' }], [10, { mask: 10, cost: 0, text: 'q' }]]);
  const offer = (b: Built) => {
    const old = best.get(b.mask);
    if (old && old.cost <= b.cost) return false;
    best.set(b.mask, b);
    return true;
  };
  const wrap = (b: Built) => (b.text.length > 1 && !/^¬+[pq⊥⊤]$/.test(b.text) ? `(${b.text})` : b.text);
  for (let changed = true; changed; ) {
    changed = false;
    for (const t of tools) {
      if (t.arity === 0) changed = offer({ mask: t.of(0, 0), cost: 1, text: t.sign }) || changed;
      for (const a of [...best.values()]) {
        if (t.arity === 1) changed = offer({ mask: t.of(a.mask, 0), cost: a.cost + 1, text: `${t.sign}${wrap(a)}` }) || changed;
        if (t.arity === 2) for (const b of [...best.values()]) changed = offer({ mask: t.of(a.mask, b.mask), cost: a.cost + b.cost + 1, text: `${wrap(a)} ${t.sign} ${wrap(b)}` }) || changed;
      }
    }
  }
  return best;
}

/** Emil Post's five traps (1921, 1941): a set of connectives builds everything unless all of it falls into one of them. */
export const TRAPS: readonly { id: string; name: string; why: string; holds: (table: (bits: number) => number, arity: number) => boolean }[] = [
  { id: 'true', name: 'keeps true', why: 'all inputs true always gives true, so “not p” is out of reach', holds: (f, n) => f((1 << n) - 1) === 1 },
  { id: 'false', name: 'keeps false', why: 'all inputs false always gives false, so “not p” is out of reach', holds: (f) => f(0) === 0 },
  { id: 'monotone', name: 'never reverses', why: 'making an input true never makes the result false, so “not p” is out of reach', holds: (f, n) => range(1 << n).every((a) => range(1 << n).every((b) => (a & b) !== a || f(a) <= f(b))) },
  { id: 'dual', name: 'mirror-symmetric', why: 'flipping all inputs always flips the result, so “p and q” is out of reach', holds: (f, n) => range(1 << n).every((a) => f(a) !== f(((1 << n) - 1) ^ a)) },
  { id: 'affine', name: 'only counts odd and even', why: 'the result depends only on whether some fixed set of inputs has an odd number true, so “p and q” is out of reach', holds: (f, n) => range(1 << n).every((a) => f(a) === range(n).reduce((s, i) => s ^ (((a >> i) & 1) & (f(0) ^ f(1 << i))), f(0))) },
];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const table = (t: Tool) => (bits: number): number => {
  // Read the value off the four-bit masks: p is 12 and q is 10.
  const a = bits & 1 ? FULL : 0;
  const b = bits & 2 ? FULL : 0;
  return t.of(a, b) & 1;
};
/** The traps that every chosen tool falls into. Empty means that the tools build every truth table. */
export const trapsHolding = (ids: readonly string[]) => TRAPS.filter((trap) => TOOLS.filter((t) => ids.includes(t.id)).every((t) => trap.holds(table(t), t.arity)));

/* ------------------------------------------------------------ all small formulas */

/** Every formula of up to `max` signs and letters over these letters, with ¬ ∧ ∨ →. */
export function smallFormulas(names: readonly string[], max: number): Formula[] {
  const by: Formula[][] = [[], names.map((n) => atom(n))];
  for (let s = 2; s <= max; s++) {
    const out: Formula[] = by[s - 1].map(not);
    for (let i = 1; i < s - 1; i++) for (const a of by[i]) for (const b of by[s - 1 - i]) for (const k of ['and', 'or', 'imp'] as const) out.push({ k, a, b });
    by.push(out);
  }
  return by.flat();
}
export const showAll = (fs: readonly Formula[]): string => fs.map(show).join(', ');
