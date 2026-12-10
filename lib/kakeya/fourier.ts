/**
 * Fourier analysis for the Kakeya module: a radix-2 FFT, the half-plane multiplier, Fefferman's
 * rectangles from a Perron tree, and wave packets from caps of the unit circle.
 *
 * Conventions. A grid of n × n samples covers the square [−S/2, S/2)² with spacing h = S/n; the
 * discrete transform is f̂[k] = Σ f[j] e^(−2πi jk/n), and frequency index k stands for the integer
 * frequency k (or k − n above n/2), that is k/S cycles per unit length. The grid is periodic, so the
 * multiplier acts on the periodic extension; with the rectangles a small fraction of S the
 * difference from the real line is small.
 */
import { type Point, type Polygon, UnionAreaJob } from './geometry';
import { bestBoundAlpha, perronTriangles } from './perron';
import { rng } from './tubes3d';

/* ------------------------------------------------------------------------------------------ */
/* FFT                                                                                         */
/* ------------------------------------------------------------------------------------------ */

export const isPowerOfTwo = (n: number) => Number.isInteger(n) && n >= 1 && (n & (n - 1)) === 0;

/**
 * In-place radix-2 FFT of the complex sequence (re, im) of length n (a power of two), read with the
 * given stride from `offset`. `inverse` uses e^(+2πi jk/n) and divides by n.
 */
export function fft(re: Float64Array, im: Float64Array, inverse = false, n = re.length, offset = 0, stride = 1) {
  if (!isPowerOfTwo(n)) throw new Error(`FFT length must be a power of two, got ${n}`);
  const at = (i: number) => offset + i * stride;
  // Bit-reversal permutation.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = at(i);
      const b = at(j);
      const tr = re[a];
      re[a] = re[b];
      re[b] = tr;
      const ti = im[a];
      im[a] = im[b];
      im[b] = ti;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (sign * 2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const a = at(i + j);
        const b = at(i + j + len / 2);
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[at(i)] /= n;
      im[at(i)] /= n;
    }
  }
}

/** In-place 2D FFT of an n × n complex grid stored row by row. */
export function fft2d(re: Float64Array, im: Float64Array, n: number, inverse = false) {
  if (re.length !== n * n || im.length !== n * n) throw new Error('grid size mismatch');
  for (let r = 0; r < n; r++) fft(re, im, inverse, n, r * n, 1);
  for (let c = 0; c < n; c++) fft(re, im, inverse, n, c, n);
}

/** The signed integer frequency of index k on a grid of n. */
const signedFrequency = (k: number, n: number) => (k < n / 2 ? k : k - n);

/** The largest grid the demos use. */
const MAX_GRID = 256;

/* ------------------------------------------------------------------------------------------ */
/* The half-plane multiplier and long thin rectangles                                          */
/* ------------------------------------------------------------------------------------------ */

/** The rectangle with centre c, long side `length` along the direction `angle`, and short side `width`. */
export function rectangle(c: Point, angle: number, length: number, width: number): Point[] {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const vx = -uy;
  const vy = ux;
  const a = length / 2;
  const b = width / 2;
  return [
    [c[0] - a * ux - b * vx, c[1] - a * uy - b * vy],
    [c[0] + a * ux - b * vx, c[1] + a * uy - b * vy],
    [c[0] + a * ux + b * vx, c[1] + a * uy + b * vy],
    [c[0] - a * ux + b * vx, c[1] - a * uy + b * vy],
  ];
}

/** Is p inside the convex polygon (listed anticlockwise)? */
export function insideConvex(poly: Polygon, [x, y]: Point): boolean {
  for (let i = 0, m = poly.length; i < m; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % m];
    if ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1) < 0) return false;
  }
  return true;
}

/** World coordinates of the centre of grid cell (i, j) (column i, row j from the bottom). */
export const cellCentre = (i: number, j: number, n: number, S: number): Point => [-S / 2 + ((i + 0.5) * S) / n, -S / 2 + ((j + 0.5) * S) / n];

/**
 * The indicator of a convex polygon on an n × n grid over [−S/2, S/2)², averaged over `ss` × `ss`
 * subsamples per cell so that a tilted edge is not jagged. Row j is height −S/2 + (j + ½)S/n.
 */
export function rasterIndicator(poly: Polygon, n: number, S: number, ss = 3): Float64Array {
  const out = new Float64Array(n * n);
  const h = S / n;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [x, y] of poly) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const iLo = Math.max(0, Math.floor((x0 + S / 2) / h));
  const iHi = Math.min(n - 1, Math.floor((x1 + S / 2) / h));
  const jLo = Math.max(0, Math.floor((y0 + S / 2) / h));
  const jHi = Math.min(n - 1, Math.floor((y1 + S / 2) / h));
  for (let j = jLo; j <= jHi; j++) {
    for (let i = iLo; i <= iHi; i++) {
      let hit = 0;
      for (let a = 0; a < ss; a++) {
        for (let b = 0; b < ss; b++) {
          const p: Point = [-S / 2 + (i + (a + 0.5) / ss) * h, -S / 2 + (j + (b + 0.5) / ss) * h];
          if (insideConvex(poly, p)) hit++;
        }
      }
      out[j * n + i] = hit / (ss * ss);
    }
  }
  return out;
}

