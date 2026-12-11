/**
 * Peano's (1890) and Hilbert's (1891) space-filling curves. Each is the limit of a sequence of
 * paths through the cells of finer and finer grids: Hilbert's through a 2ᵏ × 2ᵏ grid, Peano's
 * through a 3ᵏ × 3ᵏ grid. The limit is a continuous map from [0, 1] onto the whole square, and it
 * cannot be one-to-one: some points are reached at several parameter values, and those are found
 * here exactly, with integer arithmetic.
 */

export type CurveKind = 'hilbert' | 'peano';

/** A symmetry of the unit square: swap the coordinates, then reflect x and/or y. */
interface Sym {
  swap: boolean;
  flipX: boolean;
  flipY: boolean;
}

interface CurveRule {
  base: number;
  /** Cells in visiting order, as (column, row), with the symmetry applied to the sub-curve. */
  cells: { c: number; r: number; s: Sym }[];
}

const ID: Sym = { swap: false, flipX: false, flipY: false };

const RULES: Record<CurveKind, CurveRule> = {
  // Starts at (0, 0) and ends at (1, 0).
  hilbert: {
    base: 2,
    cells: [
      { c: 0, r: 0, s: { swap: true, flipX: false, flipY: false } },
      { c: 0, r: 1, s: ID },
      { c: 1, r: 1, s: ID },
      { c: 1, r: 0, s: { swap: true, flipX: true, flipY: true } },
    ],
  },
  // Starts at (0, 0) and ends at (1, 1), snaking up and down the columns.
  peano: {
    base: 3,
    cells: [0, 1, 2].flatMap((c) =>
      (c % 2 ? [2, 1, 0] : [0, 1, 2]).map((r) => ({ c, r, s: { swap: false, flipX: r % 2 === 1, flipY: c % 2 === 1 } }))
    ),
  },
};

/** Largest order drawn: Hilbert 4⁷ = 16 384 cells, Peano 9⁴ = 6561 cells. */
export const MAX_ORDER: Record<CurveKind, number> = { hilbert: 7, peano: 4 };

const applySym = (s: Sym, x: number, y: number, m: number): [number, number] => {
  let [a, b] = s.swap ? [y, x] : [x, y];
  if (s.flipX) a = m - a;
  if (s.flipY) b = m - b;
  return [a, b];
};

/**
 * The approximating path of the given order: the centres of the cells of the grid, in the order
 * the curve visits them. Coordinates in [0, 1].
 */
export function curvePath(kind: CurveKind, order: number): [number, number][] {
  const rule = RULES[kind];
  const k = Math.max(0, Math.min(MAX_ORDER[kind], Math.floor(order)));
  // Build recursively in integer cell coordinates on a side of base^k.
  let path: [number, number][] = [[0, 0]];
  let side = 1;
  for (let level = 0; level < k; level++) {
    const next: [number, number][] = [];
    for (const cell of rule.cells) {
      for (const [x, y] of path) {
        const [a, b] = applySym(cell.s, x, y, side - 1);
        next.push([cell.c * side + a, cell.r * side + b]);
      }
    }
    path = next;
    side *= rule.base;
  }
  return path.map(([x, y]) => [(x + 0.5) / side, (y + 0.5) / side]);
}

/**
 * The point of the limit curve at parameter t, to `depth` levels (accurate to base^−depth).
 */
export function curvePoint(kind: CurveKind, t: number, depth = 20): [number, number] {
  const rule = RULES[kind];
  const b2 = rule.base * rule.base;
  let u = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
  // Compose affine maps: point = origin + M · q, with M a signed permutation matrix times scale.
  let ox = 0;
  let oy = 0;
  let m: [number, number, number, number] = [1, 0, 0, 1];
  let size = 1;
  for (let level = 0; level < depth; level++) {
    let j = Math.min(b2 - 1, Math.floor(u * b2));
    if (u >= 1) j = b2 - 1;
    u = u * b2 - j;
    const cell = rule.cells[j];
    const h = size / rule.base;
    // Child map: q ↦ cell corner + (1/base) · S(q), in the current frame.
    const cx = cell.c / rule.base;
    const cy = cell.r / rule.base;
    ox += m[0] * cx + m[1] * cy;
    oy += m[2] * cx + m[3] * cy;
    // S(q) = flips(swap(q)), as a matrix with translation.
    const s = cell.s;
    const sx = s.flipX ? -1 : 1;
    const sy = s.flipY ? -1 : 1;
    const tx = s.flipX ? 1 / rule.base : 0;
    const ty = s.flipY ? 1 / rule.base : 0;
    ox += m[0] * tx + m[1] * ty;
    oy += m[2] * tx + m[3] * ty;
    const S: [number, number, number, number] = s.swap ? [0, sx, sy, 0] : [sx, 0, 0, sy];
    m = [
      (m[0] * S[0] + m[1] * S[2]) / rule.base,
      (m[0] * S[1] + m[1] * S[3]) / rule.base,
      (m[2] * S[0] + m[3] * S[2]) / rule.base,
      (m[2] * S[1] + m[3] * S[3]) / rule.base,
    ];
    size = h;
  }
  return [ox + (m[0] + m[1]) / 2, oy + (m[2] + m[3]) / 2];
}

export interface Preimage {
  /** A parameter value hitting the point (the centre of a shrinking interval). */
  t: number;
  /** Half-width of the interval it is known to lie in. */
  error: number;
}

/**
 * Every parameter t with curve(t) = (X/N, Y/N), N = base^depth, found exactly: at each level keep
 * the cells (closed squares) containing the point, together with their parameter intervals, and
 * at the end merge intervals that touch. A point on the edge of a cell lies in two or more cells,
 * which is how a point comes to be reached more than once.
 */
export function preimages(kind: CurveKind, X: number, Y: number, depth: number): Preimage[] {
  const rule = RULES[kind];
  const b = rule.base;
  const b2 = b * b;
  const N = Math.pow(b, depth);
  if (!(X >= 0 && Y >= 0 && X <= N && Y <= N) || !Number.isInteger(X) || !Number.isInteger(Y)) return [];
  let cands: { x: number; y: number; index: number }[] = [{ x: X, y: Y, index: 0 }];
  let M = N;
  for (let level = 0; level < depth; level++) {
    const m = M / b;
    const next: typeof cands = [];
    for (const cand of cands) {
      rule.cells.forEach((cell, j) => {
        const lx = cand.x - cell.c * m;
        const ly = cand.y - cell.r * m;
        if (lx < 0 || ly < 0 || lx > m || ly > m) return;
        // Undo the symmetry: flips first, then the swap.
        let a = cell.s.flipX ? m - lx : lx;
        let c = cell.s.flipY ? m - ly : ly;
        if (cell.s.swap) [a, c] = [c, a];
        next.push({ x: a, y: c, index: cand.index * b2 + j });
      });
    }
    cands = next.slice(0, 4096);
    M = m;
  }
  const total = Math.pow(b2, depth);
  const indices = [...new Set(cands.map((c) => c.index))].sort((p, q) => p - q);
  const out: Preimage[] = [];
  let start = 0;
  for (let k = 1; k <= indices.length; k++) {
    if (k === indices.length || indices[k] !== indices[k - 1] + 1) {
      const lo = indices[start] / total;
      const hi = (indices[k - 1] + 1) / total;
      out.push({ t: (lo + hi) / 2, error: (hi - lo) / 2 });
      start = k;
    }
  }
  return out;
}
