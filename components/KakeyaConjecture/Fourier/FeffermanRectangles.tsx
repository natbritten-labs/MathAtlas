'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { FeffermanAreaJob, feffermanFamily } from '@/lib/kakeya/fourier';
import { bestBoundAlpha, perronTriangles } from '@/lib/kakeya/perron';
import { INK, disc, drawAxes, drawCurve, makePlot, makeView, niceTicks, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * Fefferman's counterexample, measured. In each triangle of a Perron tree sits a thin parallelogram
 * R_j; its mirror image R̃_j through the triangle's apex is a translate along the long side. The R_j
 * pile up in a small area while the R̃_j are disjoint. Both unions are computed exactly.
 */

const DEPTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface Areas {
  done: Map<number, { R: number; Rt: number }>;
  job: FeffermanAreaJob | null;
}

export function FeffermanRectangles() {
  const [k, setK] = useState(6);
  const [showTriangles, setShowTriangles] = useState(true);
  const [, setTick] = useState(0);
  const family = useMemo(() => feffermanFamily(k), [k]);
  const triangles = useMemo(() => perronTriangles({ k, alpha: bestBoundAlpha(k) }), [k]);
  const areas = useRef<Areas>({ done: new Map(), job: null });
  const a = areas.current;
  // The chosen depth first, then the rest in order.
  const pending = [k, ...DEPTHS].find((d) => !a.done.has(d));

  useChunkedLoop(
    (ms) => {
      const st = areas.current;
      if (!st.job) {
        const d = [k, ...DEPTHS].find((x) => !st.done.has(x));
        if (d === undefined) return false;
        st.job = new FeffermanAreaJob(d);
      }
      st.job.step(ms);
      if (st.job.done) {
        st.done.set(st.job.k, { R: st.job.unionR, Rt: st.job.unionRt });
        st.job = null;
        setTick((t) => (t + 1) % 1_000_000);
      }
      return true;
    },
    pending !== undefined,
    { budgetMs: 12 }
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      for (const p of [...family.R, ...family.Rt, ...triangles]) for (const [x] of p) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
      const view = makeView(width, height, [x0 - 0.05, x1 + 0.05], [-0.05, 2.05], 10);
      const fillAll = (polys: readonly (readonly (readonly [number, number])[])[], colour: string, alpha: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (const p of polys) {
          p.forEach(([x, y], i) => (i ? ctx.lineTo(view.x(x), view.y(y)) : ctx.moveTo(view.x(x), view.y(y))));
          ctx.closePath();
        }
        ctx.fill('nonzero');
        ctx.restore();
      };
      if (showTriangles) fillAll(triangles, INK.needle, 0.12);
      fillAll(family.R, INK.area, 0.85);
      fillAll(family.Rt, INK.gap, 0.85);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(view.x(x0), view.y(1));
      ctx.lineTo(view.x(x1), view.y(1));
      ctx.stroke();
    },
    [family, triangles, showTriangles]
  );

  const refChart = useCanvas(
    (ctx, width, height) => {
      const pts: [number, number][] = DEPTHS.filter((d) => a.done.has(d)).map((d) => {
        const v = a.done.get(d) as { R: number; Rt: number };
        return [d, v.Rt / v.R];
      });
      const top = Math.max(2, ...pts.map((p) => p[1])) * 1.1;
      const plot = makePlot(width, height, [0.6, 9.4], [0, top], { left: 40, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, DEPTHS, niceTicks(0, top, 4), { xLabel: 'depth k (2ᵏ rectangles)', yLabel: '|∪R̃| / |∪R|' });
      drawCurve(ctx, plot, pts, INK.gap, 2);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), x === k ? 5 : 3, x === k ? INK.needle : INK.gap);
    },
    [a.done.size, k]
  );

  const cur = a.done.get(k);
  const ratio = cur ? cur.Rt / cur.R : Number.NaN;
  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <canvas
            ref={ref}
            className="h-[320px] w-full rounded"
            role="img"
            aria-label={`A Perron tree of depth ${k}: thin parallelograms in its triangles in sky blue, and their mirror images through the apexes in rose`}
          />
          <canvas ref={refChart} className="h-[320px] w-full rounded" role="img" aria-label="The ratio of the two union areas against the depth, growing without bound" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(2 ** k)} label="rectangles" tone="fuchsia" />
          <DemoStat value={fixed(family.sumArea, 3)} label="Σ|R_j| = Σ|R̃_j|" />
          <DemoStat value={cur ? fixed(cur.R, 4) : '…'} label="|∪R_j| (exact)" tone="cyan" />
          <DemoStat value={cur ? fixed(cur.Rt, 4) : '…'} label="|∪R̃_j| (exact)" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Depth k" min={1} max={9} value={k} displayValue={`${k} (${grouped(2 ** k)} rectangles)`} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showTriangles} onPressedChange={setShowTriangles}>
            Show the triangles
          </ToggleButton>
        </div>
        <Legend>
          <Key colour={INK.area}><span>R<sub>j</sub>, inside the tree</span></Key>
          <Key colour={INK.gap}><span>R̃<sub>j</sub>, beyond the apexes</span></Key>
          <Key colour={INK.needle}>the Perron tree</Key>
        </Legend>
        <DemoCallout tone={k >= 7 ? 'rose' : undefined}>
          {cur ? (
            <>
              At depth {k} the {grouped(2 ** k)} rectangles R<sub>j</sub> crowd into area {fixed(cur.R, 4)}, while their mirror images are{' '}
              {cur.Rt >= 0.999 * family.sumArea ? 'disjoint' : 'nearly disjoint'} and cover {fixed(cur.Rt, 4)}: {fixed(ratio, 2)} times as much.{' '}
              {k < 9 ? 'Add depth and the ratio keeps climbing, because the tree keeps shrinking while the mirror images keep their total area.' : 'The ratio has no upper limit: the tree’s area tends to zero as the depth grows.'}{' '}
              Each R̃<sub>j</sub> is R<sub>j</sub> moved along its own long side, so the half-plane matched to R<sub>j</sub> sends a fixed fraction of χ
              <sub>R<sub>j</sub></sub> onto R̃<sub>j</sub>. If the disc multiplier were bounded on Lᵖ for some p ≠ 2, the vector-valued inequality of the deep dive would bound the mass landing on the R̃<sub>j</sub> by a constant times what the R<sub>j</sub> can carry, and the growing ratio rules that out.
            </>
          ) : (
            'Computing the exact union areas…'
          )}
        </DemoCallout>
        <DemoNote>
          The tree uses the α that minimises the textbook bound. R<sub>j</sub> covers heights 0 to ½ of triangle T<sub>j</sub>, centred on its axis with half the
          base width, so it lies inside T<sub>j</sub>; R̃<sub>j</sub>, its reflection in the apex, is R<sub>j</sub> translated three of its lengths along the axis.
          These are parallelograms rather than rectangles, which the lemma allows because the multiplier acts along lines parallel to the long side. Union areas
          are exact (polygon unions by horizontal slabs), computed in chunks; depth 9 takes about a second.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
