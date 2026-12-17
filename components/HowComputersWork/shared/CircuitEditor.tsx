'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { ARITY, LogicSim, X, hasStableState, type Circuit, type GateKind, type Logic } from '@/lib/computers/logic';
import { sanitizeCircuit } from '@/lib/computers/layout';
import {
  MAX_EDIT_GATES,
  addGate,
  connect,
  connectProblem,
  minInputs,
  moveGate,
  removeGate,
  setInput,
  setKind,
  toggleInput,
  type EditableCircuit,
} from '@/lib/computers/circuit-edit';
import { CircuitView } from './CircuitView';
import { INK } from './palette';

/**
 * Simulate an editable circuit with its switch positions: every wire powers up at 0 (so a loop
 * with no stable state oscillates at once), then the inputs are applied and the circuit runs until
 * it settles or the event budget runs out. An oscillating circuit is reported with the gates that
 * kept flipping, never simulated for ever. A loop that does have stable states (an SR latch with
 * both inputs off) can still flip in step from that symmetric start; it is reported as undecided,
 * not as oscillating, since real gates would fall into one state or the other.
 */
export function useSimulatedCircuit(e: EditableCircuit) {
  return useMemo(() => simulateEditable(e), [e]);
}

export interface SimulatedCircuit {
  circuit: Circuit;
  values: Map<string, Logic>;
  oscillating: boolean;
  /** The loop kept flipping only because of the symmetric start: it has stable states, none chosen yet. */
  undecided: boolean;
  toggling: Set<string>;
  value: (id: string) => Logic;
}

function simulateEditable(e: EditableCircuit, maxEvents = 20_000): SimulatedCircuit {
  const circuit = sanitizeCircuit(e.circuit, minInputs);
  const sim = new LogicSim(circuit, { initial: 0 });
  const inputs = Object.fromEntries(circuit.gates.filter((g) => g.kind === 'INPUT').map((g) => [g.id, e.inputs[g.id] ?? 0])) as Record<string, Logic>;
  const r = sim.apply(inputs, maxEvents);
  const undecided = r.oscillating && hasStableState(circuit, inputs) === true;
  const values = new Map<string, Logic>();
  for (const g of circuit.gates) values.set(g.id, r.oscillating && r.toggling.includes(g.id) ? X : sim.get(g.id));
  return { circuit, values, oscillating: r.oscillating && !undecided, undecided, toggling: new Set(r.toggling), value: (id) => values.get(id) ?? X };
}

type Tool = 'add' | 'wire' | 'toggle' | 'delete';

const KIND_LABEL: Partial<Record<GateKind, string>> = {
  INPUT: 'Switch',
  OUTPUT: 'Lamp',
  NOT: 'NOT',
  AND: 'AND',
  OR: 'OR',
  NAND: 'NAND',
  NOR: 'NOR',
  XOR: 'XOR',
  XNOR: 'XNOR',
  BUF: 'BUF',
};

const HINTS: Record<Tool, string> = {
  add: 'Tap an empty spot to place the chosen part. Drag any part to move it.',
  wire: 'Tap where the signal comes from (a switch or gate), then the gate or lamp it goes to.',
  toggle: 'Tap a switch to flip it.',
  delete: 'Tap a part to delete it with its wires.',
};

/**
 * A circuit editor: a diagram you can tap and drag, and a netlist table that does everything by
 * keyboard. `kinds` limits which parts can be placed (for a NAND-only challenge, say).
 */
