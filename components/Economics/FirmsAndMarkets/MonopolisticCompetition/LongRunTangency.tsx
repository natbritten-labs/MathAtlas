'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAKERY_COST, averageTotalCost, marginalCost, minAverageTotalCost } from '@/lib/economics/firms-and-markets/costs';
import {
  ARTISAN_BAKERIES,
  demandWithFirms,
  differentiatedChoice,
  differentiatedEntryStep,
  firmDemandPrice,
  firmMarginalRevenue,
  longRunTangency,
} from '@/lib/economics/firms-and-markets/monopolistic-competition';
import { CHART_HEIGHT, SMALL_FONT, econView, fillRect, money, num } from '../shared/chart';

/**
 * Entry under monopolistic competition. Profit draws new bakeries into town,
 * each with its own twist; every newcomer takes a few customers from
 * everyone else, so each bakery's demand curve slides left. Entry stops when
 * the demand curve just touches the average cost curve. At that tangency
 * profit is zero, yet price is above marginal cost and each bakery operates
 * to the left of the bottom of its ATC curve: excess capacity.
 */

const Q_MAX = 14;
const P_MAX = 200;
const STEP_SECONDS = 0.7;

export function LongRunTangency() {
  const [firms, setFirms] = useState(3);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  const k = BAKERY_COST;
  const market = ARTISAN_BAKERIES;
  const d = demandWithFirms(market, firms);
  const c = differentiatedChoice(k, d);
  const next = differentiatedEntryStep(k, market, firms);
  const settled = next === firms;
  const tangency = useMemo(() => longRunTangency(k, market.slope), [k, market.slope]);
  const efficient = useMemo(() => minAverageTotalCost(k), [k]);
  const profits = useMemo(
    () => Array.from({ length: 12 }, (_, i) => differentiatedChoice(k, demandWithFirms(market, i + 1)).profit),
    [k, market]
  );

  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (settled) setPlaying(false);
    else setFirms(next);
  }, playing);

  const { canvasRef: firmRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MAX, yMax: P_MAX }, { xLabel: 'one bakery’s trays q', yLabel: 'dollars per tray' });
      // previous demand curves, fading
      for (let n = 1; n < firms; n++) {
        const old = demandWithFirms(market, n);
        drawFunction(ctx, view, (x) => firmDemandPrice(old, x), { from: 0, to: Q_MAX, color: `rgba(56, 189, 248, ${0.08 + 0.1 * (n / firms)})`, width: 1.25 });
      }
      if (!c.shutDown) fillRect(ctx, view, 0, c.averageTotalCost, c.quantity, c.price, c.profit >= 0 ? ECON.profit : ECON.loss);
      drawFunction(ctx, view, (x) => averageTotalCost(k, x), { from: 1.4, to: Q_MAX, color: ECON.averageCost, width: 2.5 });
      drawFunction(ctx, view, (x) => marginalCost(k, x), { from: 0, to: Q_MAX, color: ECON.marginalCost, width: 2.25 });
      drawFunction(ctx, view, (x) => firmDemandPrice(d, x), { from: 0, to: Q_MAX, color: ECON.demand, width: 2.75 });
      drawFunction(ctx, view, (x) => firmMarginalRevenue(d, x), { from: 0, to: d.intercept / (2 * d.slope), color: ECON.marginalRevenue, width: 2 });
      // efficient scale
      drawPoint(ctx, view, efficient.q, efficient.cost, { color: ECON.averageCost, r: 5, hollow: true });
      drawLabel(ctx, view, 'efficient scale', efficient.q, efficient.cost, { color: ECON.averageCost, dx: 8, dy: 8, baseline: 'top', font: SMALL_FONT });
      if (settled) {
        drawSegment(ctx, view, c.quantity, 26, efficient.q, 26, { color: ECON.price, width: 2 });
        drawLabel(ctx, view, 'excess capacity', (c.quantity + efficient.q) / 2, 26, { color: ECON.price, align: 'center', dx: 0, dy: -6, font: SMALL_FONT });
        drawSegment(ctx, view, c.quantity, c.marginalCost, c.quantity, c.price, { color: 'rgba(253, 230, 138, 0.6)', width: 1.5, dash: [3, 3] });
      }
      if (!c.shutDown) drawPoint(ctx, view, c.quantity, c.price, { color: ECON.text, r: 6 });
      drawScreenText(ctx, `each bakery’s demand with ${firms} bakeries in town`, 10, 8, { color: ECON.demand, font: SMALL_FONT });
      drawScreenText(ctx, 'MR', 10, 24, { color: ECON.marginalRevenue, font: SMALL_FONT });
      drawScreenText(ctx, 'MC', 34, 24, { color: ECON.marginalCost, font: SMALL_FONT });
      drawScreenText(ctx, 'ATC', 58, 24, { color: ECON.averageCost, font: SMALL_FONT });
    },
    [firms, c, settled]
  );

  const { canvasRef: profitRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: 12.8, yMax: 1500, yMin: -250, xMin: -0.8 }, { xLabel: 'bakeries in town', yLabel: 'profit per bakery', xStep: 1 });
      profits.forEach((p, i) => {
        const n = i + 1;
        fillRect(ctx, view, n - 0.35, 0, n + 0.35, p, n === firms ? (p >= 0 ? ECON.averageCost : ECON.deadweightLossLine) : p >= 0 ? ECON.profit : ECON.loss);
      });
      drawLabel(ctx, view, money(c.profit), firms, Math.max(0, c.profit), { color: ECON.text, align: 'center', dx: 0, dy: -6, font: SMALL_FONT });
      drawScreenText(ctx, 'a new bakery opens while it expects a profit', 10, 8, { color: ECON.muted, font: SMALL_FONT });
    },
    [profits, firms, c]
  );

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={firmRef}
          className="block w-full"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`With ${firms} bakeries, each sells ${num(c.quantity, 2)} trays at ${money(c.price)} for a profit of ${money(c.profit)}.`}
        />
        <canvas
          ref={profitRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label="Profit per bakery for one to twelve bakeries."
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={firms} label="bakeries in town" />
          <DemoStat value={money(c.price)} label="price per tray" tone="blue" />
          <DemoStat value={money(c.profit)} label="profit per bakery" tone="emerald" alarming={c.profit < -1} />
          <DemoStat value={money(c.markup)} label="markup over marginal cost" tone="amber" />
          <DemoStat value={num(c.quantity, 2)} label={`trays each (efficient scale ${num(efficient.q)})`} />
        </div>
        <DemoCallout>
          {settled ? (
            <>
              Entry has stopped at {firms} bakeries: one more would lose money. Each bakery’s demand curve now just about touches its
              average cost curve (the exact tangency is at {num(tangency.quantity, 2)} trays and {money(tangency.price, true)}), so
              profit is close to zero. Yet the price is {money(c.markup)} above marginal cost, and each bakery makes{' '}
              {num(c.quantity, 2)} trays, short of the {num(efficient.q)} that would minimise its cost per tray.
            </>
          ) : c.profit > 0 ? (
            <>Bakeries are earning {money(c.profit)} a day each. A new one opens with its own speciality, taking some customers from every existing bakery: watch the demand curve slide left.</>
          ) : (
            <>Bakeries are losing money, so one closes and its customers spread over the rest.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={settled && !playing} onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : settled ? 'Settled' : 'Let bakeries open'}
          </ActionButton>
          <ActionButton disabled={settled} onClick={() => setFirms(next)}>
            One more bakery
          </ActionButton>
          <ActionButton onClick={() => { setFirms(12); setPlaying(false); }}>Too many bakeries</ActionButton>
          <ActionButton onClick={() => { setFirms(3); setPlaying(false); }}>Reset</ActionButton>
        </div>
        <DemoNote>
          Each bakery’s demand is P = (40 + 400/n) − 4q when n bakeries share the town. Chamberlin called the gap between actual
          output and efficient scale excess capacity; it is the price of variety, since fewer, bigger bakeries would mean fewer kinds
          of bread.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
