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
import { clamp, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  BOLD_FONT,
  SMALL_FONT,
  clearChart,
  drawMarketAxes,
  drawPriceLine,
  marketView,
  money,
  num,
  useCanvasDrag,
} from './marketChart';

/**
 * Market curves are individual curves added sideways. At each price, ask
 * every person how much they want (or will sell) and add the quantities: the
 * market curve is the horizontal sum, with a kink wherever someone enters.
 * The stacked bar along the price line shows the sum being taken.
 */

const HEIGHT = 400;
const P_MAX = 10;
const Q_MAX = 40;

type Side = 'demand' | 'supply';

interface Person {
  name: string;
  /** cups per week per dollar of price */
  k: number;
  /** demand: the choke price; supply: the price at which output starts */
  start: number;
  shade: string;
}

const BUYERS: Person[] = [
  { name: 'Ana', k: 1.2, start: 8, shade: '#7dd3fc' },
  { name: 'Ben', k: 0.6, start: 6, shade: '#0ea5e9' },
  { name: 'Chloe', k: 2, start: 4, shade: '#bae6fd' },
];

const SELLERS: Person[] = [
  { name: 'Hilltop Roasters', k: 1.5, start: 1, shade: '#fdba74' },
  { name: 'Bean Barn', k: 0.8, start: 3, shade: '#f97316' },
  { name: 'Late Night Café', k: 2, start: 6, shade: '#fed7aa' },
];

function personQuantity(side: Side, k: number, start: number, p: number): number {
  return Math.max(0, side === 'demand' ? k * (start - p) : k * (p - start));
}

