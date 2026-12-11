/**
 * Connectedness, computed.
 *
 *  - Components of a painted grid region by flood fill, with squares joined through shared edges
 *    (4-connectivity, the union of open squares together with their shared open edges) or also
 *    through shared corners (8-connectivity, the union of closed squares). The background is
 *    counted with the other rule, which is the pairing for which a digital Jordan curve theorem
 *    holds (Rosenfeld, 1970s).
 *  - The topologist’s sine curve: how often the curve passes through a small disc around a point
 *    of the segment, and the oscillation of the path that tries to reach it.
 *  - The intermediate value theorem: bisection on a sign change.
 *  - The wobbly table: a square table with feet at its corners can stand on all four feet exactly
 *    when the feet heights satisfy h(A) + h(C) = h(B) + h(D) (the four feet are then coplanar).
 *    Turning the table a quarter turn swaps the two sums, so g(θ) = h(A) + h(C) − h(B) − h(D)
 *    satisfies g(θ + 90°) = −g(θ), and the intermediate value theorem gives a zero in [0°, 90°].
 */

export type Connectivity = 4 | 8;

export interface Grid {
  width: number;
  height: number;
  /** Row-major, true where painted. */
  cells: boolean[];
}

const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Label the components of the cells equal to `value`. Returns labels (−1 elsewhere) and the count. */
export function components(grid: Grid, connectivity: Connectivity, value = true): { labels: number[]; count: number } {
  const { width, height, cells } = grid;
  const labels = new Array(width * height).fill(-1);
  const nbrs = connectivity === 4 ? N4 : N8;
  let count = 0;
  for (let start = 0; start < cells.length; start++) {
    if (cells[start] !== value || labels[start] !== -1) continue;
    const stack = [start];
    labels[start] = count;
    while (stack.length) {
      const k = stack.pop()!;
      const x = k % width;
      const y = (k - x) / width;
      for (const [dx, dy] of nbrs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const j = ny * width + nx;
        if (cells[j] === value && labels[j] === -1) {
          labels[j] = count;
          stack.push(j);
        }
      }
    }
    count++;
  }
  return { labels, count };
}

/**
 * Components of the background, with the grid surrounded by a border of background cells (the
 * unbounded outside), counted with the connectivity opposite to the painted region's.
 */
export function backgroundComponents(grid: Grid, foreground: Connectivity): number {
  const w = grid.width + 2;
  const h = grid.height + 2;
  const cells = new Array(w * h).fill(false);
  for (let y = 0; y < grid.height; y++) for (let x = 0; x < grid.width; x++) cells[(y + 1) * w + x + 1] = grid.cells[y * grid.width + x];
  return components({ width: w, height: h, cells }, foreground === 4 ? 8 : 4, false).count;
}

/** A shortest path of painted cells from a to b (cell indices), or null if there is none. */
export function pathBetween(grid: Grid, connectivity: Connectivity, a: number, b: number): number[] | null {
  const { width, height, cells } = grid;
  if (!cells[a] || !cells[b]) return null;
  const prev = new Array(cells.length).fill(-2);
  prev[a] = -1;
  const queue = [a];
  const nbrs = connectivity === 4 ? N4 : N8;
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head];
    if (k === b) break;
    const x = k % width;
    const y = (k - x) / width;
    for (const [dx, dy] of nbrs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const j = ny * width + nx;
      if (cells[j] && prev[j] === -2) {
        prev[j] = k;
        queue.push(j);
      }
    }
  }
  if (prev[b] === -2) return null;
  const path: number[] = [];
  for (let k = b; k !== -1; k = prev[k]) path.push(k);
  return path.reverse();
}

/** Parse rows of '#' and '.' into a grid. */
export function gridFromRows(rows: string[]): Grid {
  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));
  const cells: boolean[] = [];
  for (const r of rows) for (let x = 0; x < width; x++) cells.push(r[x] === '#');
  return { width, height, cells };
}

/* ---------- The topologist’s sine curve ---------- */

/**
 * The number of times the curve y = sin(1/x), x in [xMin, xMax] with 0 < xMin, crosses the
 * horizontal line y = c (|c| ≤ 1): the solutions of 1/x = arcsin c + 2πk or π − arcsin c + 2πk.
 */
export function crossings(c: number, xMin: number, xMax: number): number {
  if (!(xMin > 0) || xMax <= xMin || Math.abs(c) > 1) return 0;
  const uLo = 1 / xMax;
  const uHi = 1 / xMin;
  // At c = ±1 the two families of solutions coincide: the curve touches the line once per period.
  const base = Math.abs(c) === 1 ? [Math.asin(c)] : [Math.asin(c), Math.PI - Math.asin(c)];
  let total = 0;
  for (const b of base) {
    // Count k with uLo ≤ b + 2πk ≤ uHi.
    const kLo = Math.ceil((uLo - b) / (2 * Math.PI));
    const kHi = Math.floor((uHi - b) / (2 * Math.PI));
    total += Math.max(0, kHi - kLo + 1);
  }
  return total;
}

