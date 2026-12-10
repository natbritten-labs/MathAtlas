'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import {
  type Pair,
  type PairRule,
  type SetKind,
  type SumDifferenceStats,
  MAX_ARITH_SIZE,
  MIN_ARITH_SIZE,
  baseSet,
  pairsByRule,
  sumDifferenceStats,
  sumsAlong,
  togglePair,
} from '@/lib/kakeya/arithmetic';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * Sums and differences along a graph. Points of A on the bottom line, points of B on the top line,
 * a line for each chosen pair: the middle slice is (A +_G B)/2 and the directions are A −_G B.
 * Click the grid to add or remove pairs.
 */

const SET_KINDS: { value: SetKind; label: string }[] = [
  { value: 'progression', label: 'A = B = {0, …, n − 1}' },
  { value: 'random', label: 'Random n-element sets' },
];

const RULES: { value: PairRule; label: string }[] = [
  { value: 'all', label: 'All pairs' },
  { value: 'one-sum', label: 'One sum (a bush)' },
  { value: 'one-difference', label: 'One difference' },
  { value: 'random-half', label: 'Random half' },
  { value: 'popular-sums', label: 'n most popular sums' },
];

export function SumsDifferences() {
  const [kind, setKind] = useState<SetKind>('progression');
  const [rule, setRule] = useState<PairRule>('popular-sums');
  const [n, setN] = useState(10);
  const [seed, setSeed] = useState(1);
  const [custom, setCustom] = useState<Pair[] | null>(null);
  const A = useMemo(() => baseSet(kind, n, seed), [kind, n, seed]);
  const ruled = useMemo(() => pairsByRule(A, rule, seed), [A, rule, seed]);
  const G = custom ?? ruled;
  const stats = useMemo(() => sumDifferenceStats({ A, B: A, G }), [A, G]);
  const sums = useMemo(() => sumsAlong(G), [G]);
  const inG = useMemo(() => new Set(G.map(([a, b]) => `${a},${b}`)), [G]);

  const reset = () => setCustom(null);

  const refLines = useCanvas(
    (ctx, width, height) => {
      const lo = A[0];
      const hi = Math.max(A[A.length - 1], lo + 1);
      const padX = 28;
      const X = (v: number) => padX + ((v - lo) / (hi - lo)) * (width - 2 * padX);
      const Y = (t: number) => height - 26 - t * (height - 52);
      for (const t of [0, 0.5, 1]) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(padX - 10, Y(t));
        ctx.lineTo(width - padX + 10, Y(t));
        ctx.stroke();
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, Math.min(0.8, 12 / Math.max(1, G.length)));
      ctx.strokeStyle = INK.needle;
      ctx.lineWidth = 1.2;
      for (const [a, b] of G) {
        ctx.beginPath();
        ctx.moveTo(X(a), Y(0));
        ctx.lineTo(X(b), Y(1));
        ctx.stroke();
      }
      ctx.restore();
      for (const a of A) {
        disc(ctx, X(a), Y(0), 3.5, INK.area);
        disc(ctx, X(a), Y(1), 3.5, INK.area);
      }
      for (const s of sums) disc(ctx, X(s / 2), Y(0.5), 3.5, INK.tube);
      label(ctx, 'A', 8, Y(0), INK.area);
      label(ctx, 'B', 8, Y(1), INK.area);
      label(ctx, '½(A +_G B)', width - 8, Y(0.5) - 12, INK.tube, 'right');
    },
    [A, G, sums]
  );

  const size = A.length;
  const refGrid = useCanvas(
    (ctx, width, height) => {
      const cell = Math.max(4, Math.min((width - 24) / size, (height - 24) / size));
      const ox = (width - cell * size) / 2;
      const oy = (height - cell * size) / 2;
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const on = inG.has(`${A[i]},${A[j]}`);
          ctx.fillStyle = on ? INK.accent : 'rgba(148, 163, 184, 0.10)';
          ctx.fillRect(ox + j * cell + 0.5, oy + (size - 1 - i) * cell + 0.5, cell - 1, cell - 1);
        }
      }
      label(ctx, 'b ∈ B →', ox, oy + size * cell + 10, INK.dim);
      label(ctx, 'a ∈ A ↑', 4, oy - 8, INK.dim);
    },
    [A, inG, size]
  );

  const onGridClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const width = el.clientWidth;
    const height = el.clientHeight;
    const cell = Math.max(4, Math.min((width - 24) / size, (height - 24) / size));
    const ox = (width - cell * size) / 2;
    const oy = (height - cell * size) / 2;
    const j = Math.floor((px - ox) / cell);
    const i = size - 1 - Math.floor((py - oy) / cell);
    if (i < 0 || j < 0 || i >= size || j >= size) return;
    setCustom(togglePair(G, [A[i], A[j]]));
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <canvas
            ref={refLines}
            className="h-[260px] w-full rounded"
            role="img"
            aria-label="Three slices: points of A at height 0 and of B at height 1 in sky blue, a fuchsia line for each chosen pair, and their midpoints at height one half in amber"
          />
          <canvas
            ref={refGrid}
            onClick={onGridClick}
            className="h-[260px] w-full cursor-pointer rounded"
            role="img"
            aria-label="Grid of all pairs (a, b); chosen pairs are fuchsia. Click a cell to add or remove that pair."
          />
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={grouped(stats.sizeA)} label="|A| = |B|" tone="cyan" />
          <DemoStat value={grouped(stats.pairs)} label="pairs |G| (lines)" tone="fuchsia" />
          <DemoStat value={grouped(stats.sums)} label="|A +_G B|: middle slice" tone="amber" />
          <DemoStat value={grouped(stats.differences)} label="|A −_G B|: directions" tone="emerald" />
          <DemoStat value={grouped(stats.N)} label="N = largest slice" />
          <DemoStat value={Number.isFinite(stats.exponent) ? fixed(stats.exponent, 2) : '–'} label="log|A −_G B| / log N" tone="violet" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          options={SET_KINDS}
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            reset();
          }}
          aria-label="The sets A and B"
        />
        <OptionGroup
          options={RULES}
          value={rule}
          onValueChange={(v) => {
            setRule(v);
            reset();
          }}
          aria-label="Which pairs to join"
        />
        <LabeledSlider
          label="n"
          min={MIN_ARITH_SIZE}
          max={MAX_ARITH_SIZE}
          value={n}
          onValueChange={(v) => {
            setN(v);
            reset();
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              reset();
            }}
            disabled={kind !== 'random' && rule !== 'random-half'}
          >
            Resample
          </ActionButton>
          <ActionButton onClick={reset} disabled={!custom}>
            Undo my edits
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.area}>A and B</Key>
          <Key colour={INK.needle}>a line for each pair in G</Key>
          <Key colour={INK.tube}>midpoints (a + b)/2</Key>
        </Legend>
        <SumsCallout rule={custom ? null : rule} kind={kind} stats={stats} />
        <DemoNote>
          The line through (a, 0) and (b, 1) has direction b − a and crosses height 1/2 at (a + b)/2, so lines in distinct directions are pairs with distinct
          differences. Everything is counted exactly; the popular-sums rule keeps every pair whose sum is among the n most frequent, so the middle slice has at most n
          points.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SumsCallout({ rule, kind, stats }: { rule: PairRule | null; kind: SetKind; stats: SumDifferenceStats }) {
  if (stats.pairs === 0) return <DemoCallout>No pairs chosen. Click cells in the grid to add lines.</DemoCallout>;
  if (rule === 'one-sum') {
    return (
      <DemoCallout tone="amber">
        {kind === 'progression'
          ? `Every line passes through one midpoint: a bush. The middle slice has a single point, and the ${grouped(stats.differences)} directions are all different. But the bottom and top slices are as large as the number of lines, so this does not make all three slices small.`
          : `For random sets, pairing the i-th smallest with the i-th largest no longer gives a single sum: ${grouped(stats.sums)} midpoints for ${grouped(stats.pairs)} lines.`}
      </DemoCallout>
    );
  }
  if (rule === 'one-difference') {
    return (
      <DemoCallout>
        Every line has the same direction: they are parallel, and nothing is gained. A Kakeya set needs many directions, that is, many differences.
      </DemoCallout>
    );
  }
  if (rule === 'popular-sums') {
    return (
      <DemoCallout tone="violet">
        All three slices have at most N = {grouped(stats.N)} points, and the lines point in {grouped(stats.differences)} directions, N to the power{' '}
        {fixed(stats.exponent, 2)}.{' '}
        {kind === 'progression'
          ? 'For a progression the differences cannot exceed 2n − 1, so the exponent stays near 1.'
          : 'Random sets have almost no repeated sums, so few pairs survive and the exponent stays low.'}{' '}
        A Kakeya set would need an exponent near 2. Bourgain showed in 1999 that the exponent is at most 2 − c for an absolute c &gt; 0, whatever the sets, and
        turned that into a dimension bound.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      {grouped(stats.pairs)} lines in {grouped(stats.differences)} directions, with a middle slice of {grouped(stats.sums)} points. The exponent log|A −_G B| /
      log N is {fixed(stats.exponent, 2)}. Try the n most popular sums, which squeezes the middle slice down to n points, or click cells to build your own graph.
    </DemoCallout>
  );
}
