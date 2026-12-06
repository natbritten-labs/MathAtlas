'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { fitMrwAlpha, mrwRelative, mrwSample } from '@/lib/economic-growth/solow';
import { ols } from '@/lib/economic-growth/regression';
import { ECON, TINY_FONT, dot, drawScreenText, frame, line, num } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Mankiw, Romer and Weil's test of the Solow model on the Penn World Table.
 * Each country's steady-state income relative to the United States is
 * predicted from its investment rate and employment growth (1960–2019) and a
 * capital share α that the reader chooses, then set against its actual
 * output per worker in 2019.
 */

const HEIGHT = 400;
const LIM = 4.2;

export function SolowMeetsData() {
  const [alpha, setAlpha] = useState(1 / 3);
  const [schooling, setSchooling] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const sample = useMemo(() => mrwSample(1960, 2019), []);
  const us = sample.find((o) => o.code === 'USA')!;
  const used = sample.filter((o) => !schooling || o.h != null);
  const points = used.map((o) => ({
    code: o.code,
    name: o.name,
    pred: mrwRelative(alpha, o.s, o.n, us.s, us.n) + (schooling ? Math.log((o.h as number) / (us.h as number)) : 0),
    actual: o.logY - us.logY,
  }));
  const best = fitMrwAlpha(sample, schooling);
  const slopeFit = ols(points.map((p) => p.actual), [points.map((p) => p.pred)]);
  const slope = slopeFit ? slopeFit.coef[1] : NaN;
  const sd = (xs: number[]) => {
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
  };
  const spread = sd(points.map((p) => p.pred)) / sd(points.map((p) => p.actual));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: -LIM,
        xMax: 1.2,
        yMin: -LIM,
        yMax: 1.2,
        // ticks at round ratios (the axes are natural logs of the ratio)
        xFormat: (v) => (Math.abs(v) < 1e-9 ? 'US' : `${+Math.exp(v).toPrecision(1)}×`),
        yFormat: (v) => (Math.abs(v) < 1e-9 ? 'US' : `${+Math.exp(v).toPrecision(1)}×`),
        xTicks: [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2].map(Math.log),
        yTicks: [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2].map(Math.log),
        xLabel: 'predicted by Solow, relative to the US (log scale)',
        yLabel: 'actual output per worker 2019, relative to the US',
        pad: [26, 14, 34, 48],
      });
      line(ctx, f, [[-LIM, -LIM], [1.2, 1.2]], ECON.price, { width: 1.2, dash: [5, 4] });
      drawScreenText(ctx, 'perfect prediction', f.X(-3.2) + 6, f.Y(-3.2) + 4, { color: ECON.price, font: TINY_FONT });
      if (slopeFit) {
        line(ctx, f, [[-LIM, slopeFit.coef[0] - LIM * slope], [1.2, slopeFit.coef[0] + 1.2 * slope]], '#34d399', { width: 2 });
      }
      for (const p of points) {
        const sel = p.code === hover;
        dot(ctx, f.X(Math.max(-LIM, Math.min(1.2, p.pred))), f.Y(p.actual), sel ? 5 : 3, sel ? ECON.text : 'rgba(52, 211, 153, 0.7)');
        if (sel || ['CHN', 'IND', 'NER'].includes(p.code))
          drawScreenText(ctx, p.name, f.X(Math.max(-LIM, Math.min(1.2, p.pred))) + 6, f.Y(p.actual) - 3, { color: sel ? ECON.text : ECON.muted, font: TINY_FONT, baseline: 'bottom' });
      }
    },
    [alpha, schooling, hover]
  );

  let verdict: React.ReactNode;
  if (alpha < 0.45) {
    verdict = (
      <>
        With α = {alpha.toFixed(2)}, capital’s share in national accounts, the predictions are squeezed into a narrow band: they span only{' '}
        {Math.round(spread * 100)}% as much variation as actual incomes, and the green fitted line is far steeper than the gold diagonal (slope {num(slope, 1)}).
        Differences in saving and population growth push in the right direction, but are far too weak to explain fiftyfold gaps. Try a larger α.
      </>
    );
  } else if (Math.abs(alpha - (best?.alpha ?? 0)) < 0.04) {
    verdict = (
      <>
        {schooling ? (
          <>
            Near α = {best?.alpha.toFixed(2)}, the best fit with schooling counted, the points line up along the diagonal. Counting human capital lowers the
            capital share the data want, towards what national accounts say capital earns.
          </>
        ) : (
          <>
            Near α = {best?.alpha.toFixed(2)}, the best fit, the points line up along the diagonal. Mankiw, Romer and Weil (1992) found the same, around 0.6,
            but national accounts say capital earns only about a third of income. Their resolution was to count schooling as a second kind of capital: switch
            it on and see what α the data want then.
          </>
        )}
      </>
    );
  } else {
    verdict = (
      <>
        At α = {alpha.toFixed(2)} predictions span {Math.round(spread * 100)}% of the actual spread and the fitted slope is {num(slope, 2)}; a slope of 1 means
        the model gets the size of income gaps right. The best-fitting α here is {best?.alpha.toFixed(2)}.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Predicted against actual income relative to the US for ${points.length} countries, α = ${alpha.toFixed(2)}.`}
        onPointerMove={(e) => {
          const [px, py] = pointerPos(e);
          const w = e.currentTarget.clientWidth;
          const X = (v: number) => 48 + ((v + LIM) / (1.2 + LIM)) * (w - 62);
          const Y = (v: number) => HEIGHT - 34 - ((v + LIM) / (1.2 + LIM)) * (HEIGHT - 60);
          let bestCode: string | null = null;
          let bd = 100;
          for (const p of points) {
            const d = (X(Math.max(-LIM, Math.min(1.2, p.pred))) - px) ** 2 + (Y(p.actual) - py) ** 2;
            if (d < bd) {
              bd = d;
              bestCode = p.code;
            }
          }
          setHover(bestCode);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(points.length)} label="countries" />
          <DemoStat value={num(slope, 2)} label="fitted slope (1 = right size)" tone="emerald" />
          <DemoStat value={`${Math.round(spread * 100)}%`} label="predicted spread ÷ actual" />
          <DemoStat value={best ? best.alpha.toFixed(2) : '—'} label="best-fitting α" tone="amber" />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <LabeledSlider label="Capital share α" value={alpha} displayValue={alpha.toFixed(2)} min={0.1} max={0.8} step={0.01} onValueChange={setAlpha} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={schooling} onPressedChange={setSchooling}>Include schooling (human capital)</ToggleButton>
          <ActionButton onClick={() => best && setAlpha(Math.round(best.alpha * 100) / 100)}>Use the best fit</ActionButton>
          <ActionButton onClick={() => setAlpha(1 / 3)}>α = 1/3</ActionButton>
        </div>
        <DemoNote>
          Penn World Table 11.0, CC BY 4.0. Prediction: <MathText>{'ln(y/y_US) = α/(1−α)·[ln(s/s_US) − ln((n + 0.05)/(n_US + 0.05))]'}</MathText>, with s the average investment share
          1960–2019, n employment growth and g + δ = 0.05 as in MRW; with schooling, plus <MathText>{'ln(h/h_US)'}</MathText> from PWT’s human capital index. Hover a dot to name it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
