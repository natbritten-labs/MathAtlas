'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type PlanarFamily, MAX_TUBE_DEPTH, MIN_TUBE_DEPTH, OverlapJob, cordobaBound, fanDirections, planarFamily } from '@/lib/kakeya/maximal';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * The overlap budget ‖Σ χ_T‖₂² = Σ_{T,T'} |T ∩ T'|, computed exactly pair by pair for the three
 * arrangements at every depth, against Córdoba's bound Σ min(δ, δ²/sin θ).
 */

const KINDS: PlanarFamily[] = ['random', 'bush', 'perron'];
const COLOURS: Record<PlanarFamily, string> = { random: INK.proved, bush: INK.tube, perron: INK.accent };
const NAMES: Record<PlanarFamily, string> = { random: 'random', bush: 'bush', perron: 'Perron tree' };
const DEPTHS = Array.from({ length: MAX_TUBE_DEPTH - MIN_TUBE_DEPTH + 1 }, (_, i) => MIN_TUBE_DEPTH + i);

interface Budget {
  seed: number;
  values: Record<PlanarFamily, Map<number, number>>;
  bounds: Map<number, number>;
  job: { kind: PlanarFamily; k: number; job: OverlapJob } | null;
}

const fresh = (seed: number): Budget => ({ seed, values: { random: new Map(), bush: new Map(), perron: new Map() }, bounds: new Map(), job: null });

