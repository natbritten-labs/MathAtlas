import { sampleCurve, type Fn, type Point } from './formula';
import { solveBetween } from './inverse';

/** Reading a graph: zeros, peaks, troughs, where it rises and falls, and how fast. */
export interface Features {
  zeros: number[];
  /** Whether f is zero all along some stretch; only the ends of it are listed in `zeros`. */
  flatZero: boolean;
  peaks: Point[];
  troughs: Point[];
  /** Stretches of steady rise or fall, left to right. */
  trends: { from: number; to: number; direction: 'rises' | 'falls' | 'level' }[];
}

/** Slope of the straight line between two points of the graph: the average rate of change. */
export const averageRate = (f: Fn, a: number, b: number) => (f(b) - f(a)) / (b - a);

/** Shrink [a, b] around the highest point of f (times `sign`) by golden sections. */
function turningPoint(f: Fn, a: number, b: number, sign: 1 | -1): Point {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  for (let i = 0; i < 80; i++) {
    if (sign * f(c) > sign * f(d)) b = d;
    else a = c;
    c = b - g * (b - a);
    d = a + g * (b - a);
  }
  const x = (a + b) / 2;
  return [x, f(x)];
}

export function findFeatures(f: Fn, x0: number, x1: number, n = 600): Features {
  const zeros: number[] = [];
  const peaks: Point[] = [];
  const troughs: Point[] = [];
  const trends: Features['trends'] = [];
  let flatZero = false;
  const addZero = (x: number) => {
    if (!zeros.some((z) => Math.abs(z - x) < 1e-6 * (x1 - x0))) zeros.push(x);
  };
  for (const seg of sampleCurve(f, x0, x1, 1, n).segments) {
    const size = Math.max(...seg.map((p) => Math.min(1e6, Math.abs(p[1]))), 1e-300);
    let before = 0;
    let start = seg[0][0];
    for (let i = 0; i < seg.length; i++) {
      const [x, y] = seg[i];
      if (y === 0) {
        const inside = seg[i - 1]?.[1] === 0 && seg[i + 1]?.[1] === 0;
        if (inside) flatZero = true;
        else addZero(x);
      }
      if (i === 0) continue;
      const [px, py] = seg[i - 1];
      if (py * y < 0) addZero(solveBetween(f, 0, px, x));
      const change = Math.abs(y - py) <= 1e-12 * size ? 0 : Math.sign(y - py);
      if (i > 1 && change !== before) {
        const turn = before !== 0 && change !== 0 ? turningPoint(f, seg[i - 2][0], x, before > 0 ? 1 : -1) : seg[i - 1];
        if (before > 0 && change < 0) peaks.push(turn);
        if (before < 0 && change > 0) {
          troughs.push(turn);
          if (Math.abs(turn[1]) < 1e-9 * size) addZero(turn[0]);
        }
        if (before > 0 && change < 0 && Math.abs(turn[1]) < 1e-9 * size) addZero(turn[0]);
        trends.push({ from: start, to: turn[0], direction: before > 0 ? 'rises' : before < 0 ? 'falls' : 'level' });
        start = turn[0];
      }
      before = change;
    }
    if (seg.length > 1 && seg[seg.length - 1][0] > start) {
      trends.push({ from: start, to: seg[seg.length - 1][0], direction: before > 0 ? 'rises' : before < 0 ? 'falls' : 'level' });
    }
  }
  return { zeros: zeros.sort((a, b) => a - b), flatZero, peaks, troughs, trends };
}

/** A walk is a distance at each whole minute; the story describes each stretch. */
export function walkStory(distances: readonly number[]): { from: number; to: number; speed: number; text: string }[] {
  const out: { from: number; to: number; speed: number; text: string }[] = [];
  for (let i = 0; i + 1 < distances.length; i++) {
    const speed = distances[i + 1] - distances[i];
    const last = out[out.length - 1];
    if (last && last.speed === speed) last.to = i + 1;
    else out.push({ from: i, to: i + 1, speed, text: '' });
  }
  return out.map((s) => {
    const minutes = s.to - s.from;
    const gone = Math.abs(s.speed) * minutes;
    const during = minutes === 1 ? 'in one minute' : `over ${minutes} minutes`;
    const text = s.speed === 0 ? `stands still for ${minutes === 1 ? 'a minute' : `${minutes} minutes`}` : `walks ${gone} m ${s.speed > 0 ? 'away from' : 'back towards'} home ${during}`;
    return { ...s, text };
  });
}

/**
 * How much a chart exaggerates: the growth of the drawn heights over the growth of the numbers.
 * Tufte's lie factor; 1 is honest. Heights are measured from the bottom of the axis.
 */
export function lieFactor(first: number, last: number, axisStart: number): number {
  const real = (last - first) / first;
  const drawn = (last - first) / (first - axisStart);
  return drawn / real;
}

/**
 * The greatest number of times any vertical line meets a drawn path, and a typical place it happens.
 * A stretch drawn straight up or down is met at endlessly many heights.
 */
export function verticalLineTest(path: readonly Point[], samples = 400): { most: number; at: number } {
  const upright = path.find((p, i) => i > 0 && p[0] === path[i - 1][0] && p[1] !== path[i - 1][1]);
  if (upright) return { most: Infinity, at: upright[0] };
  const xs = path.map((p) => p[0]);
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
  const tries = Array.from({ length: samples }, (_, i) => {
    const x = lo + ((hi - lo) * (i + 0.5)) / samples;
    return { x, n: crossings(path, x).length };
  });
  const most = Math.max(...tries.map((t) => t.n));
  const worst = tries.filter((t) => t.n === most);
  return { most, at: worst[worst.length >> 1].x };
}

/** Heights at which a path meets the vertical line through x. */
export function crossings(path: readonly Point[], x: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
    // Half-open, so a vertex shared by two pieces counts once.
    if ((ax <= x && x < bx) || (bx <= x && x < ax)) out.push(ay + ((by - ay) * (x - ax)) / (bx - ax));
  }
  // A line through the rightmost or leftmost point touches the path there without passing through it.
  if (!out.length) for (const [px, py] of path) if (px === x && !out.some((y) => Math.abs(y - py) < 1e-9)) out.push(py);
  return out;
}
