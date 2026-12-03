'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { clamp, drawPoint, drawScreenText, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  demandPrice,
  equilibrium,
  supplyPrice,
  type LinearDemand,
  type LinearSupply,
} from '@/lib/economics/supply-and-demand/curves';
import {
  consumerSurplus,
  deadweightLoss,
  gainsFromTrade,
  maxSurplus,
  producerSurplus,
} from '@/lib/economics/supply-and-demand/welfare';
import {
  SMALL_FONT,
  clearChart,
  drawDemandCurve,
  drawLegend,
  drawMarketAxes,
  drawPriceLine,
  drawSupplyCurve,
  fillPolygon,
  marketView,
  money,
  num,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * The size of the pie and how it is sliced. Choose any quantity and any
 * price between what the last buyer would pay and what the last unit costs.
 * Total surplus, the area between the curves out to that quantity, depends
 * only on the quantity; the price just moves the line dividing it between
 * buyers and sellers. The market quantity is the one that makes it largest.
 */

const HEIGHT = 400;
const Q_MAX = 20;
const P_MAX = 9;
const D: LinearDemand = { a: 8, b: 0.5 };
const S: LinearSupply = { c: 1, d: 0.2 };
const EQ = equilibrium(D, S);
const BEST = maxSurplus(D, S);

/** Keep the price between the last unit's value and its cost. */
function clampPrice(q: number, p: number): number {
  const lo = Math.min(demandPrice(D, q), supplyPrice(S, q));
  const hi = Math.max(demandPrice(D, q), supplyPrice(S, q));
  return clamp(p, lo, hi);
}

export function SurplusAreas() {
  const [q, setQ] = useState(6);
  const [p, setP] = useState(4.5);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'q' | 'p'>('q');

  const price = clampPrice(q, p);
  const cs = consumerSurplus(D, price, q);
  const ps = producerSurplus(S, price, q);
  const total = gainsFromTrade(D, S, q);
  const dwl = deadweightLoss(D, S, q);
  const over = q > EQ.q + 1e-9;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Thousand cups per day', yLabel: 'Price per cup ($)' });
      const qs = Math.min(q, EQ.q);
      const pp = over ? EQ.p : price;
      fillPolygon(ctx, view, [[0, D.a], [qs, demandPrice(D, qs)], [qs, pp], [0, pp]], ECON.consumerSurplus);
      fillPolygon(ctx, view, [[0, pp], [qs, pp], [qs, supplyPrice(S, qs)], [0, S.c]], ECON.producerSurplus);
      fillPolygon(ctx, view, [[q, demandPrice(D, q)], [EQ.q, EQ.p], [q, supplyPrice(S, q)]], ECON.deadweightLoss);
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S);
      drawPoint(ctx, view, EQ.q, EQ.p, { color: ECON.equilibrium, r: 4, hollow: true });
      // the chosen quantity
      drawSegment(ctx, view, q, 0, q, Math.max(demandPrice(D, q), supplyPrice(S, q)), { color: ECON.text, width: 2 });
      ctx.fillStyle = ECON.text;
      ctx.beginPath();
      ctx.arc(view.sx(q), view.sy(0), 7, 0, 2 * Math.PI);
      ctx.fill();
      if (!over) drawPriceLine(ctx, view, price, { label: `price ${money(price)}`, to: q });
      if (dwl > 0.05)
        drawScreenText(ctx, over ? 'cost > value' : 'lost', view.sx((q + EQ.q) / 2) + (over ? 4 : -4), view.sy(EQ.p), {
          color: ECON.deadweightLossLine, align: over ? 'left' : 'right', baseline: 'middle', font: SMALL_FONT,
        });
      drawLegend(ctx, view, [
        { color: ECON.consumerSurplus, label: 'consumer surplus' },
        { color: ECON.producerSurplus, label: 'producer surplus' },
        { color: ECON.deadweightLoss, label: 'deadweight loss' },
      ]);
      drawScreenText(ctx, 'drag the quantity or the price', width - 20, height - 54, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [q, price, over, dwl]
  );

  const drag = useCanvasDrag((px, py, start) => {
    const view = viewRef.current;
    if (!view) return false;
    if (start) dragRef.current = Math.abs(view.sx(q) - px) < 16 || over ? 'q' : 'p';
    if (dragRef.current === 'q') setQ(Math.round(clamp(view.wx(px), 0.5, Q_MAX - 1) * 4) / 4);
    else setP(Math.round(view.wy(py) * 20) / 20);
  });

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Coffee market with ${num(q, 2)} thousand cups traded at ${money(price)}: consumer surplus ${money(cs, 1)}k, producer surplus ${money(ps, 1)}k, deadweight loss ${money(dwl, 1)}k.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={over ? '–' : `${money(cs, 1)}k`} label="consumer surplus per day" tone="cyan" />
          <DemoStat value={over ? '–' : `${money(ps, 1)}k`} label="producer surplus per day" tone="orange" />
          <DemoStat value={`${money(total, 1)}k`} label={`total surplus (best ${money(BEST, 0)}k)`} tone="amber" />
          <DemoStat value={`${money(dwl, 1)}k`} label="deadweight loss" alarming={dwl > 0.01} />
        </div>
        <DemoCallout>
          {Math.abs(q - EQ.q) < 0.13 ? (
            <>
              At the market quantity of {num(EQ.q, 0)} thousand cups every cup that is worth more to a buyer than it costs to make
              gets made, and no other. Total surplus is as large as it can be; move the price and you only redraw the line
              between the blue and orange areas.
            </>
          ) : over ? (
            <>
              Beyond {num(EQ.q, 0)} thousand cups each extra cup costs more to make than any remaining buyer thinks it is worth. Making
              them destroys value: the rose triangle is subtracted from the gains, whoever pays for it.
            </>
          ) : (
            <>
              Stopping at {num(q, 2)} thousand cups leaves out cups that buyers value above their cost. That rose triangle of
              gains is lost to everyone, whatever the price. The price, between {money(supplyPrice(S, q))} and{' '}
              {money(demandPrice(D, q))}, only decides who gets the rest.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Quantity traded" value={q} displayValue={`${num(q, 2)}k cups`} min={0.5} max={Q_MAX - 1} step={0.25} onValueChange={setQ} />
          <LabeledSlider
            label="Price"
            value={price}
            displayValue={money(price)}
            min={0}
            max={P_MAX}
            step={0.05}
            onValueChange={setP}
            disabled={over}
            tone="amber"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setQ(EQ.q);
              setP(EQ.p);
            }}
          >
            Let the market decide
          </ActionButton>
        </div>
        <DemoNote>
          The price is kept between the last cup’s value to its buyer and its cost to its seller, so that no one trades at a loss.
          Past the market quantity no such price exists, and the areas are drawn up to the market quantity with the loss triangle
          beyond it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
