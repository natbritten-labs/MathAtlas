/**
 * Cousins of the Kakeya problem: Nikodym sets over finite fields, Furstenberg sets and the Ren–Wang
 * bound, and annuli of every radius, which cannot be compressed the way tubes can.
 */
import { rng } from './tubes3d';

/* ------------------------------------------------------------------------------------------ */
/* Nikodym sets in F_q²                                                                         */
/* ------------------------------------------------------------------------------------------ */

/** The primes the finite-field demo allows. */
export const NIKODYM_PRIMES = [3, 5, 7, 11] as const;

const isAllowedPrime = (q: number) => (NIKODYM_PRIMES as readonly number[]).includes(q);

/** Point (x, y) of F_q² as the index x + q·y. */
const pointIndex = (x: number, y: number, q: number) => (((x % q) + q) % q) + q * (((y % q) + q) % q);

/** Direction d of F_q²: (1, d) for d < q, and (0, 1) for d = q. There are q + 1 of them. */
const directionVector = (d: number, q: number): [number, number] => (d < q ? [1, d] : [0, 1]);

/** The q points of the line through p in direction d, starting with p itself. */
export function lineThrough(p: number, d: number, q: number): number[] {
  const x = p % q;
  const y = Math.floor(p / q);
  const [dx, dy] = directionVector(d, q);
  return Array.from({ length: q }, (_, t) => pointIndex(x + t * dx, y + t * dy, q));
}

/**
 * For each point p, a direction d whose line through p lies in N apart from p itself, or −1 if
 * there is none. N is Nikodym exactly when no entry is −1.
 */
export function nikodymWitnesses(N: Uint8Array, q: number): Int16Array {
  const out = new Int16Array(q * q).fill(-1);
  for (let p = 0; p < q * q; p++) {
    const x = p % q;
    const y = Math.floor(p / q);
    for (let d = 0; d <= q; d++) {
      const [dx, dy] = directionVector(d, q);
      let ok = true;
      for (let t = 1; t < q && ok; t++) if (!N[pointIndex(x + t * dx, y + t * dy, q)]) ok = false;
      if (ok) {
        out[p] = d;
        break;
      }
    }
  }
  return out;
}

export function isNikodym(N: Uint8Array, q: number): boolean {
  return nikodymWitnesses(N, q).every((d) => d >= 0);
}

export const setSize = (N: Uint8Array) => N.reduce((s, v) => s + (v ? 1 : 0), 0);

/** The whole plane minus the line y = 0: a Nikodym set of size q² − q. */
export function lineComplement(q: number): Uint8Array {
  const N = new Uint8Array(q * q).fill(1);
  for (let x = 0; x < q; x++) N[pointIndex(x, 0, q)] = 0;
  return N;
}

/**
 * A Kakeya set in F_q² for odd q: the tangent lines y = 2tx − t² to the parabola y = x², one for
 * each slope 2t, together with the vertical line x = 0. Its size is q(q + 1)/2 + (q − 1)/2, the
 * minimum for odd q.
 */
export function parabolaKakeya(q: number): Uint8Array {
  const K = new Uint8Array(q * q);
  for (let t = 0; t < q; t++) for (let x = 0; x < q; x++) K[pointIndex(x, 2 * t * x - t * t, q)] = 1;
  for (let y = 0; y < q; y++) K[pointIndex(0, y, q)] = 1;
  return K;
}

/** Does K contain a full line in every one of the q + 1 directions? */
export function isKakeya(K: Uint8Array, q: number): boolean {
  for (let d = 0; d <= q; d++) {
    let found = false;
    // Lines in direction d are determined by where they cross x = 0 (or y = 0 for vertical lines).
    for (let c = 0; c < q && !found; c++) {
      const start = d < q ? pointIndex(0, c, q) : pointIndex(c, 0, q);
      if (lineThrough(start, d, q).every((p) => K[p])) found = true;
    }
    if (!found) return false;
  }
  return true;
}

/** The minimum Kakeya set size in F_q² (q(q + 1)/2 + (q − 1)/2 for odd q, q(q + 1)/2 for even q). */
export const minKakeyaSize = (q: number) => (q % 2 ? (q * (q + 1)) / 2 + (q - 1) / 2 : (q * (q + 1)) / 2);

