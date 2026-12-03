/**
 * Splitting flows in three: the Hodge decomposition on the flat torus (a periodic N × N grid) and the
 * bookkeeping for the same split on a triangulated surface (`hodgeDecomposition` in `./dec`).
 *
 * The grid. Vertex (i, j) sits at the point (i, j), with indices taken mod N, so the square's opposite
 * edges are glued and the grid is a flat torus. A flow is one number per edge, its integral along the
 * edge: `h[i + N j]` on the horizontal edge (i, j) → (i + 1, j) and `v[i + N j]` on the vertical edge
 * (i, j) → (i, j + 1). Cell (i, j) is the unit square with lower-left corner (i, j). All edges have
 * length 1 and the metric is the flat one, so the inner product of two flows is the plain sum
 * Σ h·h′ + v·v′ and the energy of a flow is Σ h² + v².
 *
 *   gradient   d f            : h = f(i+1, j) − f(i, j),  v = f(i, j+1) − f(i, j)
 *   outflow    (= −dᵀ)        : out(i, j) = h(i, j) − h(i−1, j) + v(i, j) − v(i, j−1)
 *   swirl      curl           : c(i, j) = h(i, j) + v(i+1, j) − h(i, j+1) − v(i, j)   (anticlockwise)
 *   rotation   curlᵀ s        : h(i, j) = s(i, j) − s(i, j−1),  v(i, j) = s(i−1, j) − s(i, j)
 *
 * curl ∘ d = 0 and outflow ∘ curlᵀ = 0 exactly. Every flow ω splits uniquely and orthogonally as
 *   ω = dα (a gradient) + curlᵀβ (a rotation) + h (harmonic),
 * where dᵀd α = dᵀω and curl curlᵀ β = curl ω are both the five-point Laplacian 4u − (four neighbours),
 * solved exactly by a discrete Fourier transform. What is left, h, is the average wind: a constant
 * horizontal value on every horizontal edge and a constant vertical value on every vertical edge (a
 * 2-dimensional space: 2g with g = 1).
 */
import type { Mesh } from './mesh';
import { d0, d0T, d1, hodgeDecomposition, inner1, oneFormFromField, seededRandom, type Decomposition, type Stars } from './dec';

export interface GridFlow {
  n: number;
  /** horizontal edges (i, j) → (i + 1, j), index i + n j */
  h: Float64Array;
  /** vertical edges (i, j) → (i, j + 1), index i + n j */
  v: Float64Array;
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;

export function zeroFlow(n: number): GridFlow {
  return { n, h: new Float64Array(n * n), v: new Float64Array(n * n) };
}

/** a + s·b, as a new flow. */
export function addFlows(a: GridFlow, b: GridFlow, s = 1): GridFlow {
  const out = zeroFlow(a.n);
  for (let k = 0; k < a.h.length; k++) {
    out.h[k] = a.h[k] + s * b.h[k];
    out.v[k] = a.v[k] + s * b.v[k];
  }
  return out;
}

function scaleFlow(a: GridFlow, s: number): GridFlow {
  return addFlows(zeroFlow(a.n), a, s);
}

/** The gradient d f of a function on the vertices. */
export function gridGradient(n: number, f: ArrayLike<number>): GridFlow {
  const out = zeroFlow(n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j;
      out.h[k] = f[wrap(i + 1, n) + n * j] - f[k];
      out.v[k] = f[i + n * wrap(j + 1, n)] - f[k];
    }
  return out;
}

/** The net outflow at each vertex (the discrete divergence, −dᵀω). */
export function gridOutflow(w: GridFlow): Float64Array {
  const { n, h, v } = w;
  const out = new Float64Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j;
      out[k] = h[k] - h[wrap(i - 1, n) + n * j] + v[k] - v[i + n * wrap(j - 1, n)];
    }
  return out;
}

