'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeDataset, VIEW, type LabeledPoint } from '@/lib/machine-learning/datasets';
import { logisticLoss, logisticStep, logit, sigmoid, type LogisticModel } from '@/lib/machine-learning/logistic';
import { PlaneView, Legend, probabilityShade } from '../shared/PlaneView';
import { CLASS_HEX, CLASS_RGB, INK } from '../shared/palette';
import { useTrainer } from '../shared/useTrainer';

/**
 * Logistic regression trained live on points you place. The shading is the model's probability
 * of class 1; the solid line is where it is exactly ½. Training stops itself after 20,000 steps.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
const MAX_STEPS = 20000;
type Preset = 'overlap' | 'separable' | 'rings';

function preset(p: Preset): LabeledPoint[] {
  if (p === 'separable') return makeDataset('blobs', 40, 0, 4).map((q) => ({ ...q, x: q.x * 1.3, y: q.y * 1.3 }));
  if (p === 'rings') return makeDataset('rings', 60, 0.05, 2);
  return makeDataset('blobs', 60, 0.35, 3);
}

export function LogisticTrainerDemo() {
  const [which, setWhich] = useState<Preset>('overlap');
  const [points, setPoints] = useState<LabeledPoint[]>(() => preset('overlap'));
  const [label, setLabel] = useState(1);
  const [lambda, setLambda] = useState(0);
  const [lr, setLr] = useState(1);
  const [running, setRunning] = useState(true);
  const model = useRef<LogisticModel>({ w1: 0, w2: 0, b: 0 });
  const steps = useRef(0);
  const ref = useRef<HTMLDivElement>(null);
  const frame = useTrainer(
    ref,
    running,
    () => {
      if (steps.current >= MAX_STEPS) return false;
      model.current = logisticStep(model.current, points, lr, lambda);
      steps.current++;
      return true;
    },
    () => setRunning(false),
    6,
  );
  const m = model.current;
  const restart = (pts?: LabeledPoint[]) => {
    model.current = { w1: 0, w2: 0, b: 0 };
    steps.current = 0;
    if (pts) setPoints(pts);
    setRunning(true);
  };
  const loss = logisticLoss(m, points, lambda);
  const correct = points.filter((p) => (logit(m, p.x, p.y) > 0 ? 1 : 0) === p.label).length;
  const norm = Math.hypot(m.w1, m.w2);
  const separable = correct === points.length && points.length > 1;
  const heat = useMemo(() => (x: number, y: number) => probabilityShade(sigmoid(m.w1 * x + m.w2 * y + m.b), CLASS_RGB[0], CLASS_RGB[1], 0.32), [m.w1, m.w2, m.b]);

  // The p = ½ line and the p = 0.1 / 0.9 lines, clipped to the square.
  const line = (level: number) => {
    const z = Math.log(level / (1 - level));
    if (norm < 1e-9) return null;
    const pts: [number, number][] = [];
    for (const x of [-VIEW, VIEW]) if (Math.abs(m.w2) > 1e-9) pts.push([x, (z - m.b - m.w1 * x) / m.w2]);
    for (const y of [-VIEW, VIEW]) if (Math.abs(m.w1) > 1e-9) pts.push([(z - m.b - m.w2 * y) / m.w1, y]);
    const inside = pts.filter(([x, y]) => Math.abs(x) <= VIEW + 1e-9 && Math.abs(y) <= VIEW + 1e-9);
    return inside.length >= 2 ? [inside[0], inside[1]] : null;
  };

  let callout: React.ReactNode;
  if (points.length < 2 || !points.some((p) => p.label === 0) || !points.some((p) => p.label === 1))
    callout = <>Place points of both classes to give the model something to separate.</>;
  else if (which === 'rings' && correct < 0.8 * points.length)
    callout = (
      <>
        Stuck at {correct} of {points.length} correct. Logistic regression can only draw a straight boundary, and no straight line separates a ring from its centre. Two ways out:
        new features (see Kernels) or a model that learns its own features (see Neural Networks).
      </>
    );
  else if (separable && lambda === 0)
    callout = (
      <>
        Every point is classified correctly, yet the weights keep growing (|w| = {norm.toFixed(1)}): on separable data the loss can always be lowered by making the model more
        confident, so the probabilities head to exactly 0 and 1 and the band between the faint lines narrows. Add a little regularisation to stop it.
      </>
    );
  else
    callout = (
      <>
        {correct} of {points.length} points on the right side of the line. Cross-entropy {loss.toFixed(3)} nats per point.{' '}
        {lambda > 0
          ? `The penalty λ|w|²/2 keeps |w| at ${norm.toFixed(2)}, so the model stays modest about points near the boundary.`
          : 'Points near the boundary get probabilities near ½: the model is unsure exactly where the classes overlap.'}
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="Points of two classes with the logistic model's probability shading and decision line"
          heat={heat}
          heatVersion={frame}
          heatCells={48}
          points={points.map((p) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], ring: (logit(m, p.x, p.y) > 0 ? 1 : 0) !== p.label ? INK.test : undefined }))}
          onTap={(x, y) => restart([...points, { x, y, label }].slice(-150))}
        >
          {({ sx, sy }) => (
            <g>
              {[0.1, 0.9].map((lv) => {
                const l = line(lv);
                return l ? <line key={lv} x1={sx(l[0][0])} y1={sy(l[0][1])} x2={sx(l[1][0])} y2={sy(l[1][1])} stroke={INK.dim} strokeDasharray="3 4" /> : null;
              })}
              {(() => {
                const l = line(0.5);
                return l ? <line x1={sx(l[0][0])} y1={sy(l[0][1])} x2={sx(l[1][0])} y2={sy(l[1][1])} stroke={INK.text} strokeWidth={2} /> : null;
              })()}
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: CLASS_HEX[0], label: 'class 0' },
            { colour: CLASS_HEX[1], label: 'class 1' },
            { colour: INK.text, label: 'p = ½ boundary', line: true },
            { colour: INK.dim, label: 'p = 0.1 and 0.9', line: true, dashed: true },
            { colour: INK.test, label: 'misclassified', hollow: true },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Preset>
          aria-label="Starting data"
          value={which}
          onValueChange={(p) => {
            setWhich(p);
            restart(preset(p));
          }}
          options={[
            { value: 'overlap', label: 'Overlapping clouds' },
            { value: 'separable', label: 'Separable clouds' },
            { value: 'rings', label: 'Ring' },
          ]}
        />
        <OptionGroup<number>
          aria-label="Class of the next tapped point"
          value={label}
          onValueChange={setLabel}
          options={[
            { value: 0, label: 'Tap adds class 0', tone: 'cyan' },
            { value: 1, label: 'Tap adds class 1', tone: 'orange' },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Regularisation λ"
            value={lambda}
            displayValue={lambda.toFixed(3)}
            min={0}
            max={0.2}
            step={0.005}
            onValueChange={(v) => {
              setLambda(v);
              restart();
            }}
          />
          <LabeledSlider label="Learning rate" value={lr} displayValue={lr.toFixed(1)} min={0.1} max={5} step={0.1} onValueChange={setLr} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Train'}
          </ActionButton>
          <ActionButton onClick={() => restart()}>Restart from zero</ActionButton>
          <ActionButton onClick={() => restart(points.slice(0, -1))} disabled={points.length === 0}>
            Remove last point
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={loss.toFixed(3)} label="cross-entropy (nats/point)" />
          <DemoStat value={`${correct}/${points.length}`} label="classified correctly" />
          <DemoStat value={norm.toFixed(2)} label="|w|, the boundary's steepness" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Model: p(class 1) = σ(w₁x + w₂y + b) with σ(z) = 1/(1 + e<sup>−z</sup>). Full-batch gradient descent, {steps.current.toLocaleString('en-US')} of at most{' '}
          {MAX_STEPS.toLocaleString('en-US')} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
