'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { MPD_BENCHMARKS, MPD_BENCHMARK_YEARS, MPD_REGIONS } from '@/lib/economic-growth/data/maddison';
import { ranking } from '@/lib/economic-growth/series';
import { ECON, MPD_REGION_COLORS, TINY_FONT, drawScreenText, frame, money } from '../shared/chart';

/**
 * Every country with a Maddison estimate at a benchmark year, on one log
 * axis and coloured by region. Slide through the years to watch the spread
 * between richest and poorest open from a few times to a hundred times.
 */

const HEIGHT = 360;

function quantile(sorted: number[], q: number): number {
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

export function RichestAndPoorest() {
  const [yi, setYi] = useState(MPD_BENCHMARK_YEARS.length - 1);
  const [hover, setHover] = useState<string | null>(null);
  const year = MPD_BENCHMARK_YEARS[yi];
  const rows = useMemo(() => ranking(year), [year]);
  const values = rows.map((r) => r.value).sort((a, b) => a - b);
  const p90 = quantile(values, 0.9);
  const p10 = quantile(values, 0.1);

  // lay the dots out in a beeswarm: one row per region
  const layout = (width: number) => {
    const f = { left: 150, right: width - 16 };
    const X = (v: number) => f.left + ((Math.log(v) - Math.log(300)) / (Math.log(200000) - Math.log(300))) * (f.right - f.left);
    return { X, ...f };
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const fr = frame(ctx, width, height, {
        xMin: 300,
        xMax: 200000,
        yMin: 0,
        yMax: MPD_REGIONS.length,
        xLog: true,
        xFormat: money,
        yTicks: [],
        xLabel: 'GDP per person, 2011 $ (log scale)',
        pad: [20, 16, 34, 150],
      });
      const rowH = (fr.bottom - fr.top) / MPD_REGIONS.length;
      MPD_REGIONS.forEach((name, r) => {
        drawScreenText(ctx, name, fr.left - 8, fr.top + rowH * (r + 0.5), { color: MPD_REGION_COLORS[r], align: 'right', baseline: 'middle', font: TINY_FONT });
      });
      const placed: { x: number; y: number }[] = [];
      for (const row of rows) {
        const reg = MPD_BENCHMARKS[row.code].region;
        const x = fr.X(row.value);
        let y = fr.top + rowH * (reg + 0.5);
        // nudge up and down to avoid overlaps, staying inside the region's band
        // (when the band is full, take the least crowded spot)
        let best = Infinity;
        for (let k = 0; k < 12; k++) {
          const off = (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * 6;
          if (Math.abs(off) > rowH / 2 - 3) continue;
          const cy = fr.top + rowH * (reg + 0.5) + off;
          const hits = placed.filter((p) => Math.abs(p.x - x) < 6 && Math.abs(p.y - cy) < 6).length;
          if (hits < best) {
            best = hits;
            y = cy;
          }
          if (hits === 0) break;
        }
        placed.push({ x, y });
        const sel = row.code === hover;
        ctx.beginPath();
        ctx.arc(x, y, sel ? 5 : 3.2, 0, 2 * Math.PI);
        ctx.fillStyle = MPD_REGION_COLORS[reg];
        ctx.globalAlpha = sel ? 1 : 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (sel) drawScreenText(ctx, `${row.name} ${money(row.value)}`, x, y - 8, { color: ECON.text, align: x > width - 120 ? 'right' : 'center', baseline: 'bottom', font: TINY_FONT });
      }
      if (rows.length > 1) {
        for (const [v, label] of [[p10, '10th pct'], [p90, '90th pct']] as const) {
          ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(fr.X(v), fr.top);
          ctx.lineTo(fr.X(v), fr.bottom);
          ctx.stroke();
          ctx.setLineDash([]);
          drawScreenText(ctx, label, fr.X(v), fr.top - 13, { color: ECON.price, align: 'center', font: TINY_FONT });
        }
      }
    },
    [year, hover]
  );

  const richest = rows[0];
  const poorest = rows[rows.length - 1];

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Incomes of ${rows.length} countries in ${year}; richest ${richest?.name}, poorest ${poorest?.name}.`}
        onPointerMove={(e) => {
          const [px] = pointerPos(e);
          const { X } = layout(e.currentTarget.clientWidth);
          let best: string | null = null;
          let bd = 8;
          for (const r of rows) {
            const d = Math.abs(X(r.value) - px);
            if (d < bd) {
              bd = d;
              best = r.code;
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(rows.length)} label={`countries with an estimate in ${year}`} />
          <DemoStat value={richest ? `${richest.name}` : '—'} label={richest ? `richest, ${money(richest.value)}` : 'richest'} />
          <DemoStat value={poorest ? `${poorest.name}` : '—'} label={poorest ? `poorest, ${money(poorest.value)}` : 'poorest'} />
          <DemoStat value={`${(p90 / p10).toFixed(1)}×`} label="90th ÷ 10th percentile" tone="emerald" />
        </div>
        <DemoCallout>
          {year <= 1870 ? (
            <>
              In {year} the database has estimates for {rows.length} countries, and the 90th-percentile country was only about {(p90 / p10).toFixed(1)}{' '}
              times as rich as the 10th. Even the richest, {richest?.name}, had an income per person a typical poor country has today. The big gaps
              are recent.
            </>
          ) : (
            <>
              By {year} the spread has opened: {richest?.name} is about {Math.round((richest?.value ?? 0) / (poorest?.value ?? 1))} times as rich as{' '}
              {poorest?.name}, and the 90th-percentile country {(p90 / p10).toFixed(1)} times the 10th. Some regions moved right as a block while others
              stayed close to where all of humanity was in 1820.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Year" value={yi} displayValue={year} min={0} max={MPD_BENCHMARK_YEARS.length - 1} onValueChange={setYi} />
        <DemoNote>
          Maddison Project Database 2023, CC BY 4.0. Coverage grows over time: in 1820 many countries, especially in Africa, have no estimate, so the
          early spread is measured across fewer places. Hover a dot to name it. Each country’s original sources are listed in the database’s
          Sources sheet; those for the long historical series are listed in the deep dive below.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
