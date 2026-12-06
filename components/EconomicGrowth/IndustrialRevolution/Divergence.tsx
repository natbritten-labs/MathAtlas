'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { seriesPoints, valueAt, type Point } from '@/lib/economic-growth/series';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { overtakeYear } from '@/lib/economic-growth/industrial';
import { ECON, countryColor, frame, legend, line, money, vMarker } from '../shared/chart';

/**
 * The Little and Great Divergences: GDP per person from 1300 to 1913 for
 * Britain, its European rivals and the great Asian economies, either as
 * dollars or relative to Britain.
 */

const HEIGHT = 380;
const CODES = ['GBR', 'NLD', 'ITA', 'ESP', 'SWE', 'CHN', 'JPN', 'IND'];
type Mode = 'level' | 'ratio';

export function Divergence() {
  const [mode, setMode] = useState<Mode>('ratio');
  const [year, setYear] = useState(1700);
  const [shown, setShown] = useState(['NLD', 'ITA', 'CHN', 'IND', 'JPN']);
  const series = useMemo(() => Object.fromEntries(CODES.map((c) => [c, seriesPoints(c).filter((p) => p.year >= 1300 && p.year <= 1913)])) as Record<string, Point[]>, []);
  const gbr = series.GBR;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1300,
        xMax: 1913,
        yMin: mode === 'ratio' ? 0.1 : 400,
        yMax: mode === 'ratio' ? 3 : 10000,
        yLog: true,
        yTicks: mode === 'ratio' ? [0.1, 0.2, 0.5, 1, 2] : [500, 1000, 2000, 5000, 10000],
        yFormat: mode === 'ratio' ? (v) => `${v}×` : money,
        xFormat: (v) => String(Math.round(v)),
        yLabel: mode === 'ratio' ? 'GDP per person relative to Britain (log scale)' : 'GDP per person, 2011 $ (log scale)',
        pad: [width < 500 ? 58 : 44, 14, 30, 50],
      });
      vMarker(ctx, f, year, String(year), ECON.price);
      if (mode === 'ratio') line(ctx, f, [[1300, 1], [1913, 1]], countryColor('GBR'), { width: 2 });
      else line(ctx, f, gbr.map((p) => [p.year, p.value]), countryColor('GBR'), { width: 2.4 });
      for (const c of shown) {
        const pts = series[c];
        const data: [number, number][] =
          mode === 'level'
            ? pts.map((p) => [p.year, p.value])
            : pts.flatMap((p) => {
                const b = valueAt(gbr, p.year);
                return b ? [[p.year, p.value / b] as [number, number]] : [];
              });
        line(ctx, f, data, countryColor(c), { width: 1.8 });
        if (pts.length < 40) for (const [x, y] of data) {
          ctx.beginPath();
          ctx.arc(f.X(x), f.Y(y), 2.2, 0, 2 * Math.PI);
          ctx.fillStyle = countryColor(c);
          ctx.fill();
        }
      }
      legend(ctx, ['GBR', ...shown].map((c) => ({ label: MPD_BENCHMARKS[c].name.replace('United Kingdom', 'Britain'), color: countryColor(c) })), f.left + 4, 4, width - 8);
    },
    [mode, year, shown],
  );

  const ratios = shown
    .map((c) => {
      const a = valueAt(series[c], year);
      const b = valueAt(gbr, year);
      return { c, r: a != null && b ? a / b : null };
    })
    .filter((x): x is { c: string; r: number } => x.r != null);
  const at = (pts: Point[]) => (y: number) => valueAt(pts, y);
  const passNL = overtakeYear(at(gbr), at(series.NLD));
  const passIT = overtakeYear(at(gbr), at(series.ITA));
  const britainLeads = passNL != null && passIT != null && year >= Math.max(passNL, passIT);
  const china = (() => {
    const a = valueAt(series.CHN, year);
    const b = valueAt(gbr, year);
    return a != null && b ? a / b : null;
  })();

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`GDP per person 1300–1913 ${mode === 'ratio' ? 'relative to Britain' : 'in dollars'}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(valueAt(gbr, year) ?? NaN)} label={`Britain, ${year}`} tone="rose" />
          <DemoStat value={china != null ? `${china.toFixed(2)}×` : '—'} label={`China relative to Britain, ${year}`} />
          <DemoStat value={passIT != null ? String(passIT) : '—'} label="Britain passes Italy for good" />
          <DemoStat value={passNL != null ? String(passNL) : '—'} label="Britain passes the Netherlands for good" />
        </div>
        {ratios.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {ratios.map(({ c, r }) => (
              <span key={c} style={{ color: countryColor(c) }}>
                {MPD_BENCHMARKS[c].name} {r.toFixed(2)}× Britain
              </span>
            ))}
          </div>
        )}
        <DemoCallout>
          {year < 1500 ? (
            <>
              In {year} China was about as rich as England, and Europe as a whole had no clear lead over Asia. When the Italian series begins in
              1451, Italy, with its trading cities, is about half as rich again as England.
            </>
          ) : year < 1750 ? (
            <>
              By {year} the Little Divergence is under way inside Europe: the North Sea economies of Holland and England pull ahead while Italy and
              Spain stagnate. China, at {china != null ? `${china.toFixed(2)}×` : 'a fraction of'} Britain’s income, is already falling behind,
              well before the factories: the Great Divergence began earlier than the textbook date of 1800.
            </>
          ) : !britainLeads ? (
            <>
              In {year} the Netherlands is still richer than Britain{passNL != null ? `, and stays so until ${passNL}` : ''}. China and India are
              falling ever further behind, well before the factories, steam and coal turned the Great Divergence into a chasm.
            </>
          ) : (
            <>
              In {year} Britain is the richest economy in this group, having passed Italy in {passIT ?? '—'} and the Netherlands in {passNL ?? '—'}.
              China and India are falling ever further behind: the Great Divergence that the factories, steam and coal turned into a chasm.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Year" value={year} min={1300} max={1913} step={5} onValueChange={setYear} />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Show"
            options={[
              { value: 'ratio' as Mode, label: 'Relative to Britain' },
              { value: 'level' as Mode, label: 'In dollars' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CODES.filter((c) => c !== 'GBR').map((c) => (
            <ToggleButton key={c} pressed={shown.includes(c)} onPressedChange={(on) => setShown((s) => (on ? [...s, c] : s.filter((x) => x !== c)))}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: countryColor(c) }} />
              {MPD_BENCHMARKS[c].name}
            </ToggleButton>
          ))}
        </div>
        <DemoNote>
          Maddison Project Database 2023 (Bolt and van Zanden 2024), CC BY 4.0. Britain is England before 1700. Values between estimates are
          interpolated on the log scale; dots mark sparse series. {mpdSourcesFor(CODES)}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
