'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { clamp, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { mulberry32, sampleValues, type ValueSpread } from '@/lib/economics/supply-and-demand/markets';
import {
  SMALL_FONT,
  clearChart,
  drawMarketAxes,
  drawPriceLine,
  marketView,
  money,
  useCanvasDrag,
} from './marketChart';

/**
 * A market built one person at a time. Each bar is one person: for demand a
 * buyer's willingness to pay for a cup of coffee, for supply the cost to some
 * café of making one more cup. Sorted (buyers keenest first, cups cheapest
 * first) the bars form a staircase, and as people are added the steps shrink
 * until the staircase is indistinguishable from a smooth curve.
 */

const HEIGHT = 380;
const POOL = 300;
const LO = 0.5;
const HI = 8;
const P_MAX = 9;

type Side = 'demand' | 'supply';

/** The CDF of the mean of three uniforms on [0, 1] (an Irwin–Hall distribution, rescaled). */
function clusteredCdf(u: number): number {
  const x = 3 * clamp(u, 0, 1);
  if (x <= 1) return x ** 3 / 6;
  if (x <= 2) return (-2 * x ** 3 + 9 * x ** 2 - 9 * x + 3) / 6;
  return 1 - (3 - x) ** 3 / 6;
}

/** The share of people whose value lies below p, for each spread. */
function shareBelow(p: number, spread: ValueSpread): number {
  const u = (p - LO) / (HI - LO);
  return spread === 'even' ? clamp(u, 0, 1) : clusteredCdf(u);
}

