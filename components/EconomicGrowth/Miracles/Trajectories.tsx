'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { extremeWindows } from '@/lib/economic-growth/miracles';
import { annualGrowth, seriesPoints, valueAt, type Point } from '@/lib/economic-growth/series';
import { TINY_FONT, countryColor, drawScreenText, frame, line, money, pct } from '../shared/chart';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';

/**
 * Growth miracles and disasters since 1950, from the Maddison Project:
 * income per person on a log scale, or as a share of the United States.
 */

const HEIGHT = 380;
const MIRACLES = ['KOR', 'TWN', 'SGP', 'HKG', 'CHN', 'BWA', 'IRL', 'VNM'];
const DISASTERS = ['ARG', 'VEN', 'COD', 'ZWE', 'MDG', 'HTI', 'NER'];
type Mode = 'relative' | 'absolute';

export function Trajectories() {
  const [mode, setMode] = useState<Mode>('relative');
  const [shown, setShown] = useState<string[]>(['KOR', 'CHN', 'BWA', 'ARG', 'VEN', 'COD']);
  const [focus, setFocus] = useState('KOR');
  const all = useMemo(() => {
    const out: Record<string, Point[]> = {};
    for (const c of [...MIRACLES, ...DISASTERS, 'USA']) out[c] = seriesPoints(c).filter((p) => p.year >= 1950);
    return out;
  }, []);
  const us = all.USA;
  const rel = (c: string) => all[c].flatMap((p) => {
    const u = valueAt(us, p.year);
    return u ? [{ year: p.year, value: p.value / u }] : [];
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, mode === 'relative'
        ? { xMin: 1950, xMax: 2022, yMin: 0.007, yMax: 2.5, yLog: true, yTicks: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2], yFormat: (v) => `${Math.round(v * 100)}%`, xFormat: (v) => String(Math.round(v)), yLabel: 'GDP per person as % of the United States (log scale)', pad: [28, 76, 30, 46] }
        : { xMin: 1950, xMax: 2022, yMin: 300, yMax: 120000, yLog: true, yFormat: money, xFormat: (v) => String(Math.round(v)), yLabel: 'GDP per person, 2011 $ (log scale)', pad: [28, 76, 30, 46] });
      if (mode === 'relative') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(f.left, f.Y(1));
        ctx.lineTo(f.right, f.Y(1));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, 'US level', f.left + 4, f.Y(1) - 14, { color: '#7dd3fc', font: TINY_FONT });
      } else {
        line(ctx, f, us.map((p) => [p.year, p.value]), countryColor('USA'), { width: 1.5, dash: [4, 4] });
      }
      const labels: { y: number; text: string; color: string }[] = [];
      for (const c of shown) {
        const pts = mode === 'relative' ? rel(c) : all[c];
        if (!pts.length) continue;
        line(ctx, f, pts.map((p) => [p.year, p.value]), countryColor(c), { width: c === focus ? 3 : 1.8 });
        const last = pts[pts.length - 1];
        labels.push({ y: f.Y(last.value), text: MPD_BENCHMARKS[c].name, color: countryColor(c) });
      }
      // spread end labels so they do not overlap
      labels.sort((a, b) => a.y - b.y);
      for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 12) labels[i].y = labels[i - 1].y + 12;
      for (const l of labels) drawScreenText(ctx, l.text, f.right + 4, l.y, { color: l.color, baseline: 'middle', font: TINY_FONT });
    },
    [mode, shown, focus]
  );

  const pts = all[focus];
  const g = pts.length > 1 ? annualGrowth(pts[0].value, pts[pts.length - 1].value, pts[pts.length - 1].year - pts[0].year) : 0;
  const ex = extremeWindows(pts, 10);
  const relNow = (valueAt(pts, 2022) ?? 0) / (valueAt(us, 2022) ?? 1);
  const relStart = (pts[0]?.value ?? 0) / (valueAt(us, pts[0]?.year ?? 1950) ?? 1);
  const isMiracle = MIRACLES.includes(focus);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Income per person since 1950 for ${shown.length} countries, ${mode === 'relative' ? 'relative to the United States' : 'in 2011 dollars'}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(g, 1)} label={`${MPD_BENCHMARKS[focus].name}, growth a year since ${pts[0]?.year}`} tone="emerald" />
          <DemoStat value={`${pct(relStart, 0)} → ${pct(relNow, 0)}`} label="share of US income, start → 2022" />
          <DemoStat value={ex ? `${pct(ex.best.rate, 1)}` : '—'} label={ex ? `best decade, ${ex.best.start}–${ex.best.start + 10}` : 'best decade'} />
          <DemoStat value={ex ? `${pct(ex.worst.rate, 1)}` : '—'} label={ex ? `worst decade, ${ex.worst.start}–${ex.worst.start + 10}` : 'worst decade'} alarming={(ex?.worst.rate ?? 0) < 0} />
        </div>
        <DemoCallout>
          {isMiracle ? (
            <>
              {MPD_BENCHMARKS[focus].name} went from {pct(relStart, 0)} of American income per person to {pct(relNow, 0)}, growing {pct(g, 1)} a year on
              average and {ex ? pct(ex.best.rate, 1) : '—'} in its best decade. At that pace income doubles every {ex && ex.best.rate > 0 ? Math.round(Math.log(2) / ex.best.rate) : '—'} years.
              {ex && ex.worst.rate < 0 ? ` Even miracles stumble: its worst decade, from ${ex.worst.start}, saw income fall.` : ''}
            </>
          ) : (
            <>
              {MPD_BENCHMARKS[focus].name} fell from {pct(relStart, 0)} of American income to {pct(relNow, 0)}. Its worst decade, starting in {ex?.worst.start},
              saw income per person {ex && ex.worst.rate < 0 ? `shrink ${pct(-ex.worst.rate, 1)} a year` : 'barely grow'}, and over the whole period it grew {pct(g, 1)} a year.
              Growth collapses, often after wars, hyperinflations or political breakdown, are as much a part of the story as miracles.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Scale"
            options={[
              { value: 'relative' as Mode, label: 'Relative to the US' },
              { value: 'absolute' as Mode, label: 'In dollars' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Focus
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={focus} onChange={(e) => { setFocus(e.target.value); setShown((s) => (s.includes(e.target.value) ? s : [...s, e.target.value])); }}>
              {[...MIRACLES, ...DISASTERS].map((c) => (
                <option key={c} value={c}>
                  {MPD_BENCHMARKS[c].name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {[['Miracles', MIRACLES], ['Disasters', DISASTERS]].map(([title, list]) => (
          <div key={title as string} className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs text-muted-foreground">{title as string}</span>
            {(list as string[]).map((c) => (
              <ToggleButton key={c} pressed={shown.includes(c)} onPressedChange={(on) => setShown((s) => (on ? [...s, c] : s.filter((x) => x !== c)))}>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: countryColor(c) }} />
                {MPD_BENCHMARKS[c].name}
              </ToggleButton>
            ))}
          </div>
        ))}
        <DemoNote>
          Maddison Project Database 2023 (Bolt and van Zanden 2024), CC BY 4.0, GDP per person in 2011 dollars. Botswana’s series starts in 1950;
          decade figures are average annual log growth over the best and worst ten-year windows. {mpdSourcesFor([...MIRACLES, ...DISASTERS, 'USA'])}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
