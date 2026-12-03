/**
 * Canvas helpers for the Loss Landscapes lesson demos.
 *
 * All coordinates here are world-space (the loss surface domain) — the
 * caller supplies a transform. Helpers know nothing about loss-surface
 * semantics; they just draw.
 */

import type { LossSurface, Vec2 } from './loss-surfaces';

export interface Viewport {
  width: number;
  height: number;
  /** [xMin, xMax, yMin, yMax] in world space */
  bounds: [number, number, number, number];
}

export function worldToScreen(view: Viewport, x: number, y: number): [number, number] {
  const [xMin, xMax, yMin, yMax] = view.bounds;
  const sx = ((x - xMin) / (xMax - xMin)) * view.width;
  // Y axis flips: world Y up, screen Y down
  const sy = ((yMax - y) / (yMax - yMin)) * view.height;
  return [sx, sy];
}

export function screenToWorld(view: Viewport, sx: number, sy: number): Vec2 {
  const [xMin, xMax, yMin, yMax] = view.bounds;
  const x = xMin + (sx / view.width) * (xMax - xMin);
  const y = yMax - (sy / view.height) * (yMax - yMin);
  return [x, y];
}

/**
 * Fill the canvas with a heatmap of f(x, y), with low values dark and
 * high values bright. We use log scaling so deep valleys remain readable
 * even when the surface has a huge dynamic range (e.g. Rosenbrock).
 */
export function drawHeatmap(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  surface: LossSurface,
  step = 2
): void {
  const w = view.width;
  const h = view.height;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  // Sample once on a coarse grid to find min/max for normalization
  let lo = Infinity;
  let hi = -Infinity;
  const sampleStride = 8;
  for (let py = 0; py < h; py += sampleStride) {
    for (let px = 0; px < w; px += sampleStride) {
      const [x, y] = screenToWorld(view, px, py);
      const v = surface.value(x, y);
      if (Number.isFinite(v)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
  }
  const span = Math.max(1e-6, hi - lo);

  for (let py = 0; py < h; py += step) {
    for (let px = 0; px < w; px += step) {
      const [x, y] = screenToWorld(view, px, py);
      const v = surface.value(x, y);
      // log compress, then map to a perceptual ramp (deep blue → green → yellow)
      const t = Math.min(1, Math.max(0, Math.log1p(((v - lo) / span) * 6) / Math.log1p(6)));
      const r = Math.floor(20 + 90 * t);
      const g = Math.floor(40 + 180 * t);
      const b = Math.floor(80 + 60 * (1 - t));
      for (let dy = 0; dy < step && py + dy < h; dy++) {
        for (let dx = 0; dx < step && px + dx < w; dx++) {
          const idx = ((py + dy) * w + (px + dx)) * 4;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function drawTrail(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  trail: Vec2[],
  color: string,
  lineWidth = 2
): void {
  if (trail.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const [sx0, sy0] = worldToScreen(view, trail[0][0], trail[0][1]);
  ctx.moveTo(sx0, sy0);
  for (let i = 1; i < trail.length; i++) {
    const [sx, sy] = worldToScreen(view, trail[i][0], trail[i][1]);
    ctx.lineTo(sx, sy);
  }
  ctx.stroke();
}

export function drawPoint(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  p: Vec2,
  options: { color: string; radius?: number; ring?: string } = { color: '#fff' }
): void {
  const [sx, sy] = worldToScreen(view, p[0], p[1]);
  if (options.ring) {
    ctx.strokeStyle = options.ring;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, (options.radius ?? 6) + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = options.color;
  ctx.beginPath();
  ctx.arc(sx, sy, options.radius ?? 6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMinimum(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  p: Vec2 | null
): void {
  if (!p) return;
  const [sx, sy] = worldToScreen(view, p[0], p[1]);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // crosshair
  ctx.beginPath();
  ctx.moveTo(sx - 5, sy);
  ctx.lineTo(sx + 5, sy);
  ctx.moveTo(sx, sy - 5);
  ctx.lineTo(sx, sy + 5);
  ctx.stroke();
}
