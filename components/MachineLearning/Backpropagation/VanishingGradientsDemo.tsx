'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeDataset } from '@/lib/machine-learning/datasets';
import { createMlp, layerGradientNorms, lossAndGradient, type Activation } from '@/lib/machine-learning/mlp';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * A deep, freshly initialised network of width 16, and the size of the loss gradient for each
 * layer's weights, from the first layer (nearest the input) to the last. Backpropagation multiplies
 * by one layer's derivatives at a time, so a factor below or above 1 compounds with depth.
 */

type Init = 'small' | 'standard' | 'large';
const SCALE: Record<Init, number> = { small: 0.5, standard: 1, large: 2 };

export function VanishingGradientsDemo() {
  const [depth, setDepth] = useState(12);
  const [act, setAct] = useState<Activation>('sigmoid');
  const [init, setInit] = useState<Init>('standard');
  const data = useMemo(() => makeDataset('spirals', 64, 0.1, 3), []);
  const norms = useMemo(() => {
    const net = createMlp([2, ...new Array(depth).fill(16), 2], act, 'softmax', 5, SCALE[init]);
    const { grads } = lossAndGradient(
      net,
      data.map((p) => [p.x, p.y]),
      data.map((p) => p.label),
    );
    return layerGradientNorms(grads);
  }, [depth, act, init, data]);
  const first = norms[0];
  const last = norms[norms.length - 1];
  const ratio = first / last;
  const perLayer = ratio > 0 ? ratio ** (1 / Math.max(1, norms.length - 1)) : 0;
  const sci = (v: number) => (v === 0 ? '0' : v.toExponential(1));

  let callout: React.ReactNode;
  if (ratio < 1e-3)
    callout = (
      <>
        Vanishing gradients: the first layer&apos;s gradient is {sci(ratio)} times the last layer&apos;s, a factor of about {perLayer.toFixed(2)} per layer.{' '}
        {act === 'sigmoid' ? 'The sigmoid’s slope is at most ¼, so every layer it passes through shrinks the signal going backwards.' : 'The weights are too small to keep the signal alive.'}{' '}
        The early layers would barely learn.
      </>
    );
  else if (ratio > 1e3 || Math.max(...norms) > 1e3)
    callout = (
      <>
        Exploding gradients: sizes reach {sci(Math.max(...norms))}
        {ratio > 1e3 ? `, and the first layer's is ${sci(ratio)} times the last layer's` : ', because each layer multiplies the signal by about 2 on the way forward and again on the way back'}
        . Any step size small enough to keep the largest gradients in check leaves the rest barely moving, and anything larger diverges.
      </>
    );
  else
    callout = (
      <>
        The gradient stays within a factor of {Math.max(ratio, 1 / ratio).toFixed(1)} from the last layer to the first across {depth} hidden layers: this activation and this
        initial scale keep the backward signal roughly the same size.{' '}
        {act === 'relu' && init === 'standard' ? 'He initialisation, variance 2/fan-in, was designed for exactly this with ReLU.' : ''}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="Size of the gradient for each layer's weights, from the input layer to the output layer, on a logarithmic axis"
          xLabel="layer (1 = nearest the input)"
          yLabel="gradient size"
          xDomain={[1, norms.length]}
          logY
          yDomain={[Math.min(1e-6, ...norms.filter((v) => v > 0)) / 3, Math.max(1, ...norms) * 3]}
          series={[{ points: norms.map((v, i) => [i + 1, v] as const), colour: INK.gradient, dots: true }]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Activation>
          aria-label="Activation"
          value={act}
          onValueChange={setAct}
          options={[
            { value: 'sigmoid', label: 'Sigmoid' },
            { value: 'tanh', label: 'tanh' },
            { value: 'relu', label: 'ReLU' },
          ]}
        />
        <OptionGroup<Init>
          aria-label="Initial weight scale"
          value={init}
          onValueChange={setInit}
          options={[
            { value: 'small', label: 'Weights ×0.5' },
            { value: 'standard', label: 'Standard initialisation' },
            { value: 'large', label: 'Weights ×2' },
          ]}
        />
        <LabeledSlider label="Hidden layers" value={depth} displayValue={String(depth)} min={1} max={30} step={1} onValueChange={(v) => setDepth(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sci(first)} label="first layer's gradient" />
          <DemoStat value={sci(last)} label="last layer's gradient" />
          <DemoStat value={perLayer.toFixed(2)} label="average factor per layer" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Gradient size is the Frobenius norm of ∂L/∂W for each weight matrix, at initialisation, for 64 points of the spiral data. Standard initialisation: variance 1/fan-in, or
          2/fan-in for ReLU.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
