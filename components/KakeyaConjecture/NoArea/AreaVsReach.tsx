'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { UnionAreaJob } from '@/lib/kakeya/geometry';
import { defaultAlpha, twoTreeCover } from '@/lib/kakeya/besicovitch';
import { joinAreaAt, treeMotion } from '@/lib/kakeya/joins';
import { INK, disc, drawAxes, drawCurve, heat, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, num, percent } from '../shared/format';

/**
 * The trade-off. For each depth, the area of the motion is at most the trees' area (fixed) plus
 * the joins' area (falling like 1/L), and the region it needs grows like L. Pick a target area and
 * read off the smallest region that achieves it with these trees.
 */

const DEPTHS = [1, 2, 3, 4, 5, 6, 7];
const LOG_MIN = 0;
const LOG_MAX = 6;

interface DepthData {
  k: number;
  trees: number;
  offsets: number[];
}

export function AreaVsReach() {
  const [target, setTarget] = useState(0.5);
  const data = useRef<DepthData[]>([]);
  const job = useRef<{ k: number; job: UnionAreaJob; offsets: number[] } | null>(null);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      while (performance.now() - t0 < budget) {
        if (!job.current) {
          const k = DEPTHS[data.current.length];
          if (k === undefined) {
            setRunning(false);
            setTick((t) => t + 1);
            return false;
          }
          const cover = twoTreeCover(k, defaultAlpha(k), [-0.2, 0.15]);
          const offsets = treeMotion(cover, 10).joins.map((j) => j.d);
          job.current = { k, job: new UnionAreaJob(cover.triangles), offsets };
        }
        job.current.job.step(Math.max(1, budget - (performance.now() - t0)));
        if (job.current.job.done) {
          data.current = [...data.current, { k: job.current.k, trees: job.current.job.area, offsets: job.current.offsets }];
          job.current = null;
        }
      }
      setTick((t) => (t + 1) % 1_000_000);
      return true;
    },
    running,
    { budgetMs: 12 }
  );

  const rows = data.current;

  /** For each depth: the least L (by bisection on the decreasing join area) with trees + joins ≤ target. */
  const needs = useMemo(
    () =>
      rows.map((r) => {
        if (r.trees >= target) return { k: r.k, L: Infinity };
        const budget = target - r.trees;
        if (joinAreaAt(r.offsets, 1) <= budget) return { k: r.k, L: 1 };
        let lo = 0;
        let hi = 15;
        if (joinAreaAt(r.offsets, 10 ** hi) > budget) return { k: r.k, L: Infinity };
        for (let i = 0; i < 60; i++) {
          const mid = (lo + hi) / 2;
          if (joinAreaAt(r.offsets, 10 ** mid) <= budget) hi = mid;
          else lo = mid;
        }
        return { k: r.k, L: 10 ** hi };
      }),
    [rows, target]
  );
  const best = needs.reduce<{ k: number; L: number } | null>((b, n) => (Number.isFinite(n.L) && (!b || n.L < b.L) ? n : b), null);

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [LOG_MIN, LOG_MAX], [0, 1.4], { left: 44, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], {
        xLabel: 'excursion length L (log scale), roughly the size of the region needed',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => v.toFixed(1),
      });
      rows.forEach((r, i) => {
        const pts: [number, number][] = [];
        for (let j = 0; j <= 240; j++) {
          const lx = LOG_MIN + ((LOG_MAX - LOG_MIN) * j) / 240;
          pts.push([lx, r.trees + joinAreaAt(r.offsets, 10 ** lx)]);
        }
        const colour = heat(0.25 + (0.75 * i) / Math.max(1, DEPTHS.length - 1));
        drawCurve(ctx, plot, pts, colour, 2);
      });
      drawCurve(
        ctx,
        plot,
        [
          [LOG_MIN, target],
          [LOG_MAX, target],
        ],
        INK.needle,
        1.5,
        [6, 4]
      );
      if (best && Number.isFinite(best.L)) disc(ctx, plot.x(Math.log10(best.L)), plot.y(target), 6, INK.needle);
    },
    [rows.length, target, best?.L]
  );

  const bestRow = best ? rows.find((r) => r.k === best.k) : undefined;
  const bestK = best?.k ?? 0;
  const bestL = best?.L ?? NaN;
  const diameter = useMemo(() => {
    if (!bestK || !Number.isFinite(bestL)) return NaN;
    return treeMotion(twoTreeCover(bestK, defaultAlpha(bestK), [-0.2, 0.15]), bestL).diameter;
  }, [bestK, bestL]);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="Area of the needle motion against the excursion length, one curve per tree depth, with a dashed target line"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(target, 3)} label="target area" tone="fuchsia" />
          <DemoStat value={best ? `k = ${best.k}` : '–'} label="best depth for it" />
          <DemoStat value={best && Number.isFinite(best.L) ? num(best.L, 3) : '–'} label="excursion length needed" />
          <DemoStat value={Number.isFinite(diameter) ? num(diameter, 3) : '–'} label="size of region the motion needs" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Target area" min={0.2} max={1.2} step={0.01} value={target} displayValue={fixed(target, 2)} onValueChange={setTarget} />
        <Legend>
          {rows.map((r, i) => (
            <Key key={r.k} colour={heat(0.25 + (0.75 * i) / Math.max(1, DEPTHS.length - 1))}>
              <span>k = {r.k}: floor {fixed(r.trees, 3)}</span>
            </Key>
          ))}
        </Legend>
        <ReachCallout running={running} progress={rows.length / DEPTHS.length} best={best} bestTrees={bestRow?.trees} target={target} floor={rows.length ? Math.min(...rows.map((r) => r.trees)) : NaN} />
        <DemoNote>
          Each curve is the bound for one depth: the exact area of the two trees plus Σ arcsin(dᵢ/L) over the joins, where dᵢ is the gap the i-th join has to cross.
          The flat floor is the trees’ own area; deeper trees have lower floors but more joins, so they need a longer excursion before the joins become cheap. The
          trees are computed once, exactly, depth by depth. The region size is measured from the motion itself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ReachCallout({
  running,
  progress,
  best,
  bestTrees,
  target,
  floor,
}: {
  running: boolean;
  progress: number;
  best: { k: number; L: number } | null;
  bestTrees?: number;
  target: number;
  floor: number;
}) {
  if (running) return <DemoCallout>Computing the exact area of each pair of trees… {percent(progress, 0)}</DemoCallout>;
  if (!best) {
    return (
      <DemoCallout tone="amber">
        No tree here gets below {fixed(target, 2)}: the lowest floor is {fixed(floor, 3)}. A deeper tree would, at the price of more joins and a longer excursion.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      To turn the needle in area {fixed(target, 2)}, the cheapest option here is depth {best.k} (trees {fixed(bestTrees ?? NaN, 3)}) with excursions of length{' '}
      {num(best.L, 3)}. Lower the target and watch the dot run right: smaller area means a bigger region. This is a feature of this construction, not a law, and
      the history in the drawer below shows how far it can be pushed.
    </DemoCallout>
  );
}
