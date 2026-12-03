import { drawAxes, drawLabel, drawPoint, drawSegment, makeView, type PlotBox, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { endowment, indifferenceC2, type Contract, type InsuranceMarket } from '@/lib/economics/lemons-and-signals/screening';
import { BAD_TYPE, GOOD_TYPE } from '../shared/colors';

/**
 * The insurance plane shared by the screening demos: wealth with no accident
 * across, wealth after an accident up, the endowment, the 45° certainty line
 * and each type’s fair-odds line. Wealth is in thousands of dollars.
 */

export const MARKET: InsuranceMarket = { wealth: 100, loss: 75, pHigh: 0.5, pLow: 0.15, shareHigh: 0.5 };

const PLANE_BOX: PlotBox = { xMin: 38, xMax: 106, yMin: 14, yMax: 96 };

/** Draw the plane in the pixel rectangle (x, y, w, h); returns the view, offset to that rectangle. */
export function drawPlane(
  ctx: CanvasRenderingContext2D,
  m: InsuranceMarket,
  rect: { x: number; y: number; w: number; h: number },
  { box = PLANE_BOX, fairLines = true }: { box?: PlotBox; fairLines?: boolean } = {}
): PlotView {
  const base = makeView(box, rect.w, rect.h);
  const view: PlotView = {
    ...base,
    sx: (x) => rect.x + base.sx(x),
    sy: (y) => rect.y + base.sy(y),
    wx: (px) => base.wx(px - rect.x),
    wy: (py) => base.wy(py - rect.y),
  };
  ctx.save();
  ctx.translate(rect.x, rect.y);
  drawAxes(ctx, base, { xLabel: 'wealth if no accident', yLabel: 'wealth after an accident', xStep: 10, yStep: 10 });
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  drawSegment(ctx, view, box.xMin, box.xMin, box.xMax, box.xMax, { color: 'rgba(226, 232, 240, 0.35)', dash: [2, 5] });
  drawLabel(ctx, view, 'full insurance', box.yMax - 4, box.yMax - 4, { color: ECON.muted, align: 'right', dx: -8, dy: 2, baseline: 'top', font: '10px ui-sans-serif, system-ui, sans-serif' });
  const e = endowment(m);
  if (fairLines) {
    for (const [p, color] of [
      [m.pHigh, BAD_TYPE],
      [m.pLow, GOOD_TYPE],
    ] as const) {
      // break-even contracts: (1 − p)(W − c1) = p(c2 − (W − L))
      const slope = -(1 - p) / p;
      drawSegment(ctx, view, e.c1, e.c2, box.xMin, e.c2 + slope * (box.xMin - e.c1), { color, width: 1, dash: [6, 5] });
    }
  }
  ctx.restore();
  drawPoint(ctx, view, e.c1, e.c2, { color: '#f8fafc', r: 4 });
  drawLabel(ctx, view, 'no insurance', e.c1, e.c2, { color: ECON.muted, align: 'right', dx: -8, dy: -4, font: '10px ui-sans-serif, system-ui, sans-serif' });
  return view;
}

/** An indifference curve through contract k for accident probability p. */
export function drawIndifference(ctx: CanvasRenderingContext2D, view: PlotView, p: number, k: Contract, color: string, width = 1.75) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 120; i++) {
    const c1 = view.xMin + ((view.xMax - view.xMin) * i) / 120;
    const c2 = indifferenceC2(p, k, c1);
    if (!Number.isFinite(c2) || c2 > view.yMax * 1.5) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(view.sx(c1), view.sy(c2));
    else ctx.moveTo(view.sx(c1), view.sy(c2));
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** Thousands of dollars: 62.5 → "$62.5k". */
export const kd = (v: number) => `$${(Math.round(v * 10) / 10).toLocaleString('en-US')}k`;
