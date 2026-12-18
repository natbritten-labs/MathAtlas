'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { mulberry32 } from '@/lib/rl/random';
import { makeDataset, VIEW, type DatasetKind } from '@/lib/machine-learning/datasets';
import { activate, adamStep, classify, createAdam, createMlp, lossAndGradient, meanLoss, minibatch, parameterCount, predict, type Activation, type Adam, type Mlp } from '@/lib/machine-learning/mlp';
import { PlaneView, Legend, probabilityShade } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { CLASS_HEX, CLASS_RGB, INK } from '../shared/palette';
import { useTrainer } from '../shared/useTrainer';

/**
 * A multilayer perceptron trained live on a 2D dataset with minibatch Adam. The shading is the
 * network's probability of orange; the tiles show what each first-layer unit computes; the chart
 * tracks training and test loss.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
const MAX_STEPS = 8000;
type Arch = '0' | '4' | '16' | '8-8' | '16-16-16';
const ARCH: Record<Arch, number[]> = { '0': [], '4': [4], '16': [16], '8-8': [8, 8], '16-16-16': [16, 16, 16] };
type Kind = Extract<DatasetKind, 'spirals' | 'rings' | 'moons' | 'xor'>;

/** A small canvas tile of a function on the view square, coloured from rose (−1) to green (+1). */
function Tile({ f, version, label }: { f: (x: number, y: number) => number; version: unknown; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fRef = useRef(f);
  fRef.current = f;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const n = 24;
    const img = ctx.createImageData(n, n);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const v = Math.max(-1, Math.min(1, fRef.current(-VIEW + ((c + 0.5) / n) * 2 * VIEW, VIEW - ((r + 0.5) / n) * 2 * VIEW)));
        const [R, G, B] = v >= 0 ? [52, 211, 153] : [251, 113, 133];
        const a = Math.abs(v);
        const k = 4 * (r * n + c);
        img.data[k] = 17 + (R - 17) * a;
        img.data[k + 1] = 17 + (G - 17) * a;
        img.data[k + 2] = 42 + (B - 42) * a;
        img.data[k + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  }, [version]);
  return <canvas ref={ref} width={24} height={24} className="h-12 w-12 rounded-sm" style={{ imageRendering: 'auto' }} role="img" aria-label={label} />;
}

