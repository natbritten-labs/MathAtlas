/**
 * Persistent homology of a point cloud, in degrees 0 and 1, for the Vietoris–Rips filtration:
 * at scale ε, join two points when they are within ε of each other and fill in a triangle when all
 * three of its edges are present. Connected components (H₀) are tracked with union–find as edges
 * arrive (Kruskal's algorithm); loops (H₁) by reducing the boundary matrix of triangles over the
 * integers mod 2, which pairs each loop-creating edge with the triangle that fills the loop in.
 */
import { type Pt, seededRandom } from './plane-curves';

interface Bar {
  birth: number;
  /** Infinity for a class that never dies. */
  death: number;
}

export interface Diagram {
  h0: Bar[];
  h1: Bar[];
  /** Edges sorted by length, as [i, j, length]. */
  edges: [number, number, number][];
}

/** Largest cloud handled: C(40, 3) = 9880 triangles. */
export const MAX_POINTS = 40;

/** H₀ and H₁ barcodes of the Rips filtration of the points. */
export function ripsPersistence(points: readonly Pt[]): Diagram {
  const n = Math.min(points.length, MAX_POINTS);
  const edges: [number, number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) edges.push([i, j, Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1])]);
  edges.sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
  const edgeIndex = new Map<number, number>();
  edges.forEach(([i, j], k) => edgeIndex.set(i * n + j, k));
  const eid = (i: number, j: number) => edgeIndex.get(i < j ? i * n + j : j * n + i)!;

  // H₀ by union–find.
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const h0: Bar[] = [];
  for (const [i, j, len] of edges) {
    const a = find(i);
    const b = find(j);
    if (a !== b) {
      parent[a] = b;
      h0.push({ birth: 0, death: len });
    }
  }
  if (n > 0) h0.push({ birth: 0, death: Infinity });

  // Triangles, ordered by their longest edge (the scale at which they appear).
  const tris: { value: number; order: number; boundary: number[] }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const b = [eid(i, j), eid(i, k), eid(j, k)].sort((x, y) => x - y);
        tris.push({ value: edges[b[2]][2], order: b[2], boundary: b });
      }
    }
  }
  tris.sort((a, b) => a.order - b.order || a.boundary[1] - b.boundary[1] || a.boundary[0] - b.boundary[0]);

  // Column reduction mod 2. A column is a sorted list of edge indices; its pivot is the largest.
  const pivotOwner = new Map<number, number[]>();
  const h1: Bar[] = [];
  const xor = (a: number[], b: number[]) => {
    const out: number[] = [];
    let p = 0;
    let q = 0;
    while (p < a.length || q < b.length) {
      if (q >= b.length || (p < a.length && a[p] < b[q])) out.push(a[p++]);
      else if (p >= a.length || b[q] < a[p]) out.push(b[q++]);
      else {
        p++;
        q++;
      }
    }
    return out;
  };
  for (const t of tris) {
    let col = t.boundary;
    while (col.length) {
      const low = col[col.length - 1];
      const other = pivotOwner.get(low);
      if (!other) break;
      col = xor(col, other);
    }
    if (col.length) {
      const low = col[col.length - 1];
      pivotOwner.set(low, col);
      const birth = edges[low][2];
      if (t.value > birth) h1.push({ birth, death: t.value });
    }
  }
  h1.sort((a, b) => b.death - b.birth - (a.death - a.birth));
  return { h0, h1, edges };
}

/** Betti numbers of the Rips complex at scale ε, read off the bars alive at ε. */
export function bettiAt(d: Diagram, eps: number): [number, number] {
  const alive = (b: Bar) => b.birth <= eps && eps < b.death;
  return [d.h0.filter(alive).length, d.h1.filter(alive).length];
}

export type CloudKind = 'circle' | 'annulus' | 'two-circles' | 'blob';

/** A synthetic point cloud in roughly [−1, 1]², seeded so the same sample can be redrawn. */
export function samplePoints(kind: CloudKind, count: number, noise: number, seed: number): Pt[] {
  const rand = seededRandom(seed);
  const gauss = () => {
    const u = Math.max(1e-12, rand());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
  };
  const n = Math.max(3, Math.min(MAX_POINTS, Math.floor(count)));
  const out: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * rand();
    let x: number;
    let y: number;
    if (kind === 'circle') {
      x = 0.8 * Math.cos(a);
      y = 0.8 * Math.sin(a);
    } else if (kind === 'annulus') {
      const r = 0.55 + 0.35 * Math.sqrt(rand());
      x = r * Math.cos(a);
      y = r * Math.sin(a);
    } else if (kind === 'two-circles') {
      const left = k % 2 === 0;
      x = (left ? -0.48 : 0.48) + 0.4 * Math.cos(a);
      y = 0.4 * Math.sin(a);
    } else {
      x = 0.35 * gauss();
      y = 0.35 * gauss();
    }
    out.push([x + noise * gauss(), y + noise * gauss()]);
  }
  return out;
}
