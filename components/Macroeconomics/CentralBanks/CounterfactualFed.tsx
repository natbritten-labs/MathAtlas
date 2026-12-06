'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { counterfactual, estimateModel, modelData, policyLoss, type TaylorParams } from '@/lib/macroeconomics/policy';
import { formatDate } from '@/lib/macroeconomics/series';
import { fmt, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Replay history with a different Fed. A small model of the US economy
 * (a Phillips curve and an IS curve, after Glenn Rudebusch and Lars
 * Svensson, 1999) is estimated on 1962–2019 data; its residuals are the
 * shocks history actually delivered. From the chosen start, the funds rate
 * follows the reader's Taylor rule instead and the model works out what
 * inflation and the output gap would have done.
 */

const DATA = modelData();
const COEF = estimateModel(DATA);
const FIRST = Math.ceil(DATA.t[4]);
const LAST = Math.floor(DATA.t[DATA.t.length - 1]);

type Show = 'rate' | 'inflation' | 'gap';

const EPISODES = [
  { label: 'The Great Inflation (1972)', start: 1972, end: 1982, a: 1, b: 0.5 },
  { label: 'Housing boom (2002)', start: 2002, end: 2008, a: 0.5, b: 0.5 },
  { label: 'Post-pandemic (2020)', start: 2020.5, end: LAST + 1, a: 1, b: 0.5 },
];

export function CounterfactualFed() {
  const [start, setStart] = useState(1972);
  const [years, setYears] = useState(10);
  const [a, setA] = useState(1);
  const [b, setB] = useState(0.5);
  const [rStar, setRStar] = useState(Math.round(COEF.rStar * 4) / 4);
  const [show, setShow] = useState<Show>('inflation');

  const end = Math.min(LAST + 1, start + years);
  const p: TaylorParams = { rStar, piStar: 2, a, b, zlb: true };
  const cf = useMemo(() => counterfactual(DATA, COEF, { rStar, piStar: 2, a, b, zlb: true }, start, end), [rStar, a, b, start, end]);

  const inWindow = cf.t.map((t) => t >= start);
  const pick = (xs: number[]) => xs.filter((_, k) => inWindow[k]);
  const lossActual = policyLoss(pick(cf.actual.pi4), pick(cf.actual.y), p.piStar);
  const lossRule = policyLoss(pick(cf.rule.pi4), pick(cf.rule.y), p.piStar);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
  const piA = avg(pick(cf.actual.pi4));
  const piR = avg(pick(cf.rule.pi4));
  const gapA = avg(pick(cf.actual.y));
  const gapR = avg(pick(cf.rule.y));
  const better = lossRule < lossActual;

  const key = show === 'rate' ? 'i' : show === 'inflation' ? 'pi4' : 'y';
  const color = show === 'rate' ? ECON.rate : show === 'inflation' ? ECON.inflation : ECON.output;
  const lines = [
    { pts: cf.t.map((t, k) => [t, cf.actual[key][k]] as [number, number]), color: ECON.actual, label: 'what happened', width: 2 },
    { pts: cf.t.map((t, k) => [t, cf.rule[key][k]] as [number, number]), color: ECON.counterfactual, label: 'with your rule', width: 2.4 },
  ];

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[start - 2, end]}
        includeZero
        yLabel={show === 'rate' ? 'Federal funds rate (%)' : show === 'inflation' ? 'Core PCE inflation, 4 quarters (%)' : 'Output gap (% of potential)'}
        yFormat={(v) => fmt(v, 0)}
        recessions={4}
        vLines={[{ x: start, color, label: 'your rule takes over' }]}
        hLines={show === 'inflation' ? [{ y: 2, color: 'rgba(251,113,133,0.4)', label: 'target 2%' }] : []}
        hoverLabel={(x) => formatDate(Math.floor(x * 4) / 4, 4)}
        height={300}
        ariaLabel={`Actual and counterfactual ${show} from ${Math.floor(start)} to ${Math.floor(end)}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(piA, 1)}% → ${fmt(piR, 1)}%`} label="average inflation: actual → rule" tone="rose" />
          <DemoStat value={`${signed(gapA, 1)} → ${signed(gapR, 1)}`} label="average output gap" tone="teal" />
          <DemoStat value={`${fmt(lossActual, 1)} → ${fmt(lossRule, 1)}`} label="loss: (π − 2)² + gap²" tone={better ? 'emerald' : 'rose'} />
          <DemoStat value={cf.diverged ? 'ran away' : better ? 'rule wins' : 'Fed wins'} label="verdict" alarming={cf.diverged} tone="emerald" />
        </div>
        <DemoCallout>
          {cf.diverged
            ? `The economy ran away: with an inflation weight of ${fmt(a, 2)} the real interest rate ${a < 0 ? 'falls' : 'barely rises'} when inflation rises, so each burst of inflation feeds the next. That is the Taylor principle failing in its starkest form.`
            : better
              ? `Your rule beats the Fed’s record here: average inflation ${fmt(piR, 1)}% against ${fmt(piA, 1)}%, ${Math.abs(gapR) < Math.abs(gapA) ? 'and a smaller output gap' : `at the cost of an average output gap of ${signed(gapR, 1)}%`}. ${start < 1979 && piR < piA - 1 ? 'Responding more than one-for-one to inflation in the 1970s would have spared the US much of the Great Inflation, in this model at least.' : ''}`
              : `The Fed did better than your rule over this stretch. ${a < 0.3 ? 'A weak inflation response lets shocks build up.' : b > 1.2 ? 'A heavy weight on the gap makes the rate swing hard with every shock.' : 'Rules cannot see what the Fed saw: financial crises, oil embargoes and pandemics arrive as shocks the rule only reacts to afterwards.'}`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {EPISODES.map((e) => (
            <ActionButton
              key={e.label}
              onClick={() => {
                setStart(e.start);
                setYears(Math.max(2, Math.round(e.end - e.start)));
                setA(e.a);
                setB(e.b);
              }}
            >
              {e.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Your rule takes over in" value={start} displayValue={formatDate(start, 4)} min={FIRST} max={LAST - 1} step={0.25} onValueChange={setStart} tone="amber" />
          <LabeledSlider label="For how long" value={years} displayValue={`${fmt(end - start, 0)} years`} min={2} max={20} step={1} onValueChange={setYears} />
          <LabeledSlider label="Neutral real rate r*" value={rStar} displayValue={`${fmt(rStar, 2)}%`} min={-1} max={4} step={0.25} onValueChange={setRStar} tone="violet" />
          <LabeledSlider label="Weight on inflation gap" value={a} displayValue={fmt(a, 2)} min={-0.5} max={3} step={0.05} onValueChange={setA} tone="rose" />
          <LabeledSlider label="Weight on output gap" value={b} displayValue={fmt(b, 2)} min={0} max={2} step={0.05} onValueChange={setB} tone="teal" />
          <OptionGroup
            aria-label="What to plot"
            value={show}
            onValueChange={setShow}
            options={[
              { value: 'inflation', label: 'Inflation' },
              { value: 'gap', label: 'Gap' },
              { value: 'rate', label: 'Rate' },
            ]}
          />
        </div>
        <DemoNote>
          Estimated on 1962–2019 quarterly data by least squares: inflation responds to its own last four quarters (weights{' '}
          {COEF.a.map((x) => fmt(x, 2)).join(', ')}) and to the gap ({fmt(COEF.b, 3)}); the gap responds to the real rate
          ({fmt(-COEF.d, 3)} per point), implying a neutral real rate of {fmt(COEF.rStar, 1)}%. A backward-looking model ignores
          how people’s expectations would change under a new rule (the Lucas critique), so treat the paths as illustrations.
          Sources: Federal Reserve Board (FEDFUNDS), BEA (PCEPILFE, GDPC1) and CBO potential GDP (GDPPOT), via FRED.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