/** The anticlockwise circulation round each cell (the discrete curl, d on 1-forms). */
export function gridCurl(w: GridFlow): Float64Array {
  const { n, h, v } = w;
  const out = new Float64Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j;
      out[k] = h[k] + v[wrap(i + 1, n) + n * j] - h[i + n * wrap(j + 1, n)] - v[k];
    }
  return out;
}

/** The rotation curlᵀ s of a function on the cells: anticlockwise round a hill of s. */
export function gridRotation(n: number, s: ArrayLike<number>): GridFlow {
  const out = zeroFlow(n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j;
      out.h[k] = s[k] - s[i + n * wrap(j - 1, n)];
      out.v[k] = s[wrap(i - 1, n) + n * j] - s[k];
    }
  return out;
}

export function gridInner(a: GridFlow, b: GridFlow): number {
  let s = 0;
  for (let k = 0; k < a.h.length; k++) s += a.h[k] * b.h[k] + a.v[k] * b.v[k];
  return s;
}

export function gridEnergy(a: GridFlow): number {
  return gridInner(a, a);
}

/** The average wind: the mean horizontal and mean vertical edge values. */
export function meanWind(w: GridFlow): [number, number] {
  let x = 0;
  let y = 0;
  for (let k = 0; k < w.h.length; k++) {
    x += w.h[k];
    y += w.v[k];
  }
  return [x / w.h.length, y / w.v.length];
}

/**
 * Solve the periodic five-point Poisson problem 4u(i, j) − u(i±1, j) − u(i, j±1) = r(i, j) with a 2D
 * discrete Fourier transform. The mean of r is ignored (the problem only has a solution for mean-zero
 * r) and the answer has mean zero.
 */
export function solvePeriodicPoisson(n: number, rhs: ArrayLike<number>): Float64Array {
  const re = Float64Array.from(rhs as ArrayLike<number>);
  const im = new Float64Array(n * n);
  const cos = new Float64Array(n);
  const sin = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    cos[k] = Math.cos((2 * Math.PI * k) / n);
    sin[k] = Math.sin((2 * Math.PI * k) / n);
  }
  const rowRe = new Float64Array(n);
  const rowIm = new Float64Array(n);
  // One-dimensional DFTs along rows (stride 1) or columns (stride n), in place.
  const pass = (sign: number, stride: number, step: number) => {
    for (let line = 0; line < n; line++) {
      const base = line * step;
      for (let k = 0; k < n; k++) {
        let sr = 0;
        let si = 0;
        for (let x = 0; x < n; x++) {
          const t = (k * x) % n;
          const c = cos[t];
          const s = sign * sin[t];
          const ar = re[base + x * stride];
          const ai = im[base + x * stride];
          sr += ar * c - ai * s;
          si += ar * s + ai * c;
        }
        rowRe[k] = sr;
        rowIm[k] = si;
      }
      for (let k = 0; k < n; k++) {
        re[base + k * stride] = rowRe[k];
        im[base + k * stride] = rowIm[k];
      }
    }
  };
  pass(-1, 1, n);
  pass(-1, n, 1);
  for (let l = 0; l < n; l++)
    for (let k = 0; k < n; k++) {
      const idx = k + n * l;
      const lambda = 4 - 2 * cos[k] - 2 * cos[l];
      if (k === 0 && l === 0) {
        re[idx] = 0;
        im[idx] = 0;
      } else {
        re[idx] /= lambda;
        im[idx] /= lambda;
      }
    }
  pass(1, 1, n);
  pass(1, n, 1);
  const out = new Float64Array(n * n);
  for (let k = 0; k < n * n; k++) out[k] = re[k] / (n * n);
  return out;
}

export interface GridSplit {
  /** α on the vertices, mean zero: the gradient part is dα */
  potential: Float64Array;
  exact: GridFlow;
  /** β on the cells, mean zero: the rotation part is curlᵀβ (anticlockwise round hills of β) */
  stream: Float64Array;
  coexact: GridFlow;
  /** what is left: the average wind, constant on each family of edges */
  harmonic: GridFlow;
}

