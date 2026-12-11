'use client';

import type { SweepRaster } from '@/lib/kakeya/needle';
import type { View } from '../shared/canvas';

/**
 * Draw a sweep raster's covered cells onto a canvas through a view. The cells are painted into a
 * small offscreen bitmap (one pixel per cell) and scaled up without smoothing.
 */
export function drawRaster(ctx: CanvasRenderingContext2D, view: View, raster: SweepRaster, rgba: [number, number, number, number]) {
  const n = raster.n;
  const off = document.createElement('canvas');
  off.width = n;
  off.height = n;
  const octx = off.getContext('2d');
  if (!octx) return;
  const img = octx.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (!raster.cells[j * n + i]) continue;
      // Row j counts up from the bottom of the box; image rows count down.
      const k = ((n - 1 - j) * n + i) * 4;
      img.data[k] = rgba[0];
      img.data[k + 1] = rgba[1];
      img.data[k + 2] = rgba[2];
      img.data[k + 3] = rgba[3];
    }
  }
  octx.putImageData(img, 0, 0);
  const x = view.x(raster.x0);
  const y = view.y(raster.y0 + raster.size);
  const s = raster.size * view.scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, x, y, s, s);
  ctx.restore();
}
