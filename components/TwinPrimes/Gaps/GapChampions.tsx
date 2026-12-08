'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { createGapScan, currentChampions, runGapScanFor, sixReignStart, type GapScan } from '@/lib/twin-primes/gaps';
import { INK, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Every gap between consecutive primes up to N, on a log scale, counted live; and the jumping
 * champions, the most common gap as the count goes on.
 */

const MAX_GAP = 120;

export function GapChampions() {
  const [t, setT] = useState(7);
  const N = Math.round(10 ** t);
  const scanRef = useRef<GapScan | null>(null);
  const [version, setVersion] = useState(0);
  const [running, setRunning] = useState(false);

  const start = (limit: number) => {
    scanRef.current = createGapScan(limit);
    setRunning(true);
    setVersion((v) => v + 1);
  };
  useEffect(() => start(1e7), []);

  useChunkedLoop(
    (budget) => {
      const s = scanRef.current;
      if (!s) return false;
      const more = runGapScanFor(s, budget);
      setVersion((v) => v + 1);
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const s = scanRef.current;
  const counts = s ? s.counts : [];
  const reached = s ? Math.min(s.limit, s.prev) : 0;
  const champs = s ? currentChampions(s) : [];
  const reign = s ? sixReignStart(s) : null;
  const total = counts.reduce((a, b) => a + b, 0);
  const largest = counts.length - 1;

  const ref = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(1, ...counts);
      const ymax = Math.ceil(Math.log10(top + 1));
      const plot = makePlot(width, height, [0, MAX_GAP + 2], [0, Math.max(1, ymax)], { left: 48, right: 12, top: 14, bottom: 36 });
      drawAxes(
        ctx,
        plot,
        [6, 30, 60, 90, 120],
        Array.from({ length: Math.max(1, ymax) + 1 }, (_, i) => i),
        { xLabel: 'gap', fmtY: (v) => `10${'⁰¹²³⁴⁵⁶⁷⁸'[v] ?? ''}` }
      );
      const bw = Math.max(1, (plot.width / (MAX_GAP + 2)) * 0.8);
      for (let g = 1; g <= MAX_GAP && g < counts.length; g++) {
        const c = counts[g];
        if (!c) continue;
        const y = plot.y(Math.log10(c + 1));
        ctx.fillStyle = champs.includes(g) ? INK.data : g === 2 ? INK.twin : g % 30 === 0 ? INK.prime : g % 6 === 0 ? 'rgba(56, 189, 248, 0.75)' : 'rgba(56, 189, 248, 0.4)';
        ctx.fillRect(plot.x(g) - bw / 2, y, bw, plot.y(0) - y);
      }
      if (champs.length) label(ctx, `champion: ${champs.join(', ')}`, plot.x(champs[0]) + 6, plot.top + 10, INK.data);
    },
    [version]
  );

  // The record of champion changes, compressed for display.
  const history = s ? s.history.slice(0, 18) : [];

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="Histogram of prime gaps on a log scale" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={champs.join(', ') || '—'} label={`jumping champion up to ${grouped(reached)}`} tone="orange" />
          <DemoStat value={reign ? grouped(reign) : '—'} label="6 has reigned alone since" tone="orange" />
          <DemoStat value={grouped(total)} label="gaps counted" tone="cyan" />
          <DemoStat value={largest > 0 ? largest : '—'} label="largest gap seen" tone="cyan" />
        </div>
        <LabeledSlider label="count gaps between primes up to N (log scale)" min={3} max={8} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => start(N)} disabled={running}>
            Count up to {grouped(N)}
          </ActionButton>
          {running && <ActionButton onClick={() => setRunning(false)}>Stop</ActionButton>}
          <div className="h-2 min-w-[120px] flex-1 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${s ? Math.min(100, (reached / s.limit) * 100) : 0}%` }} />
          </div>
        </div>
        <Legend>
          <Key colour={INK.data}>jumping champion</Key>
          <Key colour={INK.twin}>gap 2</Key>
          <Key colour={INK.prime}>multiples of 6 and 30</Key>
        </Legend>
        <div className="flex flex-wrap gap-1.5 font-mono text-[11px] text-muted-foreground">
          {history.map((h) => (
            <span key={h.x} className="rounded border border-border px-1.5 py-0.5">
              {grouped(h.x)}: {h.champions.join('/')}
            </span>
          ))}
          {s && s.history.length > history.length && <span className="px-1.5 py-0.5">… {s.history.length - history.length} more changes</span>}
        </div>
        <DemoCallout tone="orange">
          {!s || reached < 1000
            ? 'Counting…'
            : `Up to ${grouped(reached)} the most common gap is ${champs.join(' and ')}. ${
                reign ? `It took over for good at ${grouped(reign)}, after a tussle between 2, 4 and 6 below a thousand (the chips above). ` : ''
              }Bars at multiples of 6 stand out, and multiples of 30 more so: a gap divisible by 3 or 5 does not have to dodge those primes. Odlyzko, Rubinstein and Wolf (1999) estimated that 6 stays champion until about 1.7 × 10³⁵, when 30 takes over, then 210 from about 10⁴²⁵: the primorials.`}
          {s && reached > 1e7 && largest > 0 ? ` The largest gap so far, ${largest}, is far out in the thin tail on the right.` : ''}
        </DemoCallout>
        <DemoNote>
          Gaps are counted between consecutive primes up to N with a segmented sieve, a few milliseconds per frame; 10⁸ takes a second or two. Heights are
          on a log scale, so the tail is visible.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
