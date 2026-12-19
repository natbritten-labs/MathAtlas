'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { chainOps, randomOps, runOps, tournamentOps, type CompressRule, type LinkRule, type Op } from '@/lib/data-structures/union-find';
import { INK } from '../shared/palette';

type Workload = 'chain' | 'tournament' | 'random';
const SIZES = [32, 64, 128, 256, 512, 1024, 2048];
const RULES: { label: string; link: LinkRule; compress: CompressRule; colour: string }[] = [
  { label: 'neither', link: 'naive', compress: 'none', colour: INK.wrong },
  { label: 'rank only', link: 'rank', compress: 'none', colour: INK.special },
  { label: 'compression only', link: 'naive', compress: 'full', colour: INK.data },
  { label: 'both', link: 'rank', compress: 'full', colour: INK.done },
];

const opsFor = (w: Workload, n: number): Op[] => (w === 'chain' ? chainOps(n, n) : w === 'tournament' ? tournamentOps(n) : randomOps(n, 4 * n, 9));

/** Pointers followed per operation as n grows, for the four combinations of the two rules. */
export function RaceDemo() {
  const [work, setWork] = useState<Workload>('chain');
  const [k, setK] = useState(4);
  const rows = useMemo(
    () =>
      SIZES.map((n) => {
        const ops = opsFor(work, n);
        return RULES.map((r) => ({ ...runOps(n, ops, r.link, r.compress), ops: ops.length }));
      }),
    [work],
  );
  const now = rows[k];
  const n = SIZES[k];
  const per = (i: number) => now[i].hops / now[i].ops;
  const callout =
    work === 'chain'
      ? `Each union hangs the whole tree built so far under a new element. With neither rule that makes a path, and looking up the bottom element ${n.toLocaleString('en-US')} times costs ${now[0].hops.toLocaleString('en-US')} pointers. Either rule alone already defeats this workload.`
      : work === 'tournament'
        ? `Equal-sized sets merge round by round, the worst case for rank: its trees reach depth log₂ n = ${Math.log2(n)}, and a lookup follows ${(now[1].hops / n).toFixed(1)} pointers on average. Compression flattens them after a few lookups.`
        : `On random operations nothing goes badly wrong: ${per(0).toFixed(2)} pointers per operation with neither rule, ${per(3).toFixed(2)} with both. The rules are insurance against bad luck and adversaries.`;
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart
          xLabel="elements, n"
          yLabel="pointers followed per operation"
          label="Pointers followed per operation for four versions of union–find"
          height={280}
          series={RULES.map((r, i) => ({ label: r.label, colour: r.colour, points: rows.map((row, j) => [SIZES[j], row[i].hops / row[i].ops] as [number, number]) }))}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Operations"
          value={work}
          onValueChange={setWork}
          options={[
            { value: 'chain', label: 'A chain' },
            { value: 'tournament', label: 'A tournament' },
            { value: 'random', label: 'Random' },
          ]}
        />
        <LabeledSlider label="Elements" value={k} min={0} max={SIZES.length - 1} displayValue={n.toLocaleString('en-US')} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RULES.map((r, i) => (
            <DemoStat key={r.label} value={now[i].hops.toLocaleString('en-US')} label={`pointers, ${r.label}`} alarming={i === 0 && per(0) > 10} />
          ))}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each point runs every operation and counts the parent pointers followed. Both axes are logarithmic. Lines may overlap where two versions do the same work.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
