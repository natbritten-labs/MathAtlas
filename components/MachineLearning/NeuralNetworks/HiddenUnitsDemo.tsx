'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { TRUTHS, type TruthKind } from '@/lib/machine-learning/regression';
import { adamStep, createAdam, createMlp, forward, lossAndGradient, type Adam, type Mlp } from '@/lib/machine-learning/mlp';
import { Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { useTrainer } from '../shared/useTrainer';

/**
 * A network with one input, one hidden layer of N ReLU units and one output. Each unit contributes
 * sᵢ · max(0, wᵢx + bᵢ), a bent line; the output is their sum plus a constant. "Build it" sets the
 * weights by hand to join the target's values at N evenly spaced knots, the construction in the
 * universal approximation proof. "Train it" starts from random weights and runs Adam.
 */

type Mode = 'build' | 'train';
const GRID = Array.from({ length: 161 }, (_, i) => -1 + i / 80);
const MAX_STEPS = 15000;

function built(f: (x: number) => number, n: number): Mlp {
  const net = createMlp([1, n, 1], 'relu', 'linear', 1);
  const h = 2 / n;
  const knots = Array.from({ length: n + 1 }, (_, i) => -1 + i * h);
  let prevSlope = 0;
  for (let i = 0; i < n; i++) {
    const slope = (f(knots[i + 1]) - f(knots[i])) / h;
    net.W[0][i] = 1;
    net.b[0][i] = -knots[i];
    net.W[1][i] = slope - prevSlope;
    prevSlope = slope;
  }
  net.b[1][0] = f(-1);
  return net;
}

export function HiddenUnitsDemo() {
  const [truth, setTruth] = useState<TruthKind>('wave');
  const [units, setUnits] = useState(6);
  const [mode, setMode] = useState<Mode>('build');
  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(1);
  const f = TRUTHS[truth].f;
  const xs = useMemo(() => Array.from({ length: 80 }, (_, i) => [-1 + (2 * i) / 79]), []);
  const ys = useMemo(() => xs.map(([x]) => [f(x)]), [xs, f]);
  const trained = useRef<{ net: Mlp; opt: Adam; steps: number; key: string } | null>(null);
  const key = `${truth}-${units}-${seed}`;
  if (mode === 'train' && trained.current?.key !== key) {
    const net = createMlp([1, units, 1], 'relu', 'linear', seed);
    trained.current = { net, opt: createAdam(net), steps: 0, key };
  }
  const ref = useRef<HTMLDivElement>(null);
  useTrainer(
    ref,
    running && mode === 'train',
    () => {
      const t = trained.current;
      if (!t || t.steps >= MAX_STEPS) return false;
      adamStep(t.net, t.opt, lossAndGradient(t.net, xs, ys).grads, 0.01);
      t.steps++;
      return true;
    },
    () => setRunning(false),
    8,
  );
  const builtNet = useMemo(() => built(f, units), [f, units]);
  const mseOf = (n: Mlp) => GRID.reduce((s, x) => s + (forward(n, [x])[2][0] - f(x)) ** 2, 0) / GRID.length;
  const builtMse = mseOf(builtNet);
  const net = mode === 'build' ? builtNet : trained.current!.net;
  const out = (x: number) => forward(net, [x])[2][0];
  const mse = mode === 'build' ? builtMse : mseOf(net);
  // A unit's kink sits where wᵢx + bᵢ = 0; count those inside the interval with a non-negligible outgoing weight.
  const kinks = Array.from({ length: units }, (_, i) => ({ w: net.W[0][i], b: net.b[0][i], s: net.W[1][i] }))
    .filter((u) => Math.abs(u.w) > 1e-9 && Math.abs(u.s * u.w) > 1e-3)
    .map((u) => -u.b / u.w)
    .filter((k) => k > -1 && k < 1);
  const contributions =
    units <= 12
      ? Array.from({ length: units }, (_, i) => ({
          points: GRID.map((x) => [x, net.W[1][i] * Math.max(0, net.W[0][i] * x + net.b[0][i])] as const),
          colour: INK.modelDim,
          width: 1,
        }))
      : [];
  const steps = trained.current?.steps ?? 0;

  let callout: React.ReactNode;
  if (mode === 'build')
    callout = (
      <>
        {units} hand-set units join the target&apos;s values at {units + 1} evenly spaced points with straight pieces. Each unit switches on at one knot and changes the slope there.
        Mean squared error {mse.toExponential(1)}; {truth === 'step'
          ? 'a jump is not continuous, so a steep ramp between two knots has to stand in for it, and the error falls only slowly as units are added.'
          : units < 30
            ? 'for a smooth target the gaps shrink like 1/N², so the mean squared error falls like 1/N⁴: double the units and it drops about sixteenfold.'
            : 'every continuous function on an interval can be matched this way, to any accuracy.'}
        {truth === 'step' ? ' The step is not continuous, so the error near the jump never vanishes: the steepest piece has slope N.' : ''}
      </>
    );
  else if (steps === 0) callout = <>Random starting weights: {units} bent lines in random places. Press Train and watch gradient descent move the kinks to where the target bends.</>;
  else
    callout = (
      <>
        After {steps.toLocaleString('en-US')} Adam steps, mean squared error {mse.toExponential(1)}, against {builtMse.toExponential(1)} for the hand-built network with the same {units} units. {kinks.length} kinks lie inside the interval
        {kinks.length < units ? `; the other ${units - kinks.length} units are switched off or placed outside it, wasted` : ''}. Training finds its own knots, often bunched where the target curves.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="The target function, the network's output, and each hidden unit's contribution"
          xLabel="input x"
          yLabel="output"
          xDomain={[-1, 1]}
          yDomain={[-1.6, 1.6]}
          height={(w) => Math.min(300, Math.max(220, w * 0.6))}
          series={[...contributions, { points: GRID.map((x) => [x, f(x)] as const), colour: INK.truth, dashed: true }, { points: GRID.map((x) => [x, out(x)] as const), colour: INK.model, width: 2.5 }]}
        >
          {(sx, sy) => (
            <g>
              {kinks.map((k, i) => (
                <circle key={i} cx={sx(k)} cy={sy(-1.6)} r={3.5} fill={INK.pick} />
              ))}
            </g>
          )}
        </LineChart>
        <Legend
          items={[
            { colour: INK.truth, label: 'target', line: true, dashed: true },
            { colour: INK.model, label: 'network output', line: true },
            ...(units <= 12 ? [{ colour: INK.modelDim, label: 'each unit’s contribution', line: true }] : []),
            { colour: INK.pick, label: 'kinks' },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<TruthKind>
          aria-label="Target function"
          value={truth}
          onValueChange={setTruth}
          options={(['wave', 'bump', 'step'] as const).map((k) => ({ value: k, label: TRUTHS[k].label }))}
        />
        <OptionGroup<Mode>
          aria-label="How the weights are set"
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setRunning(m === 'train');
          }}
          options={[
            { value: 'build', label: 'Build it by hand' },
            { value: 'train', label: 'Train it' },
          ]}
        />
        <LabeledSlider label="Hidden units N" value={units} displayValue={String(units)} min={1} max={40} step={1} onValueChange={(v) => setUnits(Math.round(v))} />
        {mode === 'train' && (
          <div className="flex flex-wrap gap-2">
            <ActionButton primary onClick={() => setRunning((r) => !r)}>
              {running ? 'Pause' : 'Train'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setSeed((s) => s + 1);
                setRunning(true);
              }}
            >
              New random start
            </ActionButton>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(3 * units + 1)} label="parameters" />
          <DemoStat value={mse.toExponential(1)} label="mean squared error" />
          <DemoStat value={String(kinks.length)} label="kinks inside [−1, 1]" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Output = c + Σ sᵢ·max(0, wᵢx + bᵢ). Training: full-batch Adam on 80 points, learning rate 0.01, at most {MAX_STEPS.toLocaleString('en-US')} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