/**
 * Random-restart greedy search for small Nikodym sets: start from the whole plane, visit the
 * points in a random order, and delete each one whose deletion keeps the set Nikodym. One restart
 * per unit of work; the smallest set found is kept.
 */
export class NikodymSearch {
  readonly q: number;
  best: Uint8Array;
  bestSize: number;
  restarts = 0;
  private readonly next: () => number;

  constructor(q: number, seed = 1) {
    this.q = isAllowedPrime(q) ? q : 5;
    this.best = lineComplement(this.q);
    this.bestSize = setSize(this.best);
    this.next = rng(seed);
  }

  /** One greedy pass from the full plane. */
  restart(): Uint8Array {
    const q = this.q;
    const N = new Uint8Array(q * q).fill(1);
    const order = Array.from({ length: q * q }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const p of order) {
      N[p] = 0;
      if (!isNikodym(N, q)) N[p] = 1;
    }
    this.restarts++;
    const size = setSize(N);
    if (size < this.bestSize) {
      this.best = N;
      this.bestSize = size;
    }
    return N;
  }

  step(budgetMs = 10, maxRestarts = 200): boolean {
    const t0 = performance.now();
    while (this.restarts < maxRestarts) {
      this.restart();
      if (performance.now() - t0 > budgetMs) break;
    }
    return this.restarts < maxRestarts;
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Furstenberg sets                                                                             */
/* ------------------------------------------------------------------------------------------ */

/**
 * Ren and Wang (arXiv:2308.08819, 2023): an (s, t)-Furstenberg set in the plane, 0 < s ≤ 1,
 * 0 ≤ t ≤ 2, has Hausdorff dimension at least min(s + t, (3s + t)/2, s + 1).
 */
export function renWangBound(s: number, t: number): number {
  if (!Number.isFinite(s) || !Number.isFinite(t)) return Number.NaN;
  return Math.min(s + t, (3 * s + t) / 2, s + 1);
}

/** Which of the three expressions attains the minimum (the first one on ties). */
export function renWangBranch(s: number, t: number): 's + t' | '(3s + t)/2' | 's + 1' {
  const a = s + t;
  const b = (3 * s + t) / 2;
  const c = s + 1;
  if (a <= b + 1e-12 && a <= c + 1e-12) return 's + t';
  if (b <= c + 1e-12) return '(3s + t)/2';
  return 's + 1';
}

export interface GridFurstenberg {
  /** Scale δ = 1/m². */
  delta: number;
  /** Points on each line, lines, distinct points, incidences. */
  perLine: number;
  lines: number;
  points: number;
  incidences: number;
  /** Most lines through one point. */
  richest: number;
  /** Dimension estimates at scale δ: log(count)/log(1/δ). */
  sEst: number;
  tEst: number;
  dimEst: number;
  /** The configuration's points (i, j), standing for (i/m, j/m²). */
  pointList: [number, number][];
}

export const MAX_GRID_M = 12;

/**
 * The grid example. With m fixed, take the lines y = (a/m)x + b/m² for 0 ≤ a < A and 0 ≤ b < B,
 * and on each the k points with x = i/m, 0 ≤ i < k. These are the points (i/m, (ai + b)/m²).
 * Incidences are counted by checking every line against every point of the union.
 */
export function gridFurstenberg(m: number, k: number, A: number, B: number): GridFurstenberg {
  const mm = Math.max(2, Math.min(MAX_GRID_M, Math.floor(m)));
  const kk = Math.max(1, Math.min(mm, Math.floor(k)));
  const AA = Math.max(1, Math.min(mm, Math.floor(A)));
  const BB = Math.max(1, Math.min(mm * mm, Math.floor(B)));
  const height = (AA - 1) * (kk - 1) + BB;
  const present = new Uint8Array(kk * height);
  for (let a = 0; a < AA; a++) for (let b = 0; b < BB; b++) for (let i = 0; i < kk; i++) present[i * height + a * i + b] = 1;
  const pointList: [number, number][] = [];
  for (let i = 0; i < kk; i++) for (let j = 0; j < height; j++) if (present[i * height + j]) pointList.push([i, j]);
  // Incidences: for each line and each column i, the point on the line in that column, if present.
  const through = new Uint32Array(kk * height);
  let incidences = 0;
  for (let a = 0; a < AA; a++) {
    for (let b = 0; b < BB; b++) {
      for (let i = 0; i < kk; i++) {
        const j = a * i + b;
        if (present[i * height + j]) {
          incidences++;
          through[i * height + j]++;
        }
      }
    }
  }
  const richest = through.reduce((x, v) => Math.max(x, v), 0);
  const L = Math.log(mm * mm);
  const lines = AA * BB;
  return {
    delta: 1 / (mm * mm),
    perLine: kk,
    lines,
    points: pointList.length,
    incidences,
    richest,
    sEst: Math.log(kk) / L,
    tEst: Math.log(lines) / L,
    dimEst: Math.log(pointList.length) / L,
    pointList,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Annuli of every radius                                                                       */
/* ------------------------------------------------------------------------------------------ */

export interface Circle {
  cx: number;
  cy: number;
  r: number;
}

export type CentreRule = 'random' | 'concentric' | 'tangent' | 'search';

/** N radii evenly spaced in [1, 2]: rᵢ = 1 + (i + ½)/N. */
export const radiiFor = (N: number) => Array.from({ length: Math.max(1, Math.floor(N)) }, (_, i) => 1 + (i + 0.5) / Math.max(1, Math.floor(N)));

/**
 * Circles of the given radii with centres chosen by a rule (search is done separately, by
 * AnnulusSearch): random centres in [−1, 1]², all centred at the origin, or all passing through
 * the origin and tangent to the y-axis there (centre (r, 0)).
 */
export function circlesFor(rule: Exclude<CentreRule, 'search'>, radii: readonly number[], seed = 1): Circle[] {
  const r = rng(seed);
  return radii.map((rad) => {
    if (rule === 'concentric') return { cx: 0, cy: 0, r: rad };
    if (rule === 'tangent') return { cx: rad - 1.5, cy: 0, r: rad };
    return { cx: 2 * r() - 1, cy: 2 * r() - 1, r: rad };
  });
}

/** Total length of a union of intervals [lo, hi] given as a flat list. */
function unionLength(iv: number[]): number {
  const n = iv.length / 2;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => iv[2 * a] - iv[2 * b]);
  let total = 0;
  let lo = -Infinity;
  let hi = -Infinity;
  for (const i of order) {
    const a = iv[2 * i];
    const b = iv[2 * i + 1];
    if (a > hi) {
      if (hi > lo) total += hi - lo;
      lo = a;
      hi = b;
    } else if (b > hi) hi = b;
  }
  if (hi > lo) total += hi - lo;
  return total;
}

/** The x-intervals in which the horizontal line at height y meets the annulus of width δ around a circle. */
function annulusSlice(c: Circle, delta: number, y: number, out: number[]) {
  const dy = y - c.cy;
  const R1 = c.r + delta / 2;
  if (Math.abs(dy) >= R1) return;
  const wo = Math.sqrt(R1 * R1 - dy * dy);
  const R0 = Math.max(0, c.r - delta / 2);
  if (Math.abs(dy) < R0) {
    const wi = Math.sqrt(R0 * R0 - dy * dy);
    out.push(c.cx - wo, c.cx - wi, c.cx + wi, c.cx + wo);
  } else out.push(c.cx - wo, c.cx + wo);
}

/**
 * Area of a union of δ-annuli by horizontal scanlines: exact along each line, midpoint rule across
 * lines spaced `rowStep` apart. Resumable.
 */
export class AnnulusUnionJob {
  area = 0;
  private row = 0;
  private readonly rows: number;
  private readonly y0: number;
  constructor(
    readonly circles: readonly Circle[],
    readonly delta: number,
    readonly rowStep = delta / 4
  ) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const c of circles) {
      lo = Math.min(lo, c.cy - c.r - delta);
      hi = Math.max(hi, c.cy + c.r + delta);
    }
    this.y0 = lo;
    this.rows = circles.length && rowStep > 0 ? Math.ceil((hi - lo) / rowStep) : 0;
  }
  get done(): boolean {
    return this.row >= this.rows;
  }
  get progress(): number {
    return this.rows ? this.row / this.rows : 1;
  }
  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    const iv: number[] = [];
    while (!this.done) {
      for (let c = 0; c < 32 && !this.done; c++) {
        const y = this.y0 + (this.row + 0.5) * this.rowStep;
        iv.length = 0;
        for (const circ of this.circles) annulusSlice(circ, this.delta, y, iv);
        if (iv.length) this.area += unionLength(iv) * this.rowStep;
        this.row++;
      }
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }
}

/** Union area of δ-annuli, in one go. */
export function annulusUnionArea(circles: readonly Circle[], delta: number, rowStep = delta / 4): number {
  const job = new AnnulusUnionJob(circles, delta, rowStep);
  while (job.step(1e9));
  return job.area;
}

/** Σ of the annulus areas, 2πrδ each. */
export const annulusSum = (circles: readonly Circle[], delta: number) => circles.reduce((s, c) => s + 2 * Math.PI * c.r * delta, 0);

/**
 * A small search for centres that make the annuli overlap as much as possible: radii are placed
 * one at a time, from the largest down, each at whichever of `candidates` random centres in
 * [−1, 1]² (plus the centres already used) adds the fewest new pixels to a raster of side δ/2.
 * One circle per unit of work.
 */
export class AnnulusSearch {
  readonly circles: Circle[] = [];
  private readonly radii: number[];
  private readonly grid: Uint8Array;
  private readonly n: number;
  private readonly h: number;
  private readonly L = 3.2;
  private readonly next: () => number;

