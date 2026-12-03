'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawLabel, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle } from '@/lib/economics/consumer-choice/choice';
import { mapLevels, marginalUtilities, mrs, type Preference } from '@/lib/economics/consumer-choice/utility';
import {
  CHOSEN,
  GOODS,
  axisLabel,
  drawBudgetLine,
  drawGoodsAxes,
  drawIndifference,
  drawIndifferenceMap,
  fmt,
  glowPoint,
  goodsView,
  inQuadrant,
  money,
  shadeBudgetSet,
  strokePath,
} from '../shared/chart';

/**
 * The tangency rule MRS = px / py is not the whole story. With perfect
 * substitutes the best bundle is usually a corner; with perfect complements
 * it is the kink of an L; with quasilinear tastes and little income it is a
 * corner too. One rule covers every case: no affordable swap can help.
 */

const HEIGHT = 380;
const X_MAX = 20;

type Kind = 'cobb-douglas' | 'substitutes' | 'complements' | 'quasilinear';

const SETUPS: Record<Kind, { label: string; pref: Preference; yMax: number; pyFixed?: boolean }> = {
  'cobb-douglas': { label: 'Coffee & books', pref: { kind: 'cobb-douglas', a: 0.5 }, yMax: 12 },
  substitutes: { label: 'Coffee & tea', pref: { kind: 'substitutes', a: 1, b: 1 }, yMax: 20 },
  complements: { label: 'Coffee & milk', pref: { kind: 'complements', a: 1, b: 1 }, yMax: 20 },
  quasilinear: { label: 'Coffee & everything else', pref: { kind: 'quasilinear', a: 8 }, yMax: 40, pyFixed: true },
};

