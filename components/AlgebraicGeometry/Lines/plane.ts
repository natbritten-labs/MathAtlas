import type { LineId } from '@/lib/algebraic-geometry/cubicSurface';
import { linesMeet } from '@/lib/algebraic-geometry/cubicSurface';
import { conicThrough, conicPath } from '@/lib/algebraic-geometry/conics';
import { INK, polyline } from '../shared/kit';
import { throughLine, type Frame } from '../shared/Plane';
import { family } from './shared';

/** The plane picture behind the 27 lines: lines through two points, conics through five. */
export function drawSix(ctx: CanvasRenderingContext2D, f: Frame, pts: readonly (readonly [number, number])[], show: (id: LineId) => boolean, chosen: LineId | null) {
  const style = (id: LineId): [string, number, number] => {
    if (id === chosen) return ['#ffffff', 3.2, 1];
    if (!chosen) return [family(id).hex, 1.4, 0.75];
    return linesMeet(id, chosen) ? [family(id).hex, 2, 1] : [family(id).hex, 1, 0.13];
  };
  for (let i = 0; i < 6; i++) {
    for (let j = i + 1; j < 6; j++) {
      const id: LineId = `c${i + 1}${j + 1}`;
      if (!show(id)) continue;
      const [colour, w, alpha] = style(id);
      ctx.globalAlpha = alpha;
      throughLine(ctx, f, pts[i], pts[j], colour, w);
    }
    const id: LineId = `b${i + 1}`;
    if (!show(id)) continue;
    const q = conicThrough(pts.filter((_, k) => k !== i));
    if (!q) continue;
    const [colour, w, alpha] = style(id);
    ctx.globalAlpha = alpha;
    for (const path of conicPath(q, f.view)) polyline(ctx, path.map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), colour, w);
  }
  ctx.globalAlpha = 1;
  if (chosen?.[0] === 'a') {
    const p = pts[Number(chosen[1]) - 1];
    ctx.strokeStyle = INK.text;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(f.x(p[0]), f.y(p[1]), 16, 0, 7);
    ctx.stroke();
  }
}
