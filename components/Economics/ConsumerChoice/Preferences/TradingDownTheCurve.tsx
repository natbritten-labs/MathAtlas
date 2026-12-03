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
import { drawAxes, drawLabel, drawLine, drawScreenText, makeView, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { indifferenceY, mrs, utility, type Preference } from '@/lib/economics/consumer-choice/utility';
import { BAD, GOODS, axisLabel, drawGoodsAxes, drawIndifference, fmt, goodsView, inQuadrant, strokePath } from '../shared/chart';

/**
 * Walk down one indifference curve a cup at a time. Each step trades away
 * just enough of the other good to stay exactly as well off; the bar chart
 * collects those trades. Shrinking bars are diminishing marginal rate of
 * substitution, which is what bows the curve toward the origin.
 */

const HEIGHT = 360;
const STEPS = 10;
const X_MAX = 12;

type Kind = 'cobb-douglas' | 'quasilinear' | 'substitutes';

const SETUPS: Record<Kind, { label: string; pref: Preference; y0: number; yMax: number }> = {
  'cobb-douglas': { label: 'Coffee & books', pref: { kind: 'cobb-douglas', a: 0.5 }, y0: 12, yMax: 13 },
  quasilinear: { label: 'Coffee & everything else', pref: { kind: 'quasilinear', a: 6 }, y0: 24, yMax: 26 },
  substitutes: { label: 'Coffee & tea', pref: { kind: 'substitutes', a: 1, b: 1 }, y0: 12, yMax: 13 },
};

export function TradingDownTheCurve() {
  const [kind, setKind] = useState<Kind>('cobb-douglas');
  const [step, setStep] = useState(3);

  const { pref, y0, yMax } = SETUPS[kind];
  const goods = GOODS[kind];
  const u = utility(pref, 1, y0);
  const ys = Array.from({ length: STEPS + 1 }, (_, i) => indifferenceY(pref, u, 1 + i));
  const drops = ys.slice(0, -1).map((y, i) => y - ys[i + 1]);
  const drop = drops[step - 1];
  const unitY = goods.y.unit === 'dollars' ? '$' : '';
  const amountY = (v: number) => (unitY ? `$${fmt(v, 2)}` : `${fmt(v, 2)} ${goods.y.unit}`);

  const { canvasRef: curveRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, yMax);
      drawGoodsAxes(ctx, view, axisLabel(goods.x), axisLabel(goods.y));
      inQuadrant(ctx, view, () => {
        drawIndifference(ctx, view, pref, u, { width: 2 });
        for (let i = 0; i < STEPS; i++) {
          const x = 1 + i;
          const active = i === step - 1;
          strokePath(ctx, view, [[x, ys[i]], [x, ys[i + 1]]], { color: active ? BAD : 'rgba(244, 63, 94, 0.45)', width: active ? 3.5 : 2 });
          strokePath(ctx, view, [[x, ys[i + 1]], [x + 1, ys[i + 1]]], { color: active ? ECON.text : 'rgba(226, 232, 240, 0.35)', width: active ? 2.5 : 1.25 });
        }
        const x = step;
        const m = mrs(pref, x + 0.5, indifferenceY(pref, u, x + 0.5));
        drawLine(ctx, view, x + 0.5, indifferenceY(pref, u, x + 0.5), -m, { color: 'rgba(240, 171, 252, 0.5)', width: 1, dash: [5, 5] });
      });
      drawLabel(ctx, view, `give up ${amountY(drop)}`, step, (ys[step - 1] + ys[step]) / 2, { dx: -8, dy: 0, align: 'right', baseline: 'middle', color: BAD });
      drawLabel(ctx, view, `+1 cup`, step + 0.5, ys[step], { dx: 0, dy: 6, align: 'center', baseline: 'top' });
      drawScreenText(ctx, 'every corner of the staircase is equally good', width - 10, 10, { color: ECON.indifference, align: 'right' });
    },
    [kind, step]
  );

  const { canvasRef: barsRef } = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(...drops) * 1.15;
      const view = makeView({ xMin: 1.1, xMax: STEPS + 1.9, yMin: -top * 0.1, yMax: top }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'which cup', yLabel: `${goods.y.unit} given up`, xStep: 1 });
      drops.forEach((d, i) => {
        // bar i is the trade for cup i + 2
        const x = i + 2;
        ctx.fillStyle = i === step - 1 ? BAD : 'rgba(244, 63, 94, 0.45)';
        const w = Math.min(view.scaleX * 0.6, 40);
        ctx.fillRect(view.sx(x) - w / 2, view.sy(d), w, view.sy(0) - view.sy(d));
      });
      drawScreenText(ctx, `price you'd pay for cup ${step + 1}: ${amountY(drop)}`, width - 10, 10, { color: BAD, align: 'right' });
    },
    [kind, step]
  );

  const shrinking = drops[0] > drops[STEPS - 1] * 1.01;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={curveRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`A staircase down an indifference curve, one cup of coffee at a time, starting from 1 cup and ${amountY(y0)}.`}
        />
        <canvas
          ref={barsRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Bar chart of how much of the other good is given up for each extra cup: ${drops.map((d) => fmt(d, 2)).join(', ')}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pair of goods" options={(Object.keys(SETUPS) as Kind[]).map((k) => ({ value: k, label: SETUPS[k].label }))} value={kind} onValueChange={setKind} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={amountY(drops[0])} label="given up for the 2nd cup" tone="rose" />
          <DemoStat value={amountY(drop)} label={`given up for cup ${step + 1}`} tone="rose" />
          <DemoStat value={amountY(drops[STEPS - 1])} label={`given up for cup ${STEPS + 1}`} tone="rose" />
        </div>
        <DemoCallout tone="rose">
          {shrinking ? (
            <>
              Going from {step} to {step + 1} cups, you would give up at most <strong>{amountY(drop)}</strong> and feel no
              worse off. Each cup is worth less than the last in terms of the other good: the{' '}
              <em>marginal rate of substitution</em> diminishes as you move down the curve, and that is exactly what bends it
              into a bowl shape.
            </>
          ) : (
            <>
              Every cup costs the same {amountY(drop)}: for perfect substitutes the MRS is constant, the bars are all the
              same height and the indifference curve is a straight line.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Step down the curve" value={step} displayValue={`cup ${step} → ${step + 1}`} min={1} max={STEPS} step={1} tone="rose" onValueChange={setStep} />
        <DemoNote>
          The dashed line is the tangent at the middle of the highlighted step; its slope is minus the MRS, the exchange
          rate for a very small extra amount of coffee. Each bar is that rate averaged over a whole cup.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
