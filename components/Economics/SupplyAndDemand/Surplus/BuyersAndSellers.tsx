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
import { clamp, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  discreteEquilibrium,
  discreteMaxSurplus,
  discreteSurplus,
} from '@/lib/economics/supply-and-demand/markets';
import {
  SMALL_FONT,
  clearChart,
  drawLegend,
  drawMarketAxes,
  drawPriceLine,
  marketView,
  money,
  useCanvasDrag,
} from '../shared/marketChart';

/**
 * Ten buyers and ten sellers of concert tickets, each wanting to trade one.
 * At any price, everyone who gains from trading at that price tries to, and
 * the short side decides how many deals happen. Each deal's gains are drawn
 * as a bar: blue from the price up to the buyer's value, orange from the
 * seller's cost up to the price. Deals that would have been worth doing but
 * do not happen are rose. Drag any step to change one person's value or cost.
 */

const HEIGHT = 400;
const N = 10;
const P_MAX = 10;

const INITIAL_VALUES = [9.5, 8.5, 8, 7, 6, 5.5, 4.5, 3.5, 2.5, 1.5];
const INITIAL_COSTS = [1, 1.5, 2.5, 3, 4, 5, 6, 7, 8, 9];

type Drag = { side: 'buyer' | 'seller'; id: number } | { side: 'price' } | null;

export function BuyersAndSellers() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [costs, setCosts] = useState(INITIAL_COSTS);
  const [price, setPrice] = useState(3.5);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<Drag>(null);

  // indices sorted into staircase order
  const buyerOrder = values.map((_, i) => i).sort((i, j) => values[j] - values[i]);
  const sellerOrder = costs.map((_, i) => i).sort((i, j) => costs[i] - costs[j]);
  const v = buyerOrder.map((i) => values[i]);
  const c = sellerOrder.map((i) => costs[i]);
  const eq = discreteEquilibrium(values, costs);
  const best = discreteMaxSurplus(values, costs);
  const now = discreteSurplus(values, costs, price);
  const total = now.consumerSurplus + now.producerSurplus;
  const qd = v.filter((x) => x >= price).length;
  const qs = c.filter((x) => x <= price).length;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, N, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Tickets traded', yLabel: 'Value, cost or price ($)', xStep: 1 });
      const w = view.sx(1) - view.sx(0);
      const inset = Math.min(8, w * 0.18);
      const bar = (i: number, lo: number, hi: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(view.sx(i) + inset, view.sy(hi), w - 2 * inset, view.sy(lo) - view.sy(hi));
      };
      for (let i = 0; i < N; i++) {
        if (i < now.q) {
          if (v[i] > price) bar(i, price, v[i], 'rgba(56, 189, 248, 0.45)');
          if (c[i] < price) bar(i, c[i], price, 'rgba(251, 146, 60, 0.45)');
        } else if (i < eq.q) bar(i, c[i], v[i], ECON.deadweightLoss);
      }
      // the two staircases
      for (const [vals, color] of [[v, ECON.demand], [c, ECON.supply]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        vals.forEach((x, i) => {
          if (i === 0) ctx.moveTo(view.sx(0), view.sy(x));
          else ctx.lineTo(view.sx(i), view.sy(x));
          ctx.lineTo(view.sx(i + 1), view.sy(x));
        });
        ctx.stroke();
        // grab handles on each step
        ctx.fillStyle = color;
        vals.forEach((x, i) => {
          ctx.beginPath();
          ctx.arc(view.sx(i + 0.5), view.sy(x), 3.5, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
      drawPriceLine(ctx, view, price, { label: `price ${money(price)}` });
      drawLegend(ctx, view, [
        { color: 'rgba(56, 189, 248, 0.6)', label: 'buyers’ gain' },
        { color: 'rgba(251, 146, 60, 0.6)', label: 'sellers’ gain' },
        { color: ECON.deadweightLoss, label: 'gains lost' },
      ]);
      drawScreenText(ctx, 'drag a step or the price line', width - 20, height - 54, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [values, costs, price]
  );

  const drag = useCanvasDrag((px, py, start) => {
    const view = viewRef.current;
    if (!view) return false;
    const y = Math.round(clamp(view.wy(py), 0.25, P_MAX - 0.25) * 4) / 4;
    if (start) {
      const i = Math.floor(view.wx(px));
      dragRef.current = { side: 'price' };
      if (i >= 0 && i < N) {
        const dv = Math.abs(view.sy(v[i]) - py);
        const dc = Math.abs(view.sy(c[i]) - py);
        if (Math.min(dv, dc) < 12) dragRef.current = dv <= dc ? { side: 'buyer', id: buyerOrder[i] } : { side: 'seller', id: sellerOrder[i] };
      }
    }
    const d = dragRef.current;
    if (!d) return false;
    if (d.side === 'price') setPrice(Math.round(clamp(view.wy(py), 0, P_MAX) * 20) / 20);
    else if (d.side === 'buyer') setValues((cur) => cur.map((x, k) => (k === d.id ? y : x)));
    else setCosts((cur) => cur.map((x, k) => (k === d.id ? y : x)));
  });

  const clearing = price >= eq.pLow && price <= eq.pHigh;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Ten buyers and ten sellers of tickets. At ${money(price)}, ${now.q} tickets trade; total surplus ${money(total)} of a possible ${money(best)}.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={now.q} label={`tickets traded (${qd} want to buy, ${qs} to sell)`} />
          <DemoStat value={money(now.consumerSurplus)} label="consumer surplus" tone="cyan" />
          <DemoStat value={money(now.producerSurplus)} label="producer surplus" tone="orange" />
          <DemoStat value={money(total)} label={`total surplus (best ${money(best)})`} tone="amber" />
          <DemoStat value={money(best - total)} label="gains lost" alarming={best - total > 1e-9} />
        </div>
        <DemoCallout>
          {clearing ? (
            <>
              Any price from {money(eq.pLow)} to {money(eq.pHigh)} clears this market: {eq.q} buyers want tickets and {eq.q}{' '}
              sellers want to sell. Every deal worth doing happens, and none that isn’t, so total surplus is the largest possible.
              Moving the price within this range only shifts gains between buyers and sellers.
            </>
          ) : price < eq.pLow ? (
            <>
              At {money(price)} only {qs} sellers will sell, so only {now.q} tickets change hands. The rose bars are deals in which
              the buyer values the ticket above the seller’s cost, but which do not happen because the price is too low for the
              seller.
            </>
          ) : (
            <>
              At {money(price)} only {qd} buyers will pay, so only {now.q} tickets change hands. The rose bars are deals worth
              doing that are lost because the price is too high for the buyer.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Price" value={price} displayValue={money(price)} min={0} max={P_MAX} step={0.05} onValueChange={setPrice} tone="amber" />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={eq.q === 0} onClick={() => setPrice(Math.round(((eq.pLow + eq.pHigh) / 2) * 20) / 20)}>
            Go to a clearing price
          </ActionButton>
          <ActionButton
            onClick={() => {
              setValues(INITIAL_VALUES);
              setCosts(INITIAL_COSTS);
            }}
          >
            Reset buyers and sellers
          </ActionButton>
        </div>
        <DemoNote>
          Each step is one person: blue steps are buyers’ values, highest first, and orange steps are sellers’ costs (the least
          they would accept), lowest first. We assume the keenest buyers and cheapest sellers are the ones who trade.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
