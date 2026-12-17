'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { parseTM, TM_PRESETS, TmError, TmRun, type TuringMachine } from '@/lib/computation/turing';
import { CodeField, WordField } from '../shared/CodeField';
import { StateDiagram } from '../shared/StateDiagram';
import { TapeView } from '../shared/TapeView';
import { INK } from '../shared/palette';
import { tmDiagram } from './tmDiagram';

/**
 * A Turing machine you can edit and run: the rules as text, an input word, the tape with its head,
 * and the machine's state diagram with the current state and the rule about to fire lit up.
 */

const MAX_INPUT = 40;
const RUN_CAP = 10_000;

const moveWord = (m: string) => (m === 'L' ? 'moves left' : m === 'R' ? 'moves right' : 'stays put');

function parse(text: string): { machine: TuringMachine | null; error: string | null } {
  try {
    const machine = parseTM(text);
    if (machine.tapes !== 1) return { machine: null, error: 'this editor runs one-tape machines: read and write one symbol per rule' };
    if (machine.states.length > 30) return { machine: null, error: 'at most 30 states here' };
    return { machine, error: null };
  } catch (e) {
    return { machine: null, error: e instanceof TmError ? `line ${e.line}: ${e.message}` : 'could not read the rules' };
  }
}

export function MachineEditorDemo() {
  const [presetId, setPresetId] = useState<string>(TM_PRESETS[0].id);
  const preset = TM_PRESETS.find((p) => p.id === presetId);
  const [text, setText] = useState(TM_PRESETS[0].text);
  const [input, setInput] = useState(TM_PRESETS[0].input);
  const [, setVersion] = useState(0);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const { machine, error } = useMemo(() => parse(text), [text]);
  const inputError = input.length > MAX_INPUT ? `at most ${MAX_INPUT} symbols` : /\s/.test(input) ? 'no spaces in the input' : input.includes('*') ? '* is the wildcard in rules, not a tape symbol' : null;
  const runRef = useRef<{ key: string; run: TmRun } | null>(null);
  const key = `${text}\u0000${input}`;
  if (machine && !inputError && runRef.current?.key !== key) runRef.current = { key, run: new TmRun(machine, input) };
  const run = machine && !inputError ? runRef.current!.run : null;

  const bump = () => setVersion((v) => v + 1);
  const acc = useRef(0);
  useLoop(box, playing && run !== null, (dt) => {
    if (!run) return;
    acc.current += dt * 6;
    const k = Math.floor(acc.current);
    if (k > 0) {
      acc.current -= k;
      run.run(k);
      if (run.halted || run.steps >= RUN_CAP) setPlaying(false);
      bump();
    }
  });

  const choose = (id: string) => {
    const p = TM_PRESETS.find((q) => q.id === id)!;
    setPresetId(id);
    setText(p.text);
    setInput(p.input);
    setPlaying(false);
  };
  const reset = () => {
    if (machine && !inputError) runRef.current = { key, run: new TmRun(machine, input) };
    setPlaying(false);
    bump();
  };

  const diagram = useMemo(() => (machine ? tmDiagram(machine) : null), [machine]);
  const snap = run?.snapshot(25);
  const rule = snap?.rule ?? null;
  const stateIndex = machine && run ? machine.states.indexOf(run.state) : -1;
  const ruleEdge = machine && rule ? ([[machine.states.indexOf(rule.state), machine.states.indexOf(rule.next)]] as const) : [];
  const stuck = run !== null && !run.halted && run.steps >= RUN_CAP;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  if (!run || !machine || !snap) {
    callout = error ? 'Fix the rule text to run the machine. Each line is: state read -> next write move, for example carry 1 -> carry 0 L.' : `Fix the input: ${inputError}.`;
    tone = 'rose';
  } else if (run.halted) {
    const out = run.output();
    const verdict = run.accepted ? 'accepted' : run.rejected ? 'rejected' : 'halted';
    tone = run.accepted || (machine.accept.length === 0 && !run.rejected) ? 'emerald' : 'rose';
    callout = `Halted after ${run.steps} step${run.steps === 1 ? '' : 's'} in state ${run.state} (${verdict}), because no rule covers state ${run.state} reading “${run.cell(0, run.head()) === machine.blank ? 'blank' : run.cell(0, run.head())}”. The tape now reads ${out ? `“${out}”` : 'blank'}.${presetId === 'increment' && /^[01]+$/.test(input) && run.accepted ? ` In binary, ${input} is ${parseInt(input, 2)} and ${out} is ${parseInt(out, 2)}.` : ''}`;
  } else if (stuck) {
    tone = 'orange';
    callout = `Still running after ${RUN_CAP.toLocaleString('en-US')} steps, so the demo stopped it. A machine can run for ever; nothing in the rules forbids it.`;
  } else if (rule) {
    const read = run.cell(0, run.head());
    callout = `${run.steps === 0 ? 'Start: ' : `Step ${run.steps}: `}in state ${run.state} reading ${read === machine.blank ? 'a blank' : `“${read}”`}, the rule on line ${rule.line} writes ${rule.write === '*' ? 'the same symbol' : rule.write === machine.blank ? 'a blank' : `“${rule.write}”`}, ${moveWord(rule.moves[0])} and ${rule.next === rule.state ? `stays in ${rule.state}` : `goes to ${rule.next}`}.`;
  } else callout = '';

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {run && snap ? (
          <TapeView cells={snap.windows[0].cells} from={snap.windows[0].from} head={snap.heads[0]} state={snap.state} blank={machine!.blank} label={`The tape, with the head in state ${snap.state} outlined in yellow.`} />
        ) : (
          <div className="flex h-16 items-center justify-center text-sm" style={{ color: INK.dim }}>
            No machine to run yet.
          </div>
        )}
        {diagram && (
          <>
            <StateDiagram
              states={diagram.states}
              edges={diagram.edges}
              start={diagram.start}
              active={stateIndex >= 0 ? [stateIndex] : []}
              activeEdges={ruleEdge}
              label="The machine's state diagram. Each arrow is labelled read→write,move; the current state and the rule about to fire are yellow."
              aspect={0.5}
              minHeight={200}
            />
            {diagram.legend.length > 0 && (
              <p className="text-xs" style={{ color: INK.dim }}>
                {diagram.legend.join(' · ')}
              </p>
            )}
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Machine" options={TM_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={presetId} onValueChange={choose} />
        <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
          <CodeField label="Rules (state read -> next write move)" value={text} onChange={(t) => { setText(t); setPlaying(false); }} error={error} rows={9} />
          <div className="space-y-3">
            <WordField label="Input on the tape" value={input} onChange={(t) => { setInput(t); setPlaying(false); }} error={inputError} />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => { run?.step(); bump(); }} disabled={!run || run.halted || stuck}>
                Step
              </ActionButton>
              <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={!run || run.halted || stuck}>
                {playing ? 'Pause' : 'Play'}
              </ActionButton>
              <ActionButton onClick={() => { run?.run(RUN_CAP - (run?.steps ?? 0)); setPlaying(false); bump(); }} disabled={!run || run.halted || stuck}>
                Run to the end
              </ActionButton>
              <ActionButton onClick={reset}>Reset</ActionButton>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={run ? run.steps : '–'} label="Steps" />
              <DemoStat value={run ? run.state : '–'} label="State" />
              <DemoStat value={run ? (run.halted ? (run.accepted ? 'accept' : run.rejected ? 'reject' : 'halt') : 'running') : '–'} label="Status" tone={run?.halted ? (run.accepted ? 'emerald' : run.rejected ? 'rose' : undefined) : undefined} />
            </div>
          </div>
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          {preset && text === preset.text ? `${preset.note} ` : 'Your edited machine. '}_ is the blank; * in a read matches any symbol and in a write keeps the symbol. A machine halts when no rule fits; runs stop at {RUN_CAP.toLocaleString('en-US')} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