export function OverlapBudget() {
  const [k, setK] = useState(7);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const budget = useRef<Budget>(fresh(1));
  if (budget.current.seed !== seed) {
    const old = budget.current;
    budget.current = fresh(seed);
    budget.current.values.bush = old.values.bush;
    budget.current.values.perron = old.values.perron;
    budget.current.bounds = old.bounds;
  }
  const b = budget.current;
  const total = DEPTHS.length * KINDS.length;
  const doneCount = KINDS.reduce((s, kind) => s + b.values[kind].size, 0);

  useChunkedLoop(
    (ms) => {
      const st = budget.current;
      if (!st.job) {
        for (const d of DEPTHS) {
          if (!st.bounds.has(d)) st.bounds.set(d, cordobaBound(fanDirections(d), 2 ** -d));
          const kind = KINDS.find((kd) => !st.values[kd].has(d));
          if (kind) {
            st.job = { kind, k: d, job: new OverlapJob(planarFamily(kind, d, st.seed).polygons) };
            break;
          }
        }
        if (!st.job) {
          setTick((t) => t + 1);
          return false;
        }
      }
      const j = st.job;
      j.job.step(ms);
      if (j.job.done) {
        st.values[j.kind].set(j.k, j.job.value);
        st.job = null;
        setTick((t) => (t + 1) % 1_000_000);
      }
      return true;
    },
    doneCount < total,
    { budgetMs: 12 }
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const all = [...b.bounds.values(), ...KINDS.flatMap((kd) => [...b.values[kd].values()])];
      const top = Math.max(2, ...all) * 1.08;
      const plot = makePlot(width, height, [MIN_TUBE_DEPTH - 0.3, MAX_TUBE_DEPTH + 0.3], [0, top], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, DEPTHS, niceTicks(0, top, 5), { xLabel: 'k, where N = 2ᵏ tubes of width δ = 2⁻ᵏ', yLabel: '‖Σ χ_T‖₂²' });
      const bpts: [number, number][] = DEPTHS.filter((d) => b.bounds.has(d)).map((d) => [d, b.bounds.get(d) as number]);
      drawCurve(ctx, plot, bpts, INK.gap, 2, [6, 4]);
      for (const kind of KINDS) {
        const pts: [number, number][] = DEPTHS.filter((d) => b.values[kind].has(d)).map((d) => [d, b.values[kind].get(d) as number]);
        drawCurve(ctx, plot, pts, COLOURS[kind], 2);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), x === k ? 5 : 3, COLOURS[kind]);
      }
      ctx.strokeStyle = INK.dim;
      ctx.beginPath();
      ctx.moveTo(plot.x(k), plot.top);
      ctx.lineTo(plot.x(k), plot.y(0));
      ctx.stroke();
      if (bpts.length) label(ctx, 'Córdoba’s bound', plot.x(MAX_TUBE_DEPTH) - 4, plot.y(bpts[bpts.length - 1][1]) - 12, INK.gap, 'right');
    },
    [doneCount, k, seed]
  );

  const bound = b.bounds.get(k);
  const v = (kind: PlanarFamily) => b.values[kind].get(k);
  const show = (x: number | undefined) => (x === undefined ? '…' : fixed(x, 3));

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label="The squared L2 norm of the sum of tube indicators against the depth k, for random, bush and Perron arrangements, with Córdoba's bound dashed in rose"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={show(v('random'))} label={`random, N = ${grouped(2 ** k)}`} tone="emerald" />
          <DemoStat value={show(v('bush'))} label="bush" tone="amber" />
          <DemoStat value={show(v('perron'))} label="Perron tree" tone="fuchsia" />
          <DemoStat value={show(bound)} label="Córdoba’s bound" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Read off at k" min={MIN_TUBE_DEPTH} max={MAX_TUBE_DEPTH} value={k} displayValue={`N = ${grouped(2 ** k)}`} onValueChange={setK} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random positions</ActionButton>
          {doneCount < total && <span className="text-xs text-muted-foreground">Computing {doneCount}/{total}…</span>}
        </div>
        <Legend>
          {KINDS.map((kind) => (
            <Key key={kind} colour={COLOURS[kind]}>
              <span>{NAMES[kind]}</span>
            </Key>
          ))}
          <Key colour={INK.gap} dashed>
            Σ min(δ, δ²/sin θ)
          </Key>
        </Legend>
        <BudgetCallout k={k} random={v('random')} bush={v('bush')} perron={v('perron')} bound={bound} lowBush={b.values.bush.get(MIN_TUBE_DEPTH)} />
        <DemoNote>
          Every pair of tubes is intersected exactly (convex clipping), so ‖Σ χ<sub>T</sub>‖₂² = Σ |T ∩ T&prime;| is computed without a raster; the diagonal terms T = T&prime;
          contribute Σ|T| = 1. The bound uses only the directions: two strips of width δ at angle θ meet in a parallelogram of area δ²/sin θ, and T ∩ T&prime; also
          lies inside T, of area δ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BudgetCallout({
  k,
  random,
  bush,
  perron,
  bound,
  lowBush,
}: {
  k: number;
  random?: number;
  bush?: number;
  perron?: number;
  bound?: number;
  lowBush?: number;
}) {
  if (random === undefined || bush === undefined || perron === undefined || bound === undefined) {
    return <DemoCallout>Intersecting every pair of tubes at this depth…</DemoCallout>;
  }
  const perStep = lowBush !== undefined && k > MIN_TUBE_DEPTH ? (bush - lowBush) / (k - MIN_TUBE_DEPTH) : Number.NaN;
  return (
    <DemoCallout tone={k >= 7 ? 'fuchsia' : undefined}>
      At N = {grouped(2 ** k)} the bush reaches {fixed(bush, 2)}, {fixed((100 * bush) / bound, 0)}% of the bound, because each pair of its tubes meets in the
      whole parallelogram the bound allows. The Perron tree comes close ({fixed(perron, 2)}), and random tubes stay near {fixed(random, 2)}.{' '}
      {Number.isFinite(perStep)
        ? `Each doubling of N adds about ${fixed(perStep, 2)} to the bush: a straight line in k, so ‖Σ χ_T‖₂² grows like log(1/δ), slower than any power δ^(−ε).`
        : 'Move the slider right to see how it grows.'}{' '}
      That is the plane case of the maximal conjecture, ‖Σ χ<sub>T</sub>‖₂ ⪅ 1, and the bush shows the logarithm cannot be removed.
    </DemoCallout>
  );
}