  constructor(
    radii: readonly number[],
    readonly delta: number,
    readonly candidates = 24,
    seed = 1
  ) {
    this.radii = [...radii].sort((a, b) => b - a);
    this.h = Math.max(delta / 2, (2 * this.L) / 2000);
    this.n = Math.ceil((2 * this.L) / this.h);
    this.grid = new Uint8Array(this.n * this.n);
    this.next = rng(seed);
  }

  get done(): boolean {
    return this.circles.length >= this.radii.length;
  }

  get progress(): number {
    return this.radii.length ? this.circles.length / this.radii.length : 1;
  }

  /** Visit the pixels of the annulus: `mark` false counts the uncovered ones, true covers them. */
  private visit(c: Circle, mark: boolean): number {
    const { n, h, L, grid, delta } = this;
    const iv: number[] = [];
    let fresh = 0;
    const j0 = Math.max(0, Math.floor((c.cy - c.r - delta + L) / h));
    const j1 = Math.min(n - 1, Math.ceil((c.cy + c.r + delta + L) / h));
    for (let j = j0; j <= j1; j++) {
      const y = -L + (j + 0.5) * h;
      iv.length = 0;
      annulusSlice(c, delta, y, iv);
      for (let k = 0; k < iv.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((iv[k] + L) / h - 0.5));
        const i1 = Math.min(n - 1, Math.floor((iv[k + 1] + L) / h - 0.5));
        for (let i = i0; i <= i1; i++) {
          const idx = j * n + i;
          if (!grid[idx]) {
            fresh++;
            if (mark) grid[idx] = 1;
          }
        }
      }
    }
    return fresh;
  }

  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    while (!this.done) {
      const r = this.radii[this.circles.length];
      const options: [number, number][] = this.circles.map((c) => [c.cx, c.cy]);
      for (let i = 0; i < this.candidates; i++) options.push([2 * this.next() - 1, 2 * this.next() - 1]);
      let best: Circle = { cx: options[0][0], cy: options[0][1], r };
      let bestFresh = Infinity;
      for (const [cx, cy] of options) {
        const c = { cx, cy, r };
        const f = this.visit(c, false);
        if (f < bestFresh) {
          bestFresh = f;
          best = c;
        }
      }
      this.visit(best, true);
      this.circles.push(best);
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }
}
