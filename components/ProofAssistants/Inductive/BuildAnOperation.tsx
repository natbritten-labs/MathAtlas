'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { numeral } from '@/lib/proof-assistants/print';
import { STARTS, STEPS, nameOf, recipe, sourceOf } from '@/lib/proof-assistants/recipes';
import { run } from '@/lib/proof-assistants/reduce';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { Board, Box, Code } from '../shared/Kit';
import { INK } from '../shared/palette';

const SIZE = 6;
const short = (v: number) => (v < 100_000 ? String(v) : `10^${Math.floor(Math.log10(v))}`);

export function BuildAnOperation() {
  const [a, setA] = useState('0');
  const [b, setB] = useState('ih + m');
  const [at, setAt] = useState<[number, number]>([2, 3]);
  const start = STARTS.find((s) => s.text === a)!;
  const step = STEPS.find((s) => s.text === b)!;
  const [m, n] = at;
  const kernel = useMemo(() => checkFile(sourceOf(start, step), arithmeticKernel()).kernel, [start, step]);
  const trace = useMemo(() => run(readTerm(`mine ${m} ${n}`, kernel).term, kernel, 1500), [kernel, m, n]);
  const by = trace.finished ? numeral(trace.result) : null;
  const path = Array.from({ length: n + 1 }, (_, k) => recipe(start, step, m, k));
  const name = nameOf(start, step);
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-3 sm:grid-cols-2">
          <Box tone={INK.type} title="Your function"><Code text={sourceOf(start, step)} /></Box>
          <div className="overflow-x-auto">
            <table className="mx-auto border-separate border-spacing-0.5 text-center font-mono text-xs" aria-label="Values of the function">
              <thead><tr><th scope="col" className="px-1 text-left font-normal" style={{ color: INK.dim }}>m \ n</th>{Array.from({ length: SIZE }, (_, j) => <th key={j} scope="col" style={{ color: INK.known }}>{j}</th>)}</tr></thead>
              <tbody>
                {Array.from({ length: SIZE }, (_, i) => (
                  <tr key={i}>
                    <th scope="row" style={{ color: INK.goal }}>{i}</th>
                    {Array.from({ length: SIZE }, (_, j) => (
                      <td key={j} className="p-0">
                        <button type="button" aria-pressed={i === m && j === n} aria-label={`m ${i}, n ${j}, value ${recipe(start, step, i, j)}`} onClick={() => setAt([i, j])} className="h-8 min-w-9 rounded px-1 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i === m && j === n ? INK.picked : i === m && j < n ? 'rgba(254, 240, 138, 0.18)' : INK.panel, color: i === m && j === n ? INK.background : INK.text }}>{short(recipe(start, step, i, j))}</button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <Box tone={INK.picked} title={`Working out m = ${m}, n = ${n}`}>
          <p className="font-mono text-sm" style={{ overflowWrap: 'anywhere' }}>{path.map(short).join(' → ')}</p>
          <p className="mt-1 text-xs" style={{ color: INK.dim }}>{by !== null ? `The kernel gets ${by}, in ${trace.steps} steps.` : 'The kernel stops at its step limit here, because it counts in single units.'}</p>
        </Box>
      </Board>
      <DemoControls>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">When n is zero, answer</p>
          <OptionGroup aria-label="When n is zero" options={STARTS.map((s) => ({ value: s.text, label: s.text }))} value={a} onValueChange={setA} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">When n is the successor of k, and ih is the answer for k, answer</p>
          <OptionGroup aria-label="When n is a successor" options={STEPS.map((s) => ({ value: s.text, label: s.text }))} value={b} onValueChange={setB} />
        </div>
        <DemoCallout>{start.says}, then for each step up to n: {step.says}. You have defined {name}.</DemoCallout>
        <DemoNote>Try to find addition, powers, factorials and the triangular numbers. The name is recognized by comparing 49 values, which is evidence and not a proof.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
