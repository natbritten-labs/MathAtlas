'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { INPUT_SHAPES, makeArray, type InputShape } from '@/lib/algorithms/core/random';
import { runSort, type SortOptions, type SortAlgorithm } from '@/lib/algorithms/core/sorting';
import { CountChart } from '../shared/CountChart';
import { INK, seriesColour } from '../shared/palette';

const CONTENDERS: { label: string; alg: SortAlgorithm; options?: SortOptions; maxN: number }[] = [
  { label: 'Insertion sort', alg: 'insertion', maxN: 4096 },
  { label: 'Merge sort', alg: 'merge', maxN: 65536 },
  { label: 'Quicksort, first pivot', alg: 'quick', options: { pivot: 'first' }, maxN: 8192 },
  { label: 'Quicksort, median of 3', alg: 'quick', options: { pivot: 'median3' }, maxN: 65536 },
  { label: 'Quicksort, random pivot', alg: 'quick', options: { pivot: 'random', seed: 5 }, maxN: 65536 },
];
const SIZES = [16, 64, 256, 1024, 4096, 16384, 65536];

/**
 * Five sorts raced on doubling inputs of one shape, comparisons counted. Quadratic sorts stop at
 * a smaller n to keep the page responsive. n log₂ n and n²/2 are drawn for reference.
 */
export function SortRaceDemo() {
  const [shape, setShape] = useState<InputShape>('random');
  const results = useMemo(
    () =>
      CONTENDERS.map((c) => {
        // Stop a contender once it gets expensive: the next doubling would cost about 4× more.
        const rows: { n: number; comparisons: number; depth: number }[] = [];
        for (const n of SIZES) {
          if (n > c.maxN || (rows.length && rows[rows.length - 1].comparisons > 3e6)) break;
          const r = runSort(c.alg, makeArray(n, shape, 11), c.options);
          rows.push({ n, comparisons: r.comparisons, depth: r.depth });
        }
        return rows;
      }),
    [shape],
  );
  const series = [
    ...CONTENDERS.map((c, k) => ({ label: c.label, colour: seriesColour(k), points: results[k].map((r) => [r.n, Math.max(1, r.comparisons)] as [number, number]) })),
    { label: 'n log₂ n', colour: INK.theory, dashed: true, points: SIZES.map((n) => [n, n * Math.log2(n)] as [number, number]) },
    { label: 'n²/2', colour: INK.faint, dashed: true, points: SIZES.map((n) => [n, (n * n) / 2] as [number, number]) },
  ];
  const at = (k: number, n: number) => results[k].find((r) => r.n === n);
  const firstPivot = at(2, 4096) ?? { n: 4096, comparisons: 0, depth: 0 };
  const merge = at(1, 4096) ?? { n: 4096, comparisons: 0, depth: 0 };
  const random = at(4, 4096) ?? { n: 4096, comparisons: 0, depth: 0 };
  const callout =
    shape === 'sorted' || shape === 'reversed' || shape === 'nearly-sorted'
      ? `On ${INPUT_SHAPES.find((s) => s.value === shape)!.label.toLowerCase()} input the first element is (nearly) always the smallest or largest, so partitions split off almost nothing: quicksort with a first-element pivot makes ${firstPivot.comparisons.toLocaleString('en-GB')} comparisons at n = 4096, close to n²/2, and recurses ${firstPivot.depth.toLocaleString('en-GB')} levels deep. Median-of-3 and random pivots are not fooled.`
      : shape === 'organ-pipe'
        ? `Up-then-down input fools median-of-3 as well: the first, middle and last values are always among the largest or smallest left, and that quicksort climbs towards n² too. Only the random pivot stays near n log₂ n, whatever the input, because no fixed input can be bad for it except by bad luck.`
      : shape === 'few-unique'
        ? `With only four distinct values, Lomuto partitioning puts all the copies of the pivot on one side, and quicksort degrades towards quadratic even with good pivots. Merge sort does not care. Hoare’s scheme, in the stepper above, splits equal values evenly.`
        : `On ${INPUT_SHAPES.find((s) => s.value === shape)!.label.toLowerCase()} input at n = 4096, merge sort makes ${merge.comparisons.toLocaleString('en-GB')} comparisons and random-pivot quicksort ${random.comparisons.toLocaleString('en-GB')}, both near n log₂ n = 49,152. Insertion sort is already far up the n² line, and the gap widens with every doubling.`;
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} xLabel="number of values n" yLabel="comparisons" label="Comparisons of five sorts as n grows" height={300} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Input shape" options={INPUT_SHAPES} value={shape} onValueChange={setShape} />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>All counts are measured. A sort stops once one run passes three million comparisons; quicksort here partitions with Lomuto’s scheme.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
