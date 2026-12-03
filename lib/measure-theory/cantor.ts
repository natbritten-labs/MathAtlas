/**
 * Cantor set construction and devil's staircase (Cantor function)
 */

interface CantorInterval {
  start: number;
  end: number;
  level: number;
}

/**
 * Generate the Cantor set intervals at a given iteration level.
 * At level 0: [0, 1]
 * At level n: remove middle third of each interval from level n-1
 */
export function cantorSetIntervals(level: number): CantorInterval[] {
  let intervals: CantorInterval[] = [{ start: 0, end: 1, level: 0 }];

  for (let l = 1; l <= level; l++) {
    const next: CantorInterval[] = [];
    for (const iv of intervals) {
      const third = (iv.end - iv.start) / 3;
      next.push({ start: iv.start, end: iv.start + third, level: l });
      next.push({ start: iv.end - third, end: iv.end, level: l });
    }
    intervals = next;
  }

  return intervals;
}

/**
 * Get the removed (middle third) intervals at each level.
 */
export function cantorRemovedIntervals(level: number): CantorInterval[] {
  const removed: CantorInterval[] = [];
  let intervals: CantorInterval[] = [{ start: 0, end: 1, level: 0 }];

  for (let l = 1; l <= level; l++) {
    const next: CantorInterval[] = [];
    for (const iv of intervals) {
      const third = (iv.end - iv.start) / 3;
      removed.push({ start: iv.start + third, end: iv.end - third, level: l });
      next.push({ start: iv.start, end: iv.start + third, level: l });
      next.push({ start: iv.end - third, end: iv.end, level: l });
    }
    intervals = next;
  }

  return removed;
}

/**
 * Compute the Cantor function (devil's staircase) at a point x ∈ [0,1].
 * Uses the ternary expansion: map ternary digits, replacing 2→1 and
 * truncating at first 1, then interpret as binary.
 */
function cantorFunction(x: number, precision: number = 50): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  let result = 0;
  let power = 0.5; // binary place value
  let remaining = x;

  for (let i = 0; i < precision; i++) {
    remaining *= 3;
    const digit = Math.floor(remaining);
    remaining -= digit;

    if (digit === 0) {
      // Binary digit 0, continue
      power /= 2;
    } else if (digit === 2) {
      // Binary digit 1, continue
      result += power;
      power /= 2;
    } else {
      // digit === 1: in a removed interval, value is at the midpoint
      result += power;
      return result;
    }
  }

  return result;
}

/**
 * Generate points for plotting the Cantor function.
 */
export function cantorFunctionPoints(numPoints: number = 1000): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= numPoints; i++) {
    const x = i / numPoints;
    points.push({ x, y: cantorFunction(x) });
  }
  return points;
}

/**
 * Compute the total length of removed intervals at a given level.
 * At level n, total removed length = 1 - (2/3)^n
 */
export function cantorRemovedLength(level: number): number {
  return 1 - Math.pow(2 / 3, level);
}

/**
 * Count of intervals remaining at a given level: 2^n
 */
export function cantorIntervalCount(level: number): number {
  return Math.pow(2, level);
}

/**
 * Length of each remaining interval at level n: (1/3)^n
 */
export function cantorIntervalLength(level: number): number {
  return Math.pow(1 / 3, level);
}
