'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { FED_FUNDS_Q } from '@/lib/macroeconomics/data/money';
import { TAYLOR_1993, compareTaylor, type InflationMeasure, type TaylorParams } from '@/lib/macroeconomics/policy';
import { endYear, formatDate } from '@/lib/macroeconomics/series';
import { fmt, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * John Taylor's 1993 rule against the federal funds rate the Fed actually
 * set. The reader sets the neutral rate, the target and the two weights,
 * adds smoothing or a zero floor, and picks the inflation measure; the
 * chart and the error statistics recompute over the chosen window.
 */

const END = endYear(FED_FUNDS_Q);
const PRESETS: { id: string; label: string; p: TaylorParams }[] = [
  { id: 'taylor', label: 'Taylor (1993)', p: TAYLOR_1993 },
  { id: 'balanced', label: 'Balanced approach (b = 1)', p: { rStar: 2, piStar: 2, a: 0.5, b: 1 } },
  { id: 'lowR', label: 'Low neutral rate (r* = 0.5)', p: { rStar: 0.5, piStar: 2, a: 0.5, b: 0.5 } },
  { id: 'inertial', label: 'Inertial (smoothing 0.85)', p: { rStar: 2, piStar: 2, a: 0.5, b: 0.5, inertia: 0.85 } },
];

export function TaylorRuleExplorer() {
  const [p, setP] = useState<TaylorParams>({ ...TAYLOR_1993, zlb: true });
  const [measure, setMeasure] = useState<InflationMeasure>('corePce');
  const [from, setFrom] = useState(1987);
  const [to, setTo] = useState(END);
  const set = (k: keyof TaylorParams) => (v: number | boolean) => setP((x) => ({ ...x, [k]: v }));

  const lo = Math.min(from, to - 2);
  const c = useMemo(() => compareTaylor(p, measure, lo, to), [p, measure, lo, to]);
  const lines = useMemo(
    () => [
      { pts: c.t.map((t, k) => [t, c.actual[k]] as [number, number]), color: ECON.actual, label: 'actual federal funds rate', width: 2 },
      { pts: c.t.map((t, k) => [t, c.rule[k]] as [number, number]), color: ECON.counterfactual, label: 'the rule says', width: 2, dash: [6, 3] },
      { pts: c.t.map((t, k) => [t, c.inflation[k]] as [number, number]), color: ECON.inflation, label: 'inflation (4 quarters)', width: 1 },
    ],
    [c]
  );

  // largest single miss in the window
  let worst = 0;
  c.t.forEach((_, k) => {
    if (Math.abs(c.rule[k] - c.actual[k]) > Math.abs(c.rule[worst] - c.actual[worst])) worst = k;
  });
  const worstGap = c.t.length ? c.rule[worst] - c.actual[worst] : 0;
  const unstable = p.a < 0;

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[lo, to]}
        yLabel="Percent"
        yFormat={(v) => `${fmt(v, 0)}%`}
        includeZero
        recessions={4}
        hLines={[{ y: p.piStar, color: 'rgba(251,113,133,0.45)', label: `target ${fmt(p.piStar, 1)}%` }]}
        hoverLabel={(x) => formatDate(Math.floor(x * 4) / 4, 4)}
        height={320}
        ariaLabel={`A Taylor rule against the actual federal funds rate, ${Math.floor(lo)} to ${Math.floor(to)}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(c.rmse, 2)} pts`} label="typical miss (RMS)" tone="amber" />
          <DemoStat value={`${signed(c.meanGap, 2)} pts`} label="rule minus actual, average" tone={c.meanGap > 0 ? 'rose' : 'cyan'} />
          <DemoStat value={c.t.length ? formatDate(c.t[worst], 4) : '–'} label={`biggest miss: ${signed(worstGap, 1)} pts`} />
          <DemoStat value={`${fmt(1 + p.a, 2)}`} label="rate rise per point of inflation" tone={1 + p.a > 1 ? 'emerald' : 'rose'} alarming={1 + p.a <= 1} />
        </div>
        <DemoCallout>
          {unstable || 1 + p.a <= 1
            ? `With an inflation weight of ${fmt(p.a, 2)} the rule raises the funds rate by only ${fmt(1 + p.a, 2)} points for each extra point of inflation, so the real rate falls as inflation rises. That breaks the Taylor principle: policy fuels the inflation it should fight, which is how economists such as Richard Clarida, Jordi Galí and Mark Gertler (2000) read the 1970s.`
            : c.meanGap > 1
              ? `Over this window the rule averages ${fmt(c.meanGap, 1)} points above what the Fed did: by this rule policy was too loose. ${lo < 1979 ? 'Much of that is the 1970s, when the Fed let real rates go negative.' : 'Look at 2003–05 (John Taylor’s own complaint) and 2021–22, when the Fed waited.'}`
              : c.meanGap < -1
                ? `Here the Fed was tighter than the rule by ${fmt(-c.meanGap, 1)} points on average${lo < 1985 ? ', which is the Volcker disinflation: rates far above what inflation alone called for.' : '.'}`
                : `The rule tracks the Fed to within about ${fmt(c.rmse, 1)} points. Taylor wrote it in 1992 to describe 1987–92, and for two decades it described policy remarkably well. The biggest miss is ${formatDate(c.t[worst] ?? lo, 4)}, ${worstGap > 0 ? 'with the rule above' : 'with the rule below'} the actual rate by ${fmt(Math.abs(worstGap), 1)} points${p.zlb ? '' : ' (turn on the zero floor to stop it prescribing negative rates)'}.`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((x) => (
            <ActionButton key={x.id} onClick={() => setP({ ...x.p, zlb: p.zlb })}>
              {x.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Neutral real rate r*" value={p.rStar} displayValue={`${fmt(p.rStar, 2)}%`} min={-1} max={4} step={0.25} onValueChange={set('rStar')} tone="violet" />
          <LabeledSlider label="Inflation target" value={p.piStar} displayValue={`${fmt(p.piStar, 1)}%`} min={0} max={5} step={0.5} onValueChange={set('piStar')} tone="rose" />
          <LabeledSlider label="Weight on inflation gap" value={p.a} displayValue={fmt(p.a, 2)} min={-0.5} max={2} step={0.05} onValueChange={set('a')} tone="rose" />
          <LabeledSlider label="Weight on output gap" value={p.b} displayValue={fmt(p.b, 2)} min={0} max={2} step={0.05} onValueChange={set('b')} tone="teal" />
          <LabeledSlider label="Smoothing (weight on last quarter)" value={p.inertia ?? 0} displayValue={fmt(p.inertia ?? 0, 2)} min={0} max={0.95} step={0.05} onValueChange={set('inertia')} />
          <LabeledSlider label="Window starts" value={from} displayValue={`${Math.floor(lo)}–${Math.floor(to)}`} min={1960} max={END - 3} step={1} onValueChange={setFrom} />
          <LabeledSlider label="Window ends" value={to} displayValue={`${Math.floor(to)}`} min={1965} max={END} step={1} onValueChange={setTo} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup
            aria-label="Inflation measure"
            value={measure}
            onValueChange={setMeasure}
            options={[
              { value: 'corePce', label: 'Core PCE' },
              { value: 'pce', label: 'PCE' },
              { value: 'cpi', label: 'CPI' },
              { value: 'deflator', label: 'GDP deflator' },
            ]}
          />
          <ToggleButton pressed={!!p.zlb} onPressedChange={set('zlb')}>
            Floor at zero
          </ToggleButton>
        </div>
        <DemoNote>
          Rule: i = r* + π + a(π − π*) + b·gap, with π four-quarter inflation and the gap real GDP against CBO potential.
          Sources: Federal Reserve Board (FEDFUNDS), BEA (PCEPILFE, PCEPI, GDPDEF, GDPC1), BLS (CPIAUCSL), CBO (GDPPOT), via FRED.
          Taylor used the GDP deflator in 1993; the Fed targets PCE inflation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
