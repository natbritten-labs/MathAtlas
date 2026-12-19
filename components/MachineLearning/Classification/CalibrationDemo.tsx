'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { expectedCalibrationError, gaussianPair, gaussianPairTruth, logLossBits, logisticStep, logit, reliability, sigmoid, type LogisticModel } from '@/lib/machine-learning/logistic';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * A classifier can be accurate without its probabilities meaning anything. Train logistic
 * regression on two overlapping Gaussian classes, whose true probabilities are known exactly,
 * then scale its scores by 1/T. Accuracy never changes; calibration does.
 */

const MU = 0.6;
const SD = 0.8;

function train(seed: number): LogisticModel {
  const data = gaussianPair(300, MU, SD, seed);
  let m: LogisticModel = { w1: 0, w2: 0, b: 0 };
  for (let i = 0; i < 1500; i++) m = logisticStep(m, data, 2);
  return m;
}

export function CalibrationDemo() {
  const [seed, setSeed] = useState(1);
  const [logT, setLogT] = useState(0);
  const T = Math.pow(10, logT);
  const model = useMemo(() => train(seed), [seed]);
  const test = useMemo(() => gaussianPair(4000, MU, SD, 1000 + seed), [seed]);
  const labels = test.map((p) => p.label);
  const probs = test.map((p) => sigmoid(logit(model, p.x, p.y) / T));
  const truth = test.map((p) => gaussianPairTruth(MU, SD, p.x));
  const bins = reliability(probs, labels, 10);
  const ece = expectedCalibrationError(bins);
  const acc = test.filter((p, i) => (probs[i] > 0.5 ? 1 : 0) === p.label).length / test.length;
  const ll = logLossBits(probs, labels);
  const llTruth = logLossBits(truth, labels);
  const eceTruth = expectedCalibrationError(reliability(truth, labels, 10));

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(320, w * 0.8)} label="Reliability diagram: predicted probability against observed frequency">
          {(w, h) => {
            const box = { left: 46, right: w - 12, top: 14, bottom: h - 38 };
            const sx = linear(0, 1, box.left, box.right);
            const sy = linear(0, 1, box.bottom, box.top);
            const bw = (box.right - box.left) / 10;
            return (
              <g>
                <Axes box={box} x={sx} y={sy} xTicks={[0, 0.2, 0.4, 0.6, 0.8, 1]} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="predicted probability of class 1" yLabel="fraction actually class 1" />
                <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke={INK.truth} strokeDasharray="5 4" />
                {bins.map((b, i) =>
                  b.count ? (
                    <g key={i}>
                      <rect x={sx(b.lo) + 2} y={sy(b.frequency)} width={bw - 4} height={Math.max(1, box.bottom - sy(b.frequency))} fill="rgba(52,211,153,0.35)" stroke={INK.model} />
                      <circle cx={sx(b.confidence)} cy={sy(b.frequency)} r={3.5} fill={INK.pick} />
                    </g>
                  ) : null,
                )}
                <text x={box.right - 4} y={box.bottom - 6} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                  {test.length.toLocaleString('en-US')} test points
                </text>
              </g>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.model, label: 'observed frequency in each bin' },
            { colour: INK.pick, label: 'average prediction in the bin' },
            { colour: INK.truth, label: 'perfect calibration', line: true, dashed: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Temperature T (scores divided by T)" value={logT} displayValue={T < 1 ? T.toFixed(2) : T.toFixed(1)} min={-1} max={1} step={0.01} onValueChange={setLogT} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLogT(0)}>T = 1</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New training sample</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(100 * acc).toFixed(1)}%`} label="accuracy" />
          <DemoStat value={ece.toFixed(3)} label="calibration error (ECE)" alarming={ece > 0.08} />
          <DemoStat value={ll.toFixed(3)} label="log loss (bits/point)" />
        </div>
        <DemoCallout>
          {Math.abs(logT) < 0.05 ? (
            <>
              At T = 1 the trained model is nearly calibrated: when it says 70%, about 70% of those points are class 1. Logistic regression tends to be, because minimising
              cross-entropy rewards honest probabilities. Its log loss {ll.toFixed(3)} bits is close to the {llTruth.toFixed(3)} bits of the true probabilities, the best any
              model can do here.
            </>
          ) : T < 1 ? (
            <>
              Dividing the scores by T = {T.toFixed(2)} makes every prediction more extreme. The accuracy has not moved ({(100 * acc).toFixed(1)}%): no prediction crossed ½. But the
              model is now overconfident, the bars fall below the diagonal on the right, and the log loss has risen to {ll.toFixed(3)} bits.
            </>
          ) : (
            <>
              With T = {T.toFixed(1)} the predictions huddle near ½: underconfident. Accuracy is unchanged at {(100 * acc).toFixed(1)}%, but the probabilities understate what the
              model knows, and the log loss rises to {ll.toFixed(3)} bits.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The classes are Gaussians of standard deviation {SD} at x = ±{MU}, so the true probability of class 1 is σ(2·{MU}·x/{SD}²), whose own calibration error on these points
          is {eceTruth.toFixed(3)} (sampling noise). Training uses 300 points; the diagram uses 4,000 others.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
