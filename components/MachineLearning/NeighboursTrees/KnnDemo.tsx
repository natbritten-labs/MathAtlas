'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeDataset, VIEW, type LabeledPoint } from '@/lib/machine-learning/datasets';
import { knnLeaveOneOutError, knnPredict, type Metric } from '@/lib/machine-learning/neighbours';
import { PlaneView, Legend, shade } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { CLASS_HEX, CLASS_RGB, INK } from '../shared/palette';

/**
 * k nearest neighbours on a fixed training set. The shading is the k-NN prediction everywhere; the
 * yellow query point shows the k neighbours that vote for it. The chart sweeps k and scores each
 * value three ways: on the training points themselves, by leave-one-out, and on fresh test points.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
const MAX_K = 51;
type Kind = 'moons' | 'spirals' | 'three';

function data(kind: Kind, seed: number): LabeledPoint[] {
  if (kind === 'three') return makeDataset('blobs', 150, 0.15, seed, 3);
  return makeDataset(kind, 150, kind === 'moons' ? 0.25 : 0.12, seed);
}

const errorOf = (pts: readonly LabeledPoint[], f: (x: number, y: number) => number) => pts.filter((p) => f(p.x, p.y) !== p.label).length / Math.max(1, pts.length);

export function KnnDemo() {
  const [kind, setKind] = useState<Kind>('moons');
  const [k, setK] = useState(1);
  const [metric, setMetric] = useState<Metric>('euclidean');
  const [query, setQuery] = useState({ x: 0.4, y: 0.2 });
  const train = useMemo(() => data(kind, 11), [kind]);
  const test = useMemo(() => data(kind, 12).concat(data(kind, 13)), [kind]);
  const classes = kind === 'three' ? 3 : 2;

  const sweep = useMemo(() => {
    const rows: { k: number; train: number; loo: number; test: number }[] = [];
    for (let kk = 1; kk <= MAX_K; kk += kk < 15 ? 1 : 2) {
      rows.push({
        k: kk,
        train: errorOf(train, (x, y) => knnPredict(train, x, y, kk, metric)),
        loo: knnLeaveOneOutError(train, kk, metric),
        test: errorOf(test, (x, y) => knnPredict(train, x, y, kk, metric)),
      });
    }
    return rows;
  }, [train, test, metric]);
  const row = sweep.reduce((b, r) => (Math.abs(r.k - k) < Math.abs(b.k - k) ? r : b), sweep[0]);
  const bestLoo = sweep.reduce((b, r) => (r.loo < b.loo ? r : b), sweep[0]);

  const heat = useMemo(() => (x: number, y: number) => shade(CLASS_RGB[knnPredict(train, x, y, k, metric)], 0.3), [train, k, metric]);
  const neighbours = useMemo(() => {
    const d = (p: LabeledPoint) => (metric === 'euclidean' ? Math.hypot(p.x - query.x, p.y - query.y) : Math.abs(p.x - query.x) + Math.abs(p.y - query.y));
    return [...train].sort((a, b) => d(a) - d(b)).slice(0, k);
  }, [train, query, k, metric]);
  const votes = new Array(classes).fill(0);
  for (const p of neighbours) votes[p.label]++;
  const predicted = knnPredict(train, query.x, query.y, k, metric);
  const radius = neighbours.length ? Math.max(...neighbours.map((p) => (metric === 'euclidean' ? Math.hypot(p.x - query.x, p.y - query.y) : Math.abs(p.x - query.x) + Math.abs(p.y - query.y)))) : 0;

  const move = (dx: number, dy: number) => setQuery((q) => ({ x: Math.max(-VIEW, Math.min(VIEW, q.x + dx)), y: Math.max(-VIEW, Math.min(VIEW, q.y + dy)) }));
  const onKey = (e: React.KeyboardEvent) => {
    const step = 0.1;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    move(m[0], m[1]);
  };

  const pct = (v: number) => `${(100 * v).toFixed(1)}%`;
  let callout: React.ReactNode;
  if (row.k === 1)
    callout = (
      <>
        With k = 1 every training point is its own nearest neighbour, so the training error is {pct(row.train)}, and it tells you nothing. The islands of colour around stray
        points are memorised noise: on fresh points the error is {pct(row.test)}. Leave-one-out ({pct(row.loo)}) sees this without any fresh data.
      </>
    );
  else if (row.k >= 31)
    callout = (
      <>
        At k = {row.k} each vote averages over a large neighbourhood, and the boundary is smoothed until it cuts through the curved parts of the classes: test error{' '}
        {pct(row.test)}, against {pct(bestLoo.test)} at k = {bestLoo.k}, the value leave-one-out picks.
      </>
    );
  else
    callout = (
      <>
        k = {row.k}: test error {pct(row.test)}, leave-one-out {pct(row.loo)}. Leave-one-out is lowest at k = {bestLoo.k}, and it picks that value using only the training
        points. The query point&apos;s {k} neighbours vote {votes.join(' to ')}, so it is labelled with the {['blue', 'orange', 'violet'][predicted]} class.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <div tabIndex={0} onKeyDown={onKey} data-keyboard-scope="" aria-label="k-NN plane: arrow keys move the query point" className="rounded outline-none focus-visible:ring-2 focus-visible:ring-yellow-300">
          <PlaneView
            domain={DOMAIN}
            label="Training points with the k nearest neighbour prediction shaded, and a query point joined to its neighbours"
            heat={heat}
            heatVersion={`${kind}-${k}-${metric}`}
            heatCells={56}
            points={train.map((p) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], r: 3.5 }))}
            onTap={(x, y) => setQuery({ x, y })}
          >
            {({ sx, sy }) => (
              <g>
                {metric === 'euclidean' ? (
                  <circle cx={sx(query.x)} cy={sy(query.y)} r={sx(query.x + radius) - sx(query.x)} fill="none" stroke={INK.pick} strokeOpacity={0.5} strokeDasharray="3 4" />
                ) : (
                  <polygon
                    points={[
                      [query.x + radius, query.y],
                      [query.x, query.y + radius],
                      [query.x - radius, query.y],
                      [query.x, query.y - radius],
                    ]
                      .map(([x, y]) => `${sx(x)},${sy(y)}`)
                      .join(' ')}
                    fill="none"
                    stroke={INK.pick}
                    strokeOpacity={0.5}
                    strokeDasharray="3 4"
                  />
                )}
                {neighbours.map((p, i) => (
                  <line key={i} x1={sx(query.x)} y1={sy(query.y)} x2={sx(p.x)} y2={sy(p.y)} stroke={INK.pick} strokeOpacity={0.55} />
                ))}
                <rect x={sx(query.x) - 6} y={sy(query.y) - 6} width={12} height={12} fill={CLASS_HEX[predicted]} stroke={INK.pick} strokeWidth={2.5} />
              </g>
            )}
          </PlaneView>
        </div>
        <Legend
          items={[
            ...CLASS_HEX.slice(0, classes).map((c, i) => ({ colour: c, label: `class ${i}` })),
            { colour: INK.pick, label: k === 1 ? 'query and its nearest neighbour' : `query and its ${k} nearest neighbours`, line: true },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Kind>
          aria-label="Dataset"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'moons', label: 'Moons' },
            { value: 'spirals', label: 'Spirals' },
            { value: 'three', label: 'Three clouds' },
          ]}
        />
        <OptionGroup<Metric>
          aria-label="Distance"
          value={metric}
          onValueChange={setMetric}
          options={[
            { value: 'euclidean', label: 'Straight-line distance' },
            { value: 'manhattan', label: 'City-block distance' },
          ]}
        />
        <LabeledSlider label="Neighbours k" value={k} displayValue={String(k)} min={1} max={MAX_K} step={1} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(row.train)} label="training error" />
          <DemoStat value={pct(row.loo)} label="leave-one-out error" />
          <DemoStat value={pct(row.test)} label={`error on ${test.length} fresh points`} />
        </div>
        <LineChart
          label="Training, leave-one-out and test error against k"
          xLabel="k"
          yLabel="error"
          xDomain={[1, MAX_K]}
          yDomain={[0, Math.max(0.2, ...sweep.map((r) => r.test)) * 1.1]}
          vLines={[{ x: k, colour: INK.pick }]}
          formatY={(v) => `${Math.round(v * 100)}%`}
          series={[
            { points: sweep.map((r) => [r.k, r.train] as const), colour: INK.model },
            { points: sweep.map((r) => [r.k, r.loo] as const), colour: INK.truth, dashed: true },
            { points: sweep.map((r) => [r.k, r.test] as const), colour: INK.test },
          ]}
        />
        <Legend
          items={[
            { colour: INK.model, label: 'training error', line: true },
            { colour: INK.truth, label: 'leave-one-out', line: true, dashed: true },
            { colour: INK.test, label: 'fresh test points', line: true },
          ]}
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap the plane, or focus it and use the arrow keys, to move the query point. 150 training points; ties in the vote go to the class of the nearest tied neighbour.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