/**
 * Apply the multiplier of the half-plane {ξ : ξ · e > 0}, e = (cos φ, sin φ), to a real grid:
 * multiply the transform by 1 on the open half-plane, ½ on its boundary line (and on the Nyquist
 * row and column, whose sign is ambiguous), 0 elsewhere. Returns the complex result.
 */
export function halfPlane(values: Float64Array, n: number, phi: number): { re: Float64Array; im: Float64Array } {
  const re = Float64Array.from(values);
  const im = new Float64Array(n * n);
  fft2d(re, im, n);
  const ex = Math.cos(phi);
  const ey = Math.sin(phi);
  const tol = 1e-9;
  for (let j = 0; j < n; j++) {
    const ky = signedFrequency(j, n);
    for (let i = 0; i < n; i++) {
      const kx = signedFrequency(i, n);
      let m: number;
      if (kx === -n / 2 || ky === -n / 2) m = 0.5;
      else {
        const d = kx * ex + ky * ey;
        m = d > tol ? 1 : d < -tol ? 0 : 0.5;
      }
      re[j * n + i] *= m;
      im[j * n + i] *= m;
    }
  }
  fft2d(re, im, n, true);
  return { re, im };
}

/** |z| for each cell of a complex grid. */
function modulus({ re, im }: { re: Float64Array; im: Float64Array }): Float64Array {
  const out = new Float64Array(re.length);
  for (let i = 0; i < re.length; i++) out[i] = Math.hypot(re[i], im[i]);
  return out;
}

/**
 * On the real line, the half-line multiplier sends the indicator of [0, ℓ] to ½(χ + iHχ), and at a
 * point x outside the interval its modulus is |log(x/(x − ℓ))| / (2π). Over the adjacent interval
 * [ℓ, 2ℓ] the smallest value is log 2 / (2π) ≈ 0.110, at the far end: Fefferman's constant.
 */
export function halfLineValue(x: number, length: number): number {
  if (!(length > 0) || (x >= 0 && x <= length)) return Number.NaN;
  return Math.abs(Math.log(Math.abs(x / (x - length)))) / (2 * Math.PI);
}

export interface RectangleExperiment {
  n: number;
  S: number;
  rect: Point[];
  /** R translated by its own length along its long side. */
  next: Point[];
  /** |T_H χ_R| on the grid. */
  output: Float64Array;
  /**
   * Smallest value of |T_H χ_R| over the cells whose centres lie in the translate less a margin of
   * one cell, and mean value over the whole translate. Cells cut by an edge see only part of R in
   * the raster, which would pull the minimum down for a reason that has nothing to do with the lemma.
   */
  minOnNext: number;
  meanOnNext: number;
  /** The same on R itself. */
  meanOnRect: number;
}

/**
 * Fefferman's lemma, measured: the half-plane multiplier with normal at angle φ applied to the
 * indicator of a rectangle of the given length and width along `angle`, centred so that the
 * rectangle and its translate by one length straddle the origin.
 */