export function AddingUp({ side }: { side: Side }) {
  const isDemand = side === 'demand';
  const roster = isDemand ? BUYERS : SELLERS;
  const color = isDemand ? ECON.demand : ECON.supply;
  const [starts, setStarts] = useState(roster.map((r) => r.start));
  const [present, setPresent] = useState(roster.map(() => true));
  const [price, setPrice] = useState(isDemand ? 3 : 5);
  const viewRef = useRef<PlotView | null>(null);

  const quantities = roster.map((r, i) => (present[i] ? personQuantity(side, r.k, starts[i], price) : 0));
  const total = quantities.reduce((a, b) => a + b, 0);
  const marketQ = (p: number) => roster.reduce((sum, r, i) => sum + (present[i] ? personQuantity(side, r.k, starts[i], p) : 0), 0);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      viewRef.current = view;
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Cups per week', yLabel: 'Price per cup ($)' });
      // individual curves
      roster.forEach((r, i) => {
        if (!present[i]) return;
        const pEnd = isDemand ? 0 : P_MAX;
        const q0 = 0;
        const q1 = personQuantity(side, r.k, starts[i], pEnd);
        ctx.strokeStyle = r.shade;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(view.sx(q0), view.sy(starts[i]));
        ctx.lineTo(view.sx(Math.min(q1, Q_MAX)), view.sy(isDemand ? starts[i] - Math.min(q1, Q_MAX) / r.k : starts[i] + Math.min(q1, Q_MAX) / r.k));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        drawScreenText(ctx, r.name.split(' ')[0], view.sx(0) + 4, view.sy(starts[i]) - 2, {
          color: r.shade, baseline: 'bottom', font: SMALL_FONT,
        });
      });
      // the market curve: sample the horizontal sum where anyone is in the market
      const active = starts.filter((_, i) => present[i]);
      if (active.length) {
        const edge = isDemand ? Math.max(...active) : Math.min(...active);
        const pts: [number, number][] = [];
        for (let k = 0; k <= 400; k++) {
          const p = (P_MAX * k) / 400;
          const q = marketQ(p);
          if (q > 0 && q <= Q_MAX) pts.push([q, p]);
        }
        if (isDemand) pts.push([0, edge]);
        else pts.unshift([0, edge]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach(([q, p], i) => (i ? ctx.lineTo(view.sx(q), view.sy(p)) : ctx.moveTo(view.sx(q), view.sy(p))));
        ctx.stroke();
      }
      drawScreenText(ctx, isDemand ? 'Market demand' : 'Market supply', Math.min(view.sx(Math.min(marketQ(isDemand ? 1 : 9), Q_MAX)) + 8, width - 110), view.sy(isDemand ? 1 : 9), {
        color, baseline: 'middle', font: BOLD_FONT,
      });
      drawPriceLine(ctx, view, price, { label: money(price) });
      // the horizontal sum, stacked along the price line
      let q = 0;
      const y = view.sy(price);
      quantities.forEach((qi, i) => {
        if (qi <= 0) return;
        ctx.fillStyle = roster[i].shade;
        ctx.fillRect(view.sx(q), y - 5, view.sx(q + qi) - view.sx(q) - 1, 10);
        if (view.sx(q + qi) - view.sx(q) > 34)
          drawScreenText(ctx, num(qi, 1), (view.sx(q) + view.sx(q + qi)) / 2, y + 8, {
            color: roster[i].shade, align: 'center', font: SMALL_FONT,
          });
        q += qi;
      });
      if (total > 0) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(view.sx(total), y, 6, 0, 2 * Math.PI);
        ctx.fill();
        drawScreenText(ctx, `${num(total, 1)} cups`, view.sx(total) + 9, y - 8, { color, baseline: 'bottom', font: BOLD_FONT });
      }
      drawScreenText(ctx, 'drag the price line', width - 20, height - 54, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [starts, present, price, side]
  );

  const drag = useCanvasDrag((_px, py) => {
    const view = viewRef.current;
    if (!view) return false;
    setPrice(Math.round(clamp(view.wy(py), 0, P_MAX) * 20) / 20);
  });

  const entering = roster
    .map((r, i) => ({ r, i }))
    .filter(({ i }) => present[i] && quantities[i] === 0);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ns-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Individual and market ${side} curves. At ${money(price)} the market quantity is ${num(total, 1)} cups per week.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {roster.map((r, i) => (
            <DemoStat key={r.name} value={num(quantities[i], 1)} label={`${r.name}, cups per week`} />
          ))}
          <DemoStat value={num(total, 1)} label={`market quantity ${isDemand ? 'demanded' : 'supplied'}`} tone={isDemand ? 'cyan' : 'orange'} />
        </div>
        <DemoCallout tone={isDemand ? 'cyan' : 'orange'}>
          At {money(price)}: {quantities.map((qi) => num(qi, 1)).join(' + ')} = <strong>{num(total, 1)}</strong> cups a
          week.{' '}
          {entering.length > 0
            ? `${entering.map(({ r }) => r.name).join(' and ')} ${entering.length > 1 ? 'are' : 'is'} out of the market at this price; the market curve kinks where ${entering.length > 1 ? 'they come' : 'each comes'} in.`
            : 'Everyone is in the market at this price, so the market curve is as flat here as it gets.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          {roster.map((r, i) => (
            <LabeledSlider
              key={r.name}
              label={isDemand ? `${r.name}: most they’d pay for a cup` : `${r.name}: lowest price it sells at`}
              aria-label={isDemand ? `${r.name}'s highest price` : `${r.name}'s lowest selling price`}
              value={starts[i]}
              displayValue={money(starts[i])}
              min={0.5}
              max={9.5}
              step={0.25}
              tone={isDemand ? 'cyan' : 'orange'}
              onValueChange={(v) => setStarts((cur) => cur.map((s, j) => (j === i ? v : s)))}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {roster.map((r, i) => (
            <ToggleButton
              key={r.name}
              pressed={present[i]}
              onPressedChange={(on) => setPresent((cur) => cur.map((x, j) => (j === i ? on : x)))}
            >
              {r.name} {isDemand ? 'is in town' : 'is open'}
            </ToggleButton>
          ))}
        </div>
        <DemoNote>
          {isDemand
            ? 'Each buyer drinks more cups a week the cheaper coffee is (their own dashed demand curve). Ben is a light drinker, Chloe a heavy one with a low top price. Switch a buyer off and the market curve shifts left at every price: the number of buyers is one of the things that shifts demand.'
            : 'Each café’s dashed line is its own supply curve: above its lowest price, it brews more cups the higher the price, because extra cups mean overtime and a second machine. Closing a café shifts market supply left at every price.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
