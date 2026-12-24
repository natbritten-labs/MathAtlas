/**
 * On the sphere of radius 1/√2 two points are one apart exactly when their directions are perpendicular, and four
 * colors, one for each pair of opposite octants, are enough. Points on the borders need care: `octantColor` places
 * every one of them.
 */
export type Vec3 = readonly [number, number, number];

export function octantColor([x, y, z]: Vec3): number {
  const zeros = (x === 0 ? 1 : 0) + (y === 0 ? 1 : 0) + (z === 0 ? 1 : 0);
  if (zeros === 2) return x !== 0 ? 3 : y !== 0 ? 2 : 1;
  // Exactly one zero: the two others agree in sign (color 0), or not.
  if (x === 0) return y * z > 0 ? 0 : 1;
  if (y === 0) return x * z > 0 ? 0 : 1;
  if (z === 0) return x * y > 0 ? 0 : 2;
  if (x * y > 0) return x * z > 0 ? 0 : 1;
  return x * z > 0 ? 2 : 3;
}

/** Thirteen directions with coordinates 0 and ±1 (after Yu and Oh, 2012), whose right angles already need four colors. */
export const THIRTEEN: readonly Vec3[] = [
  [1, 0, 0], [0, 1, 0], [0, 0, 1],
  [0, 1, 1], [0, 1, -1], [1, 0, 1], [1, 0, -1], [1, 1, 0], [1, -1, 0],
  [1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1],
];
export const rightAngles = (points: readonly Vec3[]): [number, number][] =>
  points.flatMap((p, i) => points.slice(i + 1).flatMap((q, j): [number, number][] => (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] === 0 ? [[i, i + 1 + j]] : [])));
