'use client';

import React, { useId, useState } from 'react';
import { ActionButton, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { EPSILON, stateName, type Automaton } from '@/lib/computation/automata';
import {
  MAX_EDIT_STATES,
  addState,
  parseTargets,
  removeState,
  setStart,
  setTargets,
  setTransition,
  targetsText,
  toggleAccepting,
} from '@/lib/computation/automaton-edit';
import { StateDiagram, layoutStates } from './StateDiagram';
import { INK } from './palette';

/**
 * An automaton with the positions of its states, as the editors keep it. Positions are in the
 * unit square; see StateDiagram.
 */
export interface EditableAutomaton {
  automaton: Automaton;
  positions: { x: number; y: number }[];
}

/** Wrap an automaton with an automatic layout. */
export function withLayout(automaton: Automaton): EditableAutomaton {
  return { automaton, positions: layoutStates(automaton.states, automaton.edges, automaton.start) };
}

/** Edge labels for display: ε for empty moves. */
export const edgeLabel = (symbol: string) => (symbol === EPSILON ? 'ε' : symbol);

type Tool = 'state' | 'edge' | 'accept' | 'start' | 'delete';

const TOOL_HINT: Record<Tool, string> = {
  state: 'Tap an empty spot to add a state. Drag any state to move it.',
  edge: 'Tap a state, then the state it should go to on the chosen symbol.',
  accept: 'Tap a state to make it accepting (double ring) or not.',
  start: 'Tap a state to make it the start state.',
  delete: 'Tap a state to delete it with its arrows.',
};

/**
 * A finite-automaton editor: a diagram you can tap and drag, and a transition table that does the
 * same by keyboard. In deterministic mode each state has at most one arrow per symbol (a new one
 * replaces the old) and there are no ε-moves; otherwise tapping toggles an arrow and ε is allowed.
 */
export function AutomatonEditor({
  value,
  onChange,
  deterministic,
  active = [],
  activeEdges = [],
  label,
  aspect,
  showTable = true,
}: {
  value: EditableAutomaton;
  onChange: (next: EditableAutomaton) => void;
  deterministic: boolean;
  active?: readonly number[];
  activeEdges?: readonly (readonly [number, number])[];
  label: string;
  aspect?: number;
  showTable?: boolean;
}) {
  const { automaton: a, positions } = value;
  const [tool, setTool] = useState<Tool>('edge');
  const [source, setSource] = useState<number | null>(null);
  const symbols = deterministic ? a.alphabet : [...a.alphabet, EPSILON];
  const [symbol, setSymbol] = useState<string>(a.alphabet[0] ?? '');
  const currentSymbol = symbols.includes(symbol) ? symbol : (symbols[0] ?? '');

  const update = (automaton: Automaton, nextPositions = positions) => onChange({ automaton, positions: nextPositions });

  // A source chosen before a state was deleted (say from the table) may no longer exist.
  const from = source !== null && source < a.states ? source : null;
  const tapState = (q: number) => {
    if (tool === 'edge') {
      if (from === null) setSource(q);
      else {
        update(setTransition(a, from, currentSymbol, q, deterministic));
        setSource(null);
      }
    } else if (tool === 'accept') update(toggleAccepting(a, q));
    else if (tool === 'start') update(setStart(a, q));
    else if (tool === 'delete' && a.states > 1) {
      update(
        removeState(a, q),
        positions.filter((_, s) => s !== q),
      );
      setSource(null);
    }
  };
  const tapEmpty = (x: number, y: number) => {
    if (tool === 'state' && a.states < MAX_EDIT_STATES) update(addState(a), [...positions, { x, y }]);
    else setSource(null);
  };
  const move = (q: number, x: number, y: number) => onChange({ automaton: a, positions: positions.map((p, s) => (s === q ? { x, y } : p)) });

  const diagramStates = Array.from({ length: a.states }, (_, q) => ({
    label: stateName(a, q),
    x: positions[q]?.x ?? 0.5,
    y: positions[q]?.y ?? 0.5,
    accepting: a.accepting[q],
  }));

  return (
    <div className="space-y-3">
      <StateDiagram
        states={diagramStates}
        edges={a.edges.map((e) => ({ from: e.from, to: e.to, label: edgeLabel(e.symbol) }))}
        start={a.start}
        active={active}
        activeEdges={activeEdges}
        selected={tool === 'edge' ? from : null}
        label={label}
        aspect={aspect}
        onTapState={tapState}
        onTapEmpty={tapEmpty}
        onMoveState={move}
      />
      <div className="flex flex-wrap items-center gap-2">
        <OptionGroup<Tool>
          aria-label="Editing tool"
          value={tool}
          onValueChange={(t) => {
            setTool(t);
            setSource(null);
          }}
          options={[
            { value: 'state', label: 'Add state' },
            { value: 'edge', label: 'Add arrow' },
            { value: 'accept', label: 'Accepting' },
            { value: 'start', label: 'Start' },
            { value: 'delete', label: 'Delete' },
          ]}
        />
        {tool === 'edge' && symbols.length > 0 && (
          <OptionGroup<string>
            aria-label="Symbol for the new arrow"
            value={edgeLabel(currentSymbol)}
            onValueChange={(v) => setSymbol(v === 'ε' ? EPSILON : v)}
            options={symbols.map((s) => ({ value: edgeLabel(s), label: edgeLabel(s) }))}
          />
        )}
      </div>
      <p className="text-xs" style={{ color: INK.dim }} aria-live="polite">
        {tool === 'edge' && from !== null
          ? `From ${stateName(a, from)} on ${edgeLabel(currentSymbol)}: now tap the target state.`
          : tool === 'state' && a.states >= MAX_EDIT_STATES
            ? `At most ${MAX_EDIT_STATES} states.`
            : tool === 'delete' && a.states <= 1
              ? 'The last state cannot be deleted.'
              : TOOL_HINT[tool]}
      </p>
      {showTable && <TransitionTable value={value} onChange={onChange} deterministic={deterministic} active={active} />}
    </div>
  );
}

/** The same automaton as a table, editable by keyboard. */
function TransitionTable({
  value,
  onChange,
  deterministic,
  active,
}: {
  value: EditableAutomaton;
  onChange: (next: EditableAutomaton) => void;
  deterministic: boolean;
  active: readonly number[];
}) {
  const { automaton: a, positions } = value;
  const symbols = deterministic ? a.alphabet : [...a.alphabet, EPSILON];
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const radioGroup = useId();
  const update = (automaton: Automaton, nextPositions = positions) => onChange({ automaton, positions: nextPositions });

  return (
    <details className="rounded-md border px-3 py-2 text-sm">
      <summary className="cursor-pointer text-xs text-muted-foreground">Transition table (edit by keyboard)</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="text-xs" aria-label="Transition table">
          <thead>
            <tr className="text-muted-foreground">
              <th className="px-1 text-left font-normal">state</th>
              <th className="px-1 font-normal">start</th>
              <th className="px-1 font-normal">accepts</th>
              {symbols.map((s) => (
                <th key={s || 'eps'} className="px-1 font-normal">
                  on {edgeLabel(s)}
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: a.states }, (_, q) => (
              <tr key={q} style={{ color: active.includes(q) ? INK.current : undefined }}>
                <td className="px-1 font-mono">{stateName(a, q)}</td>
                <td className="px-1 text-center">
                  <input type="radio" name={radioGroup} aria-label={`Start at ${stateName(a, q)}`} checked={a.start === q} onChange={() => update(setStart(a, q))} />
                </td>
                <td className="px-1 text-center">
                  <input type="checkbox" aria-label={`${stateName(a, q)} accepts`} checked={a.accepting[q]} onChange={() => update(toggleAccepting(a, q))} />
                </td>
                {symbols.map((s) => {
                  const key = `${q}|${s}`;
                  if (deterministic) {
                    const target = a.edges.find((e) => e.from === q && e.symbol === s)?.to;
                    return (
                      <td key={key} className="px-1">
                        <select
                          aria-label={`${stateName(a, q)} on ${s}`}
                          className="rounded border bg-background px-1 py-0.5 font-mono"
                          value={target === undefined ? '' : String(target)}
                          onChange={(e) => update(setTransition(a, q, s, e.target.value === '' ? null : Number(e.target.value), true))}
                        >
                          <option value="">none</option>
                          {Array.from({ length: a.states }, (_, t) => (
                            <option key={t} value={t}>
                              {stateName(a, t)}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  }
                  return (
                    <td key={key} className="px-1">
                      <input
                        type="text"
                        aria-label={`${stateName(a, q)} on ${edgeLabel(s)}`}
                        className="w-20 rounded border bg-background px-1 py-0.5 font-mono"
                        value={drafts[key] ?? targetsText(a, q, s)}
                        onChange={(e) => {
                          const text = e.target.value;
                          setDrafts((d) => ({ ...d, [key]: text }));
                          const { targets, error } = parseTargets(a, text);
                          setErrors((x) => ({ ...x, [key]: error ?? '' }));
                          if (!error) update(setTargets(a, q, s, targets));
                        }}
                        onBlur={() => {
                          setDrafts((d) => {
                            const rest = { ...d };
                            delete rest[key];
                            return rest;
                          });
                          setErrors((x) => ({ ...x, [key]: '' }));
                        }}
                      />
                      {errors[key] && (
                        <span className="block" style={{ color: INK.reject }}>
                          {errors[key]}
                        </span>
                      )}
                    </td>
                  );
                })}
                <td className="px-1">
                  <button
                    type="button"
                    className="rounded px-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
                    aria-label={`Delete ${stateName(a, q)}`}
                    disabled={a.states <= 1}
                    onClick={() =>
                      update(
                        removeState(a, q),
                        positions.filter((_, s) => s !== q),
                      )
                    }
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <ActionButton
          onClick={() => {
            const n = a.states;
            update(addState(a), [...positions, { x: ((n * 0.37) % 1) * 0.8 + 0.1, y: ((n * 0.61) % 1) * 0.8 + 0.1 }]);
          }}
          disabled={a.states >= MAX_EDIT_STATES}
        >
          Add a state
        </ActionButton>
        <DemoNote>{deterministic ? 'Pick a target for each symbol; “none” goes to an implicit dead state.' : 'Type target states separated by commas, such as q1, q2.'}</DemoNote>
      </div>
    </details>
  );
}
