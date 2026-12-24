import { PIECES, rgb } from '../shared/kit';
import { newtonFate } from '@/lib/fractals/newton';
import type { Complex } from '@/lib/complex/arithmetic';
import type { PixelPainter } from '../shared/useRaster';

const COLOURS = PIECES.map(rgb);

/** Each point in the colour of the root it is led to, darker the longer it takes beyond `least` steps; black if it reaches none in `steps`. */
export function basinPainter(p: readonly Complex[], roots: readonly Complex[], a = 1, steps = 60, least = 0): PixelPainter {
  return (re, im, out, at) => {
    const fate = newtonFate(p, roots, re, im, a, steps);
    const c = fate.root < 0 ? [6, 6, 12] : COLOURS[fate.root];
    const light = fate.root < 0 ? 1 : 0.28 + 0.62 * Math.exp((-Math.max(0, fate.steps - least) * Math.min(1, a)) / 9);
    for (let k = 0; k < 3; k++) out[at + k] = c[k] * light;
    out[at + 3] = 255;
  };
}
