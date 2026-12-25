import { binomial, catalan } from './exact';
import type { Rng } from './random';
import { bigBelow } from './random';

/**
 * One Catalan object in many forms. The master form is a word of n opening (true) and n closing
 * (false) brackets. Read as "( left ) right" it is a binary tree with n nodes, and every other form
 * is reached from there. Node k, counted from 0 in the order left, node, right, is the k-th closing
 * bracket, the triangle whose middle corner is k + 1, the handshake that is completed k-th and the
 * k-th car to leave the siding. So one colour per k follows an item through every picture.
 */
export type Word = readonly boolean[];

export interface Tree {
  root: number;
  left: number[];
  right: number[];
}

export function isWord(w: Word): boolean {
  let h = 0;
  for (const up of w) if ((h += up ? 1 : -1) < 0) return false;
  return h === 0;
}

export function wordToTree(w: Word): Tree {
  const n = w.length / 2;
  const left = new Array<number>(n).fill(-1);
  const right = new Array<number>(n).fill(-1);
  let closed = 0;
  let i = 0;
  const read = (): number => {
    if (i >= w.length || !w[i]) return -1;
    i++;
    const l = read();
    const k = closed++;
    i++;
    left[k] = l;
    right[k] = read();
    return k;
  };
  return { root: read(), left, right };
}

export function treeToWord(t: Tree): boolean[] {
  const out: boolean[] = [];
  const walk = (k: number) => {
    if (k < 0) return;
    out.push(true);
    walk(t.left[k]);
    out.push(false);
    walk(t.right[k]);
  };
  walk(t.root);
  return out;
}

/** The three corners of each triangle in a polygon with corners 0, …, n + 1. Triangle k has k + 1 in the middle. */
export function treeToTriangles(t: Tree): [number, number, number][] {
  const n = t.left.length;
  const out = new Array<[number, number, number]>(n);
  const walk = (k: number, a: number, b: number) => {
    if (k < 0) return;
    out[k] = [a, k + 1, b];
    walk(t.left[k], a, k + 1);
    walk(t.right[k], k + 1, b);
  };
  walk(t.root, 0, n + 1);
  return out;
}

/** The inner diagonals of a triangulation: each is the long side of the triangle hanging from it. */
export function diagonals(t: Tree): { node: number; ends: [number, number] }[] {
  const n = t.left.length;
  return treeToTriangles(t).flatMap(([a, , b], node) => (a === 0 && b === n + 1 ? [] : [{ node, ends: [a, b] as [number, number] }]));
}

/** Rotate a node above its parent, which is the flip of the diagonal it hangs from. The root is left alone. */
export function rotateUp(t: Tree, k: number): Tree {
  const left = [...t.left];
  const right = [...t.right];
  const parent = parents(t)[k];
  if (parent < 0) return t;
  const grand = parents(t)[parent];
  if (left[parent] === k) {
    left[parent] = right[k];
    right[k] = parent;
  } else {
    right[parent] = left[k];
    left[k] = parent;
  }
  if (grand >= 0) {
    if (left[grand] === parent) left[grand] = k;
    else right[grand] = k;
  }
  return { root: grand < 0 ? k : t.root, left, right };
}

export function parents(t: Tree): number[] {
  const p = new Array<number>(t.left.length).fill(-1);
  t.left.forEach((c, k) => c >= 0 && (p[c] = k));
  t.right.forEach((c, k) => c >= 0 && (p[c] = k));
  return p;
}

export function depths(t: Tree): number[] {
  const d = new Array<number>(t.left.length).fill(0);
  const walk = (k: number, at: number) => {
    if (k < 0) return;
    d[k] = at;
    walk(t.left[k], at + 1);
    walk(t.right[k], at + 1);
  };
  walk(t.root, 0);
  return d;
}

/** Handshakes: the bracket pairs, indexed by k, as positions 0 to 2n − 1. */
export function wordToPairs(w: Word): [number, number][] {
  const open: number[] = [];
  const out: [number, number][] = [];
  w.forEach((up, i) => {
    if (up) open.push(i);
    else out.push([open.pop()!, i]);
  });
  return out;
}

/** Cars 1 to n roll into a siding in order and leave from the open end: the order in which they leave. */
export function wordToExits(w: Word): number[] {
  const stack: number[] = [];
  const out: number[] = [];
  let next = 1;
  for (const up of w) {
    if (up) stack.push(next++);
    else out.push(stack.pop()!);
  }
  return out;
}

/** The word that sends cars out in this order, or null if no siding can. */
export function exitsToWord(exits: readonly number[]): boolean[] | null {
  const out: boolean[] = [];
  const stack: number[] = [];
  let next = 1;
  for (const v of exits) {
    while (next <= v) {
      stack.push(next++);
      out.push(true);
    }
    if (stack.pop() !== v) return null;
    out.push(false);
  }
  return out;
}

/** Swap symbols i and i + 1, or null when that breaks the word or changes nothing. */
export function swapAt(w: Word, i: number): boolean[] | null {
  if (i < 0 || i + 1 >= w.length || w[i] === w[i + 1]) return null;
  const out = [...w];
  [out[i], out[i + 1]] = [out[i + 1], out[i]];
  return isWord(out) ? out : null;
}

/**
 * Pull the path to height h after i symbols and let the rest give way as little as possible: it rises to
 * a tent over that point, or sinks to a dip under it. The height is moved to the nearest one a path can have.
 */
