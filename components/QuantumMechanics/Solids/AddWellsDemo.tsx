'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bands, boundLevels, type Step } from '@/lib/quantum-mechanics/barriers';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, fmt, line, makePlot, useCanvas } from '../shared/kit';

/** A row of wells, one more at a time: each level splits, and the split levels fill out a band. */

const MOST = 18;
const V0 = 10;
const WELL: Step = { w: 0.3, V: 0 };
const row = (n: number, gap: number): Step[] => Array.from({ length: n }, (_, i) => (i ? [{ w: gap, V: V0 }, WELL] : [WELL])).flat();

export function AddWellsDemo() {
  const [n, setN] = useState(5);
  const [gap, setGap] = useState(0.12);
  // Every length of row at once, each solved by itself.
  const all = useMemo(() => Array.from({ length: MOST }, (_, i) => boundLevels(row(i + 1, gap), V0, V0, 80)), [gap]);
  const endless = useMemo(() => bands([WELL, { w: gap, V: V0 }], 2), [gap]);
  const levels = all[n - 1];
  const low = levels.slice(0, n);
  const width = low[low.length - 1] - low[0];

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = 92;
      const total = n * WELL.w + (n - 1) * gap;
      const span = Math.max(1.6, total + 0.5);
      const p = makePlot(w, top, [-span / 2, span / 2], [0, V0 * 1.12], { left: 46, right: 14, top: 10, bottom: 8 });
      const pts: [number, number][] = [[-span / 2, V0], [-total / 2, V0]];
      let x = -total / 2;
      for (const s of row(n, gap)) {
        pts.push([x, s.V]);
        x += s.w;
        pts.push([x, s.V]);
      }
      pts.push([x, V0], [span / 2, V0]);
      ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(p.x(a), p.y(b)) : ctx.moveTo(p.x(a), p.y(b))));
      ctx.strokeStyle = INK.potential;
      ctx.lineWidth = 2;
      ctx.stroke();
      for (const E of levels) line(ctx, p.x(-total / 2), p.y(E), p.x(total / 2), p.y(E), INK.energySoft, 1);
      ctx.save();
      ctx.translate(0, top);
      const q = makePlot(w, h - top, [0.4, MOST + 3], [0, V0], { left: 46, right: 14, top: 8, bottom: 42 });
      drawAxes(ctx, q, [1, 5, 10, 15], [0, 2, 4, 6, 8, 10], { xLabel: 'wells in the row', yLabel: 'energy (eV)' });
      all.forEach((l, i) => {
        for (const E of l) {
          if (i + 1 === n) line(ctx, q.x(i + 0.55), q.y(E), q.x(i + 1.45), q.y(E), INK.energy, 2.2);
          else disc(ctx, q.x(i + 1), q.y(E), 1.7, INK.energySoft);
        }
      });
      for (const [a, b] of endless) {
        if (a > V0) continue;
        ctx.fillStyle = INK.prob;
        ctx.fillRect(q.x(MOST + 1.1), q.y(Math.min(b, V0)), q.x(MOST + 2.6) - q.x(MOST + 1.1), Math.max(2, q.y(a) - q.y(Math.min(b, V0))));
      }
      ctx.restore();
    },
    [all, endless, n, gap, levels],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[410px] w-full" role="img" aria-label={`${n} wells in a row have ${levels.length} levels; the lowest ${n} spread over ${fmt(width, 2)} electronvolts`} />
      </CanvasBox>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Wells" value={n} min={1} max={MOST} onValueChange={setN} />
          <LabeledSlider label="Wall between neighbours" value={gap} displayValue={`${fmt(gap, 2)} nm`} min={0.04} max={0.4} step={0.02} onValueChange={setGap} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={levels.length} label="levels in this row" />
          <DemoStat value={`${fmt(width, 3)} eV`} label={`spread of the lowest ${n}`} />
          <DemoStat value={`${fmt(endless[0][1] - endless[0][0], 3)} eV`} label="lowest band of an endless row" />
        </div>
        <DemoCallout>
          {n === 1 ? (
            <>One well, {levels.length} levels. Add a second well and each of them becomes a close pair.</>
          ) : gap >= 0.3 ? (
            <>With thick walls the wells hardly know of each other, and their {n} copies of each level stay almost equal. These are separate atoms.</>
          ) : (
            <>
              {n} wells turn each level into {n}. More wells add more levels, and they do not spread any wider: they crowd into the same strip, which is already {fmt((100 * width) / (endless[0][1] - endless[0][0]), 0)}% as wide as the green band for a row without end.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>the row of wells</Key>
          <Key colour={INK.energy}>levels of each row, found one by one</Key>
          <Key colour={INK.prob}>bands of an endless row</Key>
        </Legend>
        <DemoNote>An electron in wells 0.3 nm wide and 10 eV deep. The levels come from matching waves at every wall. The green bands come from Bloch’s theorem for a single cell and know nothing of the finite rows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
