'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { WDI_VITAL, WDI_VITAL_YEARS } from '@/lib/economic-growth/data/wdi';
import { DEFAULT_TRANSITION, simulateTransition, transitionMiss, type TransitionParams } from '@/lib/economic-growth/demography';
import { PART, TINY_FONT, drawScreenText, frame, legend, line, num, withAlpha } from '../shared/chart';

/**
 * The classic four-stage demographic transition: the death rate falls first,
 * the birth rate follows after a lag, and in between the population booms.
 * The dots are World Bank birth and death rates for 1960–2023; tune the
 * model to match a country.
 */

const HEIGHT = 380;
const FROM = 1750;
const TO = 2100;

export function TransitionModel() {
  const [p, setP] = useState<TransitionParams>(DEFAULT_TRANSITION);
  const [code, setCode] = useState('WLD');
  const rows = useMemo(() => simulateTransition(p, FROM, TO), [p]);
  const miss = transitionMiss(p, code);
  const multiplier = rows[rows.length - 1].pop;
  const peak = rows.reduce((best, r) => (r.births - r.deaths > best.births - best.deaths ? r : best), rows[0]);
  const data = WDI_VITAL[code];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const split = Math.round(height * 0.68);
      const f = frame(ctx, width, height, {
        xMin: FROM, xMax: TO, yMin: 0, yMax: 50, xFormat: (v) => String(Math.round(v)),
        yLabel: 'per 1,000 people a year', pad: [36, 14, 22, 40], size: [width, split],
      });
      // shade natural increase
      ctx.fillStyle = withAlpha(PART.population, 0.15);
      ctx.beginPath();
      rows.forEach((r, i) => (i === 0 ? ctx.moveTo(f.X(r.year), f.Y(r.births)) : ctx.lineTo(f.X(r.year), f.Y(r.births))));
      for (let i = rows.length - 1; i >= 0; i--) ctx.lineTo(f.X(rows[i].year), f.Y(rows[i].deaths));
      ctx.closePath();
      ctx.fill();
      line(ctx, f, rows.map((r) => [r.year, r.births]), PART.births, { width: 2.2 });
      line(ctx, f, rows.map((r) => [r.year, r.deaths]), PART.deaths, { width: 2.2 });
      if (data) {
        for (let i = 0; i <= WDI_VITAL_YEARS.to - WDI_VITAL_YEARS.from; i += 2) {
          const y = WDI_VITAL_YEARS.from + i;
          const b = data.births[i];
          const d = data.deaths[i];
          if (b != null) {
            ctx.beginPath();
            ctx.arc(f.X(y), f.Y(b), 2.4, 0, 2 * Math.PI);
            ctx.fillStyle = '#fbcfe8';
            ctx.fill();
          }
          if (d != null) {
            ctx.beginPath();
            ctx.arc(f.X(y), f.Y(d), 2.4, 0, 2 * Math.PI);
            ctx.fillStyle = '#e2e8f0';
            ctx.fill();
          }
        }
      }
      legend(ctx, [
        { label: 'birth rate', color: PART.births },
        { label: 'death rate', color: PART.deaths },
        { label: `${data?.name ?? ''} data (dots)`, color: '#e2e8f0' },
      ], f.left + 6, 4, width - 10);
      const g = frame(ctx, width, height, {
        xMin: FROM, xMax: TO, yMin: 1, yMax: Math.max(2, multiplier * 1.2), yLog: true, xFormat: (v) => String(Math.round(v)),
        yFormat: (v) => `${v < 10 ? v.toFixed(0) : Math.round(v)}×`, yTicks: [1, 2, 5, 10, 20, 50].filter((t) => t <= multiplier * 1.2),
        pad: [18, 14, 26, 40], origin: [0, split], size: [width, height - split], noClear: true,
      });
      line(ctx, g, rows.map((r) => [r.year, r.pop]), PART.population, { width: 2 });
      drawScreenText(ctx, 'population, relative to 1750', g.left + 6, g.top - 2, { color: PART.population, font: TINY_FONT });
    },
    [rows, data, multiplier]
  );

  const set = (k: keyof TransitionParams) => (v: number) => setP((q) => ({ ...q, [k]: v }));

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Model demographic transition: population multiplies ${num(multiplier, 1)} times; peak natural increase in ${peak.year}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${num(multiplier, 1)}×`} label="population growth over the transition" tone="cyan" />
          <DemoStat value={`${num((peak.births - peak.deaths) / 10, 1)}%`} label={`peak growth a year, in ${peak.year}`} />
          <DemoStat value={miss != null ? num(miss, 1) : '—'} label={`average miss vs ${data?.name ?? ''}, per 1,000`} tone="emerald" />
          <DemoStat value={`${p.lag} years`} label="lag of births behind deaths" />
        </div>
        <DemoCallout>
          {miss != null && miss < 2.5 ? (
            <>
              A close fit to {data?.name}: the model misses its birth and death rates by only {num(miss, 1)} per thousand on average. With deaths
              halfway down by {p.deathMid} and births following {p.lag} years later, the population multiplies {num(multiplier, 1)} times before it
              settles.
            </>
          ) : (
            <>
              The longer births lag behind deaths, the bigger the boom: with a {p.lag}-year lag, the population multiplies {num(multiplier, 1)} times,
              growing fastest, at {num((peak.births - peak.deaths) / 10, 1)}% a year, around {peak.year}. Move the sliders to bring the curves through the
              dots for {data?.name} (average miss now {miss != null ? num(miss, 1) : '—'} per thousand).
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Death rate halfway down by" value={p.deathMid} min={1750} max={2000} step={5} onValueChange={set('deathMid')} />
          <LabeledSlider label="Births lag deaths by" value={p.lag} min={0} max={120} step={5} displayValue={`${p.lag} yr`} onValueChange={set('lag')} />
          <LabeledSlider label="Each decline takes" value={p.width} min={20} max={160} step={5} displayValue={`${p.width} yr`} onValueChange={set('width')} />
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Data for
          <select className="rounded border bg-background px-2 py-1 text-foreground" value={code} onChange={(e) => setCode(e.target.value)}>
            {Object.entries(WDI_VITAL).map(([c, v]) => (
              <option key={c} value={c}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <DemoNote>
          Dots: World Bank WDI crude birth and death rates (SP.DYN.CBRT.IN, SP.DYN.CDRT.IN), every other year 1960–2023, CC BY 4.0. Model rates fall
          along logistic curves from 38 and 35 per thousand to 11 and 10. Countries that are now ageing, such as Japan or Korea, have death rates
          rising again, which the simple model leaves out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