export function pullTo(w: Word, i: number, h: number): boolean[] {
  const heights = [0];
  for (const up of w) heights.push(heights[heights.length - 1] + (up ? 1 : -1));
  const most = Math.min(i, w.length - i);
  const goal = Math.max(i % 2, Math.min(most, 2 * Math.round((h - (i % 2)) / 2) + (i % 2)));
  const pulled = heights.map((v, j) => (goal > heights[i] ? Math.max(v, goal - Math.abs(j - i)) : Math.min(v, goal + Math.abs(j - i))));
  return w.map((_, j) => pulled[j + 1] > pulled[j]);
}

/** Let the people at places a and b shake hands, and their old partners too. Null if arms would cross. */
export function reconnect(w: Word, a: number, b: number): boolean[] | null {
  if (a === b) return null;
  const partner = new Array<number>(w.length);
  for (const [i, j] of wordToPairs(w)) [partner[i], partner[j]] = [j, i];
  if (partner[a] === b) return null;
  const [c, d] = [partner[a], partner[b]];
  [partner[a], partner[b], partner[c], partner[d]] = [b, a, d, c];
  const crosses = partner.some((q, p) => p < q && partner.some((s, r) => p < r && r < q && (s > q || s < p)));
  return crosses ? null : partner.map((q, p) => p < q);
}

/** The number of ways to finish a word that has height h and `left` symbols to go. */
const finish = (left: number, h: number): bigint => {
  if (h < 0 || h > left || (left - h) % 2) return BigInt(0);
  const down = (left + h) / 2;
  return binomial(left, down) - binomial(left, down + 1);
};

/** The k-th word of length 2n in dictionary order, opening bracket first. */
export function wordAt(n: number, k: bigint): boolean[] {
  const out: boolean[] = [];
  let h = 0;
  let left = k;
  for (let i = 0; i < 2 * n; i++) {
    const up = finish(2 * n - i - 1, h + 1);
    if (left < up) {
      out.push(true);
      h++;
    } else {
      left -= up;
      out.push(false);
      h--;
    }
  }
  return out;
}

export function wordRank(w: Word): bigint {
  let h = 0;
  let r = BigInt(0);
  w.forEach((up, i) => {
    if (!up) r += finish(w.length - i - 1, h + 1);
    h += up ? 1 : -1;
  });
  return r;
}

export const randomWord = (n: number, rng: Rng): boolean[] => wordAt(n, bigBelow(catalan(n), rng));
export const allWords = (n: number): boolean[][] => Array.from({ length: Number(catalan(n)) }, (_, k) => wordAt(n, BigInt(k)));
export const spell = (w: Word): string => w.map((u) => (u ? '(' : ')')).join('');

/** Loday's corner for a tree (2004): for each node, the leaves on its left times the leaves on its right. */
function lodayPoint(t: Tree): number[] {
  const leaves = (k: number): number => (k < 0 ? 1 : leaves(t.left[k]) + leaves(t.right[k]));
  return t.left.map((l, k) => leaves(l) * leaves(t.right[k]));
}

export interface Polytope {
  words: boolean[][];
  /** Corners in three dimensions, centred on the origin. */
  corners: [number, number, number][];
  /** Pairs of corners one flip apart. */
  edges: [number, number][];
  /** One face for each diagonal of the hexagon: the triangulations that use it, in order round the face. */
  faces: { ends: [number, number]; ring: number[] }[];
}

/** The solid whose 14 corners are the triangulations of a hexagon and whose edges are flips. */
export function associahedron(): Polytope {
  const words = allWords(4);
  const trees = words.map(wordToTree);
  // An orthonormal frame of the space x + y + z + w = 0.
  const s = 1 / 2;
  const frame = [[s, s, -s, -s], [s, -s, s, -s], [s, -s, -s, s]];
  const corners = trees.map((t) => frame.map((f) => lodayPoint(t).reduce((a, v, i) => a + (v - 2.5) * f[i], 0)) as [number, number, number]);
  const index = new Map(words.map((w, i) => [spell(w), i]));
  const edges: [number, number][] = [];
  trees.forEach((t, i) => {
    for (const { node } of diagonals(t)) {
      const j = index.get(spell(treeToWord(rotateUp(t, node))))!;
      if (i < j) edges.push([i, j]);
    }
  });
  const next = corners.map((_, i) => edges.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
  const on = new Map<string, number[]>();
  trees.forEach((t, i) => diagonals(t).forEach(({ ends }) => on.set(ends.join(), [...(on.get(ends.join()) ?? []), i])));
  const faces = [...on].map(([key, set]) => {
    const ring = [set[0]];
    while (ring.length < set.length) ring.push(next[ring[ring.length - 1]].find((j) => set.includes(j) && !ring.includes(j))!);
    return { ends: key.split(',').map(Number) as [number, number], ring };
  });
  return { words, corners, edges, faces };
}

/** A shortest run of steps along the edges of a graph. */
export function shortestWalk(count: number, edges: readonly (readonly [number, number])[], from: number, to: number): number[] {
  const back = new Array<number>(count).fill(-1);
  back[from] = from;
  const queue = [from];
  for (const v of queue) for (const [a, b] of edges) {
    const u = a === v ? b : b === v ? a : -1;
    if (u >= 0 && back[u] < 0) {
      back[u] = v;
      queue.push(u);
    }
  }
  if (back[to] < 0) return [];
  const walk = [to];
  while (walk[0] !== from) walk.unshift(back[walk[0]]);
  return walk;
}
