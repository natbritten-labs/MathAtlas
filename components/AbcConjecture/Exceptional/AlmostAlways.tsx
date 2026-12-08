'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { countExceptional, sampleTriples, totalTriples, type SampledTriple } from '@/lib/abc/exceptional';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { useWideSearch } from './useWideSearch';

/**
 * Draw coprime triples at random with c ≤ 10^5 and see where their radicals sit: rad(abc) = c^e
 * with e almost always between 2 and 3. Hits (e < 1) are a vanishing sliver, counted exactly.
 */

const X = 100_000;
const BATCH = 2000;
const BINS = 64;
const E_MAX = 3.2;

export function AlmostAlways() {
  const search = useWideSearch(X);
  const [sample, setSample] = useState<SampledTriple[]>([]);
  const [draws, setDraws] = useState(0);
  // Random draws happen in the browser only, so the server render and the first client render agree.
  useEffect(() => {
    setSample(sampleTriples(X, BATCH, 1));
    setDraws(1);
  }, []);
  const drawMore = () => {
    if (draws >= 10) return;
    setSample((s) => [...s, ...sampleTriples(X, BATCH, draws + 1)]);
    setDraws((d) => d + 1);
  };
  const reset = () => {
    setSample(sampleTriples(X, BATCH, 1));
    setDraws(1);
  };

  const total = useMemo(() => totalTriples(X), []);
  const hits = search.done ? countExceptional(search.triples, X, 1) : null;
  const sampleHits = sample.filter((t) => t.exponent < 1).length;
  const below2 = sample.filter((t) => t.exponent < 2).length;
  const median = useMemo(() => {
    if (!sample.length) return null;
    const s = sample.map((t) => t.exponent).sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  }, [sample]);
  const lowest = sample.reduce<SampledTriple | null>((m, t) => (m === null || t.exponent < m.exponent ? t : m), null);

  const ref = useCanvas(
    (ctx, width, height) => {
      const counts = new Array(BINS).fill(0);
      for (const t of sample) counts[Math.max(0, Math.min(BINS - 1, Math.floor((t.exponent / E_MAX) * BINS)))]++;
      const top = Math.max(10, ...counts);
      const plot = makePlot(width, height, [0, E_MAX], [0, top * 1.1], { left: 46, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2, 2.5, 3], [0, Math.round(top / 2), top], { xLabel: 'e, where rad(abc) = c^e', fmtX: (v) => String(v) });
      // The hit region e < 1.
      ctx.fillStyle = INK.hitSoft;
      ctx.fillRect(plot.x(0), plot.top, plot.x(1) - plot.x(0), plot.height);
      label(ctx, 'hits: e < 1', plot.x(0.08), plot.top + 12, INK.hit);
      const w = plot.width / BINS;
      counts.forEach((n, i) => {
        if (!n) return;
        const x = plot.left + i * w;
        ctx.fillStyle = (i + 1) / BINS * E_MAX <= 1 ? INK.hit : INK.c;
        ctx.fillRect(x + 0.5, plot.y(n), Math.max(1, w - 1), plot.y(0) - plot.y(n));
      });
      if (!sample.length) label(ctx, 'drawing triples…', plot.left + 10, plot.top + 30, INK.dim);
    },
    [sample]
  );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={drawMore} disabled={draws >= 10}>
            Draw {grouped(BATCH)} more
          </ActionButton>
          <ActionButton onClick={reset}>Start again</ActionButton>
        </div>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Histogram of the radical exponent of random abc triples" />
        <div className="grid grid-cols-2 gap-3 self-start">
          <DemoStat value={grouped(sample.length)} label={`random coprime triples with c ≤ ${grouped(X)}`} />
          <DemoStat value={median === null ? '—' : median.toFixed(2)} label="median e: rad(abc) = c^e" />
          <DemoStat value={sampleHits} label="hits among them" tone="emerald" />
          <DemoStat value={hits === null ? '…' : grouped(hits)} label={`hits among all ${grouped(total)} triples`} tone="emerald" />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.c}>random triples, by e</Key>
          <Key colour={INK.hit}>the hit region, e &lt; 1</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {sample.length === 0
            ? 'Drawing random triples…'
            : `Of ${grouped(sample.length)} random triples, ${sampleHits === 0 ? 'none is a hit' : `${sampleHits} ${sampleHits === 1 ? 'is a hit' : 'are hits'}`} and ${below2 === 0 ? 'none has' : `only ${below2} have`} rad(abc) below c². Half have e above ${median!.toFixed(2)}: for a typical triple rad(abc) is close to abc itself, about c^2.5 or more.${
                lowest ? ` The lowest drawn is ${lowest.a} + ${lowest.b} = ${lowest.c}, with e = ${lowest.exponent.toFixed(3)}.` : ''
              }${
                hits !== null
                  ? ` Exactly ${grouped(hits)} of all ${grouped(total)} coprime triples up to ${grouped(X)} are hits, one in ${grouped(Math.round(total / Math.max(1, hits)))}, so a sample this size expects ${((sample.length * hits) / total).toFixed(3)} of them.`
                  : ''
              }`}
        </DemoCallout>
        <DemoNote>
          Pairs a &lt; b with a + b ≤ {grouped(X)} are drawn uniformly at random (seeded, so a fresh page gives the same draws) and kept when coprime. The total
          number of coprime triples is half the sum of φ(c), computed exactly; it grows like 3X²/(2π²), while the number of hits grows by a factor of about 3.5 per power of ten in this range.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
