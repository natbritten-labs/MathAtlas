/**
 * Periods: integrals of flows round loops, in the plane and on a surface.
 *
 * In the plane (with a few punctures), a flow is a function (x, y) ↦ (u, v). A flow with no swirl
 * away from the punctures (a closed 1-form) has the same integral round any two loops that wind the
 * same number of times round each puncture: a whirl of strength k round a puncture gives k per turn,
 * and gradients give nothing. A flow with swirl c everywhere gives c times the enclosed signed area
 * (Green's theorem). `lineIntegral` computes integrals by adaptive Gauss–Legendre quadrature along a
 * polygon, `windingNumber` counts turns from summed angles, and `shoelaceArea` gives the signed area,
 * so each side of those statements is computed independently.
 *
 * On a mesh (`./mesh`, `./dec`), `bumpPotential` builds a smooth function from Gaussian bumps (its
 * gradient is `d0` of it), `periodVector` integrates a 1-form round a list of loops, and
 * `harmonicWithPeriods` finds the harmonic form with prescribed periods round the standard loops by
 * solving in a harmonic basis. `tubeLoopPoints` gives a copy of the loop a₁ slid round its ring.
 */
import type { Mesh } from './mesh';
import { RING, TUBE, holeCentres } from './mesh';
import { type Loop, type Stars, hodgeDecomposition, integrate, solveDense } from './dec';

// ---------------------------------------------------------------- planar flows

export interface P2 {
  x: number;
  y: number;
}

/** A planar flow: the vector (u, v) at the point (x, y). */
export type PlanarField = (x: number, y: number) => [number, number];

/** Below this squared distance from a puncture a field is taken to be zero (it is singular there). */
const TINY = 1e-24;

/** A whirl of strength k round a puncture: k(−y, x)/(2πr²) about the centre. Its integral round a loop is k per anticlockwise turn. */
export function whirl(centre: P2, k: number): PlanarField {
  return (x, y) => {
    const dx = x - centre.x;
    const dy = y - centre.y;
    const r2 = dx * dx + dy * dy;
    if (r2 < TINY) return [0, 0];
    const f = k / (2 * Math.PI * r2);
    return [-dy * f, dx * f];
  };
}

/** A source of strength s at a puncture: s(x, y)/(2πr²) about the centre, the gradient of (s/2π) log r. No swirl and no circulation. */
export function source(centre: P2, s: number): PlanarField {
  return (x, y) => {
    const dx = x - centre.x;
    const dy = y - centre.y;
    const r2 = dx * dx + dy * dy;
    if (r2 < TINY) return [0, 0];
    const f = s / (2 * Math.PI * r2);
    return [dx * f, dy * f];
  };
}

/** The gradient of the bump height · exp(−|p − centre|² / (2 width²)). */
export function bumpGradient(centre: P2, height: number, width: number): PlanarField {
  const w2 = width * width;
  return (x, y) => {
    const dx = x - centre.x;
    const dy = y - centre.y;
    const f = (-height / w2) * Math.exp(-(dx * dx + dy * dy) / (2 * w2));
    return [dx * f, dy * f];
  };
}

/** The flow c(−y, x)/2, which swirls by the same amount c at every point (its curl is c). */
export function constantCurl(c: number): PlanarField {
  return (x, y) => [(-c * y) / 2, (c * x) / 2];
}

/** The sum of several flows. */
export function sumFields(fields: PlanarField[]): PlanarField {
  return (x, y) => {
    let u = 0;
    let v = 0;
    for (const f of fields) {
      const [a, b] = f(x, y);
      u += a;
      v += b;
    }
    return [u, v];
  };
}

// Gauss–Legendre nodes and weights on [−1, 1]: 5 and 10 points, the pair used to estimate the error.
const GL5: [number, number][] = [
  [0, 0.5688888888888889],
  [-0.5384693101056831, 0.4786286704993665],
  [0.5384693101056831, 0.4786286704993665],
  [-0.906179845938664, 0.2369268850561891],
  [0.906179845938664, 0.2369268850561891],
];
const GL10: [number, number][] = [
  [-0.1488743389816312, 0.2955242247147529],
  [0.1488743389816312, 0.2955242247147529],
  [-0.4333953941292472, 0.2692667193099963],
  [0.4333953941292472, 0.2692667193099963],
  [-0.6794095682990244, 0.219086362515982],
  [0.6794095682990244, 0.219086362515982],
  [-0.8650633666889845, 0.1494513491505806],
  [0.8650633666889845, 0.1494513491505806],
  [-0.9739065285171717, 0.0666713443086881],
  [0.9739065285171717, 0.0666713443086881],
];

