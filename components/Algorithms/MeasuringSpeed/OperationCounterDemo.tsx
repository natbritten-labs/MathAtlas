'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PROGRAMS } from '@/lib/algorithms/core/growth';
import { INK } from '../shared/palette';

const fmt = (v: number) => v.toLocaleString('en-GB');

/** Slider positions → input sizes 1, 2, 5, 10, 20, 50, … up to a cap. */
function sizes(max: number): number[] {
  const out: number[] = [];
  for (let k = 0; ; k++) {
    const v = [1, 2, 5][k % 3] * 10 ** Math.floor(k / 3);
    if (v > max) break;
    out.push(v);
  }
  if (out[out.length - 1] !== max) out.push(max);
  return out;
}

const VERDICT: Record<string, string> = {
  sum: 'Doubling n doubles the count: one pass over the list does a fixed amount of work per item. That is linear growth, Θ(n).',
  search: 'Doubling n adds just one more probe, because each probe halves what is left. That is logarithmic growth, Θ(log n).',
  pairs: 'Doubling n multiplies the count by about 4: every item meets every other, n(n − 1)/2 pairs. That is quadratic growth, Θ(n²).',
  merge: 'Doubling n slightly more than doubles the count: n items, merged on about log₂ n levels. That is Θ(n log n).',
  triples: 'Doubling n multiplies the count by about 8: n(n − 1)(n − 2)/6 triples. That is cubic growth, Θ(n³).',
  subsets: 'Adding one item doubles the count, because every subset either has it or not. That is exponential growth, Θ(2ⁿ), and it is why n stops at 18 here.',
};

/**
 * Programs that really run and count how many times each line executes. The reader picks the
 * input size; the counts beside the code update, and "double n" compares two runs.
 */
export function OperationCounterDemo() {
  const [id, setId] = useState('pairs');
  const program = PROGRAMS.find((p) => p.id === id)!;
  const options = useMemo(() => sizes(program.maxN), [program]);
  const [index, setIndex] = useState(6);
  const i = Math.min(index, options.length - 1);
  const n = options[i];
  const counts = useMemo(() => program.run(n), [program, n]);
  const half = Math.floor(n / 2);
  const halfCounts = useMemo(() => (program.id === 'subsets' ? program.run(Math.max(0, n - 1)) : program.run(half)), [program, n, half]);
  const ops = counts[program.basic];
  const prev = halfCounts[program.basic];
  const ratio = prev > 0 ? ops / prev : NaN;
  const top = Math.max(1, ...counts);

  return (
    <DemoFrame>
      <div className="space-y-1 overflow-x-auto p-3 font-mono text-xs sm:text-sm" style={{ background: INK.background, color: INK.text }}>
        {program.lines.map((line, k) => (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_11rem] sm:gap-3">
            {/* Long lines wrap on phones rather than running under the count bars. */}
            <span className="whitespace-pre-wrap break-words" style={{ color: k === program.basic ? INK.current : INK.text }}>
              {line}
            </span>
            <span className="relative block h-5 rounded" style={{ background: INK.panel }}>
              <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${(100 * Math.log1p(counts[k])) / Math.log1p(top)}%`, background: k === program.basic ? 'rgba(253,224,71,0.35)' : INK.itemDim }} />
              <span className="absolute inset-0 px-1.5 text-right tabular-nums">×{fmt(counts[k])}</span>
            </span>
          </div>
        ))}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Program"
          options={PROGRAMS.map((p) => ({ value: p.id, label: p.name }))}
          value={id}
          onValueChange={(v) => {
            setId(v);
            setIndex(6);
          }}
        />
        <LabeledSlider label="Input size n" value={i} min={0} max={options.length - 1} displayValue={fmt(n)} onValueChange={setIndex} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setIndex(Math.max(0, i - 1))} disabled={i === 0}>
            Smaller
          </ActionButton>
          <ActionButton onClick={() => setIndex(Math.min(options.length - 1, i + 1))} disabled={i === options.length - 1}>
            Larger
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(ops)} label="basic operations (yellow line)" />
          <DemoStat value={fmt(prev)} label={program.id === 'subsets' ? `at n = ${Math.max(0, n - 1)}` : `at n = ${fmt(half)}`} />
          <DemoStat value={Number.isFinite(ratio) ? `× ${ratio.toFixed(2)}` : '–'} label={program.id === 'subsets' ? 'growth from one more item' : 'growth from doubling n'} />
        </div>
        <DemoCallout>{n < 4 ? 'Make n bigger: with a handful of items every program is instant, and the pattern only shows as n grows.' : VERDICT[program.id]}</DemoCallout>
        <DemoNote>The counts come from running the code, not from a formula. Bars are on a logarithmic scale so small and huge counts both show.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
