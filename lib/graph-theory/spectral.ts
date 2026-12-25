import { components, neighbours, type Graph } from './graph';
import { determinant, laplacian } from './trees';

/** Eigenvalues in rising order with orthonormal eigenvectors of a symmetric matrix, by Jacobi's rotations. */
export function eigen(M: readonly (readonly number[])[]): { values: number[]; vectors: number[][] } {
  const n = M.length;
  const A = M.map((r) => Float64Array.from(r));
  const V = M.map((_, i) => Float64Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) off += A[i][j] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.hypot(theta, 1));
        const c = 1 / Math.hypot(t, 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const [x, y] = [A[k][p], A[k][q]];
          A[k][p] = c * x - s * y;
          A[k][q] = s * x + c * y;
        }
        for (let k = 0; k < n; k++) {
          const [x, y] = [A[p][k], A[q][k]];
          A[p][k] = c * x - s * y;
          A[q][k] = s * x + c * y;
          const [u, v] = [V[p][k], V[q][k]];
          V[p][k] = c * u - s * v;
          V[q][k] = s * u + c * v;
        }
      }
    }
  }
  const order = [...A.keys()].sort((a, b) => A[a][a] - A[b][b]);
  return {
    values: order.map((i) => A[i][i]),
    // Each vector is turned so that its largest entry is positive, or its sign would be an accident.
    vectors: order.map((i) => {
      const v = [...V[i]];
      const top = v.reduce((m, x) => (Math.abs(x) > Math.abs(m) + 1e-9 ? x : m), 0);
      return top < 0 ? v.map((x) => -x) : v;
    }),
  };
}

export function adjacencyMatrix({ n, edges }: Graph): number[][] {
  const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const [a, b] of edges) A[a][b] = A[b][a] = 1;
  return A;
}

/** Voltages when one unit of current enters at s and leaves at t and every edge is a wire of resistance one; null where they are not connected. */
export function voltages(g: Graph, s: number, t: number): number[] | null {
  const adj = neighbours(g);
  // Conjugate gradients on the Laplacian, which is exact after at most n steps up to rounding.
  const x = new Float64Array(g.n);
  const r = new Float64Array(g.n);
  r[s] += 1;
  r[t] -= 1;
  let p = r.slice();
  let rr = r.reduce((a, v) => a + v * v, 0);
  for (let k = 0; k < 4 * g.n + 20 && rr > 1e-24; k++) {
    const Ap = Float64Array.from(p, (v, i) => adj[i].reduce((a, w) => a + v - p[w], 0));
    const den = p.reduce((a, v, i) => a + v * Ap[i], 0);
    if (Math.abs(den) < 1e-18) break;
    const alpha = rr / den;
    for (let i = 0; i < g.n; i++) {
      x[i] += alpha * p[i];
      r[i] -= alpha * Ap[i];
    }
    const next = r.reduce((a, v) => a + v * v, 0);
    const beta = next / rr;
    p = p.map((v, i) => r[i] + beta * v);
    rr = next;
  }
  if (s !== t && rr > 1e-12) return null;
  return Array.from(x, (v) => v - x[t]);
}

/** The resistance between two vertices (Kirchhoff): equal to the share of spanning trees that use the edge, when there is one. */
export const resistance = (g: Graph, s: number, t: number) => voltages(g, s, t)?.[s] ?? Infinity;

/**
 * The same resistance as an exact fraction (Kirchhoff, 1847): forests of two trees that keep s and t apart,
 * over spanning trees. Both are determinants of the Laplacian with rows and columns crossed out.
 */
export function exactResistance(g: Graph, s: number, t: number): [bigint, bigint] | null {
  const zero = BigInt(0);
  if (s === t) return [zero, BigInt(1)];
  const { of } = components(g);
  if (of[s] !== of[t]) return null;
  // Other pieces carry no current, and would make every count zero.
  const own = [...of.keys()].filter((v) => of[v] === of[s]);
  const L = laplacian(g).map((r) => r.map((v) => BigInt(v)));
  const without = (gone: number[]) => {
    const keep = own.filter((v) => !gone.includes(v));
    return determinant(keep.map((i) => keep.map((j) => L[i][j])));
  };
  const [top, bottom] = [without([s, t]), without([s])];
  let [a, b] = [top, bottom];
  while (b !== zero) [a, b] = [b, a % b];
  return [top / a, bottom / a];
}
