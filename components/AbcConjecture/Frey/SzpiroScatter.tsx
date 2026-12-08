'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { analyseFrey } from '@/lib/abc/frey';
import { findHits } from '@/lib/abc/hits';
import { RECORD_TRIPLES } from '@/lib/abc/records';
import { prettyFactorString } from '@/lib/abc/triple';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Szpiro ratio against quality for the Frey curve of every hit up to N and every record triple.
 * Each point needs a conductor from Tate's algorithm, so the points are computed a few at a time.
 */

interface Point {
  label: string;
  q: number;
  sigma: number;
  record: boolean;
}

const SIZES = [1000, 10_000, 100_000, 1_000_000] as const;

export function SzpiroScatter() {
  const [size, setSize] = useState<(typeof SIZES)[number]>(100_000);
  const [showRecords, setShowRecords] = useState(true);
  const [points, setPoints] = useState<Point[]>([]);
  const [running, setRunning] = useState(false);
  const queue = useRef<{ a: bigint; b: bigint; label: string; record: boolean }[]>([]);
  const [hover, setHover] = useState<Point | null>(null);

  const total = useMemo(() => findHits(size).length + RECORD_TRIPLES.length, [size]);

  useEffect(() => {
    const hits = findHits(size).map((h) => ({ a: BigInt(h.a), b: BigInt(h.b), label: `${h.a} + ${h.b} = ${h.c}`, record: false }));
    const records = RECORD_TRIPLES.map((r) => ({ a: r.a, b: r.b, label: `record #${r.rank}: ${prettyFactorString(r.aText)} + ${prettyFactorString(r.bText)} = ${prettyFactorString(r.cText)}`, record: true }));
    queue.current = [...records, ...hits];
    setPoints([]);
    setRunning(true);
  }, [size]);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const fresh: Point[] = [];
      while (queue.current.length && performance.now() - start < budgetMs) {
        const t = queue.current.shift()!;
        const F = analyseFrey(t.a, t.b);
        if (F.complete && Number.isFinite(F.szpiro)) fresh.push({ label: t.label, q: F.quality, sigma: F.szpiro, record: t.record });
      }
      if (fresh.length) setPoints((p) => [...p, ...fresh]);
      return queue.current.length > 0;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const visible = showRecords ? points : points.filter((p) => !p.record);
  const best = visible.reduce<Point | null>((m, p) => (m === null || p.sigma > m.sigma ? p : m), null);
  const above6 = visible.filter((p) => p.sigma > 6).length;

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [1, 1.7], [0, 10], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7], [0, 2, 4, 6, 8, 10], {
        xLabel: 'quality q',
        yLabel: 'Szpiro ratio σ',
        fmtX: (v) => v.toFixed(1),
      });
      drawCurve(ctx, plot, [[1, 6], [1.7, 6]], INK.conjecture, 1.5, [6, 4]);
      label(ctx, 'σ = 6', plot.x(1.01), plot.y(6) - 9, INK.conjecture);
      drawCurve(ctx, plot, [[1, 6], [1.7, 10.2]], INK.rad, 1.2, [2, 3]);
      label(ctx, 'σ = 6q', plot.x(1.52), plot.y(9.4), INK.rad);
      for (const p of visible) {
        disc(ctx, plot.x(p.q), plot.y(p.sigma), p.record ? 3.2 : 2.2, p.record ? INK.data : INK.hit);
      }
      if (hover) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(plot.x(hover.q), plot.y(hover.sigma), 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    [visible, hover],
  );

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const plot = makePlot(w, h, [1, 1.7], [0, 10], { left: 44, right: 14, top: 14, bottom: 38 });
    let bestD = 144;
    let found: Point | null = null;
    for (const p of visible) {
      const d = (plot.x(p.q) - px) ** 2 + (plot.y(p.sigma) - py) ** 2;
      if (d < bestD) {
        bestD = d;
        found = p;
      }
    }
    setHover(found);
  };

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Hits up to"
          options={SIZES.map((s) => ({ value: s, label: `hits with c ≤ ${s.toLocaleString('en-US')}` }))}
          value={size}
          onValueChange={setSize}
        />
        <ToggleButton pressed={showRecords} onPressedChange={setShowRecords}>
          Show the 241 record triples
        </ToggleButton>
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <canvas ref={ref} onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="h-72 w-full rounded-md sm:h-80" aria-label="Szpiro ratio against quality" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={`${points.length} / ${total}`} label="Frey curves computed" />
            <DemoStat value={best ? best.sigma.toFixed(3) : '—'} label="largest Szpiro ratio shown" tone="rose" />
            <DemoStat value={above6} label="points above σ = 6" tone="violet" />
            <DemoStat value={running ? 'running' : 'done'} label="Tate’s algorithm" />
          </div>
          <div className="min-h-[3rem] break-all rounded-md border p-2 font-mono text-xs text-muted-foreground">
            {hover ? `${hover.label}: q = ${hover.q.toFixed(4)}, σ = ${hover.sigma.toFixed(3)}` : 'Point at a dot to name its triple.'}
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.hit}>a hit found live</Key>
          <Key colour={INK.data}>a record triple (de Smit’s list)</Key>
          <Key colour={INK.conjecture} dashed>
            Szpiro’s exponent 6
          </Key>
          <Key colour={INK.rad} dashed>
            σ = 6q
          </Key>
        </Legend>
        <DemoCallout>
          {best
            ? `The largest ratio here is ${best.sigma.toFixed(3)}, from ${best.label.length > 70 ? best.label.slice(0, 70) + '…' : best.label}. `
            : 'Computing conductors… '}
          {above6 > 0
            ? `${above6} of the ${visible.length} curves have σ above 6. Szpiro’s conjecture allows that, but for every ε only finitely many curves may pass 6 + ε. `
            : ''}
          The points climb with q because |Δmin| is about (abc)², up to a power of 2, and N is about rad(abc): σ is roughly 2·log(abc)/log rad(abc), which lies
          between 2q and 6q.
        </DemoCallout>
        <DemoNote>
          σ = log|Δmin| / log N with Δmin and N from Tate’s algorithm for y² = x(x − a)(x + b). The record triples are factored afresh in BigInt before their
          curves are analysed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
