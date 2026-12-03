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
import { clamp, drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  BAKERY_COST,
  averageFixedCost,
  averageTotalCost,
  averageVariableCost,
  marginalCost,
  minAverageTotalCost,
  minAverageVariableCost,
  minMarginalCost,
  type CubicCost,
} from '@/lib/economics/firms-and-markets/costs';
import { SMALL_FONT, drawLegend, econView, money, num, useCanvasDrag } from '../shared/chart';

/**
 * The four per-unit cost curves on one chart. Average fixed cost falls
 * for ever as the rent is spread over more trays; average variable cost
 * and average total cost are U-shaped, and the vertical gap between them
 * is average fixed cost. Marginal cost cuts through both U's at their
 * lowest points, because a marginal below an average pulls it down and a
 * marginal above it pulls it up.
 */

const Q_MAX = 11.5;
const HEIGHT = 380;
const AVC_COLOR = '#86efac';
const AFC_COLOR = 'rgba(148, 163, 184, 0.85)';

export function PerUnitCurves() {
  const [q, setQ] = useState(5);
  const [fixed, setFixed] = useState(BAKERY_COST.fixed);
  const [show, setShow] = useState({ afc: true, avc: true, atc: true, mc: true });
  const viewRef = useRef<PlotView | null>(null);

  const k: CubicCost = { ...BAKERY_COST, fixed };
  const mc = marginalCost(k, q);
  const afc = averageFixedCost(k, q);
  const avc = averageVariableCost(k, q);
  const atc = averageTotalCost(k, q);
  const minAtc = minAverageTotalCost(k);
  const minAvc = minAverageVariableCost(k);
  const minMc = minMarginalCost(k);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: 140 }, { xLabel: 'trays per day q', yLabel: 'dollars per tray' });
      viewRef.current = view;
      if (show.afc) drawFunction(ctx, view, (x) => averageFixedCost(k, x), { from: 0.2, to: Q_MAX, color: AFC_COLOR, width: 1.75, dash: [6, 4] });
      if (show.avc) drawFunction(ctx, view, (x) => averageVariableCost(k, x), { from: 0, to: Q_MAX, color: AVC_COLOR, width: 2.25 });
      if (show.atc) drawFunction(ctx, view, (x) => averageTotalCost(k, x), { from: 0.2, to: Q_MAX, color: ECON.averageCost, width: 2.75 });
      if (show.mc) drawFunction(ctx, view, (x) => marginalCost(k, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2.75 });

      // the current output: a vertical rule, a dot on each curve, and the AFC gap between ATC and AVC
      drawSegment(ctx, view, q, 0, q, view.yMax, { color: 'rgba(226, 232, 240, 0.25)', width: 1 });
      if (show.atc && show.avc) {
        drawSegment(ctx, view, q, avc, q, atc, { color: AFC_COLOR, width: 3 });
        drawLabel(ctx, view, `AFC ${money(afc)}`, q, (atc + avc) / 2, { color: AFC_COLOR, dx: 8, dy: 0, baseline: 'middle', font: SMALL_FONT });
      }
      if (show.afc) drawPoint(ctx, view, q, afc, { color: AFC_COLOR, r: 4 });
      if (show.avc) drawPoint(ctx, view, q, avc, { color: AVC_COLOR, r: 4.5 });
      if (show.atc) drawPoint(ctx, view, q, atc, { color: ECON.averageCost, r: 5 });
      if (show.mc) drawPoint(ctx, view, q, mc, { color: ECON.marginalCost, r: 5 });

      // the crossings at the minimums
      if (show.mc && show.avc) {
        drawPoint(ctx, view, minAvc.q, minAvc.cost, { color: AVC_COLOR, r: 6, hollow: true });
        drawLabel(ctx, view, `min AVC ${money(minAvc.cost)}`, minAvc.q, minAvc.cost, { color: AVC_COLOR, dx: 0, dy: 10, align: 'center', baseline: 'top', font: SMALL_FONT });
      }
      if (show.mc && show.atc) {
        drawPoint(ctx, view, minAtc.q, minAtc.cost, { color: ECON.averageCost, r: 6, hollow: true });
        drawLabel(ctx, view, `min ATC ${money(minAtc.cost)}`, minAtc.q, minAtc.cost, { color: ECON.averageCost, dx: 10, dy: 8, baseline: 'top', font: SMALL_FONT });
      }
      drawLegend(ctx, width, [
        ...(show.mc ? [['MC', ECON.marginalCost] as [string, string]] : []),
        ...(show.atc ? [['ATC', ECON.averageCost] as [string, string]] : []),
        ...(show.avc ? [['AVC', AVC_COLOR] as [string, string]] : []),
        ...(show.afc ? [['AFC', AFC_COLOR] as [string, string]] : []),
      ]);
      drawScreenText(ctx, 'drag to move along the output axis', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [q, fixed, show]
  );

  const drag = useCanvasDrag((px) => viewRef.current && setQ(clamp(viewRef.current.wx(px), 0.3, Q_MAX)));
  const toggle = (key: keyof typeof show) => (pressed: boolean) => setShow((s) => ({ ...s, [key]: pressed }));

  let message: React.ReactNode;
  if (Math.abs(q - minAtc.q) < 0.15) {
    message = <>Marginal cost crosses average total cost at its very bottom: {money(minAtc.cost, true)} a tray at {num(minAtc.q, 2)} trays. This is the firm’s efficient scale.</>;
  } else if (Math.abs(q - minAvc.q) < 0.15) {
    message = <>Marginal cost crosses average variable cost at its lowest point, {money(minAvc.cost, true)} at {num(minAvc.q, 2)} trays.</>;
  } else if (q < minMc.q) {
    message = <>At low output marginal cost is falling, the mirror image of rising marginal product. It is below both averages, so it drags them down.</>;
  } else if (mc < avc) {
    message = <>Marginal cost has started rising, but it is still below both averages, so they keep falling.</>;
  } else if (mc < atc) {
    message = <>Marginal cost is now above average variable cost (pulling it up) but still below average total cost (pulling it down). That is why the bottom of the ATC curve lies to the right of the bottom of AVC.</>;
  } else {
    message = <>Marginal cost is above both averages, so every extra tray raises the average cost per tray.</>;
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Per-unit cost curves at ${num(q, 2)} trays: marginal cost ${money(mc, true)}, average total cost ${money(atc, true)}.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(mc, true)} label="marginal cost" tone="teal" />
          <DemoStat value={money(atc, true)} label="average total cost" tone="emerald" />
          <DemoStat value={money(avc, true)} label="average variable cost" tone="emerald" />
          <DemoStat value={money(afc, true)} label="average fixed cost" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Trays per day" value={q} displayValue={num(q, 2)} min={0.3} max={Q_MAX} step={0.05} onValueChange={setQ} />
          <LabeledSlider label="Fixed cost" value={fixed} displayValue={money(fixed)} min={0} max={500} step={4} onValueChange={setFixed} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={show.mc} onPressedChange={toggle('mc')} tone="teal">MC</ToggleButton>
          <ToggleButton pressed={show.atc} onPressedChange={toggle('atc')} tone="emerald">ATC</ToggleButton>
          <ToggleButton pressed={show.avc} onPressedChange={toggle('avc')} tone="emerald">AVC</ToggleButton>
          <ToggleButton pressed={show.afc} onPressedChange={toggle('afc')}>AFC</ToggleButton>
        </div>
        <DemoNote>
          Think of a running grade average: a test score below your average pulls it down, one above pulls it up. Marginal
          cost is the score of the next tray. Move the fixed cost and watch ATC slide while MC and AVC stay put.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
