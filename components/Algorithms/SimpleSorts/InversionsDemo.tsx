'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { countInversions, makeArray } from '@/lib/algorithms/core/random';
import { replay, runSort } from '@/lib/algorithms/core/sorting';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

/**
 * Inversions (pairs in the wrong order) drawn as arcs over the array. Insertion sort's every swap
 * exchanges two neighbours that are out of order, which removes exactly one inversion, so the
 * number of swaps is the number of inversions.
 */
export function InversionsDemo() {
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(4);
  const input = useMemo(() => makeArray(n, 'random', seed), [n, seed]);
  const run = useMemo(() => runSort('insertion', input, { record: true }), [input]);
  // Step through swaps only: indices of the swap events.
  const swapAt = useMemo(() => run.events.flatMap((e, k) => (e.t === 'swap' ? [k + 1] : [])), [run]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, swapAt.length, run, 2);
  const k = stepper.step;
  const state = useMemo(() => replay(input, run.events, k === 0 ? 0 : swapAt[k - 1]), [input, run, swapAt, k]);
  const values = state.values;
  const pairs = useMemo(() => {
    const p: [number, number][] = [];
    for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) if (values[i] > values[j]) p.push([i, j]);
    return p;
  }, [values]);
  const start = countInversions(input);
  const last = k > 0 ? run.events[swapAt[k - 1] - 1] : null;
  const all = (n * (n - 1)) / 2;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={240} label={`Array of ${n} values with ${pairs.length} inversions drawn as arcs`}>
          {(w, h) => {
            const pad = 14;
            const slot = (w - 2 * pad) / n;
            const base = h - 22;
            const barTop = base - 70;
            const cx = (i: number) => pad + (i + 0.5) * slot;
            return (
              <g>
                {pairs.map(([i, j], t) => {
                  const r = (cx(j) - cx(i)) / 2;
                  const lift = Math.min(barTop - 8, r * 0.9);
                  return (
                    <path key={t} d={`M${cx(i)},${barTop - 4} C${cx(i)},${barTop - 4 - lift * 1.3} ${cx(j)},${barTop - 4 - lift * 1.3} ${cx(j)},${barTop - 4}`} fill="none" stroke={INK.wrong} strokeOpacity={0.55} strokeWidth={1.4} />
                  );
                })}
                {values.map((v, i) => {
                  const moved = last && last.t === 'swap' && (last.i === i || last.j === i);
                  const bh = (v / n) * 64 + 6;
                  return (
                    <g key={i}>
                      <rect x={cx(i) - slot * 0.35} y={base - bh} width={slot * 0.7} height={bh} rx={2} fill={moved ? INK.moving : pairs.length === 0 ? INK.done : INK.item} />
                      <text x={cx(i)} y={base + 15} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                        {v}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <LabeledSlider label="Number of values" value={n} min={3} max={14} onValueChange={setN} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Shuffle</ActionButton>
        </div>
        <StepControls stepper={stepper} label="swaps" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pairs.length} label="inversions left (arcs)" />
          <DemoStat value={k} label="swaps so far" />
          <DemoStat value={start} label="inversions at the start" />
          <DemoStat value={`${all} / ${(all / 2).toFixed(1)}`} label="most possible / average" />
        </div>
        <DemoCallout>
          {k === 0
            ? `An inversion is a pair of values in the wrong order; each rose arc joins one. This shuffle has ${start} of the ${all} possible. Step through insertion sort’s swaps and watch the count.`
            : pairs.length === 0
              ? `Sorted after exactly ${k} swaps, one for each of the ${start} inversions. Insertion sort’s work is the number of inversions plus at most n − 1 comparisons that end each insertion, so it is fast on nearly sorted input and slow when most pairs are reversed.`
              : `Swapping two neighbours that are out of order fixes that pair and leaves every other pair as it was, so each swap removes exactly one arc: ${start} − ${k} = ${pairs.length}.`}
        </DemoCallout>
        <DemoNote>A random shuffle has n(n − 1)/4 inversions on average, half of all pairs, which is why insertion sort is quadratic on average and not just in the worst case.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
