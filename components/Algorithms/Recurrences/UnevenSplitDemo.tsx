'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { unevenSplit } from '@/lib/algorithms/core/recurrence';
import { CountChart } from '../shared/CountChart';
import { INK } from '../shared/palette';

const SIZES = [16, 64, 256, 1024, 4096, 16384, 65536];
const H = (a: number) => (a <= 0 || a >= 1 ? 0 : -a * Math.log2(a) - (1 - a) * Math.log2(1 - a));

/**
 * Quicksort's cost when every pivot lands a fixed fraction α of the way along:
 * T(n) = T(αn) + T((1 − α)n) + n − 1. Any fixed α > 0 still gives Θ(n log n), with constant
 * 1/H(α), where H is the binary entropy; only α → 0 (the always-extreme pivot) gives n².
 */
export function UnevenSplitDemo() {
  const [pct, setPct] = useState(10);
  const alpha = pct / 100;
  const rows = useMemo(() => SIZES.map((n) => ({ n, t: unevenSplit(alpha, n), half: unevenSplit(0.5, n) })), [alpha]);
  const last = rows[rows.length - 1];
  const constant = last.t / (last.n * Math.log2(last.n));
  const predicted = H(alpha) > 0 ? 1 / H(alpha) : Infinity;
  const series = [
    { label: `split ${pct}% / ${100 - pct}%`, colour: INK.moving, points: rows.map((r) => [r.n, Math.max(1, r.t)] as [number, number]) },
    { label: 'split 50% / 50%', colour: INK.item, points: rows.map((r) => [r.n, Math.max(1, r.half)] as [number, number]) },
    { label: 'n²/2', colour: INK.faint, dashed: true, points: rows.map((r) => [r.n, (r.n * r.n) / 2] as [number, number]) },
  ];
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} xLabel="number of values n" yLabel="comparisons" label="Quicksort comparisons with a fixed split fraction" />
      </div>
      <DemoControls>
        <LabeledSlider label="Pivot lands this far along (α)" value={pct} min={0} max={50} displayValue={`${pct}%`} onValueChange={setPct} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={last.t.toLocaleString('en-GB')} label={`comparisons at n = ${last.n.toLocaleString('en-GB')}`} />
          <DemoStat value={constant.toFixed(2)} label="÷ n log₂ n" />
          <DemoStat value={Number.isFinite(predicted) ? predicted.toFixed(2) : '∞'} label="predicted constant 1/H(α)" />
        </div>
        <DemoCallout>
          {pct === 0
            ? `α = 0: every pivot is the smallest value, each partition removes one value, and the cost is n(n − 1)/2 = ${last.t.toLocaleString('en-GB')}. This is quicksort with a first-element pivot on sorted input.`
            : pct === 50
              ? 'Perfect halves: the merge sort recurrence, about n log₂ n comparisons.'
              : `Even a lopsided ${pct}% / ${100 - pct}% split at every level gives n log n, just with a bigger constant: about ${predicted.toFixed(2)} n log₂ n. The tree is deeper (log base 1/(1 − α) instead of 2) but every level still costs at most n.`}
        </DemoCallout>
        <DemoNote>Computed exactly from the recurrence for every size up to n. H(α) = −α log₂ α − (1 − α) log₂(1 − α).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
