'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAKERY_COST, averageTotalCost, marginalCost } from '@/lib/economics/firms-and-markets/costs';
import {
  entryExitStep,
  firmSupply,
  keyPrices,
  longRunEquilibrium,
  marketEquilibrium,
  profitPerFirm,
  type LinearDemand,
} from '@/lib/economics/firms-and-markets/competition';
import { CHART_HEIGHT, SMALL_FONT, econView, fillRect, money, num } from '../shared/chart';

/**
 * Free entry and exit. The market (left) has demand and the supply of n
 * identical bakeries; the price it sets is the price each bakery (right)
 * takes. Press play: while bakeries earn a profit, new ones open, market
 * supply shifts right and the price falls, until the price reaches the
 * bottom of average total cost and profit is gone. Shift demand and the
 * cycle repeats; in the long run only the number of firms changes, not the
 * price.
 */

const DEMAND_SLOPE = 10;
const STEP_SECONDS = 0.18;
const Q_MARKET = 1400;
const P_MAX = 130;
const HISTORY = 80;

export function LongRunEntry() {
  const [firms, setFirms] = useState(40);
  const [intercept, setIntercept] = useState(1200);
  const [playing, setPlaying] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const clock = useRef(0);

  const k = BAKERY_COST;
  const demand: LinearDemand = useMemo(() => ({ intercept, slope: DEMAND_SLOPE }), [intercept]);
  const eq = useMemo(() => marketEquilibrium(k, firms, demand), [k, firms, demand]);
  const profit = profitPerFirm(k, firms, demand);
  const longRun = longRunEquilibrium(k, demand);
  const { breakEven, shutdown } = keyPrices(k);
  const next = entryExitStep(k, firms, demand);
  const settled = next === firms;

  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (settled) {
      setPlaying(false);
      return;
    }
    setFirms(next);
    setHistory((h) => [...h.slice(-HISTORY + 1), eq.price]);
  }, playing);

  const { canvasRef: marketRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: Q_MARKET, yMax: P_MAX }, { xLabel: 'market quantity Q', yLabel: 'price' });
      // long-run supply: any quantity at the break-even price
      drawSegment(ctx, view, 0, breakEven, Q_MARKET, breakEven, { color: 'rgba(251, 146, 60, 0.45)', width: 1.5, dash: [8, 5] });
      drawLabel(ctx, view, 'long-run supply', Q_MARKET, breakEven, { color: ECON.supply, align: 'right', dx: -4, dy: 14, baseline: 'top', font: SMALL_FONT });
      drawFunction(ctx, view, (Q) => (intercept - Q) / DEMAND_SLOPE, { from: 0, to: Math.min(Q_MARKET, intercept), color: ECON.demand, width: 2.5 });
      drawLabel(ctx, view, 'D', Math.min(Q_MARKET * 0.92, intercept - 100), (intercept - Math.min(Q_MARKET * 0.92, intercept - 100)) / DEMAND_SLOPE, { color: ECON.demand, dx: 6, dy: -4 });
      // short-run supply of n firms: n × MC above the shutdown price
      ctx.strokeStyle = ECON.supply;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let p = shutdown, i = 0; p <= P_MAX; p += 1, i++) {
        const x = view.sx(firms * firmSupply(k, p));
        const y = view.sy(p);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      const sTop = firms * firmSupply(k, P_MAX - 8);
      drawLabel(ctx, view, `S (${firms} firms)`, Math.min(sTop, Q_MARKET * 0.8), P_MAX - 8, { color: ECON.supply, dx: 6, dy: 0, baseline: 'middle', font: SMALL_FONT });
      drawSegment(ctx, view, 0, eq.price, eq.quantity, eq.price, { color: 'rgba(253, 230, 138, 0.5)', dash: [4, 4], width: 1 });
      drawSegment(ctx, view, eq.quantity, 0, eq.quantity, eq.price, { color: 'rgba(253, 230, 138, 0.3)', dash: [4, 4], width: 1 });
      drawPoint(ctx, view, eq.quantity, eq.price, { color: ECON.equilibrium, r: 6 });
      drawLabel(ctx, view, money(eq.price, true), 0, eq.price, { color: ECON.price, dx: 30, dy: -4, font: SMALL_FONT });
      // price history sparkline
      if (history.length > 1) {
        const x0 = width - 130;
        const y0 = 34;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.strokeRect(x0 - 0.5, y0 - 0.5, 120, 40);
        ctx.strokeStyle = ECON.price;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        history.forEach((p, i) => {
          const x = x0 + (i / (HISTORY - 1)) * 120;
          const y = y0 + 40 - (p / P_MAX) * 40;
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.stroke();
        drawScreenText(ctx, 'price over time', x0, y0 - 16, { color: ECON.muted, font: SMALL_FONT });
      }
      drawScreenText(ctx, 'the market', 10, 8, { color: ECON.text });
    },
    [firms, intercept, eq, history]
  );

  const { canvasRef: firmRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: 12, yMax: P_MAX }, { xLabel: 'one bakery’s trays q', yLabel: 'dollars per tray' });
      const q = eq.perFirm;
      if (q > 0) {
        const atc = averageTotalCost(k, q);
        fillRect(ctx, view, 0, atc, q, eq.price, profit >= 0 ? ECON.profit : ECON.loss);
        if (Math.abs(profit) > 5) {
          drawLabel(ctx, view, profit >= 0 ? `profit ${money(profit)}` : `loss ${money(-profit)}`, q / 2, (atc + eq.price) / 2, {
            color: profit >= 0 ? ECON.averageCost : ECON.deadweightLossLine, align: 'center', baseline: 'middle', dx: 0, dy: 0, font: SMALL_FONT,
          });
        }
      }
      drawFunction(ctx, view, (x) => averageTotalCost(k, x), { from: 1.5, to: 12, color: ECON.averageCost, width: 2.5 });
      drawFunction(ctx, view, (x) => marginalCost(k, x), { from: 0, to: 12, color: ECON.marginalCost, width: 2.5 });
      drawSegment(ctx, view, 0, eq.price, 12, eq.price, { color: ECON.price, width: 2.25 });
      drawLabel(ctx, view, 'P = MR', 12, eq.price, { color: ECON.price, align: 'right', dx: -4, dy: -6, font: SMALL_FONT });
      drawPoint(ctx, view, q, eq.price, { color: ECON.text, r: 6 });
      drawScreenText(ctx, 'a typical bakery', 10, 8, { color: ECON.text });
      drawScreenText(ctx, 'MC', 10, 26, { color: ECON.marginalCost, font: SMALL_FONT });
      drawScreenText(ctx, 'ATC', 34, 26, { color: ECON.averageCost, font: SMALL_FONT });
    },
    [eq, profit]
  );

  const message = settled
    ? Math.abs(eq.price - breakEven) < 1
      ? <>Long-run equilibrium: {firms} bakeries, each making {num(eq.perFirm, 2)} trays at the bottom of its average cost curve, and a price of {money(eq.price, true)}. Nobody wants to enter or leave.</>
      : <>Settled with {firms} bakeries. One more would push the price below average cost, so entry stops here, a whisker from the break-even price of {money(breakEven)}.</>
    : profit > 0
      ? <>Each bakery earns {money(profit)} a day above a normal return. That profit is a signal: new bakeries open, market supply shifts right, and the price falls.</>
      : <>Bakeries are losing {money(-profit)} a day. As leases end some close, market supply shifts left, and the price rises.</>;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={marketRef}
          className="block w-full"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`Market with ${firms} firms: price ${money(eq.price, true)}, quantity ${Math.round(eq.quantity)}.`}
        />
        <canvas
          ref={firmRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`A typical bakery producing ${num(eq.perFirm, 2)} trays with profit ${money(profit)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={firms} label="bakeries in the market" />
          <DemoStat value={money(eq.price, true)} label="market price" tone="amber" />
          <DemoStat value={money(profit)} label="profit per bakery" alarming={profit < -1} tone="emerald" />
          <DemoStat value={Math.floor(longRun.firms)} label="bakeries in the long run" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider
          label="Market demand (buyers at any price)"
          value={intercept}
          displayValue={`${intercept > 1200 ? '+' : ''}${Math.round(((intercept - 1200) / 1200) * 100)}%`}
          min={900}
          max={1600}
          step={20}
          tone="blue"
          onValueChange={(v) => {
            setIntercept(v);
            setHistory([]);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={settled && !playing}>
            {playing ? 'Pause' : settled ? 'Settled' : 'Let firms enter and exit'}
          </ActionButton>
          <ActionButton disabled={settled} onClick={() => setFirms(next)}>
            One step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setIntercept((d) => Math.min(1600, d + 300));
              setHistory([]);
            }}
          >
            Demand boom
          </ActionButton>
          <ActionButton
            onClick={() => {
              setIntercept((d) => Math.max(900, d - 300));
              setHistory([]);
            }}
          >
            Demand slump
          </ActionButton>
          <ActionButton
            onClick={() => {
              setFirms(40);
              setIntercept(1200);
              setHistory([]);
              setPlaying(false);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Every bakery has the cost curves from the Costs lesson; demand is Q = {intercept} − 10P. With identical firms and
          free entry the long-run supply curve is flat at minimum average total cost, {money(breakEven)}: a demand boom raises
          the price only until new bakeries arrive.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
