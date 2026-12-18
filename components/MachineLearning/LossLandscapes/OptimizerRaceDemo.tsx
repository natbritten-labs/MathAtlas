'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { SURFACES, runOptimizer, stepsToConverge, type OptimizerKind, type SurfaceKind, type Vec2 } from '@/lib/machine-learning/optim';
import { PlaneView, Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { surfaceDomain, surfaceShader } from '../shared/surface';
import { INK } from '../shared/palette';

/**
 * Plain gradient descent, heavy-ball momentum and Adam from the same start, with the same budget
 * of steps. Their paths and loss curves show what momentum and per-parameter scaling buy.
 */

const COLOURS: Record<OptimizerKind, string> = { gd: INK.train, momentum: INK.model, adam: INK.gradient };
const NAMES: Record<OptimizerKind, string> = { gd: 'gradient descent', momentum: 'momentum', adam: 'Adam' };
type Race = 'valley' | 'rosenbrock';
const SETTINGS: Record<Race, { lr: number[]; adamLr: number }> = {
  valley: { lr: [0.02, 0.05, 0.1, 0.2, 0.3, 0.38], adamLr: 0.1 },
  rosenbrock: { lr: [0.001, 0.002, 0.005, 0.01, 0.015, 0.02], adamLr: 0.05 },
};

export function OptimizerRaceDemo() {
  const [kind, setKind] = useState<Race>('valley');
  const s = SURFACES[kind as SurfaceKind];
  const [start, setStart] = useState<Vec2>(s.start);
  const [lrIndex, setLrIndex] = useState(2);
  const [beta, setBeta] = useState(0.8);
  const lr = SETTINGS[kind].lr[Math.min(lrIndex, 5)];
  const steps = 400;
  const runs = useMemo(
    () =>
      (['gd', 'momentum', 'adam'] as OptimizerKind[]).map((k) => ({
        k,
        run: runOptimizer(s, k, start, { lr: k === 'adam' ? SETTINGS[kind].adamLr : lr, beta: k === 'adam' ? 0.9 : beta }, steps),
      })),
    [s, start, lr, beta, kind],
  );
  const shader = useMemo(() => surfaceShader(s), [s]);
  const conv = runs.map((r) => stepsToConverge(r.run, s, kind === 'rosenbrock' ? 0.05 : 0.01));
  const winner = conv.reduce<number>((bi, c, i) => (c !== null && (conv[bi] === null || c < conv[bi]!) ? i : bi), 0);
  const fmin = s.f(s.minima[0]);

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={surfaceDomain(s)} label="Three optimisers' paths on the same loss surface" heat={shader} heatVersion={kind} heatCells={96} onTap={(x, y) => setStart([x, y])}>
          {({ sx, sy }) => (
            <g>
              {runs.map(({ k, run }) => (
                <path key={k} d={pathThrough(run.path.map(([x, y]) => [sx(x), sy(y)]))} fill="none" stroke={COLOURS[k]} strokeWidth={2} />
              ))}
              <path d={`M${sx(s.minima[0][0]) - 6},${sy(s.minima[0][1])}h12M${sx(s.minima[0][0])},${sy(s.minima[0][1]) - 6}v12`} stroke={INK.truth} strokeWidth={2} />
              <circle cx={sx(start[0])} cy={sy(start[1])} r={6} fill={INK.pick} stroke={INK.background} />
            </g>
          )}
        </PlaneView>
        <LineChart
          label="Loss above the minimum against step, for each optimiser, on a log scale"
          series={runs.map(({ k, run }) => ({ points: run.losses.map((l, i) => [i, Math.max(1e-8, l - fmin)] as [number, number]), colour: COLOURS[k] }))}
          logY
          yDomain={[1e-8, 100]}
          xDomain={[0, steps]}
          xLabel="step"
          yLabel="loss − minimum"
          height={180}
        />
        <Legend items={(['gd', 'momentum', 'adam'] as OptimizerKind[]).map((k) => ({ colour: COLOURS[k], label: NAMES[k], line: true }))} />
      </div>
      <DemoControls>
        <OptionGroup<Race>
          aria-label="Loss surface"
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setStart(SURFACES[k].start);
          }}
          options={[
            { value: 'valley', label: 'Narrow valley' },
            { value: 'rosenbrock', label: 'Banana' },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Step size η (descent and momentum)" value={lrIndex} displayValue={String(lr)} min={0} max={5} onValueChange={(v) => setLrIndex(Math.round(v))} />
          <LabeledSlider label="Momentum β" value={beta} displayValue={beta.toFixed(2)} min={0} max={0.95} step={0.05} onValueChange={setBeta} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {runs.map(({ k, run }, i) => (
            <DemoStat key={k} value={run.diverged ? 'diverged' : conv[i] === null ? `> ${steps}` : String(conv[i])} label={`steps for ${NAMES[k]}`} alarming={run.diverged} />
          ))}
        </div>
        <DemoCallout>
          {runs.every((r, i) => conv[i] === null) ? (
            <>None of the three reached the minimum within {steps} steps from here. Try a larger step size, or tap a different start.</>
          ) : beta === 0 ? (
            <>With β = 0 momentum is plain gradient descent, so the green and blue paths coincide. Raise β to let past steps keep pushing.</>
          ) : (
            <>
              Fastest here: {NAMES[runs[winner].k]}, in {conv[winner]} steps. Momentum keeps a running sum of past gradients, so the zigzags across the valley cancel while the
              steady push along it builds up. Adam divides each parameter&apos;s step by the size of its recent gradients, so steep and shallow directions move at similar speeds.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Momentum: v ← βv + ∇L, θ ← θ − ηv. Adam uses its own step size ({SETTINGS[kind].adamLr}) with β₁ = 0.9 and β₂ = 0.999. Converged means within{' '}
          {kind === 'rosenbrock' ? '0.05' : '0.01'} of the minimum. Tap the plot to change the start.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
