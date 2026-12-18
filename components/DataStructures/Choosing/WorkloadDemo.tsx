'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { IMPLS, OP_KINDS, makeWorkload, runWorkload, type ImplName, type OpKind } from '@/lib/data-structures/workload';
import { INK } from '../shared/palette';

type Weights = Record<OpKind, number>;
const COLOUR: Record<OpKind, string> = { insert: INK.item, search: INK.current, delete: INK.wrong, min: INK.special, popMin: INK.moving };
const OPS = 1000;
const PRESETS: { label: string; weights: Weights }[] = [
  { label: 'Spell checker', weights: { insert: 0, search: 10, delete: 0, min: 0, popMin: 0 } },
  { label: 'Event queue', weights: { insert: 5, search: 0, delete: 0, min: 0, popMin: 5 } },
  { label: 'Log file', weights: { insert: 10, search: 0, delete: 0, min: 0, popMin: 0 } },
  { label: 'Order book', weights: { insert: 4, search: 2, delete: 2, min: 4, popMin: 1 } },
];
const WHY: Record<ImplName, string> = {
  unsorted: 'An insert just appends, and nothing here needs enough searching to make it pay for that.',
  sorted: 'Binary search finds keys quickly and the minimum sits at the end, and there are few enough changes that shifting items costs little.',
  list: 'An insert at the head touches one node, and nothing here needs enough searching to make it pay for that.',
  hash: 'Inserts, searches and deletes go straight to one bucket. It has no idea where the minimum is, but this mix seldom asks.',
  avl: 'Every operation follows one short path from the root. It is rarely the best at any single thing, and never bad.',
  heap: 'The minimum is always at the root, and an insert usually climbs only a level or two.',
};

/** Mix your own workload and run it on six structures, counting the steps each one takes. */
export function WorkloadDemo() {
  const [weights, setWeights] = useState<Weights>(PRESETS[3].weights);
  const [size, setSize] = useState(8);
  const [seed, setSeed] = useState(1);
  const initial = 2 ** size;
  const total = OP_KINDS.reduce((s, o) => s + weights[o.value], 0);
  const results = useMemo(() => {
    // Build each structure first, then charge only for the mixed operations that follow.
    const all = makeWorkload(initial, OPS, weights, seed);
    return IMPLS.map(({ value, label }) => {
      const whole = runWorkload(value, all);
      const building = runWorkload(value, all.slice(0, initial));
      const byKind = { ...whole.byKind, insert: whole.byKind.insert - building.total };
      return { name: value, label, byKind, per: (whole.total - building.total) / OPS };
    });
  }, [initial, weights, seed]);
  const ranked = [...results].sort((a, b) => a.per - b.per);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const tied = ranked.filter((r) => r.per <= best.per * 1.02);
  const show = (v: number) => (v >= 100 ? v.toFixed(0) : v.toFixed(1));
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <PixelSvg height={8 + IMPLS.length * 42} label="Average steps per operation for each structure, split by operation">
          {(w) => (
            <g>
              {results.map((r, i) => {
                const y = 6 + i * 42;
                let x = 4;
                return (
                  <g key={r.name}>
                    <text x={4} y={y + 11} fontSize={12} fontWeight={r === best ? 700 : 400} fill={r === best ? INK.done : INK.text}>
                      {r.label}
                    </text>
                    <text x={w - 4} y={y + 11} textAnchor="end" fontSize={12} fontWeight={700} fill={r === best ? INK.done : INK.text}>
                      {show(r.per)}
                    </text>
                    {OP_KINDS.map(({ value }) => {
                      const len = (r.byKind[value] / OPS / worst.per) * (w - 8);
                      const bar = <rect key={value} x={x} y={y + 16} width={Math.max(0, len)} height={14} fill={COLOUR[value]} />;
                      x += len;
                      return bar;
                    })}
                  </g>
                );
              })}
            </g>
          )}
        </PixelSvg>
        <div className="flex flex-wrap gap-x-3 gap-y-1 px-1 text-xs" style={{ color: INK.dim }}>
          {OP_KINDS.map((o) => (
            <span key={o.value} className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: COLOUR[o.value] }} />
              {o.label}
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setWeights(p.weights)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {OP_KINDS.map((o) => (
            <LabeledSlider key={o.value} label={o.label} value={weights[o.value]} min={0} max={10} displayValue={total ? `${Math.round((weights[o.value] / total) * 100)}%` : '0%'} onValueChange={(v) => setWeights((x) => ({ ...x, [o.value]: v }))} />
          ))}
          <LabeledSlider label="Items stored at the start" value={size} min={2} max={11} displayValue={initial.toLocaleString('en-US')} onValueChange={setSize} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New random operations</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={show(best.per)} label="steps per operation, best" tone="emerald" />
          <DemoStat value={show(worst.per)} label="steps per operation, worst" tone="rose" />
          <DemoStat value={`${show(worst.per / best.per)}×`} label="worst ÷ best" />
        </div>
        <DemoCallout>
          {total === 0
            ? 'Every weight is zero, so the mix falls back to searches. Raise a slider to choose operations.'
            : tied.length > 1
              ? `${tied.map((t) => t.label).join(' and ')} tie for this mix, at about ${show(best.per)} steps per operation. The slowest is the ${worst.label.replace('AVL', '').replace(' ()', '').toLowerCase()}, at ${show(worst.per)}.`
              : `${best.label} wins with ${show(best.per)} steps per operation. ${WHY[best.name]} The slowest is the ${worst.label.replace('AVL', '').replace(' ()', '').toLowerCase()}, at ${show(worst.per)}. Change the size and see whether the order holds.`}
        </DemoCallout>
        <DemoNote>
          Each structure really runs the same {OPS.toLocaleString('en-US')} operations after it is filled. A step is one comparison, probe, pointer followed or item moved. Steps are not seconds: an array’s steps are cheaper than a linked list’s, because neighbours in memory arrive together.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
