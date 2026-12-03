/**
 * Discrete exterior calculus on a triangulated closed surface (`Mesh` from `./mesh`).
 *
 * A 0-form is a number per vertex, a 1-form a number per edge (its integral along the edge, from the
 * smaller vertex index to the larger), a 2-form a number per face (its integral over the face). The
 * derivative d takes 0-forms to 1-forms (difference along each edge) and 1-forms to 2-forms (sum round
 * each face); d∘d = 0 exactly. The metric enters only through the diagonal Hodge stars: positive
 * weights per vertex, edge and face (`hodgeStars`).
 *
 * With these, every 1-form splits uniquely and orthogonally as
 *   ω = dα (exact: a gradient) + δβ (coexact: a rotation) + h (harmonic),
 * and the harmonic part has dimension 2g on a surface with g holes: Hodge's theorem, discretely, and
 * exactly, whatever positive weights are used. `hodgeDecomposition` computes the split,
 * `harmonicBasis` a basis of harmonic forms, `homologyGenerators` 2g loops round and through the holes
 * (tree–cotree), `integrate` a 1-form along a loop, `wedgeIntegral` ∫ α ∧ β over the surface, and
 * `starOnHarmonic` the matrix of the Hodge star on harmonic forms (the complex structure: J² ≈ −1).
 */
import type { Mesh } from './mesh';

export interface Stars {
  /** dual area of each vertex */
  star0: Float64Array;
  /** cotangent weight of each edge, clamped to stay positive */
  star1: Float64Array;
  /** 1 / area of each face */
  star2: Float64Array;
}

/** A closed path along edges: the vertices in order (first not repeated at the end) and the edges with their directions. */
export interface Loop {
  vertices: number[];
  edges: number[];
  /** +1 if the loop runs along the edge from smaller to larger vertex index */
  signs: number[];
}

// ---------------------------------------------------------------- derivatives

/** d on 0-forms: the difference f(b) − f(a) along each edge a → b. */
export function d0(mesh: Mesh, f: ArrayLike<number>): Float64Array {
  const out = new Float64Array(mesh.edgeCount);
  for (let e = 0; e < mesh.edgeCount; e++) out[e] = f[mesh.edges[2 * e + 1]] - f[mesh.edges[2 * e]];
  return out;
}

/** The transpose of d0: for each vertex, the sum of the 1-form on edges arriving minus edges leaving. */
export function d0T(mesh: Mesh, w: ArrayLike<number>): Float64Array {
  const out = new Float64Array(mesh.vertexCount);
  for (let e = 0; e < mesh.edgeCount; e++) {
    out[mesh.edges[2 * e + 1]] += w[e];
    out[mesh.edges[2 * e]] -= w[e];
  }
  return out;
}

/** d on 1-forms: the circulation round each face, counter-clockwise. */
export function d1(mesh: Mesh, w: ArrayLike<number>): Float64Array {
  const out = new Float64Array(mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++)
    for (let k = 0; k < 3; k++) out[f] += mesh.faceSigns[3 * f + k] * w[mesh.faceEdges[3 * f + k]];
  return out;
}

/** The transpose of d1. */
export function d1T(mesh: Mesh, s: ArrayLike<number>): Float64Array {
  const out = new Float64Array(mesh.edgeCount);
  for (let f = 0; f < mesh.faceCount; f++)
    for (let k = 0; k < 3; k++) out[mesh.faceEdges[3 * f + k]] += mesh.faceSigns[3 * f + k] * s[f];
  return out;
}

// ---------------------------------------------------------------- metric

type P3 = [number, number, number];
const point = (m: Mesh, v: number): P3 => [m.positions[3 * v], m.positions[3 * v + 1], m.positions[3 * v + 2]];
const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: P3) => Math.sqrt(dot3(a, a));

function faceArea(mesh: Mesh, f: number): number {
  const a = point(mesh, mesh.faces[3 * f]);
  const b = point(mesh, mesh.faces[3 * f + 1]);
  const c = point(mesh, mesh.faces[3 * f + 2]);
  return 0.5 * norm3(cross3(sub3(b, a), sub3(c, a)));
}

