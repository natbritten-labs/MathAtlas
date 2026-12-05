'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { DEBT_HELD_BY_PUBLIC_PCT_GDP_A } from '@/lib/macroeconomics/data/fiscal';
import { debtDecomposition } from '@/lib/macroeconomics/debt';
import { fmt, signed } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * US federal debt held by the public since 1939, and what moved it. Over
 * any span, the change in the debt ratio splits into deficits that add to
 * it, nominal GDP growth that erodes it, and a residual. After the Second
 * World War the US never repaid its debt; it grew out of it.
 */

const ROWS = debtDecomposition();
const FIRST = ROWS[0].year - 1;
const LAST = ROWS[ROWS.length - 1].year;
const EPISODES = [
  { label: 'Postwar, 1946–74', from: 1946, to: 1974 },
  { label: '1981–93', from: 1981, to: 1993 },
  { label: '1993–2001', from: 1993, to: 2001 },
  { label: '2007–12', from: 2007, to: 2012 },
  { label: '2019–today', from: 2019, to: LAST },
];

export function DebtHistory() {
  const [from, setFrom] = useState(1946);
  const [to, setTo] = useState(1974);
  const a = Math.min(from, to - 1);
  const sel = ROWS.filter((r) => r.year > a && r.year <= to);
  const sum = (k: 'deficit' | 'growth' | 'other' | 'change') => sel.reduce((s, r) => s + r[k], 0);
  const d = sum('deficit');
  const g = sum('growth');
  const o = sum('other');
  const ch = sum('change');
  const lines = useMemo(() => [{ pts: seriesPts(DEBT_HELD_BY_PUBLIC_PCT_GDP_A), color: ECON.inflation, label: 'debt held by the public, % of GDP', width: 2.4 }], []);
  const parts = [
    { label: 'deficits', v: d, color: ECON.inflation },
    { label: 'GDP growth', v: g, color: ECON.output },
    { label: 'other', v: o, color: ECON.muted },
  ];
  const scale = Math.max(1, ...parts.map((p) => Math.abs(p.v)), Math.abs(ch));

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[FIRST, LAST + 1]}
        yRange={[0, 120]}
        yLabel="Percent of GDP"
        yFormat={(v) => `${fmt(v, 0)}%`}
        recessions={12}
        bands={[{ start: a, end: to, color: 'rgba(253,230,138,0.14)' }]}
        hoverLabel={(x) => `fiscal ${Math.floor(x)}`}
        onPick={(x) => {
          const y = Math.round(x);
          if (Math.abs(y - a) < Math.abs(y - to)) setFrom(y);
          else setTo(y);
        }}
        height={290}
        ariaLabel={`US federal debt held by the public as a share of GDP, ${FIRST} to ${LAST}.`}
      />
      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">
            Change in debt, fiscal {a}–{to}: <span className="font-mono text-foreground">{signed(ch, 1)} points of GDP</span>, made up of
          </div>
          {parts.map((p) => (
            <div key={p.label} className="grid grid-cols-[90px_1fr_64px] items-center gap-2 text-xs">
              <span style={{ color: p.color }}>{p.label}</span>
              <div className="relative h-3 rounded bg-white/5">
                <div className="absolute top-0 h-3 w-px bg-white/30" style={{ left: '50%' }} />
                <div className="absolute top-0 h-3 rounded" style={{ background: p.color, left: p.v >= 0 ? '50%' : `${50 - (50 * Math.abs(p.v)) / scale}%`, width: `${(50 * Math.abs(p.v)) / scale}%` }} />
              </div>
              <span className="text-right font-mono tabular-nums">{signed(p.v, 1)}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(sel[0] ? sel[0].debt - sel[0].change : NaN, 0)}% → ${fmt(sel.at(-1)?.debt ?? NaN, 0)}%`} label="debt, start → end" tone="rose" />
          <DemoStat value={`${fmt(sel.length ? d / sel.length : 0, 1)}%`} label="average deficit a year" tone="rose" />
          <DemoStat value={`${signed(g, 0)} pts`} label="erased by growth" tone="teal" />
          <DemoStat value={`${fmt(sel.at(-1)?.debt ?? NaN, 0)}%`} label={`debt in ${to}`} />
        </div>
        <DemoCallout>
          {g < -Math.abs(d) && ch < 0
            ? `From ${a} to ${to} debt fell ${fmt(-ch, 0)} points of GDP, yet the government ${d > 0 ? `still ran deficits adding ${fmt(d, 0)} points` : `ran only small surpluses (${fmt(-d, 0)} points)`}. Nominal GDP growth did the work, erasing ${fmt(-g, 0)} points: the debt’s dollar value barely changed while the economy grew around it.${a <= 1950 ? ' Inflation helped; real rates were held low by Fed and Treasury policies until the 1951 Accord.' : ''}`
            : d < 0
              ? `From ${a} to ${to} the government ran surpluses worth ${fmt(-d, 0)} points of GDP, the late-1990s boom plus the tax rises and spending caps of 1990 and 1993.`
              : `From ${a} to ${to} deficits added ${fmt(d, 0)} points of GDP while growth erased ${fmt(-g, 0)}. ${a >= 2019 ? 'The pandemic deficits of 2020–21 were the largest since 1945.' : a >= 2007 ? 'The financial crisis cut revenue and brought stimulus.' : ''}`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {EPISODES.map((e) => (
            <ActionButton key={e.label} onClick={() => (setFrom(e.from), setTo(e.to))}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="From fiscal year" value={from} min={FIRST} max={LAST - 1} step={1} onValueChange={setFrom} tone="amber" />
          <LabeledSlider label="To fiscal year" value={to} min={FIRST + 1} max={LAST} step={1} onValueChange={setTo} tone="amber" />
        </div>
        <DemoNote>
          Change in debt/GDP = deficit − (g/(1 + g)) × last year’s debt + other. Sources: Office of Management and Budget,
          Historical Tables 1.2 and 7.1 (FYFSGDA188S, FYPUGDA188S), BEA GDP, via FRED. Fiscal-year debt and calendar-year GDP;
          “other” absorbs the mismatch, plus loans and timing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
