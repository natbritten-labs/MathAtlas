/**
 * The structures in the Wang–Zahl proof of the Kakeya set conjecture in ℝ³, measured on small tube
 * families (after J. Zahl, "A Survey of the Kakeya conjecture, 2000–2025", arXiv:2512.09397,
 * sections 2 and 3):
 *
 *  - stickiness: a two-scale family whose thin tubes cluster inside fat ρ-tubes looks like a set of
 *    spread-out tubes both at the coarse scale and, after rescaling one fat tube, at the fine scale;
 *  - the multiscale count μ_T ≤ μ_coarse · μ_fine (survey, inequality (3.7));
 *  - planiness: the tubes through a small ball point close to a common plane, measured by the
 *    eigenvalues of their directions' moment matrix; and graininess: their union near the ball fills
 *    a thin slab, measured by the principal axes of the covered points;
 *  - the Convex Wolff Axioms: no convex set W contains more than C·|W|·δ⁻² of the δ-tubes,
 *    checked by searching over boxes of a chosen shape.
 *
 * Volumes are voxel counts at a stated resolution, as in lib/kakeya/tubes3d.ts.
 */
import { type Tube3, type Vec3, cross, direction, hemisphereDirections, norm, rng, segmentAt, unit } from './tubes3d';

const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const add = (p: Vec3, q: Vec3): Vec3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const mul = (p: Vec3, s: number): Vec3 => [p[0] * s, p[1] * s, p[2] * s];
const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const mid = (t: Tube3): Vec3 => mul(add(t.a, t.b), 0.5);

// ---------------------------------------------------------------------------------------------
// Voxel rasterisation with a callback, so several counts can be kept per voxel.

/** Calls `hit(voxelIndex)` for every voxel centre within `radius` of each tube's axis. */
function rasterize(tubes: readonly Tube3[], radius: number, n: number, L: number, hit: (voxel: number, tube: number) => void) {
  const h = (2 * L) / n;
  const r2 = radius * radius;
  const idx = (v: number) => Math.max(0, Math.min(n - 1, Math.floor((v + L) / h)));
  tubes.forEach(({ a, b }, t) => {
    const ab = sub(b, a);
    const len2 = dot(ab, ab);
    const lo = [0, 1, 2].map((k) => idx(Math.min(a[k], b[k]) - radius));
    const hi = [0, 1, 2].map((k) => idx(Math.max(a[k], b[k]) + radius));
    for (let i = lo[0]; i <= hi[0]; i++) {
      const x = -L + (i + 0.5) * h;
      for (let j = lo[1]; j <= hi[1]; j++) {
        const y = -L + (j + 0.5) * h;
        for (let k = lo[2]; k <= hi[2]; k++) {
          const z = -L + (k + 0.5) * h;
          const ap: Vec3 = [x - a[0], y - a[1], z - a[2]];
          const s = len2 > 0 ? Math.max(0, Math.min(1, dot(ap, ab) / len2)) : 0;
          const dx = ap[0] - s * ab[0];
          const dy = ap[1] - s * ab[1];
          const dz = ap[2] - s * ab[2];
          if (dx * dx + dy * dy + dz * dz <= r2) hit((i * n + j) * n + k, t);
        }
      }
    }
  });
}

// ---------------------------------------------------------------------------------------------
// Stickiness and scales.

/** Which fat tube a thin tube of twoScale(coarse, fine, …) belongs to: they are listed group by group. */
export const groupOf = (i: number, fine: number): number => Math.floor(i / Math.max(1, fine));

/**
 * One fat tube per group: the unit segment through the group's mean midpoint along its mean
 * direction. For a sticky family this is the ρ-tube containing the group.
 */
export function fatTubes(tubes: readonly Tube3[], fine: number): Tube3[] {
  const groups = Math.ceil(tubes.length / Math.max(1, fine));
  const out: Tube3[] = [];
  for (let g = 0; g < groups; g++) {
    const members = tubes.slice(g * fine, (g + 1) * fine);
    if (!members.length) continue;
    const d0 = direction(members[0]);
    let dsum: Vec3 = [0, 0, 0];
    let msum: Vec3 = [0, 0, 0];
    for (const t of members) {
      const d = direction(t);
      dsum = add(dsum, dot(d, d0) < 0 ? mul(d, -1) : d);
      msum = add(msum, mid(t));
    }
    out.push(segmentAt(mul(msum, 1 / members.length), unit(dsum)));
  }
  return out;
}

