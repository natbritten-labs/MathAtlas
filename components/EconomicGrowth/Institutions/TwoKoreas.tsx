'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { seriesPoints, valueAt, type Point } from '@/lib/economic-growth/series';
import { ECON, TINY_FONT, countryColor, dot, drawScreenText, frame, legend, line, money, vMarker } from '../shared/chart';

/**
 * South and North Korea from the Maddison Project: one people, one
 * language, one history until 1945, then two economic systems. The North
 * has no estimates between 1944 and 1989, which the chart leaves blank.
 */

const HEIGHT = 340;

/** Points split into runs wherever the gap between years exceeds `gap`. */
function runs(points: readonly Point[], gap = 5): Point[][] {
  const out: Point[][] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && p.year - last[last.length - 1].year <= gap) last.push(p);
    else out.push([p]);
  }
  return out;
}

export function TwoKoreas() {
  const south = useMemo(() => seriesPoints('KOR').filter((p) => p.year >= 1911), []);
  const north = useMemo(() => seriesPoints('PRK').filter((p) => p.year >= 1911), []);
  const [year, setYear] = useState(2022);

  const s = valueAt(south, year);
  // only report the North where it has an estimate (no interpolation across the gap)
  const n = north.find((p) => p.year === year)?.value ?? null;
  const ratio = s != null && n != null ? s / n : null;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1911,
        xMax: 2022,
        yMin: 500,
        yMax: 60000,
        yLog: true,
        yFormat: money,
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'GDP per person, 2011 $ (log scale)',
        pad: [40, 14, 30, 50],
      });
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.fillRect(f.X(1944), f.top, f.X(1989) - f.X(1944), f.bottom - f.top);
      // the band is narrow on phones: shorten the label so it stays inside it
      ctx.font = TINY_FONT;
      const bandW = f.X(1989) - f.X(1944) - 16;
      const gapLabel = ctx.measureText('no estimates for the North').width <= bandW ? 'no estimates for the North' : 'no North data';
      drawScreenText(ctx, gapLabel, (f.X(1944) + f.X(1989)) / 2, f.bottom - 16, { color: ECON.muted, align: 'center', font: TINY_FONT });
      vMarker(ctx, f, 1945, 'division, 1945', 'rgba(253, 230, 138, 0.6)');
      line(ctx, f, south.map((p) => [p.year, p.value]), countryColor('KOR'), { width: 2.2 });
      for (const run of runs(north)) line(ctx, f, run.map((p) => [p.year, p.value]), countryColor('PRK'), { width: 2.2 });
      vMarker(ctx, f, year, '', 'rgba(226, 232, 240, 0.45)');
      if (s != null) dot(ctx, f.X(year), f.Y(s), 5, countryColor('KOR'), ECON.background);
      if (n != null) dot(ctx, f.X(year), f.Y(n), 5, countryColor('PRK'), ECON.background);
      legend(ctx, [{ label: 'South Korea', color: countryColor('KOR') }, { label: 'North Korea', color: countryColor('PRK') }], f.left + 8, 4, width - 10);
    },
    [year]
  );

  let message: React.ReactNode;
  if (year < 1945 && n != null) {
    message =
      ratio != null && ratio < 1 ? (
        <>
          In {year}, under Japanese rule, the north was the richer half: its income per person was about {(1 / ratio).toFixed(2)} times the
          south’s. Most of the peninsula’s heavy industry, mines and hydroelectric power were in the north.
        </>
      ) : (
        <>In {year}, under Japanese rule, the two halves had similar incomes per person. Geography, culture and history were shared.</>
      );
  } else if (n == null) {
    message = (
      <>
        The Maddison Project has no estimates for North Korea between 1944 and 1989; its government published almost nothing. The South, meanwhile,
        was {s != null ? money(s) : '—'} per person in {year}. Move the slider past 1990 to compare again.
      </>
    );
  } else {
    message = (
      <>
        In {year} the South was about {ratio!.toFixed(0)} times as rich per person as the North. Same people, same language, similar incomes before division:
        the biggest difference after 1945 was the set of rules, private property and markets with (eventually) elections in the South, central planning
        under a hereditary dictatorship in the North.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`GDP per person in South and North Korea, 1911 to 2022. In ${year}: South ${s != null ? money(s) : 'no data'}, North ${n != null ? money(n) : 'no data'}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={s != null ? money(s) : '—'} label={`South Korea, ${year}`} tone="indigo" />
          <DemoStat value={n != null ? money(n) : 'no data'} label={`North Korea, ${year}`} />
          <DemoStat value={ratio != null ? `${ratio.toFixed(ratio < 3 ? 2 : 0)}×` : '—'} label="South ÷ North" tone="emerald" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="Year" value={year} min={1911} max={2022} onValueChange={setYear} />
        <DemoNote>
          Maddison Project Database 2023, CC BY 4.0; the database takes South Korea to 1990 and North Korea for 1911–1940 and
          1990–2011 from Cha, Kim, Park and Park (eds), Historical Statistics of Korea (2020), and extends both to 2022. North Korea publishes almost
          no economic statistics, so its figures after 1990 are outside reconstructions and should be read as rough orders of magnitude.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
