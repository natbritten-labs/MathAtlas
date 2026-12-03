/**
 * The ellipsoid method for building dense lattice packings, and a schematic of
 * Klartag's 2025 stochastic version of it.
 *
 * The idea both Rogers (1947) and Klartag (2025) rest on:
 *
 *   If a symmetric convex body E contains no nonzero point of a lattice L in
 *   its interior, then the translates of E/2 centred at the points of L do not
 *   overlap. Two such translates meet exactly when their centres differ by a
 *   point of E — so an empty interior is precisely a packing condition.
 *
 * Applying a linear map that turns E into a ball turns that into a genuine
 * sphere packing, of density vol(E) / (2^n · det L). The whole game is to grow
 * E as large as possible while keeping its interior empty.
 *
 * Rogers grew a fixed, deterministic shape. Klartag lets the ellipsoid grow in
 * random directions, freezing each direction as a lattice point lands on the
 * boundary, and shows the expected result is a factor of n better. This module
 * runs that growth process in low dimensions so it can be watched.
 *
 * WHAT THIS IS NOT: the published theorem is an asymptotic statement proved via
 * a stochastic differential equation in dimension n. What runs here is the
 * discrete, low-dimensional process that the SDE is a continuous limit of. It
 * reproduces the mechanism and the qualitative payoff — random beats
 * deterministic — not the theorem's constants.
 */

type Matrix2 = { a: number; b: number; c: number }; // [[a, b], [b, c]]

interface GrowthStep {
  /** The quadratic form after this step. E = { x : xᵀAx ≤ 1 }. */
  A: Matrix2;
  /** The lattice point captured on the boundary at this step, if any. */
  captured: [number, number] | null;
  /** The direction the ellipse grew in. */
  direction: [number, number];
  /** Area of the ellipse after the step. */
  area: number;
}

export interface GrowthResult {
  steps: GrowthStep[];
  /** Lattice points resting on the final boundary. */
  boundaryPoints: Array<[number, number]>;
  finalA: Matrix2;
  /** Area of the final ellipse. */
  area: number;
  /** Density of the packing it certifies: area / (4 · det L). */
  density: number;
}

/** Determinant of a symmetric 2×2 matrix. */
export function det2(A: Matrix2): number {
  return A.a * A.c - A.b * A.b;
}

/** xᵀAx for a 2-vector. */
export function quadraticForm(A: Matrix2, x: number, y: number): number {
  return A.a * x * x + 2 * A.b * x * y + A.c * y * y;
}

/**
 * Area of the ellipse { x : xᵀAx ≤ 1 }, which is π/√det A.
 */
export function ellipseArea(A: Matrix2): number {
  const d = det2(A);
  return d <= 0 ? Number.POSITIVE_INFINITY : Math.PI / Math.sqrt(d);
}

/**
 * Semi-axis lengths and orientation, for drawing.
 * The axes are the eigenvectors of A; a semi-axis is 1/√λ.
 */
export function ellipseAxes(A: Matrix2): {
  major: number;
  minor: number;
  angle: number;
} {
  const trace = A.a + A.c;
  const diff = Math.sqrt((A.a - A.c) ** 2 + 4 * A.b * A.b);
  const lambda1 = (trace + diff) / 2; // larger eigenvalue -> shorter axis
  const lambda2 = (trace - diff) / 2;

  // Eigenvector for lambda2 gives the major axis direction.
  let angle: number;
  if (Math.abs(A.b) < 1e-12) {
    angle = A.a <= A.c ? 0 : Math.PI / 2;
  } else {
    angle = Math.atan2(lambda2 - A.a, A.b);
  }

  return {
    major: lambda2 > 0 ? 1 / Math.sqrt(lambda2) : Number.POSITIVE_INFINITY,
    minor: lambda1 > 0 ? 1 / Math.sqrt(lambda1) : Number.POSITIVE_INFINITY,
    angle,
  };
}

/**
 * Nonzero points of the integer lattice within a search radius, sorted by
 * norm so the nearest blocking constraints are found first.
 */
