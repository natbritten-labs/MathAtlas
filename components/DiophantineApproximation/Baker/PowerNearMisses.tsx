'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { powerPairs } from '@/lib/diophantine/linear-forms';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { sup } from '../Ineffective/format';

/**
 * How close can 2^a come to 3^b? For each b, the nearest a and the size of
 * Λ = a·log 2 − b·log 3, computed from log 2 and log 3 to 70 digits. The records are the
 * convergents of log 3 / log 2, and Baker’s theory says |Λ| can never be smaller than a power of b.
 */

export function PowerNearMisses() {
  const [logB, setLogB] = useState(3);
  const B = Math.round(10 ** logB);
  const deferredB = useDeferredValue(B);
  const pairs = useMemo(() => powerPairs(deferredB), [deferredB]);
  const records = useMemo(() => {
    const out: typeof pairs = [];
    let best = Infinity;
    for (const p of pairs) {
      if (p.log10Lambda < best) {
        best = p.log10Lambda;
        out.push(p);
      }
    }
    return out;
  }, [pairs]);
  const last = records[records.length - 1];
  const yMin = Math.min(-2, Math.floor(last.log10Lambda) - 1);
  const xMax = Math.max(1, Math.log10(deferredB));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, xMax], [yMin, 0.5], { left: 44, right: 14, top: 14, bottom: 38 });
      const xt = Array.from({ length: Math.floor(xMax) + 1 }, (_, i) => i);
      const yt: number[] = [];
      for (let v = 0; v >= yMin; v -= yMin < -8 ? 2 : 1) yt.push(v);
      drawAxes(ctx, plot, xt, yt, { xLabel: 'log₁₀ b', fmtX: (v) => `10${sup(v)}`, fmtY: (v) => String(v) });
      // Thin the cloud so a hundred thousand points draw quickly: one dot per pixel column’s minimum.
      const cols = new Map<number, number>();
      for (const p of pairs) {
        const px = Math.round(plot.x(Math.log10(p.b)));
        const prev = cols.get(px);
        if (prev === undefined || p.log10Lambda < prev) cols.set(px, p.log10Lambda);
      }
      if (pairs.length < 3000) for (const p of pairs) disc(ctx, plot.x(Math.log10(p.b)), plot.y(p.log10Lambda), 1.5, INK.muted);
      else for (const [px, v] of cols) disc(ctx, px, plot.y(v), 1.3, INK.muted);
      drawCurve(ctx, plot, [[0, Math.log10(Math.LN2)], [xMax, Math.log10(Math.LN2) - xMax]], INK.bound, 1.5, [6, 4]);
      records.forEach((r, i) => {
        const px = plot.x(Math.log10(r.b));
        const py = plot.y(r.log10Lambda);
        disc(ctx, px, py, 4, INK.convergent);
        if (i >= records.length - 3 && r.b >= 5) label(ctx, `3${sup(r.b)} ≈ 2${sup(r.a)}`, px - 6, py + 13, INK.convergent, 'right');
      });
    },
    [pairs, records, yMin, xMax]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="For each b, how close the nearest power of 2 comes to 3 to the b, on a log scale, with the record near misses marked"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`3${sup(last.b)} ≈ 2${sup(last.a)}`} label={`closest pair with b ≤ ${B.toLocaleString('en-US')}`} />
          <DemoStat value={`10${sup(last.log10Lambda.toFixed(1))}`} label="|a·log 2 − b·log 3|" />
          <DemoStat value={records.length} label="record near misses" />
          <DemoStat value={B.toLocaleString('en-US')} label="values of b checked" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="b up to" min={1} max={5} step={0.01} value={logB} displayValue={B.toLocaleString('en-US')} onValueChange={setLogB} />
        <Legend>
          <Key colour={INK.muted}>the nearest a for each b</Key>
          <Key colour={INK.convergent}>records: convergents of log 3 / log 2</Key>
          <Key colour={INK.bound} dashed>
            log 2 / b
          </Key>
        </Legend>
        <NearMissCallout records={records.map((r) => r.b)} lastLog={last.log10Lambda} b={last.b} />
        <DemoNote>
          The records are the denominators of the convergents of log 3 / log 2 = [1; 1, 1, 2, 2, 3, 1, 5, 2, 23, …], which is why they sit near the dashed line:
          a best approximation b·θ ≈ a misses by less than 1/b. Baker’s theorem gives the other side, |Λ| &gt; b<sup>−C</sup> for an explicit C, so 2ᵃ and 3ᵇ can never be
          much closer than this.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function NearMissCallout({ records, lastLog, b }: { records: number[]; lastLog: number; b: number }) {
  if (b <= 12) {
    return (
      <DemoCallout>
        3¹² = 531,441 and 2¹⁹ = 524,288 differ by about 1.4%: the reason twelve fifths of a perfect fifth come close to seven octaves in music. Slide b higher to
        find closer pairs.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      The record b values so far, {records.join(', ')}, are exactly the convergent denominators of log 3 / log 2. The best has |Λ| about {`10^${lastLog.toFixed(1)}`}.
      Each new record is closer, but only by about as much as the size of b allows: Λ is a linear form in two logarithms, and Baker’s theory bounds it below by a
      power of b. That lower bound is what makes equations like 3ᵇ − 2ᵃ = c solvable.
    </DemoCallout>
  );
}
