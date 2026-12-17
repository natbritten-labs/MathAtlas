'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ADDITION_TABLE, addByTable, binaryInputError } from '@/lib/computation/first-machines';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * Binary addition carried out by looking up one of eight rules per column, right to left. The
 * person (or circuit) doing it needs no idea of number: only "find the row with these three bits,
 * write its sum digit, carry its carry".
 */

export function RuleTableAdditionDemo() {
  const [x, setX] = useState('1011');
  const [y, setY] = useState('110');
  const [done, setDone] = useState(0);
  const errX = binaryInputError(x);
  const errY = binaryInputError(y);
  const run = useMemo(() => (errX || errY ? null : addByTable(x, y)), [x, y, errX, errY]);
  const width = run ? run.top.length : 0;
  const steps = Math.min(done, width);
  const finished = run !== null && steps === width;

  const setInput = (which: 'x' | 'y', v: string) => {
    const clean = v.replace(/\s/g, '');
    if (which === 'x') setX(clean);
    else setY(clean);
    setDone(0);
  };

  // Columns of the written sum: index from the left over width + 1 positions (room for a final carry).
  const cols = width + 1;
  const cell = (s: string, i: number) => s[i - (cols - s.length)] ?? '';
  const carries = run ? run.steps.slice(0, steps).map((s) => ADDITION_TABLE[s.rule].carryOut) : [];
  const sumDigits = run ? run.steps.slice(0, steps).map((s) => ADDITION_TABLE[s.rule].sum) : [];
  const activeColumn = run && !finished ? width - 1 - steps : -1;
  const lastRule = run && steps > 0 ? run.steps[steps - 1].rule : null;
  const nextRule = run && !finished ? run.steps[steps].rule : null;

  const carryRow = Array.from({ length: cols }, (_, i) => {
    // A carry produced by column c (from the right) sits above column c + 1.
    const fromRight = cols - 1 - i - 1;
    return fromRight >= 0 && fromRight < carries.length && carries[fromRight] ? '1' : '';
  });
  const sumRow = Array.from({ length: cols }, (_, i) => {
    const fromRight = cols - 1 - i;
    if (fromRight < sumDigits.length) return String(sumDigits[fromRight]);
    if (finished && fromRight === width && run!.result.length > width) return '1';
    return '';
  });

  let callout: React.ReactNode;
  if (!run) callout = 'Type two binary numbers to add.';
  else if (finished) {
    const a = BigInt('0b' + x);
    const b = BigInt('0b' + y);
    callout = (
      <>
        Done in {width} lookups: {x} + {y} = {run.result}. In decimal that is {a.toString()} + {b.toString()} = {(a + b).toString()}. Every step was a table lookup.
      </>
    );
  } else if (steps === 0) callout = 'Start at the right-hand column with carry 0. Press Step: the yellow row of the table is the one that matches the column’s two digits and the carry.';
  else {
    const r = ADDITION_TABLE[lastRule!];
    callout = `Column ${steps}: digits ${r.a} and ${r.b} with carry ${r.carryIn} match row ${r.a}${r.b}${r.carryIn}. Write ${r.sum}, carry ${r.carryOut} to the next column.`;
  }

  const box = 'inline-flex h-7 w-7 items-center justify-center font-mono text-base';
  const colStyle = (i: number): React.CSSProperties => (activeColumn >= 0 && i === activeColumn + 1 ? { background: 'rgba(253, 224, 71, 0.16)' } : {});

  return (
    <DemoFrame>
      <div className="flex flex-wrap items-start gap-6 p-3" style={{ background: INK.background }}>
        <div className="overflow-x-auto" role="img" aria-label={run ? `Column addition of ${x} and ${y}` : 'Column addition'}>
          {run && (
            <div className="space-y-0.5">
              {[
                { name: 'carry', row: carryRow, colour: INK.stack },
                { name: '', row: Array.from({ length: cols }, (_, i) => cell(run.top, i)), colour: INK.symbol },
                { name: '+', row: Array.from({ length: cols }, (_, i) => cell(run.bottom, i)), colour: INK.symbol },
                { name: '=', row: sumRow, colour: INK.accept },
              ].map(({ name, row, colour }, r) => (
                <div key={r} className="flex items-center" style={{ borderTop: r === 3 ? `1px solid ${INK.axis}` : undefined }}>
                  <span className="w-12 pr-2 text-right text-xs" style={{ color: INK.dim }}>
                    {name}
                  </span>
                  {row.map((c, i) => (
                    <span key={i} className={box} style={{ color: colour, ...colStyle(i) }}>
                      {c}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
        <table className="font-mono text-xs" aria-label="The eight rules of binary addition">
          <thead>
            <tr style={{ color: INK.dim }}>
              <th className="px-1.5 font-normal">top</th>
              <th className="px-1.5 font-normal">bottom</th>
              <th className="px-1.5 font-normal">carry</th>
              <th className="px-1.5 font-normal">→ write</th>
              <th className="px-1.5 font-normal">carry</th>
            </tr>
          </thead>
          <tbody>
            {ADDITION_TABLE.map((r, k) => {
              const live = k === nextRule;
              const used = k === lastRule && !live;
              return (
                <tr key={k} style={{ color: live ? INK.current : used ? INK.machine : INK.text, background: live ? 'rgba(253, 224, 71, 0.12)' : undefined }}>
                  <td className="px-1.5 text-center">{r.a}</td>
                  <td className="px-1.5 text-center">{r.b}</td>
                  <td className="px-1.5 text-center">{r.carryIn}</td>
                  <td className="px-1.5 text-center">{r.sum}</td>
                  <td className="px-1.5 text-center">{r.carryOut}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <WordField label="Top number (binary)" value={x} onChange={(v) => setInput('x', v)} error={errX} />
          <WordField label="Bottom number (binary)" value={y} onChange={(v) => setInput('y', v)} error={errY} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setDone((d) => Math.min(width, d + 1))} disabled={!run || finished}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setDone(width)} disabled={!run || finished}>
            Finish
          </ActionButton>
          <ActionButton onClick={() => setDone(0)} disabled={steps === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${steps} / ${width}`} label="columns done" />
          <DemoStat value={8} label="rules in the table" />
          <DemoStat value={finished ? run!.result : '…'} label="sum" tone={finished ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The yellow row is the rule for the next column; the teal row is the one just used. Inputs up to 24 binary digits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
