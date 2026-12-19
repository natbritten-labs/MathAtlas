'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { doublingTime, exactNumerator, ruleOfThumb } from '@/lib/finance/time-value';
import { Plot, sample } from '../shared/Plot';
import { RateSlider, StatRow } from '../shared/controls';
import { fmt, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const MAX = 0.3;

/** The rule of 72 (or any other numerator) against the exact doubling time. */
export function Rule72Demo() {
  const [rate, setRate] = useState(0.06);
  const [numerator, setNumerator] = useState(72);
  const [view, setView] = useState<'error' | 'years'>('error');
  const error = (r: number) => ruleOfThumb(r, numerator) / doublingTime(r) - 1;
  const exact = doublingTime(rate);
  const guess = ruleOfThumb(rate, numerator);
  const off = error(rate);

  return (
    <DemoFrame>
      <Plot
        label={`At ${pct(rate, 1)} the rule of ${numerator} says ${guess.toFixed(1)} years and the exact answer is ${exact.toFixed(2)}.`}
        x={[0.005, MAX]}
        y={view === 'error' ? [-0.15, 0.15] : [0, 40]}
        xLabel="Interest rate a year"
        yLabel={view === 'error' ? 'Error of the rule' : 'Years to double'}
        fx={(v) => `${Math.round(v * 100)}%`}
        readX={(v) => pct(v, 1)}
        fy={view === 'error' ? (v) => `${fmt(v * 100, 0)}%` : (v) => fmt(v, 0)}
        readY={view === 'error' ? (v) => `${fmt(v * 100, 1)}%` : (v) => `${fmt(v, 1)} years`}
        onPick={(v) => setRate(Math.max(0.01, Math.min(MAX, Math.round(v * 400) / 400)))}
        vRules={[{ at: rate, color: FIN.dim, label: pct(rate, 2) }]}
        areas={view === 'error' ? [{ pts: [[0.005, 0.025], [MAX, 0.025]], base: [[0.005, -0.025], [MAX, -0.025]], color: 'rgba(52, 211, 153, 0.14)' }] : []}
        lines={
          view === 'error'
            ? [{ pts: sample(error, 0.005, MAX), color: FIN.interest, label: `rule of ${numerator}`, width: 2.6 }]
            : [
                { pts: sample(doublingTime, 0.005, MAX), color: FIN.cash, label: 'exact: ln 2 / ln(1 + r)', width: 2.6 },
                { pts: sample((r) => ruleOfThumb(r, numerator), 0.005, MAX), color: FIN.interest, label: `${numerator} ÷ rate`, dash: true },
              ]
        }
        points={[{ x: rate, y: view === 'error' ? off : guess, color: FIN.interest }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={`${fmt(guess, 2)} years`} label={`${numerator} ÷ ${fmt(rate * 100, 2)}`} tone="orange" />
          <DemoStat value={`${fmt(exact, 2)} years`} label="exact time to double" tone="emerald" />
          <DemoStat value={`${fmt(off * 100, 1)}%`} label="error" />
          <DemoStat value={fmt(exactNumerator(rate), 1)} label="number that would be exact here" tone="amber" />
        </StatRow>
        <DemoCallout>
          {Math.abs(off) < 0.005
            ? `At ${pct(rate, 2)} the rule of ${numerator} is within half a percent: good enough to do in your head.`
            : Math.abs(off) < 0.025
              ? `The rule is off by ${fmt(Math.abs(off) * 100, 1)}% at ${pct(rate, 2)}, inside the green band of 2.5% either way.`
              : `At ${pct(rate, 2)} the rule of ${numerator} is ${off > 0 ? 'too slow' : 'too fast'} by ${fmt(Math.abs(off) * 100, 1)}%. The number to divide by here is ${fmt(exactNumerator(rate), 1)}: ${rate < 0.04 ? 'at low rates it sinks towards 69.3, which is 100 ln 2' : 'it rises with the rate'}.`}
        </DemoCallout>
        <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
          <RateSlider label="Interest rate a year" value={rate} onValue={setRate} min={0.01} max={MAX} tone="violet" />
          <LabeledSlider label="Number to divide by" value={numerator} min={66} max={80} step={1} onValueChange={setNumerator} tone="orange" />
        </div>
        <OptionGroup aria-label="What to plot" value={view} onValueChange={setView} options={[{ value: 'error', label: 'Error of the rule' }, { value: 'years', label: 'Years to double' }]} />
      </DemoControls>
    </DemoFrame>
  );
}
