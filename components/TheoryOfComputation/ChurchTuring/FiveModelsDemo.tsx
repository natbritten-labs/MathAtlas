'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { counterRun } from '@/lib/computation/counter';
import { LAMBDA_TERM, MODELS, runModel, startTwoCounter, tmInput, twoCounterValue, type Model, type ModelResult, type Op, type TwoCounterRun } from '@/lib/computation/models';
import { INK } from '../shared/palette';

/**
 * One function, five machines. The reader picks addition or multiplication and two numbers; a
 * Turing machine, a register machine, Minsky's two-counter machine, a μ-recursive definition and a
 * λ-term each compute the answer for real, and the table shows each answer and its step count.
 * The two-counter machine can need tens of millions of steps, so it runs in chunks.
 */

const TWO_COUNTER_CAP = 100_000_000;
const CHUNK = 2_000_000;

const WHAT: Record<Model, (op: Op, a: number, b: number) => string> = {
  tm: (op, a, b) => `tape ${tmInput(op, a, b) || '(blank)'}`,
  register: (op) => (op === 'add' ? '3 instructions: move b into a' : '7 instructions: add b to c, a times'),
  twoCounter: () => 'x = 2^a·3^b, one scratch counter',
  mu: (op) => (op === 'add' ? 'add(x, y+1) = S(add(x, y))' : 'mult(x, y+1) = add(mult(x, y), x)'),
  lambda: (op, a, b) => LAMBDA_TERM(op, a, b),
};

interface TwoState {
  run: TwoCounterRun;
}

export function FiveModelsDemo({ twoCounterCap = TWO_COUNTER_CAP }: { twoCounterCap?: number }) {
  const [op, setOp] = useState<Op>('mult');
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const max = op === 'add' ? 6 : 4;
  const x = Math.min(a, max);
  const y = Math.min(b, max);
  const box = useRef<HTMLDivElement>(null);

  const quick = useMemo(() => {
    const out: Partial<Record<Model, ModelResult>> = {};
    for (const m of MODELS) if (m.id !== 'twoCounter') out[m.id] = runModel(m.id, op, x, y);
    return out;
  }, [op, x, y]);

  const start = useMemo<TwoState>(() => ({ run: startTwoCounter(op, x, y) }), [op, x, y]);
  const advance = useCallback(
    (s: TwoState) => {
      counterRun(s.run.program, s.run.state, Math.min(CHUNK, twoCounterCap - s.run.state.steps));
      return { run: s.run };
    },
    [twoCounterCap],
  );
  const running = useCallback((s: TwoState) => !s.run.state.halted && s.run.state.steps < twoCounterCap, [twoCounterCap]);
  const two = usePausableRun(box, start, advance, running, 30);
  const twoDone = two.run.state.halted;
  const results: Record<Model, ModelResult & { pending?: boolean }> = {
    ...(quick as Record<Model, ModelResult>),
    twoCounter: { value: twoDone ? twoCounterValue(op, two.run) : null, steps: two.run.state.steps, stop: twoDone ? 'done' : 'cap', pending: !twoDone && two.run.state.steps < twoCounterCap },
  };

  const expected = op === 'add' ? x + y : x * y;
  const finished = MODELS.filter((m) => results[m.id].value !== null);
  const allAgree = finished.every((m) => results[m.id].value === expected);
  const maxSteps = Math.max(...MODELS.map((m) => results[m.id].steps), 1);
  const sym = op === 'add' ? '+' : '×';
  const packedDigits = two.run.start.toString().length;

  let callout: string;
  if (results.twoCounter.pending) callout = `Four models agree already: ${x} ${sym} ${y} = ${expected}. The two-counter machine is still working, ${two.run.state.steps.toLocaleString('en-US')} steps in; it can only add and subtract one, on a single number that encodes every register.`;
  else if (!twoDone) callout = `Four models agree: ${x} ${sym} ${y} = ${expected}. The two-counter machine gave up at the demo's cap of ${twoCounterCap.toLocaleString('en-US')} steps: its packed number starts with ${packedDigits} digit${packedDigits === 1 ? '' : 's'} and grows to 5 to the power of the answer and beyond. It would get there; this page will not wait.`;
  else if (allAgree) callout = `All five agree: ${x} ${sym} ${y} = ${expected}. Their step counts run from ${Math.min(...MODELS.map((m) => results[m.id].steps)).toLocaleString('en-US')} to ${results.twoCounter.steps.toLocaleString('en-US')}, but none of them computes anything the others cannot.`;
  else callout = 'The models disagree, which would be a bug in this page.';

  return (
    <DemoFrame>
      <div ref={box} className="overflow-x-auto p-3" style={{ background: INK.background, color: INK.text }}>
        <table className="w-full text-sm" aria-label="Each model's answer and step count">
          <thead>
            <tr className="text-left text-xs" style={{ color: INK.dim }}>
              <th className="py-1 pr-2 font-normal">model</th>
              <th className="py-1 pr-2 font-normal">answer</th>
              <th className="py-1 pr-2 text-right font-normal">steps</th>
              <th className="w-1/3 py-1 font-normal">steps, log scale</th>
            </tr>
          </thead>
          <tbody>
            {MODELS.map((m) => {
              const r = results[m.id];
              const frac = Math.log10(r.steps + 1) / Math.log10(maxSteps + 1);
              const colour = r.value === null ? INK.open : r.value === expected ? INK.accept : INK.reject;
              return (
                <tr key={m.id} className="border-t" style={{ borderColor: INK.grid }}>
                  <td className="py-1.5 pr-2 align-top">
                    <div style={{ color: INK.machine }}>{m.label}</div>
                    <div className="text-xs [overflow-wrap:break-word]" style={{ color: INK.dim }}>
                      {WHAT[m.id](op, x, y)}
                    </div>
                  </td>
                  <td className="py-1.5 pr-2 align-top font-mono text-base" style={{ color: colour }}>
                    {r.value === null ? (r.pending ? '…' : 'gave up') : r.value}
                  </td>
                  <td className="py-1.5 pr-2 text-right align-top font-mono tabular-nums">{r.steps.toLocaleString('en-US')}</td>
                  <td className="py-1.5 align-top">
                    <div className="mt-1.5 h-2 rounded" style={{ width: `${Math.max(2, 100 * frac)}%`, background: colour, opacity: 0.8 }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={[{ value: 'add', label: 'a + b' }, { value: 'mult', label: 'a × b' }]} value={op} onValueChange={setOp} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="a" value={x} min={0} max={max} onValueChange={(v) => setA(Math.round(v))} />
          <LabeledSlider label="b" value={y} min={0} max={max} onValueChange={(v) => setB(Math.round(v))} />
        </div>
        <DemoCallout tone={results.twoCounter.pending ? 'teal' : !twoDone ? 'orange' : allAgree ? 'emerald' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          A step is one move of the Turing machine’s head, one register instruction, one use of zero, successor or a projection, or one β-reduction. The steps are not comparable
          units; the answers are. The two-counter machine runs in chunks while the demo is on screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
