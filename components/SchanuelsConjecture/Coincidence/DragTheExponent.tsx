'use client';

import React, { useMemo, useState } from 'react';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { abs, cx, exp, scale, type Complex } from '@/lib/complex/arithmetic';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, Key, Panels, signed, Stat } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Spot {
  id: string;
  label: string;
  z: Complex;
  /** What e^z is there, exactly. */
  says: string;
  kind: 'identity' | 'algebraic' | 'trivial' | 'open';
}
const SPOTS: readonly Spot[] = [
  { id: 'pi-i', label: 'πi', z: cx(0, Math.PI), says: '−1', kind: 'identity' },
  { id: 'third', label: 'πi/3', z: cx(0, Math.PI / 3), says: '1/2 + (√3/2)i', kind: 'algebraic' },
  { id: 'half', label: 'πi/2', z: cx(0, Math.PI / 2), says: 'i', kind: 'algebraic' },
  { id: 'two', label: '2πi', z: cx(0, 2 * Math.PI), says: '1', kind: 'algebraic' },
  { id: 'log', label: 'log 2', z: cx(Math.log(2), 0), says: '2', kind: 'algebraic' },
  { id: 'zero', label: '0', z: cx(0, 0), says: '1', kind: 'trivial' },
];
const Z_VIEW = { re: 0, im: 3, half: 3.9 };
const W_VIEW = { re: 0, im: 0, half: 3.4 };
const START = cx(0.35, 2.2);

/** Move z and watch e^z. A straight path to z becomes a spiral. */
export function DragTheExponent() {
  const [z, setZ] = useState<Complex>(START);
  const move = (p: Complex) => {
    const near = SPOTS.find((s) => abs(cx(p.re - s.z.re, p.im - s.z.im)) < 0.09);
    // Away from the marked places a coordinate has two decimals, so it is a fraction.
    setZ(near ? near.z : cx(Math.round(p.re * 100) / 100, Math.round(p.im * 100) / 100));
  };
  const spot = SPOTS.find((s) => s.z.re === z.re && s.z.im === z.im);
  const w = exp(z);
  const trail = useMemo(() => Array.from({ length: 161 }, (_, k) => exp(scale(z, k / 160))), [z]);
  const show = (c: Complex) => `${signed(c.re, 3)} ${c.im < 0 ? '−' : '+'} ${signed(Math.abs(c.im), 3)}i`;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Plane
            view={Z_VIEW}
            label="The plane of exponents, with z to drag"
            caption={<>First picture: the exponent <i>z</i></>}
            handles={[{ id: 'z', label: 'The exponent z', z, onMove: move, colour: INK.input, tag: 'z', keyStep: 0.1 }]}
            overlay={(pen) => {
              pen.line([cx(0), z], INK.path, { width: 3 });
              for (const s of SPOTS) {
                pen.ring(s.z, INK.algebraic, 5);
                pen.text(s.z, s.label, INK.algebraic, { dx: 10, dy: 5 });
              }
            }}
          />
          <Plane
            view={W_VIEW}
            label={`The plane of values. e to the z is at ${show(w)}`}
            caption={<>Second picture: the path from 1 to <i>e<sup>z</sup></i></>}
            overlay={(pen) => {
              pen.line(Array.from({ length: 121 }, (_, k) => exp(cx(0, (2 * Math.PI * k) / 120))), 'rgba(148,163,184,0.5)', { width: 1.2 });
              pen.line(trail, INK.path, { width: 3 });
              pen.dot(cx(1), INK.slate, 4);
              pen.dot(cx(-1), INK.algebraic, 5);
              pen.text(cx(-1), '−1', INK.algebraic, { dx: -8, dy: -10, align: 'right' });
              pen.dot(w, spot ? INK.algebraic : INK.free, 7);
              if (abs(w) > 3.3) pen.text(cx(0, -3.05), 'e^z is outside this picture', INK.free, { dx: 0, dy: 0, align: 'center' });
            }}
          />
        </Panels>
        <Key items={[[INK.input, 'the exponent you move'], [INK.algebraic, 'algebraic values'], [INK.free, 'transcendental values']]} />
      </Board>
      <DemoControls>
        <Chips label="Places to try" options={SPOTS.map((s) => ({ value: s.id, label: s.label, name: `Go to ${s.label}` }))} value={spot?.id} onPick={(id) => setZ(SPOTS.find((s) => s.id === id)!.z)} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={spot ? spot.label : show(z)} label="z" />
          <Stat value={spot ? spot.says : show(w)} label={spot ? 'e^z, exactly' : 'e^z, to three decimals'} />
        </div>
        <DemoCallout tone={spot ? 'cyan' : undefined}>
          {spot?.kind === 'identity' ? (
            <>A half turn, and you land on −1 exactly. So <i>e</i><sup>π<i>i</i></sup> + 1 = 0. That one equation ties <i>e</i> to π.</>
          ) : spot?.kind === 'trivial' ? (
            <>Raising <i>e</i> to the power 0 gives 1. This is the only fraction whose exponential is a fraction.</>
          ) : spot?.id === 'log' ? (
            <>Log 2 is the power of <i>e</i> that gives 2, by definition. The exponential is simple here because the exponent is not.</>
          ) : spot ? (
            <>A fraction of a full turn lands on a corner of a regular polygon. These all follow from <i>e</i><sup>π<i>i</i></sup> = −1 by taking roots and powers.</>
          ) : (
            <>Both coordinates of your <i>z</i> are plain two-decimal fractions. Lindemann proved in 1882 that <i>e<sup>z</sup></i> is then transcendental: it is a root of no polynomial with whole-number coefficients. Drag <i>z</i> to a ringed place to see an exception.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
