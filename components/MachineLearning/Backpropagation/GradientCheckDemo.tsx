'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { WRAP_STAT, superscript } from '@/components/CollatzConjecture/shared/chart';
import { backward, neuronGraph, neuronLoss } from '@/lib/machine-learning/autodiff';
import { Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Checking a gradient by finite differences. For each step size ε, the error of the forward
 * difference (f(w + ε) − f(w))/ε and of the central difference (f(w + ε) − f(w − ε))/2ε against the
 * exact derivative from backpropagation. Large ε: truncation error. Small ε: rounding error.
 */

const BASE = { x1: 1.5, x2: 0.5, w1: 0.8, w2: -0.5, b: 0.1, target: 1 };
const EXPONENTS = Array.from({ length: 57 }, (_, i) => -14 + i * 0.25);

export function GradientCheckDemo() {
  const [logEps, setLogEps] = useState(-4);
  const [w1, setW1] = useState(0.8);
  const f = (w: number) => neuronLoss({ ...BASE, w1: w });
  const exact = useMemo(() => {
    const g = neuronGraph({ ...BASE, w1 });
    backward(g.loss);
    return g.nodes.w1.grad;
  }, [w1]);
  const errors = useMemo(
    () =>
      EXPONENTS.map((e) => {
        const eps = 10 ** e;
        const fwd = (neuronLoss({ ...BASE, w1: w1 + eps }) - neuronLoss({ ...BASE, w1 })) / eps;
        const ctr = (neuronLoss({ ...BASE, w1: w1 + eps }) - neuronLoss({ ...BASE, w1: w1 - eps })) / (2 * eps);
        // Floor at 1e-17 so exact agreement still plots on the log axis.
        return { e, fwd: Math.max(1e-17, Math.abs(fwd - exact)), ctr: Math.max(1e-17, Math.abs(ctr - exact)) };
      }),
    [w1, exact],
  );
  const eps = 10 ** logEps;
  const fwd = (f(w1 + eps) - f(w1)) / eps;
  const ctr = (f(w1 + eps) - f(w1 - eps)) / (2 * eps);
  const bestF = errors.reduce((b, r) => (r.fwd < b.fwd ? r : b), errors[0]);
  const bestC = errors.reduce((b, r) => (r.ctr < b.ctr ? r : b), errors[0]);
  const here = errors.reduce((b, r) => (Math.abs(r.e - logEps) < Math.abs(b.e - logEps) ? r : b), errors[0]);
  const pow = (e: number) => `10${superscript(Math.round(e))}`;
  const sci = (v: number) => v.toExponential(1);

  let callout: React.ReactNode;
  if (logEps > -3)
    callout = (
      <>
        With ε = {eps.toPrecision(2)} the step is so large that the curvature of the loss spoils the estimate: truncation error, proportional to ε for the forward difference
        and to ε² for the central one, which is why the rose curve falls twice as steeply on the right.
      </>
    );
  else if (logEps < -10)
    callout = (
      <>
        With ε = {eps.toExponential(0)}, f(w + ε) and f(w) agree in almost every digit, and subtracting them leaves mostly rounding noise; dividing by a tiny ε then magnifies
        it. Error {sci(here.ctr)}, far worse than at ε = {pow(bestC.e)}. Smaller is not better.
      </>
    );
  else
    callout = (
      <>
        The best forward difference is at ε ≈ {pow(bestF.e)} (error {sci(bestF.fwd)}), near √u ≈ 10⁻⁸ with u ≈ 1.1 × 10⁻¹⁶ the precision of a double. The central difference
        does best at ε ≈ {pow(bestC.e)} (error {sci(bestC.ctr)}), near u<sup>1/3</sup>. Backpropagation has no ε to choose: it is exact up to rounding.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="Error of forward and central finite differences against the step size, on logarithmic axes"
          xLabel="step size ε"
          yLabel="error"
          xDomain={[-14, 0]}
          xTicks={[-14, -12, -10, -8, -6, -4, -2, 0]}
          formatX={(v) => pow(v)}
          logY
          yDomain={[1e-17, 10]}
          vLines={[{ x: logEps, colour: INK.pick }]}
          series={[
            { points: errors.map((r) => [r.e, r.fwd] as const), colour: INK.train },
            { points: errors.map((r) => [r.e, r.ctr] as const), colour: INK.test },
          ]}
        />
        <Legend
          items={[
            { colour: INK.train, label: 'forward difference', line: true },
            { colour: INK.test, label: 'central difference', line: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Step size ε" value={logEps} displayValue={eps.toExponential(0)} min={-14} max={0} step={0.25} onValueChange={setLogEps} />
        <LabeledSlider label="Where to differentiate: w₁" value={w1} displayValue={w1.toFixed(2)} min={-2} max={2} step={0.05} onValueChange={setW1} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat className={WRAP_STAT} value={exact.toPrecision(10)} label="backpropagation" />
          <DemoStat className={WRAP_STAT} value={fwd.toPrecision(10)} label="forward difference" />
          <DemoStat className={WRAP_STAT} value={ctr.toPrecision(10)} label="central difference" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The function is the neuron&apos;s loss from the graph above, as a function of w₁ with everything else fixed. Errors below 10⁻¹⁷ are drawn at 10⁻¹⁷.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
