import type { Frame } from './Plane';

/**
 * Inks the set f = 0 by looking for changes of sign on a fine grid of pixels. It is for curves that change
 * on every frame; curves whose shape is being counted go through the exact tracer instead.
 */
export function inkLevel(ctx: CanvasRenderingContext2D, f: Frame, fn: (x: number, y: number) => number, colour: string, { width = 2.4, alpha = 1, cell = 4, dash = [] as number[] } = {}) {
  const [nx, ny] = [Math.ceil(f.width / cell), Math.ceil(f.height / cell)];
  let row = new Float64Array(nx + 1);
  let next = new Float64Array(nx + 1);
  const fill = (r: Float64Array, j: number) => {
    const y = f.yInv(j * cell + 0.013);
    for (let i = 0; i <= nx; i++) r[i] = fn(f.xInv(i * cell + 0.017), y);
  };
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  fill(row, 0);
  for (let j = 0; j < ny; j++) {
    fill(next, j + 1);
    for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [row[i], row[i + 1], next[i + 1], next[i]];
      const cuts: [number, number][] = [];
      if (a < 0 !== b < 0) cuts.push([(i + a / (a - b)) * cell, j * cell]);
      if (b < 0 !== c < 0) cuts.push([(i + 1) * cell, (j + b / (b - c)) * cell]);
      if (c < 0 !== d < 0) cuts.push([(i + d / (d - c)) * cell, (j + 1) * cell]);
      if (d < 0 !== a < 0) cuts.push([i * cell, (j + a / (a - d)) * cell]);
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        ctx.moveTo(...cuts[k]);
        ctx.lineTo(...cuts[k + 1]);
      }
    }
    [row, next] = [next, row];
  }
  ctx.stroke();
  ctx.restore();
}
