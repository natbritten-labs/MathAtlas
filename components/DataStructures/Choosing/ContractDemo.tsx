'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ADT_IMPLS, findCounterexample, makeAdt, referenceAnswers, type AdtImplName, type AdtOp } from '@/lib/data-structures/workload';
import { INK } from '../shared/palette';

const TRIALS = 1000;
const START: AdtOp[] = [
  { kind: 'add', value: 1 },
  { kind: 'add', value: 2 },
  { kind: 'add', value: 3 },
];

/** Drive an implementation of a stack or queue by hand, compare it with the contract, or test it on random sequences. */
export function ContractDemo() {
  const [name, setName] = useState<AdtImplName>('queue-two-stacks');
  const [ops, setOps] = useState<AdtOp[]>(START);
  const [tested, setTested] = useState<'pass' | 'fail' | null>(null);
  const chosen = ADT_IMPLS.find((a) => a.value === name)!;
  const { answers, state } = useMemo(() => {
    const impl = makeAdt(name);
    const out: (number | null)[] = [];
    for (const op of ops) {
      if (op.kind === 'add') impl.add(op.value);
      else out.push(impl.remove());
    }
    return { answers: out, state: impl.state() };
  }, [name, ops]);
  const want = useMemo(() => referenceAnswers(chosen.adt, ops), [chosen.adt, ops]);
  const bad = answers.findIndex((a, i) => a !== want[i]);
  const added = ops.filter((o) => o.kind === 'add').length;
  let removes = 0;
  const act = (op: AdtOp) => {
    setOps((o) => [...o, op]);
    setTested(null);
  };
  const test = () => {
    const c = findCounterexample(name, TRIALS, 5);
    setTested(c ? 'fail' : 'pass');
    if (c) setOps(c);
  };
  const rule = chosen.adt === 'stack' ? 'the newest item comes out first' : 'the oldest item comes out first';
  return (
    <DemoFrame>
      <div className="space-y-3 p-3 text-xs" style={{ background: INK.background, color: INK.text }}>
        {state.map((s) => (
          <div key={s.label}>
            <div className="mb-1" style={{ color: INK.dim }}>
              {s.label}
            </div>
            <div className="flex min-h-[30px] flex-wrap gap-1 font-mono font-semibold">
              {s.cells.map((c, i) => (
                <span key={i} className="flex h-7 min-w-7 items-center justify-center rounded px-1" style={{ background: c === null ? INK.empty : INK.item, color: c === null ? INK.faint : INK.background }}>
                  {c ?? '·'}
                </span>
              ))}
              {!s.cells.length && <span style={{ color: INK.faint }}>empty</span>}
            </div>
          </div>
        ))}
        <div>
          <div className="mb-1" style={{ color: INK.dim }}>
            what happened
          </div>
          <div className="flex min-h-[30px] flex-wrap gap-1 font-mono">
            {ops.map((op, i) => {
              if (op.kind === 'add') return <span key={i} className="rounded px-1.5 py-1" style={{ background: INK.panelLight }}>{`+${op.value}`}</span>;
              const k = removes++;
              const ok = answers[k] === want[k];
              return (
                <span key={i} className="rounded px-1.5 py-1 font-semibold" style={{ background: ok ? INK.done : INK.wrong, color: INK.background }}>
                  {`→${answers[k] ?? 'none'}`}
                  {!ok && ` not ${want[k] ?? 'none'}`}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Implementation">
          {ADT_IMPLS.map((a) => (
            <ActionButton
              key={a.value}
              primary={a.value === name}
              aria-pressed={a.value === name}
              onClick={() => {
                setName(a.value);
                setTested(null);
              }}
            >
              {a.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <ActionButton onClick={() => act({ kind: 'add', value: added + 1 })} disabled={ops.length >= 40}>
            Add {added + 1}
          </ActionButton>
          <ActionButton onClick={() => act({ kind: 'remove' })} disabled={ops.length >= 40}>
            Remove
          </ActionButton>
          <ActionButton
            onClick={() => {
              setOps([]);
              setTested(null);
            }}
          >
            Start again
          </ActionButton>
          <ActionButton onClick={test}>Test on {TRIALS.toLocaleString('en-US')} random sequences</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ops.length} label="operations" />
          <DemoStat value={answers.length} label="answers given" />
          <DemoStat value={bad < 0 ? 'kept' : 'broken'} label="the contract so far" alarming={bad >= 0} />
        </div>
        <DemoCallout tone={bad >= 0 ? 'rose' : undefined}>
          {tested === 'fail'
            ? `The test found a sequence that breaks the contract: removal number ${bad + 1} gave ${answers[bad] ?? 'nothing'}, and a ${chosen.adt} must give ${want[bad] ?? 'nothing'}. It moves new items onto the out-stack while older ones are still there.`
            : tested === 'pass'
              ? `${TRIALS.toLocaleString('en-US')} random sequences, and every answer matched. Testing cannot prove the code right, but a program using it through add and remove has no way to tell it from any other ${chosen.adt} that passes.`
              : bad >= 0
                ? `Contract broken: removal number ${bad + 1} gave ${answers[bad] ?? 'nothing'}, but ${rule}, so it should be ${want[bad] ?? 'nothing'}.`
                : `The contract of a ${chosen.adt}: ${rule}. How the items are laid out inside is the implementation’s own business.`}
        </DemoCallout>
        <DemoNote>Cyan: what the implementation holds inside. Green: an answer that keeps the contract. Rose: one that breaks it. Switching implementation replays the same operations.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
