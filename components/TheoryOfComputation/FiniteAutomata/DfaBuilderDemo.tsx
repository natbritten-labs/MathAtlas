'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { acceptedWords, fromTable, runDFA, stateName, type Automaton } from '@/lib/computation/automata';
import { AutomatonEditor, withLayout, type EditableAutomaton } from '../shared/AutomatonEditor';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { WordStrip } from './WordStrip';

/**
 * Build a DFA by tapping (or with the transition table), then feed it a word and watch the
 * current state light up symbol by symbol. The accepted words up to length 5 are listed live, so
 * every edit shows what language the machine now recognises.
 */

type PresetId = 'even' | 'endsab' | 'blank';

const PRESETS: Record<PresetId, { label: string; automaton: Automaton; word: string; positions?: { x: number; y: number }[] }> = {
  even: {
    label: 'Even number of 1s',
    automaton: fromTable(['0', '1'], [{ '0': 0, '1': 1 }, { '0': 1, '1': 0 }], [0], 0, ['even', 'odd']),
    word: '10110',
    positions: [
      { x: 0.2, y: 0.6 },
      { x: 0.8, y: 0.6 },
    ],
  },
  endsab: {
    label: 'Ends in ab',
    automaton: fromTable(['a', 'b'], [{ a: 1, b: 0 }, { a: 1, b: 2 }, { a: 1, b: 0 }], [2], 0, ['q0', 'q1', 'q2']),
    word: 'abaab',
    positions: [
      { x: 0.05, y: 0.65 },
      { x: 0.5, y: 0.35 },
      { x: 0.95, y: 0.65 },
    ],
  },
  blank: {
    label: 'Start from scratch',
    automaton: { states: 1, alphabet: ['a', 'b'], start: 0, accepting: [false], edges: [] },
    word: 'ab',
    positions: [{ x: 0.2, y: 0.5 }],
  },
};

const MAX_WORD = 30;

const load = (id: PresetId): EditableAutomaton => {
  const p = PRESETS[id];
  const base = withLayout(p.automaton);
  return p.positions ? { ...base, positions: p.positions } : base;
};

export function DfaBuilderDemo() {
  const [preset, setPreset] = useState<PresetId>('even');
  const [value, setValue] = useState<EditableAutomaton>(() => load('even'));
  const [word, setWord] = useState(PRESETS.even.word);
  const [read, setRead] = useState(0);
  const a = value.automaton;

  const bad = [...word].find((c) => !a.alphabet.includes(c));
  const error = word.length > MAX_WORD ? `keep the word to ${MAX_WORD} symbols` : bad !== undefined ? `“${bad}” is not in the alphabet {${a.alphabet.join(', ')}}` : null;
  const run = useMemo(() => (error ? null : runDFA(a, word)), [a, word, error]);
  const words = useMemo(() => acceptedWords(a, 5, 16), [a]);
  const steps = Math.min(read, [...word].length);
  const state = run ? run.trace[steps] : null;
  const finished = run !== null && steps === [...word].length;
  const prev = run && steps > 0 ? run.trace[steps - 1] : null;

  const choose = (id: PresetId) => {
    setPreset(id);
    setValue(load(id));
    setWord(PRESETS[id].word);
    setRead(0);
  };

  let callout: React.ReactNode;
  if (!run) callout = 'Fix the word to run the machine.';
  else if (state === null) callout = `After ${steps} symbol${steps === 1 ? '' : 's'} there was no arrow to follow, so the machine fell into the invisible dead state. It rejects whatever comes next.`;
  else if (finished)
    callout = run.accepted ? (
      <>
        The word ends in {stateName(a, state)}, an accepting state (double ring): <strong style={{ color: INK.accept }}>accepted</strong>.
      </>
    ) : (
      <>
        The word ends in {stateName(a, state)}, which is not accepting: <strong style={{ color: INK.reject }}>rejected</strong>. Make {stateName(a, state)} accepting and see the list of
        accepted words change.
      </>
    );
  else if (steps === 0) callout = 'The machine is in its start state (the arrow from nowhere). Press Step to read the first symbol, or edit the machine: every change updates the list below.';
  else callout = `Read “${[...word][steps - 1]}”: ${stateName(a, prev!)} → ${stateName(a, state)}.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <AutomatonEditor
          value={value}
          onChange={(v) => {
            setValue(v);
            setRead(0);
          }}
          deterministic
          active={state === null ? [] : [state]}
          activeEdges={prev !== null && state !== null ? [[prev, state]] : []}
          label="Your finite automaton"
          aspect={0.5}
        />
        <WordStrip word={word} read={steps} label="Input word" />
      </div>
      <DemoControls>
        <OptionGroup<PresetId>
          aria-label="Starting machine"
          value={preset}
          onValueChange={choose}
          options={(Object.keys(PRESETS) as PresetId[]).map((id) => ({ value: id, label: PRESETS[id].label }))}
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
          <ActionButton primary onClick={() => setRead((r) => Math.min([...word].length, r + 1))} disabled={!run || finished || state === null}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setRead([...word].length)} disabled={!run || finished}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={() => setRead(0)} disabled={steps === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={a.states} label="states" />
          <DemoStat value={`${steps} / ${[...word].length}`} label="symbols read" />
          <DemoStat
            value={!run ? '–' : finished || state === null ? (run.accepted ? 'accept' : 'reject') : '…'}
            label="verdict"
            tone={run && (finished || state === null) ? (run.accepted ? 'emerald' : 'rose') : undefined}
          />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <div className="text-xs text-muted-foreground">
          Accepted words up to length 5{words.length >= 16 ? ' (first 16)' : ''}:{' '}
          {words.length === 0 ? (
            <span>none. Make some state accepting.</span>
          ) : (
            words.map((w, i) => (
              <span key={i} className="mr-1.5 inline-block font-mono" style={{ color: INK.accept }}>
                {w === '' ? 'ε' : w}
              </span>
            ))
          )}
        </div>
        <DemoNote>A missing arrow means the machine rejects from there on. The alphabet stays as the starting machine set it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
