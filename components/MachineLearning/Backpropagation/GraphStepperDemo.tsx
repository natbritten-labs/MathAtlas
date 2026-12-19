'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { backward, neuronGraph, neuronLoss, numericalGradient, type Value } from '@/lib/machine-learning/autodiff';
import { INK } from '../shared/palette';

/**
 * One neuron and its squared-error loss as a computation graph. The forward pass fills in every
 * node's value (white). The backward pass then visits the nodes from the loss back to the inputs;
 * at each node, its gradient (pink) times each local derivative is added to that parent's gradient.
 */

type Key = 'x1' | 'w1' | 'x2' | 'w2' | 'b' | 't' | 'p1' | 'p2' | 's' | 'z' | 'a' | 'd' | 'loss';
/** [depth, slot]: depth runs from the inputs (0) to the loss (6). */
const PLACE: Record<Key, [number, number]> = {
  x1: [0, 0],
  w1: [0, 1],
  x2: [0, 2],
  w2: [0, 3],
  b: [0, 4],
  t: [0, 5],
  p1: [1, 0.5],
  p2: [1, 2.5],
  s: [2, 1.5],
  z: [3, 2.5],
  a: [4, 2.5],
  d: [5, 3.5],
  loss: [6, 3.5],
};
const PARAMS = ['w1', 'w2', 'b'] as const;

const fmt = (v: number) => (Math.abs(v) < 5e-4 && v !== 0 ? v.toExponential(0) : v.toFixed(3)).replace('-', '−');

