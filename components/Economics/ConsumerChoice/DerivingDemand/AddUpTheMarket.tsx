'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { drawAxes, drawScreenText, makeView, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { linspace, marketQuantity, type Buyer } from '@/lib/economics/consumer-choice/paths';
import { fmt, money, strokePath } from '../shared/chart';

/**
 * Three coffee buyers with different tastes and incomes, each with their own
 * demand curve, and the market demand curve that adds them up sideways: at
 * every price, total quantity is the sum of what each buyer wants. Cleo, who
 * treats tea as a perfect substitute, can be swapped for a crowd of forty
 * tea drinkers with different tea prices, whose jumps blur into a smooth
 * curve.
 */

const SMALL = 200;
const BIG = 320;
const P_MIN = 1;
const P_MAX = 8;
const PRICES = linspace(P_MIN, P_MAX, 280);

interface Person {
  name: string;
  color: string;
  blurb: string;
  make: (income: number) => Buyer;
  income: number;
  incomeRange: [number, number];
}

const PEOPLE: Person[] = [
  {
    name: 'Ana',
    color: '#a78bfa',
    blurb: 'Cobb-Douglas: always spends 30% of her budget on coffee',
    make: (income) => ({ pref: { kind: 'cobb-douglas', a: 0.3 }, income, py: 6 }),
    income: 60,
    incomeRange: [20, 120],
  },
  {
    name: 'Ben',
    color: '#f472b6',
    blurb: 'Quasilinear: buys cups until the next is worth less than its price',
    make: (income) => ({ pref: { kind: 'quasilinear', a: 12 }, income, py: 1 }),
    income: 50,
    incomeRange: [10, 100],
  },
  {
    name: 'Cleo',
    color: '#34d399',
    blurb: 'Perfect substitutes: coffee or tea ($2.50 a cup), whichever is cheaper',
    make: (income) => ({ pref: { kind: 'substitutes', a: 1, b: 1 }, income, py: 2.5 }),
    income: 30,
    incomeRange: [10, 60],
  },
];

/** Forty tea drinkers sharing Cleo's income, each with their own tea price between $1.50 and $5. */
function crowd(income: number): Buyer[] {
  return Array.from({ length: 40 }, (_, i) => ({
    pref: { kind: 'substitutes', a: 1, b: 1 },
    income: income / 40,
    py: 1.5 + (3.5 * (i + 0.5)) / 40,
  }));
}

/** Draw a demand curve, breaking it where quantity jumps. */
function drawDemand(ctx: CanvasRenderingContext2D, view: PlotView, pts: [number, number][], width: number, xMax: number) {
  let run: [number, number][] = [];
  for (const pt of pts) {
    if (run.length && Math.abs(pt[0] - run[run.length - 1][0]) > xMax * 0.08) {
      strokePath(ctx, view, run, { color: ECON.demand, width });
      run = [];
    }
    run.push(pt);
  }
  strokePath(ctx, view, run, { color: ECON.demand, width });
}

/** One buyer's demand curve, with what they buy at the current price. */
function BuyerChart({
  label,
  color,
  curve,
  quantity,
  price,
  active,
  className,
}: {
  label: string;
  color: string;
  curve: [number, number][];
  quantity: number;
  price: number;
  active: boolean;
  className: string;
}) {
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(20, ...curve.map(([q]) => q)) * 1.05;
      const view = makeView({ xMin: -xMax * 0.1, xMax, yMin: -P_MAX * 0.12, yMax: P_MAX * 1.08 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'cups', yLabel: '$' });
      ctx.globalAlpha = active ? 1 : 0.25;
      drawDemand(ctx, view, curve, 2.25, xMax);
      strokePath(ctx, view, [[0, price], [xMax, price]], { color: ECON.price, width: 1, dash: [4, 4] });
      if (active) {
        strokePath(ctx, view, [[0, price], [quantity, price]], { color, width: 4 });
        ctx.beginPath();
        ctx.arc(view.sx(quantity), view.sy(price), 5, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawScreenText(ctx, label, width - 8, 8, { color, align: 'right' });
      drawScreenText(ctx, `${fmt(quantity, 1)} cups`, width - 8, 26, { color: ECON.text, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [label, curve, quantity, price, active]
  );
  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ height: SMALL }}
      role="img"
      aria-label={`${label}: demand curve for coffee; at ${money(price)} the purchase is ${fmt(quantity, 1)} cups.`}
    />
  );
}

