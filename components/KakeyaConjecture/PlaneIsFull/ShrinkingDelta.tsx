'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { UnionAreaJob } from '@/lib/kakeya/geometry';
import { fitLine } from '@/lib/kakeya/dimension';
import { type Arrangement, SWEEP_COUNTS, logRate, overlapSums, tubeFamily } from '@/lib/kakeya/cordoba';
import { INK, disc, drawAxes, drawCurve, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, percent } from '../shared/format';

/**
 * As δ shrinks, the most compressed union this page can build loses area only slowly: on log–log
 * axes the points flatten out, a slope tending to 0, which is what Minkowski dimension 2 means.
 * Every point is an exact union of N = 1/δ tubes.
 */

interface Row {
  n: number;
  delta: number;
  union: number;
  bound: number;
  anyPlacement: number;
}

export function ShrinkingDelta() {
  const [kind, setKind] = useState<Arrangement>('compressed');
  const rows = useRef<Row[]>([]);
  const job = useRef<{ n: number; job: UnionAreaJob; bound: number; anyPlacement: number } | null>(null);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const restart = (k: Arrangement) => {
    rows.current = [];
    job.current = null;
    setKind(k);
    setRunning(true);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      while (performance.now() - t0 < budget) {
        if (!job.current) {
          const n = SWEEP_COUNTS[rows.current.length];
          if (n === undefined) {
            setRunning(false);
            setTick((t) => t + 1);
            return false;
          }
          const f = tubeFamily(kind, n);
          const o = overlapSums(f.tubes, f.directions, f.delta);
          job.current = { n, job: new UnionAreaJob(f.tubes), bound: o.bound, anyPlacement: o.anyPlacement };
        }
        job.current.job.step(Math.max(1, budget - (performance.now() - t0)));
        if (job.current.job.done) {
          const { n, bound, anyPlacement } = job.current;
          rows.current = [...rows.current, { n, delta: 1 / n, union: job.current.job.area, bound, anyPlacement }];
          job.current = null;
        }
      }
      setTick((t) => (t + 1) % 1_000_000);
      return true;
    },
    running,
    { budgetMs: 12 }
  );

  const data = rows.current;
  // Local slopes of log(area) against log(δ), over the last few points.
  const tail = data.slice(-4);
  const slope = tail.length >= 2 ? fitLine(tail.map((r) => Math.log(r.delta)), tail.map((r) => Math.log(r.union))).slope : NaN;

  const ref = useCanvas(
    (ctx, w, h) => {
      // x: log₂(1/δ) from 2 to 7; y: log₁₀ of area.
      const plot = makePlot(w, h, [1.8, 7.2], [-2.2, 0.1], { left: 44, right: 12, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7], [-2, -1.5, -1, -0.5, 0], {
        xLabel: 'δ (log scale, shrinking to the right)',
        fmtX: (v) => `2${superscript(-v)}`,
        fmtY: (v) => (v === 0 ? '1' : Number.isInteger(v) ? `10${superscript(v)}` : `10^${String(v).replace('-', '−')}`),
      });
      const xs = (d: number) => Math.log2(1 / d);
      // Reference curves: δ itself (a set of dimension 1 would fall like this) and 1/log(1/δ).
      const ref1: [number, number][] = [];
      const ref2: [number, number][] = [];
      for (let i = 0; i <= 100; i++) {
        const lx = 1.8 + (5.4 * i) / 100;
        const d = 2 ** -lx;
        ref1.push([lx, Math.log10(d * 4)]);
        ref2.push([lx, Math.log10(logRate(d))]);
      }
      drawCurve(ctx, plot, ref1, INK.dim, 1, [2, 4]);
      drawCurve(ctx, plot, ref2, INK.dim, 1.5, [6, 4]);
      const line = (key: 'union' | 'bound' | 'anyPlacement', colour: string, dash: number[] = []) => {
        const pts: [number, number][] = data.map((r) => [xs(r.delta), Math.log10(r[key])]);
        drawCurve(ctx, plot, pts, colour, 2, dash);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, colour);
      };
      line('anyPlacement', INK.proved, [4, 3]);
      line('bound', INK.proved);
      line('union', INK.tube);
    },
    [data.length, kind]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label="Exact union area of N = 1/δ tubes against δ on log–log axes, with the Cauchy–Schwarz bounds and reference curves"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-1 text-left font-normal">N = 1/δ</th>
                {data.map((r) => (
                  <th key={r.n} className="px-1 text-right font-normal">
                    {r.n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono">
              <tr>
                <td className="px-1 font-sans text-muted-foreground">union</td>
                {data.map((r) => (
                  <td key={r.n} className="px-1 text-right">
                    {fixed(r.union, 3)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-1 font-sans text-muted-foreground">any placement ≥</td>
                {data.map((r) => (
                  <td key={r.n} className="px-1 text-right">
                    {fixed(r.anyPlacement, 3)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Arrangement"
            value={kind}
            onValueChange={restart}
            options={[
              { value: 'compressed', label: 'Compressed (Perron)' },
              { value: 'bush', label: 'Bush' },
              { value: 'random', label: 'Random' },
            ]}
          />
          <ActionButton onClick={() => restart(kind)}>Recompute</ActionButton>
          <span className="text-xs text-muted-foreground">{running ? `Computing… ${percent(data.length / SWEEP_COUNTS.length, 0)}` : 'Done'}</span>
        </div>
        <Legend>
          <Key colour={INK.tube}>exact union of the N tubes</Key>
          <Key colour={INK.proved}>its Cauchy–Schwarz bound</Key>
          <Key colour={INK.proved} dashed>
            bound for any placement
          </Key>
          <Key colour={INK.dim} dashed>
            1/log(1/δ)
          </Key>
          <Key colour={INK.dim} dashed>
            4δ, a power law for comparison
          </Key>
        </Legend>
        <ShrinkCallout kind={kind} slope={slope} done={!running} last={data[data.length - 1]} />
        <DemoNote>
          N runs over {SWEEP_COUNTS.join(', ')}, with δ = 1/N. Each union is exact and computed in chunks; at N = 128 the compressed family takes a second or so. The
          slope quoted is a least-squares fit of log(area) against log δ over the last four points. The compressed family is one construction, not the best possible:
          the bound for any placement is what no construction can beat.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ShrinkCallout({ kind, slope, done, last }: { kind: Arrangement; slope: number; done: boolean; last?: Row }) {
  if (!last || !Number.isFinite(slope)) return <DemoCallout>Computing exact unions, coarsest first…</DemoCallout>;
  if (kind !== 'compressed') {
    return (
      <DemoCallout>
        {kind === 'random' ? 'Random tubes' : 'The bush'} keeps an area of about {fixed(last.union, 2)} whatever δ is. Switch to the compressed family to push the area
        down as hard as this page can.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {done ? 'At' : 'So far, at'} δ = 1/{last.n} the compressed union is {fixed(last.union, 3)}, and over the last few scales it falls like δ to the power{' '}
      {fixed(slope, 2)}. A set of dimension s would lose area like δ<sup>2 − s</sup>; an exponent tending to 0 means dimension 2. The bound for any placement,{' '}
      {fixed(last.anyPlacement, 3)}, falls like 1/log(1/δ), slower than every power of δ, so no Kakeya set in the plane can have Minkowski dimension below 2.
    </DemoCallout>
  );
}