/** The total area of the surface. */
export function surfaceArea(mesh: Mesh): number {
  let s = 0;
  for (let f = 0; f < mesh.faceCount; f++) s += faceArea(mesh, f);
  return s;
}

/**
 * The diagonal Hodge stars of the mesh's own geometry: barycentric dual areas, cotangent weights
 * (½(cot α + cot β) for the two angles facing each edge), and inverse face areas. Cotangent weights
 * can be negative on poor triangles; they are clamped to a small positive floor so every star stays
 * positive, which is all the discrete Hodge theorem needs.
 */
export function hodgeStars(mesh: Mesh): Stars {
  const star0 = new Float64Array(mesh.vertexCount);
  const star1 = new Float64Array(mesh.edgeCount);
  const star2 = new Float64Array(mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++) {
    const v = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    const p = v.map((i) => point(mesh, i));
    const area = Math.max(1e-14, 0.5 * norm3(cross3(sub3(p[1], p[0]), sub3(p[2], p[0]))));
    star2[f] = 1 / area;
    for (let k = 0; k < 3; k++) {
      star0[v[k]] += area / 3;
      // The angle at the vertex opposite edge k (edge k joins v[k] and v[k+1]).
      const o = p[(k + 2) % 3];
      const u = sub3(p[k], o);
      const w = sub3(p[(k + 1) % 3], o);
      const cot = dot3(u, w) / Math.max(1e-14, norm3(cross3(u, w)));
      star1[mesh.faceEdges[3 * f + k]] += 0.5 * cot;
    }
  }
  let mean = 0;
  for (let e = 0; e < mesh.edgeCount; e++) mean += Math.abs(star1[e]);
  mean /= mesh.edgeCount;
  for (let e = 0; e < mesh.edgeCount; e++) star1[e] = Math.max(star1[e], 0.05 * mean);
  return { star0, star1, star2 };
}

/** The inner product of two 1-forms, Σ star1 · a · b. */
export function inner1(stars: Stars, a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let e = 0; e < stars.star1.length; e++) s += stars.star1[e] * a[e] * b[e];
  return s;
}

// ---------------------------------------------------------------- solving

/**
 * Conjugate gradients for A x = b with A symmetric and positive on vectors of mean zero (a Laplacian
 * whose kernel is the constants). b is projected to mean zero first; the answer has mean zero.
 */
function solveLaplacian(apply: (x: Float64Array) => Float64Array, b: Float64Array, tolerance = 1e-13, maxIterations = 8000, projectMean = true): Float64Array {
  const n = b.length;
  const r = Float64Array.from(b);
  let mean = 0;
  if (projectMean) {
    for (let i = 0; i < n; i++) mean += r[i];
    mean /= n;
    for (let i = 0; i < n; i++) r[i] -= mean;
  }
  const x = new Float64Array(n);
  const p = Float64Array.from(r);
  let rr = 0;
  for (let i = 0; i < n; i++) rr += r[i] * r[i];
  const stop = tolerance * tolerance * Math.max(rr, 1e-300);
  for (let it = 0; it < maxIterations && rr > stop; it++) {
    const Ap = apply(p);
    let pAp = 0;
    for (let i = 0; i < n; i++) pAp += p[i] * Ap[i];
    if (!(pAp > 0)) break;
    const a = rr / pAp;
    let next = 0;
    for (let i = 0; i < n; i++) {
      x[i] += a * p[i];
      r[i] -= a * Ap[i];
      next += r[i] * r[i];
    }
    const beta = next / rr;
    rr = next;
    for (let i = 0; i < n; i++) p[i] = r[i] + beta * p[i];
  }
  if (projectMean) {
    mean = 0;
    for (let i = 0; i < n; i++) mean += x[i];
    mean /= n;
    for (let i = 0; i < n; i++) x[i] -= mean;
  }
  return x;
}

export interface Decomposition {
  /** the potential α (one number per vertex, mean zero) with exact part dα */
  potential: Float64Array;
  exact: Float64Array;
  /** the face function whose co-derivative is the coexact part */
  stream: Float64Array;
  coexact: Float64Array;
  harmonic: Float64Array;
}

