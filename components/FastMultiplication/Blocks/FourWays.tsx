'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK } from '../shared/palette';

type Way = 'entries' | 'columns' | 'rows' | 'outer';
const N = 3;
const WAYS: { value: Way; label: string }[] = [
  { value: 'entries', label: 'Row × column' },
  { value: 'columns', label: 'Columns of A' },
  { value: 'rows', label: 'Rows of B' },
  { value: 'outer', label: 'Column × row' },
];

/** Four orders for the same 27 products, each building C a different way. Step through them. */
export function FourWays() {
  const [way, setWay] = useState<Way>('outer');
  const [step, setStep] = useState(2);
  const [seed, setSeed] = useState(3);
  const { a, b } = useMemo(() => {
    const r = makeRandom(seed);
    const v = () => Math.floor(r() * 7) - 3;
    return { a: Array.from({ length: N * N }, v), b: Array.from({ length: N * N }, v) };
  }, [seed]);
  const steps = way === 'entries' ? N * N : N;
  const s = Math.min(step, steps);
  // Partial C after s steps, and which entries of A and B the current step uses.
  const c = new Array<number>(N * N).fill(0);
  const usedA = new Set<number>();
  const usedB = new Set<number>();
  const fresh = new Set<number>();
  for (let t = 0; t < s; t++) {
    const last = t === s - 1;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++)
        for (let k = 0; k < N; k++) {
          const on = way === 'entries' ? i * N + j === t : way === 'columns' ? j === t : way === 'rows' ? i === t : k === t;
          if (!on) continue;
          c[i * N + j] += a[i * N + k] * b[k * N + j];
          if (last) {
            usedA.add(i * N + k);
            usedB.add(k * N + j);
            fresh.add(i * N + j);
          }
        }
  }
  const text: Record<Way, string> = {
    entries: `Step ${s}: entry (${Math.ceil(s / N) || 1}, ${((s - 1) % N) + 1}) of C is row ${Math.ceil(s / N) || 1} of A against column ${((s - 1) % N) + 1} of B, three products added.`,
    columns: `Step ${s}: column ${s} of C is a mixture of A’s columns, weighted by the numbers in column ${s} of B.`,
    rows: `Step ${s}: row ${s} of C is a mixture of B’s rows, weighted by the numbers in row ${s} of A.`,
    outer: `Step ${s}: column ${s} of A times row ${s} of B gives a whole 3 × 3 table of products, added to C. After three steps C is complete.`,
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Highlighted entries are used in the current step; green entries of C have just changed.</Caption>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <MatrixView values={a} columns={N} colour={INK.a} label="A" tint={(i) => (usedA.has(i) ? INK.a : undefined)} />
          <span>×</span>
          <MatrixView values={b} columns={N} colour={INK.b} label="B" tint={(i) => (usedB.has(i) ? INK.b : undefined)} />
          <span>=</span>
          <MatrixView values={c} columns={N} colour={INK.c} label="C so far" tint={(i) => (fresh.has(i) ? INK.c : undefined)} />
        </div>
        <p className="text-xs" style={{ color: INK.dim }}>{s ? text[way] : 'Nothing done yet: C starts at zero.'}</p>
        <Key items={[[INK.a, 'entries of A in use'], [INK.b, 'entries of B in use'], [INK.c, 'entries of C just changed']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Way to read the product" value={way} onValueChange={(w) => { setWay(w); setStep(1); }} options={WAYS} />
        <LabeledSlider label="Steps done" value={s} min={0} max={steps} onValueChange={setStep} />
        <ActionButton onClick={() => setSeed((x) => x + 1)}>New numbers</ActionButton>
        <DemoCallout>
          {s === steps
            ? 'Finished. All four ways reach the same C with the same 27 products; only the order changes. On a real computer the order decides which numbers sit close together in memory, which can make one order several times faster than another.'
            : `${s * (way === 'entries' ? N : N * N)} of the 27 products made so far.`}
        </DemoCallout>
        <DemoNote>The last way, a sum of column-times-row tables, is the one that later turns into the multiplication tensor and schemes with fewer products.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
