/**
 * The two things every SVG demo in this module needs, and one thing they all
 * turned out to need.
 *
 * All the geometry in `lib/aperiodic` is mathematical: y points up. SVG's y
 * points down. Rather than wrap every drawing in a flipping transform — which
 * would also flip the text — the y coordinate is negated once, here, when a
 * polygon becomes a path.
 *
 * ## Why coordinates are rounded
 *
 * These pages are server-rendered and then hydrated, so every attribute is
 * computed twice: once by Node and once by the browser. `Math.sqrt` is required
 * by the standard to be correctly rounded and agrees everywhere, but `cos`,
 * `sin`, `atan2` and `hypot` are not, and the two engines differ in the last
 * bit. That produced a real hydration mismatch — the server writing
 * `x1="-0.30901699437494745"` where the client expected `-0.30901699437494706`
 * — and React refuses to patch attributes up, so the warning is earned.
 *
 * Rounding at the point of emission removes the whole class of problem. Six
 * decimals is far below a pixel at every viewBox in this module, and no
 * disagreement in the last bit of a double survives it.
 */

import type { Point } from '@/lib/aperiodic/hat';

/** Decimals kept in an SVG attribute. See the note above on why this exists. */
const SVG_DECIMALS = 6;

/**
 * A number ready to go into an SVG attribute: rounded so that the server and
 * the browser cannot disagree about it.
 */
export function svgNum(value: number): number {
  return Number(value.toFixed(SVG_DECIMALS));
}

/** A closed path through the points, with y negated for SVG. */
export function pathD(points: readonly Point[]): string {
  if (points.length === 0) return '';
  const parts = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(4)},${(-p.y).toFixed(4)}`);
  return `${parts.join(' ')} Z`;
}

/** The same, left open — for a run of edges rather than an outline. */
export function openPathD(points: readonly Point[]): string {
  if (points.length === 0) return '';
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(4)},${(-p.y).toFixed(4)}`)
    .join(' ');
}

/** A viewBox holding every polygon given, with a margin, in flipped coordinates. */
export function viewBoxFor(
  polygons: readonly (readonly Point[])[],
  margin = 0.5,
): string {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const polygon of polygons) {
    for (const p of polygon) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (-p.y < minY) minY = -p.y;
      if (-p.y > maxY) maxY = -p.y;
    }
  }
  if (!Number.isFinite(minX)) return '0 0 1 1';
  return [
    svgNum(minX - margin),
    svgNum(minY - margin),
    svgNum(maxX - minX + 2 * margin),
    svgNum(maxY - minY + 2 * margin),
  ].join(' ');
}
