'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { nandOnly, singleGate, type BasicGate } from '@/lib/computers/circuits';
import { autoLayout } from '@/lib/computers/layout';
import { gateCount, truthTable, type Circuit } from '@/lib/computers/logic';
import { sanitizeCircuit } from '@/lib/computers/layout';
import { minInputs, type EditableCircuit } from '@/lib/computers/circuit-edit';
import { CircuitEditor, TruthTableView } from '../shared/CircuitEditor';
import { INK } from '../shared/palette';

/**
 * Build a gate from NAND gates alone. The target's truth table is checked live against yours,
 * row by row, and the gate count is compared with the smallest known construction. Open play:
 * a solution can be loaded at any time.
 */

const TARGETS: BasicGate[] = ['NOT', 'AND', 'OR', 'NOR', 'XOR'];

/** Smallest NAND-only constructions with two-input NANDs (the solutions loaded by "Show a way"). */
const BEST: Record<BasicGate, number> = { NOT: 1, AND: 2, OR: 3, NOR: 4, XOR: 4, XNOR: 5 };

function start(kind: BasicGate): EditableCircuit {
  const ins = kind === 'NOT' ? ['A'] : ['A', 'B'];
  const gates = [...ins.map((id) => ({ id, kind: 'INPUT' as const, inputs: [], label: id })), { id: 'Y', kind: 'OUTPUT' as const, inputs: [], label: 'Y' }];
  const layout = Object.fromEntries([...ins.map((id, i) => [id, { x: 0, y: i }]), ['Y', { x: 3, y: (ins.length - 1) / 2 }]]);
  return { circuit: { gates }, layout, inputs: Object.fromEntries(ins.map((id) => [id, 0 as const])) };
}

function solution(kind: BasicGate): EditableCircuit {
  const c = nandOnly(kind);
  return { circuit: c, layout: autoLayout(c), inputs: Object.fromEntries(c.gates.filter((g) => g.kind === 'INPUT').map((g) => [g.id, 0 as const])) };
}

const targetColumn = (kind: BasicGate) => truthTable(singleGate(kind))!.map((r) => r.outputs[0] as 0 | 1);

export function NandChallengeDemo() {
  const [kind, setKind] = useState<BasicGate>('AND');
  const [value, setValue] = useState<EditableCircuit>(() => start('AND'));
  const target = useMemo(() => targetColumn(kind), [kind]);
  const check = useMemo(() => {
    const c: Circuit = sanitizeCircuit(value.circuit, minInputs);
    const rows = truthTable(c, 2);
    if (!rows || rows.length !== target.length || rows[0].outputs.length === 0) return null;
    return rows.map((r, i) => r.outputs[0] === target[i]);
  }, [value, target]);
  const matches = check ? check.filter(Boolean).length : 0;
  const solved = check !== null && matches === target.length;
  const nands = gateCount(value.circuit);
  const best = BEST[kind];

  let callout: React.ReactNode;
  if (solved)
    callout =
      nands <= best ? (
        <>
          <strong style={{ color: INK.good }}>Every row matches.</strong> {nands} NAND{nands === 1 ? '' : 's'}: as few as the smallest construction known for {kind}.
        </>
      ) : (
        <>
          <strong style={{ color: INK.good }}>Every row matches</strong>, with {nands} NANDs. It can be done with {best}.
        </>
      );
  else if (nands === 0) callout = `Place NAND gates (Place → NAND), wire the switches into them, and wire a gate into the lamp Y. Your circuit should behave like ${kind}.`;
  else callout = `${matches} of ${target.length} rows match ${kind} so far. The ✗ rows in the table are where your circuit and ${kind} disagree.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <CircuitEditor value={value} onChange={setValue} kinds={['NAND']} label={`Build ${kind} from NAND gates`} />
      </div>
      <DemoControls>
        <OptionGroup<BasicGate>
          aria-label="Gate to build"
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setValue(start(k));
          }}
          options={TARGETS.map((k) => ({ value: k, label: k }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setValue(solution(kind))}>Show a way</ActionButton>
          <ActionButton onClick={() => setValue(start(kind))}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={nands} label="NAND gates used" />
          <DemoStat value={best} label="smallest known" />
          <DemoStat value={`${matches} / ${target.length}`} label="rows matching" tone={solved ? 'emerald' : undefined} />
        </div>
        <TruthTableView circuit={value.circuit} current={value.inputs} target={target} />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Only NAND gates can be placed here. Tying both inputs of a NAND to the same wire makes a NOT.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
