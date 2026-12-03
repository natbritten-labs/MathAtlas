import { INK, drawScreenText, type PlotView } from '@/components/Calculus/shared/plot';
import { niceStep } from '@/lib/calculus/numeric';

const ANGLE_LABELS = ['0', 'π/6', 'π/3', 'π/2', '2π/3', '5π/6', 'π', '7π/6', '4π/3', '3π/2', '5π/3', '11π/6'];

/**
 * A polar grid about the origin of `view`: circles at nice radii up to `maxR`
 * (labelled along the positive x-axis) and rays every π/6, labelled near the
 * edge of the canvas, the quarter turns drawn a little stronger.
 */
export function drawPolarGrid(ctx: CanvasRenderingContext2D, view: PlotView, maxR: number) {
  const { width, height } = view;
  const ox = view.sx(0);
  const oy = view.sy(0);
  const far = Math.hypot(width, height);
  const step = niceStep(maxR, 4);
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.grid;
  ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = INK.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  for (let r = step; r * view.scaleX < far; r += step) {
    ctx.beginPath();
    ctx.arc(ox, oy, r * view.scaleX, 0, 2 * Math.PI);
    ctx.stroke();
    if (r <= maxR) ctx.fillText(String(Number(r.toPrecision(3))), ox + r * view.scaleX + 2, oy - 2);
  }
  const lr = Math.min(width, height) / 2 - 14;
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    ctx.strokeStyle = j % 3 === 0 ? INK.gridStrong : INK.grid;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + far * Math.cos(a), oy - far * Math.sin(a));
    ctx.stroke();
    drawScreenText(ctx, ANGLE_LABELS[j], ox + lr * Math.cos(a), oy - lr * Math.sin(a), {
      color: INK.muted,
      align: 'center',
      baseline: 'middle',
      font: '10px ui-sans-serif, system-ui, sans-serif',
    });
  }
}
