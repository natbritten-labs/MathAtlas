'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { horspoolSearch, kmpSearch, naiveSearch, rabinKarpSearch } from '@/lib/algorithms/core/strings';
import { CountChart } from '../shared/CountChart';
import { INK, seriesColour } from '../shared/palette';

const N = 2000;
const TEXT = 'a'.repeat(N);
type Shape = 'tail' | 'head' | 'same';
const SHAPES: { value: Shape; label: string; make: (m: number) => string }[] = [
  { value: 'tail', label: 'aa…ab', make: (m) => 'a'.repeat(m - 1) + 'b' },
  { value: 'head', label: 'baa…a', make: (m) => 'b' + 'a'.repeat(m - 1) },
  { value: 'same', label: 'aa…a', make: (m) => 'a'.repeat(m) },
];
const nf = new Intl.NumberFormat('en-GB');

function counts(pattern: string) {
  const rk = rabinKarpSearch(TEXT, pattern);
  return { naive: naiveSearch(TEXT, pattern).comparisons, kmp: kmpSearch(TEXT, pattern).comparisons, horspool: horspoolSearch(TEXT, pattern).comparisons, rk: rk.comparisons + rk.hashChecks };
}

/**
 * Worst cases on a text of 2,000 a's. Each pattern shape defeats a different algorithm: aa…ab makes
 * naive search compare almost the whole pattern at every shift, baa…a does the same to Horspool
 * (which reads right to left), and aa…a matches everywhere. KMP stays at most 2n throughout.
 */
export function WorstCaseDemo() {
  const [shape, setShape] = useState<Shape>('tail');
  const [m, setM] = useState(20);
  const make = SHAPES.find((s) => s.value === shape)!.make;
  const curve = useMemo(() => {
    const rows: { m: number; naive: number; kmp: number; horspool: number; rk: number }[] = [];
    for (let len = 2; len <= 40; len += 2) rows.push({ m: len, ...counts(make(len)) });
    return rows;
  }, [make]);
  const now = useMemo(() => counts(make(m)), [make, m]);
  const series = (
    [
      ['naive', 'Naive'],
      ['kmp', 'Knuth–Morris–Pratt'],
      ['rk', 'Rabin–Karp'],
      ['horspool', 'Horspool'],
    ] as const
  ).map(([key, label], i) => ({ label, colour: seriesColour(i), points: curve.map((r) => [r.m, r[key]] as [number, number]) }));
  const worst = (['naive', 'kmp', 'horspool', 'rk'] as const).reduce((a, b) => (now[b] > now[a] ? b : a));
  const name = { naive: 'naive search', kmp: 'KMP', horspool: 'Horspool', rk: 'Rabin–Karp' }[worst];

  let callout: string;
  if (shape === 'tail')
    callout = `Searching for ${'a'.repeat(Math.min(m - 1, 6))}${m > 7 ? '…' : ''}b: naive search matches ${m - 1} a’s at every shift before failing on the b, ${nf.format(now.naive)} comparisons, about n·m. KMP remembers what matched and needs ${nf.format(now.kmp)}, under 2n = ${nf.format(2 * N)}.`;
  else if (shape === 'head')
    callout = `Naive search fails at once on the b, so it is fast here (${nf.format(now.naive)}). Horspool reads from the right, matches ${m - 1} a’s, fails on the b and can shift only one place: ${nf.format(now.horspool)} comparisons. Each heuristic has an input that defeats it; KMP stays at ${nf.format(now.kmp)}.`;
  else
    callout = `The pattern occurs at all ${nf.format(N - m + 1)} shifts. Every algorithm that checks each match character by character pays about m per match; the most here is ${name}, with ${nf.format(now[worst])}. KMP reuses the overlap between neighbouring matches: ${nf.format(now.kmp)}.`;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart series={series} logX={false} logY={false} xLabel="pattern length m" yLabel="comparisons" height={250} label="Comparisons on a text of 2,000 a's against pattern length" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pattern shape" options={SHAPES.map(({ value, label }) => ({ value, label }))} value={shape} onValueChange={setShape} />
        <LabeledSlider label="Pattern length, m" value={m} min={2} max={40} onValueChange={setM} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={nf.format(now.naive)} label="naive" />
          <DemoStat value={nf.format(now.kmp)} label="KMP" />
          <DemoStat value={nf.format(now.rk)} label="Rabin–Karp" />
          <DemoStat value={nf.format(now.horspool)} label="Horspool" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The text is 2,000 copies of the letter a. Rabin–Karp’s count includes one hash check per shift as well as the characters it compares after a hash agrees.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
