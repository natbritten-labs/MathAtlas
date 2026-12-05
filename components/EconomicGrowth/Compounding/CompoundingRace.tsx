'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { benchmark, annualGrowth } from '@/lib/economic-growth/series';
import { catchUpYears, compound } from '@/lib/economic-growth/compound';
import { ECON, TINY_FONT, dot, drawScreenText, frame, legend, line, money, pct, vMarker } from '../shared/chart';
import { legendSpace } from '../Compounding/legendSpace';

/**
 * Two countries race from their 2022 incomes, each growing at a constant
 * rate. The rates start at each country's own average growth from 1990 to
 * 2022 in the Maddison data; drag them to see when, or whether, the poorer
 * one catches up.
 */

const HEIGHT = 340;
const HORIZON = 100;

const CHOICES = Object.entries(MPD_BENCHMARKS)
  .filter(([code]) => benchmark(code, 1990) != null && benchmark(code, 2022) != null)
  .map(([code, c]) => ({ code, name: c.name }))
  .sort((a, b) => a.name.localeCompare(b.name));

function recentGrowth(code: string): number {
  const a = benchmark(code, 1990);
  const b = benchmark(code, 2022);
  return a != null && b != null ? annualGrowth(a, b, 32) : 0;
}

const round1 = (v: number) => Math.round(v * 1000) / 10; // fraction -> percent with one decimal

