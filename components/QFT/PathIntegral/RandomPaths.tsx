'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cabs } from '@/lib/qft/complex';
import { makeRng, type Rng } from '@/lib/qft/numerics';
import { actionCurvatures, gaussianPhaseAverage, pathAction, stationaryPath } from '@/lib/qft/path-integral';
import { INK, drawAxes, drawCurve, label, makePlot, phaseColour, useCanvas, useChunkedLoop } from '../shared/canvas';
import { sig } from '../Vacuum/plot';
import { POTENTIALS, SEGMENTS, START, END, TOTAL_TIME, arrow, integerTicks, powerOfTen, type PotentialKind } from './shared';

/**
 * Brute-force sampling of the sum over paths: random paths scattered about
 * the classical one, their arrows averaged. The exact average is known in
 * closed form, so the reader can see how far below the sampling noise it
 * lies. This is the sign problem in its smallest example.
 */

const DT = TOTAL_TIME / SEGMENTS;
const FIRST_BATCH = 3000;
const BATCH = 20000;
const CAP = 400000;
const KEPT_PATHS = 28;
const X_RANGE = 3.4;

interface Sim {
  rng: Rng;
  count: number;
  sumRe: number;
  sumIm: number;
  /** The running sum, thinned so the trail stays short. */
  trail: number[];
  stride: number;
  /** (log₁₀ n, log₁₀ |mean|) at roughly even steps in log n. */
  history: [number, number][];
  nextRecord: number;
  recent: { path: number[]; phase: number }[];
}

function createSim(seed: number): Sim {
  return {
    rng: makeRng(seed),
    count: 0,
    sumRe: 0,
    sumIm: 0,
    trail: [0, 0],
    stride: 1,
    history: [],
    nextRecord: 4,
    recent: [],
  };
}