export interface ScaleSample {
  /** Tube radius used at this scale. */
  radius: number;
  /** Union volume of the tubes thickened to this radius. */
  volume: number;
  /** Sum of their volumes. */
  sum: number;
  /** Average overlap, sum / volume. */
  multiplicity: number;
  /**
   * Volume in units of one tube of this radius: roughly how many essentially distinct tubes the
   * family looks like at this scale.
   */
  distinct: number;
}

/**
 * Union volume of the family thickened to `radius`, measured on an n³ voxel grid over [−L, L]³.
 */
export function scaleSample(tubes: readonly Tube3[], radius: number, n = 48, L = 1): ScaleSample {
  const nn = Math.max(8, Math.min(96, Math.floor(n)));
  const counts = new Uint16Array(nn * nn * nn);
  let sumCells = 0;
  rasterize(tubes, radius, nn, L, (v) => {
    if (counts[v] < 65535) counts[v]++;
    sumCells++;
  });
  let covered = 0;
  for (let i = 0; i < counts.length; i++) if (counts[i]) covered++;
  const cell = ((2 * L) / nn) ** 3;
  const volume = covered * cell;
  const sum = sumCells * cell;
  // One tube's volume measured the same way would be close to πr² + (4/3)πr³.
  const one = Math.PI * radius * radius + (4 / 3) * Math.PI * radius ** 3;
  return { radius, volume, sum, multiplicity: volume > 0 ? sum / volume : 0, distinct: one > 0 ? volume / one : 0 };
}

/**
 * The thin tubes of one group, rescaled so that their fat tube becomes the unit tube along the z-axis:
 * coordinates across the fat tube are multiplied by 1/ρ, coordinates along it are kept. A δ-tube
 * becomes a (δ/ρ)-tube, and directions within angle ρ of the axis spread out to angles of order 1.
 * This is the anisotropic rescaling of the survey's section 3.1.
 */
export function rescaleGroup(tubes: readonly Tube3[], group: number, fine: number, rho: number): Tube3[] {
  const members = tubes.slice(group * fine, (group + 1) * fine);
  if (!members.length || !(rho > 0)) return [];
  const [fat] = fatTubes(members, members.length);
  const c = mid(fat);
  const u = direction(fat);
  const e1 = unit(Math.abs(u[2]) < 0.9 ? cross(u, [0, 0, 1]) : cross(u, [1, 0, 0]));
  const e2 = cross(u, e1);
  const map = (p: Vec3): Vec3 => {
    const q = sub(p, c);
    return [dot(q, e1) / rho, dot(q, e2) / rho, dot(q, u)];
  };
  return members.map((t) => ({ a: map(t.a), b: map(t.b) }));
}

export interface MultiscaleCount {
  /** Average number of thin tubes through a covered point: μ_T. */
  muT: number;
  /** Average number of distinct fat tubes whose thin tubes cover a point: μ_coarse. */
  muCoarse: number;
  /** Largest number of thin tubes from one fat tube through any point: an upper bound for μ_fine. */
  muFine: number;
  /** Largest average overlap inside one fat tube: the typical μ_fine. */
  muFineTypical: number;
  /** Average number of fat tubes (thickened to ρ) through a covered point: μ_Tρ. */
  muRho: number;
  /** Covered voxels, for the record. */
  covered: number;
}

/**
 * The quantities in the survey's inequality (3.7), μ_T ≲ μ_fine · μ_coarse, measured on a two-scale
 * family. At each covered voxel x, the count c(x) of thin tubes splits by fat tube, so
 * c(x) ≤ g(x) · m(x) with g(x) the number of fat tubes contributing and m(x) the largest contribution;
 * averaging gives μ_T ≤ μ_coarse · muFine exactly. The older estimate replaced μ_coarse by μ_Tρ, the
 * overlap of the fat tubes themselves, which is never smaller.
 */