export function CompoundingRace() {
  const [poorCode, setPoorCode] = useState('IND');
  const [richCode, setRichCode] = useState('USA');
  const [gPoor, setGPoor] = useState(() => round1(recentGrowth('IND')));
  const [gRich, setGRich] = useState(() => round1(recentGrowth('USA')));

  const y0Poor = benchmark(poorCode, 2022) ?? 1000;
  const y0Rich = benchmark(richCode, 2022) ?? 1000;
  const years = catchUpYears(y0Poor, gPoor / 100, y0Rich, gRich / 100);
  const pathPoor = useMemo(() => Array.from({ length: HORIZON + 1 }, (_, t) => [2022 + t, compound(y0Poor, gPoor / 100, t)] as [number, number]), [y0Poor, gPoor]);
  const pathRich = useMemo(() => Array.from({ length: HORIZON + 1 }, (_, t) => [2022 + t, compound(y0Rich, gRich / 100, t)] as [number, number]), [y0Rich, gRich]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const all = [...pathPoor, ...pathRich].map((p) => p[1]);
      const lo = Math.max(100, Math.min(...all) * 0.7);
      const hi = Math.max(lo * 10, Math.max(...all) * 1.4);
      const f = frame(ctx, width, height, {
        xMin: 2022,
        xMax: 2022 + HORIZON,
        yMin: lo,
        yMax: hi,
        yLog: true,
        yFormat: money,
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'GDP per person, 2011 $ (log scale)',
        pad: [legendSpace(ctx, [`${MPD_BENCHMARKS[poorCode].name} at ${gPoor.toFixed(1)}%`, `${MPD_BENCHMARKS[richCode].name} at ${gRich.toFixed(1)}%`], 52 + 4, width - 10), 14, 30, 52],
      });
      const cPoor = '#f472b6';
      const cRich = '#38bdf8';
      line(ctx, f, pathRich, cRich, { width: 2.4 });
      line(ctx, f, pathPoor, cPoor, { width: 2.4 });
      if (Number.isFinite(years) && years > 0 && years <= HORIZON) {
        const yr = 2022 + years;
        vMarker(ctx, f, yr, `${Math.round(yr)}`, ECON.price);
        dot(ctx, f.X(yr), f.Y(compound(y0Poor, gPoor / 100, years)), 5, ECON.price, ECON.background);
      }
      drawScreenText(ctx, money(pathRich[HORIZON][1]), f.right - 4, f.Y(pathRich[HORIZON][1]) - 4, { color: cRich, align: 'right', baseline: 'bottom', font: TINY_FONT });
      drawScreenText(ctx, money(pathPoor[HORIZON][1]), f.right - 4, f.Y(pathPoor[HORIZON][1]) + 4, { color: cPoor, align: 'right', baseline: 'top', font: TINY_FONT });
      legend(ctx, [
        { label: `${MPD_BENCHMARKS[poorCode].name} at ${gPoor.toFixed(1)}%`, color: cPoor },
        { label: `${MPD_BENCHMARKS[richCode].name} at ${gRich.toFixed(1)}%`, color: cRich },
      ], f.left + 4, 6, width - 10);
    },
    [pathPoor, pathRich, years, poorCode, richCode]
  );

  const ratio = y0Rich / y0Poor;
  const behind = y0Poor < y0Rich;
  let verdict: React.ReactNode;
  if (y0Poor === y0Rich) {
    verdict = <>The chaser and the leader start level, so there is no gap to close. Choose two different countries.</>;
  } else if (!behind) {
    verdict = <>{MPD_BENCHMARKS[poorCode].name} is already richer than {MPD_BENCHMARKS[richCode].name}, so there is nothing to catch. Swap the two countries to race from behind.</>;
  } else if (!Number.isFinite(years)) {
    verdict = (
      <>
        Growing no faster than {MPD_BENCHMARKS[richCode].name}, {MPD_BENCHMARKS[poorCode].name} never catches up: the ratio between them, now{' '}
        {ratio.toFixed(1)} to 1, stays the same or widens forever. Equal growth rates preserve proportional gaps.
      </>
    );
  } else {
    verdict = (
      <>
        A gap of {ratio.toFixed(1)} to 1 closes in {Math.round(years)} years when the growth rates differ by {(gPoor - gRich).toFixed(1)} percentage
        points. The gap shrinks by that difference every year, so catching up takes ln({ratio.toFixed(1)}) ÷ {((gPoor - gRich) / 100).toFixed(3)} ≈{' '}
        {Math.round(years)} years. {years > 70 ? 'That is more than a lifetime, even for a sustained miracle.' : 'Within a single lifetime.'}
      </>
    );
  }

  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      {label}
      <select className="max-w-[11rem] rounded border bg-background px-2 py-1 text-foreground" value={value} onChange={(e) => onChange(e.target.value)}>
        {CHOICES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Growth race between ${MPD_BENCHMARKS[poorCode].name} and ${MPD_BENCHMARKS[richCode].name}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(y0Poor)} label={`${MPD_BENCHMARKS[poorCode].name}, 2022`} />
          <DemoStat value={money(y0Rich)} label={`${MPD_BENCHMARKS[richCode].name}, 2022`} />
          <DemoStat value={`${ratio.toFixed(1)}×`} label="gap today" />
          <DemoStat value={Number.isFinite(years) ? (years === 0 ? (y0Poor === y0Rich ? 'level' : 'already ahead') : `${Math.round(years)} yr`) : 'never'} label="years to catch up" tone="emerald" />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          {select(poorCode, (c) => {
            setPoorCode(c);
            setGPoor(round1(recentGrowth(c)));
          }, 'Chaser')}
          {select(richCode, (c) => {
            setRichCode(c);
            setGRich(round1(recentGrowth(c)));
          }, 'Leader')}
          <ActionButton
            onClick={() => {
              setGPoor(round1(recentGrowth(poorCode)));
              setGRich(round1(recentGrowth(richCode)));
            }}
          >
            Use 1990–2022 rates
          </ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label={`${MPD_BENCHMARKS[poorCode].name} growth`} value={gPoor} displayValue={`${gPoor.toFixed(1)}%`} min={-3} max={10} step={0.1} onValueChange={setGPoor} />
          <LabeledSlider label={`${MPD_BENCHMARKS[richCode].name} growth`} value={gRich} displayValue={`${gRich.toFixed(1)}%`} min={-3} max={10} step={0.1} onValueChange={setGRich} />
        </div>
        <DemoNote>
          Starting incomes and the default rates (average growth of GDP per person 1990–2022, {pct(recentGrowth(poorCode), 1)} and {pct(recentGrowth(richCode), 1)}) are from the
          Maddison Project Database 2023, CC BY 4.0. The race itself assumes the rates never change, which no real country has managed. Each country’s original sources are listed in the
          database’s Sources sheet.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
