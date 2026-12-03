import { wellEnergy } from '@/lib/thermo/demon';
import { INK, disc, makePlot } from '../shared/canvas';
import { line } from '../Gas/shared';

/** The double well and its beads, as drawn in the erasure demos. */

const LOW = -22;
const HIGH = 9;

export const wellPlot = (w: number, h: number) => makePlot(w, h, [-1.75, 1.75], [LOW, HIGH], { left: 10, right: 10, top: 26, bottom: 34 });

/** The beads, coloured by the well each began in, stacked a little above the curve so that the crowd can be seen. */
export function drawWell(
  ctx: CanvasRenderingContext2D,
  plot: ReturnType<typeof wellPlot>,
  barrier: number,
  tilt: number,
  x: ArrayLike<number>,
  startedRight: ArrayLike<number | boolean>,
  beads: number,
): void {
  const bottom = plot.top + plot.height;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top - 20, plot.width, plot.height + 20);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(plot.left, bottom);
  for (let i = 0; i <= 160; i++) {
    const at = -1.75 + (3.5 * i) / 160;
    ctx.lineTo(plot.x(at), plot.y(wellEnergy(at, barrier, tilt)));
  }
  ctx.lineTo(plot.left + plot.width, bottom);
  ctx.closePath();
  ctx.fillStyle = INK.panel;
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const at = -1.75 + (3.5 * i) / 160;
    ctx.lineTo(plot.x(at), plot.y(wellEnergy(at, barrier, tilt)));
  }
  ctx.strokeStyle = INK.free;
  ctx.lineWidth = 2;
  ctx.stroke();
  line(ctx, plot.x(0), plot.top - 10, plot.x(0), bottom, INK.grid, 1, [4, 4]);
  for (let i = 0; i < Math.min(beads, x.length); i++) {
    const y = plot.y(wellEnergy(x[i], barrier, tilt)) - 5 - ((i * 37) % 23);
    disc(ctx, plot.x(x[i]), y, 3, startedRight[i] ? INK.other : INK.measured);
  }
  ctx.restore();
}
