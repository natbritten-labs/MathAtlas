'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawAxes, drawScreenText, makeView, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle } from '@/lib/economics/consumer-choice/choice';
import { demandCurve, linspace, priceElasticity } from '@/lib/economics/consumer-choice/paths';
import type { Preference } from '@/lib/economics/consumer-choice/utility';
import { fmt, glowPoint, inQuadrant, money, strokePath } from '../shared/chart';

/**
 * Movement along a demand curve versus a shift of the curve. Coffee's own
 * price moves the buyer along the curve; income and the price of a related
 * good move the whole curve. With CES tastes the elasticity of substitution
 * σ decides which way the other good's price pushes: σ > 1 makes the goods
 * substitutes, σ < 1 complements, and σ = 1 (Cobb-Douglas) leaves coffee
 * demand untouched.
 */

const HEIGHT = 380;
const P_MIN = 1;
const P_MAX = 8;
const X_MAX = 60;
const A = 0.4;
const REF = { income: 60, py: 3 };

type Other = 'tea' | 'books' | 'croissants';

const OTHERS: Record<Other, { label: string; sigma: number; name: string }> = {
  tea: { label: 'Tea (substitute)', sigma: 3, name: 'tea' },
  books: { label: 'Books (unrelated)', sigma: 1, name: 'books' },
  croissants: { label: 'Croissants (complement)', sigma: 0.3, name: 'croissants' },
};

export function WhatMovesTheCurve() {
  const [other, setOther] = useState<Other>('tea');
  const [sigma, setSigma] = useState(OTHERS.tea.sigma);
  const [px, setPx] = useState(3);
  const [income, setIncome] = useState(REF.income);
  const [py, setPy] = useState(REF.py);

  const pref: Preference = { kind: 'ces', a: A, sigma };
  const prices = useMemo(() => linspace(P_MIN, P_MAX, 200), []);
  const reference = useMemo(() => demandCurve({ kind: 'ces', a: A, sigma }, { px: 1, ...REF }, prices), [sigma, prices]);
  const current = useMemo(() => demandCurve({ kind: 'ces', a: A, sigma }, { px: 1, py, income }, prices), [sigma, py, income, prices]);
  const budget = { px, py, income };
  const x = bestBundle(pref, budget).x;
  const xRef = bestBundle(pref, { px, ...REF }).x;
  const ownElasticity = priceElasticity(pref, budget);
  const h = 1e-4;
  const crossElasticity =
    ((bestBundle(pref, { ...budget, py: py * (1 + h) }).x - bestBundle(pref, { ...budget, py: py * (1 - h) }).x) / (2 * h * py)) * (py / x);
  const otherName = OTHERS[other].name;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -X_MAX * 0.07, xMax: X_MAX, yMin: -P_MAX * 0.1, yMax: P_MAX * 1.06 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'coffee (cups per month)', yLabel: 'price of coffee ($)' });
      inQuadrant(ctx, view, () => {
        strokePath(ctx, view, reference.map(([p, q]) => [q, p]), { color: 'rgba(56, 189, 248, 0.4)', width: 2, dash: [6, 5] });
        strokePath(ctx, view, current.map(([p, q]) => [q, p]), { color: ECON.demand, width: 3 });
        strokePath(ctx, view, [[0, px], [x, px]], { color: 'rgba(253, 230, 138, 0.45)', width: 1, dash: [3, 4] });
      });
      glowPoint(ctx, view, Math.min(x, X_MAX), px, ECON.demand, 6);
      drawScreenText(ctx, 'demand now', width - 10, 10, { color: ECON.demand, align: 'right' });
      drawScreenText(ctx, `starting curve: ${money(REF.income, 0)} income, ${otherName} ${money(REF.py)}`, width - 10, 28, {
        color: 'rgba(56, 189, 248, 0.6)',
        align: 'right',
      });
    },
    [sigma, px, income, py, other]
  );

  const shift = Math.abs(x - xRef) / Math.max(xRef, 1e-9);
  const relation =
    sigma > 1.02
      ? `With σ = ${fmt(sigma, 2)} > 1, coffee and ${otherName} are gross substitutes: a dearer ${otherName === 'books' ? 'book' : otherName} pushes the buyer toward coffee and shifts coffee demand right.`
      : sigma < 0.98
        ? `With σ = ${fmt(sigma, 2)} < 1, coffee and ${otherName} are gross complements: a dearer ${otherName === 'books' ? 'book' : otherName} makes the pair cost more, and coffee demand shifts left.`
        : `With σ = 1 (Cobb-Douglas) the buyer spends a fixed share on coffee whatever ${otherName} costs, so its price leaves coffee demand exactly where it was.`;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Demand curve for coffee with income ${money(income, 0)} and ${otherName} at ${money(py)}, compared with the starting curve. At ${money(px)} the buyer wants ${fmt(x, 1)} cups.`}
      />
      <DemoControls>
        <OptionGroup
          aria-label="The other good"
          options={(Object.keys(OTHERS) as Other[]).map((o) => ({ value: o, label: OTHERS[o].label }))}
          value={other}
          onValueChange={(o) => {
            setOther(o);
            setSigma(OTHERS[o].sigma);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(x, 1)} label="cups demanded" tone="cyan" />
          <DemoStat value={fmt(ownElasticity, 2)} label="own-price elasticity" />
          <DemoStat value={fmt(crossElasticity, 2)} label={`cross-price elasticity with ${otherName}`} />
          <DemoStat value="1.00" label="income elasticity" />
        </div>
        <DemoCallout tone="cyan">
          {shift < 0.005 ? (
            <>
              Moving the coffee price slides the point <strong>along</strong> the curve: that is a change in quantity
              demanded. Move income or the {otherName} price and the <strong>whole curve shifts</strong>: that is a change
              in demand. {relation}
            </>
          ) : (
            <>
              The curve has shifted {x > xRef ? 'right' : 'left'}: at {money(px)} the buyer now wants {fmt(x, 1)} cups
              instead of {fmt(xRef, 1)}. {relation}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Price of coffee (moves along)" value={px} displayValue={money(px)} min={P_MIN} max={P_MAX} step={0.05} tone="amber" onValueChange={setPx} />
          <LabeledSlider label="Income (shifts)" value={income} displayValue={money(income, 0)} min={20} max={120} step={1} onValueChange={setIncome} />
          <LabeledSlider label={`Price of ${otherName} (shifts)`} value={py} displayValue={money(py)} min={1} max={8} step={0.05} onValueChange={setPy} />
          <LabeledSlider
            label={other === 'books' ? 'Elasticity of substitution σ (fixed at 1 for unrelated goods)' : 'Elasticity of substitution σ'}
            value={sigma}
            displayValue={fmt(sigma, 2)}
            min={0.2}
            max={4}
            step={0.05}
            tone="fuchsia"
            disabled={other === 'books'}
            onValueChange={setSigma}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setIncome(REF.income);
              setPy(REF.py);
            }}
          >
            Back to the starting curve
          </ActionButton>
        </div>
        <DemoNote>
          Tastes are CES, U = (0.4·x<sup>ρ</sup> + 0.6·y<sup>ρ</sup>)<sup>1/ρ</sup> with ρ = 1 − 1/σ. These tastes are
          homothetic, so doubling income doubles every purchase: the income elasticity is exactly 1 and coffee is a normal
          good.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
