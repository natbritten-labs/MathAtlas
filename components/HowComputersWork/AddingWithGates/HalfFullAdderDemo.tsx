'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fullAdder, halfAdder } from '@/lib/computers/circuits';
import type { CircuitLayout } from '@/lib/computers/layout';
import { LogicSim, circuitDepth, gateCount, truthTable } from '@/lib/computers/logic';
import { CircuitView } from '../shared/CircuitView';
import { INK } from '../shared/palette';

/**
 * Adding one column. A half adder adds two bits: the sum bit is XOR, the carry is AND. A full
 * adder also takes a carry in, so it can sit in any column of a longer sum; it is two half adders
 * and an OR. Tap the switches; every gate is simulated.
 */

type Which = 'half' | 'full';

const LAYOUT: Record<Which, CircuitLayout> = {
  half: { A: { x: 0, y: 0 }, B: { x: 0, y: 1.2 }, xor: { x: 1, y: 0 }, and: { x: 1, y: 1.2 }, S: { x: 2, y: 0 }, C: { x: 2, y: 1.2 } },
  full: {
    A: { x: 0, y: 0 },
    B: { x: 0, y: 1 },
    Cin: { x: 0, y: 2.4 },
    fp: { x: 1, y: 0.5 },
    fg: { x: 1, y: 1.6 },
    fs: { x: 2, y: 0.9 },
    ft: { x: 2, y: 2.3 },
    fc: { x: 3, y: 2 },
    S: { x: 4, y: 0.9 },
    Cout: { x: 4, y: 2 },
  },
};

export function HalfFullAdderDemo() {
  const [which, setWhich] = useState<Which>('full');
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>({ A: 1, B: 1, Cin: 1 });
  const circuit = useMemo(() => (which === 'half' ? halfAdder() : fullAdder()), [which]);
  const names = which === 'half' ? ['A', 'B'] : ['A', 'B', 'Cin'];
  const outs = which === 'half' ? ['C', 'S'] : ['Cout', 'S'];
  const sim = useMemo(() => {
    const s = new LogicSim(circuit);
    for (const g of circuit.gates) if (g.kind === 'INPUT') s.set(g.id, inputs[g.id] ?? 0);
    s.run();
    return s;
  }, [circuit, inputs]);
  const table = useMemo(() => truthTable(circuit)!, [circuit]);
  const total = names.reduce((s, v) => s + (inputs[v] ?? 0), 0);
  const carry = sim.get(outs[0]);
  const sum = sim.get('S');
  const row = names.reduce((r, v) => r * 2 + (inputs[v] ?? 0), 0);

  const callout = (
    <>
      {names.map((v) => inputs[v] ?? 0).join(' + ')} = {total}, which is <strong>{total.toString(2).padStart(2, '0')}</strong> in binary: carry{' '}
      <strong style={{ color: carry === 1 ? INK.one : undefined }}>{carry}</strong>, sum <strong style={{ color: sum === 1 ? INK.one : undefined }}>{sum}</strong>.{' '}
      {which === 'half'
        ? total === 2
          ? 'Two 1s make 10: the sum bit is 0 and the 1 carries into the next column, just as 5 + 5 carries in decimal.'
          : 'The sum bit is 1 when exactly one input is 1 (XOR); the carry is 1 only when both are (AND).'
        : total === 3
          ? 'Three 1s make 11: the sum bit is 1 and a carry goes on. The full adder is two half adders, one for A + B and one adding the carry in, with an OR to collect a carry from either.'
          : 'The sum bit is 1 when an odd number of inputs are 1; the carry is 1 when at least two are, the majority function.'}
    </>
  );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CircuitView
          circuit={circuit}
          layout={LAYOUT[which]}
          value={(id) => sim.get(id)}
          label={which === 'half' ? 'Half adder' : 'Full adder'}
          onToggleInput={(id) => setInputs((s) => ({ ...s, [id]: s[id] ? 0 : 1 }))}
          rowHeight={56}
        />
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Adder"
          value={which}
          onValueChange={setWhich}
          options={[
            { value: 'half', label: 'Half adder' },
            { value: 'full', label: 'Full adder' },
          ]}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Inputs">
          {names.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={inputs[v] === 1}
              onClick={() => setInputs((s) => ({ ...s, [v]: s[v] ? 0 : 1 }))}
              className="rounded border px-3 py-1 font-mono text-sm"
              style={{ borderColor: inputs[v] ? INK.one : undefined, color: inputs[v] ? INK.one : undefined }}
            >
              {v} = {inputs[v] ?? 0}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="font-mono text-xs">
            <thead>
              <tr className="text-muted-foreground">
                {names.map((v) => (
                  <th key={v} className="px-2 font-normal">
                    {v}
                  </th>
                ))}
                <th className="px-2 font-normal">{outs[0] === 'C' ? 'Carry' : 'Cout'}</th>
                <th className="px-2 font-normal">Sum</th>
              </tr>
            </thead>
            <tbody>
              {table.map((r, k) => (
                <tr key={k} style={k === row ? { background: 'rgba(192, 132, 252, 0.18)' } : undefined}>
                  {r.inputs.map((b, j) => (
                    <td key={j} className="px-2 text-center">
                      {b}
                    </td>
                  ))}
                  {/* Outputs are listed in circuit order: sum, then carry. */}
                  <td className="px-2 text-center" style={{ color: r.outputs[1] === 1 ? INK.one : undefined }}>
                    {r.outputs[1]}
                  </td>
                  <td className="px-2 text-center" style={{ color: r.outputs[0] === 1 ? INK.one : undefined }}>
                    {r.outputs[0]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gateCount(circuit)} label="gates" />
          <DemoStat value={circuitDepth(circuit) ?? 0} label="gate delays, worst path" />
          <DemoStat value={`${carry}${sum}`} label="carry and sum, in binary" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Tap a switch in the diagram or use the buttons. The two outputs read together, carry then sum, are the count of 1s at the inputs in binary.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