export function Staircase({ side }: { side: Side }) {
  const isDemand = side === 'demand';
  const color = isDemand ? ECON.demand : ECON.supply;
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(isDemand ? 11 : 23);
  const [spread, setSpread] = useState<ValueSpread>('even');
  const [price, setPrice] = useState(3.5);
  const [smooth, setSmooth] = useState(false);

  const pool = useMemo(() => sampleValues(POOL, mulberry32(seed), LO, HI, spread), [seed, spread]);
  const people = useMemo(
    () => pool.slice(0, n).sort((x, y) => (isDemand ? y - x : x - y)),
    [pool, n, isDemand]
  );
  const inMarket = people.filter((v) => (isDemand ? v >= price : v <= price)).length;
  const marginal = inMarket > 0 ? people[inMarket - 1] : null;
  const next = inMarket < people.length ? people[inMarket] : null;
  const qMax = Math.max(6, n * 1.04);

  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, qMax, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, {
        xLabel: isDemand ? 'Cups demanded (one per buyer)' : 'Cups supplied (one per bar)',
        yLabel: isDemand ? 'Price per cup ($)' : 'Price per cup ($)',
      });
      const barPx = view.sx(1) - view.sx(0);
      const gap = barPx > 6 ? 1.5 : 0;
      people.forEach((v, i) => {
        const active = isDemand ? v >= price : v <= price;
        ctx.fillStyle = active ? (isDemand ? 'rgba(56, 189, 248, 0.55)' : 'rgba(251, 146, 60, 0.55)') : 'rgba(148, 163, 184, 0.18)';
        const x0 = view.sx(i) + gap / 2;
        ctx.fillRect(x0, view.sy(v), Math.max(0.5, barPx - gap), view.sy(0) - view.sy(v));
      });
      // the staircase itself
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      people.forEach((v, i) => {
        if (i === 0) ctx.moveTo(view.sx(0), view.sy(v));
        else ctx.lineTo(view.sx(i), view.sy(v));
        ctx.lineTo(view.sx(i + 1), view.sy(v));
      });
      ctx.stroke();
      if (smooth) {
        // what the staircase tends to as the crowd grows: n × (share of people on the right side of p)
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        for (let k = 0; k <= 200; k++) {
          const p = LO + ((HI - LO) * k) / 200;
          const share = shareBelow(p, spread);
          const q = n * (isDemand ? 1 - share : share);
          if (k === 0) ctx.moveTo(view.sx(q), view.sy(p));
          else ctx.lineTo(view.sx(q), view.sy(p));
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawPriceLine(ctx, view, price, { label: `price ${money(price)}` });
      // quantity marker
      const qx = view.sx(inMarket);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(qx, view.sy(price));
      ctx.lineTo(qx, view.sy(0));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `${inMarket} ${isDemand ? 'buy' : 'sell'}`, qx + 4, view.sy(0) - 16, { color, font: SMALL_FONT });
      drawScreenText(ctx, 'drag the price line', width - 20, height - 54, {
        color: ECON.muted, align: 'right', font: SMALL_FONT,
      });
    },
    [people, price, smooth, spread, qMax, n, color, isDemand, inMarket]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    setPrice(Math.round(clamp(view.wy(py), 0, P_MAX) * 20) / 20);
  });

  const add = (k: number) => setN((cur) => Math.min(POOL, cur + k));

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ns-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`${isDemand ? 'Demand' : 'Supply'} staircase of ${n} ${isDemand ? 'buyers' : 'cups'}; at ${money(price)}, ${inMarket} ${isDemand ? 'buy' : 'are offered'}.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(price)} label="price per cup" tone="amber" />
          <DemoStat value={inMarket} label={isDemand ? 'quantity demanded' : 'quantity supplied'} tone={isDemand ? 'cyan' : 'orange'} />
          <DemoStat
            value={marginal === null ? '–' : money(marginal)}
            label={isDemand ? 'marginal buyer would pay' : 'marginal cup costs'}
          />
          <DemoStat value={next === null ? '–' : money(next)} label={isDemand ? 'next buyer would pay' : 'next cup would cost'} />
        </div>
        <DemoCallout tone={isDemand ? 'cyan' : 'orange'}>
          {isDemand ? (
            <>
              At {money(price)}, <strong>{inMarket}</strong> of the {n} buyers value a cup at least that much. Lower the
              price below {next === null ? 'the last buyer’s value' : money(next)} and one more buyer joins; that is the
              law of demand, one person at a time.
            </>
          ) : (
            <>
              At {money(price)}, <strong>{inMarket}</strong> of the {n} cups cost no more than the price to make, so
              they are offered. Raise the price above {next === null ? 'the dearest cost' : money(next)} and the next,
              dearer cup becomes worth making.
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label={isDemand ? 'Number of buyers' : 'Number of cups (sellers’ costs)'}
          value={n}
          min={1}
          max={POOL}
          onValueChange={setN}
          tone={isDemand ? 'cyan' : 'orange'}
        />
        <LabeledSlider label="Price" value={price} displayValue={money(price)} min={0} max={P_MAX} step={0.05} onValueChange={setPrice} tone="amber" />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => add(1)} disabled={n >= POOL}>
            Add 1 {isDemand ? 'buyer' : 'cup'}
          </ActionButton>
          <ActionButton onClick={() => add(10)} disabled={n >= POOL}>
            Add 10
          </ActionButton>
          <ActionButton onClick={() => add(100)} disabled={n >= POOL}>
            Add 100
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New crowd</ActionButton>
          <ToggleButton pressed={smooth} onPressedChange={setSmooth}>
            Show the smooth curve
          </ToggleButton>
          <OptionGroup
            aria-label="How values are spread"
            value={spread}
            onValueChange={setSpread}
            options={[
              { value: 'even', label: 'Even spread' },
              { value: 'clustered', label: 'Clustered' },
            ]}
          />
        </div>
        <DemoNote>
          {isDemand
            ? 'Values are drawn at random between $0.50 and $8. With an even spread the staircase approaches a straight line; when most buyers value a cup at around $4, the curve bends into an S, steep where few people sit and flat where many do.'
            : 'Costs are drawn at random between $0.50 and $8: beans, milk and staff time for one more cup at some café. Sorted cheapest first, they rise; a market supply curve is this staircase seen from far away.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
