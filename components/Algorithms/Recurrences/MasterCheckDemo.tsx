'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { masterTheorem, solveExactly, type DivideConquer } from '@/lib/algorithms/core/recurrence';
import { makeArray } from '@/lib/algorithms/core/random';
import { runSort } from '@/lib/algorithms/core/sorting';
import { binarySearch } from '@/lib/algorithms/core/search';
import { karatsuba, schoolbook, toDigits } from '@/lib/algorithms/core/multiply';
import { CountChart } from '../shared/CountChart';
import { INK } from '../shared/palette';

type Algo = 'merge' | 'binary' | 'karatsuba' | 'schoolbook';
const ALGOS: { value: Algo; label: string; rec: DivideConquer; what: string; sizes: number[] }[] = [
  { value: 'binary', label: 'Binary search', rec: { a: 1, b: 2, d: 0 }, what: 'probes (worst case)', sizes: [2, 8, 32, 128, 512, 2048, 8192, 32768, 131072, 524288] },
  { value: 'merge', label: 'Merge sort', rec: { a: 2, b: 2, d: 1 }, what: 'comparisons (random input)', sizes: [8, 32, 128, 512, 2048, 8192, 32768, 131072] },
  { value: 'karatsuba', label: 'Karatsuba', rec: { a: 3, b: 2, d: 0 }, what: 'digit multiplications', sizes: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024] },
  { value: 'schoolbook', label: 'Schoolbook multiplication', rec: { a: 4, b: 2, d: 0 }, what: 'digit multiplications', sizes: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024] },
];

function measure(algo: Algo, n: number): number {
  switch (algo) {
    case 'binary': {
      const a = Array.from({ length: n }, (_, i) => 2 * i);
      return binarySearch(a, 2 * n + 1).probes.length;
    }
    case 'merge':
      return runSort('merge', makeArray(n, 'random', 5)).comparisons;
    case 'karatsuba': {
      const x = toDigits('7'.repeat(n));
      return karatsuba(x, x).multiplications;
    }
    case 'schoolbook': {
      const x = toDigits('7'.repeat(n));
      return schoolbook(x, x).multiplications;
    }
  }
}

/**
 * The master theorem checked against real programs: measured counts, the exact recurrence and the
 * predicted growth on one chart, and the ratio measured ÷ prediction, which should settle to a
 * constant as n grows.
 */
export function MasterCheckDemo() {
  const [algo, setAlgo] = useState<Algo>('karatsuba');
  const spec = ALGOS.find((x) => x.value === algo)!;
  const verdict = masterTheorem(spec.rec);
  const rows = useMemo(() => spec.sizes.map((n) => ({ n, measured: measure(algo, n), exact: solveExactly(spec.rec, n), predicted: verdict.predict(n) })), [algo, spec, verdict]);
  const last = rows[rows.length - 1];
  const scale = last.measured / last.predicted;
  const series = [
    { label: `measured ${spec.what}`, colour: INK.data, dotsOnly: true, points: rows.map((r) => [r.n, Math.max(1, r.measured)] as [number, number]) },
    { label: `recurrence T(n) = ${spec.rec.a}T(n/${spec.rec.b}) + ${spec.rec.d === 0 ? '1' : spec.rec.d === 1 ? 'n' : `n^${spec.rec.d}`}`, colour: INK.item, points: rows.map((r) => [r.n, r.exact] as [number, number]) },
    { label: `prediction ∝ ${verdict.growth}`, colour: INK.theory, dashed: true, points: rows.map((r) => [r.n, Math.max(1e-9, scale * r.predicted)] as [number, number]) },
  ];
  const ratios = rows.map((r) => r.measured / r.predicted);
  const drift = ratios.length > 2 ? ratios[ratios.length - 1] / ratios[ratios.length - 3] : 1;
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} xLabel="input size n" yLabel={spec.what} label={`${spec.label}: measured counts against the master theorem`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Algorithm" options={ALGOS.map(({ value, label }) => ({ value, label }))} value={algo} onValueChange={setAlgo} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`Θ(${verdict.growth})`} label={`a = ${spec.rec.a}, b = ${spec.rec.b}, d = ${spec.rec.d}`} tone="emerald" />
          <DemoStat value={ratios[ratios.length - 1].toFixed(3)} label={`measured ÷ ${verdict.growth} at n = ${last.n.toLocaleString('en-GB')}`} />
          <DemoStat value={drift.toFixed(3)} label="change in that ratio over the last two doublings" />
        </div>
        <DemoCallout>
          {algo === 'karatsuba'
            ? `Three half-size products per level and no digit products when combining: T(n) = 3T(n/2), so the multiplications are exactly 3^(log₂ n) = n^1.585. At ${last.n} digits that is ${last.measured.toLocaleString('en-GB')} instead of the schoolbook ${(last.n * last.n).toLocaleString('en-GB')}.`
            : algo === 'schoolbook'
              ? `Splitting each number in half and making all four half-size products is no better than the schoolbook method: 4^(log₂ n) = n². Karatsuba’s saving of one product per level is what changes the exponent.`
              : algo === 'merge'
                ? `Merge sort is the balanced case, d = log₂ 2 = 1, so the prediction is n log n. The measured comparisons sit just under the recurrence (which charges a full n per merge), and their ratio to n log₂ n settles near ${ratios[ratios.length - 1].toFixed(2)}.`
                : `One half-size subproblem and constant work: the balanced case with d = 0, giving log n. Doubling n adds exactly one probe.`}
        </DemoCallout>
        <DemoNote>The measured dots come from running the library’s instrumented code. The dashed prediction is scaled to meet the last dot, since the theorem says nothing about constants.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
