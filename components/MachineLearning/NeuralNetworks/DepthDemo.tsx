'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { leastSquares } from '@/lib/machine-learning/linalg';
import { Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Why depth helps (Telgarsky, 2016). The tent map t(x) = 2·ReLU(x) − 4·ReLU(x − ½) folds [0, 1]
 * onto itself using two ReLU units. Stacking it k times, a network with k layers of 2 units, gives a
 * sawtooth with 2^k linear pieces. A network with one hidden layer and the same 2k units has at
 * most 2k + 1 pieces; the best such fit is shown for comparison.
 */

const N = 4096;
const GRID = Array.from({ length: N + 1 }, (_, i) => i / N);
const relu = (z: number) => Math.max(0, z);
const tent = (x: number) => 2 * relu(x) - 4 * relu(x - 0.5);

/** Number of linear pieces of a function sampled on GRID (exact when its kinks are on the grid). */
function pieces(v: readonly number[]): number {
  let count = 1;
  let prev = (v[1] - v[0]) * N;
  for (let i = 1; i < N; i++) {
    const s = (v[i + 1] - v[i]) * N;
    if (Math.abs(s - prev) > 1e-6) count++;
    prev = s;
  }
  return count;
}

export function DepthDemo() {
  const [depth, setDepth] = useState(3);
  const deep = useMemo(
    () =>
      GRID.map((x) => {
        let v = x;
        for (let k = 0; k < depth; k++) v = tent(v);
        return v;
      }),
    [depth],
  );
  const units = 2 * depth;
  // One hidden layer of `units` ReLUs with evenly spaced kinks; output weights by least squares.
  const shallow = useMemo(() => {
    const knots = Array.from({ length: units }, (_, i) => (i + 0.5) / units);
    const rows = GRID.filter((_, i) => i % 4 === 0).map((x) => [1, x, ...knots.slice(1).map((k) => relu(x - k))]);
    const targets = GRID.filter((_, i) => i % 4 === 0).map((x, i) => deep[i * 4]);
    const w = leastSquares(rows, targets) ?? new Array(rows[0].length).fill(0);
    return {
      values: GRID.map((x) => w[0] + w[1] * x + knots.slice(1).reduce((s, k, j) => s + w[j + 2] * relu(x - k), 0)),
      // Each hinge with a nonzero weight adds one piece.
      pieces: 1 + w.slice(2).filter((v) => Math.abs(v) > 1e-9).length,
    };
  }, [deep, units]);
  const mse = shallow.values.reduce((s, v, i) => s + (v - deep[i]) ** 2, 0) / GRID.length;
  const mean = deep.reduce((a, b) => a + b, 0) / deep.length;
  const flatMse = deep.reduce((s, v) => s + (v - mean) ** 2, 0) / deep.length;
  const deepPieces = pieces(deep);
  const shallowPieces = shallow.pieces;
  const every = Math.max(1, Math.floor(N / 2048));
  const sample = (v: readonly number[]) => GRID.flatMap((x, i) => (i % every === 0 ? [[x, v[i]] as const] : []));

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="The k-fold composed tent map computed by a deep network, and the best one-hidden-layer fit with the same number of units"
          xLabel="input x"
          yLabel="output"
          xDomain={[0, 1]}
          yDomain={[-0.1, 1.1]}
          height={(w) => Math.min(280, Math.max(200, w * 0.55))}
          series={[
            { points: sample(shallow.values), colour: INK.test, width: 2 },
            { points: sample(deep), colour: INK.model, width: 1.5 },
          ]}
        />
        <Legend
          items={[
            { colour: INK.model, label: `deep: ${depth} layer${depth === 1 ? '' : 's'} of 2 units`, line: true },
            { colour: INK.test, label: `shallow: 1 layer of ${units} units, best fit`, line: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Depth k (layers of 2 ReLU units)" value={depth} displayValue={String(depth)} min={1} max={8} step={1} onValueChange={(v) => setDepth(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={deepPieces.toLocaleString('en-US')} label="linear pieces, deep" />
          <DemoStat value={String(shallowPieces)} label="linear pieces, shallow" />
          <DemoStat value={mse.toFixed(4)} label="shallow fit's mean squared error" />
        </div>
        <DemoCallout>
          {depth === 1 ? (
            <>One layer of two units makes a single tent, and a shallow network with the same two units can match it. Add layers.</>
          ) : (
            <>
              {units} units arranged in {depth} layers make {deepPieces.toLocaleString('en-US')} linear pieces: each layer folds the interval in half again, doubling the teeth. The
              same {units} units side by side in one layer can make at most {units + 1} pieces, and the best they can do leaves a mean squared error of {mse.toFixed(3)}, against {flatMse.toFixed(3)}{' '}
              for the best flat line. Matching the sawtooth with one layer would take {(2 ** depth - 1).toLocaleString('en-US')}{' '}
              units.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Tent map t(x) = 2·ReLU(x) − 4·ReLU(x − ½); the deep network computes t(t(⋯t(x))). The shallow fit places its kinks evenly and chooses its output weights by least squares.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
