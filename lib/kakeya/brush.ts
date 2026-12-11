/**
 * Volumes of bushes and hairbrushes in ℝ³, measured on a voxel grid.
 *
 * `brushVolumes` takes a hairbrush as built by `hairbrush(planes, perPlane)` in tubes3d.ts (the stem
 * first, then the tubes plane by plane) and records, for every voxel, which planes' tubes cover it.
 * From that it reports each plane's own volume, the volume of the whole brush, and how much volume
 * is shared between different planes, and where.
 *
 * As in tubes3d.ts, a voxel counts as covered when its centre lies within the tube radius of a
 * segment, so the volumes are measurements at the grid's resolution.
 */
import { type Tube3, distanceSqToSegment } from './tubes3d';

export interface BrushVolumes {
  /** Grid points per axis and spacing. */
  n: number;
  h: number;
  /** Volume of each plane's tubes on their own (stem excluded). */
  perPlane: number[];
  /** Σ perPlane. */
  sumPlanes: number;
  /** Volume of the union of all the tubes in the planes (stem excluded). */
  union: number;
  /** Volume covered by tubes from two or more different planes. */
  shared: number;
  /** The part of `shared` within `nearStem` of the stem's axis. */
  sharedNearStem: number;
  /** The distance used for `sharedNearStem`. */
  nearStem: number;
  /** Volume of the stem tube. */
  stem: number;
}

const MAX_BRUSH_PLANES = 24;

const STEM_BIT = 1 << 31;

/**
 * Marks, voxel by voxel, which groups of tubes cover it, a few tubes per chunk so a large family
 * never freezes the page. Each tube carries a bit (from `bitOf`); a voxel's mask is the OR of the
 * bits of the tubes covering it. `tubeCells` counts every (tube, voxel) incidence, so
 * tubeCells × h³ is the sum of the tube volumes as the grid sees them.
 */
export class VoxelMaskJob {
  readonly n: number;
  readonly h: number;
  readonly L: number;
  readonly masks: Uint32Array;
  tubeCells = 0;
  private t = 0;

  constructor(
    readonly tubes: readonly Tube3[],
    readonly bitOf: (index: number) => number,
    readonly radius: number,
    n = 64,
    L = 0.75
  ) {
    this.n = Math.max(8, Math.min(112, Math.floor(n)));
    this.L = L;
    this.h = (2 * L) / this.n;
    this.masks = new Uint32Array(this.n ** 3);
  }

  get done(): boolean {
    return this.t >= this.tubes.length;
  }

  get progress(): number {
    return this.tubes.length ? this.t / this.tubes.length : 1;
  }

  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    const { n, h, L, masks } = this;
    const r2 = this.radius * this.radius;
    const idx = (v: number) => Math.max(0, Math.min(n - 1, Math.floor((v + L) / h)));
    while (!this.done) {
      const { a, b } = this.tubes[this.t];
      const bit = this.bitOf(this.t);
      this.t++;
      if (!bit) continue;
      const lo = [0, 1, 2].map((k) => idx(Math.min(a[k], b[k]) - this.radius));
      const hi = [0, 1, 2].map((k) => idx(Math.max(a[k], b[k]) + this.radius));
      for (let i = lo[0]; i <= hi[0]; i++) {
        const x = -L + (i + 0.5) * h;
        for (let j = lo[1]; j <= hi[1]; j++) {
          const y = -L + (j + 0.5) * h;
          for (let k = lo[2]; k <= hi[2]; k++) {
            const z = -L + (k + 0.5) * h;
            if (distanceSqToSegment([x, y, z], a, b) <= r2) {
              masks[(i * n + j) * n + k] |= bit;
              this.tubeCells++;
            }
          }
        }
      }
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }

  /** Volume covered by at least one tube. */
  unionVolume(): number {
    let c = 0;
    for (let i = 0; i < this.masks.length; i++) if (this.masks[i]) c++;
    return c * this.h ** 3;
  }

  /** Σ of the tube volumes as the grid sees them. */
  sumVolumes(): number {
    return this.tubeCells * this.h ** 3;
  }
}

/** A job for a hairbrush built by `hairbrush(planes, perPlane)`: the stem gets its own bit, plane p gets bit p. */
export function brushJob(tubes: readonly Tube3[], planes: number, perPlane: number, radius: number, n = 64, L = 0.75): VoxelMaskJob {
  const P = Math.max(0, Math.min(MAX_BRUSH_PLANES, Math.floor(planes)));
  const per = Math.max(1, Math.floor(perPlane));
  return new VoxelMaskJob(
    tubes,
    (t) => {
      if (t === 0) return STEM_BIT;
      const p = Math.floor((t - 1) / per);
      return p < P ? 1 << p : 0;
    },
    radius,
    n,
    L
  );
}

/** Summarise a finished hairbrush job. */
export function brushSummary(job: VoxelMaskJob, planes: number): BrushVolumes {
  const P = Math.max(0, Math.min(MAX_BRUSH_PLANES, Math.floor(planes)));
  const { n, h, L, masks } = job;
  const perCount = new Array<number>(P).fill(0);
  let union = 0;
  let shared = 0;
  let sharedNear = 0;
  let stem = 0;
  const nearStem = 4 * job.radius;
  for (let i = 0; i < n; i++) {
    const x = -L + (i + 0.5) * h;
    for (let j = 0; j < n; j++) {
      const y = -L + (j + 0.5) * h;
      const near = x * x + y * y <= nearStem * nearStem;
      for (let k = 0; k < n; k++) {
        const m = masks[(i * n + j) * n + k];
        if (!m) continue;
        if (m & STEM_BIT) stem++;
        const planesHere = m & ~STEM_BIT;
        if (!planesHere) continue;
        union++;
        let count = 0;
        for (let p = 0; p < P; p++) {
          if (planesHere & (1 << p)) {
            perCount[p]++;
            count++;
          }
        }
        if (count >= 2) {
          shared++;
          if (near) sharedNear++;
        }
      }
    }
  }
  const cell = h * h * h;
  const volumes = perCount.map((c) => c * cell);
  return {
    n,
    h,
    perPlane: volumes,
    sumPlanes: volumes.reduce((s, v) => s + v, 0),
    union: union * cell,
    shared: shared * cell,
    sharedNearStem: sharedNear * cell,
    nearStem,
    stem: stem * cell,
  };
}

/**
 * Voxel volumes of a hairbrush, in one go. `planes` and `perPlane` must match how `tubes` was built:
 * tube 0 is the stem (the vertical segment through the origin), and tube 1 + p·perPlane + j belongs
 * to plane p.
 */
export function brushVolumes(tubes: readonly Tube3[], planes: number, perPlane: number, radius: number, n = 64, L = 0.75): BrushVolumes {
  const job = brushJob(tubes, planes, perPlane, radius, n, L);
  while (job.step(1e9));
  return brushSummary(job, planes);
}

/** The volume of one tube of radius r around a unit segment, with its two hemispherical caps. */
export function capsuleVolume(r: number): number {
  return Math.PI * r * r + (4 / 3) * Math.PI * r ** 3;
}

/**
 * The bush argument, as numbers: if N tubes of volume |T| have union U, some point lies in at
 * least μ = N|T|/U of them, and those μ tubes form a bush of volume about μ|T| inside U. So
 * U ≳ μ|T| = N|T|²/U, that is U ≳ √N · |T|.
 */
export function bushLowerBound(count: number, tubeVolume: number): number {
  return count > 0 && tubeVolume > 0 ? Math.sqrt(count) * tubeVolume : 0;
}
