import { makeRng } from '@/lib/mechanics/numerics';
import { type Coexistence, coexistence, spinodalTemperature, vdwPressure } from '@/lib/thermo/van-der-waals';
import { INK, drawCurve, label, makePlot } from '../shared/canvas';
import { PHASE, PHASE_SOFT, fillPolygon } from './shared';

/** The pressure–volume plane of the van der Waals fluid, as drawn in two of the panels. */

type Plot = ReturnType<typeof makePlot>;

export const T_MIN = 0.8;
export const T_MAX = 1.2;
const V_MIN = 0.4;
export const V_MAX = 5;
const P_MAX = 1.8;

export const pvPlot = (w: number, h: number) => makePlot(w, h, [0.3, V_MAX], [-0.2, P_MAX], { left: 44, right: 12, top: 26, bottom: 38 });
export const V_TICKS = [1, 2, 3, 4, 5];
export const P_TICKS = [0, 0.5, 1, 1.5];

/** Liquid and gas in balance at many temperatures up to the critical one. */
const DOME: Coexistence[] = [0.4, 0.5, 0.58, 0.64, 0.68, 0.72, 0.75, 0.78, 0.8, 0.83, 0.86, 0.88, 0.9, 0.92, 0.94, 0.955, 0.97, 0.98, 0.987, 0.993, 0.997, 0.999, 0.9997]
  .map((t) => coexistence(t))
  .filter((c) => c !== null);
const DOME_LINE: [number, number][] = [...DOME.map((c): [number, number] => [c.liquid, c.p]), [1, 1], ...[...DOME].reverse().map((c): [number, number] => [c.gas, c.p])];
const SPINODAL_LINE: [number, number][] = Array.from({ length: 220 }, (_, i): [number, number] => {
  const v = 0.42 + i * 0.022;
  return [v, vdwPressure(v, spinodalTemperature(v))];
});

/** The dome under which two phases live together, and the spinodal inside it. */
export function drawDome(ctx: CanvasRenderingContext2D, plot: Plot, spinodal: boolean): void {
  fillPolygon(ctx, plot, DOME_LINE, 'rgba(45, 212, 191, 0.09)');
  drawCurve(ctx, plot, DOME_LINE, INK.exact, 1.5, [6, 4]);
  if (spinodal) drawCurve(ctx, plot, SPINODAL_LINE, INK.entropy, 1.25, [2, 3]);
  label(ctx, 'C', plot.x(1), plot.y(1) - 11, INK.text, 'center');
}

export function isotherm(t: number): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= 400; i++) {
    // Closer together where the curve is steep.
    const u = i / 400;
    const v = V_MIN + (V_MAX + 0.3 - V_MIN) * u * u;
    points.push([v, vdwPressure(v, t)]);
  }
  return points;
}

const DOTS = 340;
/** Where the dots of the cylinder sit, as fractions of the space of their phase. */
const SCATTER: [number, number][] = (() => {
  const rng = makeRng(9);
  return Array.from({ length: DOTS }, (): [number, number] => [rng.uniform(), rng.uniform()]);
})();

/** A cylinder with a piston, holding liquid below and gas above in the proportions of the lever rule. */
export function drawCylinder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  volume: number,
  gas: number,
  c: Coexistence | null,
): void {
  const unit = height / V_MAX;
  const full = volume * unit;
  const bottom = y + height;
  const liquidHeight = c ? (1 - gas) * c.liquid * unit : 0;
  const gasHeight = full - liquidHeight;
  // Dots in proportion to how much of the substance is in each phase.
  const inLiquid = c ? Math.round((1 - gas) * DOTS) : 0;
  const dots = (count: number, top: number, tall: number, colour: string) => {
    ctx.fillStyle = colour;
    for (let i = 0; i < count; i++) {
      const [u, v] = SCATTER[i];
      ctx.fillRect(x + 2 + u * (width - 5), top + 1 + v * Math.max(0, tall - 3), 2, 2);
    }
  };
  if (c && inLiquid > 0) {
    ctx.fillStyle = PHASE_SOFT.liquid;
    ctx.fillRect(x, bottom - liquidHeight, width, liquidHeight);
    dots(inLiquid, bottom - liquidHeight, liquidHeight, PHASE.liquid);
  }
  if (DOTS - inLiquid > 0) dots(DOTS - inLiquid, bottom - full, gasHeight, c ? PHASE.gas : INK.measured);
  if (c && gas > 0.001 && gas < 0.999) {
    ctx.strokeStyle = PHASE.liquid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, bottom - liquidHeight);
    ctx.lineTo(x + width, bottom - liquidHeight);
    ctx.stroke();
  }
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, bottom);
  ctx.lineTo(x + width, bottom);
  ctx.lineTo(x + width, y);
  ctx.stroke();
  ctx.fillStyle = INK.work;
  ctx.fillRect(x + 1, bottom - full - 8, width - 2, 8);
  ctx.fillRect(x + width / 2 - 3, y - 12, 6, Math.max(0, bottom - full - 8 - (y - 12)));
}
