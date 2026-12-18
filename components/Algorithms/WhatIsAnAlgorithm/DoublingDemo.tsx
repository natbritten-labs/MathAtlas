'use client';

import React, { useMemo, useRef } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { doublingMultiply, parseWhole } from '@/lib/algorithms/core/euclid';
import { INK } from '../shared/palette';
import { TextField } from '../shared/TextField';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const fmt = (v: number | bigint) => v.toLocaleString('en-GB');

/**
 * Multiplication by doubling and halving. Each row halves y (dropping any remainder) and doubles
 * x; when y is odd, x is added to the running total first. The invariant total + x·y = a·b is
 * checked on every row, so when y reaches 0 the total must be a·b.
 */
export function DoublingDemo() {
  const [aText, setAText] = React.useState('37');
  const [bText, setBText] = React.useState('45');
  const pa = parseWhole(aText, 1e9);
  const pb = parseWhole(bText, 1e6);
  const errA = 'error' in pa ? pa.error : null;
  const errB = 'error' in pb ? pb.error : null;
  const a = 'value' in pa ? pa.value : 0;
  const b = 'value' in pb ? pb.value : 0;
  const run = useMemo(() => (errA || errB ? null : doublingMultiply(a, b)), [errA, errB, a, b]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run ? run.steps.length : 0, run, 1);
  const k = stepper.step;
  const target = BigInt(a) * BigInt(b);
  const total = run ? (k < run.steps.length ? BigInt(run.steps[k].acc) : run.product) : BigInt(0);

  let callout: React.ReactNode;
  if (!run) callout = 'Enter two whole numbers.';
  else if (!run.steps.length) callout = `y is 0 already, so the total 0 is the answer: ${fmt(a)} × 0 = 0.`;
  else if (k === 0)
    callout = `Before any step the total is 0, x = ${fmt(a)} and y = ${fmt(b)}, so total + x·y = ${fmt(target)}, the product we want. Every step keeps that sum fixed.`;
  else if (k < run.steps.length) {
    const s = run.steps[k - 1];
    callout = s.added
      ? `y = ${fmt(s.y)} was odd, so x = ${fmt(s.x)} went into the total; then x doubled and y halved. Check: ${fmt(run.steps[k].acc)} + ${fmt(run.steps[k].x)} × ${fmt(run.steps[k].y)} = ${fmt(target)}.`
      : `y = ${fmt(s.y)} was even, so x doubled and y halved with nothing added: 2x × y/2 is still x·y. The sum is still ${fmt(target)}.`;
  } else
    callout = `y has reached 0, so x·y = 0 and the invariant says the total is the product: ${fmt(a)} × ${fmt(b)} = ${fmt(run.product)}, in ${run.steps.length} halvings, one per binary digit of ${fmt(b)}.`;

  return (
    <DemoFrame>
      <div ref={ref} className="overflow-x-auto p-3" style={{ background: INK.background }}>
        <table className="w-full min-w-[22rem] font-mono text-xs sm:text-sm" aria-label="Doubling and halving table">
          <thead>
            <tr style={{ color: INK.dim }}>
              <th className="px-2 text-right font-normal">x (doubles)</th>
              <th className="px-2 text-right font-normal">y (halves)</th>
              <th className="px-2 text-center font-normal">odd?</th>
              <th className="px-2 text-right font-normal">total</th>
              <th className="px-2 text-right font-normal">total + x·y</th>
            </tr>
          </thead>
          <tbody>
            {run?.steps.slice(0, Math.min(k + 1, run.steps.length)).map((s, i) => {
              const live = i === k;
              return (
                <tr key={i} style={{ color: live ? INK.current : INK.text, background: live ? 'rgba(253,224,71,0.08)' : undefined }}>
                  <td className="px-2 text-right">{fmt(s.x)}</td>
                  <td className="px-2 text-right">{fmt(s.y)}</td>
                  <td className="px-2 text-center" style={{ color: s.added ? INK.moving : INK.faint }}>
                    {s.added ? 'add x' : '–'}
                  </td>
                  <td className="px-2 text-right">{fmt(s.acc)}</td>
                  <td className="px-2 text-right" style={{ color: INK.done }}>
                    {fmt(BigInt(s.acc) + BigInt(s.x) * BigInt(s.y))}
                  </td>
                </tr>
              );
            })}
            {run && k === run.steps.length && run.steps.length > 0 && (
              <tr style={{ color: INK.done }}>
                <td className="px-2 text-right">{fmt(BigInt(run.steps[run.steps.length - 1].x) * BigInt(2))}</td>
                <td className="px-2 text-right">0</td>
                <td className="px-2 text-center">stop</td>
                <td className="px-2 text-right">{fmt(run.product)}</td>
                <td className="px-2 text-right">{fmt(run.product)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="a (up to 10⁹)" value={aText} onChange={setAText} error={errA} numeric />
          <TextField label="b (up to 10⁶)" value={bText} onChange={setBText} error={errB} numeric />
        </div>
        <StepControls stepper={stepper} label="halvings" showSpeed={false} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat className={WRAP_STAT} value={fmt(total)} label="running total" />
          <DemoStat className={WRAP_STAT} value={fmt(target)} label="a × b" />
          <DemoStat value={run ? run.steps.length : '–'} label="steps (binary digits of b)" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The green column is the invariant, total + x·y, recomputed on every row. It never changes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
