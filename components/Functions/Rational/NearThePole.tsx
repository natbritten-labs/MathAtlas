'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { approach, verdict, type SideVerdict } from '@/lib/functions/approach';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { FormulaField, Stage, useFormula } from '../shared/ui';

const PRESETS = ['1/(x - 2)', '1/(x - 2)^2', '(x^2 - 4)/(x - 2)', 'sin(x)/x', '|x|/x', '(x^2 + 1)/(x - 1)'];

const say = (v: SideVerdict, side: string) =>
  v.kind === 'settles' ? `from the ${side} the values settle near ${show(v.at, 4)}` : v.kind === 'grows' ? `from the ${side} they run off ${v.sign > 0 ? 'upwards' : 'downwards'} without stopping` : v.kind === 'empty' ? `there are no values on the ${side}` : `from the ${side} they do not settle in this table`;

/** Step ten times closer to one input, again and again, and watch what the outputs do. */
export function NearThePole() {
  const formula = useFormula(PRESETS[0]);
  const [a, setA] = useState(2);
  const [k, setK] = useState(1);
  const rows = useMemo(() => approach(formula.f, a), [formula.f, a]);
  const here = formula.f(a);
  const [left, right] = [verdict(rows.map((r) => r.left)), verdict(rows.map((r) => r.right))];
  const now = rows[k - 1];
  const near = ([[a - now.distance, now.left], [a + now.distance, now.right]] as const).filter((p) => Number.isFinite(p[1]));
  const ordinary = left.kind === 'settles' && right.kind === 'settles' && Math.abs(left.at - right.at) <= 1e-2 * Math.max(1, Math.abs(right.at));
  const meaning = Number.isFinite(here)
    ? `The formula gives ${show(here, 5)} at x = ${show(a)} itself${ordinary ? ', and the values on both sides close in on it' : ''}.`
    : ordinary
      ? 'There is no value at the point itself, but both sides agree about what it would be. That is a hole, and one number would fill it.'
      : left.kind === 'grows' || right.kind === 'grows'
        ? 'Dividing by something nearly zero gives something enormous, and no number could fill the gap.'
        : 'There is no value at the point itself, and no single number would join the two sides.';
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[a - 4, a + 4]} y={[-10, 10]} height={(w) => Math.min(280, Math.max(210, w * 0.42))} label={`The graph of ${formula.text} near x = ${show(a)}`}>
          {(s) => (
            <>
              <Rule s={s} x={a} colour={INK.input} />
              <Curve f={formula.f} s={s} width={2.6} />
              <Dots points={near} s={s} colour={INK.output} r={5} />
            </>
          )}
        </Plot>
        <table className="mt-2 w-full text-right font-mono text-xs tabular-nums sm:text-sm">
          <thead>
            <tr className="opacity-70">
              <th className="px-1 py-1 text-left font-normal">distance</th>
              <th className="px-1 py-1 font-normal">just left</th>
              <th className="px-1 py-1 font-normal">just right</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.distance} style={{ color: i === k - 1 ? INK.output : undefined, opacity: i < k ? 1 : 0.35 }}>
                <td className="px-1 py-0.5 text-left">{r.distance.toFixed(i + 1)}</td>
                <td className="px-1 py-0.5">{i < k ? show(r.left, 6) : '·'}</td>
                <td className="px-1 py-0.5">{i < k ? show(r.right, 6) : '·'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Stage>
      <DemoControls>
        <FormulaField formula={formula} label="Type a formula" presets={PRESETS} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Close in on x =" value={a} min={-5} max={5} step={0.5} displayValue={show(a)} onValueChange={setA} tone="amber" />
          <LabeledSlider label="Steps, each ten times closer" value={k} min={1} max={6} displayValue={k} onValueChange={setK} />
        </div>
        <DemoCallout>
          {k < 3 ? `Standing ${show(now.distance)} away from x = ${show(a)}, the outputs are ${show(now.left, 5)} and ${show(now.right, 5)}. Step closer.` : `Going by the table, ${say(left, 'left')}, and ${say(right, 'right')}. ${meaning}`}
        </DemoCallout>
        <DemoNote>A table like this is strong evidence, not proof: six steps cannot say what the seventh will do. The green dots soon leave the chart at a pole.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
