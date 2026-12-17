'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { canonicalSop, mintermsOf, sopCircuit, termText, type Cell } from '@/lib/computers/boolean';
import { autoLayout, type CircuitLayout } from '@/lib/computers/layout';
import { circuitDepth, evaluate, gateCount, type Logic } from '@/lib/computers/logic';
import { CircuitView } from '../shared/CircuitView';
import { INK } from '../shared/palette';

/**
 * From a truth table to a circuit. Edit the output column; the canonical sum of products (one AND
 * per row that outputs 1, OR-ed together) is built and simulated. Flip the switches and exactly
 * one AND gate, the one matching the row, lights when the output is 1.
 */

type N = 2 | 3;
const NAMES = ['A', 'B', 'C'];

const PRESETS: Record<string, { n: N; ones: number[]; label: string }> = {
  majority: { n: 3, ones: [3, 5, 6, 7], label: 'Majority' },
  parity: { n: 3, ones: [1, 2, 4, 7], label: 'Odd parity' },
  xor: { n: 2, ones: [1, 2], label: 'XOR' },
  implies: { n: 2, ones: [0, 1, 3], label: 'A implies B' },
};

const tableOf = (n: number, ones: number[]): Cell[] => Array.from({ length: 1 << n }, (_, i) => (ones.includes(i) ? 1 : 0));

function handLayout(n: number, terms: number, ids: string[]): CircuitLayout {
  const rows = Math.max(terms, n * 1.5);
  const l: CircuitLayout = {};
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? 0 : (i * (rows - 1)) / (n - 1);
    l[NAMES[i]] = { x: 0, y };
    l[`not_${NAMES[i]}`] = { x: 1, y: y + 0.45 };
  }
  for (let k = 0; k < terms; k++) l[`and${k}`] = { x: 2, y: terms === 1 ? (rows - 1) / 2 : (k * (rows - 1)) / Math.max(1, terms - 1) };
  l.or = { x: 3, y: (rows - 1) / 2 };
  l.Y = { x: 4, y: (rows - 1) / 2 };
  for (const id of ids) if (!l[id]) l[id] = { x: 3, y: (rows - 1) / 2 };
  return l;
}

export function TruthTableCircuitDemo() {
  const [n, setN] = useState<N>(3);
  const [table, setTable] = useState<Cell[]>(tableOf(3, PRESETS.majority.ones));
  const [preset, setPreset] = useState('majority');
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>({ A: 1, B: 0, C: 1 });
  const names = useMemo(() => NAMES.slice(0, n), [n]);
  const terms = useMemo(() => canonicalSop(table, n), [table, n]);
  const circuit = useMemo(() => sopCircuit(terms, names), [terms, names]);
  const layout = useMemo(() => {
    const ids = circuit.gates.map((g) => g.id);
    return terms.length === 0 ? autoLayout(circuit) : handLayout(n, terms.length, ids);
  }, [circuit, terms.length, n]);
  const values = useMemo(() => evaluate(circuit, Object.fromEntries(names.map((v) => [v, (inputs[v] ?? 0) as Logic]))), [circuit, inputs, names]);
  const row = names.reduce((r, v) => r * 2 + (inputs[v] ?? 0), 0);
  const out = values.get('Y');
  const ones = mintermsOf(table);
  const depth = circuitDepth(circuit) ?? 0;
  const bits = (r: number) => r.toString(2).padStart(n, '0');

  let callout: React.ReactNode;
  if (ones.length === 0) callout = 'Every row is 0, so the circuit is just a constant 0: no AND gates at all. Tap a row’s output to make it 1.';
  else if (out === 1)
    callout = (
      <>
        Row {bits(row)} outputs 1, so it has its own AND gate, <strong style={{ color: INK.one }}>{termText({ value: row, mask: 0 }, names)}</strong>, which is 1 for this row and
        no other. It is the only AND lit, and the OR passes its 1 to Y. Each variable appears plain where the row has a 1 and inverted where it has a 0.
      </>
    );
  else
    callout = (
      <>
        Row {bits(row)} outputs 0, so no AND gate matches it: every AND is 0 and so is the OR. The circuit has one AND for each of the {ones.length} rows that output 1, which is why
        this recipe always works but is rarely the smallest.
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CircuitView
          circuit={circuit}
          layout={layout}
          value={(id) => values.get(id) ?? 2}
          label="Canonical sum-of-products circuit"
          onToggleInput={(id) => setInputs((s) => ({ ...s, [id]: s[id] ? 0 : 1 }))}
          rowHeight={terms.length > 5 ? 46 : 52}
        />
      </div>
      <DemoControls>
        <OptionGroup<N>
          aria-label="Number of inputs"
          value={n}
          onValueChange={(k) => {
            setN(k);
            setTable(Array(1 << k).fill(0));
            setPreset('');
          }}
          options={[2, 3].map((k) => ({ value: k as N, label: `${k} inputs` }))}
        />
        <OptionGroup<string>
          aria-label="Example"
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            setN(PRESETS[p].n);
            setTable(tableOf(PRESETS[p].n, PRESETS[p].ones));
          }}
          options={Object.entries(PRESETS).map(([k, v]) => ({ value: k, label: v.label }))}
        />
        <div className="overflow-x-auto">
          <table className="font-mono text-xs">
            <thead>
              <tr className="text-muted-foreground">
                {names.map((v) => (
                  <th key={v} className="px-2 font-normal">
                    {v}
                  </th>
                ))}
                <th className="px-2 font-normal">Y (tap)</th>
                <th className="px-2 text-left font-normal">its AND</th>
              </tr>
            </thead>
            <tbody>
              {table.map((v, r) => (
                <tr key={r} style={r === row ? { background: 'rgba(192, 132, 252, 0.18)' } : undefined}>
                  {bits(r)
                    .split('')
                    .map((b, k) => (
                      <td key={k} className="px-2 text-center">
                        {b}
                      </td>
                    ))}
                  <td className="px-1 text-center">
                    <button
                      type="button"
                      aria-label={`row ${bits(r)} output ${v}`}
                      onClick={() => {
                        setTable((t) => t.map((x, i) => (i === r ? (x === 1 ? 0 : 1) : x)));
                        setPreset('');
                      }}
                      className="rounded border px-2"
                      style={{ color: v === 1 ? INK.one : undefined, borderColor: v === 1 ? INK.one : undefined }}
                    >
                      {v}
                    </button>
                  </td>
                  <td className="px-2" style={{ color: v === 1 ? INK.text : INK.dim }}>
                    {v === 1 ? termText({ value: r, mask: 0 }, names) : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Switches">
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
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ones.length} label="rows that output 1 (AND gates)" />
          <DemoStat value={gateCount(circuit)} label="gates in all" />
          <DemoStat value={depth} label="gate delays, input to Y" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>A bar over a letter means NOT: B̄ is 1 when B is 0. Tap the switches in the diagram or use the buttons; yellow wires carry 1.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