export function CornersAndKinks() {
  const [kind, setKind] = useState<Kind>('substitutes');
  const [income, setIncome] = useState(30);
  const [px, setPx] = useState(2.5);
  const [pyByKind, setPyByKind] = useState<Record<Kind, number>>({ 'cobb-douglas': 5, substitutes: 3, complements: 1, quasilinear: 1 });

  const { pref, yMax, pyFixed } = SETUPS[kind];
  const py = pyByKind[kind];
  const goods = GOODS[kind];
  const budget = { px, py, income };
  const best = bestBundle(pref, budget);
  const ratio = px / py;
  const [mux, muy] = marginalUtilities(pref, Math.max(best.x, 1e-3), Math.max(best.y, 1e-3));
  const m = mrs(pref, Math.max(best.x, 1e-6), best.y);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, yMax);
      drawGoodsAxes(ctx, view, axisLabel(goods.x), axisLabel(goods.y));
      inQuadrant(ctx, view, () => {
        shadeBudgetSet(ctx, view, budget, 'rgba(192, 132, 252, 0.1)');
        drawIndifferenceMap(ctx, view, pref, mapLevels(pref, X_MAX, yMax, 8), 0.22);
        if (best.solution === 'tie') strokePath(ctx, view, [[0, income / py], [income / px, 0]], { color: CHOSEN, width: 6 });
        drawBudgetLine(ctx, view, budget);
        drawIndifference(ctx, view, pref, best.utility, { width: 2.75 });
      });
      glowPoint(ctx, view, best.x, Math.min(best.y, yMax), CHOSEN, 7);
      const tag = { interior: 'tangency', 'x-only': 'corner', 'y-only': 'corner', kink: 'kink', tie: 'the whole line ties' }[best.solution];
      drawLabel(ctx, view, tag, best.x, Math.min(best.y, yMax), { dx: 10, dy: -10, color: CHOSEN });
      drawScreenText(ctx, `${money(px)} × ${goods.x.unit} + ${money(py)} × ${goods.y.unit} = ${money(income, 0)}`, width - 10, 10, { color: ECON.budget, align: 'right' });
    },
    [kind, income, px, py]
  );

  const perDollarX = mux / px;
  const perDollarY = muy / py;

  const story: Record<Kind, React.ReactNode> = {
    'cobb-douglas': (
      <>
        A <strong>tangency</strong>: the indifference curve and the budget line have the same slope, MRS = px / py ={' '}
        {fmt(ratio, 2)}. Cobb-Douglas curves never touch the axes, so the best bundle always has some of both goods.
      </>
    ),
    substitutes:
      best.solution === 'tie' ? (
        <>
          Coffee and tea give the same utility per dollar, so the indifference curve lies right on top of the budget line.
          Every bundle on it is best. Nudge either price and the whole choice snaps to one corner.
        </>
      ) : (
        <>
          A <strong>corner</strong>. To this buyer a cup of coffee and a cup of tea are interchangeable, so they buy
          whichever is cheaper per cup and none of the other. The MRS (always 1) never equals the price ratio{' '}
          {fmt(ratio, 2)}, and no tangency exists. Drag the coffee price past {money(py)} and watch the choice jump.
        </>
      ),
    complements: (
      <>
        A <strong>kink</strong>. Each coffee needs exactly one portion of milk, so the buyer buys them together, at a
        combined price of {money(px + py)}: {fmt(best.x, 2)} of each. At the corner of the L the MRS is undefined, and any
        price ratio fits through it. Prices change how many pairs are bought, never the mix.
      </>
    ),
    quasilinear:
      best.solution === 'x-only' ? (
        <>
          A <strong>corner</strong>. Coffee is worth more than {money(px)} a cup to this buyer for every cup the budget
          allows, so all {money(income, 0)} goes on coffee and nothing is left for everything else. Raise income past{' '}
          {money(px * Math.pow(8 / (2 * px), 2), 0)} and the tangency appears.
        </>
      ) : (
        <>
          A <strong>tangency</strong> at {fmt(best.x, 2)} cups, the amount where the next cup is worth exactly its price,
          a / (2√x) = {money(px)}. Every extra dollar of income now goes to everything else: coffee does not change with
          income at all.
        </>
      ),
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${SETUPS[kind].label}: the best affordable bundle is ${fmt(best.x, 2)} ${goods.x.unit} and ${fmt(best.y, 2)} ${goods.y.unit}, a ${best.solution} solution.`}
      />
      <DemoControls>
        <OptionGroup aria-label="Pair of goods" options={(Object.keys(SETUPS) as Kind[]).map((k) => ({ value: k, label: SETUPS[k].label }))} value={kind} onValueChange={setKind} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(best.x, 1)}, ${fmt(best.y, 1)}`} label={`best bundle (${goods.x.unit}, ${goods.y.unit})`} tone="amber" />
          <DemoStat value={Number.isNaN(m) ? 'undefined' : m === Infinity ? '∞' : fmt(m, 2)} label="MRS at the best bundle" tone="fuchsia" />
          <DemoStat value={fmt(ratio, 2)} label="price ratio px / py" tone="violet" />
          <DemoStat
            value={kind === 'complements' ? '—' : `${fmt(perDollarX, 2)} vs ${fmt(perDollarY, 2)}`}
            label={`utility per dollar: ${goods.x.name.toLowerCase()} vs ${goods.y.name.toLowerCase()}`}
          />
        </div>
        <DemoCallout tone="amber">{story[kind]}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Income" value={income} displayValue={money(income, 0)} min={4} max={40} step={1} onValueChange={setIncome} />
          <LabeledSlider label={`Price of ${goods.x.name.toLowerCase()}`} value={px} displayValue={money(px)} min={1} max={6} step={0.05} onValueChange={setPx} />
          <LabeledSlider
            label={`Price of ${goods.y.name.toLowerCase()}`}
            value={py}
            displayValue={money(py)}
            min={pyFixed ? 1 : kind === 'complements' ? 0.5 : 2}
            max={pyFixed ? 1 : 6}
            step={0.05}
            disabled={pyFixed}
            onValueChange={(v) => setPyByKind({ ...pyByKind, [kind]: v })}
          />
        </div>
        <DemoNote>
          At any best bundle no affordable swap helps. In the interior that forces MRS = px / py, equivalently equal
          utility per dollar on both goods. At a corner it only requires that the good you skip gives less utility per
          dollar than the one you buy. {pyFixed ? 'For “everything else”, a unit is a dollar, so its price is fixed at $1.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
