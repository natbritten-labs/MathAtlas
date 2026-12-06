'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { DEPRESSION_UNEMPLOYMENT } from '@/lib/macroeconomics/data/history';
import { CRISES, hasData, summarise, type CrisisId, type CrisisMeasure } from '@/lib/macroeconomics/crises';
import { fmt } from '../shared/chart';
import { CRISIS_COLORS } from './colors';

/**
 * A scorecard for six downturns: how deep each went and how long it took
 * to climb back to the previous peak, by industrial production or payroll
 * jobs. Plus the 1930s measurement question: were workers on federal
 * relief projects unemployed?
 */

const IDS = Object.keys(CRISES) as CrisisId[];

export function RecoveryScorecard() {
  const [measure, setMeasure] = useState<CrisisMeasure>('industry');
  const [relief, setRelief] = useState<'lebergott' | 'darby'>('lebergott');
  const rows = IDS.filter((id) => hasData(id, measure)).map((id) => ({ id, s: summarise(id, measure, 180, 72)! }));
  const maxDepth = Math.max(...rows.map((r) => 100 - r.s.worst), 1);
  const maxMonths = Math.max(...rows.map((r) => r.s.monthsToRecover ?? 180), 1);
  const slowest = rows.reduce((a, b) => ((b.s.monthsToRecover ?? 999) > (a.s.monthsToRecover ?? 999) ? b : a), rows[0]);
  const fastest = rows.reduce((a, b) => ((b.s.monthsToRecover ?? 999) < (a.s.monthsToRecover ?? 999) ? b : a), rows[0]);
  const u = DEPRESSION_UNEMPLOYMENT[relief];
  const years = u.map((_, k) => DEPRESSION_UNEMPLOYMENT.firstYear + k);
  const peakU = Math.max(...u);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-0 md:grid-cols-[1.3fr_1fr]">
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 text-[10px] text-muted-foreground">
            <span>Downturn</span>
            <span>Fall from peak</span>
            <span>Months to regain peak</span>
          </div>
          {rows.map(({ id, s }) => (
            <div key={id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-xs">
              <span className="truncate" style={{ color: CRISIS_COLORS[id] }}>
                {CRISES[id].label.split(' (')[0]}
              </span>
              <div className="relative h-4 rounded bg-white/5">
                <div className="h-4 rounded" style={{ width: `${(100 * (100 - s.worst)) / maxDepth}%`, background: CRISIS_COLORS[id], opacity: 0.8 }} />
                <span className="absolute inset-y-0 right-1 font-mono text-[10px] leading-4 tabular-nums">{fmt(100 - s.worst, 1)}%</span>
              </div>
              <div className="relative h-4 rounded bg-white/5">
                <div className="h-4 rounded" style={{ width: `${(100 * (s.monthsToRecover ?? 180)) / maxMonths}%`, background: CRISIS_COLORS[id], opacity: 0.45 }} />
                <span className="absolute inset-y-0 right-1 font-mono text-[10px] leading-4 tabular-nums">{s.monthsToRecover ?? '180+'}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t p-4 md:border-l md:border-t-0">
          <div className="mb-2 text-[10px] text-muted-foreground">Unemployment, 1929–1940 (%), {relief === 'lebergott' ? 'relief workers counted as unemployed' : 'relief workers counted as employed'}</div>
          <div className="flex h-40 items-end gap-1">
            {u.map((v, k) => (
              <div key={k} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="font-mono text-[9px] tabular-nums text-muted-foreground">{fmt(v, 0)}</span>
                <div className="w-full rounded-t" style={{ height: `${(75 * v) / 26}%`, background: '#fbbf24', opacity: years[k] === 1937 || years[k] === 1938 ? 1 : 0.6 }} />
                <span className="text-[9px] text-muted-foreground">{String(years[k]).slice(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <DemoCallout>
          By {measure === 'industry' ? 'industrial production' : 'payroll jobs'}, {CRISES[slowest.id].label.split(' (')[0]} took longest to
          climb back ({slowest.s.monthsToRecover ?? 'over 180'} months) and {CRISES[fastest.id].label.split(' (')[0]} was quickest ({fastest.s.monthsToRecover}{' '}
          months). Unemployment in the 1930s peaked at {fmt(peakU, 1)}% in 1933 on {relief === 'lebergott' ? 'Stanley Lebergott’s' : 'Michael Darby’s'} count.{' '}
          {relief === 'lebergott'
            ? 'Lebergott counted the millions on New Deal work-relief projects such as the WPA as unemployed. Switch to Darby’s series to count them as employed.'
            : 'Darby (1976) argued that people on work relief had jobs, which makes the recovery after 1933 look much faster: unemployment under 10% by 1937, before the 1937–38 relapse.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Measure"
            value={measure}
            onValueChange={setMeasure}
            options={[
              { value: 'industry', label: 'Industrial production' },
              { value: 'payrolls', label: 'Payroll jobs' },
            ]}
          />
          <OptionGroup
            aria-label="1930s unemployment"
            value={relief}
            onValueChange={setRelief}
            options={[
              { value: 'lebergott', label: 'Relief workers unemployed' },
              { value: 'darby', label: 'Relief workers employed' },
            ]}
          />
        </div>
        <DemoNote>
          Depth is the lowest point within six years of the NBER peak; recovery is the first month back at the peak level, looking up
          to fifteen years ahead. Sources as above; 1930s unemployment from Robert Margo, “Employment and Unemployment in the 1930s”
          (Journal of Economic Perspectives, 1993), Table 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