export function latticePoints(radius: number): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const r = Math.ceil(radius);
  for (let x = -r; x <= r; x++) {
    for (let y = -r; y <= r; y++) {
      if (x === 0 && y === 0) continue;
      if (x * x + y * y <= radius * radius) points.push([x, y]);
    }
  }
  points.sort((p, q) => p[0] ** 2 + p[1] ** 2 - (q[0] ** 2 + q[1] ** 2));
  return points;
}

/**
 * Run the growth process once.
 *
 * Starting from a small circle, repeatedly:
 *   1. pick a random growth direction q, orthogonal to every lattice point
 *      already resting on the boundary (growing along q must not disturb them);
 *   2. grow along q — that is, replace A by A − t·qqᵀ — taking t as large as
 *      possible without swallowing a lattice point;
 *   3. the lattice point that stops the growth joins the boundary set.
 *
 * In the plane the process halts after capturing two points, because a third
 * orthogonality constraint leaves no direction free. The randomness is in step
 * 1, and it is the entire difference between this and Rogers' construction.
 */
export function growEllipsoid(
  random: () => number,
  options: { searchRadius?: number; startScale?: number } = {},
): GrowthResult {
  const searchRadius = options.searchRadius ?? 14;
  const startScale = options.startScale ?? 40;

  let A: Matrix2 = { a: startScale, b: 0, c: startScale };
  const points = latticePoints(searchRadius);
  const boundaryPoints: Array<[number, number]> = [];
  const steps: GrowthStep[] = [];

  for (let round = 0; round < 2; round++) {
    // Choose a growth direction orthogonal to the captured points.
    let q: [number, number];
    if (boundaryPoints.length === 0) {
      const theta = random() * Math.PI * 2;
      q = [Math.cos(theta), Math.sin(theta)];
    } else {
      const [px, py] = boundaryPoints[0];
      const norm = Math.hypot(px, py);
      // The unique direction (up to sign) orthogonal to the captured point.
      q = [-py / norm, px / norm];
    }

    // Largest t with pᵀ(A − t·qqᵀ)p ≥ 1 for every nonzero lattice point p,
    // and with A − t·qqᵀ still positive definite.
    let tMax = Number.POSITIVE_INFINITY;
    let blocker: [number, number] | null = null;

    for (const p of points) {
      const projection = q[0] * p[0] + q[1] * p[1];
      const denominator = projection * projection;
      if (denominator < 1e-12) continue;
      const slack = quadraticForm(A, p[0], p[1]) - 1;
      if (slack < 0) continue; // already on or inside; cannot grow past it
      const t = slack / denominator;
      if (t < tMax) {
        tMax = t;
        blocker = p;
      }
    }

    if (!Number.isFinite(tMax) || blocker === null) break;

    // Positive definiteness: stop short if the step would flatten the ellipse.
    const candidate: Matrix2 = {
      a: A.a - tMax * q[0] * q[0],
      b: A.b - tMax * q[0] * q[1],
      c: A.c - tMax * q[1] * q[1],
    };
    if (det2(candidate) <= 1e-9) break;

    A = candidate;
    boundaryPoints.push(blocker);
    steps.push({
      A: { ...A },
      captured: blocker,
      direction: q,
      area: ellipseArea(A),
    });
  }

  const area = ellipseArea(A);
  return {
    steps,
    boundaryPoints,
    finalA: A,
    area,
    // det L = 1 for the integer lattice; the packing uses E/2, so the density
    // is area / 2² = area / 4.
    density: area / 4,
  };
}

/**
 * Rogers' deterministic starting point, for comparison: the largest circle
 * with no nonzero integer point inside is the unit circle, giving π/4.
 */
export const ROGERS_CIRCLE_DENSITY = Math.PI / 4;

/**
 * Run the process many times and summarise the distribution of densities.
 * The point of the lesson: the average beats the deterministic circle, and the
 * best runs approach the hexagonal optimum.
 */
export function sampleDensities(
  trials: number,
  random: () => number,
): { densities: number[]; mean: number; best: number; worst: number } {
  const densities: number[] = [];
  for (let i = 0; i < trials; i++) {
    densities.push(growEllipsoid(random).density);
  }
  const mean = densities.reduce((s, d) => s + d, 0) / densities.length;
  return {
    densities,
    mean,
    best: Math.max(...densities),
    worst: Math.min(...densities),
  };
}