/** ∫ F · dr along the straight segment a → b, between parameters t0 and t1 of a + t(b − a). */
function segmentRule(field: PlanarField, a: P2, b: P2, t0: number, t1: number, rule: [number, number][]): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const mid = (t0 + t1) / 2;
  const half = (t1 - t0) / 2;
  let s = 0;
  for (const [node, weight] of rule) {
    const t = mid + half * node;
    const [u, v] = field(a.x + t * dx, a.y + t * dy);
    s += weight * (u * dx + v * dy);
  }
  return s * half;
}

function adaptiveSegment(field: PlanarField, a: P2, b: P2, t0: number, t1: number, tolerance: number, depth: number): number {
  const coarse = segmentRule(field, a, b, t0, t1, GL5);
  const fine = segmentRule(field, a, b, t0, t1, GL10);
  if (depth <= 0 || Math.abs(fine - coarse) <= tolerance) return fine;
  const m = (t0 + t1) / 2;
  return adaptiveSegment(field, a, b, t0, m, tolerance / 2, depth - 1) + adaptiveSegment(field, a, b, m, t1, tolerance / 2, depth - 1);
}

/**
 * The integral of a planar flow round the closed polygon through `points` (the last joined back to the
 * first), by adaptive Gauss–Legendre quadrature on each side. Zero for fewer than two distinct points.
 * Null if the result is not finite (a side ran through a singularity).
 */
export function lineIntegral(field: PlanarField, points: readonly P2[], tolerance = 1e-11): number | null {
  const n = points.length;
  if (n < 2) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    if (a.x === b.x && a.y === b.y) continue;
    total += adaptiveSegment(field, a, b, 0, 1, tolerance / n, 30);
  }
  return Number.isFinite(total) ? total : null;
}

/**
 * How many times the closed polygon winds anticlockwise round `point`: the angles subtended by its
 * sides, added up and divided by 2π. Null if the point lies on the polygon (within `tolerance`).
 */
export function windingNumber(points: readonly P2[], point: P2, tolerance = 1e-9): number | null {
  const n = points.length;
  if (n === 0) return 0;
  if (distanceToPolygon(points, point) <= tolerance) return null;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const ax = a.x - point.x;
    const ay = a.y - point.y;
    const bx = b.x - point.x;
    const by = b.y - point.y;
    total += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  }
  return Math.round(total / (2 * Math.PI));
}

/** The signed area of a closed polygon by the shoelace formula (positive when it runs anticlockwise; a self-crossing polygon counts each region by its winding number). */
export function shoelaceArea(points: readonly P2[]): number {
  let s = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    s += a.x * b.y - a.y * b.x;
  }
  return s / 2;
}

/** The distance from a point to the nearest side of a closed polygon (Infinity for no points). */
export function distanceToPolygon(points: readonly P2[], p: P2): number {
  const n = points.length;
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y));
  }
  return best;
}

// ---------------------------------------------------------------- on a mesh

export interface Bump {
  vertex: number;
  height: number;
  width: number;
}

/** A smooth function on the mesh: a sum of Gaussian bumps height · exp(−d²/(2 width²)), d the straight-line distance to the bump's vertex. */
export function bumpPotential(mesh: Mesh, bumps: readonly Bump[]): Float64Array {
  const p = mesh.positions;
  const out = new Float64Array(mesh.vertexCount);
  for (const { vertex, height, width } of bumps) {
    if (!(width > 0) || vertex < 0 || vertex >= mesh.vertexCount) continue;
    const cx = p[3 * vertex];
    const cy = p[3 * vertex + 1];
    const cz = p[3 * vertex + 2];
    const w2 = 2 * width * width;
    for (let v = 0; v < mesh.vertexCount; v++) {
      const d2 = (p[3 * v] - cx) ** 2 + (p[3 * v + 1] - cy) ** 2 + (p[3 * v + 2] - cz) ** 2;
      out[v] += height * Math.exp(-d2 / w2);
    }
  }
  return out;
}

/** The integral of a 1-form round each loop. */
export function periodVector(w: ArrayLike<number>, loops: readonly Loop[]): number[] {
  return loops.map((loop) => integrate(w, loop));
}

