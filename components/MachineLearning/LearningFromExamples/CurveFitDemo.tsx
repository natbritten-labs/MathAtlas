'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { TRUTHS, evalPolynomial, fitPolynomial, meanSquaredError, sampleCurve, type TruthKind } from '@/lib/machine-learning/regression';
import { PlaneView, Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * Fit a polynomial of any degree to noisy examples, and keep some examples back. The training
 * error can only fall as the degree rises; the error on the held-back examples tells the truth.
 */

const DOMAIN = { x0: -1.1, x1: 1.1, y0: -2, y1: 2 };

export function CurveFitDemo() {
  const [truth, setTruth] = useState<TruthKind>('wave');
  const [degree, setDegree] = useState(3);
  const [n, setN] = useState(12);
  const [seed, setSeed] = useState(1);
  const [showTest, setShowTest] = useState(true);
  const [showTruth, setShowTruth] = useState(false);
  const f = TRUTHS[truth].f;
  const train = useMemo(() => sampleCurve(f, n, 0.25, seed * 7 + 1), [f, n, seed]);
  const test = useMemo(() => sampleCurve(f, 30, 0.25, seed * 7 + 2), [f, seed]);
  const coef = useMemo(() => fitPolynomial(train, degree), [train, degree]);
  const model = (x: number) => evalPolynomial(coef, x);
  const trainErr = meanSquaredError(train, model);
  const testErr = meanSquaredError(test, model);
  const curve = Array.from({ length: 221 }, (_, i) => -1.1 + i * 0.01);
  const interpolates = degree >= n - 1;

  let callout: React.ReactNode;
  if (interpolates)
    callout = (
      <>
        With degree {degree} and only {n} examples the curve can pass through every training point: training error {trainErr < 1e-6 ? 'zero' : trainErr.toFixed(3)}. It has
        memorised the noise along with the pattern, and the held-back points pay for it: test error {testErr.toFixed(2)}.
      </>
    );
  else if (testErr > 2.5 * trainErr && degree > 3)
    callout = (
      <>
        Training error {trainErr.toFixed(3)} but test error {testErr.toFixed(3)}: the curve is bending to fit accidents of this particular sample. This is overfitting.
      </>
    );
  else if (degree <= 1 && truth !== 'line')
    callout = (
      <>
        A straight line is too simple for this pattern: both errors are high ({trainErr.toFixed(3)} and {testErr.toFixed(3)}). The model underfits, whatever its numbers.
      </>
    );
  else
    callout = (
      <>
        Training error {trainErr.toFixed(3)}, test error {testErr.toFixed(3)}. The noise alone has variance 0.0625, so no model can expect to beat that on new points. Try raising
        the degree and pressing &ldquo;New examples&rdquo;.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={DOMAIN} label="Training examples, held-out examples and the fitted polynomial">
          {({ sx, sy }) => (
            <g>
              {showTruth && <path d={pathThrough(curve.map((x) => [sx(x), sy(f(x))]))} fill="none" stroke={INK.truth} strokeWidth={2} strokeDasharray="5 4" />}
              <path d={pathThrough(curve.map((x) => [sx(x), sy(Math.max(-3, Math.min(3, model(x))))]))} fill="none" stroke={INK.model} strokeWidth={2.5} />
              {showTest && test.map((p, i) => <circle key={`t${i}`} cx={sx(p.x)} cy={sy(p.y)} r={4} fill={INK.background} stroke={INK.test} strokeWidth={2} />)}
              {train.map((p, i) => (
                <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill={INK.train} />
              ))}
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: INK.train, label: 'training examples' },
            { colour: INK.test, label: 'held-out examples', hollow: true },
            { colour: INK.model, label: `fitted polynomial, degree ${degree}`, line: true },
            ...(showTruth ? [{ colour: INK.truth, label: 'hidden true function', line: true, dashed: true }] : []),
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<TruthKind>
          aria-label="Hidden function"
          value={truth}
          onValueChange={setTruth}
          options={(Object.keys(TRUTHS) as TruthKind[]).map((k) => ({ value: k, label: TRUTHS[k].label }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Degree of the polynomial" value={degree} min={0} max={15} onValueChange={(v) => setDegree(Math.round(v))} />
          <LabeledSlider label="Training examples" value={n} min={3} max={60} onValueChange={(v) => setN(Math.round(v))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New examples</ActionButton>
          <ToggleButton pressed={showTest} onPressedChange={setShowTest}>
            Show held-out examples
          </ToggleButton>
          <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
            Reveal the true function
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={trainErr.toFixed(3)} label="training error (MSE)" />
          <DemoStat value={testErr.toFixed(3)} label="test error (MSE)" alarming={testErr > 0.5} />
          <DemoStat value={String(degree + 1)} label="numbers the model can adjust" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Every example is y = f(x) plus Gaussian noise with standard deviation 0.25. The fit is exact least squares, recomputed as you move the sliders.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
