/**
 * Tubes in ℝ³: families of unit segments thickened to radius δ/2, the configurations that the
 * three-dimensional arguments are about (bushes, hairbrushes, plany and sticky families), and their
 * union volume measured on a voxel grid.
 *
 * The voxel count is a measurement at a stated resolution, not an exact volume: a voxel is counted
 * when its centre lies within the tube radius of a segment. With the grid spacing well below the
 * tube width, the count is accurate to a few per cent, which is ample for comparing families whose
 * volumes differ by factors of several.
 */

export type Vec3 = readonly [number, number, number];

export interface Tube3 {
  a: Vec3;
  b: Vec3;
}

const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const add = (p: Vec3, q: Vec3): Vec3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const mul = (p: Vec3, s: number): Vec3 => [p[0] * s, p[1] * s, p[2] * s];
const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
export const norm = (p: Vec3) => Math.hypot(p[0], p[1], p[2]);
export const unit = (p: Vec3): Vec3 => {
  const n = norm(p) || 1;
  return [p[0] / n, p[1] / n, p[2] / n];
};
export const cross = (p: Vec3, q: Vec3): Vec3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];

/** A small deterministic generator, so a seed always gives the same family. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * n roughly evenly spread unit directions in the upper hemisphere (z ≥ 0) by a Fibonacci spiral.
 * Antipodal directions give the same line, so a hemisphere is all of them.
 */
export function hemisphereDirections(n: number): Vec3[] {
  const out: Vec3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const z = 1 - (i + 0.5) / n;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const phi = i * golden;
    out.push([r * Math.cos(phi), r * Math.sin(phi), z]);
  }
  return out;
}

/** The unit segment with midpoint m and direction d. */
export function segmentAt(m: Vec3, d: Vec3): Tube3 {
  const u = unit(d);
  return { a: sub(m, mul(u, 0.5)), b: add(m, mul(u, 0.5)) };
}

/** A bush: every tube passes through the origin. */
export function bush(n: number): Tube3[] {
  return hemisphereDirections(n).map((d) => segmentAt([0, 0, 0], d));
}

/**
 * A hairbrush: a vertical stem through the origin, and tubes that each cross the stem at some
 * height, arranged in planes containing the stem. Wolff's point: tubes in different planes
 * through the stem barely meet, so the brush cannot be compressed much.
 */
export function hairbrush(planes: number, perPlane: number, seed = 1): Tube3[] {
  const r = rng(seed);
  const out: Tube3[] = [{ a: [0, 0, -0.5], b: [0, 0, 0.5] }];
  for (let p = 0; p < planes; p++) {
    const theta = (Math.PI * p) / planes;
    const across: Vec3 = [Math.cos(theta), Math.sin(theta), 0];
    for (let j = 0; j < perPlane; j++) {
      // Directions within the plane, tilted away from the stem by at least 25°.
      const tilt = (25 + (130 * (j + r() * 0.5)) / perPlane) * (Math.PI / 180);
      const d: Vec3 = add(mul(across, Math.sin(tilt)), [0, 0, Math.cos(tilt)]);
      const h = (r() - 0.5) * 0.8;
      // The crossing point on the stem sits somewhere along the tube, not always at its middle.
      const along = (r() - 0.5) * 0.5;
      out.push(segmentAt(add([0, 0, h], mul(unit(d), along)), d));
    }
  }
  return out;
}

/** One tube per direction, with midpoints scattered at random in a ball of the given radius. */
export function scattered(n: number, spread: number, seed = 1): Tube3[] {
  const r = rng(seed);
  return hemisphereDirections(n).map((d) => {
    let m: Vec3;
    do m = [2 * r() - 1, 2 * r() - 1, 2 * r() - 1];
    while (norm(m) > 1);
    return segmentAt(mul(m, spread), d);
  });
}

/**
 * A plany family: tubes in directions that all lie within `thickness` (radians) of the horizontal
 * plane, passing near the origin. Multilinear Kakeya says heavy overlap forces this shape locally.
 */
export function plany(n: number, thickness: number, seed = 1): Tube3[] {
  const r = rng(seed);
  const out: Tube3[] = [];
  for (let i = 0; i < n; i++) {
    const phi = (Math.PI * (i + 0.5)) / n;
    const lift = (2 * r() - 1) * thickness;
    const d: Vec3 = [Math.cos(phi) * Math.cos(lift), Math.sin(phi) * Math.cos(lift), Math.sin(lift)];
    out.push(segmentAt([(r() - 0.5) * 0.1, (r() - 0.5) * 0.1, (r() - 0.5) * 0.1], d));
  }
  return out;
}

/**
 * A two-scale sticky family: `coarse` fat tubes of width ρ in spread-out directions, and inside each
 * one `fine` thin tubes whose directions and positions vary only within the fat tube. Nearby
 * directions stay close together, which is what "sticky" means. With `sticky = false` the thin tubes
 * keep the same directions but their positions are scattered, breaking the structure.
 */
