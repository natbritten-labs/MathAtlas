'use client';

import { heat } from '../shared/canvas';

/**
 * Draw a grid of non-negative values (row 0 at the top) as a heat image into the pixel box
 * (x, y, w, h). Zero cells stay transparent so the dark background shows; other cells take
 * heat(value / max), or heat(scale(value)) when a scale is given.
 */
export function drawHeatGrid(
  ctx: CanvasRenderingContext2D,
  grid: { w: number; h: number; values: ArrayLike<number> },
  box: { x: number; y: number; w: number; h: number },
  max: number,
  scale?: (v: number) => number
) {
  if (grid.w < 1 || grid.h < 1 || typeof document === 'undefined') return;
  const off = document.createElement('canvas');
  off.width = grid.w;
  off.height = grid.h;
  const octx = off.getContext('2d');
  if (!octx) return;
  const img = octx.createImageData(grid.w, grid.h);
  const cache = new Map<number, [number, number, number]>();
  const m = max > 0 && Number.isFinite(max) ? max : 1;
  for (let i = 0; i < grid.w * grid.h; i++) {
    const v = grid.values[i];
    if (!(v > 0)) continue;
    const t = Math.max(0, Math.min(1, scale ? scale(v) : v / m));
    const key = Math.round(t * 255);
    let c = cache.get(key);
    if (!c) {
      const s = heat(key / 255).match(/\d+/g) ?? ['0', '0', '0'];
      c = [Number(s[0]), Number(s[1]), Number(s[2])];
      cache.set(key, c);
    }
    img.data[4 * i] = c[0];
    img.data[4 * i + 1] = c[1];
    img.data[4 * i + 2] = c[2];
    img.data[4 * i + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = grid.w < box.w / 2;
  ctx.drawImage(off, box.x, box.y, box.w, box.h);
  ctx.restore();
}

/** A horizontal colour bar for the heat scale, with end labels. */
export function drawHeatBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  for (let i = 0; i < w; i++) {
    ctx.fillStyle = heat(i / Math.max(1, w - 1));
    ctx.fillRect(x + i, y, 1.5, h);
  }
}
