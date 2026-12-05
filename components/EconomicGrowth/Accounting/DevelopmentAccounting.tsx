'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { allLevelAccounts, factorShareOfVariance } from '@/lib/economic-growth/accounting';
import { ECON, PART, TINY_FONT, dot, drawScreenText, frame, line, pct } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Development accounting for 2019: each country's output per worker
 * relative to the US against the part that capital and schooling would
 * produce on their own. Points far below the diagonal are poor mainly
 * because of low productivity.
 */

const HEIGHT = 380;

export function DevelopmentAccounting() {
  const [alpha, setAlpha] = useState(1 / 3);
  const [focus, setFocus] = useState('IND');
  const rows = useMemo(() => allLevelAccounts(2019, alpha), [alpha]);
  const success = useMemo(() => factorShareOfVariance(2019, alpha), [alpha]);
  const sel = rows.find((r) => r.code === focus) ?? rows[0];

  const view = { xMin: 0.005, xMax: 3, yMin: 0.05, yMax: 3 };
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        ...view,
        xLog: true,
        yLog: true,
        xTicks: [0.01, 0.03, 0.1, 0.3, 1, 3],
        yTicks: [0.05, 0.1, 0.3, 1, 3],
        xFormat: (v) => (v >= 1 ? `${v}×` : `${Math.round(v * 100)}%`),
        yFormat: (v) => (v >= 1 ? `${v}×` : `${Math.round(v * 100)}%`),
        xLabel: 'output per worker, % of US',
        yLabel: 'what capital and schooling alone predict, % of US',
        pad: [30, 14, 34, 48],
      });
      line(ctx, f, [[0.05, 0.05], [3, 3]], 'rgba(226, 232, 240, 0.45)', { width: 1.2, dash: [5, 4] });
      drawScreenText(ctx, 'same TFP as the US', f.X(0.3), f.Y(0.3) + 10, { color: ECON.muted, font: TINY_FONT });
      for (const r of rows) {
        const kh = r.capitalTerm * r.humanTerm;
        if (r.output < view.xMin || r.output > view.xMax || kh < view.yMin || kh > view.yMax) continue;
        const on = r.code === sel?.code;
        dot(ctx, f.X(r.output), f.Y(kh), on ? 6 : 3.2, on ? PART.tfp : 'rgba(167, 139, 250, 0.7)', on ? ECON.background : undefined);
        if (on || ['USA', 'CHN', 'NER', 'COD'].includes(r.code)) {
          drawScreenText(ctx, r.name, f.X(r.output) + 7, f.Y(kh) - 3, { color: on ? ECON.text : ECON.muted, baseline: 'bottom', font: TINY_FONT });
        }
      }
    },
    [alpha, focus, rows],
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Development accounting scatter for ${rows.length} countries in 2019. Factors explain ${pct(success.success, 0)} of the variance.`}
        onPointerDown={(e) => {
          const [px, py] = pointerPos(e);
          const w = e.currentTarget.clientWidth;
          const h = e.currentTarget.clientHeight;
          const X = (v: number) => 48 + ((Math.log(v) - Math.log(view.xMin)) / (Math.log(view.xMax) - Math.log(view.xMin))) * (w - 62);
          const Y = (v: number) => h - 34 - ((Math.log(v) - Math.log(view.yMin)) / (Math.log(view.yMax) - Math.log(view.yMin))) * (h - 64);
          let best = focus;
          let bd = 14;
          for (const r of rows) {
            const d = Math.hypot(X(r.output) - px, Y(r.capitalTerm * r.humanTerm) - py);
            if (d < bd) {
              bd = d;
              best = r.code;
            }
          }
          setFocus(best);
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sel ? pct(sel.output, 0) : '—'} label={sel ? `${sel.name}: output per worker vs US` : ''} />
          <DemoStat value={sel ? `${sel.capitalTerm.toFixed(2)}×` : '—'} label="capital-intensity term" tone="orange" />
          <DemoStat value={sel ? `${sel.humanTerm.toFixed(2)}×` : '—'} label="schooling term" tone="violet" />
          <DemoStat value={sel ? `${sel.tfpTerm.toFixed(2)}×` : '—'} label="productivity term" tone="emerald" />
        </div>
        <DemoCallout>
          {sel && (
            <>
              {sel.name} produces {pct(sel.output, 0)} of US output per worker. Capital intensity contributes a factor of {sel.capitalTerm.toFixed(2)} and
              schooling {sel.humanTerm.toFixed(2)}; productivity has to make up the rest, a factor of {sel.tfpTerm.toFixed(2)}. Across all{' '}
              {success.n} countries, capital and schooling account for {success.success < 0.5 ? 'only ' : ''}{pct(success.success, 0)} of the variance of log income
              {success.success < 0.5
                ? `${alpha > 0.45 ? ', even with capital given this large a share' : ''}. Most of the gap between rich and poor is productivity.`
                : ', but only because capital is given an implausibly large share; at the measured share of about a third, productivity dominates.'}
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Capital share α" value={alpha} displayValue={alpha.toFixed(2)} min={0.2} max={0.6} step={0.01} onValueChange={setAlpha} />
        <DemoNote>
          Penn World Table 11.0, 2019: output per person engaged at chained PPPs, capital–output ratio at current PPPs, and the human-capital index.
          Output splits exactly as <MathText>{'(K/Y)^(α/(1−α)) × h × A^(1/(1−α))'}</MathText>, the form used by Klenow and Rodríguez-Clare (1997). The share explained is
          Caselli’s (2005) “success” measure, var(log of capital × schooling term) ÷ var(log output). Click a dot to pick a country.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
