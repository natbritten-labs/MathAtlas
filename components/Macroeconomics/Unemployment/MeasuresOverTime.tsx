'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { EMPLOYMENT_RATIO_M, PARTICIPATION_M, U6_M, UNEMPLOYMENT_M } from '@/lib/macroeconomics/data/labour';
import { NATURAL_UNEMPLOYMENT_Q } from '@/lib/macroeconomics/data/national-accounts';
import { endYear, formatDate, valueAt } from '@/lib/macroeconomics/series';
import { fmt } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * The official measures side by side since 1948: the headline rate (U-3)
 * with CBO's estimate of its natural level, the broad U-6 rate, and the
 * share of adults in the labour force and in work. Click to pick a month.
 */

type View = 'rates' | 'people';
const END = endYear(UNEMPLOYMENT_M);

function story(t: number): string {
  const y = Math.floor(t);
  if (y >= 2020 && y < 2021) return 'April 2020: 14.8% unemployed, and the participation rate fell three points as people left the labour force altogether.';
  if (y >= 2009 && y < 2016) return 'After 2008 the headline rate fell steadily, but participation kept falling too: part of the improvement was people giving up and some was the baby boomers retiring.';
  if (y >= 1982 && y < 1984) return 'The 1982 recession, which the Fed engineered to break inflation, pushed unemployment to 10.8%.';
  if (y >= 1965 && y < 1970) return 'The late 1960s boom took unemployment below 4% for four years.';
  if (y >= 1990 && y < 2001) return 'Participation peaked at 67.3% in early 2000 as women’s participation reached its high point.';
  return 'U-6 adds people who want a job but have stopped looking and part-timers who want full-time work; it runs roughly twice the headline rate.';
}

export function MeasuresOverTime() {
  const [view, setView] = useState<View>('rates');
  const [t, setT] = useState(2020 + 3 / 12);

  const lines = useMemo(
    () =>
      view === 'rates'
        ? [
            { pts: seriesPts(UNEMPLOYMENT_M), color: ECON.unemployment, label: 'U-3, the headline rate' },
            { pts: seriesPts(U6_M), color: ECON.inflation, label: 'U-6, the broadest rate' },
            { pts: seriesPts(NATURAL_UNEMPLOYMENT_Q), color: ECON.potential, label: 'CBO natural rate', dash: [5, 4] },
          ]
        : [
            { pts: seriesPts(PARTICIPATION_M), color: ECON.output, label: 'labour-force participation rate' },
            { pts: seriesPts(EMPLOYMENT_RATIO_M), color: ECON.demand, label: 'employment–population ratio' },
          ],
    [view]
  );

  const at = (s: typeof UNEMPLOYMENT_M) => valueAt(s, t);
  const u3 = at(UNEMPLOYMENT_M);
  const u6 = at(U6_M);
  const lfpr = at(PARTICIPATION_M);
  const epop = at(EMPLOYMENT_RATIO_M);

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[1948, END]}
        yLabel="Percent"
        includeZero={view === 'rates'}
        onPick={(x) => setT(Math.floor(x * 12) / 12)}
        vLines={[{ x: t, color: 'rgba(226,232,240,0.6)', label: formatDate(t, 12) }]}
        hoverLabel={(x) => formatDate(Math.floor(x * 12) / 12, 12)}
        height={300}
        ariaLabel="US unemployment measures since 1948 with recessions shaded."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={u3 === null ? '–' : `${fmt(u3, 1)}%`} label={`U-3, ${formatDate(t, 12)}`} tone="amber" />
          <DemoStat value={u6 === null ? 'from 1994' : `${fmt(u6, 1)}%`} label="U-6" tone="rose" />
          <DemoStat value={lfpr === null ? '–' : `${fmt(lfpr, 1)}%`} label="participation" tone="teal" />
          <DemoStat value={epop === null ? '–' : `${fmt(epop, 1)}%`} label="employment–population" tone="cyan" />
        </div>
        <DemoCallout>{u3 === null ? 'No data for this month: the October 2025 household survey was never collected during the federal shutdown.' : story(t)}</DemoCallout>
        <OptionGroup
          aria-label="Which measures"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'rates', label: 'Unemployment rates' },
            { value: 'people', label: 'Participation and employment' },
          ]}
        />
        <DemoNote>
          Source: BLS Current Population Survey (UNRATE, U6RATE, CIVPART, EMRATIO) and CBO (NROU), via FRED. Grey bands are NBER
          recessions. U-6 begins in 1994, when the survey was redesigned.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
