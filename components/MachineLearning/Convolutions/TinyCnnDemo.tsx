'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { mulberry32 } from '@/lib/rl/random';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import {
  cnnAdamStep,
  cnnClassify,
  cnnFeatureMaps,
  cnnLossAndGradient,
  cnnParameterCount,
  cnnProbabilities,
  createCnnAdam,
  createTinyCnn,
  img,
  shift,
  type CnnAdam,
  type TinyCnn,
} from '@/lib/machine-learning/cnn';
import { adamStep, classify, createAdam, createMlp, lossAndGradient, parameterCount, predict, type Adam, type Mlp } from '@/lib/machine-learning/mlp';
import { LineChart } from '../shared/charts';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';
import { useTrainer } from '../shared/useTrainer';
import { ImageGrid } from './ImageGrid';

/**
 * A tiny convolutional network trained live on 640 real handwritten digits and tested on 160
 * others, beside a dense network of similar size for comparison. A second test set shifts every
 * test digit one pixel to the right.
 */

const MAX_STEPS = 3000;
const X = DIGITS.map((d) => d.pixels);
const Y = DIGITS.map((d) => d.label);
const TRAIN = Array.from({ length: 640 }, (_, i) => i);
const TEST = Array.from({ length: 160 }, (_, i) => 640 + i);
const SHIFTED = TEST.map((i) => shift(img(8, 8, X[i]), 1, 0).data);
type Model = 'cnn' | 'dense';

interface Run {
  key: string;
  steps: number;
  history: { s: number; test: number }[];
  rng: () => number;
  cnn?: { net: TinyCnn; opt: CnnAdam };
  dense?: { net: Mlp; opt: Adam };
}

