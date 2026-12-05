'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { fitPhillips, phillipsPoints } from '@/lib/macroeconomics/phillips';
import { fmt } from '../shared/chart';
import { ScatterChart, decadeColor } from '../shared/ScatterChart';

/**
 * Every year since 1949 as a point: unemployment against inflation. Pick an
 * era and fit a line. In the 1960s the curve slopes down as A. W. Phillips
 * (1958) found for Britain; in the 1970s it vanishes; since the 1990s it is
 * nearly flat.
 */

const PTS = phillipsPoints();
const FIRST = PTS[0].year;
const LAST = PTS[PTS.length - 1].year;
const ERAS = [
  { label: '1960s', from: 1961, to: 1969 },
  { label: '1970–1985', from: 1970, to: 1985 },
  { label: '1990–2019', from: 1990, to: 2019 },
  { label: '2020–today', from: 2020, to: LAST },
  { label: 'All years', from: FIRST, to: LAST },
];

export function PhillipsScatter() {
  const [from, setFrom] = useState(1961);
  const [to, setTo] = useState(1969);
  const [connect, setConnect] = useState(true);
  const a = Math.min(from, to - 2);
  const fit = useMemo(() => fitPhillips(PTS, a, to), [a, to]);
  const points = PTS.map((p) => ({
    x: p.u,
    y: p.pi,
    color: decadeColor(p.year),
    label: `${p.year}: unemployment ${fmt(p.u, 1)}%, inflation ${fmt(p.pi, 1)}%`,
    tag: p.year % 5 === 0 || p.year === LAST ? `${p.year}` : undefined,
    faint: p.year < a || p.year > to,
  }));
  const sel = PTS.filter((p) => p.year >= a && p.year <= to);
  const meanPi = sel.reduce((s, p) => s + p.pi, 0) / Math.max(1, sel.length);

  return (
    <DemoFrame>
      <ScatterChart
        points={points}
        lines={[{ slope: fit.slope, intercept: fit.intercept, color: ECON.counterfactual, label: `fit ${a}–${to}: slope ${fmt(fit.slope, 2)}, r² ${fmt(fit.r2, 2)}`, from: 2.5, to: 11 }]}
        connect={connect}
        xRange={[2.5, 11]}
        yRange={[-3, 14]}
        xLabel="Unemployment rate, annual average (%)"
        yLabel="CPI inflation, Dec to Dec (%)"
        height={330}
        ariaLabel={`US unemployment against inflation, ${FIRST} to ${LAST}, with a fit over ${a} to ${to}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(fit.slope, 2)} label="inflation per point of unemployment" tone="amber" />
          <DemoStat value={fmt(fit.r2, 2)} label="r² (share explained)" tone={fit.r2 > 0.4 ? 'emerald' : 'rose'} />
          <DemoStat value={`${fmt(meanPi, 1)}%`} label="average inflation in the window" tone="rose" />
          <DemoStat value={`${fit.n}`} label="years" />
        </div>
        <DemoCallout>
          {fit.slope < -0.4 && fit.r2 > 0.4
            ? `A clear trade-off from ${a} to ${to}: each extra point of unemployment came with ${fmt(-fit.slope, 1)} points less inflation. In 1960 Paul Samuelson and Robert Solow drew exactly this curve for the US and called it a menu of choices for policy.`
            : fit.slope > 0
              ? `From ${a} to ${to} the line slopes the wrong way: high unemployment came with high inflation. That is stagflation, and it is what Milton Friedman (1968) and Edmund Phelps (1967) predicted once people came to expect inflation.`
              : Math.abs(fit.slope) < 0.4
                ? `From ${a} to ${to} the curve is nearly flat (slope ${fmt(fit.slope, 2)}): unemployment swung from ${fmt(Math.min(...sel.map((p) => p.u)), 1)}% to ${fmt(Math.max(...sel.map((p) => p.u)), 1)}% while inflation barely moved. Anchored expectations, or a missing curve? See the third demo.`
                : `A weak downward slope from ${a} to ${to}, explaining only ${fmt(fit.r2 * 100, 0)}% of the variation in inflation.`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {ERAS.map((e) => (
            <ActionButton key={e.label} onClick={() => (setFrom(e.from), setTo(e.to))}>
              {e.label}
            </ActionButton>
          ))}
          <ToggleButton pressed={connect} onPressedChange={setConnect}>
            Join the years
          </ToggleButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="From" value={from} min={FIRST} max={LAST - 2} step={1} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="To" value={to} min={FIRST + 2} max={LAST} step={1} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Sources: BLS unemployment rate (UNRATE) and CPI for all urban consumers (CPIAUCSL), via FRED. Points outside the window
          are faint; the joined path runs year by year through the window.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
