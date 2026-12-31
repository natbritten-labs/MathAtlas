import { shoelaceArea } from './greens';
import type { P2 } from './lineIntegrals';
import { gaussLegendre } from './numeric';

/**
 * The invented wind over the barley field of the Vector Calculus room: a gentle
 * breeze with smooth whirls and outflows added to it, in metres and seconds.
 * Everything is in closed form, so the turning (curl) and the spreading
 * (divergence) are known exactly at every place.
 *
 * Green’s theorem is then checked rather than used. One sum walks round a
 * drawn loop and looks only at the wind on the loop; the other covers the
 * ground inside in thin slices and looks only at the curl or divergence there.
 */

/** Air going round a centre (`turn`, anticlockwise if positive) and away from it (`out`), both in m²/s */
export interface Whirl { x: number; y: number; core: number; turn: number; out: number }

/** The breeze is (u + a sin(k y + c), v + b sin(m x)) */
export const BREEZE = { u: 1.45, a: 0.4, k: 0.16, c: 0.6, v: 0.15, b: 0.45, m: 0.13 };

export function windAt(whirls: readonly Whirl[], x: number, y: number): P2 {
  const { u, a, k, c, v, b, m } = BREEZE;
  let p = u + a * Math.sin(k * y + c);
  let q = v + b * Math.sin(m * x);
  for (const w of whirls) {
    const [dx, dy] = [x - w.x, y - w.y];
    const rr = dx * dx + dy * dy;
    // (1 − exp(−r²/core²)) / 2πr², which tends to 1/(2π core²) in the middle
    const g = (rr < 1e-12 ? 1 / (w.core * w.core) : -Math.expm1(-rr / (w.core * w.core)) / rr) / (2 * Math.PI);
    p += g * (w.out * dx - w.turn * dy);
    q += g * (w.out * dy + w.turn * dx);
  }
  return [p, q];
}

const bell = (w: Whirl, x: number, y: number) =>
  Math.exp(-((x - w.x) ** 2 + (y - w.y) ** 2) / (w.core * w.core)) / (Math.PI * w.core * w.core);

/** The curl: twice the rate, in radians a second, at which a tiny wheel would turn here */
export function curlOfWind(whirls: readonly Whirl[], x: number, y: number): number {
  const { a, k, c, b, m } = BREEZE;
  return whirls.reduce((sum, w) => sum + w.turn * bell(w, x, y), b * m * Math.cos(m * x) - a * k * Math.cos(k * y + c));
}

/** The divergence. The breeze itself has none. */
export function spreadOfWind(whirls: readonly Whirl[], x: number, y: number): number {
  return whirls.reduce((sum, w) => sum + w.out * bell(w, x, y), 0);
}

/** Running totals: `turning` for circulation or curl, `spreading` for outflow or divergence */
export interface Tally {
  /** How far along each total stands: the share of the way round, or the x reached */
  at: number[];
  turning: number[];
  spreading: number[];
}

/** Walk once round a closed polygon, adding up the wind along the way and the wind across it to the right */
export function edgeTally(whirls: readonly Whirl[], loop: readonly P2[]): Tally {
  const { nodes, weights } = gaussLegendre(4);
  const tally: Tally = { at: [0], turning: [0], spreading: [0] };
  let [along, across, gone] = [0, 0, 0];
  loop.forEach(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length];
    const [dx, dy] = [bx - ax, by - ay];
    nodes.forEach((s, j) => {
      const t = (1 + s) / 2;
      const [p, q] = windAt(whirls, ax + t * dx, ay + t * dy);
      along += (weights[j] / 2) * (p * dx + q * dy);
      across += (weights[j] / 2) * (p * dy - q * dx);
    });
    gone += Math.hypot(dx, dy);
    tally.at.push(gone);
    tally.turning.push(along);
    tally.spreading.push(across);
  });
  tally.at = tally.at.map((d) => d / gone);
  return tally;
}

/**
 * Cover the ground inside a closed polygon in upright slices from left to right,
 * adding up curl × area and divergence × area. A loop may cross itself: ground it
 * goes round n times anticlockwise counts n times, and clockwise counts as minus.
 * The slices break at every corner of the polygon, so each one is smooth.
 */