export function rectangleExperiment(n: number, S: number, angle: number, length: number, width: number, phi: number): RectangleExperiment {
  const nn = isPowerOfTwo(n) ? Math.min(MAX_GRID, n) : 64;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const rect = rectangle([-(length / 2) * ux, -(length / 2) * uy], angle, length, width);
  const next = rectangle([(length / 2) * ux, (length / 2) * uy], angle, length, width);
  const input = rasterIndicator(rect, nn, S);
  const output = modulus(halfPlane(input, nn, phi));
  const cell = S / nn;
  const inner = rectangle([(length / 2) * ux, (length / 2) * uy], angle, Math.max(cell, length - 2 * cell), Math.max(cell, width - 2 * cell));
  let min = Infinity;
  let sum = 0;
  let count = 0;
  let sumR = 0;
  let countR = 0;
  for (let j = 0; j < nn; j++) {
    for (let i = 0; i < nn; i++) {
      const p = cellCentre(i, j, nn, S);
      if (insideConvex(next, p)) {
        const v = output[j * nn + i];
        if (insideConvex(inner, p)) min = Math.min(min, v);
        sum += v;
        count++;
      } else if (insideConvex(rect, p)) {
        sumR += output[j * nn + i];
        countR++;
      }
    }
  }
  return {
    n: nn,
    S,
    rect,
    next,
    output,
    minOnNext: Number.isFinite(min) ? min : Number.NaN,
    meanOnNext: count ? sum / count : Number.NaN,
    meanOnRect: countR ? sumR / countR : Number.NaN,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Fefferman's rectangles from a Perron tree                                                   */
/* ------------------------------------------------------------------------------------------ */

interface FeffermanFamily {
  /** One thin parallelogram inside each triangle of the tree. */
  R: Point[][];
  /** Each one's mirror image through its triangle's apex, a translate along its long side. */
  Rt: Point[][];
  /** Σ|R_j| (= Σ|R̃_j|). */
  sumArea: number;
}

/**
 * For a Perron tree of depth k (with the α that minimises the textbook bound), triangle T_j has base
 * [l, r] on y = 0 and apex (aₓ, 1). R_j is the parallelogram over heights 0 ≤ y ≤ ½ whose horizontal
 * slices are centred on the triangle's axis with half the triangle's base width: it fits inside T_j.
 * R̃_j is its reflection through the apex, over heights 3/2 ≤ y ≤ 2, inside the reach of T_j (the
 * triangle continued beyond its apex). Reflecting a centrally symmetric set is translating it, here
 * by three times its own length along the axis.
 */
export function feffermanFamily(k: number): FeffermanFamily {
  const kk = Math.max(0, Math.min(9, Math.floor(Number.isFinite(k) ? k : 0)));
  const tris = perronTriangles({ k: kk, alpha: bestBoundAlpha(kk) });
  const R: Point[][] = [];
  const Rt: Point[][] = [];
  let sumArea = 0;
  for (const [[l], [r], [ax, ay]] of tris) {
    const w = r - l;
    const mx = (l + r) / 2;
    const at = (y: number) => mx + ((ax - mx) * y) / ay;
    const q = w / 4;
    const par: Point[] = [
      [at(0) - q, 0],
      [at(0) + q, 0],
      [at(0.5) + q, 0.5],
      [at(0.5) - q, 0.5],
    ];
    R.push(par);
    Rt.push(par.map(([x, y]) => [2 * ax - x, 2 * ay - y] as Point));
    sumArea += 2 * q * 0.5;
  }
  return { R, Rt, sumArea };
}

/** Exact areas of ∪R_j and ∪R̃_j, resumable. */
export class FeffermanAreaJob {
  readonly family: FeffermanFamily;
  private readonly jobR: UnionAreaJob;
  private readonly jobT: UnionAreaJob;
  constructor(readonly k: number) {
    this.family = feffermanFamily(k);
    this.jobR = new UnionAreaJob(this.family.R);
    this.jobT = new UnionAreaJob(this.family.Rt);
  }
  get done(): boolean {
    return this.jobR.done && this.jobT.done;
  }
  get progress(): number {
    return (this.jobR.progress + this.jobT.progress) / 2;
  }
  get unionR(): number {
    return this.jobR.area;
  }
  get unionRt(): number {
    return this.jobT.area;
  }
  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    if (!this.jobR.done) this.jobR.step(budgetMs);
    const left = budgetMs - (performance.now() - t0);
    if (this.jobR.done && !this.jobT.done) this.jobT.step(Math.max(0, left));
    return !this.done;
  }
}

/** |∪R̃_j| / |∪R_j|, in one go. */
export function feffermanRatio(k: number): { unionR: number; unionRt: number; ratio: number } {
  const job = new FeffermanAreaJob(k);
  while (job.step(1e9));
  return { unionR: job.unionR, unionRt: job.unionRt, ratio: job.unionR > 0 ? job.unionRt / job.unionR : Number.NaN };
}

/* ------------------------------------------------------------------------------------------ */
/* Wave packets: the Fourier extension operator for the circle                                 */
/* ------------------------------------------------------------------------------------------ */

interface CapSpec {
  /** Centre angle of the cap on the unit circle. */
  angle: number;
  /** A point the wave packet is aimed through (a modulation of f on the cap). */
  through: Point;
  /** An extra constant phase, in radians. */
  phase: number;
}

/** Number of caps around the circle in the demos. */
export const CAP_COUNT = 32;
/** Frequencies sampled in each cap. */
const SAMPLES_PER_CAP = 10;

/** The cap centres: CAP_COUNT equally spaced angles. */
export const capAngles = (count = CAP_COUNT) => Array.from({ length: count }, (_, i) => (2 * Math.PI * i) / count);

export type PacketMode = 'one' | 'focused' | 'random-offsets' | 'random-phases';

/**
 * Cap settings for a mode, using the chosen caps (indices into capAngles()):
 *  - one / focused: every packet aimed through `focus` with zero phase (constructive there);
 *  - random-offsets: each packet shifted at random across its own direction, random phase;
 *  - random-phases: every packet through the origin, but with random phases.
 */
export function capSpecs(mode: PacketMode, chosen: readonly number[], focus: Point, spread: number, seed = 1): CapSpec[] {
  const angles = capAngles();
  const r = rng(seed);
  return chosen.map((i) => {
    const angle = angles[i];
    if (mode === 'random-offsets') {
      const s = (2 * r() - 1) * spread;
      return { angle, through: [-Math.sin(angle) * s, Math.cos(angle) * s] as Point, phase: 2 * Math.PI * r() };
    }
    if (mode === 'random-phases') return { angle, through: [0, 0] as Point, phase: 2 * Math.PI * r() };
    return { angle, through: focus, phase: 0 };
  });
}

/**
 * Ef(x) = Σ over caps j and samples θ in cap j of w(θ) e^(iφⱼ) e^(2πi (x − bⱼ)·ξ(θ)) Δθ, with
 * ξ(θ) = (cos θ, sin θ) and w a smooth bump across each cap, on an n × n grid over [−S/2, S/2)².
 * Each cap of angular width Δ produces a wave packet: a tube of width about 1/Δ through bⱼ in the
 * direction normal to the circle at the cap. The sum is accumulated one frequency at a time, using
 * that e^(2πi x·ξ) factors into a row term times a column term.
 */
export class ExtensionJob {
  readonly re: Float64Array;
  readonly im: Float64Array;
  private readonly freqs: { fx: number; fy: number; wr: number; wi: number }[] = [];
  private f = 0;
  private readonly rowR: Float64Array;
  private readonly rowI: Float64Array;
  private readonly colR: Float64Array;
  private readonly colI: Float64Array;
  /** ‖f‖ on the circle: L¹ and L² norms of the weights. */
  readonly fL1: number;
  readonly fL2: number;

  constructor(
    readonly caps: readonly CapSpec[],
    readonly n: number,
    readonly S: number,
    capWidth = (2 * Math.PI) / CAP_COUNT,
    samples = SAMPLES_PER_CAP
  ) {
    this.re = new Float64Array(n * n);
    this.im = new Float64Array(n * n);
    this.rowR = new Float64Array(n);
    this.rowI = new Float64Array(n);
    this.colR = new Float64Array(n);
    this.colI = new Float64Array(n);
    const dth = capWidth / samples;
    let l1 = 0;
    let l2 = 0;
    for (const c of caps) {
      for (let s = 0; s < samples; s++) {
        const u = (s + 0.5) / samples;
        const w = Math.sin(Math.PI * u) ** 2;
        const th = c.angle - capWidth / 2 + u * capWidth;
        const fx = Math.cos(th);
        const fy = Math.sin(th);
        const ph = c.phase - 2 * Math.PI * (c.through[0] * fx + c.through[1] * fy);
        this.freqs.push({ fx, fy, wr: w * dth * Math.cos(ph), wi: w * dth * Math.sin(ph) });
        l1 += w * dth;
        l2 += w * w * dth;
      }
    }
    this.fL1 = l1;
    this.fL2 = Math.sqrt(l2);
  }

  get done(): boolean {
    return this.f >= this.freqs.length;
  }

  get progress(): number {
    return this.freqs.length ? this.f / this.freqs.length : 1;
  }

  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    const { n, S, re, im, rowR, rowI, colR, colI } = this;
    const h = S / n;
    while (!this.done) {
      const { fx, fy, wr, wi } = this.freqs[this.f++];
      for (let i = 0; i < n; i++) {
        const x = -S / 2 + (i + 0.5) * h;
        const a = 2 * Math.PI * x * fx;
        rowR[i] = Math.cos(a);
        rowI[i] = Math.sin(a);
        const b = 2 * Math.PI * x * fy;
        colR[i] = Math.cos(b);
        colI[i] = Math.sin(b);
      }
      for (let j = 0; j < n; j++) {
        // Column factor times the weight.
        const cr = colR[j] * wr - colI[j] * wi;
        const ci = colR[j] * wi + colI[j] * wr;
        const base = j * n;
        for (let i = 0; i < n; i++) {
          re[base + i] += rowR[i] * cr - rowI[i] * ci;
          im[base + i] += rowR[i] * ci + rowI[i] * cr;
        }
      }
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }
}

/** (∫ |g|^p)^(1/p) over the grid's square for p < ∞, with cell area (S/n)², and the maximum for p = ∞. */
export function gridNorm(re: Float64Array, im: Float64Array, S: number, n: number, p: number): number {
  if (!re.length) return Number.NaN;
  if (p === Infinity) {
    let m = 0;
    for (let i = 0; i < re.length; i++) m = Math.max(m, Math.hypot(re[i], im[i]));
    return m;
  }
  let s = 0;
  for (let i = 0; i < re.length; i++) s += Math.hypot(re[i], im[i]) ** p;
  return (s * (S / n) ** 2) ** (1 / p);
}
