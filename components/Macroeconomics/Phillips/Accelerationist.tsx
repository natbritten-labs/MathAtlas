'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { acceleratorLimit, acceleratorPath, type AcceleratorSettings } from '@/lib/macroeconomics/phillips';
import { fmt, intLabel } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Friedman and Phelps's thought experiment. A government holds unemployment
 * below its natural rate. Workers and firms form expectations from last
 * year's inflation (weight λ) and the central bank's target (1 − λ). With
 * fully backward-looking expectations inflation ratchets up every year;
 * with anchored expectations it settles.
 */

const YEARS = 25;

export function Accelerationist() {
  const [s, setS] = useState<AcceleratorSettings>({ uStar: 5, uTarget: 4, kappa: 0.5, lambda: 1, anchor: 2, pi0: 2, startYear: 3 });
  const set = (k: keyof AcceleratorSettings) => (v: number) => setS((x) => ({ ...x, [k]: v }));
  const path = useMemo(() => acceleratorPath(s, YEARS), [s]);
  const limit = acceleratorLimit(s);
  const final = path.pi[YEARS - 1];
  const lines = [
    { pts: path.pi.map((v, t) => [t, v] as [number, number]), color: ECON.inflation, label: 'inflation', width: 2.4 },
    { pts: path.pe.map((v, t) => [t, v] as [number, number]), color: ECON.counterfactual, label: 'expected inflation', dash: [5, 4] },
    { pts: path.u.map((v, t) => [t, v] as [number, number]), color: ECON.unemployment, label: 'unemployment', width: 2 },
  ];
  const yMax = Math.min(60, Math.max(10, Math.ceil(Math.max(...path.pi, s.uStar) / 5) * 5));
  const yMin = Math.max(-20, Math.min(0, Math.floor(Math.min(...path.pi) / 5) * 5));

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[0, YEARS - 1]}
        yRange={[yMin, yMax]}
        xLabel="Year"
        yLabel="Percent"
        xFormat={intLabel}
        recessions={false}
        hLines={[{ y: s.uStar, color: 'rgba(251,191,36,0.4)', label: `natural rate ${fmt(s.uStar, 1)}%` }]}
        vLines={[{ x: s.startYear, color: ECON.muted, label: 'policy starts' }]}
        hoverLabel={(x) => `year ${Math.round(x)}`}
        height={300}
        ariaLabel={`Inflation after holding unemployment at ${s.uTarget}% for ${YEARS} years reaches ${fmt(final, 1)}%.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(final, 1)}%`} label={`inflation after ${YEARS - s.startYear} years`} alarming={final > 10} tone="rose" />
          <DemoStat value={Number.isFinite(limit) ? `${fmt(limit, 1)}%` : limit > 0 ? 'no limit' : '−∞'} label="where it settles" tone="amber" />
          <DemoStat value={`${fmt(s.kappa * (s.uStar - s.uTarget), 2)} pts`} label="push a year" />
          <DemoStat value={fmt(s.lambda, 2)} label="weight on last year (λ)" tone="amber" />
        </div>
        <DemoCallout>
          {s.uTarget === s.uStar
            ? 'Unemployment is at its natural rate, so inflation stays wherever expectations put it. Set the target below the natural rate to try buying lower unemployment.'
            : s.lambda >= 0.999
              ? s.uTarget < s.uStar
                ? `With expectations built from last year’s inflation, holding unemployment ${fmt(s.uStar - s.uTarget, 1)} points below its natural rate adds ${fmt(s.kappa * (s.uStar - s.uTarget), 1)} points of inflation every year, without limit: the gold expectations keep chasing the rose line. This is the accelerationist hypothesis Friedman set out in his 1967 presidential address to the American Economic Association, and roughly what happened from 1965 to 1980.`
                : `Holding unemployment above its natural rate lowers inflation every year, and keeps lowering it. This is how disinflation works with backward-looking expectations, and why it is costly.`
              : `With λ = ${fmt(s.lambda, 2)}, expectations stay partly anchored at ${fmt(s.anchor, 1)}%, so inflation levels off at ${fmt(limit, 1)}% instead of accelerating. The trade-off is back, but its price depends on λ: the closer to 1, the more inflation each point of unemployment costs.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider label="Natural rate u*" value={s.uStar} displayValue={`${fmt(s.uStar, 1)}%`} min={3} max={8} step={0.1} onValueChange={set('uStar')} tone="amber" />
          <LabeledSlider label="Unemployment policy holds" value={s.uTarget} displayValue={`${fmt(s.uTarget, 1)}%`} min={2} max={9} step={0.1} onValueChange={set('uTarget')} tone="amber" />
          <LabeledSlider label="Slope κ" value={s.kappa} displayValue={fmt(s.kappa, 2)} min={0.05} max={1.5} step={0.05} onValueChange={set('kappa')} />
          <LabeledSlider label="Weight on last year λ" value={s.lambda} displayValue={fmt(s.lambda, 2)} min={0} max={1} step={0.05} onValueChange={set('lambda')} tone="rose" />
        </div>
        <DemoNote>
          Each year inflation = expected inflation − κ × (unemployment − natural rate), and expected inflation = λ × last year’s
          inflation + (1 − λ) × {fmt(s.anchor, 0)}%. Inflation is capped at 500% for display.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