export function multiscaleCount(tubes: readonly Tube3[], fine: number, radius: number, rho: number, n = 40, L = 1): MultiscaleCount {
  const nn = Math.max(8, Math.min(80, Math.floor(n)));
  const V = nn * nn * nn;
  const total = new Uint16Array(V);
  const groupsHit = new Uint16Array(V);
  const maxInGroup = new Uint16Array(V);
  const groups = Math.ceil(tubes.length / Math.max(1, fine));
  const own = new Uint16Array(V);
  let muFineTypical = 0;
  for (let g = 0; g < groups; g++) {
    own.fill(0);
    const members = tubes.slice(g * fine, (g + 1) * fine);
    rasterize(members, radius, nn, L, (v) => own[v]++);
    let cov = 0;
    let sum = 0;
    for (let v = 0; v < V; v++) {
      const c = own[v];
      if (!c) continue;
      cov++;
      sum += c;
      total[v] += c;
      groupsHit[v]++;
      if (c > maxInGroup[v]) maxInGroup[v] = c;
    }
    if (cov) muFineTypical = Math.max(muFineTypical, sum / cov);
  }
  const fat = new Uint16Array(V);
  rasterize(fatTubes(tubes, fine), rho / 2, nn, L, (v) => fat[v]++);
  let covered = 0;
  let sumT = 0;
  let sumG = 0;
  let sumRho = 0;
  let muFine = 0;
  for (let v = 0; v < V; v++) {
    if (!total[v]) continue;
    covered++;
    sumT += total[v];
    sumG += groupsHit[v];
    // A thin tube lies inside its fat tube, so this is at least 1 up to voxel rounding.
    sumRho += Math.max(fat[v], groupsHit[v]);
    if (maxInGroup[v] > muFine) muFine = maxInGroup[v];
  }
  if (!covered) return { muT: 0, muCoarse: 0, muFine: 0, muFineTypical: 0, muRho: 0, covered: 0 };
  return { muT: sumT / covered, muCoarse: sumG / covered, muFine, muFineTypical, muRho: sumRho / covered, covered };
}

// ---------------------------------------------------------------------------------------------
// Planiness and grains.

/**
 * Eigenvalues (ascending) and unit eigenvectors of a symmetric 3 × 3 matrix, by Jacobi rotations.
 */
