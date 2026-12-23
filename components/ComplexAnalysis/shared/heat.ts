import type { View } from '@/lib/complex/portrait';

/** Cold blue through grey to hot orange, for a temperature t in [−1, 1]. */
export function heatRgb(t: number): [number, number, number] {
  const c = Math.max(-1, Math.min(1, Number.isFinite(t) ? t : 0));
  const cold = [37, 99, 235];
  const mid = [51, 56, 74];
  const hot = [251, 146, 60];
  const [end, k] = c < 0 ? [cold, -c] : [hot, c];
  return [0, 1, 2].map((i) => Math.round(mid[i] + (end[i] - mid[i]) * k)) as [number, number, number];
}
export const heatCss = (t: number) => `rgb(${heatRgb(t).join(', ')})`;

/** A picture of a temperature field over a view, to lay under a Plane. Null where there is no canvas. */
export function heatImage(field: (x: number, y: number) => number, view: View, n = 90): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const [r, g, b] = heatRgb(field(view.re + view.half * ((2 * (i + 0.5)) / n - 1), view.im - view.half * ((2 * (j + 0.5)) / n - 1)));
      img.data.set([r, g, b, 255], 4 * (j * n + i));
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
