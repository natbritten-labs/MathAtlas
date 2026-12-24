/** Curves made by replacing every segment with a small copy of a pattern, and other exact constructions. */

/** The pattern's points run from (0, 0) to (1, 0), both included. */
export type Pattern = readonly (readonly [number, number])[];

const H = Math.sqrt(3) / 6;
export const KOCH: Pattern = [[0, 0], [1 / 3, 0], [0.5, H], [2 / 3, 0], [1, 0]];

/** Replace each segment by the pattern, `rounds` times, stopping before `limit` points. Flattened x, y pairs. */
export function growCurve(pattern: Pattern, start: ArrayLike<number>, rounds: number, limit = 60000): { points: Float64Array; rounds: number } {
  let pts = Float64Array.from(start);
  const inner = pattern.length - 1;
  let done = 0;
  while (done < rounds && ((pts.length / 2 - 1) * inner + 1) <= limit) {
    const segments = pts.length / 2 - 1;
    const next = new Float64Array(2 * (segments * inner + 1));
    for (let k = 0; k < segments; k++) {
      const [x, y] = [pts[2 * k], pts[2 * k + 1]];
      const [dx, dy] = [pts[2 * k + 2] - x, pts[2 * k + 3] - y];
      for (let j = 0; j < inner; j++) {
        const [u, v] = pattern[j];
        next[2 * (k * inner + j)] = x + u * dx - v * dy;
        next[2 * (k * inner + j) + 1] = y + u * dy + v * dx;
      }
    }
    next[next.length - 2] = pts[pts.length - 2];
    next[next.length - 1] = pts[pts.length - 1];
    pts = next;
    done++;
  }
  return { points: pts, rounds: done };
}

/** Lengths of the pattern's segments: the ratios for Moran's equation. */
export const patternRatios = (pattern: Pattern) => pattern.slice(1).map(([x, y], k) => Math.hypot(x - pattern[k][0], y - pattern[k][1]));

export function curveLength(points: ArrayLike<number>): number {
  let s = 0;
  for (let k = 2; k < points.length; k += 2) s += Math.hypot(points[k] - points[k - 2], points[k + 1] - points[k - 1]);
  return s;
}

/**
 * The part of a pattern's limit curve inside a window, drawn with segments no longer than `detail`.
 * Only pieces that can reach the window are cut up, so the depth is limited by arithmetic alone.
 * Each run is one connected stretch.
 */
export function curveInWindow(pattern: Pattern, window: { x: number; y: number; half: number }, detail: number, limit = 20000): { runs: number[][]; depth: number; complete: boolean } {
  // Every point of the limit curve stays within `reach` lengths of its segment.
  const ratio = Math.max(...patternRatios(pattern));
  const bulge = Math.max(...pattern.map(([u, v]) => Math.hypot(Math.max(0, u - 1, -u), v)));
  const reach = ratio < 1 ? bulge / (1 - ratio) + 1e-9 : 1;
  const runs: number[][] = [];
  let depth = 0;
  let used = 0;
  let joined = false;
  const { x: cx, y: cy, half } = window;
  const go = (x: number, y: number, dx: number, dy: number, level: number) => {
    const size = Math.hypot(dx, dy);
    const pad = half + reach * size;
    if (Math.max(x, x + dx) < cx - pad || Math.min(x, x + dx) > cx + pad || Math.max(y, y + dy) < cy - pad || Math.min(y, y + dy) > cy + pad) {
      joined = false;
      return;
    }
    if (size <= detail || level > 200 || used > limit) {
      if (!joined) runs.push([x, y]);
      runs[runs.length - 1].push(x + dx, y + dy);
      joined = true;
      used++;
      depth = Math.max(depth, level);
      return;
    }
    for (let j = 0; j < pattern.length - 1; j++) {
      const [u, v] = pattern[j];
      const [p, q] = pattern[j + 1];
      go(x + u * dx - v * dy, y + u * dy + v * dx, (p - u) * dx - (q - v) * dy, (p - u) * dy + (q - v) * dx, level + 1);
    }
  };
  go(0, 0, 1, 0, 0);
  return { runs, depth, complete: used <= limit };
}

/** The turns of a strip folded in half n times and opened to right angles: +1 left, −1 right. */
export function dragonTurns(folds: number): Int8Array {
  const n = 2 ** Math.min(18, folds) - 1;
  const out = new Int8Array(n);
  for (let k = 1; k <= n; k++) {
    // Strip factors of two; what is left is 1 or 3 mod 4.
    const odd = k / (k & -k);
    out[k - 1] = odd % 4 === 1 ? 1 : -1;
  }
  return out;
}

/** A strip folded n times and opened so that every crease has the given angle (radians). */
export function dragonPoints(folds: number, angle: number): Float64Array {
  const turns = dragonTurns(folds);
  const pts = new Float64Array(2 * (turns.length + 2));
  let [x, y, h] = [0, 0, 0];
  for (let k = 0; k <= turns.length; k++) {
    x += Math.cos(h);
    y += Math.sin(h);
    pts[2 * k + 2] = x;
    pts[2 * k + 3] = y;
    if (k < turns.length) h += turns[k] * (Math.PI - angle);
  }
  return pts;
}

export interface Interval {
  from: number;
  to: number;
}

/** What is left of [0, 1] after n rounds of removing the middle `gap` of every piece. */
export function cantorPieces(rounds: number, gap = 1 / 3, limit = 4096): Interval[] {
  let pieces: Interval[] = [{ from: 0, to: 1 }];
  const keep = (1 - gap) / 2;
  for (let k = 0; k < rounds && pieces.length * 2 <= limit; k++) {
    pieces = pieces.flatMap(({ from, to }) => {
      const w = to - from;
      return [{ from, to: from + keep * w }, { from: to - keep * w, to }];
    });
  }
  return pieces;
}

/** Whether a fraction p/q survives in the middle-thirds Cantor set, exactly, with its base-3 digits up to the repeat. */
export function inCantorSet(p: number, q: number): { inside: boolean; digits: number[]; repeatFrom: number | null } {
  const digits: number[] = [];
  const seen = new Map<number, number>();
  let r = p;
  if (p === q) return { inside: true, digits: [2], repeatFrom: 0 };
  while (r !== 0 && !seen.has(r) && digits.length < 4000) {
    seen.set(r, digits.length);
    r *= 3;
    digits.push(Math.floor(r / q));
    r %= q;
  }
  const repeatFrom = r !== 0 && seen.has(r) ? seen.get(r)! : null;
  // An expansion that stops at a lone final 1 can be rewritten 0222…, so an end point is not removed.
  const ones = digits.filter((d) => d === 1).length;
  const inside = ones === 0 || (repeatFrom === null && ones === 1 && digits[digits.length - 1] === 1);
  return { inside, digits, repeatFrom };
}