export function symmetricEigen(M: readonly (readonly number[])[]): { values: [number, number, number]; vectors: [Vec3, Vec3, Vec3] } {
  const A = M.map((r) => r.slice());
  const V = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 50; sweep++) {
    const off = A[0][1] ** 2 + A[0][2] ** 2 + A[1][2] ** 2;
    if (off < 1e-22) break;
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < 3; k++) {
        const akp = A[k][p];
        const akq = A[k][q];
        A[k][p] = c * akp - s * akq;
        A[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = A[p][k];
        const aqk = A[q][k];
        A[p][k] = c * apk - s * aqk;
        A[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = V[k][p];
        const vkq = V[k][q];
        V[k][p] = c * vkp - s * vkq;
        V[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const order = [0, 1, 2].sort((i, j) => A[i][i] - A[j][j]);
  const values = order.map((i) => A[i][i]) as [number, number, number];
  const vectors = order.map((i) => unit([V[0][i], V[1][i], V[2][i]])) as [Vec3, Vec3, Vec3];
  return { values, vectors };
}

/** Tubes (as unit segments) whose axis passes within `reach` of the point c. */
export function tubesNear(tubes: readonly Tube3[], c: Vec3, reach: number): number[] {
  const out: number[] = [];
  tubes.forEach(({ a, b }, i) => {
    const ab = sub(b, a);
    const len2 = dot(ab, ab);
    const ac = sub(c, a);
    const s = len2 > 0 ? Math.max(0, Math.min(1, dot(ac, ab) / len2)) : 0;
    const d = sub(ac, mul(ab, s));
    if (dot(d, d) <= reach * reach) out.push(i);
  });
  return out;
}

export interface PlaneFit {
  /** Moment eigenvalues, ascending; they sum to 1. */
  eigenvalues: [number, number, number];
  /** Normal of the best-fitting plane through the origin of direction space. */
  normal: Vec3;
  /** Largest angle (radians) between a direction and that plane. */
  maxAngle: number;
  /** Root-mean-square angle to the plane. */
  rmsAngle: number;
}

/**
 * The plane that the directions lie closest to: the eigenvector of the smallest eigenvalue of the
 * moment matrix Σ dᵢdᵢᵀ / N. The smallest eigenvalue is the mean squared sine of the angle to that
 * plane; it is 0 when the directions are exactly coplanar and 1/3 when they are spread evenly.
 */
export function planeFit(dirs: readonly Vec3[]): PlaneFit {
  const M = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const d0 of dirs) {
    const d = unit(d0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] += d[i] * d[j];
  }
  const N = Math.max(1, dirs.length);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] /= N;
  const { values, vectors } = symmetricEigen(M);
  const normal = vectors[0];
  let maxAngle = 0;
  let sq = 0;
  for (const d0 of dirs) {
    const s = Math.min(1, Math.abs(dot(unit(d0), normal)));
    const ang = Math.asin(s);
    maxAngle = Math.max(maxAngle, ang);
    sq += ang * ang;
  }
  return { eigenvalues: values.map((v) => Math.max(0, v)) as [number, number, number], normal, maxAngle, rmsAngle: dirs.length ? Math.sqrt(sq / dirs.length) : 0 };
}

/**
 * A bush whose directions all lie within `theta` radians of the horizontal plane: n unit tubes
 * through the origin. With theta = 0 they are exactly coplanar.
 */
export function planyBush(n: number, theta: number, seed = 1): Tube3[] {
  const r = rng(seed);
  const out: Tube3[] = [];
  for (let i = 0; i < n; i++) {
    const phi = (Math.PI * (i + r() * 0.8)) / n;
    const lift = (2 * r() - 1) * theta;
    out.push(segmentAt([0, 0, 0], [Math.cos(phi) * Math.cos(lift), Math.sin(phi) * Math.cos(lift), Math.sin(lift)]));
  }
  return out;
}

/** A bush with directions spread evenly over the hemisphere. */
export function spreadBush(n: number): Tube3[] {
  return hemisphereDirections(n).map((d) => segmentAt([0, 0, 0], d));
}

export interface LocalShape {
  /** Sample points covered by the tubes inside the ball, in the principal frame (thin axis first). */
  points: [number, number, number][];
  /** Principal axes, thinnest first. */
  axes: [Vec3, Vec3, Vec3];
  /**
   * Widths along the principal axes, each √(12·variance): the side of a uniform slab with the same
   * spread, so a slab of thickness t gives t along its thin axis.
   */
  widths: [number, number, number];
  /** Fraction of the ball's sample points that are covered. */
  fill: number;
}

/**
 * The shape of the union of tubes (radius `radius`) inside the ball B(c, R), sampled on an n³ grid:
 * the principal axes of the covered sample points. For tubes through the ball that lie near a common
 * plane, the union is a slab: thin along the normal, about 2R wide in the plane. This is a grain.
 */
export function localShape(tubes: readonly Tube3[], radius: number, c: Vec3, R: number, n = 28): LocalShape {
  const near = tubesNear(tubes, c, R + radius).map((i) => tubes[i]);
  const nn = Math.max(6, Math.min(48, Math.floor(n)));
  const h = (2 * R) / nn;
  const pts: Vec3[] = [];
  let inBall = 0;
  const r2 = radius * radius;
  for (let i = 0; i < nn; i++)
    for (let j = 0; j < nn; j++)
      for (let k = 0; k < nn; k++) {
        const p: Vec3 = [c[0] - R + (i + 0.5) * h, c[1] - R + (j + 0.5) * h, c[2] - R + (k + 0.5) * h];
        const q = sub(p, c);
        if (dot(q, q) > R * R) continue;
        inBall++;
        for (const { a, b } of near) {
          const ab = sub(b, a);
          const ap = sub(p, a);
          const len2 = dot(ab, ab);
          const s = len2 > 0 ? Math.max(0, Math.min(1, dot(ap, ab) / len2)) : 0;
          const d = sub(ap, mul(ab, s));
          if (dot(d, d) <= r2) {
            pts.push(q);
            break;
          }
        }
      }
  const identity: [Vec3, Vec3, Vec3] = [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ];
  if (pts.length < 4) return { points: [], axes: identity, widths: [0, 0, 0], fill: inBall ? pts.length / inBall : 0 };
  let mean: Vec3 = [0, 0, 0];
  for (const p of pts) mean = add(mean, p);
  mean = mul(mean, 1 / pts.length);
  const C = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const p of pts) {
    const d = sub(p, mean);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j];
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] /= pts.length;
  const { values, vectors } = symmetricEigen(C);
  const widths = values.map((v) => Math.sqrt(12 * Math.max(0, v))) as [number, number, number];
  const points = pts.map((p) => [dot(p, vectors[0]), dot(p, vectors[2]), dot(p, vectors[1])] as [number, number, number]);
  return { points, axes: vectors, widths, fill: pts.length / Math.max(1, inBall) };
}

