import { SERIES } from '../shared/canvas';

/**
 * The colour of class k out of `count` classes: the module's SERIES colours while they last, then
 * evenly spaced hues (clock arithmetic goes up to 24 classes). The same class keeps the same colour
 * everywhere on one screen.
 */
export function classColour(k: number, count: number): string {
  if (count <= SERIES.length) return SERIES[k % SERIES.length];
  return `hsl(${Math.round((360 * k) / count + 200) % 360}, 80%, 64%)`;
}

/** Element names a, b, c, … for the small sets of the partition demo. */
export const ELEMENT_NAMES = 'abcdefgh'.split('');
