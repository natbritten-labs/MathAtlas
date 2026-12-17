'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TM_PRESETS, TmRun, parseTM, type TmRule } from '@/lib/computation/turing';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { TapeView } from '../shared/TapeView';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * A tiny Turing machine stepped by hand: binary increment or unary addition. The rule about to be
 * used is highlighted in its table, so each step is a lookup anyone could do without knowing what
 * the machine is for.
 */

type Id = 'increment' | 'addition';
const MAX_INPUT = 16;
const STEP_CAP = 400;

const ALLOWED: Record<Id, RegExp> = { increment: /^[01]*$/, addition: /^[1+]*$/ };

function inputError(id: Id, s: string): string | null {
  if (s.length > MAX_INPUT) return `keep the input to ${MAX_INPUT} symbols`;
  if (!ALLOWED[id].test(s)) return id === 'increment' ? 'use only the digits 0 and 1' : 'use only 1s and one +, like 111+11';
  // The machine turns the + into a 1 and erases one 1, so without a + it would lose a 1.
  if (id === 'addition' && (s.match(/\+/g) ?? []).length !== 1) return 'use one + sign between the two blocks of 1s';
  return null;
}

const describeRule = (r: TmRule) => `in state ${r.state}, reading ${r.read === '_' ? 'a blank' : r.read}: write ${r.write === '_' ? 'a blank' : r.write}, move ${r.moves[0] === 'L' ? 'left' : r.moves[0] === 'R' ? 'right' : 'nowhere'}, go to ${r.next}`;

export function HandTuringDemo() {
  const [id, setId] = useState<Id>('increment');
  const preset = TM_PRESETS.find((p) => p.id === id)!;
  const machine = useMemo(() => parseTM(preset.text), [preset.text]);
  const [input, setInput] = useState(preset.input);
  const error = inputError(id, input);
  const [, setTick] = useState(0);
  const runRef = useRef<{ key: string; run: TmRun; last: TmRule | null } | null>(null);
  const key = `${id}|${input}`;
  if (!error && (!runRef.current || runRef.current.key !== key)) runRef.current = { key, run: new TmRun(machine, input), last: null };
  const current = error ? null : runRef.current;
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const clock = useRef(0);

  const step = () => {
    if (!current || current.run.halted || current.run.steps >= STEP_CAP) {
      setPlaying(false);
      return;
    }
    current.last = current.run.ruleFor();
    current.run.step();
    setTick((t) => t + 1);
  };
  useLoop(frameRef, playing, (dt) => {
    clock.current += dt;
    if (clock.current >= 0.35) {
      clock.current = 0;
      step();
    }
  });
  const reset = () => {
    if (!error) runRef.current = { key, run: new TmRun(machine, input), last: null };
    setPlaying(false);
    setTick((t) => t + 1);
  };

  const run = current?.run;
  const snap = run?.snapshot(17);
  const next = run && !run.halted ? run.ruleFor() : null;
  const output = run?.output() ?? '';

  let callout: React.ReactNode;
  if (error || !run) callout = 'Fix the input to run the machine.';
  else if (run.halted) {
    if (id === 'increment') {
      const before = input === '' ? 0 : parseInt(input, 2);
      callout = `Halted after ${run.steps} steps. The tape reads ${output || '(blank)'}, which is ${parseInt(output || '0', 2)} in binary: ${before} + 1. The machine never knew it was counting.`;
    } else {
      const parts = input.split('+');
      callout = `Halted after ${run.steps} steps with ${run.marks(0, '1')} ones on the tape: ${parts.map((p) => p.length).join(' + ')} = ${run.marks(0, '1')}, done by swapping symbols.`;
    }
  } else if (run.steps === 0) callout = 'The head (yellow) starts on the first symbol. Press Step to look up the rule for the current state and symbol, highlighted in the table.';
  else if (current.last) callout = `Step ${run.steps}: ${describeRule(current.last)}.`;

  return (
    <DemoFrame>
      <div ref={frameRef} className="space-y-3 p-3" style={{ background: INK.background }}>
        {snap ? (
          <TapeView cells={snap.windows[0].cells} from={snap.windows[0].from} head={snap.heads[0]} state={snap.state} label={`Tape, machine in state ${snap.state}`} />
        ) : (
          <div className="h-16" />
        )}
        <div className="overflow-x-auto">
          <table className="font-mono text-xs" aria-label="Rule table">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-2 text-left font-normal">state</th>
                <th className="px-2 font-normal">reads</th>
                <th className="px-2 font-normal">writes</th>
                <th className="px-2 font-normal">moves</th>
                <th className="px-2 text-left font-normal">next state</th>
              </tr>
            </thead>
            <tbody>
              {machine.rules.map((r) => {
                const live = next === r;
                return (
                  <tr key={r.line} style={{ color: live ? INK.current : INK.text, background: live ? 'rgba(253, 224, 71, 0.12)' : undefined }}>
                    <td className="px-2">{r.state}</td>
                    <td className="px-2 text-center">{r.read}</td>
                    <td className="px-2 text-center">{r.write}</td>
                    <td className="px-2 text-center">{r.moves[0]}</td>
                    <td className="px-2" style={{ color: live ? INK.current : machine.accept.includes(r.next) ? INK.accept : undefined }}>
                      {r.next}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Id>
          aria-label="Machine"
          value={id}
          onValueChange={(v) => {
            setId(v);
            setInput(TM_PRESETS.find((p) => p.id === v)!.input);
            setPlaying(false);
          }}
          options={[
            { value: 'increment', label: 'Add one in binary' },
            { value: 'addition', label: 'Unary addition' },
          ]}
        />
        <WordField label="Input on the tape" value={input} onChange={(v) => setInput(v.replace(/\s/g, ''))} error={error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={step} disabled={!run || run.halted}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)} disabled={!run || run.halted}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run?.steps ?? 0} label="steps" />
          <DemoStat value={run?.state ?? '–'} label="state" />
          <DemoStat value={run ? (run.halted ? 'halted' : 'running') : '–'} label="status" tone={run?.halted ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>{preset.note} The underscore stands for a blank cell.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
