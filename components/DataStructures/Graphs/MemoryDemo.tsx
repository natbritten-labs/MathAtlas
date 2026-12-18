'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart, type Series } from '@/components/Algorithms/shared/CountChart';
import { breakEvenEdges, memoryBytes } from '@/lib/data-structures/graphs';
import { INK } from '../shared/palette';

const PRESETS = [
  { label: 'Friends: a million people, 100 each', n: 20, degree: 100 },
  { label: 'Roads: a million junctions, 3 each', n: 20, degree: 3 },
  { label: 'Games between 64 teams, all pairs', n: 6, degree: 63 },
];

function size(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let v = bytes;
  let k = 0;
  while (v >= 1000 && k < units.length - 1) {
    v /= 1000;
    k++;
  }
  return `${v >= 100 || k === 0 ? v.toFixed(0) : v.toFixed(1)} ${units[k]}`;
}

/** A percentage to two significant figures, without exponents (100 would print as 1.0e+2). */
const share = (p: number) => `${p.toLocaleString('en-US', { maximumSignificantDigits: 2 })}%`;

/** Memory for a graph of n vertices as its average degree grows, in four representations. */
export function MemoryDemo() {
  const [logN, setLogN] = useState(10);
  const [t, setT] = useState(0.3);
  const n = 2 ** logN;
  const degree = Math.max(1, Math.min(n - 1, Math.round((n - 1) ** t)));
  const m = (n * degree) / 2;
  const degrees = Array.from({ length: 41 }, (_, i) => (n - 1) ** (i / 40));
  const bits = memoryBytes('matrix', n, m, true);
  const lists = memoryBytes('lists', n, m);
  const breakEven = (2 * breakEvenEdges(n)) / n;
  const line = (f: (edges: number) => number) => degrees.map((d) => [d, f((n * d) / 2)] as [number, number]);
  const choose = (p: (typeof PRESETS)[number]) => {
    setLogN(p.n);
    setT(Math.log(p.degree) / Math.log(2 ** p.n - 1));
  };
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart
          xLabel="average number of neighbours"
          yLabel="bytes"
          label={`Memory for a graph of ${n} vertices against its average degree`}
          height={280}
          series={([
            { label: 'matrix, one byte a cell', colour: INK.wrong, points: line(() => memoryBytes('matrix', n, 0)) },
            { label: 'matrix, one bit a cell', colour: INK.special, points: line(() => bits) },
            { label: 'adjacency lists', colour: INK.item, points: line((e) => memoryBytes('lists', n, e)) },
            { label: 'packed lists (CSR)', colour: INK.done, points: line((e) => memoryBytes('csr', n, e)) },
            { label: 'your graph, as lists', colour: INK.current, dotsOnly: true, points: [[degree, lists]] },
          ] as Series[]).map((s) => (s.dotsOnly ? s : { ...s, points: s.points.filter((_, i) => i % 5 === 0) }))}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Vertices, n" value={logN} min={3} max={24} displayValue={n.toLocaleString('en-US')} onValueChange={setLogN} />
        <LabeledSlider label="Average neighbours" value={t} min={0} max={1} step={0.005} displayValue={degree.toLocaleString('en-US')} onValueChange={setT} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => choose(p)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={size(lists)} label="adjacency lists" />
          <DemoStat value={size(bits)} label="bit matrix" tone="purple" />
          <DemoStat value={share((degree / (n - 1)) * 100)} label="of all possible edges present" />
        </div>
        <DemoCallout>
          {lists < bits
            ? `This graph is sparse: the lists take ${size(lists)} and even a bit matrix takes ${size(bits)}, ${(bits / lists).toLocaleString('en-US', { maximumSignificantDigits: 2 })} times as much, nearly all of it zeros.`
            : `This graph is dense enough for a bit matrix to win: ${size(bits)} against ${size(lists)} for lists, because each list entry costs 32 bits to say what one bit can.`}{' '}
          {breakEven >= 1 ? `The two cross at about ${breakEven.toLocaleString('en-US', { maximumFractionDigits: 0 })} neighbours each.` : ''}
        </DemoCallout>
        <DemoNote>Counted with 4 bytes for each list entry and 8 for each list’s header. The presets round a million to 2²⁰ and use typical figures chosen for illustration.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
