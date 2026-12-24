import { visitColumn, type Map1D } from '@/lib/fractals/maps1d';
import { INK, pixels, rgb } from '../shared/kit';

export interface Window2 {
  r0: number;
  r1: number;
  x0: number;
  x1: number;
}

const TEAL = rgb(INK.shape);

/** A bifurcation diagram of the given pixel size, computed afresh for the window; brighter where the orbit comes more often. */
export function paintDiagram(map: Map1D, { r0, r1, x0, x1 }: Window2, width: number, height: number, visits = 700, settle = 900): HTMLCanvasElement | null {
  const counts = new Uint16Array(width * height);
  const [lo, hi] = [Math.min(...map.range), Math.max(...map.range)];
  // Zoomed in on a narrow band of x, only a part of the visits falls in view, so more are made.
  const more = Math.min(12, Math.max(1, (0.5 * (map.span[1] - map.span[0])) / Math.abs(x1 - x0)));
  for (let i = 0; i < width; i++) {
    const r = r0 + ((i + 0.5) / width) * (r1 - r0);
    if (r < Math.min(lo, 0) || r > hi) continue;
    visitColumn(map, r, Math.min(x0, x1), Math.max(x0, x1), height, Math.round(visits * more), settle, counts, i * height);
  }
  const flip = x1 < x0;
  return pixels(width, height, (i, j, data, at) => {
    const n = counts[i * height + (flip ? j : height - 1 - j)];
    if (!n) return;
    for (let k = 0; k < 3; k++) data[at + k] = TEAL[k];
    data[at + 3] = Math.min(255, 60 + (60 * n) / Math.sqrt(more));
  });
}