/**
 * Split a 1-form into exact + coexact + harmonic parts, orthogonal in the star1 inner product.
 * The exact part solves the vertex Poisson problem d0ᵀ⋆₁d0 α = d0ᵀ⋆₁ω; the coexact part is ⋆₁⁻¹d1ᵀβ
 * with d1⋆₁⁻¹d1ᵀ β = d1 ω; the harmonic part is what is left, and is both closed and co-closed.
 */
export function hodgeDecomposition(mesh: Mesh, stars: Stars, w: ArrayLike<number>): Decomposition {
  const { star1 } = stars;
  const E = mesh.edgeCount;
  const weighted = new Float64Array(E);
  for (let e = 0; e < E; e++) weighted[e] = star1[e] * w[e];
  const potential = solveLaplacian((a) => {
    const g = d0(mesh, a);
    for (let e = 0; e < E; e++) g[e] *= star1[e];
    return d0T(mesh, g);
  }, d0T(mesh, weighted));
  const exact = d0(mesh, potential);
  const stream = solveLaplacian((s) => {
    const t = d1T(mesh, s);
    for (let e = 0; e < E; e++) t[e] /= star1[e];
    return d1(mesh, t);
  }, d1(mesh, w));
  const coexact = d1T(mesh, stream);
  for (let e = 0; e < E; e++) coexact[e] /= star1[e];
  const harmonic = new Float64Array(E);
  for (let e = 0; e < E; e++) harmonic[e] = w[e] - exact[e] - coexact[e];
  return { potential, exact, stream, coexact, harmonic };
}

/** A seeded random number generator (mulberry32), so demos and tests are reproducible. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random 1-form with values uniform in [−1, 1]. */
export function randomOneForm(mesh: Mesh, random: () => number): Float64Array {
  const w = new Float64Array(mesh.edgeCount);
  for (let e = 0; e < w.length; e++) w[e] = 2 * random() - 1;
  return w;
}

/**
 * A basis of the harmonic 1-forms, orthonormal in the star1 inner product: the harmonic parts of
 * random forms, made orthonormal and stopped once the space is full. Its length is 2g.
 */
export function harmonicBasis(mesh: Mesh, stars: Stars, seed = 1): Float64Array[] {
  const random = seededRandom(seed);
  const expected = mesh.edgeCount - mesh.vertexCount - mesh.faceCount + 2;
  const basis: Float64Array[] = [];
  for (let tries = 0; basis.length < expected && tries < expected + 6; tries++) {
    const h = hodgeDecomposition(mesh, stars, randomOneForm(mesh, random)).harmonic;
    const before = Math.sqrt(inner1(stars, h, h));
    for (let pass = 0; pass < 2; pass++)
      for (const b of basis) {
        const c = inner1(stars, h, b);
        for (let e = 0; e < h.length; e++) h[e] -= c * b[e];
      }
    const size = Math.sqrt(inner1(stars, h, h));
    if (!(size > 1e-6 * before)) continue;
    for (let e = 0; e < h.length; e++) h[e] /= size;
    basis.push(h);
  }
  return basis;
}

/** The Hodge Laplacian on 1-forms, Δ = dδ + δd (with δ the adjoint of d for the stars). */
export function hodgeLaplacian1(mesh: Mesh, stars: Stars, w: ArrayLike<number>): Float64Array {
  const { star0, star1, star2 } = stars;
  const E = mesh.edgeCount;
  const t = new Float64Array(E);
  for (let e = 0; e < E; e++) t[e] = star1[e] * w[e];
  const div = d0T(mesh, t);
  for (let v = 0; v < div.length; v++) div[v] /= star0[v];
  const grad = d0(mesh, div);
  const curl = d1(mesh, w);
  for (let f = 0; f < curl.length; f++) curl[f] *= star2[f];
  const rot = d1T(mesh, curl);
  const out = new Float64Array(E);
  // δ, the adjoint of d for the stars, is ⋆₀⁻¹d0ᵀ⋆₁ on 1-forms and ⋆₁⁻¹d1ᵀ⋆₂ on 2-forms, so
  // Δ = d(⋆₀⁻¹d0ᵀ⋆₁ω) + ⋆₁⁻¹d1ᵀ⋆₂dω, self-adjoint and positive in the star1 inner product.
  for (let e = 0; e < E; e++) out[e] = grad[e] + rot[e] / star1[e];
  return out;
}

