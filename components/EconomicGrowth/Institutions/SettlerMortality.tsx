'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { AJR_COLONIES } from '@/lib/economic-growth/data/ajr';
import { NO_OPTIONS, runIv, type IvOptions } from '@/lib/economic-growth/institutions';
import { ECON, TINY_FONT, SMALL_FONT, drawScreenText, frame, legend, line, num, type Frame } from '../shared/chart';

/**
 * Acemoglu, Johnson and Robinson's instrument, live. Left: settler mortality
 * against protection from expropriation (the first stage). Right: institutions
 * against income, with the OLS line and the IV line. Albouy's objections and
 * other robustness checks switch countries and controls in and out.
 */

const OLS_COLOR = '#94a3b8';
const IV_COLOR = '#34d399';
const POINT = '#fbbf24';

const OPTIONS: { key: keyof IvOptions; label: string }[] = [
  { key: 'ownDataOnly', label: 'Only countries with their own mortality data' },
  { key: 'campaignControls', label: 'Control for campaign and labourer rates' },
  { key: 'cap250', label: 'Cap mortality at 250' },
  { key: 'latitude', label: 'Control for latitude' },
  { key: 'dropNeoEuropes', label: 'Drop the neo-Europes' },
  { key: 'dropAfrica', label: 'Drop Africa' },
];