export function CircuitEditor({
  value,
  onChange,
  kinds = ['INPUT', 'OUTPUT', 'NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR'],
  label,
  rowHeight,
  showTable = true,
}: {
  value: EditableCircuit;
  onChange: (next: EditableCircuit) => void;
  kinds?: readonly GateKind[];
  label: string;
  rowHeight?: number;
  showTable?: boolean;
}) {
  const [tool, setTool] = useState<Tool>('wire');
  const [kind, setKindChoice] = useState<GateKind>(kinds.find((k) => k !== 'INPUT' && k !== 'OUTPUT') ?? kinds[0]);
  const [source, setSource] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const sim = useSimulatedCircuit(value);
  const gates = value.circuit.gates;
  const from = source !== null && gates.some((g) => g.id === source) ? source : null;

  const tapGate = (id: string) => {
    setMessage(null);
    const g = gates.find((x) => x.id === id)!;
    if (tool === 'toggle' || (tool !== 'delete' && tool !== 'wire' && g.kind === 'INPUT')) {
      if (g.kind === 'INPUT') onChange(toggleInput(value, id));
      return;
    }
    if (tool === 'delete') {
      onChange(removeGate(value, id));
      setSource(null);
      return;
    }
    if (tool === 'wire') {
      if (from === null) {
        if (g.kind === 'OUTPUT') setMessage('A lamp only receives a signal. Tap a switch or gate first.');
        else setSource(id);
        return;
      }
      if (from === id) {
        setSource(null);
        return;
      }
      const problem = connectProblem(value.circuit, from, id);
      if (problem) setMessage(problem[0].toUpperCase() + problem.slice(1) + '.');
      else onChange(connect(value, from, id));
      setSource(null);
      return;
    }
    if (tool === 'add' && g.kind === 'INPUT') onChange(toggleInput(value, id));
  };
  const tapEmpty = (x: number, y: number) => {
    setMessage(null);
    if (tool === 'add') {
      if (gates.length >= MAX_EDIT_GATES) setMessage(`At most ${MAX_EDIT_GATES} parts.`);
      else onChange(addGate(value, kind, x, y));
    } else setSource(null);
  };

  const hint =
    message ??
    (tool === 'wire' && from !== null
      ? `From ${gates.find((g) => g.id === from)?.label ?? from}: now tap the gate or lamp it should feed.`
      : HINTS[tool]);

  return (
    <div className="space-y-3">
      <CircuitView
        circuit={value.circuit}
        layout={value.layout}
        value={sim.value}
        label={label}
        onTapGate={tapGate}
        onTapEmpty={tapEmpty}
        onMoveGate={(id, x, y) => onChange(moveGate(value, id, x, y))}
        selected={from}
        alarm={sim.oscillating ? sim.toggling : undefined}
        rowHeight={rowHeight}
        extraColumns={0.5}
        extraRows={1}
      />
      <div className="flex flex-wrap items-center gap-2">
        <OptionGroup<Tool>
          aria-label="Editing tool"
          value={tool}
          onValueChange={(t) => {
            setTool(t);
            setSource(null);
            setMessage(null);
          }}
          options={[
            { value: 'add', label: 'Place' },
            { value: 'wire', label: 'Wire' },
            { value: 'toggle', label: 'Flip switches' },
            { value: 'delete', label: 'Delete' },
          ]}
        />
        {tool === 'add' && (
          <OptionGroup<GateKind> aria-label="Part to place" value={kind} onValueChange={setKindChoice} options={kinds.map((k) => ({ value: k, label: KIND_LABEL[k] ?? k }))} />
        )}
      </div>
      <p className="text-xs" style={{ color: message ? INK.fault : INK.dim }} aria-live="polite">
        {hint}
      </p>
      {sim.oscillating && (
        <p className="text-xs" style={{ color: INK.fault }}>
          This circuit never settles: the loop through {[...sim.toggling].slice(0, 6).join(', ')} keeps flipping, so those wires are shown as unknown.
        </p>
      )}
      {sim.undecided && (
        <p className="text-xs" style={{ color: INK.dim }}>
          The loop through {[...sim.toggling].slice(0, 6).join(', ')} has stable states, but nothing has chosen one: from power-up its gates flip in step, so those wires are
          shown as unknown. Drive one side to pick a state.
        </p>
      )}
      {showTable && <NetlistTable value={value} onChange={onChange} kinds={kinds} />}
    </div>
  );
}

