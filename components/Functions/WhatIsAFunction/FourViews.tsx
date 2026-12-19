'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Label, Plot } from '../shared/Plot';
import { FormulaField, Stage, useFormula } from '../shared/ui';

/** One rule seen four ways: as a formula, a machine, a table and a graph, all reading the same input. */
export function FourViews() {
  const rule = useFormula('x^2 - 2');
  const [x, setX] = useState(3);
  const y = rule.f(x);
  const has = Number.isFinite(y);
  const onChart = has && Math.abs(y) <= 8;
  const row = [-3, -2, -1, 0, 1, 2, 3];
  return (
    <DemoFrame>
      <Stage>
        <div className="mb-3 flex items-center justify-center gap-2 font-mono text-sm" aria-live="polite">
          <span className="rounded-md px-2 py-1 font-bold" style={{ color: INK.background, background: INK.input }}>
            {show(x)}
          </span>
          <span aria-hidden="true">→</span>
          <span className="rounded-lg border-2 px-3 py-2" style={{ borderColor: INK.f, color: INK.f }}>
            {rule.text}
          </span>
          <span aria-hidden="true">→</span>
          <span className="rounded-md px-2 py-1 font-bold" style={{ color: INK.background, background: has ? INK.output : INK.bad }}>
            {show(y)}
          </span>
        </div>
        <Plot x={[-6, 6]} y={[-8, 8]} label={`Graph of ${rule.text}, with the input ${show(x)} marked`}>
          {(s) => (
            <>
              <Curve f={rule.f} s={s} />
              {has && (
                <g clipPath={s.clip} strokeDasharray="4 4" strokeWidth={1.6}>
                  <line x1={s.x(x)} x2={s.x(x)} y1={s.y(0)} y2={s.y(Math.max(-9, Math.min(9, y)))} stroke={INK.input} />
                  {onChart && <line x1={s.x(x)} x2={s.x(0)} y1={s.y(y)} y2={s.y(y)} stroke={INK.output} />}
                </g>
              )}
              {onChart && <Dots points={[[x, y]]} s={s} colour={INK.output} r={6} />}
              {onChart && (
                <Label x={s.x(x) + (x > 3 ? -10 : 10)} y={Math.max(s.box.top + 12, s.y(y) - 8)} anchor={x > 3 ? 'end' : 'start'} colour={INK.output}>
                  ({show(x)}, {show(y)})
                </Label>
              )}
              <Handle s={s} x={x} y={0} lock="x" step={0.25} onMove={(v) => setX(v)} label="Input x" />
            </>
          )}
        </Plot>
        <div className="mt-2 overflow-x-auto">
          <table className="mx-auto border-collapse font-mono text-xs">
            <tbody>
              {(['x', 'f(x)'] as const).map((name) => (
                <tr key={name}>
                  <th scope="row" className="border border-white/15 px-2 py-1 text-left" style={{ color: name === 'x' ? INK.input : INK.output }}>
                    {name}
                  </th>
                  {row.map((v) => (
                    <td key={v} className="min-w-9 border border-white/15 px-1.5 py-1 text-center" style={v === x ? { background: 'rgba(253, 224, 71, 0.2)' } : undefined}>
                      {name === 'x' ? show(v) : Number.isFinite(rule.f(v)) ? show(rule.f(v), 3) : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Stage>
      <DemoControls>
        <FormulaField formula={rule} label="The rule (use x for the input)" presets={['x^2 - 2', '2x + 1', '6/x', 'sqrt(x + 4)', '|x| - 3', '2^x']} />
        <DemoCallout tone={has ? undefined : 'rose'}>
          {has
            ? `The input ${show(x)} gives ${show(y)}${onChart ? `, so the point (${show(x)}, ${show(y)}) is on the graph` : ', which is off the top or bottom of this chart'}. Put in ${show(x)} again and you will get ${show(y)} again: that is the promise a function makes.`
            : `This rule has no answer for ${show(x)}, so the graph has no point above or below it. The dash in the table marks the same thing.`}
        </DemoCallout>
        <DemoNote>Drag the yellow dot along the axis, or select it and use the arrow keys. Formulas can use + − * / ^, brackets, |x|, sqrt, sin, cos, ln and log.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
