/**
 * The E8 lattice and its root system.
 *
 * E8 is the densest packing in eight dimensions — proven by Maryna Viazovska in
 * 2016. Its 240 minimal vectors all have norm 2, and every one of them touches
 * the sphere at the origin, which is why the kissing number in dimension 8 is
 * exactly 240.
 *
 * We build the roots rather than tabulate them, so the structure is visible:
 * there are two families, and their sizes (112 and 128) are the whole story.
 */

type Vec8 = readonly number[];

/**
 * The 240 roots of E8, each of squared length 2.
 *
 * Family 1 (112 vectors): ±1 in two coordinates, 0 elsewhere.
 * Family 2 (128 vectors): ±1/2 in every coordinate, with an even number of
 * minus signs. The even-sign condition is what makes the union a lattice.
 */
export function e8Roots(): Vec8[] {
  const roots: Vec8[] = [];

  // Family 1: choose two coordinates, choose two signs. C(8,2) × 4 = 112.
  for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
      for (const si of [1, -1]) {
        for (const sj of [1, -1]) {
          const v = new Array(8).fill(0);
          v[i] = si;
          v[j] = sj;
          roots.push(v);
        }
      }
    }
  }

  // Family 2: all half-integer vectors with an even number of minus signs.
  // 2^8 sign patterns, half of them even. = 128.
  for (let mask = 0; mask < 256; mask++) {
    let negatives = 0;
    for (let bit = 0; bit < 8; bit++) {
      if (mask & (1 << bit)) negatives++;
    }
    if (negatives % 2 !== 0) continue;
    const v: number[] = [];
    for (let bit = 0; bit < 8; bit++) {
      v.push(mask & (1 << bit) ? -0.5 : 0.5);
    }
    roots.push(v);
  }

  return roots;
}

/** Squared Euclidean length. */
export function norm2(v: Vec8): number {
  let sum = 0;
  for (let i = 0; i < v.length; i++) sum += v[i] * v[i];
  return sum;
}

/** Euclidean inner product. */
export function dot(a: Vec8, b: Vec8): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/**
 * The simple roots of E8 in the standard Bourbaki basis. Every root is an
 * integer combination of these eight, all with the same sign.
 */
export function e8SimpleRoots(): Vec8[] {
  return [
    [1, -1, 0, 0, 0, 0, 0, 0],
    [0, 1, -1, 0, 0, 0, 0, 0],
    [0, 0, 1, -1, 0, 0, 0, 0],
    [0, 0, 0, 1, -1, 0, 0, 0],
    [0, 0, 0, 0, 1, -1, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 0],
    [-0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5],
    [0, 0, 0, 0, 0, 1, -1, 0],
  ];
}

/**
 * Pairs of roots at the minimum distance from each other, for drawing edges.
 * Two roots of norm 2 are nearest neighbours when their inner product is 1,
 * putting them at squared distance 2 — the same as the minimal distance in the
 * lattice. There are 6720 such pairs.
 */
export function e8MinimalEdges(roots: Vec8[]): Array<[number, number]> {
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < roots.length; i++) {
    for (let j = i + 1; j < roots.length; j++) {
      if (Math.abs(dot(roots[i], roots[j]) - 1) < 1e-9) {
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

/**
 * A rotation in the (a, b) coordinate plane of R^8, as an 8×8 matrix.
 * Composing a few of these with incommensurable rates gives a rotation that
 * never repeats — the motion that makes an 8D object legible on a screen.
 */
export function planeRotation(a: number, b: number, angle: number): number[][] {
  const m: number[][] = Array.from({ length: 8 }, (_, i) =>
    Array.from({ length: 8 }, (_, j) => (i === j ? 1 : 0)),
  );
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  m[a][a] = c;
  m[a][b] = -s;
  m[b][a] = s;
  m[b][b] = c;
  return m;
}

/** Multiply two 8×8 matrices. */
export function matMul(A: number[][], B: number[][]): number[][] {
  const out: number[][] = Array.from({ length: 8 }, () => new Array(8).fill(0));
  for (let i = 0; i < 8; i++) {
    for (let k = 0; k < 8; k++) {
      const aik = A[i][k];
      if (aik === 0) continue;
      for (let j = 0; j < 8; j++) {
        out[i][j] += aik * B[k][j];
      }
    }
  }
  return out;
}

/** Apply an 8×8 matrix to a vector. */
export function applyMatrix(m: number[][], v: Vec8): number[] {
  const out = new Array(8).fill(0);
  for (let i = 0; i < 8; i++) {
    let sum = 0;
    for (let j = 0; j < 8; j++) sum += m[i][j] * v[j];
    out[i] = sum;
  }
  return out;
}

/**
 * Adjacency matrix of the E8 Dynkin diagram, read off the simple roots.
 *
 * Two simple roots are joined exactly when they are not orthogonal. Deriving
 * this rather than writing it down keeps it honest if the basis ever changes:
 * the diagram is a tree with three arms of lengths 1, 2 and 4 meeting at a
 * single degree-three node.
 */
function dynkinAdjacency(simple: Vec8[]): number[][] {
  const n = simple.length;
  const A = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && Math.abs(dot(simple[i], simple[j])) > 1e-9) A[i][j] = 1;
    }
  }
  return A;
}

