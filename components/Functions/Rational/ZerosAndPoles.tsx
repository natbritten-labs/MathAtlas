'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { plus, polyText, show, times } from '@/lib/functions/format';
import { degree, evalPoly } from '@/lib/functions/polynomials';
import { analyseRational, fromZerosAndPoles, rationalFn } from '@/lib/functions/rational';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const bracket = (r: number) => (r === 0 ? 'x' : `(x${plus(-r)})`);
const product = (roots: readonly number[]) => [...roots].sort((a, b) => a - b).map(bracket).join('');
const list = (xs: readonly number[]) => xs.map((v) => show(v)).join(xs.length > 2 ? ', ' : ' and ');

interface State {
  zeros: number[];
  poles: number[];
  lead: number;
}

const EXAMPLES: { label: string; state: State }[] = [
  { label: '1/x', state: { zeros: [], poles: [0], lead: 1 } },
  { label: 'Two poles', state: { zeros: [0], poles: [-2, 2], lead: 4 } },
  { label: 'Double pole', state: { zeros: [], poles: [1, 1], lead: 2 } },
  { label: 'Slanting', state: { zeros: [-1, 2], poles: [0], lead: 1 } },
];

/** A fraction of polynomials, built by placing its zeros and its poles. */
export function ZerosAndPoles() {
  const [{ zeros, poles, lead }, set] = useState<State>({ zeros: [-2], poles: [1], lead: 2 });
  const r = useMemo(() => fromZerosAndPoles(zeros, poles, lead), [zeros, poles, lead]);
  const f = useMemo(() => rationalFn(r), [r]);
  const facts = useMemo(() => analyseRational(r), [r]);
  const bend = degree(facts.quotient);
  const far = useMemo(() => (x: number) => evalPoly(facts.quotient, x), [facts]);
  const top = zeros.length ? `${times(lead, '')}${product(zeros)}` : show(lead);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-6, 6]} y={[-8, 8]} label="A rational function with its zeros, poles and holes">
          {(s) => (
            <>
              {facts.poles.map((p) => (
                <Rule key={p.x} s={s} x={p.x} colour={INK.bad} />
              ))}
              <Curve f={far} s={s} colour={INK.ghost} dash="6 5" width={1.6} />
              <Curve f={f} s={s} width={2.6} />
              <Dots points={facts.holes.map((h) => [h.x, h.y] as const)} s={s} colour={INK.f} r={6} hollow />
              {zeros.map((z, i) => (
                <Handle key={`z${i}`} s={s} x={z} y={0} lock="x" step={0.5} r={7} colour={INK.output} onMove={(x) => set({ zeros: zeros.map((v, j) => (j === i ? x : v)), poles, lead })} label={`Zero ${i + 1}`} />
              ))}
              {poles.map((p, i) => (
                <Handle key={`p${i}`} s={s} x={p} y={-7} lock="x" step={0.5} r={7} colour={INK.bad} onMove={(x) => set({ zeros, poles: poles.map((v, j) => (j === i ? x : v)), lead })} label={`Pole ${i + 1}`} />
              ))}
            </>
          )}
        </Plot>
        <p className="mt-2 px-1 font-mono text-sm" style={{ color: INK.f }}>
          y = {zeros.length > 1 ? `[${top}]` : top} / {poles.length > 1 ? `[${product(poles)}]` : poles.length ? product(poles) : '1'}
        </p>
        <Key
          items={[
            { colour: INK.output, label: 'zeros of the top', dot: true },
            { colour: INK.bad, label: 'zeros of the bottom', dot: true },
            { colour: INK.ghost, label: 'where it heads far away', dashed: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <ActionButton key={e.label} onClick={() => set(e.state)}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <LabeledSlider label="Zeros" value={zeros.length} min={0} max={3} displayValue={zeros.length} onValueChange={(n) => set({ zeros: [...zeros, -3, 4, 2.5].slice(0, n), poles, lead })} />
          <LabeledSlider label="Poles" value={poles.length} min={0} max={3} displayValue={poles.length} onValueChange={(n) => set({ zeros, poles: [...poles, 3, -4, 0.5].slice(0, n), lead })} />
          <LabeledSlider label="Multiplier" value={lead} min={-5} max={5} step={0.5} displayValue={show(lead)} onValueChange={(v) => set({ zeros, poles, lead: v === 0 ? (lead > 0 ? -0.5 : 0.5) : v })} />
        </div>
        <DemoCallout>
          {facts.poles.length === 0
            ? 'There is no pole left, so the graph never runs off to infinity at a finite x.'
            : facts.poles
                .map((p) => `At x = ${show(p.x)} the bottom is zero and the top is not: ${p.left === p.right ? `both sides run off ${p.right > 0 ? 'upwards' : 'downwards'}, because the factor is ${p.order > 2 ? 'there an even number of times' : 'squared'}` : `the graph runs off ${p.left > 0 ? 'up' : 'down'} on the left and ${p.right > 0 ? 'up' : 'down'} on the right`}.`)
                .join(' ')}
          {facts.holes.length > 0 && ` At x = ${list(facts.holes.map((h) => h.x))} a factor cancels from top and bottom. The curve carries on smoothly, with a single point missing: 0/0 has no value.`}{' '}
          {bend === 0
            ? `Far from the middle the graph levels off towards ${show(facts.quotient[0])}.`
            : `Far from the middle it follows ${bend === 1 ? 'the line' : 'the curve'} y = ${polyText(facts.quotient)}.`}
        </DemoCallout>
        <DemoNote>Drag a green dot onto the same x as a red one to turn a pole into a hole.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
