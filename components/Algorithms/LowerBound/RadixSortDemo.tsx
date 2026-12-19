'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { comparisonLowerBound, radixSort } from '@/lib/algorithms/core/lower-bound';
import { seededRng } from '@/lib/algorithms/core/random';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const BASES = [
  { value: 10, label: 'Base 10' },
  { value: 2, label: 'Base 2' },
  { value: 16, label: 'Base 16' },
];

const digitsOf = (v: number, base: number, width: number) => v.toString(base).toUpperCase().padStart(width, '0');

/**
 * LSD radix sort, pass by pass: bucket the keys by their last digit, then by the next, keeping the
 * order from the previous pass within each bucket. After the last pass they are sorted, and no two
 * keys were ever compared.
 */
export function RadixSortDemo() {
  const [n, setN] = useState(12);
  const [base, setBase] = useState(10);
  const [seed, setSeed] = useState(3);
  const keys = useMemo(() => {
    const rng = seededRng(seed);
    return Array.from({ length: n }, () => Math.floor(rng() * 1000));
  }, [n, seed]);
  const run = useMemo(() => radixSort(keys, base), [keys, base]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.passes.length, run, 1);
  const k = stepper.step;
  const width = Math.max(1, Math.max(...keys, 1).toString(base).length);
  const rows = [keys, ...run.passes.slice(0, k).map((p) => p.after)];
  const big = 100_000;
  const bigPasses = Math.ceil(Math.log(1000) / Math.log(base));
  const radixOps = bigPasses * (2 * big + base);

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 overflow-x-auto p-3 font-mono text-xs sm:text-sm" style={{ background: INK.background, color: INK.text }}>
        {rows.map((row, r) => (
          <div key={r} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-right text-[11px]" style={{ color: INK.dim }}>
              {r === 0 ? 'input' : `pass ${r}`}
            </span>
            <div className="flex flex-wrap gap-1">
              {row.map((v, i) => {
                const s = digitsOf(v, base, width);
                const live = r === rows.length - 1 && r > 0 ? r - 1 : -1;
                return (
                  <span key={i} className="rounded px-1" style={{ background: r === rows.length - 1 ? INK.panelLight : 'transparent' }}>
                    {s.split('').map((ch, c) => {
                      const fromRight = s.length - 1 - c;
                      const sorted = r > 0 && fromRight < r;
                      return (
                        <span key={c} style={{ color: fromRight === live ? INK.current : sorted ? INK.done : r === 0 ? INK.text : INK.dim }}>
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Base" options={BASES} value={base} onValueChange={setBase} />
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <LabeledSlider label="Number of keys (0 to 999)" value={n} min={4} max={30} onValueChange={setN} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New keys</ActionButton>
        </div>
        <StepControls stepper={stepper} label="passes" showSpeed={false} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={run.passes.length} label={`passes (digits in base ${base})`} />
          <DemoStat value={0} label="comparisons between keys" tone="emerald" />
          <DemoStat value={`${(radixOps / 1e6).toFixed(1)}M`} label="radix sort steps for 100 000 keys" />
          <DemoStat value={`${(comparisonLowerBound(big) / 1e6).toFixed(1)}M`} label="fewest comparisons any comparison sort needs" />
        </div>
        <DemoCallout>
          {k === 0
            ? `Each pass deals the keys into ${base} buckets by one digit, starting with the last, and collects them in bucket order. Press Step.`
            : k < run.passes.length
              ? `Pass ${k} sorted by digit ${k} from the right (yellow). Keys that tie on it stay in the order the previous pass left them, so the last ${k} ${k === 1 ? 'digit is' : 'digits are'} now in order (green).`
              : `Sorted after ${k} passes, and no two keys were ever compared: radix sort only reads digits. It costs about (passes) × (n + base) steps, linear in n for keys of fixed length, which beats the comparison lower bound because the bound only covers sorts that learn by comparing.`}
        </DemoCallout>
        <DemoNote>The stability of each pass, keeping ties in their previous order, is what makes the method work. Counting sort, which does one pass with a bucket for every possible key, is the special case of a single digit.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
