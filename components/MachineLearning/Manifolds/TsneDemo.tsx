'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { Tsne } from '@/lib/machine-learning/manifold';
import { mulberry32, randn } from '@/lib/rl/random';
import { Legend, PlaneView } from '../shared/PlaneView';
import { CLASS_HEX, DIGIT_HEX, INK } from '../shared/palette';
import { useTrainer } from '../shared/useTrainer';

/**
 * t-SNE, run live. Three datasets: 300 handwritten digits (64 pixels each); a tight and a ten
 * times wider Gaussian cluster; and structureless Gaussian noise. The last two show what a t-SNE
 * picture does not tell you: cluster sizes, and whether clumps are real.
 */

type Data = 'digits' | 'sizes' | 'noise';
const MAX_ITER = 1000;
const PER_CLASS = 30;
const DIM = 10;

interface Dataset {
  points: ArrayLike<number>[];
  labels: number[];
}

function makeData(kind: Data): Dataset {
  if (kind === 'digits') {
    const picked = Array.from({ length: 10 }, (_, d) => DIGITS.filter((g) => g.label === d).slice(0, PER_CLASS)).flat();
    return { points: picked.map((g) => g.pixels), labels: picked.map((g) => g.label) };
  }
  const rng = mulberry32(kind === 'sizes' ? 11 : 12);
  if (kind === 'sizes') {
    const points = Array.from({ length: 300 }, (_, i) => Array.from({ length: DIM }, (_, c) => (i < 150 ? 1 : 10) * randn(rng) + (c === 0 && i >= 150 ? 60 : 0)));
    return { points, labels: points.map((_, i) => (i < 150 ? 0 : 1)) };
  }
  const points = Array.from({ length: 300 }, () => Array.from({ length: DIM }, () => randn(rng)));
  return { points, labels: points.map(() => 0) };
}

/** Fraction of points whose nearest neighbour (in the given coordinates) has the same label. */
function neighbourAgreement(points: readonly ArrayLike<number>[], labels: readonly number[]): number {
  let same = 0;
  for (let i = 0; i < points.length; i++) {
    let best = -1;
    let bd = Infinity;
    for (let j = 0; j < points.length; j++) {
      if (j === i) continue;
      let d = 0;
      for (let c = 0; c < points[i].length; c++) d += (points[i][c] - points[j][c]) ** 2;
      if (d < bd) [best, bd] = [j, d];
    }
    if (labels[best] === labels[i]) same++;
  }
  return same / points.length;
}

/** The pair of labels most often found as nearest neighbours of each other in 2D, and how often. */
function mostConfused(xs: readonly number[], ys: readonly number[], labels: readonly number[]): { a: number; b: number; count: number } | null {
  const counts = new Map<string, number>();
  for (let i = 0; i < xs.length; i++) {
    let best = -1;
    let bd = Infinity;
    for (let j = 0; j < xs.length; j++) {
      if (j === i) continue;
      const d = (xs[i] - xs[j]) ** 2 + (ys[i] - ys[j]) ** 2;
      if (d < bd) [best, bd] = [j, d];
    }
    if (labels[best] !== labels[i]) {
      const [a, b] = [Math.min(labels[i], labels[best]), Math.max(labels[i], labels[best])];
      counts.set(`${a},${b}`, (counts.get(`${a},${b}`) ?? 0) + 1);
    }
  }
  let top: { a: number; b: number; count: number } | null = null;
  for (const [k, count] of counts) {
    const [a, b] = k.split(',').map(Number);
    if (!top || count > top.count) top = { a, b, count };
  }
  return top;
}

/** Root-mean-square distance of a group of 2D points from their centre. */
function spread(Y: Float64Array, idx: readonly number[]): number {
  const cx = idx.reduce((s, i) => s + Y[2 * i], 0) / idx.length;
  const cy = idx.reduce((s, i) => s + Y[2 * i + 1], 0) / idx.length;
  return Math.sqrt(idx.reduce((s, i) => s + (Y[2 * i] - cx) ** 2 + (Y[2 * i + 1] - cy) ** 2, 0) / idx.length);
}

