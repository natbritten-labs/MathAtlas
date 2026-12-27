import { homology, type AbelianGroup, type ChainComplex, type Column } from './algebra';

/** A simplicial complex: every face of every simplex, listed by dimension with its corners in increasing order. */
export interface Simplicial extends ChainComplex {
  simplices: number[][][];
  index: Map<string, number>[];
}
export const keyOf = (s: readonly number[]): string => s.join(',');
const inOrder = (s: readonly number[]) => s.slice().sort((a, b) => a - b);

/** Closes a list of simplices under taking faces. Corners are named by numbers; only those mentioned are used. */
export function complexOf(facets: readonly (readonly number[])[]): Simplicial {
  const top = facets.reduce((m, f) => Math.max(m, f.length - 1), 0);
  const index: Map<string, number>[] = Array.from({ length: top + 1 }, () => new Map());
  const simplices: number[][][] = index.map(() => []);
  const add = (s: number[]): void => {
    const k = s.length - 1;
    const key = keyOf(s);
    if (index[k].has(key)) return;
    index[k].set(key, simplices[k].length);
    simplices[k].push(s);
    if (k > 0) for (let i = 0; i < s.length; i++) add(s.filter((_, j) => j !== i));
  };
  for (const f of facets) add(inOrder(f));
  const d = simplices.map((list, k): Column[] => (k === 0 ? [] : list.map((s) => new Map(s.map((_, i): [number, number] => [index[k - 1].get(keyOf(s.filter((_, j) => j !== i)))!, i % 2 ? -1 : 1])))));
  return { sizes: simplices.map((l) => l.length), d, simplices, index };
}
export const homologyOf = (facets: readonly (readonly number[])[]): AbelianGroup[] => (facets.length ? homology(complexOf(facets)) : []);

/** Well-known small triangulations. */
export const SMALL = {
  /** Six corners: the projective plane, which cannot be done with fewer. */
  projective: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 1, 5], [1, 2, 4], [2, 3, 5], [1, 3, 4], [2, 4, 5], [1, 3, 5]],
  /** Seven corners: the torus, with an edge between any two of them. */
  torus: Array.from({ length: 7 }, (_, i) => [[i, (i + 1) % 7, (i + 3) % 7], [i, (i + 2) % 7, (i + 3) % 7]]).flat(),
  /** Five corners: a Möbius band. */
  mobius: Array.from({ length: 5 }, (_, i) => [i, (i + 1) % 5, (i + 2) % 5]),
  sphere: [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]],
};

/** A square with its sides glued, cut into triangles so that the result is a simplicial complex. */
export function gluedSquare(n: number, across: 'straight' | 'flipped' | 'open', upwards: 'straight' | 'flipped' | 'open'): number[][] {
  const name = (i: number, j: number): number => {
    let [x, y] = [i, j];
    for (let guard = 0; guard < 4; guard++) {
      if (x === n && across !== 'open') [x, y] = [0, across === 'flipped' ? n - y : y];
      if (y === n && upwards !== 'open') [x, y] = [upwards === 'flipped' ? n - x : x, 0];
    }
    return x * (n + 1) + y;
  };
  const out: number[][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push([name(i, j), name(i + 1, j), name(i + 1, j + 1)], [name(i, j), name(i, j + 1), name(i + 1, j + 1)]);
  return out;
}
