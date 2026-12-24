/** Estimating a dimension by counting boxes, and saying how good the estimate is. */

export interface Fit {
  slope: number;
  intercept: number;
  /** Standard error of the slope from the scatter about the line. It says nothing about bends too gentle to look like scatter. */
  error: number;
  r2: number;
}

/** Least-squares line through (x, y). Null with fewer than two different x. */
export function fitLine(x: readonly number[], y: readonly number[]): Fit | null {
  const n = Math.min(x.length, y.length);
  if (n < 2) return null;
  let [mx, my] = [0, 0];
  for (let i = 0; i < n; i++) {
    mx += x[i] / n;
    my += y[i] / n;
  }
  let [sxx, sxy, syy] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    sxx += (x[i] - mx) ** 2;
    sxy += (x[i] - mx) * (y[i] - my);
    syy += (y[i] - my) ** 2;
  }
  if (!(sxx > 0)) return null;
  const slope = sxy / sxx;
  const left = Math.max(0, syy - slope * sxy);
  return { slope, intercept: my - slope * mx, error: n > 2 ? Math.sqrt(left / (n - 2) / sxx) : 0, r2: syy > 0 ? 1 - left / syy : 1 };
}

export interface BoxCount {
  /** Side of a box, in the units of the shape. */
  size: number;
  count: number;
}

/** Boxes of `side` cells touched by a black-and-white picture, taking the best of a few positions of the grid. */
export function countPictureBoxes(cells: ArrayLike<number>, width: number, height: number, side: number, tries = 4): number {
  let best = Infinity;
  for (let t = 0; t < (side === 1 ? 1 : tries); t++) {
    const ox = Math.floor((side * t) / tries);
    const oy = Math.floor((side * ((t * 3) % tries)) / tries);
    const across = Math.ceil((width + ox) / side);
    const hit = new Uint8Array(across * Math.ceil((height + oy) / side));
    let count = 0;
    for (let j = 0; j < height; j++) {
      const row = Math.floor((j + oy) / side) * across;
      for (let i = 0; i < width; i++) {
        if (!cells[j * width + i]) continue;
        const k = row + Math.floor((i + ox) / side);
        if (!hit[k]) {
          hit[k] = 1;
          count++;
        }
      }
    }
    best = Math.min(best, count);
  }
  return best;
}

/** The boxes of side `size` that a broken line passes through, as "i,j" index pairs flattened. The line is not sampled: every crossing is found. */
export function curveBoxes(points: ArrayLike<number>, size: number, ox = 0, oy = 0): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  const W = 2 ** 25;
  const mark = (i: number, j: number) => {
    const key = (i + 2 ** 24) * W + (j + 2 ** 24);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(i, j);
  };
  if (points.length >= 2) mark(Math.floor((points[0] - ox) / size), Math.floor((points[1] - oy) / size));
  for (let k = 2; k < points.length; k += 2) {
    const [x0, y0, x1, y1] = [(points[k - 2] - ox) / size, (points[k - 1] - oy) / size, (points[k] - ox) / size, (points[k + 1] - oy) / size];
    let i = Math.floor(x0);
    let j = Math.floor(y0);
    const [i1, j1] = [Math.floor(x1), Math.floor(y1)];
    const [dx, dy] = [x1 - x0, y1 - y0];
    const [si, sj] = [Math.sign(dx), Math.sign(dy)];
    let tx = dx ? ((si > 0 ? i + 1 : i) - x0) / dx : Infinity;
    let ty = dy ? ((sj > 0 ? j + 1 : j) - y0) / dy : Infinity;
    let guard = Math.abs(i1 - i) + Math.abs(j1 - j);
    while (guard-- > 0) {
      if (tx < ty) {
        i += si;
        tx += Math.abs(1 / dx);
      } else {
        j += sj;
        ty += Math.abs(1 / dy);
      }
      mark(i, j);
    }
    mark(i1, j1);
  }
  return out;
}

/** Fewest boxes over a few positions of the grid. */
export function countCurveBoxes(points: ArrayLike<number>, size: number, tries = 4): number {
  let best = Infinity;
  for (let t = 0; t < tries; t++) best = Math.min(best, curveBoxes(points, size, (size * t) / tries, (size * ((t * 3) % tries)) / tries).length / 2);
  return best;
}

/** Slope of log N against log 1/size over the counts given. */
export function boxDimension(counts: readonly BoxCount[]): Fit | null {
  const usable = counts.filter((c) => c.count > 0 && c.size > 0);
  return fitLine(usable.map((c) => -Math.log2(c.size)), usable.map((c) => Math.log2(c.count)));
}

/** Set the cells a line passes through, with a pen `thick` cells wide. */
export function stampLine(cells: Uint8Array, width: number, height: number, x0: number, y0: number, x1: number, y1: number, thick = 1) {
  const steps = Math.max(1, Math.ceil(2 * Math.hypot(x1 - x0, y1 - y0)));
  const r = Math.floor(thick / 2);
  for (let k = 0; k <= steps; k++) {
    const x = Math.floor(x0 + ((x1 - x0) * k) / steps);
    const y = Math.floor(y0 + ((y1 - y0) * k) / steps);
    for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) if (i >= 0 && j >= 0 && i < width && j < height) cells[j * width + i] = 1;
  }
}