export function twoScale(coarse: number, fine: number, rho: number, sticky: boolean, seed = 1): Tube3[] {
  const r = rng(seed);
  // Scattered positions draw from their own stream, so sticky and non-sticky families share every direction.
  const scatter = rng(seed + 7919);
  const out: Tube3[] = [];
  const dirs = hemisphereDirections(coarse);
  for (const d of dirs) {
    const centre: Vec3 = [(r() - 0.5) * 0.6, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6];
    const u = unit(d);
    const e1 = unit(Math.abs(u[2]) < 0.9 ? cross(u, [0, 0, 1]) : cross(u, [1, 0, 0]));
    const e2 = cross(u, e1);
    for (let j = 0; j < fine; j++) {
      // Directions within angle ρ of the fat tube's axis, offsets within its radius.
      const ang = 2 * Math.PI * r();
      const rad = (rho / 2) * Math.sqrt(r());
      const tilt = rho * Math.sqrt(r());
      const dirJ = unit(add(u, add(mul(e1, tilt * Math.cos(ang + 1)), mul(e2, tilt * Math.sin(ang + 1)))));
      const offset = add(mul(e1, rad * Math.cos(ang)), mul(e2, rad * Math.sin(ang)));
      const m = sticky ? add(centre, offset) : [(scatter() - 0.5) * 0.8, (scatter() - 0.5) * 0.8, (scatter() - 0.5) * 0.8] as Vec3;
      out.push(segmentAt(m, dirJ));
    }
  }
  return out;
}

/** Squared distance from point p to the segment ab. */
export function distanceSqToSegment(p: Vec3, a: Vec3, b: Vec3): number {
  const ab = sub(b, a);
  const ap = sub(p, a);
  const L = dot(ab, ab);
  const t = L > 0 ? Math.max(0, Math.min(1, dot(ap, ab) / L)) : 0;
  const q = add(a, mul(ab, t));
  const d = sub(p, q);
  return dot(d, d);
}

export interface VoxelResult {
  /** Grid points per axis. */
  n: number;
  /** Grid spacing. */
  h: number;
  /** Number of voxels covered by at least one tube. */
  covered: number;
  /** Covered volume, covered × h³. */
  volume: number;
  /** Sum of the tube volumes (each πr²·1 plus its end caps, measured on the same grid). */
  sumVolumes: number;
  /** histogram[m] = number of voxels covered exactly m times (m ≥ 1). */
  histogram: number[];
  /** Largest multiplicity. */
  maxMultiplicity: number;
}

/**
 * Union volume and overlap multiplicity of tubes of radius `radius`, on an n × n × n grid over the
 * box [−L, L]³. Each tube touches only the voxels in its bounding box, so the cost is about
 * (number of tubes) × (radius / h)² × (1 / h).
 */
export function voxelize(tubes: readonly Tube3[], radius: number, n = 48, L = 1): VoxelResult {
  const nn = Math.max(8, Math.min(96, Math.floor(n)));
  const h = (2 * L) / nn;
  const counts = new Uint16Array(nn * nn * nn);
  const r2 = radius * radius;
  let sumCells = 0;
  const idx = (v: number) => Math.max(0, Math.min(nn - 1, Math.floor((v + L) / h)));
  for (const { a, b } of tubes) {
    const lo = [0, 1, 2].map((k) => idx(Math.min(a[k], b[k]) - radius));
    const hi = [0, 1, 2].map((k) => idx(Math.max(a[k], b[k]) + radius));
    for (let i = lo[0]; i <= hi[0]; i++) {
      const x = -L + (i + 0.5) * h;
      for (let j = lo[1]; j <= hi[1]; j++) {
        const y = -L + (j + 0.5) * h;
        for (let k = lo[2]; k <= hi[2]; k++) {
          const z = -L + (k + 0.5) * h;
          if (distanceSqToSegment([x, y, z], a, b) <= r2) {
            const c = (i * nn + j) * nn + k;
            if (counts[c] < 65535) counts[c]++;
            sumCells++;
          }
        }
      }
    }
  }
  const histogram: number[] = [0];
  let covered = 0;
  let maxM = 0;
  for (let c = 0; c < counts.length; c++) {
    const m = counts[c];
    if (!m) continue;
    covered++;
    if (m > maxM) maxM = m;
    while (histogram.length <= m) histogram.push(0);
    histogram[m]++;
  }
  const cell = h * h * h;
  return { n: nn, h, covered, volume: covered * cell, sumVolumes: sumCells * cell, histogram, maxMultiplicity: maxM };
}

/** The direction of a tube, as a unit vector in the upper hemisphere. */
export function direction(t: Tube3): Vec3 {
  const d = unit(sub(t.b, t.a));
  return d[2] < 0 ? mul(d, -1) : d;
}

/**
 * Planiness of a family of directions: the eigenvalues of the 3 × 3 moment matrix Σ dᵢdᵢᵀ / N,
 * smallest first. A smallest eigenvalue near 0 means the directions lie close to a plane; for
 * directions spread over the sphere all three are near 1/3.
 */
export function momentEigenvalues(dirs: readonly Vec3[]): [number, number, number] {
  const M = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const d of dirs) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] += d[i] * d[j];
  const N = Math.max(1, dirs.length);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] /= N;
  // Eigenvalues of a symmetric 3 × 3 matrix in closed form (trigonometric method).
  const p1 = M[0][1] ** 2 + M[0][2] ** 2 + M[1][2] ** 2;
  const q = (M[0][0] + M[1][1] + M[2][2]) / 3;
  if (p1 < 1e-15) {
    const e = [M[0][0], M[1][1], M[2][2]].sort((a, b) => a - b);
    return [e[0], e[1], e[2]];
  }
  const p2 = (M[0][0] - q) ** 2 + (M[1][1] - q) ** 2 + (M[2][2] - q) ** 2 + 2 * p1;
  const p = Math.sqrt(p2 / 6);
  const B = M.map((row, i) => row.map((v, j) => (v - (i === j ? q : 0)) / p));
  const detB =
    B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1]) - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0]) + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0]);
  const rr = Math.max(-1, Math.min(1, detB / 2));
  const phi = Math.acos(rr) / 3;
  const e1 = q + 2 * p * Math.cos(phi);
  const e3 = q + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
  const e2 = 3 * q - e1 - e3;
  const e = [e1, e2, e3].sort((a, b) => a - b);
  return [e[0], e[1], e[2]];
}
