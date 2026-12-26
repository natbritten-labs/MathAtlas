/**
 * Where a function on a grid passes a level: pieces of line from `[x, y]` to `[x, y]`, four numbers each, in cells, with the first cell's centre at 0.5.
 * Cells beside a missing value (NaN) are left out.
 */
export function contour(value: ArrayLike<number>, nx: number, ny: number, level: number): number[] {
  const out: number[] = [];
  const cut = (a: number, b: number) => (level - a) / (b - a);
  for (let y = 0; y < ny - 1; y++)
    for (let x = 0; x < nx - 1; x++) {
      const i = y * nx + x;
      const [a, b, c, d] = [value[i], value[i + 1], value[i + nx + 1], value[i + nx]];
      if (Number.isNaN(a + b + c + d)) continue;
      const on: number[] = [];
      if (a > level !== b > level) on.push(x + cut(a, b), y);
      if (b > level !== c > level) on.push(x + 1, y + cut(b, c));
      if (c > level !== d > level) on.push(x + cut(d, c), y + 1);
      if (d > level !== a > level) on.push(x, y + cut(a, d));
      // Four crossings are a saddle: the value in the middle tells which corners belong together.
      const turned = on.length === 8 && (a + b + c + d) / 4 > level === a > level;
      const order = turned ? [0, 1, 2, 3] : [0, 3, 1, 2];
      if (on.length === 4) out.push(on[0] + 0.5, on[1] + 0.5, on[2] + 0.5, on[3] + 0.5);
      else if (on.length === 8) for (const k of order) out.push(on[2 * k] + 0.5, on[2 * k + 1] + 0.5);
    }
  return out;
}
/** Draws such pieces, one cell `sx` by `sy` pixels, from the corner `ox, oy`. */
export function drawContour(ctx: CanvasRenderingContext2D, pieces: readonly number[], ox: number, oy: number, sx: number, sy: number): void {
  ctx.beginPath();
  for (let k = 0; k < pieces.length; k += 4) {
    ctx.moveTo(ox + pieces[k] * sx, oy + pieces[k + 1] * sy);
    ctx.lineTo(ox + pieces[k + 2] * sx, oy + pieces[k + 3] * sy);
  }
  ctx.stroke();
}
