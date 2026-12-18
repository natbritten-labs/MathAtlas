'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { WRAP_STAT, pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { SURFACES, runOptimizer, stepsToConverge, type SurfaceKind, type Vec2 } from '@/lib/machine-learning/optim';
import { PlaneView, Legend } from '../shared/PlaneView';
import { surfaceDomain, surfaceShader } from '../shared/surface';
import { INK } from '../shared/palette';

/**
 * Plain gradient descent on a loss surface of two parameters. Tap to choose where it starts; the
 * step size decides whether it creeps, zigzags or flies off.
 */

const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2));
const LR_STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.35, 0.39, 0.41, 0.45, 0.6, 0.8];

export function DescentDemo() {
  const [kind, setKind] = useState<SurfaceKind>('valley');
  const s = SURFACES[kind];
  const [start, setStart] = useState<Vec2>(s.start);
  const [lrIndex, setLrIndex] = useState(5);
  const [steps, setSteps] = useState(60);
  const lr = LR_STEPS[lrIndex];
  const run = useMemo(() => runOptimizer(s, 'gd', start, { lr, beta: 0 }, steps), [s, start, lr, steps]);
  const shader = useMemo(() => surfaceShader(s), [s]);
  const conv = stepsToConverge(run, s);
  const end = run.path[run.path.length - 1];
  const loss = s.f(end);
  const domain = surfaceDomain(s);
  const blowsUp = run.diverged || (conv === null && loss > s.f(start) + 1e-9);

  const choose = (k: SurfaceKind) => {
    setKind(k);
    setStart(SURFACES[k].start);
  };

  let callout: React.ReactNode;
  if (blowsUp)
    callout = (
      <>
        {run.diverged ? `Diverged after ${run.path.length - 1} steps.` : `Diverging: after ${steps} steps the loss is higher than where it started.`} Each step overshoots the bottom by more than it started away from it, so the error grows instead of shrinking.
        {kind === 'valley' && <> On this valley that happens for any step size above 2/λ<sub>max</sub> = 2/5 = 0.4, where λ<sub>max</sub> = 5 is the steeper curvature.</>}
      </>
    );
  else if (conv !== null)
    callout = (
      <>
        Reached the minimum (within 0.01) after {conv} steps with step size {lr}.{' '}
        {kind === 'valley' && lr > 0.25 && <>It zigzags across the narrow direction: the step is near the stability limit 0.4 there, while the long direction crawls.</>}
        {kind === 'valley' && lr <= 0.1 && <>A small step is safe but slow along the gentle direction, whose curvature is only 0.5.</>}
        {kind === 'saddle' && <>It started off the ridge line, so it rolled off the saddle into one of the two valleys.</>}
      </>
    );
  else if (kind === 'saddle' && Math.abs(end[1]) < 1e-3)
    callout = (
      <>
        Stuck on the saddle point at (0, 0): the start lies exactly on the ridge y = 0, so the gradient never points off it. The loss there is 0, while the true minima reach −0.5. Tap
        anywhere off the line to see it escape.
      </>
    );
  else
    callout = (
      <>
        After {steps} steps the loss is {loss.toFixed(4)} and still falling. {kind === 'rosenbrock' ? 'The curved valley floor is nearly flat, so the steps get tiny; this is why plain gradient descent is slow on badly shaped losses.' : 'Give it more steps or a larger step size.'}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={domain}
          label="A loss surface shaded from low (dark) to high, with the gradient descent path"
          heat={shader}
          heatVersion={kind}
          heatCells={96}
          onTap={(x, y) => setStart([x, y])}
        >
          {({ sx, sy }) => (
            <g>
              {s.minima.map((m, i) => (
                <path key={i} d={`M${sx(m[0]) - 6},${sy(m[1])}h12M${sx(m[0])},${sy(m[1]) - 6}v12`} stroke={INK.truth} strokeWidth={2} />
              ))}
              <path d={pathThrough(run.path.map(([x, y]) => [sx(x), sy(y)]))} fill="none" stroke={INK.model} strokeWidth={1.8} />
              {run.path.map(([x, y], i) => (i % Math.max(1, Math.floor(run.path.length / 60)) === 0 ? <circle key={i} cx={sx(x)} cy={sy(y)} r={2.2} fill={INK.model} /> : null))}
              <circle cx={sx(start[0])} cy={sy(start[1])} r={6} fill={INK.pick} stroke={INK.background} />
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: INK.pick, label: 'start (tap to move)' },
            { colour: INK.model, label: 'gradient descent', line: true },
            { colour: INK.truth, label: 'minimum' },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<SurfaceKind> aria-label="Loss surface" value={kind} onValueChange={choose} options={(Object.keys(SURFACES) as SurfaceKind[]).map((k) => ({ value: k, label: SURFACES[k].label }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Step size η" value={lrIndex} displayValue={String(lr)} min={0} max={LR_STEPS.length - 1} onValueChange={(v) => setLrIndex(Math.round(v))} />
          <LabeledSlider label="Steps" value={steps} min={1} max={400} onValueChange={(v) => setSteps(Math.round(v))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.diverged ? 'diverged' : loss.toFixed(4)} label="loss at the end" alarming={blowsUp} />
          <DemoStat value={conv === null ? '–' : String(conv)} label="steps to the minimum" />
          <DemoStat className={WRAP_STAT} value={`(${fmt(end[0])}, ${fmt(end[1])})`} label="where it stopped" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each step is θ ← θ − η ∇L(θ), computed with the exact gradient. Darker shading is lower loss.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