/** The same circuit as a table of parts and their input wires, editable by keyboard. */
function NetlistTable({ value, onChange, kinds }: { value: EditableCircuit; onChange: (next: EditableCircuit) => void; kinds: readonly GateKind[] }) {
  const [newKind, setNewKind] = useState<GateKind>(kinds.find((k) => k !== 'INPUT' && k !== 'OUTPUT') ?? kinds[0]);
  const gates = value.circuit.gates;
  const sources = gates.filter((g) => g.kind !== 'OUTPUT');
  // Presets reuse labels (two gates both called AND): add the id where a label is not unique.
  const labelCount = new Map<string, number>();
  for (const g of gates) if (g.label) labelCount.set(g.label, (labelCount.get(g.label) ?? 0) + 1);
  const name = (id: string) => {
    const label = gates.find((g) => g.id === id)?.label;
    if (!label) return id;
    return (labelCount.get(label) ?? 0) > 1 ? `${label} (${id})` : label;
  };
  const logicKinds = kinds.filter((k) => k !== 'INPUT' && k !== 'OUTPUT');
  return (
    <details className="rounded-md border px-3 py-2 text-sm">
      <summary className="cursor-pointer py-1 text-xs text-muted-foreground">Parts and wires (edit by keyboard)</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="text-xs" aria-label="Parts and their input wires">
          <thead>
            <tr className="text-muted-foreground">
              <th className="px-1 text-left font-normal">part</th>
              <th className="px-1 text-left font-normal">kind</th>
              <th className="px-1 text-left font-normal">inputs from</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {gates.map((g) => {
              const slots = Math.max(ARITY[g.kind][0], g.inputs.length);
              return (
                <tr key={g.id}>
                  <td className="whitespace-nowrap px-1 font-mono">{name(g.id)}</td>
                  <td className="px-1">
                    {g.kind === 'INPUT' ? (
                      <label className="flex items-center gap-1">
                        switch
                        <input type="checkbox" className="h-5 w-5" aria-label={`Switch ${name(g.id)} on`} checked={value.inputs[g.id] === 1} onChange={() => onChange(toggleInput(value, g.id))} />
                      </label>
                    ) : g.kind === 'OUTPUT' ? (
                      'lamp'
                    ) : (
                      <select
                        aria-label={`Kind of ${name(g.id)}`}
                        className="min-h-8 rounded border bg-background px-1 py-1 font-mono text-base sm:text-xs"
                        value={g.kind}
                        onChange={(ev) => onChange(setKind(value, g.id, ev.target.value as GateKind))}
                      >
                        {[...new Set([g.kind, ...logicKinds])].map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-1">
                    <div className="flex flex-wrap gap-1">
                      {Array.from({ length: g.kind === 'INPUT' ? 0 : slots }, (_, pin) => (
                        <select
                          key={pin}
                          aria-label={`${name(g.id)} input ${pin + 1}`}
                          className="min-h-8 rounded border bg-background px-1 py-1 font-mono text-base sm:text-xs"
                          value={g.inputs[pin] ?? ''}
                          onChange={(ev) => onChange(setInput(value, g.id, pin, ev.target.value === '' ? null : ev.target.value))}
                        >
                          <option value="">{pin < g.inputs.length ? 'remove' : 'none'}</option>
                          {sources
                            .filter((s) => s.id !== g.id)
                            .map((s) => (
                              <option key={s.id} value={s.id}>
                                {name(s.id)}
                              </option>
                            ))}
                        </select>
                      ))}
                    </div>
                  </td>
                  <td className="px-1">
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:text-foreground"
                      aria-label={`Delete ${name(g.id)}`}
                      onClick={() => onChange(removeGate(value, g.id))}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select aria-label="Kind of part to add" className="rounded border bg-background px-1 py-1 font-mono text-base sm:text-xs" value={newKind} onChange={(ev) => setNewKind(ev.target.value as GateKind)}>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k] ?? k}
            </option>
          ))}
        </select>
        <ActionButton
          onClick={() => {
            const maxX = Math.max(0, ...Object.values(value.layout).map((p) => p.x));
            const col = newKind === 'INPUT' ? 0 : newKind === 'OUTPUT' ? Math.max(2, maxX) : Math.max(1, Math.min(maxX, 1));
            const row = gates.filter((g) => Math.abs((value.layout[g.id]?.x ?? 0) - col) < 0.5).length;
            onChange(addGate(value, newKind, col, row));
          }}
          disabled={gates.length >= MAX_EDIT_GATES}
        >
          Add part
        </ActionButton>
        <DemoNote>Choose a gate’s input wires from the menus; pick “remove” to take one away. A gate missing an input outputs X (unknown).</DemoNote>
      </div>
    </details>
  );
}

/** Truth table of a circuit's inputs and outputs, with the current switch row highlighted and an optional target column checked. */
export function TruthTableView({
  circuit,
  current,
  target,
  maxInputs = 5,
}: {
  circuit: Circuit;
  /** Current switch values, to highlight the live row. */
  current?: Record<string, 0 | 1>;
  /** Expected value of the first output for each row, for design challenges. */
  target?: readonly (0 | 1)[];
  maxInputs?: number;
}) {
  const rows = useMemo(() => {
    const c = sanitizeCircuit(circuit, minInputs);
    const ins = c.gates.filter((g) => g.kind === 'INPUT');
    const outs = c.gates.filter((g) => g.kind === 'OUTPUT');
    if (ins.length > maxInputs) return { ins, outs, rows: null };
    const list: { bits: (0 | 1)[]; outs: Logic[] }[] = [];
    for (let r = 0; r < 1 << ins.length; r++) {
      const bits = ins.map((_, k) => ((r >> (ins.length - 1 - k)) & 1) as 0 | 1);
      const sim = new LogicSim(c);
      const res = sim.apply(Object.fromEntries(ins.map((g, k) => [g.id, bits[k]])), 5000);
      list.push({ bits, outs: outs.map((o) => (res.oscillating ? X : sim.get(o.id))) });
    }
    return { ins, outs, rows: list };
  }, [circuit, maxInputs]);
  if (!rows.rows) return <DemoNote>The truth table is shown for up to {maxInputs} switches.</DemoNote>;
  if (rows.ins.length === 0 || rows.outs.length === 0) return <DemoNote>Add at least one switch and one lamp to see a truth table.</DemoNote>;
  const live = current ? rows.ins.map((g) => current[g.id] ?? 0).reduce<number>((a, b) => a * 2 + b, 0) : -1;
  const cell = (v: Logic) => (v === X ? 'X' : String(v));
  return (
    <div className="overflow-x-auto">
      <table className="font-mono text-xs" aria-label="Truth table">
        <thead>
          <tr className="text-muted-foreground">
            {rows.ins.map((g) => (
              <th key={g.id} className="px-2 font-normal">
                {g.label ?? g.id}
              </th>
            ))}
            <th className="px-1" />
            {rows.outs.map((g) => (
              <th key={g.id} className="px-2 font-normal">
                {g.label ?? g.id}
              </th>
            ))}
            {target && <th className="px-2 font-normal">target</th>}
          </tr>
        </thead>
        <tbody>
          {rows.rows.map((r, i) => {
            const ok = target ? r.outs[0] === target[i] : null;
            return (
              <tr key={i} style={{ background: i === live ? 'rgba(192, 132, 252, 0.18)' : undefined }}>
                {r.bits.map((b, k) => (
                  <td key={k} className="px-2 text-center" style={{ color: b ? INK.one : undefined }}>
                    {b}
                  </td>
                ))}
                <td className="px-1 text-muted-foreground">│</td>
                {r.outs.map((v, k) => (
                  <td key={k} className="px-2 text-center" style={{ color: v === 1 ? INK.one : v === X ? INK.unknown : undefined }}>
                    {cell(v)}
                  </td>
                ))}
                {target && (
                  <td className="px-2 text-center" style={{ color: ok ? INK.good : INK.fault }}>
                    {target[i]} {ok ? '✓' : '✗'}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