export function TinyCnnDemo() {
  const [model, setModel] = useState<Model>('cnn');
  const [filters, setFilters] = useState(6);
  const [running, setRunning] = useState(true);
  const [seed, setSeed] = useState(1);
  const [pick, setPick] = useState(0);
  const run = useRef<Run | null>(null);
  const key = `${model}-${filters}-${seed}`;
  const classifyWith = (r: Run, x: ArrayLike<number>) => (r.cnn ? cnnClassify(r.cnn.net, x) : classify(r.dense!.net, x));
  const accuracy = (r: Run, xs: readonly ArrayLike<number>[], labels: readonly number[]) => xs.filter((x, i) => classifyWith(r, x) === labels[i]).length / xs.length;
  if (run.current?.key !== key) {
    const r: Run = { key, steps: 0, history: [], rng: mulberry32(seed + 17) };
    if (model === 'cnn') {
      const net = createTinyCnn(filters, seed);
      r.cnn = { net, opt: createCnnAdam(net) };
    } else {
      const net = createMlp([64, 9, 10], 'relu', 'softmax', seed);
      r.dense = { net, opt: createAdam(net) };
    }
    r.history.push({ s: 0, test: accuracy(r, TEST.map((i) => X[i]), TEST.map((i) => Y[i])) });
    run.current = r;
  }
  const ref = useRef<HTMLDivElement>(null);
  const testX = useMemo(() => TEST.map((i) => X[i]), []);
  const testY = useMemo(() => TEST.map((i) => Y[i]), []);
  useTrainer(
    ref,
    running,
    () => {
      const r = run.current!;
      if (r.steps >= MAX_STEPS) return false;
      const batch = Array.from({ length: 32 }, () => TRAIN[Math.floor(r.rng() * TRAIN.length)]);
      if (r.cnn) cnnAdamStep(r.cnn.net, r.cnn.opt, cnnLossAndGradient(r.cnn.net, X, Y, batch).grads, 0.01);
      else adamStep(r.dense!.net, r.dense!.opt, lossAndGradient(r.dense!.net, X, Y, batch).grads, 0.01);
      r.steps++;
      if (r.steps % 50 === 0) r.history.push({ s: r.steps, test: accuracy(r, testX, testY) });
      return true;
    },
    () => setRunning(false),
    8,
  );
  const r = run.current!;
  const testAcc = accuracy(r, testX, testY);
  const shiftedAcc = accuracy(r, SHIFTED, testY);
  const params = r.cnn ? cnnParameterCount(r.cnn.net) : parameterCount(r.dense!.net);
  const shown = TEST[pick];
  const probs = r.cnn ? cnnProbabilities(r.cnn.net, X[shown]) : predict(r.dense!.net, X[shown]);
  const guess = probs.reduce((bi, v, i) => (v > probs[bi] ? i : bi), 0);
  const maps = r.cnn ? cnnFeatureMaps(r.cnn.net, X[shown]) : null;
  const pct = (v: number) => `${(100 * v).toFixed(1)}%`;

  let callout: React.ReactNode;
  if (r.steps < 150) callout = <>Training has just begun; the filters are still random noise.</>;
  else if (r.cnn)
    callout = (
      <>
        {filters} filters of 9 weights each, {params.toLocaleString('en-US')} parameters in all: {pct(testAcc)} of the 160 test digits correct, and {pct(shiftedAcc)} when every
        test digit is moved one pixel right. Nobody designed the filters: gradient descent shaped them, and each one&apos;s map (bottom row) shows where its pattern occurs in the digit above.
      </>
    );
  else
    callout = (
      <>
        A dense network with one hidden layer of 9 units ({params.toLocaleString('en-US')} parameters): {pct(testAcc)} on the test digits and {pct(shiftedAcc)} when they are
        shifted one pixel. Each weight belongs to one pixel position, so nothing it learns about a stroke in one place carries over to the next. Compare with the convolutional
        network.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div className="flex flex-wrap items-start justify-center gap-4">
          <figure className="text-center">
            <ImageGrid image={img(8, 8, X[shown])} size={88} label={`Test digit, a ${Y[shown]}`} />
            <figcaption>
              a {Y[shown]}; guess {guess} ({pct(probs[guess])})
            </figcaption>
          </figure>
          <div className="flex h-[88px] items-end gap-1" role="img" aria-label="Predicted probability for each digit">
            {Array.from(probs, (p, d) => (
              <div key={d} className="flex flex-col items-center">
                <div style={{ width: 12, height: Math.max(1, 70 * p), background: d === Y[shown] ? INK.model : INK.dim }} />
                <span>{d}</span>
              </div>
            ))}
          </div>
        </div>
        {r.cnn && maps && (
          <div className="space-y-1">
            <div>Learned 3 × 3 filters (top) and what each one sees in this digit (bottom)</div>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: filters }, (_, k) => {
                const f = r.cnn!.net.filters.slice(k * 9, k * 9 + 9);
                const fs = Math.max(1e-9, ...Array.from(f, Math.abs));
                const m = maps.slice(k * 36, k * 36 + 36);
                return (
                  <div key={k} className="space-y-1">
                    <ImageGrid image={img(3, 3, f)} size={42} signed scale={fs} label={`Filter ${k + 1}`} />
                    <ImageGrid image={img(6, 6, m)} size={42} signed scale={Math.max(1e-9, ...Array.from(m))} label={`Feature map ${k + 1}`} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup<Model>
          aria-label="Model"
          value={model}
          onValueChange={(m) => {
            setModel(m);
            setRunning(true);
          }}
          options={[
            { value: 'cnn', label: 'Convolutional network' },
            { value: 'dense', label: 'Dense network' },
          ]}
        />
        {model === 'cnn' && (
          <LabeledSlider
            label="Filters"
            value={filters}
            displayValue={String(filters)}
            min={1}
            max={8}
            step={1}
            onValueChange={(v) => {
              setFilters(Math.round(v));
              setRunning(true);
            }}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((v) => !v)} disabled={r.steps >= MAX_STEPS}>
            {running ? 'Pause' : 'Train'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setRunning(true);
            }}
          >
            Restart
          </ActionButton>
          <ActionButton onClick={() => setPick((p) => (p + 1) % TEST.length)}>Next test digit</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={params.toLocaleString('en-US')} label="parameters" />
          <DemoStat value={pct(testAcc)} label="test accuracy" />
          <DemoStat value={pct(shiftedAcc)} label="test digits shifted 1 pixel" />
        </div>
        <LineChart
          label="Test accuracy against training steps"
          xLabel="steps"
          yLabel="test accuracy"
          xDomain={[0, Math.max(500, r.steps)]}
          yDomain={[0, 1]}
          height={160}
          formatY={(v) => `${Math.round(v * 100)}%`}
          series={[{ points: r.history.map((h) => [h.s, h.test] as const), colour: INK.model }]}
        />
        <Legend items={[{ colour: INK.model, label: 'accuracy on the 160 test digits', line: true }]} />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Convolutional network: 3 × 3 filters with no padding (8 × 8 → 6 × 6), ReLU, 2 × 2 max pooling (→ 3 × 3), then a dense layer to 10 scores. Dense network: 64 → 9 ReLU →
          10. Both: softmax cross-entropy, Adam with learning rate 0.01, minibatches of 32, at most {MAX_STEPS.toLocaleString('en-US')} steps (now {r.steps.toLocaleString('en-US')}).
          Digits: UCI Optical Recognition of Handwritten Digits, CC BY 4.0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
