'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { runNFA, stateName, type Automaton } from '@/lib/computation/automata';
import { AutomatonEditor, withLayout, type EditableAutomaton } from '../shared/AutomatonEditor';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { WordStrip } from '../FiniteAutomata/WordStrip';
import { NFA_PRESETS, type NfaPresetId } from './NfaPresets';

/**
 * An NFA run the way Rabin and Scott suggested: as the set of every state it could be in. Each
 * symbol moves every live state along every matching arrow (then along ε-arrows), and the word is
 * accepted if any live state at the end is accepting.
 */

const MAX_WORD = 30;
const setText = (a: Automaton, s: readonly number[]) => (s.length ? `{${s.map((q) => stateName(a, q)).join(', ')}}` : '∅');

export function NfaRunDemo() {
  const [preset, setPreset] = useState<NfaPresetId>('third');
  const [value, setValue] = useState<EditableAutomaton>(() => withLayout(NFA_PRESETS.third.automaton));
  const [word, setWord] = useState(NFA_PRESETS.third.word);
  const [read, setRead] = useState(0);
  const a = value.automaton;
  const bad = [...word].find((c) => !a.alphabet.includes(c));
  const error = word.length > MAX_WORD ? `keep the word to ${MAX_WORD} symbols` : bad !== undefined ? `“${bad}” is not in the alphabet {${a.alphabet.join(', ')}}` : null;
  const run = useMemo(() => (error ? null : runNFA(a, word)), [a, word, error]);
  const steps = Math.min(read, word.length);
  const live = run ? run.trace[steps] : [];
  const finished = run !== null && steps === word.length;
  const before = run && steps > 0 ? run.trace[steps - 1] : [];
  const symbol = word[steps - 1];
  const activeEdges = steps > 0 ? a.edges.filter((e) => e.symbol === symbol && before.includes(e.from) && live.includes(e.to)).map((e) => [e.from, e.to] as const) : [];
  const peak = run ? Math.max(...run.trace.slice(0, steps + 1).map((s) => s.length)) : 0;

  const choose = (id: NfaPresetId) => {
    setPreset(id);
    setValue(withLayout(NFA_PRESETS[id].automaton));
    setWord(NFA_PRESETS[id].word);
    setRead(0);
  };

  let callout: React.ReactNode;
  if (!run) callout = 'Fix the word to run the machine.';
  else if (live.length === 0) callout = `Every branch has died: no state can read what came next. The live set is empty and the word is rejected.`;
  else if (finished) {
    const acc = live.filter((q) => a.accepting[q]);
    callout = acc.length ? (
      <>
        Live at the end: {setText(a, live)}. {setText(a, acc)} {acc.length === 1 ? 'is' : 'are'} accepting, so some sequence of guesses works:{' '}
        <strong style={{ color: INK.accept }}>accepted</strong>.
      </>
    ) : (
      <>
        Live at the end: {setText(a, live)}, none accepting. No sequence of guesses ends in an accepting state: <strong style={{ color: INK.reject }}>rejected</strong>.
      </>
    );
  } else if (steps === 0) callout = `Live at the start: ${setText(a, live)}${live.length > 1 ? ' (the start state and everything its ε-arrows reach)' : ''}. Press Step.`;
  else callout = `Read “${symbol}”: ${setText(a, before)} → ${setText(a, live)}. ${live.length > 1 ? `The machine is in ${live.length} states at once.` : ''}`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <AutomatonEditor
          value={value}
          onChange={(v) => {
            setValue(v);
            setRead(0);
          }}
          deterministic={false}
          active={live}
          activeEdges={activeEdges}
          label="Nondeterministic automaton"
          aspect={0.45}
        />
        <WordStrip word={word} read={steps} label="Input word" />
        <div className="flex flex-wrap gap-1.5 font-mono text-xs" aria-label="Live sets so far">
          {run?.trace.slice(0, steps + 1).map((s, i) => (
            <span key={i} className="rounded px-1.5 py-0.5" style={{ color: i === steps ? INK.current : INK.dim, border: `1px solid ${i === steps ? INK.current : INK.grid}` }}>
              {setText(a, s)}
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<NfaPresetId>
          aria-label="Starting machine"
          value={preset}
          onValueChange={choose}
          options={(Object.keys(NFA_PRESETS) as NfaPresetId[]).map((id) => ({ value: id, label: NFA_PRESETS[id].label }))}
        />
        <WordField
          label={`Word over {${a.alphabet.join(', ')}}`}
          value={word}
          onChange={(v) => {
            setWord(v.replace(/\s/g, ''));
            setRead(0);
          }}
          error={error}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRead((r) => Math.min(word.length, r + 1))} disabled={!run || finished}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setRead(word.length)} disabled={!run || finished}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={() => setRead(0)} disabled={steps === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={live.length} label="live states now" />
          <DemoStat value={peak} label="most live at once" />
          <DemoStat
            value={!run ? '–' : finished ? (run.accepted ? 'accept' : 'reject') : '…'}
            label="verdict"
            tone={run && finished ? (run.accepted ? 'emerald' : 'rose') : undefined}
          />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>{NFA_PRESETS[preset].note} Live states are yellow. In the editor, a second arrow on the same symbol is allowed, and so is ε.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
