'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { DEFAULT_MALTHUS, equilibriumState, simulate, type MalthusShock } from '@/lib/economic-growth/malthus';
import { seriesPoints, valueAt } from '@/lib/economic-growth/series';
import { ECON, PART, countryColor, frame, legend, line, money, vMarker } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';

/**
 * England's GDP per person from 1270 to 1700 (Broadberry et al., via the
 * Maddison Project) against the Malthusian model hit by the Black Death in
 * 1348. A single plague fades within a few decades; the data stay high for
 * over a century, which the model can match only if plague keeps returning.
 */

const HEIGHT = 340;
const START = 1270;
const END = 1700;

export function BlackDeath() {
  const [kill, setKill] = useState(40);
  const [recurring, setRecurring] = useState(false);
  const [until, setUntil] = useState(1550);
  const [extra, setExtra] = useState(50);

  const england = useMemo(() => seriesPoints('GBR').filter((p) => p.year >= START && p.year <= END), []);
  // scale the model so its pre-plague equilibrium matches England's average 1300-1347
  const pre = useMemo(() => {
    const pts = england.filter((p) => p.year >= 1300 && p.year < 1348);
    return Math.exp(pts.reduce((s, p) => s + Math.log(p.value), 0) / pts.length);
  }, [england]);

  const model = useMemo(() => {
    const shocks: MalthusShock[] = [{ year: 1348, kill: kill / 100 }];
    if (recurring) shocks.push({ year: 1349, deathScale: 1 + extra / 100, until });
    const rows = simulate(DEFAULT_MALTHUS, equilibriumState(DEFAULT_MALTHUS, START), END - START, shocks);
    const scale = pre / rows[0].income;
    return rows.map((r) => ({ year: r.year, value: r.income * scale }));
  }, [kill, recurring, until, extra, pre]);

  const rmse = useMemo(() => {
    let s = 0;
    let n = 0;
    for (const m of model) {
      if (m.year < 1348 || m.year > 1600) continue;
      const d = valueAt(england, m.year);
      if (d == null) continue;
      s += (Math.log(m.value) - Math.log(d)) ** 2;
      n++;
    }
    return Math.sqrt(s / Math.max(1, n));
  }, [model, england]);

  const halfBack = useMemo(() => {
    if (kill === 0) return null;
    const peak = model.find((m) => m.year === 1348)!.value;
    const target = pre + (peak - pre) / 2;
    const r = model.find((m) => m.year > 1349 && m.value <= target);
    return r ? r.year - 1348 : null;
  }, [model, pre, kill]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: START,
        xMax: END,
        yMin: 800,
        yMax: 3000,
        yFormat: money,
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'GDP per person, 2011 $',
        pad: [legendSpace(ctx, ['England (Broadberry et al.)', 'Malthusian model'], 52 + 4, width - 10), 14, 30, 52],
      });
      vMarker(ctx, f, 1348, 'Black Death, 1348', '#f43f5e');
      if (recurring) vMarker(ctx, f, until, 'plagues ease', ECON.muted);
      line(ctx, f, england.map((p) => [p.year, p.value]), countryColor('GBR'), { width: 1.6 });
      line(ctx, f, model.map((p) => [p.year, p.value]), PART.income, { width: 2.4 });
      legend(ctx, [
        { label: 'England (Broadberry et al.)', color: countryColor('GBR') },
        { label: 'Malthusian model', color: PART.income },
      ], f.left + 4, 6, width - 10);
    },
    [model, recurring, until]
  );

  const englandPeak = valueAt(england, 1400) ?? 0;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`England's GDP per person 1270–1700 against a Malthusian model with a ${kill}% plague in 1348.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(pre)} label="England, 1300–47 average" />
          <DemoStat value={money(englandPeak)} label="England, 1400" tone="rose" />
          <DemoStat value={halfBack == null ? 'not by 1700' : `${halfBack} yr`} label="model: half the gain gone" tone="amber" />
          <DemoStat value={rmse.toFixed(3)} label="model miss, 1348–1600 (log RMSE)" tone="emerald" />
        </div>
        <DemoCallout>
          {!recurring && kill === 0 ? (
            <>
              With no plague the model stays at its pre-1348 income of {money(pre)}, while England’s rose to {money(englandPeak)} by 1400. Raise the death toll
              to see how much of that one plague can explain.
            </>
          ) : !recurring ? (
            <>
              One plague killing {kill}% raises income at once, by {Math.round((Math.pow(1 / (1 - kill / 100), DEFAULT_MALTHUS.landShare) - 1) * 100)}% in the
              model, but half of the gain is gone within {halfBack ?? '—'} years as population recovers. England’s income stayed high for well over a century.
              Switch on recurring plagues: the disease came back in 1361, 1369, 1375 and again and again into the fifteenth century.
            </>
          ) : (
            <>
              With deaths {extra}% above normal until {until}, population is held down and income stays high for as long as the plagues keep coming, then drifts
              back. The fit to England over 1348–1600 {rmse < 0.12 ? 'is now close' : 'improves, but try adjusting the extra deaths and the year they ease'}{' '}
              (log error {rmse.toFixed(3)}). A higher death schedule raising living standards is exactly the Malthusian logic.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Killed by the Black Death" value={kill} displayValue={`${kill}%`} min={0} max={60} step={5} onValueChange={setKill} />
          <div className="flex items-end">
            <ToggleButton pressed={recurring} onPressedChange={setRecurring}>Recurring plagues after 1348</ToggleButton>
          </div>
          <LabeledSlider label="Extra deaths while plague recurs" value={extra} displayValue={`+${extra}%`} min={0} max={80} step={5} onValueChange={setExtra} disabled={!recurring} />
          <LabeledSlider label="Plagues ease in" value={until} min={1360} max={1650} step={10} onValueChange={setUntil} disabled={!recurring} />
        </div>
        <DemoNote>
          England’s GDP per person: Broadberry, Campbell, Klein, Overton and van Leeuwen, British Economic Growth 1270–1870 (2015), via the Maddison Project
          Database 2023 (CC BY 4.0). Historians estimate that the Black Death of 1348–49 killed between a third and a half of England’s people. The model is
          the one above, scaled so its starting income matches England’s 1300–47 average; it has no technological progress, so it cannot follow England’s
          later rise.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
