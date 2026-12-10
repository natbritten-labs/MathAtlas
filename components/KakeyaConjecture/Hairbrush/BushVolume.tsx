'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { VoxelMaskJob, bushLowerBound, capsuleVolume } from '@/lib/kakeya/brush';
import { bush } from '@/lib/kakeya/tubes3d';
import { TubeViewer3D } from '../shared/TubeViewer3D';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * A bush in ℝ³: N tubes of radius 0.025 through the origin in spread-out directions. Its voxel volume
 * against N, with the total tube volume N|T| and the bush bound √N·|T|.
 */

const RADIUS = 0.025;
const GRID = 64;
const BOX = 0.6;
const SERIES = [8, 16, 32, 64, 128, 256, 512];
const TUBE = capsuleVolume(RADIUS);
const BALL = (4 / 3) * Math.PI * (0.5 + RADIUS) ** 3;

interface State {
  key: number;
  job: VoxelMaskJob;
  result: { volume: number; sum: number } | null;
  series: Map<number, number>;
  seriesJob: { n: number; job: VoxelMaskJob } | null;
}

export function BushVolume() {
  const [count, setCount] = useState(120);
  const [, setTick] = useState(0);
  const tubes = useMemo(() => bush(count), [count]);
  const state = useRef<State | null>(null);
  if (!state.current || state.current.key !== count) {
    state.current = {
      key: count,
      job: new VoxelMaskJob(tubes, () => 1, RADIUS, GRID, BOX),
      result: null,
      series: state.current?.series ?? new Map(),
      seriesJob: state.current?.seriesJob ?? null,
    };
  }
  const st = state.current;
  const busy = !st.result || st.series.size < SERIES.length;

  useChunkedLoop(
    (ms) => {
      const s = state.current;
      if (!s) return false;
      if (!s.result) {
        s.job.step(ms);
        if (s.job.done) {
          s.result = { volume: s.job.unionVolume(), sum: s.job.sumVolumes() };
          setTick((t) => (t + 1) % 1_000_000);
        }
        return true;
      }
      if (!s.seriesJob) {
        const n = SERIES.find((m) => !s.series.has(m));
        if (n === undefined) return false;
        s.seriesJob = { n, job: new VoxelMaskJob(bush(n), () => 1, RADIUS, GRID, BOX) };
      }
      const sj = s.seriesJob;
      sj.job.step(ms);
      if (sj.job.done) {
        s.series.set(sj.n, sj.job.unionVolume());
        s.seriesJob = null;
        setTick((t) => (t + 1) % 1_000_000);
      }
      return true;
    },
    busy,
    { budgetMs: 12 }
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const x0 = Math.log2(4);
      const x1 = Math.log2(700);
      const plot = makePlot(width, height, [x0, x1], [-3, 0.3], { left: 46, right: 14, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7, 8, 9], [-3, -2, -1, 0], {
        xLabel: 'number of tubes N (log scale)',
        fmtX: (v) => String(2 ** v),
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      const line = (f: (n: number) => number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let x = x0; x <= x1 + 1e-9; x += 0.05) pts.push([x, Math.log10(Math.max(1e-6, f(2 ** x)))]);
        return pts;
      };
      drawCurve(ctx, plot, line((n) => n * TUBE), INK.tube, 1.5, [6, 4]);
      drawCurve(ctx, plot, line((n) => bushLowerBound(n, TUBE)), INK.gap, 1.5, [6, 4]);
      drawCurve(ctx, plot, line(() => BALL), INK.dim, 1, [2, 4]);
      label(ctx, 'ball of radius 1/2', plot.x(x0) + 4, plot.y(Math.log10(BALL)) - 9, INK.dim);
      const pts: [number, number][] = SERIES.filter((n) => st.series.has(n)).map((n) => [Math.log2(n), Math.log10(st.series.get(n) as number)]);
      drawCurve(ctx, plot, pts, INK.area, 2);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, INK.area);
      if (st.result) disc(ctx, plot.x(Math.log2(count)), plot.y(Math.log10(st.result.volume)), 5.5, INK.needle);
    },
    [st.series.size, st.result, count]
  );

  const vol = st.result?.volume;
  const ratio = st.result ? st.result.volume / st.result.sum : Number.NaN;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <TubeViewer3D tubes={tubes} radius={RADIUS} colours={0xfbbf24} opacity={0.28} height={300} ariaLabel={`A bush of ${count} tubes through one point, to orbit`} />
          <canvas
            ref={ref}
            className="h-[300px] w-full rounded"
            role="img"
            aria-label="Measured volume of the bush against the number of tubes on log scales, with the total tube volume and the square-root bound dashed"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(count)} label="tubes, all through the centre" tone="amber" />
          <DemoStat value={vol !== undefined ? fixed(vol, 4) : '…'} label="volume of the bush" tone="cyan" />
          <DemoStat value={fixed(count * TUBE, 4)} label="N|T|, no overlap at all" tone="amber" />
          <DemoStat value={fixed(bushLowerBound(count, TUBE), 4)} label="√N·|T|" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Tubes N" min={4} max={600} step={4} value={count} onValueChange={setCount} />
        <Legend>
          <Key colour={INK.area}>measured volume (voxels)</Key>
          <Key colour={INK.tube} dashed>
            N|T|
          </Key>
          <Key colour={INK.gap} dashed>
            √N·|T|
          </Key>
        </Legend>
        <BushCallout count={count} ratio={ratio} />
        <DemoNote>
          Tubes have radius 0.025 (so δ = 0.05) around unit segments centred at the origin, in directions spread evenly over a hemisphere. Volume is measured on a
          64³ voxel grid over [−0.6, 0.6]³; |T| = πr² + 4πr³/3 for a tube with rounded ends. Each count is computed a few tubes at a time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BushCallout({ count, ratio }: { count: number; ratio: number }) {
  if (!Number.isFinite(ratio)) return <DemoCallout>Counting voxels…</DemoCallout>;
  if (ratio > 0.8) {
    return (
      <DemoCallout tone="amber">
        All {grouped(count)} tubes meet at the centre, yet the bush keeps {fixed(100 * ratio, 0)}% of the total tube volume: tubes through one point separate
        quickly, because two tubes at angle θ share only a stretch of length about δ/θ. A bush does not compress, and that is the whole of the bush argument.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      With {grouped(count)} tubes the bush keeps {fixed(100 * ratio, 0)}% of the total tube volume. The tubes now crowd the centre, and the bush is filling the
      ball of radius 1/2: at the full count of about 1/δ² directions it is a solid ball, of volume about 1. Either way its volume is at least a constant times
      the number of tubes times |T|, up to that cap, which is the fact the bush argument uses.
    </DemoCallout>
  );
}
