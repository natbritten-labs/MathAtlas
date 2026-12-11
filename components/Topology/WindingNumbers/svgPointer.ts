import type React from 'react';

/**
 * The pointer position in an SVG's viewBox units. The SVGs in these demos are drawn at width 100%
 * with height following the viewBox's aspect ratio, so a plain proportional map is exact. Returns
 * NaNs when the element has no size (before layout, or in a test environment); callers ignore them.
 */
export function svgPoint(e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>, viewWidth: number, viewHeight: number): [number, number] {
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return [NaN, NaN];
  return [((e.clientX - rect.left) / rect.width) * viewWidth, ((e.clientY - rect.top) / rect.height) * viewHeight];
}

/** A linear map between a square of the plane and a square SVG viewBox, y pointing up. */
export interface PlaneView {
  x: (wx: number) => number;
  y: (wy: number) => number;
  inv: (sx: number, sy: number) => [number, number];
  /** Pixels per unit. */
  scale: number;
}

export function planeView(size: number, xMin: number, xMax: number, yMin: number, yMax: number, pad = 10): PlaneView {
  const scale = Math.min((size - 2 * pad) / (xMax - xMin), (size - 2 * pad) / (yMax - yMin));
  const ox = size / 2 - (scale * (xMin + xMax)) / 2;
  const oy = size / 2 + (scale * (yMin + yMax)) / 2;
  return {
    x: (wx) => ox + scale * wx,
    y: (wy) => oy - scale * wy,
    inv: (sx, sy) => [(sx - ox) / scale, (oy - sy) / scale],
    scale,
  };
}

/** An SVG path through points given in plane coordinates. */
export function pathOf(points: readonly (readonly [number, number])[], view: PlaneView, closed: boolean): string {
  if (!points.length) return '';
  const parts = points.map(([x, y], i) => `${i ? 'L' : 'M'}${view.x(x).toFixed(2)},${view.y(y).toFixed(2)}`);
  return parts.join('') + (closed ? 'Z' : '');
}

/** A number to d decimals, without a minus sign on zero. */
export const fmt = (x: number, d: number) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toFixed(d);
