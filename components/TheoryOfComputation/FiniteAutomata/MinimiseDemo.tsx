'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { completeDFA, divisibilityDFA, findDifference, fromTable, minimiseDFA, reachableStates, stateName, type Automaton } from '@/lib/computation/automata';
import { AutomatonEditor, withLayout, type EditableAutomaton } from '../shared/AutomatonEditor';
import { StateDiagram, circleLayout, layoutStates } from '../shared/StateDiagram';
import { INK } from '../shared/palette';
import { letterName } from './WordStrip';

/**
 * Moore's minimisation run on a machine you can edit. States are coloured by their class after
 * each round of refinement: round 0 splits accepting from rejecting, and each later round splits
 * a class whose members disagree about which class some symbol leads to. When a round splits
 * nothing, each class becomes one state of the minimal machine, drawn in the same colour.
 */

type PresetId = 'mod6' | 'mod4' | 'minimal';

const MOD6: Automaton = { ...divisibilityDFA(6), accepting: [true, false, false, true, false, false] };
const MOD4 = fromTable(['a', 'b'], [{ a: 1, b: 0 }, { a: 2, b: 1 }, { a: 3, b: 2 }, { a: 0, b: 3 }, { a: 0, b: 4 }], [0, 2]);
const ENDS_AB = fromTable(['a', 'b'], [{ a: 1, b: 0 }, { a: 1, b: 2 }, { a: 1, b: 0 }], [2]);

const PRESETS: Record<PresetId, { label: string; automaton: Automaton; note: string }> = {
  mod6: { label: 'Divisible by 3, the long way', automaton: MOD6, note: 'Six remainders mod 6, accepting 0 and 3: binary numerals divisible by 3.' },
  mod4: { label: 'Even number of a’s, with extras', automaton: MOD4, note: 'Counts a’s mod 4 and accepts 0 or 2. State q4 can never be reached.' },
  minimal: { label: 'Ends in ab', automaton: ENDS_AB, note: 'Already minimal: watch nothing merge.' },
};

/** Class colours, chosen to be easy to tell apart (yellow is kept for the current state). */
const CLASS_COLOURS = ['#38bdf8', '#f472b6', '#a3e635', '#fb923c', '#a78bfa', '#2dd4bf', '#e879f9', '#fca5a5', '#93c5fd', '#fbbf24', '#34d399', '#fb7185'];
const classColour = (k: number) => CLASS_COLOURS[((k % CLASS_COLOURS.length) + CLASS_COLOURS.length) % CLASS_COLOURS.length];

const MOD6_POSITIONS = [
  { x: 0.1, y: 0.15 },
  { x: 0.5, y: 0.15 },
  { x: 0.82, y: 0.15 },
  { x: 0.1, y: 0.9 },
  { x: 0.5, y: 0.9 },
  { x: 1, y: 0.62 },
];

const load = (id: PresetId): EditableAutomaton => {
  const a = PRESETS[id].automaton;
  return id === 'mod6' ? { automaton: a, positions: MOD6_POSITIONS } : withLayout(a);
};

