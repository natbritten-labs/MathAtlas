'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import {
  clamp,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  drawSegment,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  BAKERY,
  averageProduct,
  diminishingReturnsStart,
  marginalProductRate,
  peakAverageProduct,
  peakTotalProduct,
  productionStage,
  totalProduct,
} from '@/lib/economics/firms-and-markets/production';
import { CHART_HEIGHT, PRODUCT, SMALL_FONT, econView, fillRect, num, useCanvasDrag } from '../shared/chart';

/**
 * Total, marginal and average product as smooth curves. Drag along the
 * total product curve: the slope of its tangent is the marginal product,
 * and the slope of the ray from the origin is the average product. The
 * right-hand chart shows both as curves, with the three stages of
 * production shaded behind them.
 */

const L_MAX = 10;
const STAGE_FILL = ['rgba(56, 189, 248, 0.07)', 'rgba(52, 211, 153, 0.08)', 'rgba(244, 63, 94, 0.08)'];

export function ProductCurves() {
  const [L, setL] = useState(3);
  const leftView = useRef<PlotView | null>(null);
  const rightView = useRef<PlotView | null>(null);

  const tp = totalProduct(BAKERY, L);
  const mp = marginalProductRate(BAKERY, L);
  const ap = averageProduct(BAKERY, L);
  const stage = productionStage(BAKERY, L);
  const s1 = peakAverageProduct(BAKERY);
  const s2 = peakTotalProduct(BAKERY);

  const shadeStages = (ctx: CanvasRenderingContext2D, view: PlotView) => {
    fillRect(ctx, view, 0, view.yMin, s1, view.yMax, STAGE_FILL[0]);
    fillRect(ctx, view, s1, view.yMin, s2, view.yMax, STAGE_FILL[1]);
    fillRect(ctx, view, s2, view.yMin, view.xMax, view.yMax, STAGE_FILL[2]);
  };

  const { canvasRef: leftRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: L_MAX, yMax: 150 }, { xLabel: 'bakers L', yLabel: 'loaves per day' });
      leftView.current = view;
      shadeStages(ctx, view);
      drawFunction(ctx, view, (x) => totalProduct(BAKERY, x), { from: 0, to: L_MAX, color: PRODUCT.total, width: 2.5 });
      // ray from the origin: slope = average product
      drawSegment(ctx, view, 0, 0, L * 1.25, ap * L * 1.25, { color: PRODUCT.average, width: 1.75, dash: [6, 4] });
      // tangent: slope = marginal product
      const h = 1.6;
      drawSegment(ctx, view, L - h, tp - mp * h, L + h, tp + mp * h, { color: PRODUCT.marginal, width: 2.25 });
      drawSegment(ctx, view, L, 0, L, tp, { color: 'rgba(226, 232, 240, 0.25)', dash: [3, 4], width: 1 });
      drawPoint(ctx, view, L, tp, { color: PRODUCT.total, r: 6 });
      drawLabel(ctx, view, 'TP', 9.3, totalProduct(BAKERY, 9.3), { color: PRODUCT.total, dx: 4, dy: -4 });
      drawScreenText(ctx, `tangent slope = marginal product ${num(mp)}`, 10, 8, { color: PRODUCT.marginal, font: SMALL_FONT });
      drawScreenText(ctx, `ray slope = average product ${num(ap)}`, 10, 24, { color: PRODUCT.average, font: SMALL_FONT });
      drawScreenText(ctx, 'drag along the curve', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [L, tp, mp, ap]
  );

  const { canvasRef: rightRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: L_MAX, yMax: 30, yMin: -14 }, { xLabel: 'bakers L', yLabel: 'loaves per baker' });
      rightView.current = view;
      shadeStages(ctx, view);
      drawScreenText(ctx, 'stage 1', view.sx(s1 / 2), height - 16, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawScreenText(ctx, 'stage 2', view.sx((s1 + s2) / 2), height - 16, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawScreenText(ctx, 'stage 3', view.sx((s2 + L_MAX) / 2), height - 16, { color: ECON.muted, align: 'center', font: SMALL_FONT });
      drawFunction(ctx, view, (x) => marginalProductRate(BAKERY, x), { from: 0, to: L_MAX, color: PRODUCT.marginal, width: 2.5 });
      drawFunction(ctx, view, (x) => averageProduct(BAKERY, x), { from: 0, to: L_MAX, color: PRODUCT.average, width: 2.5 });
      drawLabel(ctx, view, 'MP', 8.6, marginalProductRate(BAKERY, 8.6), { color: PRODUCT.marginal, dx: 6, dy: 0, baseline: 'middle' });
      drawLabel(ctx, view, 'AP', 9.4, averageProduct(BAKERY, 9.4), { color: PRODUCT.average, dx: 0, dy: -6 });
      // landmarks
      const d = diminishingReturnsStart(BAKERY);
      drawPoint(ctx, view, d, marginalProductRate(BAKERY, d), { color: PRODUCT.marginal, r: 3.5, hollow: true });
      drawPoint(ctx, view, s1, averageProduct(BAKERY, s1), { color: PRODUCT.average, r: 3.5, hollow: true });
      drawSegment(ctx, view, L, view.yMin, L, view.yMax, { color: 'rgba(226, 232, 240, 0.35)', width: 1 });
      drawPoint(ctx, view, L, mp, { color: PRODUCT.marginal, r: 5 });
      drawPoint(ctx, view, L, ap, { color: PRODUCT.average, r: 5 });
    },
    [L, mp, ap]
  );

  const leftDrag = useCanvasDrag((px) => leftView.current && setL(clamp(leftView.current.wx(px), 0.2, L_MAX)));
  const rightDrag = useCanvasDrag((px) => rightView.current && setL(clamp(rightView.current.wx(px), 0.2, L_MAX)));

  const message =
    L < diminishingReturnsStart(BAKERY)
      ? 'The curve is getting steeper: each baker adds more than the last (increasing marginal returns), so marginal product rises.'
      : stage === 1
        ? 'Past four bakers the curve still climbs but bends over: diminishing marginal returns have begun. Marginal product is falling, yet it is still above average product, so it pulls the average up.'
        : stage === 2
          ? 'Marginal product is now below average product, so every hire drags the average down, but total output still rises. This is where a bakery would actually operate.'
          : 'Past eight bakers the curve turns down: marginal product is negative and an extra baker reduces output.';

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={leftRef}
          className="block w-full cursor-ew-resize"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Total product curve with ${num(L)} bakers producing ${num(tp)} loaves, its tangent and the ray from the origin.`}
          {...leftDrag}
        />
        <canvas
          ref={rightRef}
          className="block w-full cursor-ew-resize border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Marginal and average product curves, with stage ${stage} of production highlighted.`}
          {...rightDrag}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(tp)} label="total product" />
          <DemoStat value={num(mp)} label="marginal product (tangent slope)" alarming={mp < 0} />
          <DemoStat value={num(ap)} label="average product (ray slope)" tone="amber" />
          <DemoStat value={`stage ${stage}`} label="stage of production" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="Bakers" value={L} displayValue={num(L, 2)} min={0.2} max={L_MAX} step={0.05} onValueChange={setL} />
        <DemoNote>
          Treating labour as continuous (think of hours worked) turns the bars of the first demo into smooth curves. MP
          peaks at L = 4, crosses AP at its peak at L = 6, and reaches zero at L = 8, where total product is largest.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
