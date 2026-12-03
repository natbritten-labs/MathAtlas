/**
 * Tile coding (CMAC) for linear function approximation.
 *
 * Each of k tilings partitions the input box into a grid of tiles; the
 * tilings are copies of one grid shifted by a fraction of a tile. A point lies
 * in exactly one tile of each tiling, so its feature vector is binary with
 * exactly k ones, and a linear approximator v̂(s, w) = wᵀx(s) is just the sum
 * of k weights. Nearby points share most of their tiles, which is where the
 * generalisation comes from.
 *
 * Offsets follow Sutton and Barto (ch. 9.5.4): tiling t is displaced by
 * t/k of a tile times a displacement vector — (1, 1, …) for "uniform" offsets
 * or the first odd integers (1, 3, 5, …) for "asymmetric" ones.
 */

export type OffsetPattern = 'uniform' | 'asymmetric';

export interface TileCoderSpec {
  nTilings: number;
  tilesPerDim: number;
  lo: readonly number[];
  hi: readonly number[];
  offsets?: OffsetPattern;
}

export interface TileCoder {
  nTilings: number;
  tilesPerDim: number;
  dims: number;
  lo: readonly number[];
  hi: readonly number[];
  offsets: OffsetPattern;
  /** Tiles per tiling: (tilesPerDim + 1)^dims, one extra per side to cover the shift. */
  tilesPerTiling: number;
  nFeatures: number;
  /** offset[t][d] ∈ [0, 1): how far tiling t is shifted along dimension d, in tiles. */
  offset: number[][];
}

export function createTileCoder(spec: TileCoderSpec): TileCoder {
  const dims = spec.lo.length;
  const offsets = spec.offsets ?? 'asymmetric';
  const n = spec.nTilings;
  const offset: number[][] = [];
  for (let t = 0; t < n; t++) {
    const row: number[] = [];
    for (let d = 0; d < dims; d++) {
      const disp = offsets === 'uniform' ? 1 : 2 * d + 1;
      row.push(((t * disp) % n) / n);
    }
    offset.push(row);
  }
  const side = spec.tilesPerDim + 1;
  const tilesPerTiling = side ** dims;
  return {
    nTilings: n,
    tilesPerDim: spec.tilesPerDim,
    dims,
    lo: spec.lo,
    hi: spec.hi,
    offsets,
    tilesPerTiling,
    nFeatures: n * tilesPerTiling,
    offset,
  };
}

/**
 * Indices of the k active features for a point (one per tiling, in tiling
 * order). Points outside the box are clamped onto it.
 */
export function activeTiles(coder: TileCoder, point: ArrayLike<number>, out?: Int32Array): Int32Array {
  const res = out ?? new Int32Array(coder.nTilings);
  const { tilesPerDim: T, dims, lo, hi } = coder;
  const side = T + 1;
  for (let t = 0; t < coder.nTilings; t++) {
    let idx = 0;
    let stride = 1;
    for (let d = 0; d < dims; d++) {
      let u = ((point[d] - lo[d]) / (hi[d] - lo[d])) * T;
      if (u < 0) u = 0;
      if (u > T) u = T;
      let c = Math.floor(u + coder.offset[t][d]);
      if (c > T) c = T;
      idx += c * stride;
      stride *= side;
    }
    res[t] = t * coder.tilesPerTiling + idx;
  }
  return res;
}

/**
 * The rectangle of tile `cell` (per-dimension integer coordinates) of tiling t,
 * in input units: [lo₀, hi₀, lo₁, hi₁, …]. Used for drawing tilings.
 */
export function tileRect(coder: TileCoder, t: number, cell: readonly number[]): number[] {
  const out: number[] = [];
  for (let d = 0; d < coder.dims; d++) {
    const w = (coder.hi[d] - coder.lo[d]) / coder.tilesPerDim;
    const a = coder.lo[d] + (cell[d] - coder.offset[t][d]) * w;
    out.push(a, a + w);
  }
  return out;
}

/** Decode a feature index back into (tiling, per-dimension cell). */
export function decodeTile(coder: TileCoder, feature: number): { tiling: number; cell: number[] } {
  const tiling = Math.floor(feature / coder.tilesPerTiling);
  let rest = feature % coder.tilesPerTiling;
  const side = coder.tilesPerDim + 1;
  const cell: number[] = [];
  for (let d = 0; d < coder.dims; d++) {
    cell.push(rest % side);
    rest = Math.floor(rest / side);
  }
  return { tiling, cell };
}

/** Number of tiles two points share (0 … k). */
export function sharedTiles(coder: TileCoder, a: ArrayLike<number>, b: ArrayLike<number>): number {
  const ta = activeTiles(coder, a);
  const tb = activeTiles(coder, b);
  let n = 0;
  for (let t = 0; t < coder.nTilings; t++) if (ta[t] === tb[t]) n++;
  return n;
}

/**
 * A linear approximator on tile features, trained by SGD with step α/k per
 * active weight, so one update moves the prediction at that point a fraction
 * α of the way to its target (α = 1 hits the target exactly).
 */
export class TileApproximator {
  readonly coder: TileCoder;
  readonly w: Float64Array;
  private readonly buf: Int32Array;

  constructor(coder: TileCoder) {
    this.coder = coder;
    this.w = new Float64Array(coder.nFeatures);
    this.buf = new Int32Array(coder.nTilings);
  }

  predict(point: ArrayLike<number>): number {
    const tiles = activeTiles(this.coder, point, this.buf);
    let s = 0;
    for (let i = 0; i < tiles.length; i++) s += this.w[tiles[i]];
    return s;
  }

  /** One SGD step toward `target` at `point`; returns the error before the step. */
  update(point: ArrayLike<number>, target: number, alpha: number): number {
    const tiles = activeTiles(this.coder, point, this.buf);
    let s = 0;
    for (let i = 0; i < tiles.length; i++) s += this.w[tiles[i]];
    const err = target - s;
    const step = (alpha / this.coder.nTilings) * err;
    for (let i = 0; i < tiles.length; i++) this.w[tiles[i]] += step;
    return err;
  }

  reset() {
    this.w.fill(0);
  }
}

// ---------------------------------------------------------------------------
// Target functions on the unit square for the tile-coding demo.
// ---------------------------------------------------------------------------

export type TargetName = 'bump' | 'ridge' | 'step' | 'sine';

export const TARGETS: Record<TargetName, (x: number, y: number) => number> = {
  bump: (x, y) => Math.exp(-((x - 0.5) ** 2 + (y - 0.5) ** 2) / (2 * 0.15 ** 2)),
  ridge: (x, y) => Math.exp(-((x - y) ** 2) / (2 * 0.09 ** 2)) - 0.3,
  step: (x, y) => (x + 0.6 * y > 0.8 ? 0.8 : -0.8),
  sine: (x, y) => Math.sin(2 * Math.PI * x) * Math.sin(2 * Math.PI * y),
};

/** Root-mean-square error of an approximator against f on an n × n grid of cell centres. */
export function rmsError(approx: TileApproximator, f: (x: number, y: number) => number, n = 32): number {
  let s = 0;
  const p = [0, 0];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      p[0] = (i + 0.5) / n;
      p[1] = (j + 0.5) / n;
      const e = approx.predict(p) - f(p[0], p[1]);
      s += e * e;
    }
  return Math.sqrt(s / (n * n));
}