// ---------------------------------------------------------------------------------------------
// The Convex Wolff Axioms.

/**
 * Tubes packed into one horizontal slab: directions in the plane z = 0, midpoints spread in x and y.
 * Every tube fits in a slab of thickness δ, so the family badly violates the Convex Wolff Axioms.
 */
export function slabPacked(n: number, seed = 1): Tube3[] {
  const r = rng(seed);
  const out: Tube3[] = [];
  for (let i = 0; i < n; i++) {
    const phi = Math.PI * r();
    out.push(segmentAt([(r() - 0.5) * 0.5, (r() - 0.5) * 0.5, 0], [Math.cos(phi), Math.sin(phi), 0]));
  }
  return out;
}

/** An orthonormal frame for a box: e1 along the long side, e3 across the thin side. */
export interface Frame {
  e1: Vec3;
  e2: Vec3;
  e3: Vec3;
}

/** A box W: centre, frame and side lengths (long, middle, thin) along e1, e2, e3. */
export interface Box {
  centre: Vec3;
  frame: Frame;
  sides: [number, number, number];
}

export const boxVolume = (sides: readonly number[]): number => sides[0] * sides[1] * sides[2];

/**
 * Candidate orientations: the long side along a tube direction, the thin side across the plane of
 * that direction and another. Up to `limit` frames, chosen deterministically.
 */
export function candidateFrames(tubes: readonly Tube3[], limit = 120): Frame[] {
  const dirs = tubes.map(direction);
  const frames: Frame[] = [];
  if (!dirs.length) return frames;
  const k = Math.max(1, Math.min(dirs.length, Math.round(Math.sqrt(Math.max(1, limit)))));
  const pick = Array.from({ length: k }, (_, i) => Math.floor((i * dirs.length) / k));
  for (const i of pick) {
    const e1 = dirs[i];
    let added = 0;
    for (const j of pick) {
      if (frames.length >= limit) return frames;
      // Offset the partner so that it is not always one of the long-side directions.
      const jj = (j + Math.floor(dirs.length / (2 * k))) % dirs.length;
      const n = cross(e1, dirs[jj]);
      if (norm(n) < 1e-6) continue;
      const e3 = unit(n);
      frames.push({ e1, e2: cross(e3, e1), e3 });
      added++;
    }
    if (!added && frames.length < limit) {
      // Every partner parallel to e1: any frame around it will do.
      const e3 = unit(Math.abs(e1[2]) < 0.9 ? cross(e1, [0, 0, 1]) : cross(e1, [1, 0, 0]));
      frames.push({ e1, e2: cross(e3, e1), e3 });
    }
  }
  return frames;
}

/**
 * Tubes contained in the box. A tube (all points within `radius` of its axis segment) lies in a box
 * exactly when its axis segment lies in the box shrunk by `radius` on every face, and since that is
 * convex, when both endpoints do.
 */
