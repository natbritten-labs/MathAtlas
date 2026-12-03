/**
 * Turning a freehand stroke into a function you can differentiate. The
 * stroke is painted onto a uniform grid of x values (one height per x, so
 * the result is always a graph), gaps are bridged linearly, the heights are
 * smoothed with a Gaussian kernel, and derivatives are taken by central
 * differences on the grid.
 */

/** A uniform grid of heights over [xMin, xMax]; NaN marks cells not drawn yet. */
export interface StrokeGrid {
  xMin: number;
  xMax: number;
  ys: Float64Array;
}

export function makeGrid(xMin: number, xMax: number, n: number): StrokeGrid {
  return { xMin, xMax, ys: new Float64Array(n).fill(NaN) };
}

export function gridX(grid: StrokeGrid, i: number): number {
  return grid.xMin + ((grid.xMax - grid.xMin) * i) / (grid.ys.length - 1);
}

/** Paint the segment (x0, y0) → (x1, y1) onto every grid cell it passes over. */
export function paintSegment(grid: StrokeGrid, x0: number, y0: number, x1: number, y1: number) {
  const n = grid.ys.length;
  const toI = (x: number) => ((x - grid.xMin) / (grid.xMax - grid.xMin)) * (n - 1);
  const i0 = toI(x0);
  const i1 = toI(x1);
  const lo = Math.max(0, Math.ceil(Math.min(i0, i1)));
  const hi = Math.min(n - 1, Math.floor(Math.max(i0, i1)));
  if (hi < lo) {
    // a short segment between two cells: paint the nearest cell
    const i = Math.round(i1);
    if (i >= 0 && i < n) grid.ys[i] = y1;
    return;
  }
  for (let i = lo; i <= hi; i++) {
    const t = i1 === i0 ? 1 : (i - i0) / (i1 - i0);
    grid.ys[i] = y0 + t * (y1 - y0);
  }
}

/** Fill a grid from a function (for starter shapes). */
export function fillFrom(grid: StrokeGrid, f: (x: number) => number) {
  for (let i = 0; i < grid.ys.length; i++) grid.ys[i] = f(gridX(grid, i));
}

/**
 * The drawn span [start, end] (inclusive cell indices) with interior gaps
 * bridged by straight lines, or null if fewer than two cells are drawn.
 */
export function bridged(grid: StrokeGrid): { start: number; end: number; values: Float64Array } | null {
  const { ys } = grid;
  let start = -1;
  let end = -1;
  for (let i = 0; i < ys.length; i++) {
    if (Number.isFinite(ys[i])) {
      if (start < 0) start = i;
      end = i;
    }
  }
  if (start < 0 || end - start < 1) return null;
  const values = new Float64Array(ys);
  let last = start;
  for (let i = start + 1; i <= end; i++) {
    if (!Number.isFinite(ys[i])) continue;
    for (let j = last + 1; j < i; j++) values[j] = ys[last] + ((ys[i] - ys[last]) * (j - last)) / (i - last);
    last = i;
  }
  return { start, end, values };
}

/**
 * Gaussian smoothing of values[start..end] with standard deviation `sigma`
 * cells. At the ends the kernel is renormalised over the cells that exist.
 */
export function gaussianSmooth(values: Float64Array, start: number, end: number, sigma: number): Float64Array {
  const out = new Float64Array(values.length).fill(NaN);
  if (sigma <= 0.01) {
    for (let i = start; i <= end; i++) out[i] = values[i];
    return out;
  }
  const r = Math.ceil(3 * sigma);
  const w: number[] = [];
  for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * sigma * sigma)));
  for (let i = start; i <= end; i++) {
    let s = 0;
    let ws = 0;
    for (let k = -r; k <= r; k++) {
      const j = i + k;
      if (j < start || j > end) continue;
      s += w[k + r] * values[j];
      ws += w[k + r];
    }
    out[i] = s / ws;
  }
  return out;
}

/** Central differences on values[start..end] (one-sided at the two ends); cells outside are NaN. */
export function gridDerivative(values: Float64Array, start: number, end: number, dx: number): Float64Array {
  const out = new Float64Array(values.length).fill(NaN);
  if (end - start < 1) return out;
  for (let i = start; i <= end; i++) {
    if (i === start) out[i] = (values[i + 1] - values[i]) / dx;
    else if (i === end) out[i] = (values[i] - values[i - 1]) / dx;
    else out[i] = (values[i + 1] - values[i - 1]) / (2 * dx);
  }
  return out;
}

/** Where a gridded function crosses zero, by linear interpolation, with the direction of the crossing. */
export function gridZeroCrossings(
  values: Float64Array,
  start: number,
  end: number,
  x: (i: number) => number
): { x: number; i: number; direction: 1 | -1 }[] {
  const out: { x: number; i: number; direction: 1 | -1 }[] = [];
  for (let i = start; i < end; i++) {
    const a = values[i];
    const b = values[i + 1];
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) {
      if (b === 0 && i + 1 < end && Math.sign(values[i + 2]) === Math.sign(a)) continue;
      const t = a / (a - b);
      out.push({ x: x(i) + t * (x(i + 1) - x(i)), i: t < 0.5 ? i : i + 1, direction: b > a ? 1 : -1 });
    }
  }
  return out;
}
