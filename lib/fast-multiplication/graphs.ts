/** What fast matrix products buy: walks and triangles in graphs, checking a product, and neural networks. */
/** A matrix as rows of numbers. */
type Matrix = number[][];

export function product(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  const m = b[0].length;
  return a.map((row) => {
    const out = new Array<number>(m).fill(0);
    row.forEach((x, k) => {
      if (x) for (let j = 0; j < m; j++) out[j] += x * b[k][j];
    });
    return out;
  }).slice(0, n);
}

export function power(a: Matrix, k: number): Matrix {
  let out: Matrix = a.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)));
  for (let t = 0; t < k; t++) out = product(out, a);
  return out;
}

const trace = (a: Matrix) => a.reduce((s, row, i) => s + row[i], 0);

/** Triangles: each one is counted 6 times on the diagonal of A³. */
export const trianglesByMatrix = (adj: Matrix) => trace(power(adj, 3)) / 6;

export function trianglesByListing(adj: Matrix): [number, number, number][] {
  const out: [number, number, number][] = [];
  const n = adj.length;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      if (adj[a][b]) for (let c = b + 1; c < n; c++) if (adj[a][c] && adj[b][c]) out.push([a, b, c]);
  return out;
}

/** A random graph where each pair is joined with probability p. */
export function randomGraph(n: number, p: number, rand: () => number): Matrix {
  const adj = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) if (rand() < p) adj[a][b] = adj[b][a] = 1;
  return adj;
}

/** The same graph with the link between two points added, or removed if it was there. */
export const toggleLink = (adj: Matrix, a: number, b: number): Matrix => adj.map((row, i) => row.map((x, j) => ((i === a && j === b) || (i === b && j === a) ? 1 - x : x)));

/** Walks of k steps from one point to another, as lists of points, up to `limit` of them. */
export function listWalks(adj: Matrix, from: number, to: number, k: number, limit: number): number[][] {
  const out: number[][] = [];
  const go = (path: number[]) => {
    if (out.length >= limit) return;
    const here = path[path.length - 1];
    if (path.length === k + 1) {
      if (here === to) out.push(path);
      return;
    }
    adj[here].forEach((on, next) => on && go([...path, next]));
  };
  go([from]);
  return out;
}

const times = (m: Matrix, x: readonly number[]) => m.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));

/**
 * Freivalds' check (1977): is A·B = C? Pick a random 0/1 vector x and compare A(Bx) with Cx: three
 * matrix–vector products instead of a whole product. A wrong C survives one round with probability at most 1/2.
 */
export function freivalds(a: Matrix, b: Matrix, c: Matrix, rand: () => number) {
  const x = a.map(() => (rand() < 0.5 ? 1 : 0));
  const left = times(a, times(b, x));
  const right = times(c, x);
  return { x, left, right, agree: left.every((v, i) => v === right[i]) };
}

/** Multiplications in one pass of a network with these layer widths, for a batch of inputs. */
export function networkWork(widths: readonly number[], batch: number): { layer: string; products: number }[] {
  return widths.slice(1).map((w, i) => ({ layer: `${widths[i]} → ${w}`, products: batch * widths[i] * w }));
}
