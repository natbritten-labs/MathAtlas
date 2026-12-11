'use client';

/**
 * Layout and drawing for points of 𝔽_q² and 𝔽_q³ on a canvas. The plane is one q × q grid with
 * (0, 0) at the bottom left; 𝔽_q³ is drawn as its q horizontal layers z = 0, 1, …, q − 1 side by side.
 */
import { decode, encode } from '@/lib/kakeya/finite-field';
import { INK, label } from '../shared/canvas';

export interface FieldLayout {
  q: number;
  n: number;
  /** Pixel centre of each point index. */
  centre: (p: number) => [number, number];
  /** Spacing between neighbouring points, in pixels. */
  step: number;
  /** The point under a pixel, or −1. */
  hit: (x: number, y: number) => number;
  /** Top-left corners of the layers (one for the plane). */
  layers: { x: number; y: number; size: number; z: number }[];
}

export function fieldLayout(width: number, height: number, q: number, n: number): FieldLayout {
  const count = n === 2 ? 1 : q;
  const gap = 14;
  const labelH = n === 3 ? 16 : 0;
  // Choose the number of columns that gives the largest layers.
  let best = { cols: 1, size: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const size = Math.min((width - gap * (cols + 1)) / cols, (height - gap * (rows + 1) - labelH * rows) / rows);
    if (size > best.size) best = { cols, size };
  }
  const size = Math.max(20, best.size);
  const cols = best.cols;
  const rows = Math.ceil(count / cols);
  const totalW = cols * size + (cols - 1) * gap;
  const totalH = rows * (size + labelH) + (rows - 1) * gap;
  const x0 = (width - totalW) / 2;
  const y0 = (height - totalH) / 2;
  const layers = Array.from({ length: count }, (_, z) => ({
    x: x0 + (z % cols) * (size + gap),
    y: y0 + Math.floor(z / cols) * (size + gap + labelH) + labelH,
    size,
    z,
  }));
  const step = size / q;
  const centre = (p: number): [number, number] => {
    const c = decode(p, q, n);
    const L = layers[n === 3 ? c[2] : 0];
    return [L.x + (c[0] + 0.5) * step, L.y + L.size - (c[1] + 0.5) * step];
  };
  const hit = (x: number, y: number): number => {
    for (const L of layers) {
      if (x < L.x || x > L.x + L.size || y < L.y || y > L.y + L.size) continue;
      const i = Math.min(q - 1, Math.max(0, Math.floor((x - L.x) / step)));
      const j = Math.min(q - 1, Math.max(0, Math.floor((L.y + L.size - y) / step)));
      return encode(n === 3 ? [i, j, L.z] : [i, j], q);
    }
    return -1;
  };
  return { q, n, centre, step, hit, layers };
}

/** Faint frames and, for 𝔽_q³, layer labels. */
export function drawLayers(ctx: CanvasRenderingContext2D, L: FieldLayout) {
  ctx.save();
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  for (const layer of L.layers) {
    ctx.strokeRect(layer.x, layer.y, layer.size, layer.size);
    if (L.n === 3) label(ctx, `z = ${layer.z}`, layer.x + layer.size / 2, layer.y - 9, INK.dim, 'center');
  }
  ctx.restore();
}
