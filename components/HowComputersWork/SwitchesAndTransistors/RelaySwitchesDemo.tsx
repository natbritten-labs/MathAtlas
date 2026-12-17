'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { conducts, layoutNet, pathNodes, switches, type Inputs, type SwitchNet } from '@/lib/computers/switches';
import { INK } from '../shared/palette';
import { NetDrawing } from './NetDrawing';

/**
 * Switches between a battery and a lamp. In series the lamp lights only when every switch is
 * closed (AND); in parallel when any is (OR). A contact that opens when its relay is energised
 * (written A′) is NOT. The staircase circuit, a lamp worked from either end of a stairway, is
 * exclusive or. Every network is evaluated by tracing which contacts conduct.
 */

type Which = 'series' | 'parallel' | 'mixed' | 'staircase';

const contact = (name: string, id: string, negated = false): SwitchNet => ({ kind: 'switch', id, type: 'n', literal: { name, negated } });

const NETS: Record<Which, { net: SwitchNet; label: string; formula: string; vars: string[] }> = {
  series: { net: { kind: 'series', id: 's', parts: [contact('A', 'a'), contact('B', 'b')] }, label: 'In series', formula: 'A · B', vars: ['A', 'B'] },
  parallel: { net: { kind: 'parallel', id: 'p', parts: [contact('A', 'a'), contact('B', 'b')] }, label: 'In parallel', formula: 'A + B', vars: ['A', 'B'] },
  mixed: {
    net: { kind: 'series', id: 's', parts: [contact('A', 'a'), { kind: 'parallel', id: 'p', parts: [contact('B', 'b'), contact('C', 'c')] }] },
    label: 'A, then B or C',
    formula: 'A · (B + C)',
    vars: ['A', 'B', 'C'],
  },
  staircase: {
    net: {
      kind: 'parallel',
      id: 'p',
      parts: [
        { kind: 'series', id: 's1', parts: [contact('A', 'a1'), contact('B', 'b1', true)] },
        { kind: 'series', id: 's2', parts: [contact('A', 'a2', true), contact('B', 'b2')] },
      ],
    },
    label: 'Staircase',
    formula: 'A · B′ + A′ · B',
    vars: ['A', 'B'],
  },
};

const rowsOf = (vars: string[]): Inputs[] =>
  Array.from({ length: 1 << vars.length }, (_, r) => Object.fromEntries(vars.map((v, k) => [v, ((r >> (vars.length - 1 - k)) & 1) as 0 | 1])));

