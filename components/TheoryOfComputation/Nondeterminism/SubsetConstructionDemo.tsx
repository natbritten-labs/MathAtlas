'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { findDifference, stateName, subsetConstruction } from '@/lib/computation/automata';
import { AutomatonEditor, edgeLabel, withLayout, type EditableAutomaton } from '../shared/AutomatonEditor';
import { StateDiagram, layoutStates } from '../shared/StateDiagram';
import { INK } from '../shared/palette';
import { letterName } from '../FiniteAutomata/WordStrip';
import { NFA_PRESETS, type NfaPresetId } from './NfaPresets';

/**
 * The subset construction (Rabin and Scott 1959) one row at a time. Each DFA state is a set of NFA
 * states, named A, B, C, … with the sets in a legend. A step takes the next unprocessed set and
 * works out, for each symbol, the set of NFA states reachable from it; a set not seen before
 * becomes a new DFA state. Only reachable sets are ever built.
 */

const CAP = 64;
const DRAW_MAX = 12;

export function SubsetConstructionDemo() {
  const [preset, setPreset] = useState<NfaPresetId>('abb');
  const [value, setValue] = useState<EditableAutomaton>(() => withLayout(NFA_PRESETS.abb.automaton));
  const [editing, setEditing] = useState(false);
  const [done, setDone] = useState(0);
  const a = value.automaton;
  const result = useMemo(() => subsetConstruction(a, CAP), [a]);
  const { dfa, subsets, truncated } = result;
  const rows = Math.min(done, dfa.states);
  const finished = rows === dfa.states;
  // States discovered after processing `rows` rows: the start, and every target of a processed row.
  const discoveredAfter = (r: number) => {
    let max = 0;
    for (const e of dfa.edges) if (e.from < r) max = Math.max(max, e.to);
    return Math.min(dfa.states, Math.max(1, max + 1, r));
  };
  const discovered = discoveredAfter(rows);
  const shownEdges = dfa.edges.filter((e) => e.from < rows);
  const lastRow = rows - 1;
  const positions = useMemo(() => layoutStates(dfa.states, dfa.edges, 0), [dfa]);
  const check = useMemo(() => (finished && !truncated ? findDifference(a, dfa) : null), [a, dfa, finished, truncated]);
  const name = (q: number) => letterName(q);
  const setText = (s: readonly number[]) => `{${s.map((q) => stateName(a, q)).join(', ')}}`;

  const choose = (id: NfaPresetId) => {
    setPreset(id);
    setValue(withLayout(NFA_PRESETS[id].automaton));
    setDone(0);
  };

  let callout: React.ReactNode;
  if (rows === 0)
    callout = `Start with the set of states the NFA can be in before reading anything: ${setText(subsets[0])}. Call it A. Press Step to work out where A goes on each symbol.`;
  else if (!finished) {
    const out = dfa.edges.filter((e) => e.from === lastRow);
    const known = discoveredAfter(lastRow);
    const newOnes = out.filter((e) => e.to >= known);
    callout = (
      <>
        From {name(lastRow)} = {setText(subsets[lastRow])}:{' '}
        {a.alphabet.map((s, i) => {
          const e = out.find((x) => x.symbol === s);
          return (
            <span key={s}>
              {i > 0 ? '; ' : ''}on {s} → {e ? `${setText(subsets[e.to])} = ${name(e.to)}` : '∅ (dead)'}
            </span>
          );
        })}
        . {newOnes.length ? `New: ${[...new Set(newOnes.map((e) => name(e.to)))].join(', ')}.` : 'No new sets.'}
      </>
    );
  } else
    callout = (
      <>
        Done: every set reached has been processed. The NFA’s {a.states} states gave {dfa.states} DFA state{dfa.states === 1 ? '' : 's'}
        {truncated ? `, stopped at the cap of ${CAP}` : ''}, out of {2 ** a.states - 1} non-empty subsets that could in principle appear.{' '}
        {check === null && !truncated ? 'Checked: the DFA accepts exactly the words the NFA accepts.' : check !== null ? `Mismatch on “${check}”.` : ''}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        {editing ? (
          <AutomatonEditor
            value={value}
            onChange={(v) => {
              setValue(v);
              setDone(0);
            }}
            deterministic={false}
            label="The NFA to convert"
            aspect={0.4}
          />
        ) : (
          <StateDiagram
            states={value.positions.map((p, q) => ({
              ...p,
              label: stateName(a, q),
              accepting: a.accepting[q],
            }))}
            edges={a.edges.map((e) => ({ from: e.from, to: e.to, label: edgeLabel(e.symbol) }))}
            start={a.start}
            active={rows > 0 && !finished ? subsets[lastRow] : []}
            label="The NFA to convert"
            aspect={0.32}
            minHeight={170}
          />
        )}
        <div className="text-xs" style={{ color: INK.dim }}>
          The DFA so far ({discovered} state{discovered === 1 ? '' : 's'} found, {rows} processed)
        </div>
        {dfa.states <= DRAW_MAX ? (
          <StateDiagram
            states={positions.slice(0, discovered).map((p, q) => ({ ...p, label: name(q), accepting: dfa.accepting[q], colour: q < rows ? undefined : INK.open }))}
            edges={shownEdges.map((e) => ({ from: e.from, to: e.to, label: e.symbol }))}
            start={0}
            active={rows > 0 && !finished ? [lastRow] : []}
            label={`Subset construction: ${discovered} DFA states found`}
            aspect={0.45}
            minHeight={200}
          />
        ) : (
          <p className="text-xs" style={{ color: INK.dim }}>
            Too many states to draw clearly ({dfa.states}); the table below lists them.
          </p>
        )}
        <div className="max-h-64 overflow-auto">
          <table className="font-mono text-xs" aria-label="Subset legend and transitions">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-1.5 text-left font-normal">DFA</th>
                <th className="px-1.5 text-left font-normal">NFA states</th>
                {a.alphabet.map((s) => (
                  <th key={s} className="px-1.5 font-normal" style={{ color: INK.symbol }}>
                    on {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subsets.slice(0, discovered).map((s, q) => (
                <tr key={q} style={{ color: q === lastRow && !finished ? INK.current : q < rows ? INK.text : INK.open }}>
                  <td className="px-1.5" style={{ fontWeight: dfa.accepting[q] ? 700 : 400 }}>
                    {name(q)}
                    {dfa.accepting[q] ? ' ✓' : ''}
                  </td>
                  <td className="px-1.5">{setText(s)}</td>
                  {a.alphabet.map((sym) => {
                    const e = q < rows ? dfa.edges.find((x) => x.from === q && x.symbol === sym) : undefined;
                    return (
                      <td key={sym} className="px-1.5 text-center">
                        {q < rows ? (e ? name(e.to) : '∅') : '?'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<NfaPresetId>
          aria-label="NFA to convert"
          value={preset}
          onValueChange={choose}
          options={(Object.keys(NFA_PRESETS) as NfaPresetId[]).map((id) => ({ value: id, label: NFA_PRESETS[id].label }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setDone((d) => Math.min(dfa.states, d + 1))} disabled={finished}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setDone(dfa.states)} disabled={finished}>
            Finish
          </ActionButton>
          <ActionButton onClick={() => setDone(0)} disabled={rows === 0}>
            Reset
          </ActionButton>
          <ToggleButton pressed={editing} onPressedChange={setEditing}>
            {editing ? 'Done editing' : 'Edit the NFA'}
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={a.states} label="NFA states" />
          <DemoStat value={finished ? dfa.states : `${discovered}…`} label="DFA states" />
          <DemoStat value={2 ** a.states - 1} label="non-empty subsets possible" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Orange states have been found but not yet processed; ✓ marks sets containing an accepting NFA state. The empty set is the dead state and is left out. At most {CAP} DFA states
          are built.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
