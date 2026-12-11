'use client';

/**
 * Canvas helpers and the colour code for the Kakeya Conjecture demos.
 *
 * The same things keep the same colours in every lesson:
 *  - the needle, unit segments, the module accent:   INK.needle (fuchsia)
 *  - area swept or covered, a region's fill:         INK.area (sky)
 *  - directions covered, proved results:             INK.proved (emerald)
 *  - directions missing, gaps, counterexamples:      INK.gap (rose)
 *  - δ-tubes:                                        INK.tube (amber)
 *  - finite-field points and lines:                  INK.field (teal)
 *  - published data from the literature:             INK.data (orange)
 *  - open problems and unverified claims:            INK.open (violet)
 *  - overlap multiplicity: the heat scale            heat(t)
 */
import { INK as BASE_INK } from '@/components/Complexity/shared/canvas';

export {
  FONT,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  superscript,
  useAnimationLoop,
  useCanvas,
} from '@/components/Complexity/shared/canvas';
export { intTicks, niceTicks, useChunkedLoop } from '@/components/DiophantineApproximation/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  needle: '#f0abfc',
  accent: '#e879f9',
  accentSoft: 'rgba(232, 121, 249, 0.25)',
  area: '#38bdf8',
  areaSoft: 'rgba(56, 189, 248, 0.28)',
  proved: '#34d399',
  provedSoft: 'rgba(52, 211, 153, 0.25)',
  gap: '#fb7185',
  gapSoft: 'rgba(251, 113, 133, 0.25)',
  tube: '#fbbf24',
  tubeSoft: 'rgba(251, 191, 36, 0.22)',
  field: '#2dd4bf',
  fieldSoft: 'rgba(45, 212, 191, 0.25)',
  data: '#fb923c',
  open: '#a78bfa',
  openSoft: 'rgba(167, 139, 250, 0.22)',
};

/**
 * A heat colour for t in [0, 1]: dark indigo through fuchsia to pale yellow, used for overlap
 * multiplicity so that "one tube" and "many tubes" are easy to tell apart.
 */
export function heat(t: number): string {
  const x = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const stops: [number, number, number][] = [
    [30, 27, 75],
    [134, 25, 143],
    [232, 121, 249],
    [251, 191, 36],
    [254, 249, 195],
  ];
  const f = x * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(f));
  const u = f - i;
  const c = stops[i].map((v, j) => Math.round(v + u * (stops[i + 1][j] - v)));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** A world-to-pixel map with equal scales on both axes, fitted to the canvas. */
export interface View {
  scale: number;
  x: (wx: number) => number;
  y: (wy: number) => number;
  /** Pixel to world, for pointer interaction. */
  inv: (px: number, py: number) => [number, number];
}

/**
 * Fit the world box [x0, x1] × [y0, y1] into a width × height canvas with `pad` pixels of margin,
 * centred, with y pointing up.
 */
export function makeView(width: number, height: number, [x0, x1]: [number, number], [y0, y1]: [number, number], pad = 16): View {
  const sw = Math.max(1e-9, x1 - x0);
  const sh = Math.max(1e-9, y1 - y0);
  const scale = Math.max(1e-9, Math.min((width - 2 * pad) / sw, (height - 2 * pad) / sh));
  const ox = (width - scale * sw) / 2;
  const oy = (height - scale * sh) / 2;
  return {
    scale,
    x: (wx) => ox + (wx - x0) * scale,
    y: (wy) => height - oy - (wy - y0) * scale,
    inv: (px, py) => [x0 + (px - ox) / scale, y0 + (height - oy - py) / scale],
  };
}

/**
 * Whether any part of a polygon's bounding box lands on the canvas. Use it to skip shapes that are
 * far off screen (a zoomed-in view of a long motion), which are slow to draw for no visible gain.
 */
export function polygonOnCanvas(ctx: CanvasRenderingContext2D, view: View, pts: readonly (readonly [number, number])[]): boolean {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [wx, wy] of pts) {
    const px = view.x(wx);
    const py = view.y(wy);
    x0 = Math.min(x0, px);
    x1 = Math.max(x1, px);
    y0 = Math.min(y0, py);
    y1 = Math.max(y1, py);
  }
  return x1 >= 0 && x0 <= ctx.canvas.width && y1 >= 0 && y0 <= ctx.canvas.height;
}

/** Trace a polygon given in world coordinates (call fill or stroke afterwards). */
export function tracePolygon(ctx: CanvasRenderingContext2D, view: View, pts: readonly (readonly [number, number])[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.x(x), view.y(y)) : ctx.moveTo(view.x(x), view.y(y))));
  ctx.closePath();
}

/** A segment in world coordinates. */
export function segment(
  ctx: CanvasRenderingContext2D,
  view: View,
  a: readonly [number, number],
  b: readonly [number, number],
  colour: string,
  width = 2,
  dash: number[] = []
) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  // Clip to the canvas first: a dashed line thousands of canvas-widths long (a zoomed-in close-up of a
  // long excursion) would otherwise make the browser lay out every dash, and can stall the page.
  const clipped = clipToBox(view.x(a[0]), view.y(a[1]), view.x(b[0]), view.y(b[1]), -16, -16, ctx.canvas.width + 16, ctx.canvas.height + 16);
  if (clipped) {
    ctx.moveTo(clipped[0], clipped[1]);
    ctx.lineTo(clipped[2], clipped[3]);
    ctx.stroke();
  }
  ctx.restore();
}

/** Liang–Barsky: the part of the segment (x0, y0)–(x1, y1) inside the box, or null if none. */
function clipToBox(x0: number, y0: number, x1: number, y1: number, left: number, top: number, right: number, bottom: number): [number, number, number, number] | null {
  if (![x0, y0, x1, y1].every(Number.isFinite)) return null;
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [
    [-dx, x0 - left],
    [dx, right - x0],
    [-dy, y0 - top],
    [dy, bottom - y0],
  ]) {
    if (p === 0) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return null;
    }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}