/** The largest eigenvalue of the 1-form Laplacian, by power iteration (to choose a stable heat step). */
export function largestLaplacianEigenvalue(mesh: Mesh, stars: Stars, iterations = 60): number {
  let w = randomOneForm(mesh, seededRandom(7));
  let lambda = 0;
  for (let i = 0; i < iterations; i++) {
    const next = hodgeLaplacian1(mesh, stars, w);
    const num = inner1(stars, next, w);
    const den = inner1(stars, w, w);
    lambda = num / den;
    const size = Math.sqrt(inner1(stars, next, next));
    if (!(size > 0)) return lambda;
    w = next.map((x) => x / size) as Float64Array;
  }
  return lambda;
}

/**
 * One explicit step of the heat equation ∂ω/∂t = −Δω. Repeated, it wears away the exact and coexact
 * parts and leaves the harmonic part unchanged: the harmonic form is where heat flow comes to rest.
 * Stable for dt < 2 / λmax.
 */
export function heatStep(mesh: Mesh, stars: Stars, w: ArrayLike<number>, dt: number): Float64Array {
  const lap = hodgeLaplacian1(mesh, stars, w);
  const out = new Float64Array(mesh.edgeCount);
  for (let e = 0; e < out.length; e++) out[e] = w[e] - dt * lap[e];
  return out;
}

/**
 * One implicit (backward Euler) step of the heat equation: solve (1 + dt·Δ) ω′ = ω. Stable for any dt,
 * so a few large steps reach the harmonic form; each step damps the part of ω with Laplacian
 * eigenvalue λ by 1 / (1 + λ·dt) and leaves the harmonic part (λ = 0) alone.
 */
export function implicitHeatStep(mesh: Mesh, stars: Stars, w: ArrayLike<number>, dt: number): Float64Array {
  const { star1 } = stars;
  const E = mesh.edgeCount;
  // Multiply through by ⋆₁ to make the system symmetric: (⋆₁ + dt·⋆₁Δ) ω′ = ⋆₁ω.
  const b = new Float64Array(E);
  for (let e = 0; e < E; e++) b[e] = star1[e] * w[e];
  return solveLaplacian(
    (x) => {
      const lap = hodgeLaplacian1(mesh, stars, x);
      const out = new Float64Array(E);
      for (let e = 0; e < E; e++) out[e] = star1[e] * (x[e] + dt * lap[e]);
      return out;
    },
    b,
    1e-10,
    4000,
    false,
  );
}

// ---------------------------------------------------------------- loops

/**
 * 2g loops along edges that go round and through the holes and together generate the first homology:
 * the tree–cotree construction. Take a spanning tree of the vertices, then a spanning tree of the
 * faces across edges not in the first tree; each of the 2g edges left over closes a loop in the tree.
 */
