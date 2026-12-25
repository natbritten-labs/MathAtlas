import { bits, degrees, masks, neighbours, type Graph } from './graph';
import { maxClique } from './connectivity';

/** Colourings in which no edge joins two vertices of one colour. Colours are 0, 1, 2, …; −1 means none yet. */

export const clashes = (g: Graph, colour: readonly number[]) => g.edges.flatMap(([a, b], k) => (colour[a] >= 0 && colour[a] === colour[b] ? [k] : []));

/** Take the vertices in order and give each the first colour that none of its coloured neighbours has. */
export function greedy(g: Graph, order: readonly number[]): number[] {
  const adj = neighbours(g);
  const colour = new Array<number>(g.n).fill(-1);
  for (const v of order) {
    const taken = new Set(adj[v].map((w) => colour[w]));
    let c = 0;
    while (taken.has(c)) c++;
    colour[v] = c;
  }
  return colour;
}

export const coloursUsed = (colour: readonly number[]) => new Set(colour.filter((c) => c >= 0)).size;

/**
 * Finishes a colouring with at most k colours, always colouring next the vertex with the fewest colours left
 * (Brélaz, 1979, with backtracking). 'none' is a proof that it cannot be done; 'unknown' means the search
 * reached its limit of steps.
 */
export function colourWith(adj: readonly (readonly number[])[], k: number, fixed?: readonly number[], limit = 400000): { colour: number[]; steps: number } | 'none' | 'unknown' {
  const n = adj.length;
  const colour = fixed ? [...fixed] : new Array<number>(n).fill(-1);
  const all = k >= 30 ? 0x3fffffff : (1 << k) - 1;
  // How often each colour is barred from each vertex.
  const barred = new Uint8Array(n * k);
  const open = new Int32Array(n).fill(all);
  const set = (v: number, c: number, by: 1 | -1) => {
    for (const w of adj[v]) {
      barred[w * k + c] += by;
      if (barred[w * k + c]) open[w] &= ~(1 << c);
      else open[w] |= 1 << c;
    }
  };
  for (let v = 0; v < n; v++) {
    if (colour[v] < 0) continue;
    if (colour[v] >= k) return 'none';
    set(v, colour[v], 1);
  }
  for (let v = 0; v < n; v++) if (colour[v] >= 0 && !((open[v] >> colour[v]) & 1)) return 'none';
  let steps = 0;
  const go = (used: number): boolean | null => {
    if (++steps > limit) return null;
    let v = -1;
    let least = 99;
    for (let w = 0; w < n; w++) {
      if (colour[w] >= 0) continue;
      const room = bits(open[w]);
      if (room < least || (room === least && adj[w].length > adj[v].length)) {
        least = room;
        v = w;
      }
    }
    if (v < 0) return true;
    if (!least) return false;
    // Colours not used anywhere yet are alike, so only the first of them is worth a try.
    const top = Math.min(k - 1, used);
    for (let c = 0; c <= top; c++) {
      if (!((open[v] >> c) & 1)) continue;
      colour[v] = c;
      set(v, c, 1);
      const r = go(Math.max(used, c + 1));
      if (r !== false) return r;
      set(v, c, -1);
      colour[v] = -1;
    }
    return false;
  };
  const r = go(fixed ? k : 0);
  return r ? { colour, steps } : r === null ? 'unknown' : 'none';
}

/** The fewest colours a graph needs, exactly, or bounds when the search is too long. */
export function chromatic(g: Graph): { low: number; high: number; colour: number[]; clique: number[] } {
  if (!g.n) return { low: 0, high: 0, colour: [], clique: [] };
  const clique = maxClique(g);
  const deg = degrees(g);
  let colour = greedy(g, [...deg.keys()].sort((a, b) => deg[b] - deg[a]));
  let high = coloursUsed(colour);
  const adj = neighbours(g);
  while (high > clique.length) {
    const less = colourWith(adj, high - 1);
    if (less === 'none') return { low: high, high, colour, clique };
    if (less === 'unknown') return { low: clique.length, high, colour, clique };
    colour = less.colour;
    high--;
  }
  return { low: high, high, colour, clique };
}

/**
 * The chromatic polynomial (Birkhoff, 1912), constant term first: its value at k counts the colourings with
 * k colours to choose from. Built from the numbers of ways to split the vertices into independent sets, for
 * at most 12 vertices.
 */
export function chromaticPolynomial(g: Graph): number[] {
  if (g.n > 12) throw new Error('chromaticPolynomial: at most 12 vertices');
  const adj = masks(g);
  const full = (1 << g.n) - 1;
  const free = new Uint8Array(full + 1);
  free[0] = 1;
  for (let s = 1; s <= full; s++) {
    const v = 31 - Math.clz32(s);
    free[s] = free[s & ~(1 << v)] && !(adj[v] & s) ? 1 : 0;
  }
  // splits[s] holds, for each j, the ways to split s into j independent sets.
  const splits: number[][] = Array.from({ length: full + 1 }, () => []);
  splits[0] = [1];
  for (let s = 1; s <= full; s++) {
    const low = s & -s;
    const rest = s ^ low;
    const out = new Array<number>(bits(s) + 1).fill(0);
    for (let t = rest; ; t = (t - 1) & rest) {
      if (free[t | low]) splits[rest ^ t].forEach((c, j) => (out[j + 1] += c));
      if (!t) break;
    }
    splits[s] = out;
  }
  const poly = new Array<number>(g.n + 1).fill(0);
  let falling = [1];
  splits[full].forEach((c, j) => {
    falling.forEach((f, i) => (poly[i] += c * f));
    // Multiply by (k − j) for the next falling factorial.
    const next = new Array<number>(falling.length + 1).fill(0);
    falling.forEach((f, i) => {
      next[i + 1] += f;
      next[i] -= j * f;
    });
    falling = next;
  });
  return poly.map((c) => c + 0);
}

export const evaluate = (poly: readonly number[], x: number) => poly.reduceRight((s, c) => s * x + c, 0);

/** The 81 cells of a sudoku, joined when they share a row, a column or a box: 810 edges, nine colours. */
export function sudokuGraph(): number[][] {
  const at = (c: number) => [Math.floor(c / 9), c % 9, 3 * Math.floor(c / 27) + Math.floor((c % 9) / 3)];
  return Array.from({ length: 81 }, (_, a) => Array.from({ length: 81 }, (_, b) => b).filter((b) => a !== b && at(a).some((v, i) => v === at(b)[i])));
}

/** How many ways a colouring can be finished, counted up to a limit. */
export function countFinishes(adj: readonly (readonly number[])[], k: number, fixed: readonly number[], most = 2): number {
  const colour = [...fixed];
  const all = (1 << k) - 1;
  const open = (v: number) => adj[v].reduce((s, w) => (colour[w] >= 0 ? s & ~(1 << colour[w]) : s), all);
  for (let v = 0; v < colour.length; v++) if (colour[v] >= 0 && !((open(v) >> colour[v]) & 1)) return 0;
  const go = (left: number): number => {
    let v = -1;
    let room = 0;
    let least = 99;
    for (let w = 0; w < colour.length && least > 1; w++) {
      if (colour[w] >= 0) continue;
      const o = open(w);
      if (bits(o) < least) [least, room, v] = [bits(o), o, w];
    }
    if (v < 0) return 1;
    let found = 0;
    for (let c = 0; c < k && found < left; c++) {
      if (!((room >> c) & 1)) continue;
      colour[v] = c;
      found += go(left - found);
      colour[v] = -1;
    }
    return found;
  };
  return go(most);
}
