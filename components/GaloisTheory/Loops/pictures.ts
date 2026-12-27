import type { Complex } from '@/lib/complex/arithmetic';
import { bead, cross, drawGrid, fade, INK, label, polyline, ring, ROOTS, SMALL, type P2, type View } from '../shared/kit';

/** The names of the axes in one corner, so that no loop has to cross them. */
const corner = (ctx: CanvasRenderingContext2D, v: View, text: string) => label(ctx, text, 8, v.h - 11, INK.dim, 'left', SMALL);

/** The plane of the number that moves: its way, its home and the places where two roots meet. */
export function drawPath(ctx: CanvasRenderingContext2D, v: View, { path, home, meetings, step = 1 }: { path: readonly Complex[]; home: Complex; meetings: readonly Complex[]; step?: number }) {
  drawGrid(ctx, v, { step, names: false });
  polyline(ctx, path.map((z) => [v.X(z.re), v.Y(z.im)] as P2), fade(INK.exact, 0.75), 2);
  for (const m of meetings) cross(ctx, v.X(m.re), v.Y(m.im));
  ring(ctx, v.X(home.re), v.Y(home.im), 12, INK.exact, 1.5);
  corner(ctx, v, 't: real part across, imaginary part up');
}
/** The roots, the rings where they began and the ways they came. */
export function drawRoots(ctx: CanvasRenderingContext2D, v: View, { roots, trails, start, step = 1 }: { roots: readonly Complex[]; trails?: readonly (readonly P2[])[]; start: readonly Complex[]; step?: number }) {
  drawGrid(ctx, v, { step, names: false });
  trails?.forEach((l, i) => polyline(ctx, l.map(([x, y]) => [v.X(x), v.Y(y)] as P2), fade(ROOTS[i], 0.6), 2));
  start.forEach((z, i) => ring(ctx, v.X(z.re), v.Y(z.im), 14, ROOTS[i]));
  roots.forEach((z, i) => bead(ctx, v.X(z.re), v.Y(z.im), i));
  corner(ctx, v, 'x: real part across, imaginary part up');
}