/**
 * How often the curve crosses the height c inside the disc of radius r about (0, c), counting
 * crossings with x ≥ xMin. A crossing at (x, c) lies in the disc exactly when x < r, so this is
 * crossings(c, xMin, r), which grows without limit as xMin → 0: the curve comes back to every
 * point of the segment infinitely often.
 */
export function crossingsInDisc(c: number, r: number, xMin: number): number {
  if (r <= 0) return 0;
  return crossings(Math.max(-1, Math.min(1, c)), xMin, r);
}

/**
 * The path that follows the curve, γ(t) = (1 − t, sin(1/(1 − t))) for t in [0, 1). Its height
 * over [t, 1) takes every value in [−1, 1], however close t is to 1; returns the least and
 * greatest heights reached over [t, t + window] (sampled finely in 1/x, where the oscillation is
 * uniform), to show the oscillation never dies down.
 */
export function heightRange(t: number, window: number): [number, number] {
  const xHi = 1 - t;
  const xLo = Math.max(1e-12, 1 - Math.min(1 - 1e-12, t + window));
  if (xHi <= xLo) return [Math.sin(1 / xHi), Math.sin(1 / xHi)];
  const uLo = 1 / xHi;
  const uHi = 1 / xLo;
  // A full period in u contains both ±1.
  if (uHi - uLo >= 2 * Math.PI) return [-1, 1];
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k <= 400; k++) {
    const y = Math.sin(uLo + ((uHi - uLo) * k) / 400);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return [lo, hi];
}

/* ---------- Intermediate value theorem ---------- */

export interface BisectionStep {
  a: number;
  b: number;
  mid: number;
  fMid: number;
}

/**
 * Bisection on [a, b] for a function with f(a) and f(b) of opposite signs (or zero). Returns the
 * steps taken, at most `maxSteps`, or null if the signs agree and the theorem does not apply.
 */
export function bisection(f: (x: number) => number, a: number, b: number, maxSteps = 40): BisectionStep[] | null {
  let fa = f(a);
  const fb = f(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb) || fa * fb > 0) return null;
  // An endpoint that is already a zero is the answer; halving would throw it away.
  if (fa === 0) return [{ a, b, mid: a, fMid: 0 }];
  if (fb === 0) return [{ a, b, mid: b, fMid: 0 }];
  const steps: BisectionStep[] = [];
  let lo = a;
  let hi = b;
  for (let k = 0; k < maxSteps; k++) {
    const mid = (lo + hi) / 2;
    const fMid = f(mid);
    steps.push({ a: lo, b: hi, mid, fMid });
    if (fMid === 0) break;
    if (fa * fMid < 0) hi = mid;
    else {
      lo = mid;
      fa = fMid;
    }
  }
  return steps;
}

/** A continuous function through control points (piecewise linear), for the reader to drag. */
export function piecewiseLinear(xs: number[], ys: number[]): (x: number) => number {
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    for (let i = 0; i + 1 < xs.length; i++) {
      if (x <= xs[i + 1]) {
        const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      }
    }
    return ys[ys.length - 1];
  };
}

/* ---------- The wobbly table ---------- */

export interface Bump {
  x: number;
  y: number;
  /** Height (negative for a dip). */
  h: number;
  /** Width. */
  w: number;
}

/** The floor height at (x, y): a sum of smooth bumps. */
export function floorHeight(bumps: Bump[], x: number, y: number): number {
  let z = 0;
  for (const b of bumps) z += b.h * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.w * b.w));
  return z;
}

/** The four feet of a square table of half-diagonal ℓ centred at the origin, turned by θ (radians). */
export function feet(theta: number, halfDiagonal = 1): [number, number][] {
  return [0, 1, 2, 3].map((k) => {
    const a = theta + Math.PI / 4 + (k * Math.PI) / 2;
    return [halfDiagonal * Math.cos(a), halfDiagonal * Math.sin(a)];
  });
}

/** g(θ) = h(A) + h(C) − h(B) − h(D): zero exactly when the four feet can all touch the floor. */
export function wobble(bumps: Bump[], theta: number, halfDiagonal = 1): number {
  const [A, B, C, D] = feet(theta, halfDiagonal).map(([x, y]) => floorHeight(bumps, x, y));
  return A + C - B - D;
}

/** A turning angle in [0, π/2] where the table stands on all four feet, by bisection on g. */
export function levelAngle(bumps: Bump[], halfDiagonal = 1): { theta: number; steps: number } {
  const g = (t: number) => wobble(bumps, t, halfDiagonal);
  if (g(0) === 0) return { theta: 0, steps: 0 };
  const steps = bisection(g, 0, Math.PI / 2, 50);
  // g(π/2) = −g(0) by symmetry, so the signs always differ.
  if (!steps || !steps.length) return { theta: 0, steps: 0 };
  return { theta: steps[steps.length - 1].mid, steps: steps.length };
}
