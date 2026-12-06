'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { allLevelAccounts, factorShareOfVariance } from '@/lib/economic-growth/accounting';
import { ECON, PART, TINY_FONT, dot, drawScreenText, frame, line, pct, tag } from '../shared/chart';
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

  // the axes stretch to fit every country at the chosen α
  const view = useMemo(() => {
    const kh = rows.map((r) => r.capitalTerm * r.humanTerm);
    const xs = rows.map((r) => r.output);
    return {
      xMin: Math.min(0.01, ...xs.map((v) => v / 1.3)),
      xMax: Math.max(3, ...xs.map((v) => v * 1.3)),
      yMin: Math.min(0.05, ...kh.map((v) => v / 1.3)),
      yMax: Math.max(3, ...kh.map((v) => v * 1.3)),
    };
  }, [rows]);
  const frameRef = useRef<{ X: (v: number) => number; Y: (v: number) => number } | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        ...view,
        xLog: true,
        yLog: true,
        xTicks: [0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10].filter((v) => v >= view.xMin && v <= view.xMax),
        yTicks: [0.03, 0.1, 0.3, 1, 3, 10].filter((v) => v >= view.yMin && v <= view.yMax),
        xFormat: (v) => (v >= 1 ? `${v}×` : `${+(v * 100).toPrecision(1)}%`),
        yFormat: (v) => (v >= 1 ? `${v}×` : `${+(v * 100).toPrecision(1)}%`),
        xLabel: 'output per worker, % of US',
        yLabel: 'what capital and schooling alone predict, % of US',
        pad: [30, 14, 34, 48],
      });
      frameRef.current = f;
      const lo = Math.max(view.xMin, view.yMin);
      const hi = Math.min(view.xMax, view.yMax);
      line(ctx, f, [[lo, lo], [hi, hi]], 'rgba(226, 232, 240, 0.45)', { width: 1.2, dash: [5, 4] });
      drawScreenText(ctx, 'same TFP as the US', f.X(0.3), f.Y(0.3) + 10, { color: ECON.muted, font: TINY_FONT });
      // dots first, then labels on boxes so later dots do not cover them
      const labels: { x: number; y: number; name: string; on: boolean }[] = [];
      for (const r of rows) {
        const kh = r.capitalTerm * r.humanTerm;
        if (r.output < view.xMin || r.output > view.xMax || kh < view.yMin || kh > view.yMax) continue;
        const on = r.code === sel?.code;
        if (on) continue;
        dot(ctx, f.X(r.output), f.Y(kh), 3.2, 'rgba(167, 139, 250, 0.7)');
        if (['USA', 'CHN', 'NER', 'COD'].includes(r.code)) labels.push({ x: f.X(r.output), y: f.Y(kh), name: r.name, on });
      }
      if (sel) {
        const kh = sel.capitalTerm * sel.humanTerm;
        if (sel.output >= view.xMin && sel.output <= view.xMax && kh >= view.yMin && kh <= view.yMax) {
          dot(ctx, f.X(sel.output), f.Y(kh), 6, PART.tfp, ECON.background);
          labels.push({ x: f.X(sel.output), y: f.Y(kh), name: sel.name, on: true });
        }
      }
      ctx.font = TINY_FONT;
      for (const l of labels) {
        const fitsRight = l.x + 8 + ctx.measureText(l.name).width < f.right;
        tag(ctx, l.name, fitsRight ? l.x + 8 : l.x - 8, l.y - 4, {
          color: l.on ? ECON.text : ECON.muted,
          align: fitsRight ? 'left' : 'right',
          baseline: 'bottom',
        });
      }
    },
    [alpha, focus, rows, view],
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
          const f = frameRef.current;
          if (!f) return;
          const [px, py] = pointerPos(e);
          const { X, Y } = f;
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
          Caselli’s (2005) “success” measure, var(log of capital × schooling term) ÷ var(log output). Click a dot to pick a country. Venezuela is left out:
          PWT’s price data for it during hyperinflation put its 2019 output at about $300 a person, which is not credible.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
