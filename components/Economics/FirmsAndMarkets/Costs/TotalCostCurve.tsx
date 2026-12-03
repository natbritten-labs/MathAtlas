'use client';

import React, { useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clamp, drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, shadeArea, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  BAKERY_COST,
  averageTotalCost,
  averageVariableCost,
  marginalCost,
  minAverageTotalCost,
  minAverageVariableCost,
  totalCost,
  variableCost,
  type CubicCost,
} from '@/lib/economics/firms-and-markets/costs';
import { SMALL_FONT, econView, money, num, useCanvasDrag } from '../shared/chart';

/**
 * The total cost curve, stacked as fixed cost (a flat band you pay even at
 * zero output) plus variable cost. Drag along the curve: the slope of the
 * tangent is marginal cost, the slope of the ray from the origin is average
 * total cost, and the slope of the ray from the fixed-cost intercept is
 * average variable cost. Where a ray just grazes the curve, that average
 * is at its minimum and equals marginal cost.
 */

const Q_MAX = 11.5;
const HEIGHT = 380;
const FIXED_FILL = 'rgba(148, 163, 184, 0.22)';
const VARIABLE_FILL = 'rgba(45, 212, 191, 0.14)';

export function TotalCostCurve() {
  const [q, setQ] = useState(5);
  const [fixed, setFixed] = useState(BAKERY_COST.fixed);
  const [showAtc, setShowAtc] = useState(true);
  const [showAvc, setShowAvc] = useState(false);
  const viewRef = useRef<PlotView | null>(null);

  const k: CubicCost = { ...BAKERY_COST, fixed };
  const tc = totalCost(k, q);
  const mc = marginalCost(k, q);
  const atc = averageTotalCost(k, q);
  const avc = averageVariableCost(k, q);
  const best = minAverageTotalCost(k);
  const bestAvc = minAverageVariableCost(k);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 1000 }, { xLabel: 'trays of bread per day q', yLabel: 'dollars per day' });
      viewRef.current = view;
      shadeArea(ctx, view, () => fixed, 0, Q_MAX, { positive: FIXED_FILL });
      shadeArea(ctx, view, (x) => totalCost(k, x), 0, Q_MAX, { positive: VARIABLE_FILL, base: () => fixed });
      drawLabel(ctx, view, 'fixed cost', Q_MAX * 0.97, fixed / 2, { color: ECON.muted, align: 'right', baseline: 'middle', dx: 0, dy: 0, font: SMALL_FONT });
      drawFunction(ctx, view, (x) => variableCost(k, x), { from: 0, to: Q_MAX, color: 'rgba(45, 212, 191, 0.6)', width: 1.5, dash: [5, 4] });
      drawLabel(ctx, view, 'VC', 10.6, variableCost(k, 10.6), { color: ECON.marginalCost, dx: 6, dy: 4, baseline: 'top' });
      drawFunction(ctx, view, (x) => totalCost(k, x), { from: 0, to: Q_MAX, color: ECON.text, width: 2.75 });
      drawLabel(ctx, view, 'TC', 10.4, totalCost(k, 10.4), { color: ECON.text, dx: -8, dy: -4, align: 'right' });
      if (showAtc) {
        drawSegment(ctx, view, 0, 0, Q_MAX, atc * Q_MAX, { color: ECON.averageCost, width: 1.75, dash: [7, 4] });
      }
      if (showAvc) {
        drawSegment(ctx, view, 0, fixed, Q_MAX, fixed + avc * Q_MAX, { color: '#86efac', width: 1.5, dash: [2, 4] });
      }
      const h = 1.4;
      drawSegment(ctx, view, q - h, tc - mc * h, q + h, tc + mc * h, { color: ECON.marginalCost, width: 2.5 });
      drawSegment(ctx, view, q, 0, q, tc, { color: 'rgba(226, 232, 240, 0.25)', dash: [3, 4], width: 1 });
      drawPoint(ctx, view, q, tc, { color: ECON.text, r: 6 });
      drawScreenText(ctx, `tangent slope = marginal cost ${money(mc, true)} per tray`, 10, 8, { color: ECON.marginalCost, font: SMALL_FONT });
      if (showAtc) drawScreenText(ctx, `ray from origin: slope = average total cost ${money(atc, true)}`, 10, 24, { color: ECON.averageCost, font: SMALL_FONT });
      if (showAvc) drawScreenText(ctx, `ray from fixed cost: slope = average variable cost ${money(avc, true)}`, 10, 40, { color: '#86efac', font: SMALL_FONT });
      drawScreenText(ctx, 'drag along the curve', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [q, fixed, showAtc, showAvc]
  );

  const drag = useCanvasDrag((px) => viewRef.current && setQ(clamp(viewRef.current.wx(px), 0.3, Q_MAX)));

  const nearBest = Math.abs(q - best.q) < 0.15;
  const nearAvc = Math.abs(q - bestAvc.q) < 0.15;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Total cost curve with fixed cost ${money(fixed)}. At ${num(q, 2)} trays total cost is ${money(tc)}.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={money(tc)} label="total cost" />
          <DemoStat value={money(fixed)} label="fixed cost" />
          <DemoStat value={money(tc - fixed)} label="variable cost" />
          <DemoStat value={money(mc, true)} label="marginal cost per tray" tone="teal" />
          <DemoStat value={money(atc, true)} label="average total cost per tray" tone="emerald" />
        </div>
        <DemoCallout>
          {nearBest ? (
            <>
              The ray from the origin just grazes the curve here, so it has the same slope as the tangent: average total
              cost equals marginal cost, and both are {money(best.cost, true)}. No other output has a lower cost per tray.
            </>
          ) : nearAvc && showAvc ? (
            <>The ray from the fixed-cost intercept grazes the curve: average variable cost is at its lowest, {money(bestAvc.cost, true)}, and equals marginal cost.</>
          ) : q < best.q ? (
            <>
              The tangent is flatter than the ray, so the next tray costs less than the average so far ({money(mc, true)}{' '}
              against {money(atc, true)}) and making it pulls the average down.
            </>
          ) : (
            <>
              The tangent is now steeper than the ray: the next tray costs {money(mc, true)}, more than the average of{' '}
              {money(atc, true)}, so it pulls the average up.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Trays per day" value={q} displayValue={num(q, 2)} min={0.3} max={Q_MAX} step={0.05} onValueChange={setQ} />
          <LabeledSlider label="Fixed cost (rent, ovens, insurance)" value={fixed} displayValue={money(fixed)} min={0} max={500} step={4} onValueChange={setFixed} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showAtc} onPressedChange={setShowAtc} tone="emerald">
            Ray for average total cost
          </ToggleButton>
          <ToggleButton pressed={showAvc} onPressedChange={setShowAvc} tone="emerald">
            Ray for average variable cost
          </ToggleButton>
        </div>
        <DemoNote>
          TC(q) = F + 60q − 12q² + q³. Raising the fixed cost lifts the whole curve without changing its slope anywhere, so
          marginal cost is untouched; only the averages move.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