export function RandomPaths({ kind, hbar }: { kind: PotentialKind; hbar: number }) {
  const [sigma, setSigma] = useState(0.8);
  const [seed, setSeed] = useState(1);
  const [target, setTarget] = useState(FIRST_BATCH);
  const [, setTick] = useState(0);

  const potential = POTENTIALS[kind];
  const classical = useMemo(
    () => stationaryPath(START, END, TOTAL_TIME, SEGMENTS, potential.dV, () => potential.curvature),
    [potential],
  );
  const classicalAction = useMemo(() => pathAction(classical, DT, potential.V), [classical, potential]);
  const exact = useMemo(
    () => gaussianPhaseAverage(actionCurvatures(SEGMENTS, DT, potential.curvature), sigma, hbar),
    [potential, sigma, hbar],
  );
  const exactModulus = cabs(exact);

  // A new simulation whenever anything it depends on changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => createSim(seed), [seed, kind, hbar, sigma]);
  const goal = Math.min(target, CAP);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const path = new Array<number>(SEGMENTS + 1);
      while (sim.count < goal && performance.now() - start < budgetMs) {
        for (let batch = 0; batch < 200 && sim.count < goal; batch++) {
          for (let j = 0; j <= SEGMENTS; j++) {
            path[j] = j === 0 || j === SEGMENTS ? classical[j] : classical[j] + sigma * sim.rng.gaussian();
          }
          const phase = (pathAction(path, DT, potential.V) - classicalAction) / hbar;
          sim.sumRe += Math.cos(phase);
          sim.sumIm += Math.sin(phase);
          sim.count++;
          if (sim.count % sim.stride === 0) {
            sim.trail.push(sim.sumRe, sim.sumIm);
            if (sim.trail.length > 3000) {
              const thinned: number[] = [];
              for (let i = 0; i < sim.trail.length; i += 4) thinned.push(sim.trail[i], sim.trail[i + 1]);
              sim.trail = thinned;
              sim.stride *= 2;
            }
          }
          if (sim.count >= sim.nextRecord) {
            sim.history.push([Math.log10(sim.count), Math.log10(Math.hypot(sim.sumRe, sim.sumIm) / sim.count)]);
            sim.nextRecord = Math.ceil(sim.count * 1.12);
          }
          if (sim.count % 97 === 0 || sim.recent.length < KEPT_PATHS) {
            sim.recent.push({ path: [...path], phase });
            if (sim.recent.length > KEPT_PATHS) sim.recent.shift();
          }
        }
      }
      setTick((t) => t + 1);
      return sim.count < goal;
    },
    sim.count < goal,
    { budgetMs: 8 },
  );

  const count = sim.count;
  const meanModulus = count ? Math.hypot(sim.sumRe, sim.sumIm) / count : NaN;
  const noise = count ? Math.sqrt(Math.max(0, 1 - meanModulus * meanModulus) / count) : NaN;
  const needed = 1 / (exactModulus * exactModulus);
  const resolved = exactModulus * Math.sqrt(count) > 3;

  const pathsRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-X_RANGE, X_RANGE], [0, TOTAL_TIME], { left: 40, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, [-2, 0, 2], [0, 1, 2], { xLabel: 'position x', yLabel: 'time t', fmtX: (v) => (v < 0 ? `−${-v}` : String(v)) });
      const points = (xs: readonly number[]) => xs.map((x, j) => [x, j * DT] as [number, number]);
      ctx.globalAlpha = 0.75;
      for (const { path, phase } of sim.recent) drawCurve(ctx, plot, points(path), phaseColour(phase), 1.1);
      ctx.globalAlpha = 1;
      drawCurve(ctx, plot, points(classical), INK.exact, 2.5);
      label(ctx, `${sim.recent.length} of the random paths, hue = arrow direction`, plot.left + 2, plot.top - 11, INK.dim);
    },
    [count, classical, sim],
  );

  const walkRef = useCanvas(
    (ctx, width, height) => {
      const signal = count * exactModulus;
      const reach = 1.25 * Math.max(Math.sqrt(Math.max(1, count)), signal, ...sim.trail.map(Math.abs));
      const cx = width / 2;
      const cy = height / 2 + 8;
      const scale = (Math.min(width, height - 16) / 2 - 12) / reach;
      // The typical distance of a random walk of n unit steps.
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.sqrt(Math.max(1, count)) * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK.sampled;
      ctx.lineWidth = 1.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < sim.trail.length; i += 2) {
        const px = cx + sim.trail[i] * scale;
        const py = cy - sim.trail[i + 1] * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(cx + sim.sumRe * scale, cy - sim.sumIm * scale);
      ctx.stroke();
      const angle = Math.atan2(exact.im, exact.re);
      if (signal * scale > 3) {
        arrow(ctx, cx, cy, cx + signal * scale * Math.cos(angle), cy - signal * scale * Math.sin(angle), INK.exact, 2.5);
      } else {
        ctx.fillStyle = INK.exact;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, 'running sum of the arrows', 8, 12, INK.sampled);
      label(ctx, signal * scale > 3 ? 'emerald: where it should be' : 'emerald dot: where it should be', 8, 28, INK.exact);
      label(ctx, 'dashed: radius √n, a random walk', width - 8, height - 10, INK.dim, 'right');
    },
    [count, sim, exact, exactModulus],
  );

  const convergenceRef = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.log10(CAP);
      const yMin = Math.min(-3, Math.floor(Math.log10(exactModulus) - 0.3));
      const plot = makePlot(width, height, [0.5, xMax], [yMin, 0.2], { left: 48, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, integerTicks(1, xMax), integerTicks(yMin, 0, 5), {
        xLabel: 'number of paths n',
        yLabel: '|average arrow|',
        fmtX: powerOfTen,
        fmtY: powerOfTen,
      });
      drawCurve(
        ctx,
        plot,
        [
          [0.5, -0.25],
          [xMax, -xMax / 2],
        ],
        INK.muted,
        1.25,
        [5, 4],
      );
      const level = Math.log10(exactModulus);
      drawCurve(
        ctx,
        plot,
        [
          [0.5, level],
          [xMax, level],
        ],
        INK.exact,
        2,
      );
      drawCurve(ctx, plot, sim.history, INK.sampled, 2);
      label(ctx, 'exact', plot.left + plot.width - 4, plot.y(level) - 9, INK.exact, 'right');
      label(ctx, 'sampled', plot.left + 4, plot.top - 11, INK.sampled);
      label(ctx, 'dashed: noise 1/√n', plot.left + plot.width - 4, plot.top - 11, INK.dim, 'right');
    },
    [count, sim, exactModulus],
  );

  return (
    <>
      <div className="grid md:grid-cols-3" style={{ background: INK.background }}>
        <canvas
          ref={pathsRef}
          className="h-[260px] w-full"
          role="img"
          aria-label="Random paths scattered about the classical path, each coloured by the direction of its arrow."
        />
        <canvas
          ref={walkRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`The running sum of ${count} arrows wanders like a random walk of that many steps.`}
        />
        <canvas
          ref={convergenceRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`The size of the average arrow against the number of paths. Sampled: ${sig(meanModulus, 2)}; exact: ${sig(exactModulus, 2)}.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setTarget(Math.min(CAP, count + BATCH))} disabled={count >= CAP}>
            Add {BATCH.toLocaleString('en-US')} random paths
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setTarget(FIRST_BATCH);
            }}
          >
            New run
          </ActionButton>
        </div>
        <LabeledSlider
          label="How far the random paths stray: standard deviation σ of each node about the classical path"
          value={sigma}
          displayValue={`σ = ${sigma.toFixed(2)}`}
          min={0.1}
          max={1.5}
          step={0.05}
          onValueChange={(value) => {
            setSigma(value);
            setTarget(FIRST_BATCH);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count.toLocaleString('en-US')} label={`random paths (cap ${CAP.toLocaleString('en-US')})`} />
          <DemoStat value={`${sig(meanModulus, 2)} ± ${sig(noise, 2)}`} label="size of the average arrow, sampled" />
          <DemoStat value={sig(exactModulus, 3)} label="its exact value, from a Gaussian integral" tone="emerald" />
          <DemoStat
            value={needed > 1e15 ? '> 10¹⁵' : sig(needed, 2)}
            label="paths needed before the signal equals the noise"
            alarming={!resolved}
          />
        </div>
        <DemoCallout tone={resolved ? 'emerald' : 'rose'}>
          {resolved
            ? `With σ = ${sigma.toFixed(2)} and ħ = ${hbar.toFixed(2)} the paths stay close enough to the classical one for their arrows to agree, and the average settles. Widen σ, or lower ħ in panel 1, and watch that stop.`
            : `With σ = ${sigma.toFixed(2)} and ħ = ${hbar.toFixed(2)} the true average arrow has length ${sig(exactModulus, 2)}, but an average of n arrows pointing every way carries noise of about 1/√n. The noise would not drop to the signal until about ${needed > 1e15 ? 'more than 10¹⁵' : sig(needed, 2)} paths, and the full path integral is the limit of ever wider σ. Sampling an oscillating sum by brute force fails: this is the sign problem.`}
        </DemoCallout>
      </DemoControls>
    </>
  );
}
