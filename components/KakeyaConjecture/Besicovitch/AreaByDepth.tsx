'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { PerronSweep } from '@/lib/kakeya/besicovitch';
import { perronBound, bestBoundAlpha } from '@/lib/kakeya/perron';
import { INK, disc, drawAxes, drawCurve, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, percent } from '../shared/format';

/**
 * Exact area against depth. With α fixed, the area levels off: each round leaves sprouts that never
 * go away. Letting α creep towards 1 as the depth grows (here by a small golden-section search per
 * depth, each step an exact union) keeps the area falling.
 */

type Mode = 'fixed' | 'optimised';

export function AreaByDepth() {
  const [mode, setMode] = useState<Mode>('fixed');
  const [alpha, setAlpha] = useState(0.7);
  const [maxDepth, setMaxDepth] = useState(8);
  const sweep = useRef<PerronSweep>(new PerronSweep(8, 0.7, false));
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const restart = (m: Mode, a: number, d: number) => {
    sweep.current = new PerronSweep(d, a, m === 'optimised');
    setRunning(true);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const more = sweep.current.step(budget);
      setTick((t) => (t + 1) % 1_000_000);
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const s = sweep.current;
  const pts = s.points;
  const effectiveMax = s.maxDepth;

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.3, effectiveMax + 0.3], [0, 1.05], { left: 44, right: 12, top: 12, bottom: 36 });
      drawAxes(
        ctx,
        plot,
        Array.from({ length: effectiveMax + 1 }, (_, i) => i),
        [0, 0.25, 0.5, 0.75, 1],
        { xLabel: 'depth k', fmtY: (v) => v.toFixed(2) }
      );
      // The textbook bound, at the α actually used (fixed, or the minimiser of the bound).
      const bound: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const k = (effectiveMax * i) / 200;
        const a = mode === 'fixed' ? alpha : bestBoundAlpha(Math.max(1, k));
        bound.push([k, Math.min(1.05, perronBound(k, a))]);
      }
      drawCurve(ctx, plot, bound, INK.dim, 1.5, [6, 4]);
      drawCurve(
        ctx,
        plot,
        pts.map((p) => [p.k, p.area]),
        INK.area,
        2
      );
      for (const p of pts) disc(ctx, plot.x(p.k), plot.y(p.area), 4, INK.area);
    },
    [pts.length, mode, alpha, effectiveMax]
  );

  const last = pts[pts.length - 1];

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label="Exact area of the Perron tree against its depth, with the textbook bound dashed" />
        {mode === 'optimised' && pts.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="px-1 text-left font-normal">k</th>
                  {pts.map((p) => (
                    <th key={p.k} className="px-1 text-right font-normal">
                      {p.k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono">
                <tr>
                  <td className="px-1 text-muted-foreground">best α</td>
                  {pts.map((p) => (
                    <td key={p.k} className="px-1 text-right">
                      {p.k === 0 ? '–' : p.alpha.toFixed(3)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-1 text-muted-foreground">area</td>
                  {pts.map((p) => (
                    <td key={p.k} className="px-1 text-right">
                      {fixed(p.area, 3)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="How α is chosen"
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            restart(m, alpha, maxDepth);
          }}
          options={[
            { value: 'fixed', label: 'Fixed α' },
            { value: 'optimised', label: 'Best α for each depth' },
          ]}
        />
        {mode === 'fixed' && (
          <LabeledSlider
            label="Overlap factor α"
            min={0.5}
            max={0.95}
            step={0.05}
            value={alpha}
            displayValue={alpha.toFixed(2)}
            onValueChange={(a) => {
              setAlpha(a);
              restart('fixed', a, maxDepth);
            }}
          />
        )}
        <LabeledSlider
          label="Deepest tree"
          min={3}
          max={mode === 'optimised' ? 8 : 9}
          value={Math.min(maxDepth, mode === 'optimised' ? 8 : 9)}
          onValueChange={(d) => {
            setMaxDepth(d);
            restart(mode, alpha, d);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => restart(mode, alpha, maxDepth)}>Recompute</ActionButton>
          <span className="text-xs text-muted-foreground">{running ? `Computing… ${percent(s.progress, 0)}` : 'Done'}</span>
        </div>
        <Legend>
          <Key colour={INK.area}>exact area</Key>
          <Key colour={INK.dim} dashed>
            <span>bound α²ᵏ + 2(1 − α){mode === 'optimised' ? ', at the α that minimises it' : ''}</span>
          </Key>
        </Legend>
        <DepthCallout mode={mode} alpha={alpha} pts={pts} done={!running} last={last} />
        <DemoNote>
          Every point is the exact area of a union of 2ᵏ triangles. In the best-α mode each depth runs a golden-section search over α between 0.5 and 0.98 with a
          dozen exact unions, so depth 8 takes a couple of seconds; the search assumes the area has a single dip in α, which it appears to. The table shows the α
          it settled on.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function DepthCallout({
  mode,
  alpha,
  pts,
  done,
  last,
}: {
  mode: Mode;
  alpha: number;
  pts: { k: number; alpha: number; area: number }[];
  done: boolean;
  last?: { k: number; alpha: number; area: number };
}) {
  if (!last || pts.length < 3) return <DemoCallout>Computing exact areas, shallowest first…</DemoCallout>;
  if (mode === 'fixed') {
    const prev = pts[pts.length - 2];
    const drop = prev.area - last.area;
    return (
      <DemoCallout tone={drop < 0.01 ? 'amber' : undefined}>
        With α fixed at {alpha.toFixed(2)}, depth {last.k} covers {fixed(last.area, 4)}, only {fixed(drop, 4)} less than depth {prev.k}. The heart keeps shrinking,
        but each round leaves sprouts behind, and with α fixed they stop the area from going to zero. Switch to the best α for each depth to see the fix.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {done ? 'Finished' : 'So far'}: with α chosen afresh for each depth, the area falls to {fixed(last.area, 4)} at depth {last.k}, using α = {last.alpha.toFixed(3)}.
      The best α creeps towards 1 as the depth grows. The fall is slow, but it does not level off: choosing α well, the area can be made as small as you like.
    </DemoCallout>
  );
}