export function AddUpTheMarket() {
  const [price, setPrice] = useState(2);
  const [incomes, setIncomes] = useState(PEOPLE.map((p) => p.income));
  const [active, setActive] = useState([true, true, true]);
  const [useCrowd, setUseCrowd] = useState(false);

  const groups = useMemo(
    () => PEOPLE.map((p, i) => (i === 2 && useCrowd ? crowd(incomes[i]) : [p.make(incomes[i])])),
    [incomes, useCrowd]
  );
  const curves = useMemo(() => groups.map((g) => PRICES.map((p) => [marketQuantity(g, p), p] as [number, number])), [groups]);
  const quantity = (i: number, p: number) => (active[i] ? marketQuantity(groups[i], p) : 0);
  const shares = PEOPLE.map((_, i) => quantity(i, price));
  const total = shares.reduce((a, b) => a + b, 0);
  const marketCurve = PRICES.map((p) => [PEOPLE.reduce((s, _, i) => s + quantity(i, p), 0), p] as [number, number]);
  const qMax = Math.max(40, ...marketCurve.map(([q]) => q)) * 1.05;
  const labelOf = (i: number) => (i === 2 && useCrowd ? '40 tea drinkers' : PEOPLE[i].name);

  const { canvasRef: marketRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -qMax * 0.06, xMax: qMax, yMin: -P_MAX * 0.1, yMax: P_MAX * 1.06 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'cups of coffee per month, whole market', yLabel: 'price of coffee ($)' });
      drawDemand(ctx, view, marketCurve, 3, qMax);
      strokePath(ctx, view, [[0, price], [qMax, price]], { color: ECON.price, width: 1, dash: [4, 4] });
      // the market quantity, stacked by buyer
      let x = 0;
      shares.forEach((q, i) => {
        if (q <= 0) return;
        strokePath(ctx, view, [[x, price], [x + q, price]], { color: PEOPLE[i].color, width: 9 });
        x += q;
      });
      ctx.beginPath();
      ctx.arc(view.sx(total), view.sy(price), 6, 0, 2 * Math.PI);
      ctx.fillStyle = ECON.demand;
      ctx.fill();
      drawScreenText(ctx, 'market demand = sum of quantities at each price', width - 10, 10, { color: ECON.demand, align: 'right' });
      drawScreenText(ctx, `${fmt(total, 1)} cups at ${money(price)}`, width - 10, 28, { color: ECON.text, align: 'right' });
    },
    [price, incomes, active, useCrowd]
  );

  const jump = active[2] && !useCrowd && price > 2.3 && price < 2.7;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-3">
        {PEOPLE.map((p, i) => (
          <BuyerChart
            key={p.name}
            label={labelOf(i)}
            color={p.color}
            curve={curves[i]}
            quantity={shares[i]}
            price={price}
            active={active[i]}
            className={`block w-full ${i ? 'border-t sm:border-l sm:border-t-0' : ''}`}
          />
        ))}
      </div>
      <canvas
        ref={marketRef}
        className="block w-full border-t"
        style={{ height: BIG }}
        role="img"
        aria-label={`Market demand for coffee, the horizontal sum of the individual curves. At ${money(price)} the market buys ${fmt(total, 1)} cups.`}
      />
      <DemoControls>
        <LabeledSlider label="Price of coffee" value={price} displayValue={money(price)} min={P_MIN} max={P_MAX} step={0.05} tone="amber" onValueChange={setPrice} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PEOPLE.map((p, i) => (
            <DemoStat key={p.name} value={fmt(shares[i], 1)} label={`${labelOf(i)}, cups`} />
          ))}
          <DemoStat value={fmt(total, 1)} label="market, cups" tone="cyan" />
        </div>
        <DemoCallout tone="cyan">
          {jump ? (
            <>
              Around the tea price of $2.50 Cleo switches completely between coffee and tea, so the market curve{' '}
              <strong>jumps</strong>. Turn on the crowd: forty buyers who each switch at a different tea price add up to a
              smooth curve. Real market demand curves are smooth for the same reason.
            </>
          ) : (
            <>
              Market demand adds individual demands <strong>horizontally</strong>: pick a price, ask every buyer how much
              they want at it, and add up the quantities. Prices are not added. Where a buyer drops out, the market curve
              has a kink or a jump.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          {PEOPLE.map((p, i) => (
            <div key={p.name} className="space-y-2">
              <ToggleButton pressed={active[i]} onPressedChange={(v) => setActive(active.map((a, j) => (j === i ? v : a)))}>
                <span style={{ color: p.color }}>●</span>&nbsp;{p.name} is buying
              </ToggleButton>
              <p className="text-xs text-muted-foreground">{p.blurb}</p>
              <LabeledSlider
                label={`${p.name}'s budget`}
                value={incomes[i]}
                displayValue={money(incomes[i], 0)}
                min={p.incomeRange[0]}
                max={p.incomeRange[1]}
                step={1}
                onValueChange={(v) => setIncomes(incomes.map((x, j) => (j === i ? v : x)))}
              />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={useCrowd} onPressedChange={setUseCrowd}>
            Replace Cleo with 40 tea drinkers
          </ToggleButton>
        </div>
        <DemoNote>
          Each small chart is one buyer&apos;s demand curve, derived from their tastes and budget exactly as in the first
          demo. Ben&apos;s demand does not depend on his budget unless coffee is very cheap, which is the quasilinear
          signature. The crowd shares Cleo&apos;s total budget; their tea prices run evenly from $1.50 to $5.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