export function insideTally(whirls: readonly Whirl[], loop: readonly P2[]): Tally {
  const across = gaussLegendre(3);
  const upright = gaussLegendre(5);
  const xs = [...new Set(loop.map((p) => p[0]))].sort((p, q) => p - q);
  const tally: Tally = { at: [xs[0]], turning: [0], spreading: [0] };
  let [turning, spreading] = [0, 0];
  for (let i = 0; i + 1 < xs.length; i++) {
    const half = (xs[i + 1] - xs[i]) / 2;
    if (half < 1e-9) continue;
    across.nodes.forEach((s, j) => {
      const x = xs[i] + half * (1 + s);
      // Going up a slice, each edge crossed changes how many times the loop goes round
      const crossed: { y: number; step: number }[] = [];
      loop.forEach(([ax, ay], n) => {
        const [bx, by] = loop[(n + 1) % loop.length];
        if (ax < x !== bx < x) crossed.push({ y: ay + ((x - ax) / (bx - ax)) * (by - ay), step: ax < bx ? 1 : -1 });
      });
      crossed.sort((p, q) => p.y - q.y);
      let turns = 0;
      for (let n = 0; n + 1 < crossed.length; n++) {
        turns += crossed[n].step;
        const [low, high] = [crossed[n].y, crossed[n + 1].y];
        if (!turns || high - low < 1e-12) continue;
        const parts = Math.ceil((high - low) / 1.1);
        const h = (high - low) / parts / 2;
        for (let part = 0; part < parts; part++) {
          upright.nodes.forEach((r, l) => {
            const y = low + h * (2 * part + 1 + r);
            const weight = turns * across.weights[j] * half * upright.weights[l] * h;
            turning += weight * curlOfWind(whirls, x, y);
            spreading += weight * spreadOfWind(whirls, x, y);
          });
        }
      }
    });
    tally.at.push(xs[i + 1]);
    tally.turning.push(turning);
    tally.spreading.push(spreading);
  }
  return tally;
}

/** A running total at some point between its steps */
export function readTally(tally: Tally, kind: 'turning' | 'spreading', at: number): number {
  const i = tally.at.findIndex((a) => a >= at);
  const run = tally[kind];
  if (i < 0) return run[run.length - 1];
  if (i === 0) return run[0];
  const t = (at - tally.at[i - 1]) / (tally.at[i] - tally.at[i - 1]);
  return run[i - 1] + t * (run[i] - run[i - 1]);
}

/**
 * A closed loop of `n` evenly spaced corners from a stroke of the finger, softened a
 * little, and walked in the direction that makes its area positive: anticlockwise if
 * it does not cross itself. Null if it is too small to be meant as a loop.
 */
export function tidyLoop(stroke: readonly P2[], n = 128): P2[] | null {
  const evenly = (points: readonly P2[]): P2[] => {
    const ends = [0];
    points.forEach(([x, y], i) => {
      const [u, v] = points[(i + 1) % points.length];
      ends.push(ends[i] + Math.hypot(u - x, v - y));
    });
    let i = 0;
    return Array.from({ length: n }, (_, k) => {
      const d = (k / n) * ends[points.length];
      while (ends[i + 1] < d) i++;
      const t = (d - ends[i]) / (ends[i + 1] - ends[i] || 1);
      const [a, b] = [points[i], points[(i + 1) % points.length]];
      return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    });
  };
  if (stroke.length < 3) return null;
  let loop = evenly(stroke);
  for (let k = 0; k < 3; k++) {
    const before = loop;
    loop = before.map(([x, y], i) => {
      const [p, q] = [before[(i + n - 1) % n], before[(i + 1) % n]];
      return [x / 2 + (p[0] + q[0]) / 4, y / 2 + (p[1] + q[1]) / 4];
    });
  }
  const wide = Math.max(...loop.map((p) => p[0])) - Math.min(...loop.map((p) => p[0]));
  const deep = Math.max(...loop.map((p) => p[1])) - Math.min(...loop.map((p) => p[1]));
  if (Math.min(wide, deep) < 0.6) return null;
  return shoelaceArea(loop) < 0 ? loop.reverse() : loop;
}

/** Whether a closed polygon crosses itself */
export function crossesItself(loop: readonly P2[]): boolean {
  const n = loop.length;
  const side = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b, c, d] = [loop[i], loop[i + 1], loop[j], loop[(j + 1) % n]];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  }
  return false;
}
