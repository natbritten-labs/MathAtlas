'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { seriesPoints, valueAt, worldPoints, type Point } from '@/lib/economic-growth/series';
import { mpdSourcesFor } from '@/lib/economic-growth/data/maddison-sources';
import { ECON, SMALL_FONT, TINY_FONT, countryColor, drawScreenText, frame, line, money, vMarker } from '../shared/chart';

/**
 * Income per person since year 1 for countries with long Maddison Project
 * series, and the world from 1820. Switch between a linear axis, where the
 * hockey stick appears, and a log axis, where steady growth is a straight
 * line and the pre-1800 world is visibly flat.
 */

const HEIGHT = 400;
const CHOICES = ['GBR', 'NLD', 'ITA', 'CHN', 'JPN', 'IND', 'USA', 'EGY'];
type Scale = 'linear' | 'log';
type Range = 1 | 1000 | 1500 | 1800;

export function TwoThousandYears() {
  const [scale, setScale] = useState<Scale>('linear');
  const [from, setFrom] = useState<Range>(1);
  const [shown, setShown] = useState<string[]>(['GBR', 'ITA', 'CHN', 'IND', 'USA']);
  const [cursor, setCursor] = useState<number | null>(null);

  const series = useMemo(() => Object.fromEntries(CHOICES.map((c) => [c, seriesPoints(c)])) as Record<string, Point[]>, []);
  const world = useMemo(() => worldPoints(), []);

  const yMax = scale === 'log' ? 100000 : 75000;
  const yMin = scale === 'log' ? 300 : 0;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: from,
        xMax: 2022,
        yMin,
        yMax,
        yLog: scale === 'log',
        yFormat: (v) => money(v),
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'GDP per person, 2011 international $',
        pad: [40, 14, 30, 50],
      });
      vMarker(ctx, f, 1800, '1800', 'rgba(253, 230, 138, 0.6)');
      for (const code of shown) {
        const pts = series[code].filter((p) => p.year >= from);
        // sparse early estimates are drawn as dots joined by a faint line
        line(ctx, f, pts.map((p) => [p.year, p.value]), countryColor(code), { width: 1.8 });
        for (const p of pts) {
          if (p.year < 1820 && series[code].filter((q) => Math.abs(q.year - p.year) < 30).length < 3) {
            ctx.beginPath();
            ctx.arc(f.X(p.year), f.Y(p.value), 2.5, 0, 2 * Math.PI);
            ctx.fillStyle = countryColor(code);
            ctx.fill();
          }
        }
      }
      line(ctx, f, world.map((p) => [p.year, p.value]), ECON.text, { width: 2.6, dash: [6, 4] });
      // legend
      let lx = f.left + 8;
      const ly = 4;
      ctx.font = TINY_FONT;
      for (const [label, color] of [...shown.map((c) => [MPD_BENCHMARKS[c].name, countryColor(c)]), ['World', ECON.text]]) {
        ctx.fillStyle = color;
        ctx.fillRect(lx, ly + 4, 10, 3);
        drawScreenText(ctx, label, lx + 13, ly, { color: ECON.text, font: TINY_FONT });
        lx += ctx.measureText(label).width + 26;
        if (lx > width - 60) break;
      }
      if (cursor != null) {
        const px = f.X(cursor);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.beginPath();
        ctx.moveTo(px, f.top);
        ctx.lineTo(px, f.bottom);
        ctx.stroke();
        drawScreenText(ctx, String(Math.round(cursor)), px, f.bottom - 14, { color: ECON.text, align: 'center', font: SMALL_FONT });
      }
    },
    [scale, from, shown, cursor]
  );

  const year = cursor ?? 2022;
  const readings = shown
    .map((c) => ({ code: c, v: valueAt(series[c], Math.round(year)) }))
    .filter((r): r is { code: string; v: number } => r.v != null)
    .sort((a, b) => b.v - a.v);
  const w1820 = world[0].value;
  const w2022 = world[world.length - 1].value;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Line chart of GDP per person from year ${from} to 2022 on a ${scale} scale.`}
        onPointerMove={(e) => {
          const [px] = pointerPos(e);
          const w = e.currentTarget.clientWidth;
          const t = (px - 50) / (w - 64);
          setCursor(t < 0 || t > 1 ? null : from + t * (2022 - from));
        }}
        onPointerLeave={() => setCursor(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(w1820)} label="world, 1820" />
          <DemoStat value={money(w2022)} label="world, 2022" tone="emerald" />
          <DemoStat value={`${(w2022 / w1820).toFixed(1)}×`} label="multiplied since 1820" />
          <DemoStat value={String(Math.round(year))} label={cursor == null ? 'year (hover the chart)' : 'year under the cursor'} />
        </div>
        {readings.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {readings.map((r) => (
              <span key={r.code} style={{ color: countryColor(r.code) }}>
                {MPD_BENCHMARKS[r.code].name} {money(r.v)}
              </span>
            ))}
          </div>
        )}
        <DemoCallout>
          {scale === 'linear' ? (
            <>
              On an ordinary axis the first eighteen centuries are a flat line hugging the floor, and then the curves turn upward like the blade
              of a hockey stick. The world as a whole has multiplied its income per person about {Math.round(w2022 / w1820)} times since 1820.
              Switch to the log scale to see what the flat part hides.
            </>
          ) : (
            <>
              On a log scale equal steps up mean equal percentage gains, so steady growth is a straight line. Before 1800 the lines wander up and
              down, with Italy and the Netherlands richer than most, but none of them climbs for long. After 1800 they tilt up and stay tilted, and
              the gaps between countries open into today’s differences.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Vertical scale"
            options={[
              { value: 'linear' as Scale, label: 'Linear scale' },
              { value: 'log' as Scale, label: 'Log scale' },
            ]}
            value={scale}
            onValueChange={setScale}
          />
          <OptionGroup
            aria-label="Start year"
            options={[
              { value: 1 as Range, label: 'From year 1' },
              { value: 1000 as Range, label: '1000' },
              { value: 1500 as Range, label: '1500' },
              { value: 1800 as Range, label: '1800' },
            ]}
            value={from}
            onValueChange={setFrom}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CHOICES.map((c) => (
            <ToggleButton
              key={c}
              pressed={shown.includes(c)}
              onPressedChange={(on) => setShown((s) => (on ? [...s, c] : s.filter((x) => x !== c)))}
            >
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: countryColor(c) }} />
              {MPD_BENCHMARKS[c].name}
            </ToggleButton>
          ))}
        </div>
        <DemoNote>
          Maddison Project Database 2023 (Bolt and van Zanden 2024), CC BY 4.0. Dots mark isolated early estimates, such as year 1 (Scheidel and
          Friesen 2009); the dashed white line is the database’s world average, available from 1820. Before 1700 the British series is England
          alone, and the Dutch series before 1807 is Holland. {mpdSourcesFor(CHOICES)}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
