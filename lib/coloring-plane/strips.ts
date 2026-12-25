/** Coloring a strip of the plane, and a circle. */

/** The tallest strip that k colors can handle with one row of rectangles: √(1 − 1/(k − 1)²). */
export const rowHeight = (k: number): number => (k < 2 ? 0 : Math.sqrt(1 - 1 / (k - 1) ** 2));

/** The fewest colors that a single row of rectangles needs for a strip of this height, or null at height 1 and above. */
export function rowColors(height: number): number | null {
  if (height <= 0) return 2;
  if (height >= 1) return null;
  for (let k = 3; ; k++) if (height <= rowHeight(k) + 1e-12) return k;
}

/** An odd closed walk of unit steps that stays within a strip of the given height: out along the bottom, back in zigzags. */
export function oddWalk(height: number): { points: [number, number][]; needs: number } {
  let m = 1;
  const needs = (k: number) => Math.sqrt(2 * k + 1) / (k + 1);
  while (needs(m) > height + 1e-12) m += 2;
  const points: [number, number][] = [];
  for (let i = 0; i <= m; i++) points.push([i, 0]);
  for (let i = 1; i <= m; i++) points.push([m - (i * m) / (m + 1), i % 2 ? needs(m) : 0]);
  return { points, needs: needs(m) };
}

/** The radius of the circle on which q unit steps go round exactly p times. */
export const ringRadius = (p: number, q: number): number => 1 / (2 * Math.sin((Math.PI * p) / q));

/** Colors for the q stops of the walk on such a circle: two when q is even, three when it is odd. */
export const ringColors = (q: number): number[] => Array.from({ length: q }, (_, i) => (i === q - 1 && q % 2 ? 2 : i % 2));
