'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeDataset, VIEW, type LabeledPoint } from '@/lib/machine-learning/datasets';
import { forestPredict, forestVotes, growForest, growTree, outOfBagError, treePredict } from '@/lib/machine-learning/neighbours';
import { PlaneView, Legend, probabilityShade } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { CLASS_HEX, CLASS_RGB, INK } from '../shared/palette';

/**
 * A random forest: up to 200 deep trees, each grown on a bootstrap resample of the data and choosing
 * a random coordinate at every split. The shading is the share of trees voting orange. Out-of-bag
 * error scores each training point using only the trees that never saw it.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
const MAX_TREES = 200;
const SWEEP = [1, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 32, 40, 50, 64, 80, 100, 125, 160, 200];
const TICKS = [1, 2, 5, 10, 20, 50, 100, 200].map(Math.log10);
type Kind = 'moons' | 'spirals';

const data = (kind: Kind, seed: number, n: number): LabeledPoint[] => makeDataset(kind, n, kind === 'moons' ? 0.3 : 0.15, seed);

export function RandomForestDemo() {
  const [kind, setKind] = useState<Kind>('moons');
  const [trees, setTrees] = useState(1);
  const [seed, setSeed] = useState(1);
  const train = useMemo(() => data(kind, 31, 200), [kind]);
  const test = useMemo(() => data(kind, 32, 600), [kind]);
  const forest = useMemo(() => growForest(train, 2, MAX_TREES, 30, seed), [train, seed]);
  const single = useMemo(() => growTree(train, 2, { maxDepth: 30 }), [train]);
  const testError = (use: number) => test.filter((p) => forestPredict(forest, p.x, p.y, use) !== p.label).length / test.length;
  const curve = useMemo(
    () => SWEEP.map((t) => ({ t, test: test.filter((p) => forestPredict(forest, p.x, p.y, t) !== p.label).length / test.length, oob: outOfBagError(forest, train, t) })),
    [forest, test, train],
  );
  const singleError = test.filter((p) => treePredict(single, p.x, p.y) !== p.label).length / test.length;
  const err = testError(trees);
  const oob = outOfBagError(forest, train, trees);
  const heat = useMemo(() => (x: number, y: number) => probabilityShade(forestVotes(forest, x, y, trees)[1], CLASS_RGB[0], CLASS_RGB[1], 0.4), [forest, trees]);
  const pct = (v: number) => `${(100 * v).toFixed(1)}%`;
  const final = curve[curve.length - 1];

  let callout: React.ReactNode;
  if (trees === 1)
    callout = (
      <>
        One tree on one bootstrap resample, split on a random coordinate each time: a ragged boundary and a test error of {pct(err)}. A fully grown tree that saw all the data and every coordinate scores {pct(singleError)}. Add trees and watch the shading turn from blocks into a smooth vote.
      </>
    );
  else if (trees < 20)
    callout = (
      <>
        {trees} trees: test error {pct(err)}. Each tree overfits in its own way, because each saw a different resample and made different random choices, so their mistakes
        partly cancel in the vote. Out-of-bag error is {pct(oob)}, computed without a single held-out point.
      </>
    );
  else
    callout = (
      <>
        {trees} trees: test error {pct(err)} against {pct(singleError)} for a single full tree, and out-of-bag error {pct(oob)} tracks it closely. More trees never makes the forest
        overfit more; the curve flattens out (at {pct(final.test)} with all 200) because the trees are correlated, and averaging cannot remove what they get wrong together.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="Training points with the share of trees voting for each class shaded"
          heat={heat}
          heatVersion={`${kind}-${trees}-${seed}`}
          heatCells={64}
          points={train.map((p) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], r: 3.5 }))}
        />
        <Legend
          items={[
            { colour: CLASS_HEX[0], label: 'class 0 (blue)' },
            { colour: CLASS_HEX[1], label: 'class 1 (orange)' },
            { colour: INK.dim, label: 'shading: share of trees voting each way' },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Kind>
          aria-label="Dataset"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'moons', label: 'Noisy moons' },
            { value: 'spirals', label: 'Spirals' },
          ]}
        />
        <LabeledSlider label="Trees in the forest" value={trees} displayValue={String(trees)} min={1} max={MAX_TREES} step={1} onValueChange={(v) => setTrees(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(singleError)} label="one full tree, test error" />
          <DemoStat value={pct(err)} label="forest, test error" />
          <DemoStat value={pct(oob)} label="forest, out-of-bag error" />
        </div>
        <LineChart
          label="Forest test error and out-of-bag error against the number of trees on a logarithmic axis, with a single tree's test error for reference"
          xLabel="trees (log scale)"
          yLabel="error"
          xDomain={[0, Math.log10(MAX_TREES)]}
          xTicks={TICKS}
          formatX={(v) => String(Math.round(10 ** v))}
          yDomain={[0, Math.max(0.3, ...curve.map((c) => Math.max(c.test, c.oob)), singleError) * 1.1]}
          vLines={[{ x: Math.log10(trees), colour: INK.pick }]}
          formatY={(v) => `${Math.round(v * 100)}%`}
          series={[
            { points: [[0, singleError], [Math.log10(MAX_TREES), singleError]], colour: INK.dim, dashed: true },
            { points: curve.map((c) => [Math.log10(c.t), c.oob] as const), colour: INK.truth },
            { points: curve.map((c) => [Math.log10(c.t), c.test] as const), colour: INK.test },
          ]}
        />
        <Legend
          items={[
            { colour: INK.test, label: 'forest test error', line: true },
            { colour: INK.truth, label: 'out-of-bag error', line: true },
            { colour: INK.dim, label: 'one full tree', line: true, dashed: true },
          ]}
        />
        <div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Grow a different forest (seed {seed})</ActionButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          200 training points, 600 test points. Trees are grown to purity (depth up to 30) on bootstrap samples of 200 drawn with replacement, which leave out about 37% of the
          points each.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
