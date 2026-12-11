'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { BoxCounter, coverArea, filledSquare, lineSegment, matchedPerronDepth, perronRegion, sierpinski } from '@/lib/kakeya/dimension';
import { bestBoundAlpha } from '@/lib/kakeya/perron';
import { INK, disc, drawAxes, drawCurve, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed } from '../shared/format';

/**
 * The area of the δ-box cover, N(δ)·δ², as δ shrinks. A filled square keeps its area; a set of
 * dimension s < 2 loses it like δ^(2−s), a power of δ. Perron trees matched to the scale (slivers
 * about δ wide) lose area too, but far more slowly than any power: this is what "area zero but
 * dimension 2" looks like at finite scales.
 */

const JS = Array.from({ length: 13 }, (_, i) => 2 + i * 0.5); // δ = 2^−j up to 2^−8
type Series = 'square' | 'sierpinski' | 'segment' | 'perron';
const SERIES: { id: Series; name: string; colour: string }[] = [
  { id: 'square', name: 'filled square (dimension 2, area 1)', colour: INK.text },
  { id: 'perron', name: 'Perron tree matched to δ', colour: INK.needle },
  { id: 'sierpinski', name: 'Sierpinski triangle (dimension 1.585)', colour: INK.area },
  { id: 'segment', name: 'segment (dimension 1)', colour: INK.proved },
];

function countFor(id: Series, delta: number): number {
  switch (id) {
    case 'square':
      return new BoxCounter(filledSquare()).count(delta);
    case 'sierpinski':
      return new BoxCounter(sierpinski(9)).count(delta);
    case 'segment':
      return new BoxCounter(lineSegment()).count(delta);
    case 'perron': {
      const k = matchedPerronDepth(delta);
      return new BoxCounter(perronRegion(k, bestBoundAlpha(Math.max(2, k)))).count(delta);
    }
  }
}

export function CoverArea() {
  const [cursor, setCursor] = useState(6);
  const data = useRef<Record<Series, number[]>>({ square: [], sierpinski: [], segment: [], perron: [] });
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      while (performance.now() - t0 < budget) {
        const next = SERIES.find((s) => data.current[s.id].length < JS.length);
        if (!next) {
          setRunning(false);
          setTick((t) => t + 1);
          return false;
        }
        const list = data.current[next.id];
        const delta = 2 ** -JS[list.length];
        list.push(coverArea(countFor(next.id, delta), delta));
      }
      setTick((t) => (t + 1) % 1_000_000);
      return true;
    },
    running,
    { budgetMs: 12 }
  );

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [JS[0] - 0.2, JS[JS.length - 1] + 0.2], [-3, 0.3], { left: 44, right: 12, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7, 8], [-3, -2, -1, 0], {
        xLabel: 'box size δ (log scale, shrinking to the right)',
        fmtX: (v) => `2${superscript(-v)}`,
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      // 1/log(1/δ), scaled to meet the Perron series at the coarsest scale.
      const p0 = data.current.perron[0];
      if (p0) {
        const c = p0 * Math.log(2 ** JS[0]);
        drawCurve(
          ctx,
          plot,
          JS.map((j) => [j, Math.log10(c / Math.log(2 ** j))]),
          INK.dim,
          1.5,
          [6, 4]
        );
      }
      for (const s of SERIES) {
        const pts: [number, number][] = data.current[s.id].map((a, i) => [JS[i], Math.log10(a)]);
        drawCurve(ctx, plot, pts, s.colour, 2);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, s.colour);
      }
      ctx.strokeStyle = INK.accentSoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plot.x(cursor), plot.top);
      ctx.lineTo(plot.x(cursor), plot.top + plot.height);
      ctx.stroke();
    },
    [data.current.perron.length, data.current.segment.length, cursor]
  );

  const i = JS.findIndex((j) => Math.abs(j - cursor) < 1e-9);
  const at = (id: Series) => data.current[id][i];
  const halving = (id: Series) => {
    const a = data.current[id][i];
    const b = data.current[id][i - 2];
    return a !== undefined && b !== undefined && b > 0 ? a / b : NaN;
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="Area of the box cover against box size on log scales for a square, a Perron tree matched to the scale, the Sierpinski triangle and a segment"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SERIES.map((s) => (
            <DemoStat
              key={s.id}
              value={at(s.id) !== undefined ? fixed(at(s.id), 4) : '…'}
              label={`${s.name.split(' (')[0]}: × ${Number.isFinite(halving(s.id)) ? fixed(halving(s.id), 3) : '–'} per halving`}
              tone={s.id === 'perron' ? 'fuchsia' : s.id === 'segment' ? 'emerald' : s.id === 'sierpinski' ? 'cyan' : undefined}
            />
          ))}
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Read off at δ = 2^−j, j" min={JS[0]} max={JS[JS.length - 1]} step={0.5} value={cursor} displayValue={fixed(cursor, 1)} onValueChange={setCursor} />
        <Legend>
          {SERIES.map((s) => (
            <Key key={s.id} colour={s.colour}>
              <span>{s.name}</span>
            </Key>
          ))}
          <Key colour={INK.dim} dashed>
            1/log(1/δ)
          </Key>
        </Legend>
        <CoverCallout running={running} perron={halving('perron')} segment={halving('segment')} sier={halving('sierpinski')} j={cursor} />
        <DemoNote>
          Each value is N(δ)·δ², the total area of the boxes touched, which is within a constant factor of the area of the set’s δ-neighbourhood. The Perron tree at
          scale δ has depth k with 2ᵏ ≈ 2/δ (capped at 9, from δ = 2⁻⁸), α chosen to minimise the textbook bound, and is scaled into the unit square. “Per
          halving” compares δ with 2δ. The dashed curve is 1/log(1/δ), scaled to start at the tree’s first value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CoverCallout({ running, perron, segment, sier, j }: { running: boolean; perron: number; segment: number; sier: number; j: number }) {
  if (running && !Number.isFinite(perron)) return <DemoCallout>Counting boxes at every scale…</DemoCallout>;
  if (!Number.isFinite(perron)) return <DemoCallout>Move the reading point one step finer to compare with the scale before.</DemoCallout>;
  return (
    <DemoCallout>
      At δ = 2<sup>−{fixed(j, 1)}</sup>, halving δ multiplies the segment’s cover area by {fixed(segment, 2)} (a power law, δ¹) and the Sierpinski triangle’s by{' '}
      {fixed(sier, 2)} (δ<sup>0.415</sup>), but the matched Perron tree’s only by {fixed(perron, 2)}. The tree’s cover area does fall towards zero, but slower than any power of
      δ; the dashed 1/log(1/δ) is there for comparison. A set whose cover area falls that slowly has box-counting dimension 2, even though its area is zero. That is the shape of the
      planar Kakeya theorem in{' '}
      <Link href="/kakeya-conjecture/the-plane-is-full" className="text-module hover:underline">
        The Plane Is Full
      </Link>
      .
    </DemoCallout>
  );
}