export function homologyGenerators(mesh: Mesh): Loop[] {
  const { vertexCount: V, edgeCount: E, faceCount: F, edges } = mesh;
  const vertexEdges: number[][] = Array.from({ length: V }, () => []);
  for (let e = 0; e < E; e++) {
    vertexEdges[edges[2 * e]].push(e);
    vertexEdges[edges[2 * e + 1]].push(e);
  }
  const inTree = new Uint8Array(E);
  const parentEdge = new Int32Array(V).fill(-1);
  const depth = new Int32Array(V).fill(-1);
  depth[0] = 0;
  const queue = [0];
  for (let q = 0; q < queue.length; q++) {
    const v = queue[q];
    for (const e of vertexEdges[v]) {
      const u = edges[2 * e] === v ? edges[2 * e + 1] : edges[2 * e];
      if (depth[u] >= 0) continue;
      depth[u] = depth[v] + 1;
      parentEdge[u] = e;
      inTree[e] = 1;
      queue.push(u);
    }
  }
  const edgeFaces: number[][] = Array.from({ length: E }, () => []);
  for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) edgeFaces[mesh.faceEdges[3 * f + k]].push(f);
  const inCotree = new Uint8Array(E);
  const seen = new Uint8Array(F);
  seen[0] = 1;
  const fq = [0];
  for (let q = 0; q < fq.length; q++) {
    const f = fq[q];
    for (let k = 0; k < 3; k++) {
      const e = mesh.faceEdges[3 * f + k];
      if (inTree[e]) continue;
      const other = edgeFaces[e][0] === f ? edgeFaces[e][1] : edgeFaces[e][0];
      if (seen[other]) continue;
      seen[other] = 1;
      inCotree[e] = 1;
      fq.push(other);
    }
  }
  const up = (v: number) => {
    const e = parentEdge[v];
    return edges[2 * e] === v ? edges[2 * e + 1] : edges[2 * e];
  };
  const loops: Loop[] = [];
  for (let e = 0; e < E; e++) {
    if (inTree[e] || inCotree[e]) continue;
    const a = edges[2 * e];
    const b = edges[2 * e + 1];
    // Walk both ends up to their common ancestor.
    const fromB: number[] = [b];
    const fromA: number[] = [a];
    let x = a;
    let y = b;
    while (x !== y) {
      if (depth[x] >= depth[y]) {
        x = up(x);
        fromA.push(x);
      } else {
        y = up(y);
        fromB.push(y);
      }
    }
    // The loop: a → b along e, then b up to the ancestor, then down to a.
    const path = [...fromB, ...fromA.slice(0, -1).reverse()];
    loops.push(loopFromVertices(mesh, path, vertexEdges));
  }
  return loops;
}

/** Turn a closed vertex path (consecutive vertices joined by edges) into a `Loop`. */
function loopFromVertices(mesh: Mesh, path: number[], vertexEdges: number[][]): Loop {
  const vertices = path[0] === path[path.length - 1] ? path.slice(0, -1) : path.slice();
  // Rotate so the path starts with the leftover edge from its smaller end: keep the order as built.
  const edgesOut: number[] = [];
  const signs: number[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    const e = vertexEdges[a].find((x) => (mesh.edges[2 * x] === a && mesh.edges[2 * x + 1] === b) || (mesh.edges[2 * x] === b && mesh.edges[2 * x + 1] === a));
    if (e === undefined) throw new Error('loop vertices are not joined by an edge');
    edgesOut.push(e);
    signs.push(mesh.edges[2 * e] === a ? 1 : -1);
  }
  return { vertices, edges: edgesOut, signs };
}

/**
 * A loop along edges that follows a closed curve given by sample points: each point is snapped to the
 * nearest vertex and consecutive vertices are joined by shortest paths along edges. Back-and-forth
 * steps are removed, so the loop does not retrace itself.
 */
