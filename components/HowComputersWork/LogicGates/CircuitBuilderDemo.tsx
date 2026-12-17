'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CircuitBuilder } from '@/lib/computers/circuits';
import { autoLayout } from '@/lib/computers/layout';
import { circuitDepth, gateCount, truthTable, type Circuit } from '@/lib/computers/logic';
import type { EditableCircuit } from '@/lib/computers/circuit-edit';
import { CircuitEditor, TruthTableView, useSimulatedCircuit } from '../shared/CircuitEditor';
import { INK } from '../shared/palette';

/**
 * A circuit builder: place switches, gates and lamps, wire them by tapping, flip the switches,
 * and watch the truth table fill in. Presets show a half-finished XOR and a majority vote.
 */

type PresetId = 'xor' | 'majority' | 'blank';

function editable(c: Circuit): EditableCircuit {
  return { circuit: c, layout: autoLayout(c), inputs: Object.fromEntries(c.gates.filter((g) => g.kind === 'INPUT').map((g) => [g.id, 0 as const])) };
}

function preset(id: PresetId): EditableCircuit {
  const b = new CircuitBuilder('G');
  if (id === 'xor') {
    // XOR = (A OR B) AND NOT (A AND B)
    b.input('A');
    b.input('B');
    const o = b.gate('OR', ['A', 'B'], 'G1', 'OR');
    const a = b.gate('AND', ['A', 'B'], 'G2', 'AND');
    const n = b.gate('NOT', [a], 'G3');
    const y = b.gate('AND', [o, n], 'G4', 'AND');
    b.output('Y', y);
  } else if (id === 'majority') {
    b.input('A');
    b.input('B');
    b.input('C');
    const ab = b.gate('AND', ['A', 'B'], 'G1');
    const ac = b.gate('AND', ['A', 'C'], 'G2');
    const bc = b.gate('AND', ['B', 'C'], 'G3');
    b.output('Y', b.gate('OR', [ab, ac, bc], 'G4'));
  } else {
    b.input('A');
    b.input('B');
    b.output('Y', 'A');
    const c = b.build();
    c.gates[2].inputs = [];
    return { ...editable(c), layout: { A: { x: 0, y: 0 }, B: { x: 0, y: 1 }, Y: { x: 3, y: 0.5 } } };
  }
  return editable(b.build());
}

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'xor', label: 'XOR from AND, OR, NOT' },
  { id: 'majority', label: 'Majority of three' },
  { id: 'blank', label: 'Start from scratch' },
];

const KNOWN: Record<string, string> = {
  '0001': 'A AND B',
  '0111': 'A OR B',
  '0110': 'exclusive or (XOR): one or the other but not both',
  '1110': 'NAND',
  '1000': 'NOR',
  '1001': 'XNOR: the two switches agree',
  '00010111': 'majority: at least two of the three switches are on',
  '01101001': 'three-way XOR: an odd number of switches are on',
};

/** A name for the first lamp's function, if it is a familiar one. */
function nameFunction(c: Circuit): string | null {
  const rows = truthTable(c, 3);
  if (!rows || rows.length < 4 || rows[0].outputs.length === 0) return null;
  const key = rows.map((r) => r.outputs[0]).join('');
  return KNOWN[key] ?? null;
}

export function CircuitBuilderDemo() {
  const [which, setWhich] = useState<PresetId>('xor');
  const [value, setValue] = useState<EditableCircuit>(() => preset('xor'));
  const sim = useSimulatedCircuit(value);
  const outputs = value.circuit.gates.filter((g) => g.kind === 'OUTPUT');
  const lit = outputs.filter((g) => sim.value(g.id) === 1).length;
  const depth = sim.oscillating || sim.undecided ? null : circuitDepth(sim.circuit);
  const named = useMemo(() => nameFunction(sim.circuit), [sim.circuit]);

  let callout: React.ReactNode;
  if (sim.oscillating) callout = 'A loop with no stable state: the signal chases itself round and round. Loops are how memory is made (see Memory from Feedback), but this one never settles.';
  else if (sim.undecided)
    callout =
      'A loop that could hold either of two states, like the SR latch in Memory from Feedback. Nothing has picked one yet, so its wires read as unknown; this builder simulates each change from power-up, so it does not remember a state between edits.';
  else if (outputs.length === 0) callout = 'Place a lamp (Place → Lamp) and wire something into it to see an output.';
  else if (outputs.some((g) => g.inputs.length === 0)) callout = 'A lamp with nothing wired into it shows X: unknown. Choose Wire, tap a gate, then tap the lamp.';
  else if (named)
    callout = (
      <>
        {lit ? (
          <>
            The lamp is <strong style={{ color: INK.one }}>on</strong>
          </>
        ) : (
          'The lamp is off'
        )}
        . Whatever the wiring, the truth table says this circuit computes <strong>{named}</strong>. Flip the switches and watch the highlighted row move.
      </>
    );
  else callout = `${lit} of ${outputs.length} lamp${outputs.length === 1 ? ' is' : 's are'} lit. Every gate is simulated with a delay, so a change ripples through one gate at a time before the table row settles.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <CircuitEditor value={value} onChange={setValue} label="Your circuit" />
      </div>
      <DemoControls>
        <OptionGroup<PresetId>
          aria-label="Starting circuit"
          value={which}
          onValueChange={(id) => {
            setWhich(id);
            setValue(preset(id));
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gateCount(value.circuit)} label="gates" />
          <DemoStat value={depth ?? '–'} label="gate delays, input to lamp" />
          <DemoStat value={`${lit} / ${outputs.length}`} label="lamps lit" />
        </div>
        <TruthTableView circuit={value.circuit} current={value.inputs} />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Wires carrying 1 are yellow, 0 slate, and unknown (X) orange. Up to 40 parts; truth tables for up to five switches.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
