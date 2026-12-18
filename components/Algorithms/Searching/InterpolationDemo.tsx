'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { binarySearch, interpolationSearch, sortedKeys } from '@/lib/algorithms/core/search';
import { seededRng } from '@/lib/algorithms/core/random';
import { CountChart } from '../shared/CountChart';
import { INK } from '../shared/palette';

type Kind = 'uniform' | 'squares' | 'exponential';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'uniform', label: 'Evenly spread' },
  { value: 'squares', label: 'Bunched low' },
  { value: 'exponential', label: 'Exponential' },
];
const SIZES = [64, 256, 1024, 4096, 16384, 65536, 262144];
const TRIALS = 150;

/**
 * Interpolation search against binary search, measured. For each list size, 150 random keys from
 * the list are searched for by both methods and the probes averaged. On evenly spread keys
 * interpolation needs about log₂ log₂ n probes; on badly skewed keys it can need far more.
 */
export function InterpolationDemo() {
  const [kind, setKind] = useState<Kind>('uniform');
  const rows = useMemo(() => {
    const rng = seededRng(17);
    return SIZES.map((n) => {
      const keys = sortedKeys(n, kind, rng);
      let bin = 0;
      let interp = 0;
      let worst = 0;
      for (let t = 0; t < TRIALS; t++) {
        const target = keys[Math.floor(rng() * n)];
        bin += binarySearch(keys, target).probes.length;
        const p = interpolationSearch(keys, target).probes.length;
        interp += p;
        worst = Math.max(worst, p);
      }
      return { n, bin: bin / TRIALS, interp: interp / TRIALS, worst };
    });
  }, [kind]);
  const last = rows[rows.length - 1];
  const series = [
    { label: 'binary search (measured)', colour: INK.item, points: rows.map((r) => [r.n, r.bin] as [number, number]) },
    { label: 'interpolation search (measured)', colour: INK.data, points: rows.map((r) => [r.n, r.interp] as [number, number]) },
    { label: 'log₂ log₂ n', colour: INK.theory, dashed: true, points: rows.map((r) => [r.n, Math.log2(Math.log2(r.n))] as [number, number]) },
  ];
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} xLabel="list size n" yLabel="average probes per search (log scale)" label="Average probes for binary and interpolation search" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="How the keys are spread" options={KINDS} value={kind} onValueChange={setKind} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={last.bin.toFixed(1)} label={`binary, n = ${last.n.toLocaleString('en-GB')}`} />
          <DemoStat value={last.interp.toFixed(1)} label="interpolation, average" />
          <DemoStat value={last.worst} label="interpolation, worst seen" alarming={last.worst > 2 * last.bin} />
        </div>
        <DemoCallout>
          {kind === 'uniform'
            ? `On evenly spread keys the first guess lands close, and each guess squares the precision. Interpolation search averages ${last.interp.toFixed(1)} probes against binary search’s ${last.bin.toFixed(1)}, close to log₂ log₂ n.`
            : kind === 'squares'
              ? `The keys bunch towards the low end, so straight-line guesses land too far left and creep up one small step at a time. Interpolation now averages ${last.interp.toFixed(1)} probes, worse than binary search’s ${last.bin.toFixed(1)}, and its worst search took ${last.worst}.`
              : `Exponentially spread keys break the straight-line guess completely: the huge keys at the top drag every estimate far too low, so the range shrinks by only a few items per probe. Average ${Math.round(last.interp).toLocaleString('en-GB')} probes, close to a linear scan, against binary search’s steady ${last.bin.toFixed(1)}.`}
        </DemoCallout>
        <DemoNote>Every point is measured: 150 searches for keys drawn from the list. Binary search does not care how the keys are spread; interpolation search depends on it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
