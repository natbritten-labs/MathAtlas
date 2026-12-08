'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { LOWER_BOUND_CONSTANTS, lowerBoundShape } from '@/lib/abc/bounds';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { hitPoints, RECORD_POINTS, type LogTriple } from './data';

/**
 * How far above rad(abc) can c go? Stewart and Tijdeman (1986) proved that infinitely many triples
 * have c > rad(abc)·exp(k·√(log c)/log log c) for every k < 4; van Frankenhuysen (2000) reached
 * k = 6.068 and Bright (2024) k = 6.563. Plot log(c/rad) against √(log c)/log log c, where those statements are straight lines.
 */

const SIZES = [10_000, 100_000, 1_000_000] as const;
const X_RANGE: [number, number] = [1.3, 2.2];
const Y_RANGE: [number, number] = [0, 30];
const MARGIN = { left: 44, right: 14, top: 14, bottom: 40 };
const LINE_COLOURS = [INK.proved, '#5eead4'];

export function LowerBoundPlot() {
  const [size, setSize] = useState<(typeof SIZES)[number]>(100_000);
  const [hover, setHover] = useState<LogTriple | null>(null);
  const points = useMemo(() => [...hitPoints(size), ...RECORD_POINTS].filter((p) => p.logC > Math.E), [size]);
  const xy = (p: LogTriple): [number, number] => [lowerBoundShape(p.logC), p.logC - p.logRad];
  const above = LOWER_BOUND_CONSTANTS.map(({ k }) => points.filter((p) => xy(p)[1] > k * xy(p)[0]));

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, X_RANGE, Y_RANGE, MARGIN);
      drawAxes(ctx, plot, [1.3, 1.5, 1.7, 1.9, 2.1], [0, 10, 20, 30], {
        xLabel: '√(log c) / log log c',
        yLabel: 'log(c / rad(abc))',
        fmtX: (v) => v.toFixed(1),
      });
      LOWER_BOUND_CONSTANTS.forEach(({ k }, i) => {
        drawCurve(ctx, plot, [[X_RANGE[0], k * X_RANGE[0]], [X_RANGE[1], k * X_RANGE[1]]], LINE_COLOURS[i], 2, i === 0 ? [] : [6, 4]);
        label(ctx, `k = ${k}`, plot.x(2.12), plot.y(k * 2.12) - 10, LINE_COLOURS[i], 'center');
      });
      for (const p of points) {
        const [x, y] = xy(p);
        disc(ctx, plot.x(x), plot.y(y), p.record ? 2.8 : 1.8, p.record ? INK.data : INK.hit);
      }
      if (hover) {
        const [x, y] = xy(hover);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(plot.x(x), plot.y(y), 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    [points, hover],
  );

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, X_RANGE, Y_RANGE, MARGIN);
    let best = 144;
    let found: LogTriple | null = null;
    for (const p of points) {
      const [x, y] = xy(p);
      const d = (plot.x(x) - px) ** 2 + (plot.y(y) - py) ** 2;
      if (d < best) {
        best = d;
        found = p;
      }
    }
    setHover(found);
  };

  const hitsAbove = above.map((list) => list.filter((p) => !p.record).length);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Hits up to" options={SIZES.map((s) => ({ value: s, label: `hits with c ≤ ${s.toLocaleString('en-US')}` }))} value={size} onValueChange={setSize} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <canvas ref={ref} onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="h-72 w-full rounded-md sm:h-80" aria-label="log(c/rad) against the lower-bound shape" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={points.length} label="triples plotted" />
            <DemoStat value={above[0].length} label="above the line k = 4" tone="teal" />
            <DemoStat value={above[1].length} label="above the line k = 6.563" tone="teal" />
            <DemoStat value={above[1].filter((p) => p.record).length} label="of those, record triples" tone="orange" />
          </div>
          <div className="min-h-[3rem] break-all rounded-md border p-2 font-mono text-xs text-muted-foreground">
            {hover ? `${hover.label}: c/rad(abc) = e^${(hover.logC - hover.logRad).toFixed(2)}` : 'Point at a dot to name its triple.'}
          </div>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.hit}>hits found live</Key>
          <Key colour={INK.data}>record triples</Key>
          <Key colour={LINE_COLOURS[0]}>k = 4, Stewart–Tijdeman 1986</Key>
          <Key colour={LINE_COLOURS[1]} dashed>
            k = 6.563, Bright 2024
          </Key>
        </Legend>
        <DemoCallout tone="teal">
          {above[0].length} of the {points.length} triples here lie above the line k = 4{hitsAbove[0] === 0 ? ', all of them record triples: no hit found live gets that far' : `, ${hitsAbove[0]} of them hits found live`}, and {above[1].length} above k = 6.563.
          The theorems say these lines are crossed infinitely often, so c/rad(abc) is unbounded and no constant K can make c ≤ K·rad(abc) true. The horizontal
          axis grows extremely slowly, though: between c = 16 and c = 10³⁰ it stays between about 1.36 and 2, so the theorems are about how the excess grows
          forever, not about these small triples. The abc conjecture allows log(c/rad(abc)) up to about ε·log c, far more room than these lines need.
        </DemoCallout>
        <DemoNote>
          Natural logarithms throughout. Only triples with c &gt; e<sup>e</sup> ≈ 15.2 are plotted, where log log c is above 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
