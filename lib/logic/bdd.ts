/** Reduced ordered binary decision diagrams (Bryant, 1986): one diagram for each truth function and order of its letters. */
import { type Formula, isBinary, walk } from './formula';

export interface BddNode {
  id: number;
  /** Position of its letter in the order; the two ends sit below every letter. */
  level: number;
  low: number;
  high: number;
}
export interface Bdd {
  root: number;
  nodes: Map<number, BddNode>;
  order: readonly string[];
  /** Letters tested, not counting the two ends. */
  size: number;
}
const MAX_NODES = 60_000;

export class TooLarge extends Error {}

/** Build the diagram bottom up with a shared table of nodes, so that it is reduced from the start. */
export function buildBdd(f: Formula, order: readonly string[]): Bdd {
  const levels = new Map(order.map((x, i) => [x, i]));
  walk(f, (g) => {
    if (g.k === 'atom' && !levels.has(g.p)) throw new Error(`${g.p} is missing from the order`);
  });
  const L = order.length;
  const level = [L, L];
  const low = [0, 1];
  const high = [0, 1];
  const unique = new Map<number, Map<number, number>>();
  const make = (lv: number, lo: number, hi: number): number => {
    if (lo === hi) return lo;
    const k1 = lv * 0x4000000 + lo;
    let m = unique.get(k1);
    if (!m) unique.set(k1, (m = new Map()));
    let id = m.get(hi);
    if (id === undefined) {
      id = level.length;
      if (id > MAX_NODES) throw new TooLarge();
      level.push(lv);
      low.push(lo);
      high.push(hi);
      m.set(hi, id);
    }
    return id;
  };
  const cache = new Map<string, number>();
  type Op = 'and' | 'or' | 'imp' | 'iff';
  const leaf = (op: Op, a: number, b: number): number => {
    if (op === 'and') {
      if (a === 0 || b === 0) return 0;
      if (a === 1) return b;
      if (b === 1) return a;
    } else if (op === 'or') {
      if (a === 1 || b === 1) return 1;
      if (a === 0) return b;
      if (b === 0) return a;
    } else if (op === 'imp') {
      if (a === 0 || b === 1) return 1;
      if (a === 1) return b;
    } else if (a === b) return 1;
    else if (a === 1) return b;
    else if (b === 1) return a;
    return -1;
  };
  const apply = (op: Op, a: number, b: number): number => {
    const quick = leaf(op, a, b);
    if (quick >= 0) return quick;
    const k = `${op}${a},${b}`;
    const known = cache.get(k);
    if (known !== undefined) return known;
    const lv = Math.min(level[a], level[b]);
    const part = (x: number, hi: boolean) => (level[x] === lv ? (hi ? high[x] : low[x]) : x);
    const out = make(lv, apply(op, part(a, false), part(b, false)), apply(op, part(a, true), part(b, true)));
    cache.set(k, out);
    return out;
  };
  const go = (g: Formula): number => {
    if (g.k === 'atom') return make(levels.get(g.p)!, 0, 1);
    if (g.k === 'top') return 1;
    if (g.k === 'bot') return 0;
    if (g.k === 'not') return apply('imp', go(g.a), 0);
    if (isBinary(g)) return apply(g.k, go(g.a), go(g.b));
    throw new Error('only connectives have decision diagrams');
  };
  const root = go(f);
  const nodes = new Map<number, BddNode>();
  const visit = (id: number) => {
    if (nodes.has(id)) return;
    nodes.set(id, { id, level: level[id], low: low[id], high: high[id] });
    if (id > 1) {
      visit(low[id]);
      visit(high[id]);
    }
  };
  visit(root);
  return { root, nodes, order, size: [...nodes.keys()].filter((id) => id > 1).length };
}

/** Which way the diagram sends a row, as the nodes passed. The last one is 0 or 1. */
export function trace(b: Bdd, row: Readonly<Record<string, boolean>>): number[] {
  const out = [b.root];
  while (out[out.length - 1] > 1) {
    const n = b.nodes.get(out[out.length - 1])!;
    out.push(row[b.order[n.level]] ? n.high : n.low);
  }
  return out;
}

/** Rows of the truth table that end at 1. */
export function countTrue(b: Bdd): number {
  const memo = new Map<number, number>();
  const L = b.order.length;
  const below = (id: number): number => {
    if (id === 0) return 0;
    if (id === 1) return 1;
    let n = memo.get(id);
    if (n === undefined) {
      const x = b.nodes.get(id)!;
      n = below(x.low) * 2 ** (b.nodes.get(x.low)!.level - x.level - 1) + below(x.high) * 2 ** (b.nodes.get(x.high)!.level - x.level - 1);
      memo.set(id, n);
    }
    return n;
  };
  return below(b.root) * 2 ** (L === 0 ? 0 : b.nodes.get(b.root)!.level);
}

/** Rudell's sifting (1993): move each letter through every place and leave it at the best. Never makes the diagram larger. */
export function sift(f: Formula, order: readonly string[]): string[] {
  const measure = (o: readonly string[]) => {
    try {
      return buildBdd(f, o).size;
    } catch (e) {
      if (e instanceof TooLarge) return Infinity;
      throw e;
    }
  };
  let best = [...order];
  let least = measure(best);
  for (let round = 0; round < 3; round++) {
    const before = least;
    for (const x of order) {
      const rest = best.filter((y) => y !== x);
      for (let i = 0; i <= rest.length; i++) {
        const o = [...rest.slice(0, i), x, ...rest.slice(i)];
        const n = measure(o);
        if (n < least) [least, best] = [n, o];
      }
    }
    if (least === before) break;
  }
  return best;
}