/**
 * Re-take the harmonic part of each basis form. The iterative solver leaves each form closed only to
 * about 10⁻⁸; one more pass removes almost all of that, so homologous loops then agree to about 10⁻¹¹.
 */
export function refineBasis(mesh: Mesh, stars: Stars, basis: readonly Float64Array[]): Float64Array[] {
  return basis.map((h) => hodgeDecomposition(mesh, stars, h).harmonic);
}

/**
 * The harmonic form whose integrals round `loops` are `targets`: with P the period matrix of the basis
 * (P_ij = ∫ over loop i of basis form j), solve P c = targets and return Σ c_j · basis_j.
 * Null if the sizes differ or the period matrix is singular (the loops do not span the holes).
 * With no holes (an empty basis) the answer is the zero form.
 */
export function harmonicWithPeriods(basis: readonly Float64Array[], loops: readonly Loop[], targets: readonly number[], edgeCount: number): { form: Float64Array; coefficients: number[] } | null {
  const n = basis.length;
  if (loops.length !== n || targets.length !== n) return null;
  const form = new Float64Array(edgeCount);
  if (n === 0) return { form, coefficients: [] };
  const P = loops.map((loop) => basis.map((h) => integrate(h, loop)));
  let c: number[];
  try {
    c = solveDense(P, targets.map((t) => [t])).map((row) => row[0]);
  } catch {
    return null;
  }
  if (!c.every(Number.isFinite)) return null;
  for (let j = 0; j < n; j++) {
    const h = basis[j];
    for (let e = 0; e < edgeCount; e++) form[e] += c[j] * h[e];
  }
  return { form, coefficients: c };
}

/**
 * Riemann's bilinear sum Σᵢ (∫_{aᵢ} h · ∫_{bᵢ} k − ∫_{bᵢ} h · ∫_{aᵢ} k), from the periods alone, with
 * the periods listed in the order a₁, b₁, a₂, b₂, … Null if the lists are not the same even length.
 */
export function bilinearFromPeriods(h: readonly number[], k: readonly number[]): number | null {
  if (h.length !== k.length || h.length % 2 !== 0) return null;
  let s = 0;
  for (let i = 0; i < h.length; i += 2) s += h[i] * k[i + 1] - h[i + 1] * k[i];
  return s;
}

/**
 * Sample points of a copy of the loop a₁ slid round its ring by angle `shift`.
 * On `torusMesh(n, m, R, r)` (`g` = 'torus'): the tube circle at angle `shift` round the big circle
 * (shift 0 is the standard a from `torusLoopPoints`). On `genusMesh(g)`: the tube circle of ring 1 at
 * angle −π/2 − `shift` round the ring's centre (shift 0 is the standard a₁ from `standardLoopPoints`);
 * keep |shift| clear of the place where ring 1 joins ring 2 (see `tubeShiftRange`).
 */
export function tubeLoopPoints(g: number | 'torus', shift: number, samples = 48, lift = 1, R = 1.6, r = 0.6): [number, number, number][] {
  const out: [number, number, number][] = [];
  if (g === 'torus') {
    const cu = Math.cos(shift);
    const su = Math.sin(shift);
    for (let k = 0; k < samples; k++) {
      const t = (2 * Math.PI * k) / samples;
      const rho = R + lift * r * Math.cos(t);
      out.push([rho * cu, rho * su, lift * r * Math.sin(t)]);
    }
    return out;
  }
  const c = holeCentres(g)[0];
  const phi = -Math.PI / 2 - shift;
  const nx = Math.cos(phi);
  const ny = Math.sin(phi);
  for (let k = 0; k < samples; k++) {
    const t = (2 * Math.PI * k) / samples;
    const s = lift * TUBE * Math.cos(t);
    out.push([c + RING * nx + s * nx, RING * ny + s * ny, lift * TUBE * Math.sin(t)]);
  }
  return out;
}

/**
 * How far the copy of a₁ may slide on `genusMesh(g)` for g ≥ 2 (radians, [min, max]) and stay on a
 * clean stretch of tube; on the torus or genus 1 it may go all the way round.
 */
export function tubeShiftRange(g: number | 'torus'): [number, number] {
  if (g === 'torus' || g === 1) return [0, 2 * Math.PI];
  return [-0.25, 1.5 * Math.PI - 1.3];
}
