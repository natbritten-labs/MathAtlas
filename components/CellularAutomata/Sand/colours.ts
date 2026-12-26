import { rgb, type Rgb } from '../shared/Kit';

/** Darker to lighter with the number of grains, so that the order also shows without hue. */
export const SAND_HEX = ['#10132e', '#1d4ed8', '#2dd4bf', '#fbbf24', '#ffffff'];
export const SAND: readonly Rgb[] = SAND_HEX.map(rgb);
export const paintSand = (g: number, data: Uint8ClampedArray, at: number) => {
  const c = SAND[g > 4 ? 4 : g];
  data[at] = c[0];
  data[at + 1] = c[1];
  data[at + 2] = c[2];
};
