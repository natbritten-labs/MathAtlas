'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { tripleMultipleOfThree } from '@/lib/twin-primes/pairs';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { useTwinScan } from '../shared/useTwinScan';

/**
 * Count the gaps between consecutive primes up to N, live. Gap 1 happens once (2, 3), odd gaps
 * never, and gap 2 is the smallest that keeps coming back. A second panel shows why gap 2 cannot
 * happen twice in a row: one of p, p + 2, p + 4 is a multiple of 3.
 */

const T_MIN = 3;
const T_MAX = 7.5;
const MAX_GAP_SHOWN = 40;

export function GapStats() {
  const [t, setT] = useState(6);
  const N = Math.round(10 ** t);
  const run = useTwinScan([1e6]);
  const scan = run.scan;
  const counts = useMemo(() => (scan ? scan.gapCounts.slice() : []), [scan, run.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const reached = scan ? Math.min(scan.limit, Math.max(0, scan.stream.next - 2)) : 0;
  const total = counts.reduce((a, b) => a + b, 0);
  const [p, setP] = useState(41);

  const ref = useCanvas(
    (ctx, width, height) => {
      const maxCount = Math.max(1, ...counts.slice(1, MAX_GAP_SHOWN + 1));
      const plot = makePlot(width, height, [0, MAX_GAP_SHOWN + 1], [0, maxCount * 1.12], { left: 64, right: 12, top: 14, bottom: 38 });
      const ticksY = [0, maxCount / 2, maxCount].map((v) => Math.round(v));
      drawAxes(ctx, plot, [2, 6, 10, 14, 18, 22, 26, 30, 34, 38], ticksY, { xLabel: 'gap between consecutive primes', fmtY: (v) => grouped(v) });
      const bw = (plot.width / (MAX_GAP_SHOWN + 1)) * 0.8;
      for (let g = 1; g <= MAX_GAP_SHOWN; g++) {
        const c = counts[g] ?? 0;
        if (!c) continue;
        const x = plot.x(g) - bw / 2;
        const y = plot.y(c);
        ctx.fillStyle = g === 2 ? INK.twin : g % 6 === 0 ? INK.prime : 'rgba(56, 189, 248, 0.55)';
        ctx.fillRect(x, y, bw, plot.y(0) - y);
      }
      if ((counts[2] ?? 0) > 0) label(ctx, 'twins', plot.x(2) + bw, plot.y(counts[2]) - 8, INK.twin);
      if ((counts[1] ?? 0) > 0) label(ctx, '(2, 3)', plot.x(1) - 2, plot.y(0) - 10, INK.dim, 'center');
    },
    [counts]
  );

  const g2 = counts[2] ?? 0;
  const g4 = counts[4] ?? 0;
  const g6 = counts[6] ?? 0;
  const common = counts.reduce((best, c, g) => (c > (counts[best] ?? 0) ? g : best), 2);
  const odd = counts.reduce((a, c, g) => (g % 2 === 1 && g > 1 ? a + c : a), 0);
  const m3 = tripleMultipleOfThree(p);
  const triple = [p, p + 2, p + 4];

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="Histogram of gaps between consecutive primes" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(g2)} label="gaps of 2 (twin pairs)" />
          <DemoStat value={grouped(g4)} label="gaps of 4" tone="cyan" />
          <DemoStat value={grouped(g6)} label="gaps of 6" tone="cyan" />
          <DemoStat value={common} label="most common gap so far" tone="cyan" />
        </div>
        <LabeledSlider label="count every gap below N (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => run.start([N])} disabled={run.running}>
            Count up to {grouped(N)}
          </ActionButton>
          {run.running && <ActionButton onClick={run.stop}>Stop</ActionButton>}
          <div className="h-2 min-w-[120px] flex-1 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${run.progress * 100}%` }} />
          </div>
        </div>
        <DemoCallout>
          {run.done
            ? `Among the ${grouped(total)} gaps up to ${grouped(reached)}: one gap of 1, between 2 and 3, and ${odd === 0 ? 'no other odd gap at all, since both ends of every other gap are odd' : `${odd} odd gaps`}. Gaps of 2 and 4 are almost equally common (${grouped(g2)} and ${grouped(g4)}), and gaps of 6 beat both (${grouped(g6)}, ${(g6 / Math.max(1, g2)).toFixed(2)} times the twins), because a gap of 6 does not have to avoid a multiple of 3.${common === 6 ? ' Six is the most common gap of all here: the jumping champion.' : ''}`
            : `Counting… ${grouped(total)} gaps so far, up to ${grouped(reached)}.`}
        </DemoCallout>
      </DemoControls>
      <DemoControls>
        <LabeledSlider label="start a triple p, p + 2, p + 4 at p" min={3} max={199} step={2} value={p} onValueChange={setP} />
        <div className="flex flex-wrap gap-2 font-mono text-sm">
          {triple.map((n, i) => (
            <span
              key={n}
              className="rounded border px-2 py-1"
              style={{ borderColor: 2 * i === m3 ? INK.claim : 'rgba(148,163,184,0.3)', color: 2 * i === m3 ? INK.claim : INK.text }}
            >
              {n}
              {2 * i === m3 ? ` = 3 × ${n / 3}` : ''}
            </span>
          ))}
        </div>
        <DemoCallout tone="rose">
          {p === 3
            ? '3, 5, 7: all three prime, because the multiple of 3 among them is 3 itself. This is the only time it happens.'
            : `${triple[m3 / 2]} is a multiple of 3, so p, p + 2, p + 4 cannot all be prime. The three numbers fall in different classes mod 3, so one of them always is. Two gaps of 2 in a row happen only at 3, 5, 7, and that is why 2 is the smallest gap that can repeat forever, if any does.`}
        </DemoCallout>
        <DemoNote>The gap counts come from a segmented sieve that runs a few milliseconds per frame. Even 3 × 10⁷ takes well under a second.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
