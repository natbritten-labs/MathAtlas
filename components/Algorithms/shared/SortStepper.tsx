'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INPUT_SHAPES, makeArray, type InputShape } from '@/lib/algorithms/core/random';
import { replay, runSort, SORT_NAMES, type PartitionScheme, type PivotRule, type SortAlgorithm, type SortEvent } from '@/lib/algorithms/core/sorting';
import { Bars, type BarTone } from './Bars';
import { INK } from './palette';
import { StepControls } from './StepControls';
import { useStepper } from './useStepper';

const PIVOTS: { value: PivotRule; label: string }[] = [
  { value: 'first', label: 'First' },
  { value: 'last', label: 'Last' },
  { value: 'median3', label: 'Median of 3' },
  { value: 'random', label: 'Random' },
];
const SCHEMES: { value: PartitionScheme; label: string }[] = [
  { value: 'lomuto', label: 'Lomuto' },
  { value: 'hoare', label: 'Hoare' },
];

function describe(e: SortEvent | null, values: readonly number[], before: readonly number[]): string {
  if (!e) return '';
  switch (e.t) {
    case 'compare':
      return `Compare position ${e.i} (${values[e.i]}) with position ${e.j} (${values[e.j]}).`;
    case 'swap':
      return `Swap positions ${e.i} and ${e.j}: ${before[e.i]} and ${before[e.j]} trade places.`;
    case 'write':
      return `Write ${e.v} into position ${e.i}.`;
    case 'pivot':
      return `The pivot is ${values[e.i]}, now at position ${e.i}.`;
    case 'range':
      return `Work on positions ${e.lo} to ${e.hi}.`;
    case 'settled':
      return `Position ${e.i} holds its final value, ${values[e.i]}.`;
  }
}

/**
 * A sort replayed event by event on an array the reader shapes: pick an input shape, change the
 * length, or drag the bars to set heights. Yellow bars are being compared, orange ones moved, green
 * ones are in their final place, violet is the pivot, and the shaded band is the active range.
 */
export function SortStepper({
  algorithms,
  initial,
  initialN = 16,
  maxN = 48,
  initialShape = 'random',
  quickControls = false,
  summary,
}: {
  algorithms: SortAlgorithm[];
  initial: SortAlgorithm;
  initialN?: number;
  maxN?: number;
  initialShape?: InputShape;
  quickControls?: boolean;
  /** Extra sentence for the finished callout, given the counts. */
  summary?: (alg: SortAlgorithm, comparisons: number, n: number) => string;
}) {
  const [alg, setAlg] = useState<SortAlgorithm>(initial);
  const [n, setN] = useState(initialN);
  const [shape, setShape] = useState<InputShape>(initialShape);
  const [seed, setSeed] = useState(1);
  const [edited, setEdited] = useState<number[] | null>(null);
  const [pivot, setPivot] = useState<PivotRule>('first');
  const [scheme, setScheme] = useState<PartitionScheme>('lomuto');
  const base = useMemo(() => makeArray(n, shape, seed), [n, shape, seed]);
  const input = edited && edited.length === n ? edited : base;
  const run = useMemo(() => runSort(alg, input, { record: true, pivot, scheme, seed: seed + 7 }), [alg, input, pivot, scheme, seed]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.events.length, run, 8);
  const state = useMemo(() => replay(input, run.events, stepper.step), [input, run, stepper.step]);
  const before = useMemo(() => (stepper.step > 0 ? replay(input, run.events, stepper.step - 1).values : input), [input, run, stepper.step]);
  const e = state.last;
  const tone = (i: number): BarTone => {
    if (e && (e.t === 'compare' || e.t === 'swap') && (e.i === i || e.j === i)) return e.t === 'compare' ? 'current' : 'moving';
    if (e && e.t === 'write' && e.i === i) return 'moving';
    if (state.pivot === i) return 'special';
    if (state.settled[i]) return 'done';
    return 'item';
  };
  const editBar = (i: number, v: number) => {
    const next = input.slice();
    next[i] = v;
    setEdited(next);
  };
  const finished = stepper.finished;
  const callout = finished
    ? `Sorted with ${run.comparisons.toLocaleString('en-GB')} comparisons and ${(run.swaps + run.writes).toLocaleString('en-GB')} ${run.writes ? 'writes' : 'swaps'}. ${summary ? summary(alg, run.comparisons, n) : ''}`
    : stepper.step === 0
      ? `Press Step or Play to run ${SORT_NAMES[alg].toLowerCase()}. Drag the bars to change the input.`
      : describe(e, state.values, before);

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <Bars
          values={state.values}
          max={Math.max(n, ...input)}
          tone={tone}
          band={state.range && !finished ? state.range : null}
          label={`${SORT_NAMES[alg]} on ${n} values`}
          showValues={n <= 24}
          onEdit={editBar}
          height={220}
        />
      </div>
      <DemoControls>
        {algorithms.length > 1 && <OptionGroup aria-label="Algorithm" options={algorithms.map((a) => ({ value: a, label: SORT_NAMES[a] }))} value={alg} onValueChange={setAlg} />}
        {quickControls && alg === 'quick' && (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Pivot</div>
              <OptionGroup aria-label="Pivot rule" options={PIVOTS} value={pivot} onValueChange={setPivot} />
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Partition</div>
              <OptionGroup aria-label="Partition scheme" options={SCHEMES} value={scheme} onValueChange={setScheme} />
            </div>
          </div>
        )}
        <OptionGroup
          aria-label="Input shape"
          options={INPUT_SHAPES}
          value={edited ? ('' as InputShape) : shape}
          onValueChange={(v) => {
            setShape(v);
            setEdited(null);
          }}
        />
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <LabeledSlider
            label="Number of values"
            value={n}
            min={4}
            max={maxN}
            onValueChange={(v) => {
              setN(v);
              setEdited(null);
            }}
          />
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setEdited(null);
            }}
          >
            New random input
          </ActionButton>
        </div>
        <StepControls stepper={stepper} label="steps" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={state.comparisons.toLocaleString('en-GB')} label="comparisons so far" />
          <DemoStat value={(state.swaps + state.writes).toLocaleString('en-GB')} label={run.writes ? 'writes so far' : 'swaps so far'} />
          <DemoStat value={((n * (n - 1)) / 2).toLocaleString('en-GB')} label="all pairs, n(n − 1)/2" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Yellow: being compared. Orange: being moved. Green: in its final place. Violet: the pivot. Drag up and down across the bars to draw your own input.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
