'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { convergenceFit, convergenceSample, type Control } from '@/lib/economic-growth/convergence';
import { partialOut } from '@/lib/economic-growth/regression';
import type { PwtYear } from '@/lib/economic-growth/pwt';
import { ECON, TINY_FONT, dot, drawScreenText, frame, line, num, pct } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Conditional convergence: regress growth on initial income plus the
 * Solow model's steady-state determinants (investment, population growth,
 * schooling), switched on one at a time. The chart is the partial
 * (Frisch–Waugh) plot: growth and log initial income each with the chosen
 * controls removed, so its slope is exactly the coefficient on initial income.
 */

const HEIGHT = 380;
const CONTROLS: { id: Control; label: string }[] = [
  { id: 'inv', label: 'Investment share' },
  { id: 'popGrowth', label: 'Population growth' },
  { id: 'hc0', label: 'Schooling (human capital)' },
];
const PERIODS: { id: string; from: PwtYear; to: PwtYear; label: string }[] = [
  { id: '1960-2019', from: 1960, to: 2019, label: '1960–2019' },
  { id: '1980-2019', from: 1980, to: 2019, label: '1980–2019' },
  { id: '2000-2019', from: 2000, to: 2019, label: '2000–19' },
];

export function ConditionalConvergence() {
  const [on, setOn] = useState<Control[]>([]);
  const [pid, setPid] = useState('1960-2019');
  const [hover, setHover] = useState<number | null>(null);
  const period = PERIODS.find((p) => p.id === pid)!;
  const T = period.to - period.from;
  const all = useMemo(() => convergenceSample(period.from, period.to), [period]);
  const fit = useMemo(() => convergenceFit(all, on, T), [all, on, T]);
  const partial = useMemo(() => {
    if (!fit) return null;
    const used = fit.sample;
    const controls = on.map((k) =>
      used.map((c) => (k === 'inv' ? Math.log(c.inv as number) : k === 'popGrowth' ? Math.log((c.popGrowth as number) + 0.05) : Math.log(c.hc0 as number))),
    );
    const res = partialOut(used.map((c) => c.logY0), used.map((c) => c.growth), controls);
    return res ? { ...res, names: used.map((c) => c.name) } : null;
  }, [fit, on]);

  const XL = 3;
  const YL = 0.05;
  const clampX = (v: number) => Math.max(-XL, Math.min(XL, v));
  const clampY = (v: number) => Math.max(-YL, Math.min(YL, v));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: -XL,
        xMax: XL,
        yMin: -YL,
        yMax: YL,
        xFormat: (v) => num(v, 0),
        yFormat: (v) => pct(v, 0),
        xLabel: on.length ? 'log initial income, after removing the controls' : 'log initial income, relative to the average',
        yLabel: on.length ? 'growth, after removing the controls' : 'growth, relative to the average',
        pad: [30, 14, 34, 46],
      });
      line(ctx, f, [[-XL, 0], [XL, 0]], ECON.muted, { width: 1 });
      if (partial && fit) {
        partial.x.forEach((x, i) => {
          const sel = i === hover;
          // dots beyond the axes are pinned to the edge, and so is their label
          const px = f.X(clampX(x));
          const py = f.Y(clampY(partial.y[i]));
          dot(ctx, px, py, sel ? 5.5 : 3.2, sel ? ECON.text : 'rgba(52, 211, 153, 0.7)');
          if (sel) {
            const right = px > width - 120;
            drawScreenText(ctx, partial.names[i], right ? px - 7 : px + 7, Math.max(f.top + 12, py - 4), { color: ECON.text, font: TINY_FONT, baseline: 'bottom', align: right ? 'right' : 'left' });
          }
        });
        line(ctx, f, [[-XL, -XL * fit.beta], [XL, XL * fit.beta]], ECON.price, { width: 2.4 });
      }
    },
    [partial, fit, hover, on]
  );

  const beta = fit?.beta ?? NaN;
  const t = fit ? beta / fit.betaSe : NaN;
  const lambda = fit?.lambda ?? NaN;
  const halfLife = fit?.halfLife ?? Infinity;

  let verdict: React.ReactNode;
  if (on.length === 0 && beta < 0 && t < -2) {
    verdict = (
      <>
        With no controls, over {period.label} the slope is already negative: {(beta * 100).toFixed(2)} (t = {t.toFixed(1)}). In recent decades poorer
        countries have grown faster on average: the unconditional convergence that Kremer, Willis and You documented. Over 1960–2019 the slope is
        much weaker. Switch on the controls to compare countries with similar steady states.
      </>
    );
  } else if (on.length === 0) {
    verdict = (
      <>
        With no controls this is the unconditional picture: slope {(beta * 100).toFixed(2)} (t = {t.toFixed(1)}). Over {period.label}, poorer countries do not
        clearly grow faster. But the Solow model never predicted that they would: it says each country converges to its own steady state. Switch on the controls that set
        that steady state.
      </>
    );
  } else if (beta < 0 && t < -2) {
    verdict = (
      <>
        Holding {on.map((k) => CONTROLS.find((c) => c.id === k)!.label.toLowerCase()).join(', ')} fixed, the slope turns clearly negative:{' '}
        {(beta * 100).toFixed(2)} (t = {t.toFixed(1)}). Among countries with similar steady states, the poorer ones do grow faster, closing about{' '}
        {pct(lambda, 1)} of the gap to their own steady state each year, a half-life of {Number.isFinite(halfLife) ? Math.round(halfLife) : '∞'} years.
        {on.length === 3 ? ' Barro (1991) and Mankiw, Romer and Weil (1992) found about 2% a year: the famous “iron law” of convergence.' : ' Add the other controls.'}
      </>
    );
  } else {
    verdict = <>With these controls the slope is {(beta * 100).toFixed(2)} (t = {t.toFixed(1)}): not yet clear evidence. Try adding the others.</>;
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Partial regression of growth on initial income with ${on.length} controls; slope ${(beta * 100).toFixed(2)}.`}
        onPointerMove={(e) => {
          if (!partial) return;
          const [px, py] = pointerPos(e);
          const w = e.currentTarget.clientWidth;
          const X = (v: number) => 46 + ((v + XL) / (2 * XL)) * (w - 60);
          const Y = (v: number) => HEIGHT - 34 - ((v + YL) / (2 * YL)) * (HEIGHT - 64);
          let best: number | null = null;
          let bd = 100;
          partial.x.forEach((x, i) => {
            const d = (X(clampX(x)) - px) ** 2 + (Y(clampY(partial.y[i])) - py) ** 2;
            if (d < bd) {
              bd = d;
              best = i;
            }
          });
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${(beta * 100).toFixed(2)}`} label={`β ×100 (t = ${t.toFixed(1)})`} tone="amber" />
          <DemoStat value={lambda > 0 && Number.isFinite(lambda) ? pct(lambda, 1) : '—'} label="speed of convergence λ" tone="emerald" />
          <DemoStat value={Number.isFinite(halfLife) ? `${Math.round(halfLife)} yr` : '—'} label="half-life of a gap" />
          <DemoStat value={`${fit?.sample.length ?? 0}`} label={`countries, R² ${fit ? fit.fit.r2.toFixed(2) : '—'}`} />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          {CONTROLS.map((c) => (
            <ToggleButton key={c.id} pressed={on.includes(c.id)} onPressedChange={(p) => setOn((s) => (p ? [...s, c.id] : s.filter((x) => x !== c.id)))}>
              {c.label}
            </ToggleButton>
          ))}
        </div>
        <OptionGroup aria-label="Period" options={PERIODS.map((p) => ({ value: p.id, label: p.label }))} value={pid} onValueChange={setPid} />
        {fit && on.length > 0 && (
          <div className="overflow-x-auto text-xs">
            <table className="tabular-nums">
              <tbody>
                {['log initial income', ...on.map((k) => ({ inv: 'log investment share', popGrowth: 'log(n + 0.05)', hc0: 'log schooling index' })[k])].map((name, i) => (
                  <tr key={name}>
                    <td className="pr-4 text-muted-foreground">{name}</td>
                    <td className="pr-4 font-mono">{(fit.fit.coef[i + 1] * 100).toFixed(2)}</td>
                    <td className="font-mono text-muted-foreground">(s.e. {(fit.fit.se[i + 1] * 100).toFixed(2)})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DemoNote>
          Penn World Table 11.0, CC BY 4.0. Growth of GDP per person (log points a year, ×100 in the table) on log initial GDP per person and the controls,
          entered as in Mankiw, Romer and Weil; investment is averaged over the period and schooling is PWT’s human capital index at the start. λ solves
          <MathText>{'β = −(1 − e^(−λT))/T'}</MathText>. The plot shows residuals after removing the controls (Frisch–Waugh–Lovell), so its slope equals β exactly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