export function loopThroughPoints(mesh: Mesh, points: [number, number, number][]): Loop {
  const { vertexCount: V, edgeCount: E, edges, positions: p } = mesh;
  const vertexEdges: number[][] = Array.from({ length: V }, () => []);
  for (let e = 0; e < E; e++) {
    vertexEdges[edges[2 * e]].push(e);
    vertexEdges[edges[2 * e + 1]].push(e);
  }
  const nearest = (q: [number, number, number]) => {
    let best = 0;
    let bestD = Infinity;
    for (let v = 0; v < V; v++) {
      const d = (p[3 * v] - q[0]) ** 2 + (p[3 * v + 1] - q[1]) ** 2 + (p[3 * v + 2] - q[2]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  };
  const length = (e: number) => {
    const a = edges[2 * e];
    const b = edges[2 * e + 1];
    return Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]);
  };
  const shortestPath = (from: number, to: number): number[] => {
    if (from === to) return [from];
    const dist = new Float64Array(V).fill(Infinity);
    const prev = new Int32Array(V).fill(-1);
    dist[from] = 0;
    // A binary heap of [distance, vertex].
    const heap: [number, number][] = [[0, from]];
    const push = (item: [number, number]) => {
      heap.push(item);
      let i = heap.length - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heap[parent][0] <= heap[i][0]) break;
        [heap[parent], heap[i]] = [heap[i], heap[parent]];
        i = parent;
      }
    };
    const pop = (): [number, number] => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length > 0) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          const r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    while (heap.length > 0) {
      const [d, v] = pop();
      if (d > dist[v]) continue;
      if (v === to) break;
      for (const e of vertexEdges[v]) {
        const u = edges[2 * e] === v ? edges[2 * e + 1] : edges[2 * e];
        const nd = d + length(e);
        if (nd < dist[u]) {
          dist[u] = nd;
          prev[u] = v;
          push([nd, u]);
        }
      }
    }
    const path: number[] = [];
    for (let v = to; v !== -1; v = prev[v]) path.push(v);
    return path.reverse();
  };
  const anchors = points.map(nearest).filter((v, i, list) => i === 0 || v !== list[i - 1]);
  if (anchors.length > 1 && anchors[0] === anchors[anchors.length - 1]) anchors.pop();
  if (anchors.length < 2) throw new Error('the points do not make a loop on this mesh');
  let path: number[] = [];
  for (let i = 0; i < anchors.length; i++) {
    const seg = shortestPath(anchors[i], anchors[(i + 1) % anchors.length]);
    path.push(...seg.slice(0, -1));
  }
  // Remove spurs: a vertex followed by a step back to where it came from.
  let changed = true;
  while (changed && path.length > 2) {
    changed = false;
    for (let i = 0; i < path.length; i++) {
      const n = path.length;
      if (path[i] === path[(i + 2) % n]) {
        const drop = new Set([(i + 1) % n, (i + 2) % n]);
        path = path.filter((_, k) => !drop.has(k));
        changed = true;
        break;
      }
    }
  }
  return loopFromVertices(mesh, path, vertexEdges);
}

/** The integral of a 1-form along a loop. */
export function integrate(w: ArrayLike<number>, loop: Loop): number {
  let s = 0;
  for (let i = 0; i < loop.edges.length; i++) s += loop.signs[i] * w[loop.edges[i]];
  return s;
}

// ---------------------------------------------------------------- wedge and star

/**
 * ∫ α ∧ β over the surface, with the discrete wedge of 1-forms on each triangle [v0 v1 v2]:
 * (α ∧ β)(T) = ⅙ Σ over the six orderings of sign · α(first edge) · β(second edge).
 * Antisymmetric, and zero when either form is exact (Stokes).
 */
export function wedgeIntegral(mesh: Mesh, a: ArrayLike<number>, b: ArrayLike<number>): number {
  let total = 0;
  for (let f = 0; f < mesh.faceCount; f++) {
    const v = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    // Value of a 1-form along the oriented edge v[i] → v[j] of this face.
    const along = (w: ArrayLike<number>, i: number, j: number) => {
      const x = v[i];
      const y = v[j];
      for (let k = 0; k < 3; k++) {
        const e = mesh.faceEdges[3 * f + k];
        const lo = mesh.edges[2 * e];
        const hi = mesh.edges[2 * e + 1];
        if (lo === Math.min(x, y) && hi === Math.max(x, y)) return x < y ? w[e] : -w[e];
      }
      return 0;
    };
    const perms: [number, number, number, number][] = [
      [0, 1, 2, 1], [1, 2, 0, 1], [2, 0, 1, 1], [0, 2, 1, -1], [2, 1, 0, -1], [1, 0, 2, -1],
    ];
    let s = 0;
    for (const [i, j, k, sign] of perms) s += sign * along(a, i, j) * along(b, j, k);
    total += s / 6;
  }
  return total;
}

/**
 * The Hodge star on harmonic forms, as a 2g × 2g matrix J in the given basis: ⋆h_j = Σᵢ J_ij h_i.
 * From ∫ h ∧ ⋆k = ⟨h, k⟩ it is J = P⁻¹G, with G the Gram matrix of inner products and P the matrix of
 * wedge integrals. On a smooth surface J² = −1; discretely it is close. J is the complex structure:
 * h + i⋆h are the holomorphic forms.
 */
