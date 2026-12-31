import { hemisphereSliceArea } from './volumes';

/**
 * A sphere of radius 1 and a cylinder that just holds it, bored with a cone
 * from each end, cut into the same level slices. Heights run from −1 to 1
 * and are measured from the middle.
 */

export const SPHERE_VOLUME = (4 / 3) * Math.PI;

/** The middle height of slice i of n, counted from the bottom */
export const sliceMiddle = (i: number, n: number) => (2 * i + 1) / n - 1;

/** Which of n slices holds this height */
export const sliceAt = (height: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(((height + 1) / 2) * n)));

/** Area of the sphere’s slice at this height */
export const discArea = (height: number) => hemisphereSliceArea(1, height);

export const ringArea = ([inner, outer]: [number, number]) => Math.PI * (outer - inner) * (outer + inner);

/**
 * Inner and outer radius of a slice on its way from the sphere (`open` = 0, a
 * disc) to the bored cylinder (`open` = 1, a ring from |h| to 1). The hole
 * grows steadily, and the outer edge moves out just enough to keep the area.
 */
export function openRing(height: number, open: number): [inner: number, outer: number] {
  const inner = open * Math.abs(height);
  return [inner, Math.sqrt(Math.max(0, 1 - height * height + inner * inner))];
}

/** Total volume of n straight-sided slices, each as wide as the solid at the slice’s middle height */
export function stackVolume(n: number, open = 0): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += ringArea(openRing(sliceMiddle(i, n), open)) * (2 / n);
  return sum;
}
