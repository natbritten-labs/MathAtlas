'use client';

import { sliceImage, type SliceImage } from '@/lib/poincare/clifford';

/**
 * The slicing set-up shared by the 3D picture and its one-dimension-down analogue in "Slices of S³":
 * slices are taken perpendicular to n = (cos α, sin α, 0, …), tilted from the w-axis towards x, at
 * height h. The same n and h are used for S³ (in ℝ⁴) and for S² (in ℝ³).
 */

/** Heights of the nested slices shown by "Fill S³". */
export const FILL_HEIGHTS = [0.95, 0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.7, -0.85, -0.93];

function sliceNormal(tilt: number, dimension: 3 | 4): number[] {
  const n = [Math.cos(tilt), Math.sin(tilt), 0];
  return dimension === 4 ? [...n, 0] : n;
}

export function sliceOf(tilt: number, h: number, dimension: 3 | 4): SliceImage | null {
  return sliceImage(sliceNormal(tilt, dimension), h);
}

/** A colour for the slice at height h: sky near the pole n (h = 1), violet near the far pole (h = −1). */
export function sliceColour(h: number): string {
  const t = Math.max(0, Math.min(1, (1 - h) / 2));
  const hue = 199 + (262 - 199) * t;
  const light = 60 + 6 * t;
  return `hsl(${hue.toFixed(0)}, 92%, ${light.toFixed(0)}%)`;
}