export function TsneDemo() {
  const [kind, setKind] = useState<Data>('digits');
  const [perplexity, setPerplexity] = useState(30);
  const [running, setRunning] = useState(true);
  const data = useMemo(() => makeData(kind), [kind]);
  const original = useMemo(() => (kind === 'digits' ? neighbourAgreement(data.points, data.labels) : 0), [kind, data]);
  const model = useRef<{ t: Tsne; kl: number; key: string } | null>(null);
  const key = `${kind}-${perplexity}`;
  if (!model.current || model.current.key !== key) model.current = { t: new Tsne(data.points, perplexity, 3), kl: NaN, key };
  const ref = useRef<HTMLDivElement>(null);
  useTrainer(
    ref,
    running,
    () => {
      const m = model.current!;
      if (m.t.iteration >= MAX_ITER) return false;
      m.kl = m.t.step(5);
      return true;
    },
    () => setRunning(false),
    4,
  );
  const { t, kl } = model.current;
  const Y = t.Y;
  const n = t.n;
  const xs = Array.from({ length: n }, (_, i) => Y[2 * i]);
  const ys = Array.from({ length: n }, (_, i) => Y[2 * i + 1]);
  const half = Math.max(1e-3, ...xs.map(Math.abs), ...ys.map(Math.abs)) * 1.08;
  const domain = { x0: -half, x1: half, y0: -half, y1: half };
  const colour = (i: number) => (kind === 'digits' ? DIGIT_HEX[data.labels[i]] : kind === 'sizes' ? CLASS_HEX[data.labels[i]] : INK.model);
  const done = t.iteration >= MAX_ITER;
  const pictureAgreement =
    kind === 'digits' && t.iteration > 0
      ? neighbourAgreement(
          xs.map((x, i) => [x, ys[i]]),
          data.labels,
        )
      : 0;
  const confused = kind === 'digits' && t.iteration >= 150 ? mostConfused(xs, ys, data.labels) : null;
  const ratio =
    kind === 'sizes' && t.iteration > 0
      ? spread(
          Y,
          data.labels.flatMap((l, i) => (l === 1 ? [i] : [])),
        ) /
        spread(
          Y,
          data.labels.flatMap((l, i) => (l === 0 ? [i] : [])),
        )
      : 0;

  let callout: React.ReactNode;
  if (t.iteration < 150)
    callout = (
      <>
        Iteration {t.iteration}. t-SNE starts with every point near the centre. For the first 100 iterations it exaggerates the attraction between neighbours so that groups can
        find each other before they settle.
      </>
    );
  else if (kind === 'digits')
    callout = (
      <>
        Without seeing a label, t-SNE has pulled most digits into groups: for {Math.round(100 * pictureAgreement)}% of points, the nearest point in the picture is the same digit,
        against {Math.round(100 * original)}% for the nearest in the original 64 dimensions.{' '}
        {confused ? `The most frequent mix-up is between ${confused.a}s and ${confused.b}s (${confused.count} points). ` : ''}But the gaps between groups and their positions on the
        page carry little meaning: t-SNE keeps near neighbours near, and promises nothing about far ones.
      </>
    );
  else if (kind === 'sizes')
    callout = (
      <>
        The orange cluster is ten times as spread out as the blue one in the data, yet in the picture it is only {ratio.toFixed(1)} times as wide. t-SNE adapts its notion of
        distance to the local density around each point, so it evens out cluster sizes: the size of a group in a t-SNE picture says almost nothing about its size in the data.
      </>
    );
  else
    callout = (
      <>
        These points are pure noise, drawn from a single round Gaussian in {DIM} dimensions; there are no groups to find.{' '}
        {perplexity <= 5
          ? 'Yet at perplexity 5 the picture breaks into small clumps and strands: with so few neighbours, t-SNE builds local structure out of random fluctuations.'
          : 'Any clumps here are chance. Try perplexity 5, where t-SNE builds visible structure out of random fluctuations.'}{' '}
        Before trusting a cluster, check it across perplexities and against the raw data.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <PlaneView
          domain={domain}
          axes={false}
          maxSize={420}
          label={`t-SNE layout of ${n} points after ${t.iteration} iterations`}
          points={xs.map((x, i) => ({ x, y: ys[i], fill: colour(i), r: 3 }))}
        />
        {kind === 'digits' && <Legend items={DIGIT_HEX.map((c, d) => ({ colour: c, label: String(d) }))} />}
        {kind === 'sizes' && (
          <Legend
            items={[
              { colour: CLASS_HEX[0], label: 'tight cluster (spread 1)' },
              { colour: CLASS_HEX[1], label: 'wide cluster (spread 10)' },
            ]}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup<Data>
          aria-label="Dataset"
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            setRunning(true);
          }}
          options={[
            { value: 'digits', label: 'Digits' },
            { value: 'sizes', label: 'Two cluster sizes' },
            { value: 'noise', label: 'Pure noise' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Perplexity</span>
          <OptionGroup<number>
            aria-label="Perplexity"
            value={perplexity}
            onValueChange={(v) => {
              setPerplexity(v);
              setRunning(true);
            }}
            options={[5, 30, 100].map((v) => ({ value: v, label: String(v) }))}
          />
          <ActionButton primary onClick={() => (done ? ((model.current = null), setRunning(true)) : setRunning((r) => !r))}>
            {done ? 'Run again' : running ? 'Pause' : 'Run'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(t.iteration)} label={`iterations of ${MAX_ITER}`} />
          <DemoStat value={Number.isFinite(kl) ? kl.toFixed(2) : '–'} label="KL(P‖Q) in nats" />
          {kind === 'digits' ? (
            <DemoStat value={t.iteration > 0 ? `${Math.round(100 * pictureAgreement)}%` : '–'} label="nearest point is the same digit" />
          ) : kind === 'sizes' ? (
            <DemoStat value={t.iteration > 0 ? `${ratio.toFixed(1)}×` : '–'} label="wide / tight, in the picture (data: 10×)" />
          ) : (
            <DemoStat value={String(perplexity)} label="effective neighbours per point" />
          )}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          t-SNE (van der Maaten and Hinton, 2008), exact version with early exaggeration. Perplexity sets roughly how many neighbours each point pays attention to. Digits: 30 of
          each from the UCI Optical Recognition of Handwritten Digits dataset (CC BY 4.0). The other datasets are generated with fixed seeds in {DIM} dimensions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
