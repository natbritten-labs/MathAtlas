'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binarySearch, linearSearch } from '@/lib/algorithms/core/search';
import { seededRng } from '@/lib/algorithms/core/random';
import { Bars, type BarTone } from '../shared/Bars';
import { INK } from '../shared/palette';
import { TextField } from '../shared/TextField';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

function sortedList(n: number, seed: number): number[] {
  const rng = seededRng(seed);
  const out: number[] = [];
  let v = 0;
  for (let i = 0; i < n; i++) {
    v += 1 + Math.floor(rng() * 4);
    out.push(v);
  }
  return out;
}

/**
 * Binary search stepped on a sorted list: the shaded band is the part where the target could still
 * be; each probe at the middle halves it. Linear search's count for the same target is shown
 * alongside.
 */
export function BinarySearchDemo() {
  const [n, setN] = useState(32);
  const [seed, setSeed] = useState(1);
  const a = useMemo(() => sortedList(n, seed), [n, seed]);
  const [targetText, setTargetText] = useState('');
  const parsed = targetText.trim() === '' ? a[Math.floor(n * 0.7)] : Number(targetText);
  const valid = Number.isFinite(parsed) && Math.abs(parsed) < 1e9 && /^\s*-?\d*\.?\d*\s*$/.test(targetText);
  const target = valid ? parsed : NaN;
  const run = useMemo(() => (valid ? binarySearch(a, target) : null), [a, target, valid]);
  const linear = useMemo(() => (valid ? linearSearch(a, target) : null), [a, target, valid]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run ? run.probes.length : 0, run, 1);
  const k = stepper.step;
  const probe = run && k > 0 ? run.probes[k - 1] : null;
  // The live range after k probes.
  const range = (() => {
    if (!run) return null;
    if (k === 0) return { lo: 0, hi: n - 1 };
    const p = run.probes[k - 1];
    if (p.cmp === 0) return { lo: p.mid, hi: p.mid };
    return p.cmp < 0 ? { lo: p.mid + 1, hi: p.hi } : { lo: p.lo, hi: p.mid - 1 };
  })();
  const probed = new Set(run ? run.probes.slice(0, k).map((p) => p.mid) : []);
  const tone = (i: number): BarTone => {
    if (probe && i === probe.mid) return probe.cmp === 0 ? 'done' : 'current';
    if (probed.has(i)) return 'special';
    if (range && (i < range.lo || i > range.hi)) return 'dim';
    return 'item';
  };
  const marks =
    range && range.lo <= range.hi && !(probe && probe.cmp === 0)
      ? [
          { index: range.lo, text: 'lo', colour: INK.frontier },
          ...(range.hi !== range.lo ? [{ index: range.hi, text: 'hi', colour: INK.frontier }] : []),
        ]
      : [];
  const err = valid ? null : 'enter a whole number for the target';
  const remaining = range ? Math.max(0, range.hi - range.lo + 1) : 0;

  let callout: React.ReactNode;
  if (!run) callout = 'Type a number to search for.';
  else if (k === 0) callout = `The list is sorted, so one look at the middle rules out half of it. Press Step to probe the middle of the ${n} items.`;
  else if (probe!.cmp === 0) callout = `Found ${target} at position ${probe!.mid} after ${k} ${k === 1 ? 'probe' : 'probes'}. Linear search, checking from the left, needed ${linear!.probes.length}.`;
  else if (k === run.probes.length)
    callout = `The range is empty: ${target} is not in the list. Binary search needed ${k} probes to be sure; linear search had to check all ${n}.`;
  else
    callout = `a[${probe!.mid}] = ${a[probe!.mid]} is ${probe!.cmp < 0 ? 'less' : 'more'} than ${target}, and the list is sorted, so the target can only be to the ${
      probe!.cmp < 0 ? 'right' : 'left'
    }: ${probe!.cmp < 0 ? 'lo ← mid + 1' : 'hi ← mid − 1'}. ${remaining} ${remaining === 1 ? 'item is' : 'items are'} left.`;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <Bars values={a} tone={tone} band={range && range.lo <= range.hi ? { ...range, colour: 'rgba(56,189,248,0.10)' } : null} label="Sorted list being searched" showValues={n <= 32} marks={marks} height={210} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="List length" value={n} min={4} max={128} onValueChange={setN} />
          <TextField label={`Target (blank: ${a[Math.floor(n * 0.7)]})`} value={targetText} onChange={setTargetText} error={err} numeric />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New list</ActionButton>
          <ActionButton onClick={() => setTargetText(String(a[a.length - 1] + 1))}>Search for a missing value</ActionButton>
        </div>
        <StepControls stepper={stepper} label="probes" showSpeed={false} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run ? run.probes.length : '–'} label="binary search probes" />
          <DemoStat value={linear ? linear.probes.length : '–'} label="linear search probes" />
          <DemoStat value={Math.floor(Math.log2(n)) + 1} label="most binary ever needs: ⌊log₂ n⌋ + 1" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Yellow: the probe now. Violet: earlier probes. Faded: ruled out. The shaded band is the range lo … hi that could still hold the target.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