export function MlpTrainerDemo() {
  const [kind, setKind] = useState<Kind>('spirals');
  const [arch, setArch] = useState<Arch>('16-16-16');
  const [act, setAct] = useState<Activation>('tanh');
  const [logLr, setLogLr] = useState(-1.7);
  const [running, setRunning] = useState(true);
  const [seed, setSeed] = useState(1);
  const train = useMemo(() => makeDataset(kind, 200, kind === 'spirals' ? 0.08 : 0.15, 41), [kind]);
  const test = useMemo(() => makeDataset(kind, 300, kind === 'spirals' ? 0.08 : 0.15, 42), [kind]);
  const X = useMemo(() => train.map((p) => [p.x, p.y]), [train]);
  const Y = useMemo(() => train.map((p) => p.label), [train]);
  const Xt = useMemo(() => test.map((p) => [p.x, p.y]), [test]);
  const Yt = useMemo(() => test.map((p) => p.label), [test]);
  const state = useRef<{ net: Mlp; opt: Adam; steps: number; history: { s: number; train: number; test: number }[]; key: string; rng: () => number } | null>(null);
  const key = `${kind}-${arch}-${act}-${seed}`;
  if (state.current?.key !== key) {
    const net = createMlp([2, ...ARCH[arch], 2], act, 'softmax', seed);
    state.current = { net, opt: createAdam(net), steps: 0, history: [{ s: 0, train: meanLoss(net, X, Y), test: meanLoss(net, Xt, Yt) }], key, rng: mulberry32(seed + 99) };
  }
  const lr = 10 ** logLr;
  const ref = useRef<HTMLDivElement>(null);
  const frame = useTrainer(
    ref,
    running,
    () => {
      const s = state.current!;
      if (s.steps >= MAX_STEPS) return false;
      const { grads } = lossAndGradient(s.net, X, Y, minibatch(X.length, 32, s.rng));
      adamStep(s.net, s.opt, grads, lr);
      s.steps++;
      if (s.steps % 40 === 0) s.history.push({ s: s.steps, train: meanLoss(s.net, X, Y), test: meanLoss(s.net, Xt, Yt) });
      return true;
    },
    () => setRunning(false),
    8,
  );
  const s = state.current!;
  const net = s.net;
  const acc = (pts: number[][], labels: number[]) => pts.filter((p, i) => classify(net, p) === labels[i]).length / Math.max(1, pts.length);
  const trainAcc = acc(X, Y);
  const testAcc = acc(Xt, Yt);
  const heat = (x: number, y: number) => probabilityShade(predict(net, [x, y])[1], CLASS_RGB[0], CLASS_RGB[1], 0.4);
  const last = s.history[s.history.length - 1];
  const gap = last.test - last.train;
  const firstLayer = ARCH[arch].length ? Math.min(8, ARCH[arch][0]) : 0;
  const pct = (v: number) => `${(100 * v).toFixed(1)}%`;

  let callout: React.ReactNode;
  if (arch === '0')
    callout = <>No hidden layer: this is logistic regression, and its boundary is a straight line whatever the data. {pct(testAcc)} of test points correct.</>;
  else if (s.steps < 200) callout = <>Training has just started. The first-layer tiles are random soft lines; watch them turn to face the data.</>;
  else if (lr > 0.08 && last.train > 0.3)
    callout = <>A learning rate of {lr.toFixed(2)} is too large for this network: the loss is stuck at {last.train.toFixed(2)} nats and jumping about. Lower it.</>;
  else if (gap > 0.15)
    callout = (
      <>
        Training loss {last.train.toFixed(3)}, test loss {last.test.toFixed(3)}: the network is starting to memorise. With {parameterCount(net).toLocaleString('en-US')} parameters
        and 200 points it can afford to, and the gap between the curves is the warning sign from Overfitting and Generalisation.
      </>
    );
  else
    callout = (
      <>
        {pct(trainAcc)} of training points and {pct(testAcc)} of fresh test points correct. Each first-layer unit is a soft straight line (the tiles); every later layer combines
        and bends those into curves. {ARCH[arch].length === 1 && kind === 'spirals' ? 'One small hidden layer struggles with the spirals; try more units or more layers.' : ''}
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="Training points with the network's probability of each class shaded"
          heat={heat}
          heatVersion={frame + key}
          heatCells={48}
          points={train.map((p) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], r: 3.5 }))}
        />
        <Legend
          items={[
            { colour: CLASS_HEX[0], label: 'class 0' },
            { colour: CLASS_HEX[1], label: 'class 1' },
          ]}
        />
        {firstLayer > 0 && (
          <div className="space-y-1">
            <div style={{ fontSize: FONT.tick, color: INK.dim }}>First-layer units ({act}), green positive, rose negative{ARCH[arch][0] > 8 ? `; 8 of ${ARCH[arch][0]} shown` : ''}</div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: firstLayer }, (_, u) => (
                <Tile
                  key={u}
                  version={frame + key}
                  label={`First-layer unit ${u + 1}`}
                  f={(x, y) => {
                    const z = net.W[0][2 * u] * x + net.W[0][2 * u + 1] * y + net.b[0][u];
                    const a = activate(act, z);
                    return act === 'relu' ? Math.tanh(a) : a;
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup<Kind>
          aria-label="Dataset"
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setRunning(true);
          }}
          options={[
            { value: 'spirals', label: 'Spirals' },
            { value: 'rings', label: 'Rings' },
            { value: 'moons', label: 'Moons' },
            { value: 'xor', label: 'Checkerboard' },
          ]}
        />
        <OptionGroup<Arch>
          aria-label="Hidden layers"
          value={arch}
          onValueChange={(a) => {
            setArch(a);
            setRunning(true);
          }}
          options={[
            { value: '0', label: 'No hidden layer' },
            { value: '4', label: '4' },
            { value: '16', label: '16' },
            { value: '8-8', label: '8, 8' },
            { value: '16-16-16', label: '16, 16, 16' },
          ]}
        />
        <OptionGroup<Activation>
          aria-label="Activation"
          value={act}
          onValueChange={(a) => {
            setAct(a);
            setRunning(true);
          }}
          options={[
            { value: 'tanh', label: 'tanh' },
            { value: 'relu', label: 'ReLU' },
          ]}
        />
        <LabeledSlider label="Learning rate" value={logLr} displayValue={lr.toFixed(3)} min={-3} max={-0.5} step={0.05} onValueChange={setLogLr} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={s.steps >= MAX_STEPS}>
            {running ? 'Pause' : 'Train'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((v) => v + 1);
              setRunning(true);
            }}
          >
            Restart from new random weights
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={parameterCount(net).toLocaleString('en-US')} label="parameters" />
          <DemoStat value={pct(trainAcc)} label="training accuracy" />
          <DemoStat value={pct(testAcc)} label="test accuracy" />
        </div>
        <LineChart
          label="Training and test loss against training steps"
          xLabel="steps"
          yLabel="loss (nats)"
          xDomain={[0, Math.max(400, last.s)]}
          yDomain={[0, Math.max(0.8, ...s.history.map((h) => Math.max(h.train, h.test)))]}
          height={180}
          series={[
            { points: s.history.map((h) => [h.s, h.train] as const), colour: INK.model },
            { points: s.history.map((h) => [h.s, h.test] as const), colour: INK.test },
          ]}
        />
        <Legend
          items={[
            { colour: INK.model, label: 'training loss', line: true },
            { colour: INK.test, label: 'test loss', line: true },
          ]}
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Softmax output, cross-entropy loss, minibatches of 32 from 200 training points, Adam; {s.steps.toLocaleString('en-US')} of at most {MAX_STEPS.toLocaleString('en-US')}{' '}
          steps. Test points come from the same distribution and are never trained on.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