/** The Hodge decomposition of a flow on the flat torus. */
export function splitGridFlow(w: GridFlow): GridSplit {
  const n = w.n;
  // dᵀω = −outflow.
  const out = gridOutflow(w);
  for (let k = 0; k < out.length; k++) out[k] = -out[k];
  const potential = solvePeriodicPoisson(n, out);
  const exact = gridGradient(n, potential);
  const stream = solvePeriodicPoisson(n, gridCurl(w));
  const coexact = gridRotation(n, stream);
  const harmonic = zeroFlow(n);
  for (let k = 0; k < w.h.length; k++) {
    harmonic.h[k] = w.h[k] - exact.h[k] - coexact.h[k];
    harmonic.v[k] = w.v[k] - exact.v[k] - coexact.v[k];
  }
  return { potential, exact, stream, coexact, harmonic };
}

/** The flow at vertex (i, j) as an arrow: the average of the edges on either side. */
export function vertexVector(w: GridFlow, i: number, j: number): [number, number] {
  const n = w.n;
  const k = wrap(i, n) + n * wrap(j, n);
  return [(w.h[k] + w.h[wrap(i - 1, n) + n * wrap(j, n)]) / 2, (w.v[k] + w.v[wrap(i, n) + n * wrap(j - 1, n)]) / 2];
}

// ---------------------------------------------------------------- brushes

export type BrushKind = 'source' | 'sink' | 'swirlLeft' | 'swirlRight' | 'wind';

/** The radius a brush can have on an n × n grid: at least 1, and small enough not to wrap onto itself. */
export function clampRadius(n: number, radius: number): number {
  const r = Number.isFinite(radius) ? radius : 1;
  return Math.max(1, Math.min(n / 2 - 1, r));
}

/** A smooth bump 1 at the centre and 0 beyond distance R, measured round the torus. */
function bumpAt(n: number, x: number, y: number, cx: number, cy: number, R: number): number {
  const dx = wrap(x - cx + n / 2, n) - n / 2;
  const dy = wrap(y - cy + n / 2, n) - n / 2;
  const u = (dx * dx + dy * dy) / (R * R);
  return u < 1 ? (1 - u) * (1 - u) : 0;
}

/**
 * The flow one dab of a brush adds at (x, y) (grid units, any real numbers: they wrap) with the given
 * radius. A source or sink is exactly a gradient (of a hill on the vertices), a swirl is exactly a
 * rotation (of a hill on the cells), and wind blows in `direction` with a bump-shaped strength, so it
 * has all three parts. `strength` is roughly the largest edge value the dab adds.
 */
export function brushFlow(n: number, kind: BrushKind, x: number, y: number, radius: number, strength = 1, direction: [number, number] = [1, 0]): GridFlow {
  const R = clampRadius(n, radius);
  const cx = Number.isFinite(x) ? x : 0;
  const cy = Number.isFinite(y) ? y : 0;
  const s = Number.isFinite(strength) ? strength : 0;
  // The hill's steepest slope is (8 / 3√3)·height / R ≈ 1.54·height / R; scale it to `strength`.
  const height = (s * R) / 1.54;
  if (kind === 'source' || kind === 'sink') {
    const hill = new Float64Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hill[i + n * j] = height * bumpAt(n, i, j, cx, cy, R);
    // A source flows downhill from its peak, away from the centre.
    return scaleFlow(gridGradient(n, hill), kind === 'source' ? -1 : 1);
  }
  if (kind === 'swirlLeft' || kind === 'swirlRight') {
    const hill = new Float64Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hill[i + n * j] = height * bumpAt(n, i + 0.5, j + 0.5, cx, cy, R);
    return scaleFlow(gridRotation(n, hill), kind === 'swirlLeft' ? 1 : -1);
  }
  const length = Math.hypot(direction[0], direction[1]);
  const [ux, uy] = length > 0 && Number.isFinite(length) ? [direction[0] / length, direction[1] / length] : [1, 0];
  const out = zeroFlow(n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      out.h[i + n * j] = s * ux * bumpAt(n, i + 0.5, j, cx, cy, R);
      out.v[i + n * j] = s * uy * bumpAt(n, i, j + 0.5, cx, cy, R);
    }
  return out;
}