export function RelaySwitchesDemo() {
  const [which, setWhich] = useState<Which>('series');
  const [inputs, setInputs] = useState<Inputs>({ A: 1, B: 0, C: 0 });
  const spec = NETS[which];
  const layout = useMemo(() => layoutNet(spec.net), [spec]);
  const on = conducts(spec.net, inputs);
  const lit = pathNodes(spec.net, inputs);
  const closedCount = switches(spec.net).filter((s) => lit.has(s.id)).length;
  const table = rowsOf(spec.vars).map((r) => ({ r, y: conducts(spec.net, r) ? 1 : 0 }));
  const current = spec.vars.map((v) => inputs[v] ?? 0).join('');

  let callout: React.ReactNode;
  const state = spec.vars.map((v) => `${v} = ${inputs[v] ?? 0}`).join(', ');
  if (which === 'series')
    callout = on ? (
      <>
        Both switches are closed, so current runs through A and then B and the <strong style={{ color: INK.one }}>lamp lights</strong>. In series, every switch must be closed: that
        is AND.
      </>
    ) : (
      <>With {state}, the path is broken at an open switch and the lamp is dark. Switches in series behave like AND: the lamp lights only when A and B are both 1.</>
    );
  else if (which === 'parallel')
    callout = on ? (
      <>
        Current finds its way through {closedCount === 2 ? 'both branches' : `the ${lit.has('a') ? 'A' : 'B'} branch`}, so the <strong style={{ color: INK.one }}>lamp lights</strong>.
        In parallel, any closed switch will do: that is OR.
      </>
    ) : (
      <>Both branches are open, so the lamp is dark. Close either switch and it lights: parallel switches compute OR.</>
    );
  else if (which === 'mixed')
    callout = on ? (
      <>
        Current passes A and then {lit.has('b') && lit.has('c') ? 'both B and C' : lit.has('b') ? 'B' : 'C'}. The lamp computes {spec.formula}, read straight off the wiring: series
        for the dot, parallel for the plus.
      </>
    ) : (
      <>With {state} the lamp is dark. Brackets in the formula {spec.formula} are a sub-circuit: B and C side by side, the pair in series with A.</>
    );
  else
    callout = on ? (
      <>
        The <strong style={{ color: INK.one }}>lamp is lit</strong> because the switches disagree. Flip either one and it goes out: a switch at the bottom of the stairs and one at
        the top each toggle the light. The contacts marked ′ open when their switch is on, which is NOT.
      </>
    ) : (
      <>
        The switches agree ({state}), so neither branch conducts and the lamp is dark. This is exclusive or: {spec.formula}, built from four contacts, two of them the kind that open
        when switched on.
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => 40 + layout.height * Math.min(76, (w - 120) / layout.width) + 76} label={`Switches ${spec.formula} between a battery and a lamp; the lamp is ${on ? 'on' : 'off'}`}>
          {(w) => {
            const unit = Math.min(76, (w - 120) / layout.width);
            const netW = layout.width * unit;
            const x0 = (w - netW) / 2;
            const cx = w / 2;
            const top = 40;
            const bottom = top + layout.height * unit;
            const lampY = bottom + 30;
            const wire = (lit: boolean) => ({ stroke: lit ? INK.one : INK.zero, strokeWidth: lit ? 2.6 : 1.6 });
            const returnX = Math.max(x0 + netW + 28, cx + 70);
            return (
              <g fontFamily="ui-monospace, monospace">
                {/* Battery */}
                <line x1={cx - 16} x2={cx + 16} y1={14} y2={14} stroke={INK.text} strokeWidth={2.5} />
                <line x1={cx - 8} x2={cx + 8} y1={21} y2={21} stroke={INK.text} strokeWidth={2.5} />
                <text x={cx - 22} y={19} textAnchor="end" fontSize={11} fill={INK.dim}>
                  battery
                </text>
                <line x1={cx} x2={cx} y1={21} y2={top} {...wire(on)} />
                <NetDrawing net={spec.net} layout={layout} inputs={inputs} lit={lit} litColour={INK.one} unit={unit} x0={x0} y0={top} relay />
                <line x1={cx} x2={cx} y1={bottom} y2={lampY - 12} {...wire(on)} />
                {/* Lamp */}
                <circle cx={cx} cy={lampY} r={12} fill={on ? INK.one : INK.panel} stroke={on ? INK.one : INK.zero} strokeWidth={2} />
                {on && <circle cx={cx} cy={lampY} r={18} fill="none" stroke="rgba(250, 204, 21, 0.35)" strokeWidth={4} />}
                <text x={cx + 24} y={lampY + 4} fontSize={12} fill={on ? INK.one : INK.dim}>
                  lamp
                </text>
                {/* Return wire to the battery */}
                <path d={`M ${cx} ${lampY + 12} V ${lampY + 24} H ${returnX} V 14 H ${cx + 16}`} fill="none" {...wire(on)} />
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Switch network"
          value={which}
          onValueChange={setWhich}
          options={(Object.keys(NETS) as Which[]).map((k) => ({ value: k, label: NETS[k].label }))}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Switches">
          {spec.vars.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={inputs[v] === 1}
              onClick={() => setInputs((s) => ({ ...s, [v]: s[v] ? 0 : 1 }))}
              className="rounded border px-3 py-1 font-mono text-sm"
              style={{ borderColor: inputs[v] ? INK.one : undefined, color: inputs[v] ? INK.one : undefined }}
            >
              switch {v} {inputs[v] ? 'on' : 'off'}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="font-mono text-xs">
            <thead>
              <tr className="text-muted-foreground">
                {spec.vars.map((v) => (
                  <th key={v} className="px-2 text-center font-normal">
                    {v}
                  </th>
                ))}
                <th className="px-2 text-center font-normal">lamp</th>
              </tr>
            </thead>
            <tbody>
              {table.map(({ r, y }) => {
                const key = spec.vars.map((v) => r[v]).join('');
                return (
                  <tr key={key} style={key === current ? { background: 'rgba(192, 132, 252, 0.18)' } : undefined}>
                    {spec.vars.map((v) => (
                      <td key={v} className="px-2 text-center">
                        {r[v]}
                      </td>
                    ))}
                    <td className="px-2 text-center" style={{ color: y ? INK.one : undefined }}>
                      {y}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={spec.formula} label="the lamp computes" />
          <DemoStat value={on ? 'lit' : 'dark'} label="lamp" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Yellow marks the path current takes. A closed contact is drawn straight, an open one swung aside. A contact marked with ′ is closed when its switch is off.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
