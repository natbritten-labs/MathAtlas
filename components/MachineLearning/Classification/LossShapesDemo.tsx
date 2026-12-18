'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { crossEntropyOnSigmoid, sigmoid, squaredOnSigmoid } from '@/lib/machine-learning/logistic';
import { LineChart } from '../shared/charts';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * One example whose true class is 1, and a model whose score for it is z. Compare cross-entropy
 * with squared error on the probability σ(z): their values, and more importantly the gradient
 * each sends back when the model is confidently wrong.
 */

const Z = Array.from({ length: 161 }, (_, i) => -8 + i * 0.1);

export function LossShapesDemo() {
  const [z, setZ] = useState(-4);
  const ce = crossEntropyOnSigmoid(z, 1);
  const sq = squaredOnSigmoid(z, 1);
  const p = sigmoid(z);
  const ratio = Math.abs(ce.dz) / Math.max(1e-12, Math.abs(sq.dz));

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="Cross-entropy and squared error as functions of the score z"
          series={[
            { points: Z.map((v) => [v, crossEntropyOnSigmoid(v, 1).loss]), colour: INK.model },
            { points: Z.map((v) => [v, squaredOnSigmoid(v, 1).loss]), colour: INK.truth },
          ]}
          yDomain={[0, 8]}
          xLabel="score z (class 1 is correct when z > 0)"
          yLabel="loss"
          height={190}
          vLines={[{ x: z, colour: INK.pick }]}
        />
        <LineChart
          label="Size of the gradient of each loss with respect to z"
          series={[
            { points: Z.map((v) => [v, Math.abs(crossEntropyOnSigmoid(v, 1).dz)]), colour: INK.model },
            { points: Z.map((v) => [v, Math.abs(squaredOnSigmoid(v, 1).dz)]), colour: INK.truth },
          ]}
          yDomain={[0, 1]}
          xLabel="score z"
          yLabel="|gradient|"
          height={170}
          vLines={[{ x: z, colour: INK.pick }]}
        />
        <Legend
          items={[
            { colour: INK.model, label: 'cross-entropy −log σ(z)', line: true },
            { colour: INK.truth, label: 'squared error (σ(z) − 1)²', line: true },
            { colour: INK.pick, label: 'your score', line: true, dashed: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="The model's score z for this class-1 example" value={z} displayValue={z.toFixed(1)} min={-8} max={8} step={0.1} onValueChange={setZ} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={p < 0.001 ? p.toExponential(1) : p.toFixed(3)} label="predicted probability of class 1" />
          <DemoStat value={Math.abs(ce.dz).toFixed(4)} label="cross-entropy gradient" />
          <DemoStat value={Math.abs(sq.dz) < 1e-4 ? Math.abs(sq.dz).toExponential(1) : Math.abs(sq.dz).toFixed(4)} label="squared-error gradient" alarming={z < -3} />
        </div>
        <DemoCallout>
          {z < -2 ? (
            <>
              The model gives the right class probability {p.toFixed(4)}: confidently wrong. Cross-entropy charges {ce.loss.toFixed(2)} nats and sends back a gradient of{' '}
              {Math.abs(ce.dz).toFixed(3)}, nearly the largest possible. Squared error, capped at 1, sends back {Math.abs(sq.dz).toExponential(1)}, {ratio.toFixed(0)} times smaller,
              because the flat tail of the sigmoid multiplies its gradient by σ(z)(1 − σ(z)). Learning from this mistake would crawl.
            </>
          ) : z > 2 ? (
            <>The example is classified correctly and confidently. Both losses are near zero and both gradients are small: there is little left to learn from it.</>
          ) : (
            <>Near the boundary both losses give useful gradients. The difference shows up for confident mistakes: drag z far to the left.</>
          )}
        </DemoCallout>
        <DemoNote>For cross-entropy the gradient with respect to z is exactly σ(z) − 1: predicted minus actual. The sigmoid&apos;s derivative cancels out.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
