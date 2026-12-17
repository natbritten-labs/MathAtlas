'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { accepts, fromTable, runDFA, stateName, type Automaton } from '@/lib/computation/automata';
import { ANBN, BRACKETS, pump, pumpingAttack, shortestMistake, type CounterLanguage } from '@/lib/computation/finite-memory';
import { AutomatonEditor, withLayout, type EditableAutomaton } from '../shared/AutomatonEditor';
import { INK } from '../shared/palette';
import { WordStrip } from '../FiniteAutomata/WordStrip';

/**
 * The pumping lemma as a game against your own machine. You build a DFA that you claim recognises
 * aⁿbⁿ (or balanced brackets). The page feeds it aᵖbᵖ, where p is its number of states (counting
 * the dead state if it has missing arrows); the run must revisit a state while reading the a's,
 * and the loop between the visits can be taken any number of times without the machine noticing.
 * So the machine gives xz, xyz and xy²z the same answer, though only xyz is in the language.
 */

type LangId = 'anbn' | 'brackets';

/** Counts up to two: accepts ε, ab and aabb, the best a small machine can do. */
function countingMachine(lang: CounterLanguage): Automaton {
  const [u, d] = lang.alphabet;
  return fromTable([u, d], [{ [u]: 1 }, { [u]: 2, [d]: 3 }, { [d]: 4 }, {}, { [d]: 3 }], [0, 3]);
}
function countingBrackets(): Automaton {
  // Depth 0, 1 or 2; deeper is treated as dead.
  return fromTable(['(', ')'], [{ '(': 1 }, { '(': 2, ')': 0 }, { ')': 1 }], [0]);
}

const START: Record<LangId, () => EditableAutomaton> = {
  anbn: () => {
    const a = countingMachine(ANBN);
    return {
      automaton: a,
      positions: [
        { x: 0, y: 0.5 },
        { x: 0.3, y: 0.15 },
        { x: 0.65, y: 0.15 },
        { x: 0.3, y: 0.85 },
        { x: 0.65, y: 0.85 },
      ],
    };
  },
  brackets: () => withLayout(countingBrackets()),
};

export function PumpingGameDemo() {
  const [langId, setLangId] = useState<LangId>('anbn');
  const lang = langId === 'anbn' ? ANBN : BRACKETS;
  const [value, setValue] = useState<EditableAutomaton>(() => START.anbn());
  const [copies, setCopies] = useState(1);
  const a = value.automaton;
  const attack = useMemo(() => pumpingAttack(a, lang), [a, lang]);
  const mistake = useMemo(() => shortestMistake(a, lang, 40), [a, lang]);
  const { split } = attack;
  const word = pump(split, copies);
  const machineSays = accepts(a, word);
  const truth = lang.contains(word);
  const loopStart = split.x.length;
  const run = runDFA(a, split.x);
  const loopState = run.trace[run.trace.length - 1];
  const loopName = loopState === null ? 'the dead state' : stateName(a, loopState);
  const [u, d] = lang.alphabet;

  const choose = (id: LangId) => {
    setLangId(id);
    setValue(START[id]());
    setCopies(1);
  };

  const wrong = machineSays !== truth;
  const callout = (
    <>
      Your machine has {attack.p} state{attack.p === 1 ? '' : 's'}{attack.p > a.states ? ' (counting the dead state)' : ''}, so the page feeds it {u}
      <sup>{attack.p}</sup>
      {d}
      <sup>{attack.p}</sup>. Reading the {u}’s, it is in {loopName} after {split.x.length} and again after {split.x.length + split.y.length} symbols: the loop y = {split.y} (violet) brings it
      back. With {copies} cop{copies === 1 ? 'y' : 'ies'} of the loop the word is {word}: your machine says{' '}
      <strong style={{ color: machineSays ? INK.accept : INK.reject }}>{machineSays ? 'yes' : 'no'}</strong>, the truth is{' '}
      <strong style={{ color: truth ? INK.accept : INK.reject }}>{truth ? 'yes' : 'no'}</strong>.{' '}
      {wrong ? (
        <strong style={{ color: INK.reject }}>Caught: your machine is wrong on {word}.</strong>
      ) : (
        `It is right here, but it gives the same answer for every number of copies, and only one copy is correct. Move the slider to ${attack.acceptsWord ? 0 : 1} cop${attack.acceptsWord ? 'ies' : 'y'}.`
      )}
    </>
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <AutomatonEditor
          value={value}
          onChange={(v) => {
            setValue(v);
            setCopies(1);
          }}
          deterministic
          active={loopState === null ? [] : [loopState]}
          label={`Your machine claiming to recognise ${lang.name}`}
          aspect={0.45}
        />
        <div className="text-xs" style={{ color: INK.dim }}>
          x y<sup>{copies}</sup> z, with the loop y in violet
        </div>
        <WordStrip
          word={word}
          read={-1}
          marks={copies > 0 ? [{ from: loopStart, to: loopStart + split.y.length * copies, colour: INK.stack }] : []}
          label="The pumped word"
        />
      </div>
      <DemoControls>
        <OptionGroup<LangId>
          aria-label="Language your machine claims"
          value={langId}
          onValueChange={choose}
          options={[
            { value: 'anbn', label: 'aⁿbⁿ' },
            { value: 'brackets', label: 'Balanced brackets' },
          ]}
        />
        <LabeledSlider label="Copies of the loop y" value={copies} min={0} max={3} onValueChange={(v) => setCopies(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={attack.p} label="pumping length p" />
          <DemoStat value={split.y.length} label="loop length |y|" />
          <DemoStat value={mistake === null ? 'none ≤ 40' : mistake === '' ? 'ε' : mistake} label="shortest word it gets wrong" alarming={mistake !== null} />
        </div>
        <DemoCallout tone={wrong ? 'rose' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          Add states and arrows to make your machine count further; the attack adapts to whatever you build. The shortest mistake is found by comparing your machine with an exact counter
          for {lang.name}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