/** The same wind on every edge: a harmonic flow. */
export function uniformWind(n: number, wx: number, wy: number): GridFlow {
  const out = zeroFlow(n);
  out.h.fill(wx);
  out.v.fill(wy);
  return out;
}

export type GridPreset = 'storm' | 'trade' | 'sourceSink' | 'swirl';

/** The demo's starting flows, built from the same brushes the reader paints with. */
export function presetFlow(n: number, preset: GridPreset): GridFlow {
  let w = zeroFlow(n);
  const add = (kind: BrushKind, fx: number, fy: number, fr: number, strength = 1, direction: [number, number] = [1, 0]) => {
    w = addFlows(w, brushFlow(n, kind, fx * n, fy * n, fr * n, strength, direction));
  };
  if (preset === 'storm') {
    // A low that air spirals into anticlockwise, a high that it spirals out of clockwise, a steady breeze.
    add('swirlLeft', 0.32, 0.62, 0.22, 1.1);
    add('sink', 0.32, 0.62, 0.22, 0.45);
    add('swirlRight', 0.72, 0.3, 0.18, 0.8);
    add('source', 0.72, 0.3, 0.18, 0.35);
    w = addFlows(w, uniformWind(n, 0.25, 0.08));
  } else if (preset === 'trade') {
    // Two bands of wind blowing west, slightly converging, painted as a row of dabs each.
    for (let k = 0; k < 8; k++) {
      add('wind', k / 8, 0.28, 0.16, 0.55, [-1, 0.2]);
      add('wind', k / 8 + 0.06, 0.72, 0.16, 0.55, [-1, -0.2]);
    }
  } else if (preset === 'sourceSink') {
    add('source', 0.3, 0.5, 0.2);
    add('sink', 0.7, 0.5, 0.2);
  } else {
    add('swirlLeft', 0.3, 0.5, 0.2);
    add('swirlRight', 0.7, 0.5, 0.2);
  }
  return w;
}

// ---------------------------------------------------------------- the same split on a mesh

/**
 * A smooth random flow on a mesh: the edge integrals of a sum of a few sine waves in space, scaled to
 * energy 1 in the star1 inner product. It has a gradient, a rotation and (if the surface has holes) a
 * harmonic part. Returns all zeros if the waves happen to vanish on the mesh.
 */
export function smoothRandomFlow(mesh: Mesh, stars: Stars, seed: number): Float64Array {
  const random = seededRandom(seed);
  const waves = Array.from({ length: 6 }, () => {
    const k = [0, 0, 0].map(() => (random() * 2 - 1) * 2.4);
    const a = [0, 0, 0].map(() => random() * 2 - 1);
    return { k, a, phase: random() * 2 * Math.PI };
  });
  const w = oneFormFromField(mesh, (x, y, z) => {
    const out: [number, number, number] = [0, 0, 0];
    for (const { k, a, phase } of waves) {
      const s = Math.sin(k[0] * x + k[1] * y + k[2] * z + phase);
      out[0] += a[0] * s;
      out[1] += a[1] * s;
      out[2] += a[2] * s;
    }
    return out;
  });
  return normalise(stars, w, 1);
}

function normalise(stars: Stars, w: Float64Array, energy: number): Float64Array {
  const e = inner1(stars, w, w);
  if (!(e > 0) || !Number.isFinite(e)) return new Float64Array(w.length);
  const s = Math.sqrt(energy / e);
  for (let i = 0; i < w.length; i++) w[i] *= s;
  return w;
}

export type MeshBumpKind = 'source' | 'sink' | 'swirlLeft' | 'swirlRight';

