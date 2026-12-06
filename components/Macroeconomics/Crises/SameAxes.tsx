'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { DEPRESSION_UNEMPLOYMENT } from '@/lib/macroeconomics/data/history';
import { CRISES, fromPeak, hasData, summarise, type CrisisId, type CrisisMeasure } from '@/lib/macroeconomics/crises';
import { fmt, intLabel, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';
import { CRISIS_COLORS } from './colors';

/**
 * Six US downturns on the same axes, each measured from its NBER peak:
 * industrial production, payroll jobs, consumer prices or the unemployment
 * rate. For the 1930s, before the monthly unemployment rate begins, Stanley
 * Lebergott's annual estimates stand in.
 */

const IDS = Object.keys(CRISES) as CrisisId[];
const MEASURES: { value: CrisisMeasure; label: string; y: string }[] = [
  { value: 'industry', label: 'Industrial production', y: 'Index, peak = 100' },
  { value: 'payrolls', label: 'Payroll jobs', y: 'Index, peak = 100' },
  { value: 'prices', label: 'Consumer prices', y: 'Index, peak = 100' },
  { value: 'unemployment', label: 'Unemployment rate', y: 'Change since peak (points)' },
];

export function SameAxes() {
  const [measure, setMeasure] = useState<CrisisMeasure>('industry');
  const [shown, setShown] = useState<Record<CrisisId, boolean>>({ '1929': true, '1937': false, '1973': false, '1981': false, '2008': true, '2020': true });
  const [months, setMonths] = useState(72);

  const lines = useMemo(() => {
    const out = IDS.filter((id) => shown[id] && hasData(id, measure)).map((id) => ({
      pts: fromPeak(id, measure, months).map((v, k) => [k, v] as [number, number | null]),
      color: CRISIS_COLORS[id],
      label: CRISES[id].label,
      width: 2.2,
    }));
    if (measure === 'unemployment' && shown['1929']) {
      const peak = CRISES['1929'].peak;
      const base = DEPRESSION_UNEMPLOYMENT.lebergott[0];
      const pts = DEPRESSION_UNEMPLOYMENT.lebergott
        .map((u, k) => [(DEPRESSION_UNEMPLOYMENT.firstYear + k + 0.5 - peak) * 12, u - base] as [number, number])
        .filter(([m]) => m >= 0 && m <= months);
      out.unshift({ pts, color: CRISIS_COLORS['1929'], label: 'Great Depression (Lebergott, annual)', width: 2.2 });
    }
    return out;
  }, [measure, shown, months]);

  const visible = IDS.filter((id) => shown[id] && hasData(id, measure));
  const stats = visible.map((id) => ({ id, s: summarise(id, measure) })).filter((x) => x.s);
  const worst = stats.reduce<(typeof stats)[number] | null>((a, b) => (!a ? b : measure === 'unemployment' ? (b.s!.worst > a.s!.worst ? b : a) : b.s!.worst < a.s!.worst ? b : a), null);
  const missing = IDS.filter((id) => shown[id] && !hasData(id, measure) && !(id === '1929' && measure === 'unemployment'));
  const y = MEASURES.find((m) => m.value === measure)!.y;

  return (
    <DemoFrame>
      <TimeChart
        legend={false}
        lines={lines}
        xRange={[0, months]}
        xLabel="Months after the business-cycle peak"
        yLabel={y}
        xFormat={intLabel}
        recessions={false}
        hLines={[{ y: measure === 'unemployment' ? 0 : 100, color: 'rgba(226,232,240,0.35)', label: 'peak level' }]}
        hoverLabel={(x) => `month ${Math.round(x)}`}
        digits={1}
        height={320}
        ariaLabel={`${MEASURES.find((m) => m.value === measure)!.label} after six US business-cycle peaks.`}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {IDS.map((id) => (
            <ToggleButton key={id} pressed={shown[id]} onPressedChange={(v) => setShown((s) => ({ ...s, [id]: v }))}>
              <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: CRISIS_COLORS[id] }} />
              {id === '2008' ? '2007' : id}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.slice(0, 3).map(({ id, s }) => (
            <DemoStat
              key={id}
              value={measure === 'unemployment' ? `${signed(s!.worst, 1)} pts` : `${signed(s!.worst - 100, 1)}%`}
              label={`${CRISES[id].label.split(' (')[0]}: worst after ${s!.monthsToWorst} months, ${s!.monthsToRecover === null ? 'not recovered in 15 years' : `back after ${s!.monthsToRecover}`}`}
              tone={measure === 'unemployment' ? 'amber' : 'rose'}
            />
          ))}
        </div>
        <DemoCallout>
          {measure === 'prices'
            ? 'Only the Great Depression brought sustained deflation: consumer prices fell by about a quarter between 1929 and 1933. In every postwar downturn prices kept rising, though more slowly, and in 1973–75 they rose fast through the recession.'
            : measure === 'unemployment'
              ? `Lebergott’s estimates put unemployment at nearly 25% by 1933, a rise of over 20 points. The pandemic produced the sharpest jump ever recorded, ${signed(summarise('2020', 'unemployment')?.worst ?? 0, 1)} points in two months, but also the fastest fall.`
              : worst
                ? `Of those shown, ${CRISES[worst.id].label.split(' (')[0]} cut ${measure === 'industry' ? 'industrial production' : 'payroll jobs'} deepest, by ${fmt(100 - worst.s!.worst, 1)}%. ${measure === 'industry' ? 'The Depression’s collapse, roughly halving output in three years, dwarfs everything since; 2008 was the deepest postwar fall, and 2020 the fastest.' : 'Payroll jobs took over six years to regain their 2008 peak, against about two and a half years after 2020.'}`
                : 'Choose some crises to compare.'}
          {missing.length ? ` (No ${measure === 'payrolls' ? 'payroll data before 1939' : 'monthly data'} for ${missing.join(', ')}.)` : ''}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <LabeledSlider label="Months to show" value={months} min={12} max={180} step={6} onValueChange={setMonths} />
          <OptionGroup aria-label="Measure" value={measure} onValueChange={setMeasure} options={MEASURES.map((m) => ({ value: m.value, label: m.label }))} />
        </div>
        <DemoNote>
          Sources: Federal Reserve Board industrial production (INDPRO, from 1919); BLS payroll employment (PAYEMS, from 1939),
          CPI (CPIAUCNS, from 1913) and unemployment rate (UNRATE, from 1948), via FRED. 1930s unemployment: Stanley Lebergott’s
          annual estimates, as tabulated by Robert Margo (Journal of Economic Perspectives, 1993). Peaks from the NBER.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
