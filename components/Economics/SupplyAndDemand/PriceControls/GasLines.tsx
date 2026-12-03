'use client';

import React, { useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { clamp, drawPoint, drawScreenText, useAnimationFrame, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { demandPrice, equilibrium, supplyPrice, type LinearDemand, type LinearSupply } from '@/lib/economics/supply-and-demand/curves';
import { priceCeiling, queueCost } from '@/lib/economics/supply-and-demand/policy';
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
 * Gasoline lines under a price ceiling. When the pump price is held below
 * equilibrium, drivers compete with their time instead of their money. They
 * keep queueing until the money price plus the cost of the wait reaches the
 * "full price" at which only the available gasoline is wanted. The money
 * price fell, but the full price rose, and the time spent in line is pure
 * waste on top of the usual deadweight loss.
 */

const HEIGHT = 360;
const QUEUE_HEIGHT = 96;
const Q_MAX = 200;
const P_MAX = 2.1;
const D: LinearDemand = { a: 2, b: 0.01 };
const S: LinearSupply = { c: 0.25, d: 0.0075 };
const EQ = equilibrium(D, S);
const TIME_COLOR = 'rgba(148, 163, 184, 0.40)';
/** assumptions for turning the full price into minutes: 10 gallons a visit, an hour worth $10 */
const GALLONS_PER_VISIT = 10;
const VALUE_OF_HOUR = 10;
const CAR_COLORS = ['#94a3b8', '#e2e8f0', '#38bdf8', '#f87171', '#fbbf24', '#a3e635', '#c4b5fd'];

export function GasLines() {
  const [ceiling, setCeiling] = useState(0.7);
  const viewRef = useRef<PlotView | null>(null);
  const queueRef = useRef({ cars: [] as number[], offset: 0, served: 0, next: 0 });
  const [queueing, setQueueing] = useState(false);

  const out = priceCeiling(D, S, ceiling);
  const waste = queueCost(D, S, ceiling);
  const minutes = ((out.fullPrice - ceiling) * GALLONS_PER_VISIT * 60) / VALUE_OF_HOUR;
  const targetCars = out.binding ? Math.round(out.shortage / 4) : 0;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Gasoline (million gallons per day)', yLabel: 'Price per gallon ($)', yStep: 0.5 });
      const q = out.q;
      if (out.binding) {
        fillPolygon(ctx, view, [[0, ceiling], [q, ceiling], [q, out.fullPrice], [0, out.fullPrice]], TIME_COLOR);
        fillPolygon(ctx, view, [[q, demandPrice(D, q)], [EQ.q, EQ.p], [q, supplyPrice(S, q)]], ECON.deadweightLoss);
        drawScreenText(ctx, 'time spent in line', view.sx(q / 2), view.sy((ceiling + out.fullPrice) / 2), {
          color: ECON.text, align: 'center', baseline: 'middle', font: SMALL_FONT,
        });
        drawPriceLine(ctx, view, out.fullPrice, { color: ECON.deadweightLossLine, dash: [5, 4], width: 1.5, label: `full price ${money(out.fullPrice)}` });
      }
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S);
      drawPoint(ctx, view, EQ.q, EQ.p, { color: ECON.equilibrium, r: 5, hollow: true });
      drawScreenText(ctx, `market ${money(EQ.p)}`, view.sx(EQ.q) + 8, view.sy(EQ.p) + 4, { color: ECON.equilibrium, font: SMALL_FONT });
      drawPriceLine(ctx, view, ceiling, { color: out.binding ? ECON.shortage : ECON.muted, dash: [], width: 2, label: `pump price cap ${money(ceiling)}` });
      if (out.binding) drawPoint(ctx, view, q, ceiling, { color: ECON.supply, r: 6 });
      drawLegend(ctx, view, [
        { color: TIME_COLOR, label: 'time burnt queueing' },
        { color: ECON.deadweightLoss, label: 'deadweight loss' },
      ]);
    },
    [ceiling]
  );

  // the line of cars at the pump, drawn on its own strip and animated
  const { canvasRef: queueCanvasRef, redraw } = useCanvas((ctx, width, height) => {
    clearChart(ctx, width, height);
    const q = queueRef.current;
    const slot = 34;
    const pumpX = width - 40;
    const roadY = height / 2 + 6;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.fillRect(0, roadY - 18, width, 36);
    // the pump
    ctx.fillStyle = ECON.supply;
    ctx.fillRect(pumpX + 8, roadY - 30, 18, 34);
    ctx.fillStyle = ECON.background;
    ctx.fillRect(pumpX + 11, roadY - 26, 12, 8);
    q.cars.forEach((colour, i) => {
      const x = pumpX - 4 - (i + 1) * slot + q.offset * slot;
      if (x < -slot) return;
      ctx.fillStyle = CAR_COLORS[colour % CAR_COLORS.length];
      ctx.beginPath();
      ctx.roundRect(x, roadY - 9, 26, 14, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(10, 10, 26, 0.7)';
      ctx.fillRect(x + 6, roadY - 7, 8, 5);
    });
    const hidden = q.cars.filter((_, i) => pumpX - 4 - (i + 1) * slot < -slot).length;
    drawScreenText(
      ctx,
      q.cars.length === 0 ? 'no line: pull up and fill up' : `${q.cars.length} cars waiting${hidden ? ` (${hidden} off screen)` : ''}`,
      10,
      8,
      { color: q.cars.length ? ECON.shortage : ECON.glut, font: SMALL_FONT }
    );
  }, []);

  useAnimationFrame((dt) => {
    const q = queueRef.current;
    // serve cars at a steady pace; arrivals keep the line near its target length
    q.offset = Math.max(0, q.offset - dt * 4);
    q.served += dt;
    if (q.served > 0.9 && q.cars.length) {
      q.served = 0;
      q.cars.shift();
      q.offset = 1;
    }
    q.next -= dt;
    if (q.next <= 0 && q.cars.length < targetCars) {
      q.cars.push(Math.floor(Math.random() * CAR_COLORS.length));
      q.next = q.cars.length < targetCars - 2 ? 0.15 : 0.9;
    }
    if (q.cars.length > targetCars + 1) q.cars.pop();
    redraw();
    const busy = q.cars.length > 0 || q.offset > 0;
    if (busy !== queueing) setQueueing(busy);
  }, out.binding || queueing);

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    setCeiling(Math.round(clamp(view.wy(py), 0.5, 1.2) * 100) / 100);
  });

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ns-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Gasoline market with a price cap of ${money(ceiling)}. Full price including waiting ${money(out.fullPrice)}.`}
        {...drag}
      />
      <canvas
        ref={queueCanvasRef}
        className="block w-full border-t"
        style={{ height: QUEUE_HEIGHT }}
        role="img"
        aria-label={out.binding ? `A line of about ${targetCars} cars at the pump.` : 'No line at the pump.'}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(ceiling)} label="money price per gallon" tone="rose" />
          <DemoStat value={money(out.fullPrice)} label={`full price, money plus waiting (market ${money(EQ.p)})`} tone="amber" />
          <DemoStat value={out.binding ? `${num(minutes, 0)} min` : '0 min'} label="wait per fill-up" alarming={minutes > 1} />
          <DemoStat value={`$${num(waste + out.deadweightLoss, 1)}m`} label="lost per day: time in line + deadweight loss" alarming={out.binding} />
        </div>
        <DemoCallout>
          {!out.binding ? (
            <>At {money(ceiling)} the cap is above the market price, so there is no line. Drag it down.</>
          ) : (
            <>
              Stations sell only {num(out.q, 0)} million gallons a day, but at {money(ceiling)} drivers want {num(out.quantityDemanded, 0)}.
              The line grows until waiting costs the marginal driver about {money(out.fullPrice - ceiling)} a gallon, roughly{' '}
              {num(minutes, 0)} minutes per fill-up. Drivers pay less at the pump but more in all, {money(out.fullPrice)} against the
              market’s {money(EQ.p)}, and nobody receives the difference.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Pump price cap" value={ceiling} displayValue={money(ceiling)} min={0.5} max={1.2} step={0.01} onValueChange={setCeiling} tone="rose" />
        <DemoNote>
          Illustrative numbers in the spirit of the US controls of the 1970s. Minutes assume {GALLONS_PER_VISIT} gallons a visit and an hour
          worth ${VALUE_OF_HOUR}; the grey area assumes queueing goes on until it eats the whole gap between the cap and the full price.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