/**
 * Basis vectors of the Coxeter plane.
 *
 * The construction: two-colour the Dynkin diagram (it is a tree, so this is
 * always possible), weight each simple root by its component in the diagram's
 * Perron–Frobenius eigenvector, and sum each colour class. The Coxeter element
 * acts on the plane those two vectors span as a rotation by 2π/30, which is
 * what sorts all 240 roots into eight rings of thirty.
 *
 * The weights must come from the actual diagram. E8 branches at a degree-three
 * node, so the eigenvector is not the simple sine progression a straight chain
 * would give, and using one produces a smeared disc instead of clean rings.
 */
export function coxeterPlaneBasis(): { u: number[]; v: number[] } {
  const simple = e8SimpleRoots();
  const A = dynkinAdjacency(simple);
  const n = simple.length;

  // Perron–Frobenius eigenvector by power iteration. The eigenvalue converges
  // to 2·cos(π/30); the diagram is small so this is cheap and exact enough.
  let weights = new Array(n).fill(1);
  for (let iter = 0; iter < 20000; iter++) {
    const next = A.map((row) => row.reduce((s, a, j) => s + a * weights[j], 0));
    const magnitude = Math.hypot(...next);
    if (magnitude === 0) break;
    weights = next.map((x) => x / magnitude);
  }

  // Two-colour the tree by breadth-first search.
  const colour = new Array(n).fill(-1);
  colour[0] = 0;
  const queue = [0];
  while (queue.length) {
    const x = queue.shift()!;
    for (let j = 0; j < n; j++) {
      if (A[x][j] && colour[j] < 0) {
        colour[j] = 1 - colour[x];
        queue.push(j);
      }
    }
  }

  const u = new Array(8).fill(0);
  const v = new Array(8).fill(0);
  for (let i = 0; i < n; i++) {
    const target = colour[i] === 0 ? u : v;
    for (let k = 0; k < 8; k++) target[k] += weights[i] * simple[i][k];
  }

  const unitU = normalize(u);
  return { u: unitU, v: normalize(orthogonalize(v, unitU)) };
}

/**
 * Project the roots onto the Coxeter plane and group them by radius.
 * Returns eight entries of thirty roots each — the signature of the
 * projection, and a direct check that the basis above is correct.
 */
export function coxeterRings(): Array<{ radius: number; count: number }> {
  const { u, v } = coxeterPlaneBasis();
  const buckets = new Map<string, { radius: number; count: number }>();

  for (const root of e8Roots()) {
    const radius = Math.hypot(dot(root, u), dot(root, v));
    const key = radius.toFixed(6);
    const existing = buckets.get(key);
    if (existing) existing.count++;
    else buckets.set(key, { radius, count: 1 });
  }

  return [...buckets.values()].sort((a, b) => a.radius - b.radius);
}

function normalize(v: number[]): number[] {
  const n = Math.sqrt(norm2(v));
  return n === 0 ? v.slice() : v.map((x) => x / n);
}

function orthogonalize(v: number[], unit: number[]): number[] {
  const d = dot(v, unit);
  return v.map((x, i) => x - d * unit[i]);
}