/**
 * A flow concentrated near one vertex, with the given energy: a source or sink is exactly a gradient
 * (of a Gaussian hill on the vertices), a swirl exactly a rotation (of a Gaussian hill on the faces,
 * anticlockwise seen from outside for `swirlLeft`). Distances are straight-line distances in space.
 */
export function meshBumpFlow(mesh: Mesh, stars: Stars, kind: MeshBumpKind, vertex: number, width: number, energy = 0.3): Float64Array {
  const p = mesh.positions;
  const c = [p[3 * vertex], p[3 * vertex + 1], p[3 * vertex + 2]];
  const gauss = (x: number, y: number, z: number) => Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (width * width));
  if (kind === 'source' || kind === 'sink') {
    const hill = new Float64Array(mesh.vertexCount);
    for (let v = 0; v < mesh.vertexCount; v++) hill[v] = gauss(p[3 * v], p[3 * v + 1], p[3 * v + 2]);
    const w = d0(mesh, hill);
    return normalise(stars, kind === 'source' ? w.map((x) => -x) : w, energy);
  }
  const hill = new Float64Array(mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++) {
    const m = [0, 0, 0];
    for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) m[a] += p[3 * mesh.faces[3 * f + k] + a] / 3;
    hill[f] = gauss(m[0], m[1], m[2]);
  }
  // The rotation of a stream function on the faces: ⋆₁⁻¹ d1ᵀ β.
  const w = new Float64Array(mesh.edgeCount);
  for (let f = 0; f < mesh.faceCount; f++)
    for (let k = 0; k < 3; k++) w[mesh.faceEdges[3 * f + k]] += mesh.faceSigns[3 * f + k] * hill[f];
  for (let e = 0; e < mesh.edgeCount; e++) w[e] /= stars.star1[e];
  return normalise(stars, kind === 'swirlLeft' ? w : w.map((x) => -x), energy);
}

export interface SplitReport {
  total: number;
  exact: number;
  coexact: number;
  harmonic: number;
  /** ⟨exact, coexact⟩, ⟨exact, harmonic⟩, ⟨coexact, harmonic⟩ */
  inner: [number, number, number];
  /** the largest |d h| over the faces: the swirl left in the harmonic part */
  curlOfHarmonic: number;
  /** the largest |dᵀ⋆₁ h| over the vertices: the net outflow left in the harmonic part */
  outflowOfHarmonic: number;
}

/** Energies, cross inner products and the closedness of the harmonic part, for a decomposition of w. */
export function splitReport(mesh: Mesh, stars: Stars, w: ArrayLike<number>, dec: Decomposition): SplitReport {
  const weighted = dec.harmonic.map((x, e) => x * stars.star1[e]);
  let curl = 0;
  for (const x of d1(mesh, dec.harmonic)) curl = Math.max(curl, Math.abs(x));
  let outflow = 0;
  for (const x of d0T(mesh, weighted)) outflow = Math.max(outflow, Math.abs(x));
  return {
    total: inner1(stars, w, w),
    exact: inner1(stars, dec.exact, dec.exact),
    coexact: inner1(stars, dec.coexact, dec.coexact),
    harmonic: inner1(stars, dec.harmonic, dec.harmonic),
    inner: [inner1(stars, dec.exact, dec.coexact), inner1(stars, dec.exact, dec.harmonic), inner1(stars, dec.coexact, dec.harmonic)],
    curlOfHarmonic: curl,
    outflowOfHarmonic: outflow,
  };
}

export interface RankStep {
  /** the size of the harmonic part left after removing the directions already found, relative to the flow */
  residual: number;
  kept: boolean;
}

/** The tolerance below which a harmonic part counts as already spanned: far above rounding (about 10⁻¹¹), far below a real direction. */
export const RANK_TOLERANCE = 1e-6;

/**
 * One step of the count: take the harmonic part h of a flow w, remove its components along the
 * orthonormal `basis` (twice, for stability), and keep the rest as a new basis vector if it is larger
 * than `RANK_TOLERANCE` times the size of w. Mutates `basis`.
 */