export function GraphStepperDemo() {
  const [w1, setW1] = useState(0.8);
  const [w2, setW2] = useState(-0.5);
  const [b, setB] = useState(0.1);
  const [step, setStep] = useState(0);
  const inputs = useMemo(() => ({ x1: 1.5, x2: 0.5, w1, w2, b, target: 1 }), [w1, w2, b]);
  const { nodes, order } = useMemo(() => {
    const g = neuronGraph(inputs);
    const order = backward(g.loss);
    return { nodes: g.nodes as Record<Key, Value>, order };
  }, [inputs]);
  // Replay: gradients after `step` nodes of the backward pass have been processed.
  const shown = useMemo(() => {
    const grad = new Map<Value, number>();
    for (const v of order) grad.set(v, 0);
    if (step > 0) grad.set(order[0], 1);
    for (let i = 0; i < step; i++) order[i].parents.forEach((p, k) => grad.set(p, grad.get(p)! + order[i].local[k] * grad.get(order[i])!));
    return grad;
  }, [order, step]);
  const total = order.length;
  const current = step > 0 && step <= total ? order[step - 1] : null;
  const keyOf = (v: Value) => (Object.keys(nodes) as Key[]).find((k) => nodes[k] === v);
  const numeric = numericalGradient((p) => neuronLoss({ ...inputs, w1: p[0], w2: p[1], b: p[2] }), [w1, w2, b]);
  const exact = PARAMS.map((k) => nodes[k].grad);
  const worst = Math.max(...exact.map((g, i) => Math.abs(g - numeric[i])));

  let callout: React.ReactNode;
  if (step === 0)
    callout = (
      <>
        The forward pass is done: every node holds its value, and the loss is {fmt(nodes.loss.data)}. No gradients yet. Step through the backward pass, starting from ∂L/∂L = 1.
      </>
    );
  else if (step < total && current) {
    const parts = current.parents.map((p, k) => `∂L/∂${p.label} += ${fmt(current.local[k])} × ${fmt(shown.get(current)!)}`);
    callout = (
      <>
        Node {current.label}: its gradient ∂L/∂{current.label} = {fmt(shown.get(current)!)} is final, because every node it feeds has been processed.{' '}
        {parts.length ? `Pass it back, times each local derivative: ${parts.join('; ')}.` : 'It is an input, so there is nothing further back.'}
      </>
    );
  } else
    callout = (
      <>
        One backward pass gave the derivative with respect to all {total} nodes, including the three parameters: ∂L/∂w₁ = {fmt(exact[0])}, ∂L/∂w₂ = {fmt(exact[1])}, ∂L/∂b ={' '}
        {fmt(exact[2])}. Central finite differences agree to within {worst.toExponential(0)}, but needed two extra evaluations of the loss per parameter.
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => (w < 560 ? 520 : 330)} label="The computation graph of one neuron and its loss, with values and gradients">
          {(w, h) => {
            const vertical = w < 560;
            const bw = vertical ? Math.min(58, (w - 10) / 6 - 4) : 74;
            const bh = 40;
            const pos = (k: Key) => {
              const [d, s] = PLACE[k];
              if (vertical) return [8 + bw / 2 + (s * (w - 16 - bw)) / 5, 24 + (d * (h - 50)) / 6] as const;
              return [10 + bw / 2 + (d * (w - 20 - bw)) / 6, 22 + (s * (h - 44)) / 5] as const;
            };
            const keys = Object.keys(PLACE) as Key[];
            return (
              <g fontFamily="var(--font-mono, monospace)">
                {keys.map((k) =>
                  nodes[k].parents.map((p, j) => {
                    const pk = keyOf(p)!;
                    const [x1, y1] = pos(pk);
                    const [x2, y2] = pos(k);
                    const live = current === nodes[k];
                    return <line key={`${k}-${j}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={live ? INK.gradient : INK.axis} strokeWidth={live ? 2.5 : 1} />;
                  }),
                )}
                {keys.map((k) => {
                  const [cx, cy] = pos(k);
                  const v = nodes[k];
                  const g = shown.get(v)!;
                  const done = order.indexOf(v) < step;
                  const isParam = (PARAMS as readonly string[]).includes(k);
                  return (
                    <g key={k}>
                      <rect
                        x={cx - bw / 2}
                        y={cy - bh / 2}
                        width={bw}
                        height={bh}
                        rx={6}
                        fill={INK.panel}
                        stroke={current === v ? INK.pick : isParam ? INK.model : INK.axis}
                        strokeWidth={current === v ? 2.5 : 1.2}
                      />
                      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={10} fill={INK.dim}>
                        {v.label}
                      </text>
                      <text x={cx} y={cy + 6} textAnchor="middle" fontSize={10} fill={INK.text}>
                        {fmt(v.data)}
                      </text>
                      <text x={cx} y={cy + 17} textAnchor="middle" fontSize={10} fill={done || g !== 0 ? INK.gradient : INK.grid}>
                        {done || g !== 0 ? fmt(g) : '·'}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <div className="mt-1 flex flex-wrap gap-x-4 text-xs" style={{ color: INK.dim }}>
          <span>
            each node: name, <span style={{ color: INK.text }}>value</span>, <span style={{ color: INK.gradient }}>∂L/∂node</span>
          </span>
          <span style={{ color: INK.model }}>green outline: parameters</span>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setStep((s) => Math.min(total, s + 1))} disabled={step >= total}>
            Step backward
          </ActionButton>
          <ActionButton onClick={() => setStep(total)} disabled={step >= total}>
            Finish the pass
          </ActionButton>
          <ActionButton onClick={() => setStep(0)} disabled={step === 0}>
            Reset gradients
          </ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="w₁" value={w1} displayValue={w1.toFixed(2)} min={-2} max={2} step={0.05} onValueChange={setW1} />
          <LabeledSlider label="w₂" value={w2} displayValue={w2.toFixed(2)} min={-2} max={2} step={0.05} onValueChange={setW2} />
          <LabeledSlider label="b" value={b} displayValue={b.toFixed(2)} min={-2} max={2} step={0.05} onValueChange={setB} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${step}/${total}`} label="nodes processed" />
          <DemoStat value={fmt(nodes.loss.data)} label="loss L = (σ(z) − t)²" />
          <DemoStat className={WRAP_STAT} value={step >= total ? fmt(exact[0]) : '—'} label="∂L/∂w₁" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Inputs x₁ = 1.5, x₂ = 0.5 and target t = 1 are fixed; z = w₁x₁ + w₂x₂ + b, a = σ(z), L = (a − t)².</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