export function starOnHarmonic(mesh: Mesh, stars: Stars, basis: Float64Array[]): number[][] {
  const G = basis.map((h) => basis.map((k) => inner1(stars, h, k)));
  const P = basis.map((h) => basis.map((k) => wedgeIntegral(mesh, h, k)));
  return solveDense(P, G);
}

/**
 * The discrete star squares to −c with c a little above 1 (about 1.08 on a fine torus): the diagonal
 * cotangent star and the exact wedge of piecewise-linear forms do not quite match. Rescale J so that
 * J² = −1 on average; `defect` is c − 1, the size of that discretisation error. Null if J² is not negative.
 */
export function normaliseStar(J: number[][]): { J: number[][]; defect: number } | null {
  const n = J.length;
  if (n === 0) return { J: [], defect: 0 };
  let trace = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) trace += J[i][k] * J[k][i];
  const c = -trace / n;
  if (!(c > 0)) return null;
  const f = 1 / Math.sqrt(c);
  return { J: J.map((row) => row.map((x) => x * f)), defect: c - 1 };
}

/** Solve A X = B for square A by Gaussian elimination with partial pivoting. Throws if A is singular. */
export function solveDense(A: number[][], B: number[][]): number[][] {
  const n = A.length;
  const m = B[0]?.length ?? 0;
  const M = A.map((row, i) => [...row, ...B[i]]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[pivot][c])) pivot = r;
    if (!(Math.abs(M[pivot][c]) > 1e-12)) throw new Error('singular matrix');
    [M[c], M[pivot]] = [M[pivot], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = M[r][c] / M[c][c];
      if (factor === 0) continue;
      for (let k = c; k < n + m; k++) M[r][k] -= factor * M[c][k];
    }
  }
  return M.map((row, i) => row.slice(n).map((x) => x / M[i][i]));
}

// ---------------------------------------------------------------- drawing

/**
 * The 1-form as a tangent vector at the centre of each face (Whitney interpolation): three numbers per
 * face, for drawing arrows.
 */
export function faceVectors(mesh: Mesh, w: ArrayLike<number>): Float64Array {
  const out = new Float64Array(3 * mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++) {
    const v = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    const p = v.map((i) => point(mesh, i));
    const n = cross3(sub3(p[1], p[0]), sub3(p[2], p[0]));
    const twiceArea = norm3(n);
    if (!(twiceArea > 1e-14)) continue;
    const unit: P3 = [n[0] / twiceArea, n[1] / twiceArea, n[2] / twiceArea];
    // ∇λ_i = (n̂ × (p_k − p_j)) / (2A) for the vertex i opposite edge j → k.
    const grad = [0, 1, 2].map((i) => {
      const g = cross3(unit, sub3(p[(i + 2) % 3], p[(i + 1) % 3]));
      return [g[0] / twiceArea, g[1] / twiceArea, g[2] / twiceArea] as P3;
    });
    const vec: P3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const value = mesh.faceSigns[3 * f + k] * w[mesh.faceEdges[3 * f + k]];
      const i = k;
      const j = (k + 1) % 3;
      for (let c = 0; c < 3; c++) vec[c] += (value * (grad[j][c] - grad[i][c])) / 3;
    }
    out[3 * f] = vec[0];
    out[3 * f + 1] = vec[1];
    out[3 * f + 2] = vec[2];
  }
  return out;
}

/** The 1-form of a constant vector field: its integral along each edge (for building examples). */
export function oneFormFromField(mesh: Mesh, field: (x: number, y: number, z: number) => [number, number, number]): Float64Array {
  const w = new Float64Array(mesh.edgeCount);
  for (let e = 0; e < mesh.edgeCount; e++) {
    const a = point(mesh, mesh.edges[2 * e]);
    const b = point(mesh, mesh.edges[2 * e + 1]);
    const m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    w[e] = dot3(field(m[0], m[1], m[2]), sub3(b, a));
  }
  return w;
}
