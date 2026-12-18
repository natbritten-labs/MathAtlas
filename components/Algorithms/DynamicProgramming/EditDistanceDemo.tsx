'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { editAlignment, editDistanceTable, lcsTable, lcsTraceback } from '@/lib/algorithms/core/dp';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { TextField } from '../shared/TextField';
import { useStepper } from '../shared/useStepper';

const MAX = 12;
type Mode = 'edit' | 'lcs';

/**
 * Edit distance and longest common subsequence by filling a table. Cell (i, j) answers the problem
 * for the first i letters of one word and the first j of the other, from the three cells above and
 * to the left. Once full, a path back from the corner reads off the answer.
 */
export function EditDistanceDemo() {
  const [a, setA] = useState('saturday');
  const [b, setB] = useState('sunday');
  const [mode, setMode] = useState<Mode>('edit');
  const A = Array.from(a.slice(0, 40)).slice(0, MAX);
  const B = Array.from(b.slice(0, 40)).slice(0, MAX);
  const sa = A.join('');
  const sb = B.join('');
  const table = useMemo(() => (mode === 'edit' ? editDistanceTable(sa, sb) : lcsTable(sa, sb)), [mode, sa, sb]);
  const trace = useMemo(() => (mode === 'edit' ? editAlignment(sa, sb, table) : null), [mode, sa, sb, table]);
  const lcs = useMemo(() => (mode === 'lcs' ? lcsTraceback(sa, sb, table) : null), [mode, sa, sb, table]);
  const rows = A.length;
  const cols = B.length;
  const cells = rows * cols;
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, cells, table, 6);
  const k = stepper.step;
  const done = stepper.finished;
  const filled = (i: number, j: number) => i === 0 || j === 0 || (i - 1) * cols + (j - 1) < k;
  const cur = k > 0 && !done ? [Math.floor((k - 1) / cols) + 1, ((k - 1) % cols) + 1] : null;
  const path = new Set((done ? (trace?.cells ?? lcs?.cells ?? []) : []).map(([i, j]) => `${i},${j}`));
  const sources = cur ? new Set([`${cur[0] - 1},${cur[1] - 1}`, `${cur[0] - 1},${cur[1]}`, `${cur[0]},${cur[1] - 1}`]) : new Set<string>();
  const answer = table[rows]?.[cols] ?? 0;

  let callout: string;
  if (!rows || !cols) callout = 'Type a word in each box.';
  else if (k === 0)
    callout =
      mode === 'edit'
        ? `The edges are easy: turning the first i letters into nothing takes i deletions. Every other cell is the cheapest of three moves: delete (from above), insert (from the left), or match or substitute (from the diagonal). Press Play.`
        : `Row and column 0 are 0: nothing is common with an empty word. Each cell is the diagonal plus 1 if the two letters match, otherwise the larger of the cells above and to the left. Press Play.`;
  else if (cur) {
    const [i, j] = cur;
    const same = A[i - 1] === B[j - 1];
    callout =
      mode === 'edit'
        ? `Cell (${i}, ${j}): “${A.slice(0, i).join('')}” into “${B.slice(0, j).join('')}”. The letters ${A[i - 1]} and ${B[j - 1]} ${same ? 'match, so the diagonal is free' : 'differ, so the diagonal costs 1'}; the best of the three sky-blue cells gives ${table[i][j]}.`
        : `Cell (${i}, ${j}): ${A[i - 1]} and ${B[j - 1]} ${same ? `match, so it is the diagonal plus 1: ${table[i][j]}` : `differ, so it copies the larger neighbour: ${table[i][j]}`}.`;
  } else if (mode === 'edit') {
    const ops = trace!.ops.filter((o) => o.op !== 'match');
    callout = `Edit distance ${answer}: ${ops.length ? ops.map((o) => (o.op === 'substitute' ? `change ${o.a} to ${o.b}` : o.op === 'delete' ? `delete ${o.a}` : `insert ${o.b}`)).join(', ') : 'the words are the same'}. The emerald path traces it back from the corner. ${cells} cells, each from three others: O(mn) work, against an exponential number of alignments.`;
  } else callout = `The longest common subsequence is “${lcs!.lcs}”, ${answer} letters, read off the diagonal steps of the emerald path. Diff tools compare files the same way, line by line.`;

  const size = 'w-5 h-6 sm:w-7 sm:h-7';
  return (
    <DemoFrame>
      <div ref={ref} className="overflow-x-auto p-2" style={{ background: INK.background }}>
        <table className="mx-auto border-separate font-mono text-[11px] tabular-nums" style={{ borderSpacing: 2, color: INK.text }} aria-label={mode === 'edit' ? 'Edit distance table' : 'Longest common subsequence table'}>
          <thead>
            <tr>
              <th className={size} />
              <th className={size} />
              {B.map((ch, j) => (
                <th key={j} className={`${size} font-normal`} style={{ color: cur && cur[1] === j + 1 ? INK.current : INK.dim }}>
                  {ch === ' ' ? '␣' : ch}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <th className={`${size} font-normal`} style={{ color: cur && cur[0] === i ? INK.current : INK.dim }}>
                  {i === 0 ? '' : A[i - 1] === ' ' ? '␣' : A[i - 1]}
                </th>
                {row.map((v, j) => {
                  const key = `${i},${j}`;
                  const isCur = cur && cur[0] === i && cur[1] === j;
                  const bg = isCur ? INK.current : path.has(key) ? INK.done : sources.has(key) ? INK.frontier : INK.panelLight;
                  const dark = isCur || path.has(key) || sources.has(key);
                  return (
                    <td key={j} className={`${size} rounded text-center`} style={{ background: bg, color: dark ? INK.background : INK.text }}>
                      {filled(i, j) ? v : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Problem"
          options={[
            { value: 'edit', label: 'Edit distance' },
            { value: 'lcs', label: 'Longest common subsequence' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField label={`First word (rows, up to ${MAX})`} value={a} onChange={setA} maxLength={MAX} />
          <TextField label={`Second word (columns, up to ${MAX})`} value={b} onChange={setB} maxLength={MAX} />
        </div>
        <StepControls stepper={stepper} label="cells" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={done ? answer : '–'} label={mode === 'edit' ? 'edit distance' : 'common subsequence length'} />
          <DemoStat value={`${Math.min(k, cells)} / ${cells}`} label="cells filled" />
          <DemoStat value={rows && cols ? `${rows} × ${cols}` : '–'} label="table size" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Yellow: the cell being filled. Sky blue: the three cells it is computed from. Emerald: the path back from the bottom-right corner once the table is full.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
