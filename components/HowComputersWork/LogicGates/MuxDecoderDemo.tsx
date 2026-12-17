'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { decoder, mux2, mux4 } from '@/lib/computers/circuits';
import { autoLayout, type CircuitLayout } from '@/lib/computers/layout';
import { LogicSim, gateCount, type Circuit } from '@/lib/computers/logic';
import { CircuitView } from '../shared/CircuitView';
import { INK } from '../shared/palette';

/**
 * Multiplexers choose one of several inputs by a binary number on their select lines; decoders
 * turn a binary number into one lit line out of many. Flip the switches on the gate-level circuits.
 */

type Which = 'mux2' | 'mux4' | 'decoder';

const BUILD: Record<Which, () => Circuit> = { mux2, mux4, decoder: () => decoder(2) };

const LABEL: Record<Which, string> = { mux2: '2-to-1 multiplexer', mux4: '4-to-1 multiplexer', decoder: '2-to-4 decoder' };

/** Hand layouts: data inputs on top, select lines and their inverters below, one AND per data input in a column. */
const LAYOUTS: Partial<Record<Which, CircuitLayout>> = {
  mux2: { I0: { x: 0, y: 0 }, I1: { x: 0, y: 1 }, S: { x: 0, y: 2.2 }, ns: { x: 1, y: 2.2 }, a0: { x: 2, y: 0 }, a1: { x: 2, y: 1 }, o: { x: 3, y: 0.5 }, Y: { x: 4, y: 0.5 } },
  mux4: {
    I0: { x: 0, y: 0 },
    I1: { x: 0, y: 1 },
    I2: { x: 0, y: 2 },
    I3: { x: 0, y: 3 },
    S0: { x: 0, y: 4.2 },
    S1: { x: 0, y: 5.2 },
    nS0: { x: 1, y: 4.2 },
    nS1: { x: 1, y: 5.2 },
    t0: { x: 2, y: 0 },
    t1: { x: 2, y: 1 },
    t2: { x: 2, y: 2 },
    t3: { x: 2, y: 3 },
    o: { x: 3, y: 1.5 },
    Y: { x: 4, y: 1.5 },
  },
};

const START: Record<Which, Record<string, 0 | 1>> = {
  mux2: { I0: 1, I1: 0, S: 0 },
  mux4: { I0: 0, I1: 1, I2: 1, I3: 0, S0: 1, S1: 0 },
  decoder: { S0: 1, S1: 0 },
};

export function MuxDecoderDemo() {
  const [which, setWhich] = useState<Which>('mux4');
  const [inputs, setInputs] = useState<Record<string, 0 | 1>>(START.mux4);
  const circuit = useMemo(() => BUILD[which](), [which]);
  const layout = useMemo(() => LAYOUTS[which] ?? autoLayout(circuit), [circuit, which]);
  const values = useMemo(() => {
    const sim = new LogicSim(circuit);
    sim.apply(inputs);
    return (id: string) => sim.get(id);
  }, [circuit, inputs]);

  const sel = which === 'mux2' ? inputs.S : (inputs.S1 ?? 0) * 2 + (inputs.S0 ?? 0);
  let callout: React.ReactNode;
  if (which === 'decoder')
    callout = (
      <>
        Select lines read {inputs.S1}{inputs.S0} in binary, which is {sel}, so output <strong style={{ color: INK.one }}>D{sel}</strong> alone is lit. Each output is an AND of the
        select lines or their inverses: exactly one AND matches any number. A memory chip uses a decoder like this to pick one row out of many.
      </>
    );
  else {
    const chosen = `I${sel}`;
    callout = (
      <>
        The select {which === 'mux2' ? 'line is' : `lines read ${inputs.S1}${inputs.S0}, which is`} {sel}, so the output copies <strong>{chosen}</strong> ={' '}
        <strong style={{ color: inputs[chosen] ? INK.one : INK.dim }}>{inputs[chosen]}</strong>. Flip {chosen} and Y follows; flip any other data input and nothing happens.
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CircuitView
          circuit={circuit}
          layout={layout}
          value={values}
          label={LABEL[which]}
          onToggleInput={(id) => setInputs((s) => ({ ...s, [id]: s[id] ? 0 : 1 }))}
          rowHeight={which === 'mux2' ? 56 : 52}
        />
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Circuit"
          value={which}
          onValueChange={(w) => {
            setWhich(w);
            setInputs(START[w]);
          }}
          options={(Object.keys(LABEL) as Which[]).map((w) => ({ value: w, label: LABEL[w] }))}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Switches">
          {circuit.gates
            .filter((g) => g.kind === 'INPUT')
            .map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={inputs[g.id] === 1}
                onClick={() => setInputs((s) => ({ ...s, [g.id]: s[g.id] ? 0 : 1 }))}
                className="rounded border px-2 py-1 font-mono text-xs"
                style={{ borderColor: inputs[g.id] ? INK.one : undefined, color: inputs[g.id] ? INK.one : undefined }}
              >
                {g.id} = {inputs[g.id] ?? 0}
              </button>
            ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={gateCount(circuit)} label="gates" />
          <DemoStat value={sel} label="selected number" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Tap a switch in the diagram, or use the buttons. Every gate here is simulated, not looked up.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
