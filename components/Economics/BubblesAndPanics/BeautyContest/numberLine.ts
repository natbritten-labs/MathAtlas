import { drawScreenText } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { LEVEL } from '../shared/colors';
import { TINY } from '@/components/Economics/EmergentEconomies/shared/sim';

/** Drawing helpers shared by the beauty-contest demos: a 0–100 number line and a level legend. */

export const P_OPTIONS = [
  { value: 0.5, label: '½' },
  { value: 2 / 3, label: '⅔' },
  { value: 0.9, label: '0.9' },
];

export const pLabel = (p: number) => (Math.abs(p - 2 / 3) < 1e-9 ? '⅔' : Math.abs(p - 0.5) < 1e-9 ? '½' : String(p));

export interface Line {
  x0: number;
  x1: number;
  y: number;
  /** guess 0–100 → screen x */
  sx: (v: number) => number;
}

export function numberLine(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number): Line {
  const sx = (v: number) => x0 + (v / 100) * (x1 - x0);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y + 0.5);
  ctx.lineTo(x1, y + 0.5);
  for (let v = 0; v <= 100; v += 10) {
    ctx.moveTo(sx(v) + 0.5, y);
    ctx.lineTo(sx(v) + 0.5, y + (v % 50 ? 3 : 6));
  }
  ctx.stroke();
  for (let v = 0; v <= 100; v += 10) drawScreenText(ctx, String(v), sx(v), y + 8, { color: ECON.muted, align: 'center', font: TINY });
  return { x0, x1, y, sx };
}

/** A vertical marker line with a label above it. */
export function marker(ctx: CanvasRenderingContext2D, line: Line, v: number, top: number, color: string, label: string, alpha = 1, dash: number[] = []) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  const x = line.sx(v);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x, top + 14);
  ctx.lineTo(x, line.y);
  ctx.stroke();
  ctx.setLineDash([]);
  drawScreenText(ctx, label, x, top, { color, align: 'center', font: TINY });
  ctx.globalAlpha = 1;
}

/** "Level 0 … 6" colour key along the top-left of the canvas. */
export function levelLegend(ctx: CanvasRenderingContext2D, x: number, y: number) {
  drawScreenText(ctx, 'reasoning level', x, y, { color: ECON.muted, font: TINY });
  for (let k = 0; k < LEVEL.length; k++) {
    const cx = x + 86 + k * 20;
    ctx.fillStyle = LEVEL[k];
    ctx.beginPath();
    ctx.arc(cx, y + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    drawScreenText(ctx, k === LEVEL.length - 1 ? `${k}+` : String(k), cx + 6, y + 1, { color: ECON.muted, font: TINY });
  }
}

export const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
