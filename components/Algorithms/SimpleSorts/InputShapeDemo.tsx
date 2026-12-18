'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INPUT_SHAPES, makeArray, type InputShape } from '@/lib/algorithms/core/random';
import { runSort, SORT_NAMES, type SortAlgorithm } from '@/lib/algorithms/core/sorting';
import { CountChart } from '../shared/CountChart';
import { INK, seriesColour } from '../shared/palette';

const ALGS: SortAlgorithm[] = ['insertion', 'selection', 'bubble'];
const SIZES = [8, 16, 32, 64, 128, 256, 512, 1024];

/**
 * The three simple sorts on every input shape. The table gives comparisons and swaps at the
 * chosen size; the chart follows comparisons as n doubles for one shape, against n and n²/2.
 */
export function InputShapeDemo() {
  const [n, setN] = useState(200);
  const [shape, setShape] = useState<InputShape>('sorted');
  const table = useMemo(
    () => INPUT_SHAPES.map((s) => ({ shape: s, runs: ALGS.map((a) => runSort(a, makeArray(n, s.value, 3))) })),
    [n],
  );
  const series = useMemo(
    () => [
      ...ALGS.map((a, k) => ({
        label: SORT_NAMES[a],
        colour: seriesColour(k),
        points: SIZES.map((m) => [m, Math.max(1, runSort(a, makeArray(m, shape, 3)).comparisons)] as [number, number]),
      })),
      { label: 'n²/2', colour: INK.theory, dashed: true, points: SIZES.map((m) => [m, (m * m) / 2] as [number, number]) },
      { label: 'n', colour: INK.faint, dashed: true, points: SIZES.map((m) => [m, m] as [number, number]) },
    ],
    [shape],
  );
  const row = table.find((r) => r.shape.value === shape)!;
  const [ins, sel, bub] = row.runs;
  const quad = (n * (n - 1)) / 2;
  const callout =
    shape === 'sorted'
      ? `On sorted input insertion sort and bubble sort check each neighbour once (${ins.comparisons} comparisons) and stop. Selection sort still makes all ${quad.toLocaleString('en-GB')}: it never notices the list is already in order.`
      : shape === 'reversed'
        ? `Reversed input is the worst case for insertion and bubble sort: every pair is out of order, so all ${quad.toLocaleString('en-GB')} comparisons happen and every one leads to a swap. Selection sort compares as much but swaps only ${sel.swaps} times.`
        : shape === 'nearly-sorted'
          ? `A few neighbours out of place: insertion sort needs only ${ins.comparisons.toLocaleString('en-GB')} comparisons, close to n. Bubble sort is fast here too (${bub.comparisons.toLocaleString('en-GB')}), and selection sort is stuck at ${quad.toLocaleString('en-GB')}.`
          : `On ${row.shape.label.toLowerCase()} input insertion sort makes ${ins.comparisons.toLocaleString('en-GB')} comparisons, bubble sort ${bub.comparisons.toLocaleString('en-GB')} and selection sort ${sel.comparisons.toLocaleString('en-GB')}. All three grow like n²: double n and the counts roughly quadruple.`;
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} xLabel="number of values n" yLabel="comparisons" label={`Comparisons of the simple sorts on ${shape} input`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Input shape for the chart" options={INPUT_SHAPES} value={shape} onValueChange={setShape} />
        <LabeledSlider label="n for the table" value={n} min={10} max={1000} step={10} onValueChange={setN} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[26rem] text-xs sm:text-sm">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-2 text-left font-normal">input</th>
                {ALGS.map((a, k) => (
                  <th key={a} className="py-1 pr-2 text-right font-normal" style={{ color: seriesColour(k) }}>
                    {SORT_NAMES[a].replace(' sort', '')}: compares / swaps
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono">
              {table.map((r) => (
                <tr key={r.shape.value} className="border-t" style={{ background: r.shape.value === shape ? 'rgba(129,140,248,0.08)' : undefined }}>
                  <td className="py-1 pr-2 font-sans">{r.shape.label}</td>
                  {r.runs.map((x, k) => (
                    <td key={k} className="py-1 pr-2 text-right tabular-nums">
                      {x.comparisons.toLocaleString('en-GB')} / {x.swaps.toLocaleString('en-GB')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Every number is counted by running the sort. Bubble sort here stops early after a pass with no swaps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
