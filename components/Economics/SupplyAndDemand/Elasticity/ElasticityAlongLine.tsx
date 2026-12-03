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
import {
  clamp,
  drawPoint,
  drawScreenText,
  drawSegment,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { quantityDemanded, type LinearDemand } from '@/lib/economics/supply-and-demand/curves';
import {
  classifyElasticity,
  demandElasticity,
  revenueMaximizingPrice,
  totalRevenue,
} from '@/lib/economics/supply-and-demand/elasticity';
import {
  SMALL_FONT,
  approach,
  clearChart,
  drawDemandCurve,
  drawGuides,
  drawMarketAxes,
  drawPriceLine,
  fillPolygon,
  marketView,
  money,
  num,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * Elasticity changes along a straight demand curve even though the slope
 * does not. Revenue is the rectangle under the chosen point; beside the
 * market, revenue is plotted against the same price axis so you can see it
 * peak exactly where demand is unit elastic. The ±10% buttons split the
 * change in revenue into the part gained from the price and the part lost
 * from the quantity.
 */

const HEIGHT = 380;
const D: LinearDemand = { a: 100, b: 2.5 };
const Q_MAX = 44;
const P_MAX = 110;
const P_STAR = revenueMaximizingPrice(D);
const R_MAX = totalRevenue(D, P_STAR);

const rect = (q0: number, p0: number, q1: number, p1: number): [number, number][] => [
  [q0, p0],
  [q1, p0],
  [q1, p1],
  [q0, p1],
];

export function ElasticityAlongLine() {
  const [price, setPrice] = useState(70);
  const [shown, setShown] = useState(70);
  const [before, setBefore] = useState<number | null>(null);
  const viewRef = useRef<PlotView | null>(null);

  useAnimationFrame((dt) => setShown((s) => approach(s, price, dt, 7, 0.01)), shown !== price);

  const q = quantityDemanded(D, shown);
  const e = demandElasticity(D, price);
  const kind = classifyElasticity(e);
  const revenue = totalRevenue(D, price);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Tickets sold (thousands)', yLabel: 'Ticket price ($)' });
      if (before !== null && Math.abs(before - price) > 0.01) {
        const q0 = quantityDemanded(D, before);
        const q1 = quantityDemanded(D, shown);
        fillPolygon(ctx, view, rect(0, 0, Math.min(q0, q1), Math.min(before, shown)), ECON.revenue);
        if (price > before) {
          fillPolygon(ctx, view, rect(0, before, q1, shown), ECON.profit);
          fillPolygon(ctx, view, rect(q1, 0, q0, before), ECON.loss);
        } else {
          fillPolygon(ctx, view, rect(q0, 0, q1, shown), ECON.profit);
          fillPolygon(ctx, view, rect(0, shown, q0, before), ECON.loss);
        }
        drawSegment(ctx, view, 0, before, q0, before, { color: 'rgba(226, 232, 240, 0.4)', dash: [3, 3], width: 1 });
        drawSegment(ctx, view, q0, 0, q0, before, { color: 'rgba(226, 232, 240, 0.4)', dash: [3, 3], width: 1 });
      } else {
        fillPolygon(ctx, view, rect(0, 0, q, shown), ECON.revenue);
        drawScreenText(ctx, `revenue ${money(shown * q, 0)}k`, view.sx(q / 2), view.sy(shown / 2), {
          color: ECON.revenueLine, align: 'center', baseline: 'middle', font: SMALL_FONT,
        });
      }
      drawDemandCurve(ctx, view, D);
      // elastic above the midpoint, inelastic below
      drawScreenText(ctx, 'elastic', view.sx(8) + 10, view.sy(D.a - D.b * 8), { color: ECON.demand, font: SMALL_FONT });
      drawScreenText(ctx, 'inelastic', view.sx(32) + 10, view.sy(D.a - D.b * 32), { color: ECON.demand, font: SMALL_FONT });
      const qMid = quantityDemanded(D, P_STAR);
      drawPoint(ctx, view, qMid, P_STAR, { color: ECON.revenueLine, r: 4, hollow: true });
      drawScreenText(ctx, 'unit elastic', view.sx(qMid) + 9, view.sy(P_STAR) - 2, { color: ECON.revenueLine, font: SMALL_FONT });
      drawGuides(ctx, view, q, shown);
      drawPoint(ctx, view, q, shown, { color: ECON.demand, r: 8 });
      drawScreenText(ctx, 'drag the point', width - 20, 22, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [shown, before, price]
  );

  const { canvasRef: revenueRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, R_MAX * 1.15, P_MAX, { left: 44 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Revenue ($ thousands)', yLabel: 'Ticket price ($)', xStep: 500 });
      ctx.strokeStyle = ECON.revenueLine;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k <= 200; k++) {
        const p = (D.a * k) / 200;
        const r = totalRevenue(D, p);
        if (k) ctx.lineTo(view.sx(r), view.sy(p));
        else ctx.moveTo(view.sx(r), view.sy(p));
      }
      ctx.stroke();
      drawPriceLine(ctx, view, P_STAR, { color: 'rgba(167, 139, 250, 0.4)', label: `peak at ${money(P_STAR, 0)}` });
      drawPriceLine(ctx, view, shown, { width: 1 });
      drawPoint(ctx, view, totalRevenue(D, shown), shown, { color: ECON.revenueLine, r: 7 });
    },
    [shown]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    const p = Math.round(clamp(view.wy(py), 2, D.a - 2));
    setBefore(null);
    setPrice(p);
    setShown(p);
  });

  const change = (factor: number) => {
    const next = clamp(Math.round(price * factor * 10) / 10, 2, D.a - 2);
    setBefore(price);
    setPrice(next);
  };

  const revenueBefore = before === null ? null : totalRevenue(D, before);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ns-resize"
          style={{ height: HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Demand for concert tickets. At ${money(price, 0)}, ${num(quantityDemanded(D, price), 1)} thousand tickets sell; elasticity ${num(e, 2)}, ${kind}.`}
          {...drag}
        />
        <canvas
          ref={revenueRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Revenue against price, peaking at ${money(R_MAX, 0)} thousand when the price is ${money(P_STAR, 0)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(price, 0)} label="ticket price" tone="amber" />
          <DemoStat value={num(quantityDemanded(D, price), 1)} label="thousand tickets sold" tone="cyan" />
          <DemoStat value={num(e, 2)} label={`price elasticity (${kind})`} />
          <DemoStat value={`${money(revenue, 0)}k`} label="revenue, price × quantity" tone="violet" />
        </div>
        <DemoCallout tone="violet">
          {revenueBefore !== null && before !== null ? (
            <>
              The price went from {money(before, 0)} to {money(price, 0)}. The green area is revenue gained
              {price > before ? ' from charging more to those who still buy' : ' from the extra tickets sold'}; the rose area is revenue
              lost {price > before ? 'from those who stopped buying' : 'by charging everyone less'}. Net:{' '}
              <strong>
                {revenue >= revenueBefore ? '+' : '−'}
                {money(Math.abs(revenue - revenueBefore), 0)}k
              </strong>
              , because demand {before > P_STAR === price > P_STAR ? `is ${classifyElasticity(demandElasticity(D, (before + price) / 2))} here` : 'crosses the unit-elastic point'}.
            </>
          ) : (
            <>
              A 1% rise in price here cuts tickets sold by about {num(Math.abs(e), 2)}%.{' '}
              {kind === 'elastic'
                ? 'Quantity reacts more than price, so cutting the price would raise revenue.'
                : kind === 'inelastic'
                  ? 'Quantity reacts less than price, so raising the price would raise revenue.'
                  : 'The two effects cancel: revenue is at its peak.'}
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label="Ticket price"
          value={price}
          displayValue={money(price, 0)}
          min={2}
          max={D.a - 2}
          step={1}
          onValueChange={(p) => {
            setBefore(null);
            setPrice(p);
          }}
          tone="amber"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => change(1.1)}>
            Raise price 10%
          </ActionButton>
          <ActionButton primary onClick={() => change(1 / 1.1)}>
            Cut price 10%
          </ActionButton>
          <ActionButton onClick={() => { setBefore(null); setPrice(P_STAR); }}>Go to the revenue peak</ActionButton>
        </div>
        <DemoNote>
          The curve is a straight line, so its slope is the same everywhere, but elasticity is a ratio of percentages:
          near the top a $1 change is a small percentage of a high price and a big percentage of few tickets, so
          demand is elastic; near the bottom it is the other way round.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
