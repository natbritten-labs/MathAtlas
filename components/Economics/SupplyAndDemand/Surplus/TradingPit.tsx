'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  DoubleAuction,
  discreteEquilibrium,
  mulberry32,
  sampleValues,
} from '@/lib/economics/supply-and-demand/markets';
import {
  SMALL_FONT,
  clearChart,
  drawMarketAxes,
  drawPriceLine,
  fillPolygon,
  marketView,
  money,
  percent,
} from '../shared/marketChart';

/**
 * A trading pit in the spirit of Vernon Smith's classroom experiments,
 * played by "zero-intelligence" traders (Gode and Sunder). Nobody knows the
 * curves or the equilibrium; each trader just shouts random bids or asks
 * that would not lose them money, and a deal happens whenever a bid meets an
 * ask. Trade prices still cluster around the equilibrium band, and almost all
 * of the possible surplus is captured.
 */

const HEIGHT = 380;
const N = 20;
const P_MAX = 11;
const SPEEDS = { slow: 2, fast: 25 } as const;

function makeTraders(seed: number) {
  const rng = mulberry32(seed);
  return { values: sampleValues(N, rng, 1, 10), costs: sampleValues(N, rng, 1, 10) };
}

export function TradingPit() {
  const [traders, setTraders] = useState(() => makeTraders(5));
  const [auction, setAuction] = useState(() => new DoubleAuction(traders.values, traders.costs, P_MAX));
  const [rng] = useState(() => mulberry32(977));
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>('slow');
  const [days, setDays] = useState<number[]>([]);
  // the auction is mutated in place; bumping this redraws
  const [tick, setTick] = useState(0);
  const seedRef = useRef(5);

  const eq = useMemo(() => discreteEquilibrium(traders.values, traders.costs), [traders]);

  useAnimationFrame(() => {
    const wasFinished = auction.finished;
    for (let i = 0; i < SPEEDS[speed] && !auction.finished; i++) auction.step(rng);
    if (!wasFinished && auction.finished) {
      setRunning(false);
      setDays((d) => [...d, auction.efficiency()]);
    }
    setTick((t) => t + 1);
  }, running);

  const newDay = () => setAuction(new DoubleAuction(traders.values, traders.costs, P_MAX));

  const trades = auction.trades;
  const avgPrice = trades.length ? trades.reduce((s, t) => s + t.price, 0) / trades.length : NaN;
  const avgEfficiency = days.length ? days.reduce((a, b) => a + b, 0) / days.length : NaN;
  const vOrder = traders.values.map((_, i) => i).sort((i, j) => traders.values[j] - traders.values[i]);
  const cOrder = traders.costs.map((_, i) => i).sort((i, j) => traders.costs[i] - traders.costs[j]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, N, P_MAX);
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Traders, in staircase order', yLabel: 'Value, cost or price ($)', xStep: 5 });
      fillPolygon(ctx, view, [[0, eq.pLow], [N, eq.pLow], [N, eq.pHigh], [0, eq.pHigh]], 'rgba(253, 230, 138, 0.18)');
      const w = view.sx(1) - view.sx(0);
      for (const [order, vals, color, active] of [
        [vOrder, traders.values, ECON.demand, (i: number) => auction.isActiveBuyer(i)],
        [cOrder, traders.costs, ECON.supply, (j: number) => auction.isActiveSeller(j)],
      ] as const) {
        order.forEach((id, k) => {
          ctx.globalAlpha = active(id) ? 0.35 : 1;
          ctx.strokeStyle = color;
          ctx.lineWidth = active(id) ? 2 : 4;
          ctx.beginPath();
          ctx.moveTo(view.sx(k) + 1, view.sy(vals[id]));
          ctx.lineTo(view.sx(k) + w - 1, view.sy(vals[id]));
          ctx.stroke();
        });
      }
      ctx.globalAlpha = 1;
      const bid = auction.standingBid;
      const ask = auction.standingAsk;
      if (bid) drawPriceLine(ctx, view, bid.price, { color: ECON.demand, dash: [2, 4], width: 1, label: `best bid ${money(bid.price)}` });
      if (ask) drawPriceLine(ctx, view, ask.price, { color: ECON.supply, dash: [2, 4], width: 1, label: `best ask ${money(ask.price)}` });
      drawScreenText(ctx, 'bright: has traded today', view.sx(0) + 6, view.sy(P_MAX) + 4, { color: ECON.muted, font: SMALL_FONT });
    },
    [auction, tick, traders, eq]
  );

  const { canvasRef: pricesRef } = useCanvas(
    (ctx, width, height) => {
      const n = Math.max(eq.q + 2, trades.length + 1);
      const view = marketView(width, height, n, P_MAX, { left: 44 });
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Trade number (today)', yLabel: 'Price ($)', xStep: n > 12 ? 5 : 2 });
      fillPolygon(ctx, view, [[0, eq.pLow], [n, eq.pLow], [n, eq.pHigh], [0, eq.pHigh]], 'rgba(253, 230, 138, 0.18)');
      drawScreenText(ctx, 'equilibrium band', view.sx(n) - 4, view.sy(eq.pHigh) - 3, { color: ECON.price, align: 'right', baseline: 'bottom', font: SMALL_FONT });
      trades.forEach((t, i) => drawPoint(ctx, view, i + 1, t.price, { color: ECON.price, r: 5 }));
    },
    [auction, tick, eq]
  );

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Twenty buyers and twenty sellers; ${trades.length} trades so far today; equilibrium price between ${money(eq.pLow)} and ${money(eq.pHigh)}.`}
        />
        <canvas
          ref={pricesRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Prices of today's ${trades.length} trades.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${trades.length} / ${eq.q}`} label="trades today / at equilibrium" />
          <DemoStat value={Number.isNaN(avgPrice) ? '–' : money(avgPrice)} label={`average price (band ${money(eq.pLow)}–${money(eq.pHigh)})`} tone="amber" />
          <DemoStat value={percent(auction.efficiency(), 1)} label="surplus captured today" tone="emerald" />
          <DemoStat value={Number.isNaN(avgEfficiency) ? '–' : percent(avgEfficiency, 1)} label={`average over ${days.length} finished days`} tone="emerald" />
        </div>
        <DemoCallout>
          {auction.finished
            ? `Trading is over: no buyer left values a ticket above any remaining seller’s cost. The traders captured ${percent(auction.efficiency(), 1)} of the largest possible surplus without anyone knowing the curves.`
            : trades.length === 0
              ? 'Press play. Buyers bid at random below their values, sellers ask at random above their costs, and a deal is struck whenever a bid meets an ask.'
              : 'Watch the keenest buyers and cheapest sellers trade first: they have the most room for a deal. Later trades are between people closer to the margin.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={auction.finished}>
            {running ? 'Pause' : trades.length ? 'Continue trading' : 'Open the market'}
          </ActionButton>
          <ActionButton onClick={() => { setRunning(false); newDay(); }}>New trading day</ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 1;
              const next = makeTraders(seedRef.current);
              setRunning(false);
              setDays([]);
              setTraders(next);
              setAuction(new DoubleAuction(next.values, next.costs, P_MAX));
            }}
          >
            New traders
          </ActionButton>
          <OptionGroup
            aria-label="Speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'fast', label: 'Fast' },
            ]}
          />
        </div>
        <DemoNote>
          Some days a low-value buyer or high-cost seller sneaks in a trade before the efficient ones do, which is where the missing
          few percent of surplus goes. Trades among the people inside the equilibrium quantity are the ones a perfect market would make.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
