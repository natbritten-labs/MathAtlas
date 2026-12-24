import { bestRecipe, cellOf, centerOf, recipePatch, tileAt, tiling, type Patch, type Tiling } from '@/lib/coloring-plane/tiles';
import type { View } from './Kit';
import { INK, PAINTS } from './palette';

let seven: number[] | null = null;
/** Isbell's pattern: seven colors on hexagons, each color's hexagons as far apart as they can be. */
export const sevenPatch = (): number[] => (seven ??= recipePatch(bestRecipe('hexagons', 7)));

export const colorIn = (t: Tiling, patch: Patch) => (x: number, y: number): number => patch[cellOf(...tileAt(t, x, y))];

/** Draw every tile in view, with its number when there is room. */
export function drawTiles(ctx: CanvasRenderingContext2D, v: View, t: Tiling, colorOf: (i: number, j: number) => number, { numbers = true, alpha = 1, only }: { numbers?: boolean; alpha?: number; only?: number } = {}): void {
  const det = t.u[0] * t.v[1] - t.u[1] * t.v[0];
  const [hw, hh] = [v.w / v.unit / 2 + t.diameter, v.h / v.unit / 2 + t.diameter];
  const [cx, cy] = [(v.w / 2 - v.x(0)) / v.unit, (v.y(0) - v.h / 2) / v.unit];
  const jMid = Math.round((t.u[0] * cy - t.u[1] * cx) / det);
  const rows = Math.ceil(hh / Math.abs(t.v[1])) + 1;
  for (let j = jMid - rows; j <= jMid + rows; j++) {
    const iMid = Math.round((cx - j * t.v[0]) / t.u[0]);
    const cols = Math.ceil(hw / t.u[0]) + 1;
    for (let i = iMid - cols; i <= iMid + cols; i++) {
      const [x, y] = centerOf(t, i, j);
      const c = colorOf(i, j);
      ctx.beginPath();
      t.polygon.forEach(([a, b], k) => (k ? ctx.lineTo(v.x(x + a), v.y(y + b)) : ctx.moveTo(v.x(x + a), v.y(y + b))));
      ctx.closePath();
      ctx.globalAlpha = only !== undefined && c !== only ? 0.18 : alpha;
      ctx.fillStyle = c < 0 ? '#1e293b' : PAINTS[c];
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (numbers && c >= 0 && t.diameter * v.unit > 34) {
        ctx.fillStyle = only !== undefined && c !== only ? 'rgba(226,232,240,0.5)' : '#0a0a1a';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(c + 1), v.x(x), v.y(y));
      }
    }
  }
}
export { tiling };