export function rankStep(stars: Stars, basis: Float64Array[], w: ArrayLike<number>, harmonic: ArrayLike<number>): RankStep {
  const size = Math.sqrt(inner1(stars, w, w));
  if (!(size > 0)) return { residual: 0, kept: false };
  const h = Float64Array.from(harmonic as ArrayLike<number>);
  for (let pass = 0; pass < 2; pass++)
    for (const b of basis) {
      const c = inner1(stars, h, b);
      for (let e = 0; e < h.length; e++) h[e] -= c * b[e];
    }
  const rest = Math.sqrt(inner1(stars, h, h));
  const residual = rest / size;
  if (!(residual > RANK_TOLERANCE)) return { residual: Number.isFinite(residual) ? residual : 0, kept: false };
  for (let e = 0; e < h.length; e++) h[e] /= rest;
  basis.push(h);
  return { residual, kept: true };
}

/** The rank of the harmonic parts of `count` random flows (white noise on the edges, seeded). */
export function harmonicRank(mesh: Mesh, stars: Stars, count: number, seed = 1): { rank: number; steps: RankStep[] } {
  const random = seededRandom(seed);
  const basis: Float64Array[] = [];
  const steps: RankStep[] = [];
  for (let k = 0; k < count; k++) {
    const w = new Float64Array(mesh.edgeCount);
    for (let e = 0; e < w.length; e++) w[e] = 2 * random() - 1;
    steps.push(rankStep(stars, basis, w, hodgeDecomposition(mesh, stars, w).harmonic));
  }
  return { rank: basis.length, steps };
}

export interface FlowDimensions {
  V: number;
  E: number;
  F: number;
  /** V − E + F */
  euler: number;
  /** from Euler's formula: 2 − (V − E + F) */
  twoG: number;
  /** the rank of d on functions, V − (number of pieces of the edge graph), found by union–find */
  gradients: number;
  /** the rank of d on flows, F − (number of pieces of the face-adjacency graph), found by union–find; null if an edge's two faces do not run along it in opposite directions */
  rotations: number | null;
}

function pieces(count: number, pairs: [number, number][]): number {
  const parent = Int32Array.from({ length: count }, (_, i) => i);
  const find = (a: number): number => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  let pieceCount = count;
  for (const [a, b] of pairs) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
      pieceCount--;
    }
  }
  return pieceCount;
}

/**
 * How the E dimensions of flows on a mesh split: gradients (the image of d on functions), rotations
 * (the image of dᵀ on face functions) and the harmonic flows left over. The kernel of d on functions is
 * the functions constant on each piece of the edge graph; the kernel of dᵀ on face functions, when every
 * edge's two faces cross it in opposite directions (a consistently oriented surface), is the functions
 * constant on each piece of the face-adjacency graph. So both ranks are exact counts.
 */
export function flowDimensions(mesh: Mesh): FlowDimensions {
  const V = mesh.vertexCount;
  const E = mesh.edgeCount;
  const F = mesh.faceCount;
  const edgePairs: [number, number][] = [];
  for (let e = 0; e < E; e++) edgePairs.push([mesh.edges[2 * e], mesh.edges[2 * e + 1]]);
  const owner = new Int32Array(E).fill(-1);
  const ownerSign = new Int8Array(E);
  const facePairs: [number, number][] = [];
  let oriented = true;
  for (let f = 0; f < F; f++)
    for (let k = 0; k < 3; k++) {
      const e = mesh.faceEdges[3 * f + k];
      const s = mesh.faceSigns[3 * f + k];
      if (owner[e] < 0) {
        owner[e] = f;
        ownerSign[e] = s;
      } else {
        if (ownerSign[e] !== -s) oriented = false;
        facePairs.push([owner[e], f]);
      }
    }
  const euler = V - E + F;
  return {
    V,
    E,
    F,
    euler,
    twoG: 2 - euler,
    gradients: V - pieces(V, edgePairs),
    rotations: oriented ? F - pieces(F, facePairs) : null,
  };
}