export function tubesInBox(tubes: readonly Tube3[], radius: number, box: Box): number[] {
  const { centre, frame, sides } = box;
  const half = sides.map((s) => s / 2 - radius);
  if (half.some((h) => h < -1e-12)) return [];
  const inside = (p: Vec3) => {
    const q = sub(p, centre);
    return Math.abs(dot(q, frame.e1)) <= half[0] + 1e-9 && Math.abs(dot(q, frame.e2)) <= half[1] + 1e-9 && Math.abs(dot(q, frame.e3)) <= half[2] + 1e-9;
  };
  const out: number[] = [];
  tubes.forEach((t, i) => {
    if (inside(t.a) && inside(t.b)) out.push(i);
  });
  return out;
}

export interface WolffResult {
  box: Box | null;
  contained: number[];
  /** |W|·δ⁻², the axioms' allowance before the constant. */
  allowance: number;
  /** contained / allowance. */
  ratio: number;
}

/**
 * A small search for the box of the given sides containing the most tubes. For each candidate frame,
 * every tube's extent along the three axes is an interval; the box is tried at positions where its
 * lower faces touch some tube's lower extents, and centred on each tube. The true maximum can only
 * be larger than what is found. Resumable in slices over the frames.
 */
export class WolffSearch {
  readonly sides: [number, number, number];
  readonly delta: number;
  private readonly tubes: readonly Tube3[];
  private readonly frames: Frame[];
  private next = 0;
  best: WolffResult;

  constructor(tubes: readonly Tube3[], delta: number, sides: [number, number, number], frameLimit = 120) {
    this.tubes = tubes;
    this.delta = delta;
    this.sides = sides;
    this.frames = candidateFrames(tubes, frameLimit);
    const allowance = boxVolume(sides) / (delta * delta);
    this.best = { box: null, contained: [], allowance, ratio: 0 };
  }

  get done(): boolean {
    return this.next >= this.frames.length;
  }

  get progress(): number {
    return this.frames.length ? this.next / this.frames.length : 1;
  }

  private tryFrame(frame: Frame) {
    const r = this.delta / 2;
    const axes = [frame.e1, frame.e2, frame.e3];
    const lo: number[][] = [];
    const hi: number[][] = [];
    for (const t of this.tubes) {
      const a = axes.map((e) => dot(t.a, e));
      const b = axes.map((e) => dot(t.b, e));
      lo.push(a.map((v, k) => Math.min(v, b[k]) - r));
      hi.push(a.map((v, k) => Math.max(v, b[k]) + r));
    }
    const s = this.sides;
    const tryAt = (corner: number[]) => {
      let count = 0;
      const ids: number[] = [];
      for (let i = 0; i < this.tubes.length; i++) {
        let ok = true;
        for (let k = 0; k < 3 && ok; k++) ok = lo[i][k] >= corner[k] - 1e-9 && hi[i][k] <= corner[k] + s[k] + 1e-9;
        if (ok) {
          count++;
          ids.push(i);
        }
      }
      if (count > this.best.contained.length) {
        const c = corner.map((v, k) => v + s[k] / 2);
        const centre = add(add(mul(frame.e1, c[0]), mul(frame.e2, c[1])), mul(frame.e3, c[2]));
        this.best = { ...this.best, box: { centre, frame, sides: s }, contained: ids, ratio: count / this.best.allowance };
      }
    };
    for (let i = 0; i < this.tubes.length; i++) {
      if (hi[i].some((v, k) => v - lo[i][k] > s[k] + 1e-9)) continue;
      tryAt(lo[i]);
      tryAt(lo[i].map((v, k) => (v + hi[i][k]) / 2 - s[k] / 2));
    }
  }

  step(budgetMs = 12): boolean {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t0 = now();
    while (!this.done) {
      this.tryFrame(this.frames[this.next++]);
      if (now() - t0 > budgetMs) break;
    }
    return !this.done;
  }

  run(): this {
    while (this.step(1e9));
    return this;
  }
}
