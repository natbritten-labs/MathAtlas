'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped, log10, shortBig } from '@/lib/abc/bigint';
import { finderNames, RECORD_TRIPLES } from '@/lib/abc/records';
import { INK, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { useHitSearch } from './useHitSearch';

/**
 * Every hit found live (c up to two million) and the 241 known triples of quality above 1.4,
 * plotted as quality against the number of digits of c.
 */

const SIZES = [
  { value: 100_000, label: '10⁵' },
  { value: 1_000_000, label: '10⁶' },
  { value: 2_000_000, label: '2·10⁶' },
] as const;

interface Point {
  x: number;
  q: number;
  text: string;
  record: boolean;
}

const X_MAX = 30;
const Q_MIN = 1;
const Q_MAX = 1.68;
const RECORD_POINTS: Point[] = RECORD_TRIPLES.map((r) => ({
  x: log10(r.c),
  q: r.quality,
  text: `#${r.rank}: ${r.aText} + ${r.bText} = ${r.cText}, q = ${r.quality.toFixed(4)} (${finderNames(r.finders)})`,
  record: true,
}));

export function QualityScatter() {
  const [size, setSize] = useState<number>(100_000);
  const search = useHitSearch(100_000);
  const [showRecords, setShowRecords] = useState(true);
  const [hover, setHover] = useState<Point | null>(null);

  const live: Point[] = useMemo(
    () => search.hits.map((h) => ({ x: Math.log10(h.c), q: h.quality, text: `${grouped(h.a)} + ${grouped(h.b)} = ${grouped(h.c)}, q = ${h.quality.toFixed(4)}`, record: false })),
    [search.hits]
  );
  const points = useMemo(() => (showRecords ? [...live, ...RECORD_POINTS] : live), [live, showRecords]);

  const plotFor = (w: number, h: number) => makePlot(w, h, [0, X_MAX], [Q_MIN, Q_MAX], { left: 46, right: 12, top: 12, bottom: 36 });

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25, 30], [1, 1.2, 1.4, 1.6], { xLabel: 'digits of c (log₁₀ c)', fmtY: (v) => v.toFixed(1) });
      // the line q = 1.4 that defines a good triple
      ctx.strokeStyle = INK.data;
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(1.4));
      ctx.lineTo(plot.left + plot.width, plot.y(1.4));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // live searched region
      ctx.fillStyle = INK.hitSoft;
      ctx.fillRect(plot.left, plot.top, plot.x(Math.log10(Math.max(10, search.reached))) - plot.left, plot.height);
      for (const p of points) {
        ctx.fillStyle = p.record ? INK.data : INK.hit;
        ctx.beginPath();
        ctx.arc(plot.x(p.x), plot.y(p.q), p.record ? 3 : 1.8, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (hover) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(hover.x), plot.y(hover.q), 6, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, 'q = 1.4', plot.left + plot.width - 4, plot.y(1.4) + 10, INK.data, 'right');
      label(ctx, `searched live up to ${grouped(search.reached)}`, plot.left + 6, plot.top + plot.height - 10, INK.hit);
    },
    [points, hover, search.reached]
  );

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const plot = plotFor(r.width, r.height);
    let best: Point | null = null;
    let bestD = 18 * 18;
    for (const p of points) {
      const dx = plot.x(p.x) - px;
      const dy = plot.y(p.q) - py;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    setHover(best);
  };

  const topRecord = RECORD_TRIPLES[0];
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Live search size"
            options={SIZES}
            value={size}
            onValueChange={(v) => {
              setSize(v);
              search.start(v);
            }}
          />
          <ToggleButton pressed={showRecords} onPressedChange={setShowRecords}>
            Show the 241 good triples
          </ToggleButton>
        </div>
      </DemoControls>
      <div className="p-4">
        <canvas
          ref={ref}
          className="h-[320px] w-full touch-none rounded"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label="Quality of abc hits against the size of c"
        />
        <p className="mt-2 min-h-[2.5em] break-all font-mono text-xs text-muted-foreground">{hover ? hover.text : 'Point at a dot to read its triple.'}</p>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.hit}>hits found here, live</Key>
          <Key colour={INK.data}>the good triples (de Smit’s list)</Key>
        </Legend>
        <DemoCallout tone={showRecords ? 'orange' : 'emerald'}>
          {showRecords
            ? `Live hits crowd near q = 1 and the good triples are spread out to c with ${Math.round(log10(RECORD_TRIPLES.reduce((m, r) => (r.c > m ? r.c : m), BigInt(1))))} digits. Not one has quality above Reyssat’s ${topRecord.quality.toFixed(4)}, found in 1987 with c = ${shortBig(topRecord.c)}. Searches up to 10¹⁸ and beyond have not beaten it.`
            : `${grouped(search.hits.length)} hits up to ${grouped(search.reached)}: almost all have quality below 1.2. The conjecture predicts that above any line q = 1 + ε the dots eventually stop.`}
        </DemoCallout>
        <DemoNote>
          Qualities of the good triples are recomputed here from their factorisations. Hits are drawn as small green dots; the shaded band is the range
          searched in your browser.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
