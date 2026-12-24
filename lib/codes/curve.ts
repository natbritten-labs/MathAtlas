/** Reed–Solomon's idea on ordinary numbers: points on a parabola, some of them moved. */

export type Curve = readonly [number, number, number];

/** The parabola c₀ + c₁x + c₂x² through three points with different x. */
export function curveThrough(p: readonly (readonly [number, number])[]): Curve {
  const [[x0, y0], [x1, y1], [x2, y2]] = p;
  const d1 = (y1 - y0) / (x1 - x0);
  const d2 = ((y2 - y1) / (x2 - x1) - d1) / (x2 - x0);
  return [y0 - d1 * x0 + d2 * x0 * x1, d1 - d2 * (x0 + x1), d2];
}

export const curveAt = ([a, b, c]: Curve, x: number): number => a + b * x + c * x * x;

export interface CurveVote {
  curve: Curve;
  /** Indices of the points it passes through. */
  on: number[];
}

/** Try every three points and return the different parabolas, those through most points first. */
export function voteOnCurves(points: readonly (readonly [number, number])[]): CurveVote[] {
  const found = new Map<string, CurveVote>();
  const n = points.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const curve = curveThrough([points[i], points[j], points[k]]);
    const on = points.flatMap(([x, y], q) => (Math.abs(curveAt(curve, x) - y) < 1e-6 ? [q] : []));
    // Three points fix the curve, so the points it meets name it.
    found.set(on.join(), { curve, on });
  }
  return [...found.values()].sort((a, b) => b.on.length - a.on.length);
}
