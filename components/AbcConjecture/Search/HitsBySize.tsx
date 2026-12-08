'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { HIT_COUNTS, QUALITY_THRESHOLDS } from '@/lib/abc/hit-counts';
import { liveCountRows } from '@/lib/abc/search-stats';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { useHitSearch } from '../Hits/useHitSearch';

/**
 * The number of hits below 10^k for k up to 18 (ABC@Home’s complete enumeration), in six quality
 * bands, with the browser’s own counts laid over the rows it can reach.
 */

const COLOURS = ['#a78bfa', '#38bdf8', '#2dd4bf', '#34d399', '#fbbf24', '#fb7185'];
const SIZES = [
  { value: 10_000, label: '10⁴' },
  { value: 100_000, label: '10⁵' },
  { value: 1_000_000, label: '10⁶' },
] as const;

export function HitsBySize() {
  const [on, setOn] = useState<boolean[]>([true, false, false, true, false, true]);
  const [size, setSize] = useState<number>(100_000);
  const search = useHitSearch(100_000);
  const live = useMemo(() => (search.done ? liveCountRows(search.hits, search.N) : []), [search.done, search.hits, search.N]);
  const agree = live.filter((r) => r.published).every((r) => r.counts.every((c, i) => c === r.published![i]));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 18], [0, 7.5], { left: 46, right: 14, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12, 14, 16, 18], [0, 2, 4, 6], {
        xLabel: 'c below 10^k',
        fmtX: (v) => String(v),
        fmtY: (v) => `10^${v}`,
      });
      QUALITY_THRESHOLDS.forEach((q, i) => {
        if (!on[i]) return;
        const pts: [number, number][] = HIT_COUNTS.filter((r) => r.counts[i] > 0).map((r) => [r.exponent, Math.log10(r.counts[i])]);
        drawCurve(ctx, plot, pts, COLOURS[i], 2);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 2.5, COLOURS[i]);
        const lastPt = pts[pts.length - 1];
        if (lastPt) label(ctx, `q > ${q}`, plot.x(lastPt[0]) - 4, plot.y(lastPt[1]) - 10, COLOURS[i], 'right');
        for (const row of live) {
          if (row.counts[i] <= 0) continue;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(plot.x(row.exponent), plot.y(Math.log10(row.counts[i])), 6, 0, 2 * Math.PI);
          ctx.stroke();
        }
      });
    },
    [on, live]
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap gap-2">
          {QUALITY_THRESHOLDS.map((q, i) => (
            <ToggleButton key={q} pressed={on[i]} onPressedChange={(p) => setOn((prev) => prev.map((v, j) => (j === i ? p : v)))}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: COLOURS[i] }} />q &gt; {q}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Count live in this browser up to</span>
          <OptionGroup
            aria-label="Live search size"
            options={SIZES}
            value={size}
            onValueChange={(v) => {
              setSize(v);
              search.start(v);
            }}
          />
          {search.running && <span>searching… {grouped(search.reached)}</span>}
        </div>
      </DemoControls>
      <div className="p-4">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Number of abc hits below each power of ten, by quality" />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 text-left">c below</th>
                {QUALITY_THRESHOLDS.map((q) => (
                  <th key={q} className="py-1 pr-2">
                    q &gt; {q}
                  </th>
                ))}
                <th className="py-1 text-left">live check</th>
              </tr>
            </thead>
            <tbody>
              {HIT_COUNTS.map((r) => {
                const mine = live.find((l) => l.exponent === r.exponent);
                const ok = mine && mine.counts.every((c, i) => c === r.counts[i]);
                return (
                  <tr key={r.exponent} className="border-t border-border">
                    <td className="py-0.5 pr-2 text-left">
                      10<sup>{r.exponent}</sup>
                    </td>
                    {r.counts.map((c, i) => (
                      <td key={i} className="whitespace-nowrap py-0.5 pr-2">
                        {grouped(c)}
                      </td>
                    ))}
                    <td className="py-0.5 pl-2 text-left" style={{ color: ok ? INK.hit : undefined }}>
                      {mine ? (ok ? 'matches' : 'differs') : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={COLOURS[0]}>published counts, one line per quality band</Key>
          <Key colour="#ffffff">counted live here</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {search.done
            ? `Your browser found every hit with c ≤ ${grouped(search.N)} and counted them in the same six columns: ${agree ? 'every row it can reach matches the published table exactly' : 'some rows differ'}. The full table took ABC@Home’s volunteers until 2011. The growth slows: the q > 1 count multiplies by about 5 from 10^2 to 10^3 but by less than 2 from 10^17 to 10^18, while the q > 1.4 column gains only fourteen to seventeen triples per power of ten at the top.`
            : `Counting hits up to ${grouped(search.N)}… ${grouped(search.hits.length)} so far.`}
        </DemoCallout>
        <DemoNote>
          Source: Reken mee met ABC, “Synthese resultaten”, as tabulated on Wikipedia (retrieved 8 December 2026); Bart de Smit’s project page confirms
          the 14,482,065 triples below 10¹⁸. Row 10<sup>k</sup> counts triples with c &lt; 10<sup>k</sup>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