export function SettlerMortality() {
  const [opts, setOpts] = useState<IvOptions>(NO_OPTIONS);
  const [hover, setHover] = useState<string | null>(null);
  const result = useMemo(() => runIv(opts), [opts]);
  const inSample = new Set(result?.sample.map((c) => c.code));

  const panels = (width: number, height: number) => {
    const two = width >= 640;
    const w = two ? width / 2 : width;
    const h = two ? height : height / 2;
    return { two, w, h };
  };

  const frames = React.useRef<{ a: Frame; b: Frame } | null>(null);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const { two, w, h } = panels(width, height);
      const a = frame(ctx, width, height, {
        xMin: 0, xMax: 8.5, yMin: 3, yMax: 10.5,
        xLabel: 'log settler mortality', yLabel: 'protection against expropriation (0–10)',
        pad: [30, 14, 32, 40], size: [w, h],
      });
      const b = frame(ctx, width, height, {
        xMin: 3, xMax: 10.5, yMin: 5.8, yMax: 10.6,
        xLabel: 'protection against expropriation', yLabel: 'log GDP per person, 1995',
        pad: [30, 14, 32, 40], size: [w, h], origin: two ? [w, 0] : [0, h], noClear: true,
      });
      frames.current = { a, b };
      const capped = (m: number) => (opts.cap250 ? Math.min(m, Math.log(250)) : m);
      for (const c of AJR_COLONIES) {
        const on = inSample.has(c.code);
        const sel = c.code === hover;
        for (const [f, x, y] of [[a, capped(c.logMort), c.risk], [b, c.risk, c.logGdp]] as const) {
          ctx.beginPath();
          ctx.arc(f.X(x), f.Y(y), sel ? 5 : 3.2, 0, 2 * Math.PI);
          if (!on) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (c.own) {
            ctx.fillStyle = POINT;
            ctx.fill();
          } else {
            ctx.strokeStyle = POINT;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          if (sel) drawScreenText(ctx, c.name, f.X(x) + 7, f.Y(y) - 4, { color: ECON.text, baseline: 'bottom', font: TINY_FONT });
        }
      }
      if (result) {
        const fs = result.iv.firstStage;
        const xs = result.instrument;
        const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
        const risks = result.sample.map((c) => c.risk);
        const mr = risks.reduce((s, v) => s + v, 0) / risks.length;
        const gdps = result.sample.map((c) => c.logGdp);
        const mg = gdps.reduce((s, v) => s + v, 0) / gdps.length;
        // first stage through the sample means with its slope (controls held at their means)
        line(ctx, a, [[0, mr - fs.coef[1] * mx], [8.5, mr + fs.coef[1] * (8.5 - mx)]], IV_COLOR, { width: 2 });
        line(ctx, b, [[3, mg + result.ols.coef[1] * (3 - mr)], [10.5, mg + result.ols.coef[1] * (10.5 - mr)]], OLS_COLOR, { width: 2, dash: [6, 4] });
        line(ctx, b, [[3, mg + result.iv.coef[1] * (3 - mr)], [10.5, mg + result.iv.coef[1] * (10.5 - mr)]], IV_COLOR, { width: 2.4 });
        drawScreenText(ctx, 'first stage', a.right - 4, a.top + 4, { color: IV_COLOR, align: 'right', font: SMALL_FONT });
        legend(ctx, [{ label: 'OLS', color: OLS_COLOR }, { label: 'IV (instrumented)', color: IV_COLOR }], b.left + 8, b.top + 4, b.right);
      }
    },
    [opts, hover, result]
  );

  const F = result?.iv.firstStageF ?? 0;
  const ivb = result?.iv.coef[1] ?? NaN;
  const olsb = result?.ols.coef[1] ?? NaN;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[600px] w-full md:h-[340px]"
        role="img"
        aria-label={`Settler mortality, institutions and income for ${result?.sample.length ?? 0} former colonies. IV estimate ${num(ivb)}; OLS ${num(olsb)}.`}
        onPointerMove={(e) => {
          const fr = frames.current;
          if (!fr) return;
          const [px, py] = pointerPos(e);
          let best: string | null = null;
          let bd = 49;
          const capped = (m: number) => (opts.cap250 ? Math.min(m, Math.log(250)) : m);
          for (const c of AJR_COLONIES) {
            for (const [f, x, y] of [[fr.a, capped(c.logMort), c.risk], [fr.b, c.risk, c.logGdp]] as const) {
              const d = (f.X(x) - px) ** 2 + (f.Y(y) - py) ** 2;
              if (d < bd) {
                bd = d;
                best = c.code;
              }
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={String(result?.sample.length ?? 0)} label="countries" />
          <DemoStat value={result ? `${num(result.iv.firstStage.coef[1])}` : '—'} label="first-stage slope" />
          <DemoStat value={num(F, 1)} label="first-stage F" alarming={F < 10} />
          <DemoStat value={num(olsb)} label="OLS effect of institutions" />
          <DemoStat value={result ? `${num(ivb)} ± ${num(1.96 * result.iv.se[1])}` : '—'} label="IV effect (95% interval)" tone="emerald" />
        </div>
        <DemoCallout>
          {!result ? (
            <>This combination leaves too few countries to estimate anything.</>
          ) : F < 10 ? (
            <>
              The first-stage F statistic has fallen to {num(F, 1)}, below the rule-of-thumb threshold of 10 (Staiger and Stock 1997). Settler
              mortality now predicts institutions only weakly, so the IV estimate of {num(ivb)} is unreliable and its true uncertainty is larger than
              the interval shown. This is the heart of David Albouy’s critique.
            </>
          ) : (
            <>
              Each step up the protection scale is associated with {num(olsb)} log points more income by OLS, and {num(ivb)} by IV: an effect of about{' '}
              {Math.round((Math.exp(ivb) - 1) * 100)}% per point. The IV estimate is larger than OLS, which AJR read as measurement error in the
              institutions index biasing OLS towards zero. The first stage is strong (F = {num(F, 1)}).
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {OPTIONS.map((o) => (
            <ToggleButton key={o.key} pressed={opts[o.key]} onPressedChange={(on) => setOpts((p) => ({ ...p, [o.key]: on }))}>
              {o.label}
            </ToggleButton>
          ))}
        </div>
        <DemoNote>
          Data: Acemoglu, Johnson and Robinson (2001) replication files and their 2012 reply to Albouy. Filled dots: mortality measured in the
          country; hollow: assigned from elsewhere; grey outlines are excluded. With every option off this reproduces AJR’s Table 4, column 1 (IV 0.94,
          first stage −0.61). Lines are drawn through the sample means; hover a dot to name it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
