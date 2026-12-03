'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawArrow, drawPoint, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  quantityDemanded,
  quantitySupplied,
  shiftDemand,
  shiftSupply,
  type LinearDemand,
  type LinearSupply,
} from '@/lib/economics/supply-and-demand/curves';
import {
  SMALL_FONT,
  approach,
  clearChart,
  drawDemandCurve,
  drawGuides,
  drawPriceLine,
  drawSupplyCurve,
  marketView,
  drawMarketAxes,
  money,
  num,
} from './marketChart';

/**
 * "A change in quantity demanded" versus "a change in demand". A change in
 * the good's own price slides the point along the curve; a change in anything
 * else that matters to buyers (or sellers) moves the whole curve. Each
 * scenario starts from the same coffee market at $3 a cup.
 */

const HEIGHT = 380;
const Q_MAX = 22;
const P_MAX = 9;
const BASE_PRICE = 3;
const BASE_DEMAND: LinearDemand = { a: 8, b: 0.5 };
const BASE_SUPPLY: LinearSupply = { c: 1, d: 0.2 };

type Side = 'demand' | 'supply';

interface Scenario {
  id: string;
  label: string;
  kind: 'move' | 'shift';
  /** new price for a move; sideways shift in thousands of cups for a shift */
  amount: number;
  /** the determinant at work */
  factor: string;
  why: string;
}

const DEMAND_SCENARIOS: Scenario[] = [
  { id: 'up', label: 'Coffee rises to $4', kind: 'move', amount: 4, factor: 'The good’s own price', why: 'Only the price of coffee changed, so buyers slide up along the same curve and buy fewer cups. Economists call this a fall in quantity demanded, not a fall in demand.' },
  { id: 'down', label: 'Coffee falls to $2', kind: 'move', amount: 2, factor: 'The good’s own price', why: 'A cheaper cup tempts more buyers: a movement down the curve, an increase in quantity demanded.' },
  { id: 'income', label: 'Incomes rise', kind: 'shift', amount: 3, factor: 'Income', why: 'With more to spend, people buy more coffee at every price, as they do for most goods (normal goods). For an inferior good, such as instant coffee for some buyers, demand would shift left instead.' },
  { id: 'tea', label: 'Tea gets dearer', kind: 'shift', amount: 2, factor: 'Price of a substitute', why: 'Tea and coffee are substitutes: when tea costs more, some tea drinkers switch, so demand for coffee rises at every price.' },
  { id: 'milk', label: 'Milk gets dearer', kind: 'shift', amount: -2, factor: 'Price of a complement', why: 'Milk is a complement for the many who drink lattes. Dearer milk makes a latte dearer as a whole, so demand for coffee falls at every price.' },
  { id: 'study', label: 'A study praises coffee', kind: 'shift', amount: 3, factor: 'Tastes and information', why: 'Good news about health changes what people want: more cups at every price.' },
  { id: 'summer', label: 'Students leave for summer', kind: 'shift', amount: -4, factor: 'Number of buyers', why: 'Fewer buyers in town means fewer cups wanted at every price; market demand is the sum over the people who are there.' },
  { id: 'expect', label: 'Prices expected to rise', kind: 'shift', amount: 1.5, factor: 'Expectations', why: 'If people expect coffee (here, beans for home) to cost more next month, they stock up now: demand today shifts right.' },
];

const SUPPLY_SCENARIOS: Scenario[] = [
  { id: 'up', label: 'Coffee rises to $4', kind: 'move', amount: 4, factor: 'The good’s own price', why: 'A higher price makes dearer cups worth brewing, so cafés slide up along the same supply curve: an increase in quantity supplied.' },
  { id: 'down', label: 'Coffee falls to $2', kind: 'move', amount: 2, factor: 'The good’s own price', why: 'At $2 the costliest cups no longer pay for themselves; quantity supplied falls along the curve.' },
  { id: 'tech', label: 'Faster espresso machines', kind: 'shift', amount: 4, factor: 'Technology', why: 'Better machines cut the cost of each extra cup, so cafés offer more at every price: supply shifts right (equivalently, down).' },
  { id: 'frost', label: 'Frost in Brazil', kind: 'shift', amount: -4, factor: 'Input prices', why: 'A frost destroys part of the bean harvest, beans cost more, and every cup costs more to make: supply shifts left.' },
  { id: 'wages', label: 'Baristas’ wages rise', kind: 'shift', amount: -2, factor: 'Input prices', why: 'Labour is an input too. Higher wages raise the cost of every cup, shifting supply left.' },
  { id: 'open', label: 'New cafés open', kind: 'shift', amount: 3, factor: 'Number of sellers', why: 'More sellers means more cups offered at every price; market supply is the sum over all cafés.' },
  { id: 'tax', label: '50¢ tax per cup', kind: 'shift', amount: -2.5, factor: 'Taxes and regulation', why: 'A tax on each cup sold works like a higher cost: supply shifts up by exactly 50¢, which on this curve is 2.5 thousand cups to the left.' },
  { id: 'boba', label: 'Bubble tea booms', kind: 'shift', amount: -2, factor: 'Prices of other outputs', why: 'Cafés can use the same counter and staff to make bubble tea. When it sells for more, some switch over, and coffee supply shifts left.' },
];