export function MinimiseDemo() {
  const [preset, setPreset] = useState<PresetId>('mod6');
  const [value, setValue] = useState<EditableAutomaton>(() => load('mod6'));
  const [round, setRound] = useState(0);
  const [editing, setEditing] = useState(false);
  const a = value.automaton;

  const result = useMemo(() => {
    const min = minimiseDFA(a);
    const reach = [...reachableStates(completeDFA(a))].sort((x, y) => x - y);
    return { ...min, reach };
  }, [a]);
  const { rounds, reach, dfa, classes, unreachable } = result;
  const last = rounds.length - 1;
  const shown = Math.min(round, last);
  const classAt = (r: number, q: number) => {
    const i = reach.indexOf(q);
    return i < 0 ? -1 : rounds[r][i];
  };
  const count = (r: number) => new Set(rounds[r]).size;
  // The minimal machine leaves its dead state implicit: it has one when some arrow is missing. (If
  // nothing is accepted, its single state is the dead state itself.)
  const hasDead = dfa.accepting.some(Boolean) && dfa.edges.length < dfa.states * dfa.alphabet.length;
  const check = useMemo(() => findDifference(a, dfa), [a, dfa]);

  const choose = (id: PresetId) => {
    setPreset(id);
    setValue(load(id));
    setRound(0);
  };

  const minPositions = dfa.states <= 1 ? [{ x: 0.5, y: 0.5 }] : dfa.states <= 6 ? circleLayout(dfa.states) : layoutStates(dfa.states, dfa.edges, dfa.start);
  const minColour = (j: number) => {
    const q = classes[j]?.[0];
    return q === undefined ? INK.machine : classColour(classAt(last, q));
  };

  let callout: React.ReactNode;
  if (shown === 0) callout = `Round 0 puts accepting states in one class and the rest in another: ${count(0)} class${count(0) === 1 ? '' : 'es'}. Slide to the next round.`;
  else if (shown < last) callout = `Round ${shown}: states that agree so far but lead to different classes on some symbol are split. ${count(shown - 1)} → ${count(shown)} classes.`;
  else {
    const merged = reach.filter((q) => q < a.states).length - dfa.states;
    callout = (
      <>
        Round {shown} splits nothing, so the classes are final. {merged > 0 ? `${merged} state${merged === 1 ? '' : 's'} merged away: ` : 'Nothing merges: '}the minimal machine has{' '}
        <strong>{dfa.states}</strong> state{dfa.states === 1 ? '' : 's'}
        {hasDead ? ' plus the implicit dead state' : ''}.{' '}
        {unreachable.length > 0 && `Unreachable ${unreachable.map((q) => stateName(a, q)).join(', ')} ${unreachable.length === 1 ? 'was' : 'were'} dropped first. `}
        {check === null ? 'Checked: the two machines accept exactly the same words.' : `Mismatch on “${check}”.`}
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="text-xs" style={{ color: INK.dim }}>
          Your machine, coloured by class after round {shown}
        </div>
        {editing ? (
          <AutomatonEditor
            value={value}
            onChange={(v) => {
              setValue(v);
              setRound(0);
            }}
            deterministic
            label="Machine to minimise"
            aspect={0.55}
          />
        ) : (
          <StateDiagram
            states={value.positions.map((p, q) => ({ ...p, label: stateName(a, q), accepting: a.accepting[q], colour: reach.includes(q) ? classColour(classAt(shown, q)) : INK.dim }))}
            edges={a.edges.map((e) => ({ from: e.from, to: e.to, label: e.symbol }))}
            start={a.start}
            label={`Machine to minimise, ${count(shown)} classes after round ${shown}`}
            aspect={0.6}
            minHeight={260}
          />
        )}
        <ClassStrip a={a} reach={reach} colourOf={(q) => classColour(classAt(shown, q))} />
        <div className="text-xs" style={{ color: INK.dim }}>
          {shown === last ? 'The minimal machine: one state per class, in the class colour' : 'The minimal machine appears when refinement stops'}
        </div>
        {shown === last && (
          <StateDiagram
            states={minPositions.map((p, j) => ({ ...p, label: letterName(j), accepting: dfa.accepting[j], colour: minColour(j) }))}
            edges={dfa.edges.map((e) => ({ from: e.from, to: e.to, label: e.symbol }))}
            start={dfa.start}
            label={`Minimal machine with ${dfa.states} states`}
            aspect={0.45}
            minHeight={190}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup<PresetId>
          aria-label="Machine to minimise"
          value={preset}
          onValueChange={choose}
          options={(Object.keys(PRESETS) as PresetId[]).map((id) => ({ value: id, label: PRESETS[id].label }))}
        />
        <ToggleButton pressed={editing} onPressedChange={setEditing}>
          {editing ? 'Done editing' : 'Edit this machine'}
        </ToggleButton>
        <LabeledSlider label="Refinement round" value={shown} min={0} max={last} onValueChange={(v) => setRound(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={a.states} label="states in your machine" />
          <DemoStat value={count(shown)} label={`classes after round ${shown}`} />
          <DemoStat value={shown === last ? dfa.states : '…'} label="minimal states" tone={shown === last ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {PRESETS[preset].note} Edit the machine (the colours then show in the chips) and the refinement reruns. Missing arrows go to a dead state, which takes part in the refinement but is not drawn.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Each state of the input as a chip in its class colour, so the classes read at a glance. */
function ClassStrip({ a, reach, colourOf }: { a: Automaton; reach: number[]; colourOf: (q: number) => string }) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="States coloured by class">
      {Array.from({ length: a.states }, (_, q) => {
        const reachable = reach.includes(q);
        const c = reachable ? colourOf(q) : INK.dim;
        return (
          <span key={q} className="rounded px-2 py-0.5 font-mono text-xs" style={{ border: `1.5px solid ${c}`, color: c, background: reachable ? `${c}22` : undefined, textDecoration: reachable ? undefined : 'line-through' }}>
            {stateName(a, q)}
          </span>
        );
      })}
    </div>
  );
}
