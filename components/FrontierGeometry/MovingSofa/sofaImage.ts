import type { SofaShape } from '@/lib/frontier-geometry/sofa';

export interface SofaImage {
  canvas: HTMLCanvasElement;
  /** Sofa coordinates of the image's top-left pixel corner. */
  xMin: number;
  yMax: number;
  /** Pixels per unit. */
  res: number;
}

/** Rasterise a carved sofa once, so animations can just draw it under a transform. */
export function renderSofa(shape: SofaShape, fill: string, res = 220): SofaImage {
  let xMin = Infinity;
  let xMax = -Infinity;
  for (const p of shape.outer) {
    xMin = Math.min(xMin, p.x);
    xMax = Math.max(xMax, p.x);
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil((xMax - xMin) * res));
  canvas.height = Math.max(1, Math.ceil((shape.yMax - shape.yMin) * res));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = fill;
  const dy = (shape.yMax - shape.yMin) / shape.rows.length;
  for (const row of shape.rows) {
    const top = (shape.yMax - (row.y + dy / 2)) * res;
    for (const [a, b] of row.intervals) {
      ctx.fillRect((a - xMin) * res, Math.floor(top), (b - a) * res, Math.ceil(dy * res) + 1);
    }
  }
  return { canvas, xMin, yMax: shape.yMax, res };
}

/**
 * Draw the sofa image so that a sofa-frame point p lands at screen point
 * `toScreen(p)`, where toScreen is the affine map given by its matrix
 * [a, b, c, d, e, f] (x' = a·x + c·y + e, y' = b·x + d·y + f).
 */
export function drawSofa(
  ctx: CanvasRenderingContext2D,
  image: SofaImage,
  sofaToScreen: DOMMatrix,
  alpha = 1
) {
  const imageToSofa = new DOMMatrix([1 / image.res, 0, 0, -1 / image.res, image.xMin, image.yMax]);
  const m = ctx.getTransform().multiply(sofaToScreen).multiply(imageToSofa);
  ctx.save();
  ctx.setTransform(m);
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image.canvas, 0, 0);
  ctx.restore();
}