export function ShiftOrMove({ side }: { side: Side }) {
  const isDemand = side === 'demand';
  const scenarios = isDemand ? DEMAND_SCENARIOS : SUPPLY_SCENARIOS;
  const color = isDemand ? ECON.demand : ECON.supply;
  const [active, setActive] = useState<Scenario | null>(null);
  const [shown, setShown] = useState({ dq: 0, p: BASE_PRICE });
  const target = {
    dq: active?.kind === 'shift' ? active.amount : 0,
    p: active?.kind === 'move' ? active.amount : BASE_PRICE,
  };
  const moving = shown.dq !== target.dq || shown.p !== target.p;

  useAnimationFrame((dt) => {
    setShown((s) => ({ dq: approach(s.dq, target.dq, dt, 4), p: approach(s.p, target.p, dt, 4) }));
  }, moving);

  const D0 = BASE_DEMAND;
  const S0 = BASE_SUPPLY;
  const D1 = shiftDemand(D0, shown.dq);
  const S1 = shiftSupply(S0, shown.dq);
  const q0 = isDemand ? quantityDemanded(D0, BASE_PRICE) : quantitySupplied(S0, BASE_PRICE);
  const q = isDemand ? quantityDemanded(D1, shown.p) : quantitySupplied(S1, shown.p);
  const finalQ = isDemand
    ? quantityDemanded(shiftDemand(D0, target.dq), target.p)
    : quantitySupplied(shiftSupply(S0, target.dq), target.p);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Thousand cups per day', yLabel: 'Price per cup ($)' });
      const shifted = Math.abs(shown.dq) > 1e-3;
      if (isDemand) {
        if (shifted) drawDemandCurve(ctx, view, D0, { alpha: 0.35, dash: [6, 5], width: 2 });
        drawDemandCurve(ctx, view, D1, { label: shifted ? 'D₁' : 'D' });
      } else {
        if (shifted) drawSupplyCurve(ctx, view, S0, { alpha: 0.35, dash: [6, 5], width: 2 });
        drawSupplyCurve(ctx, view, S1, { label: shifted ? 'S₁' : 'S' });
      }
      if (shifted) {
        drawScreenText(ctx, isDemand ? 'D₀' : 'S₀', view.sx(isDemand ? quantityDemanded(D0, 7.4) : quantitySupplied(S0, 4.6)) + 6, view.sy(isDemand ? 7.4 : 4.6), {
          color, font: SMALL_FONT, baseline: 'middle',
        });
        // the shift happens at every price
        for (const p of isDemand ? [1.5, 5, 6.5] : [2, 3.8, 5]) {
          const a = isDemand ? quantityDemanded(D0, p) : quantitySupplied(S0, p);
          const b = isDemand ? quantityDemanded(D1, p) : quantitySupplied(S1, p);
          if (Math.abs(b - a) > 0.4 && p !== BASE_PRICE) drawArrow(ctx, view, a, p, b, p, { color: 'rgba(226, 232, 240, 0.45)', width: 1.5, head: 7 });
        }
      }
      drawPriceLine(ctx, view, shown.p, { label: `price ${money(shown.p)}` });
      drawGuides(ctx, view, q, shown.p);
      if (Math.abs(q - q0) > 0.05 || Math.abs(shown.p - BASE_PRICE) > 0.01) {
        drawPoint(ctx, view, q0, BASE_PRICE, { color: ECON.muted, r: 5, hollow: true });
        drawArrow(ctx, view, q0, BASE_PRICE, q, shown.p, { color: ECON.price, width: 2, head: 9 });
      }
      drawPoint(ctx, view, q, shown.p, { color, r: 7 });
    },
    [shown, side]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Coffee ${side} curve. ${active ? active.label : 'Starting market'}: at ${money(target.p)} the quantity ${isDemand ? 'demanded' : 'supplied'} is ${num(finalQ, 1)} thousand cups.`}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {scenarios.map((s) => (
            <ActionButton key={s.id} primary={active?.id === s.id} onClick={() => setActive(s)}>
              {s.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setActive(null)} disabled={!active}>
            Back to the start
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={money(target.p)} label="price per cup" tone="amber" />
          <DemoStat value={num(finalQ, 1)} label={`thousand cups ${isDemand ? 'demanded' : 'supplied'}`} tone={isDemand ? 'cyan' : 'orange'} />
          <DemoStat
            value={active ? (active.kind === 'move' ? 'move along' : finalQ > q0 ? 'shift right' : 'shift left') : '–'}
            label="what happens to the curve"
          />
        </div>
        <DemoCallout tone={isDemand ? 'cyan' : 'orange'}>
          {active ? (
            <>
              <strong>{active.factor}.</strong> {active.why}
            </>
          ) : (
            <>
              Coffee sells for $3 and {num(q0, 0)} thousand cups a day are {isDemand ? 'demanded' : 'supplied'}. Pick a piece of news and
              watch whether the point slides along the curve or the curve itself moves.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each scenario starts from the same market and holds everything else fixed (economists say ceteris paribus).
          The shifts are illustrative sizes, not estimates.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
