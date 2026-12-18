'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { heapsort } from '@/lib/data-structures/heap';
import { INK } from '../shared/palette';

type Input = 'random' | 'sorted' | 'reversed';

/** Heapsort on bars: a max-heap built in place, then emptied from the front into the back. */
export function HeapsortDemo() {
  const [n, setN] = useState(24);
  const [input, setInput] = useState<Input>('random');
  const [seed, setSeed] = useState(3);
  const ref = useRef<HTMLDivElement>(null);
  const values = useMemo(() => {
    const a = Array.from({ length: n }, (_, i) => i + 1);
    return input === 'sorted' ? a : input === 'reversed' ? a.reverse() : shuffled(a, seededRng(seed));
  }, [n, input, seed]);
  const run = useMemo(() => heapsort(values), [values]);
  const stepper = useStepper(ref, run.steps.length, run, 4);
  const step = stepper.step > 0 ? run.steps[stepper.step - 1] : null;
  const shown = step ? step.heap : values;
  const end = step ? run.heapEnd[stepper.step - 1] : n;
  const build = Math.floor(n / 2);
  const inHeap = stepper.step >= build;
  const fill = (i: number) => {
    if (i >= end) return INK.done;
    if (step?.focus.includes(i)) return step.kind === 'swap' ? INK.moving : INK.current;
    return inHeap ? INK.item : INK.itemDim;
  };
  const log = n * Math.log2(n);
  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={210} label={`Heapsort on ${n} bars, step ${stepper.step} of ${run.steps.length}`}>
          {(w, h) => {
            const bw = (w - 12) / n;
            return (
              <g>
                {shown.map((v, i) => {
                  const bh = (v / n) * (h - 34);
                  return <rect key={i} x={6 + i * bw + 0.75} y={h - 20 - bh} width={Math.max(1, bw - 1.5)} height={bh} rx={2} fill={fill(i)} />;
                })}
                {end > 0 && end < n && <line x1={6 + end * bw} x2={6 + end * bw} y1={4} y2={h - 16} stroke={INK.text} strokeDasharray="4 3" />}
                {end >= n * 0.2 && (
                  <text x={8} y={h - 6} fontSize={11} fill={INK.dim}>
                    {inHeap ? 'max-heap' : 'becoming a heap'}
                  </text>
                )}
                {end <= n * 0.8 && (
                  <text x={w - 8} y={h - 6} textAnchor="end" fontSize={11} fill={INK.done}>
                    sorted
                  </text>
                )}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <StepControls stepper={stepper} />
        <LabeledSlider label="Items" value={n} min={4} max={64} onValueChange={setN} />
        <OptionGroup
          aria-label="Starting order"
          value={input}
          onValueChange={setInput}
          options={[
            { value: 'random', label: 'Random' },
            { value: 'sorted', label: 'Sorted' },
            { value: 'reversed', label: 'Reversed' },
          ]}
        />
        <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={input !== 'random'}>
          Shuffle
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.comparisons} label="comparisons in all" />
          <DemoStat value={run.swaps} label="swaps in all" />
          <DemoStat value={Math.round(log)} label="n log₂ n" />
        </div>
        <DemoCallout>
          {stepper.finished
            ? `Sorted in ${run.comparisons} comparisons, ${(run.comparisons / log).toFixed(2)} times n log₂ n. ${input === 'random' ? 'Try sorted or reversed input: the count changes only a little.' : 'An awkward starting order does not hurt: there is no quadratic worst case.'}`
            : step
              ? step.note
              : `First ${build} steps turn the array into a max-heap, with the largest at the front. Then each swap sends the current largest to the back.`}
        </DemoCallout>
        <DemoNote>Faint: not yet a heap. Cyan: the heap. Orange: the swap. Yellow: the slot where a sift just started. Green: sorted and finished. No second array is used.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
