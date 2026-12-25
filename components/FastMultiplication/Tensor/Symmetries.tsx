'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { STRASSEN, changeBasis, flipOver, isCorrect, rotate, type Unimodular } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, Key } from '../shared/Kit';
import { LinearForm } from '../shared/formulas';
import { INK } from '../shared/palette';

const MATRICES: { id: string; m: Unimodular; label: string }[] = [
  { id: 'I', m: [1, 0, 0, 1], label: 'leave alone' },
  { id: 'S', m: [0, 1, 1, 0], label: 'swap' },
  { id: 'E', m: [1, 1, 0, 1], label: 'add' },
  { id: 'N', m: [1, 0, 0, -1], label: 'sign' },
];
const pick = (id: string) => MATRICES.find((x) => x.id === id)!.m;

/** New seven-product schemes from Strassen's, by changing coordinates and turning the tensor. */
export function Symmetries() {
  const [P, setP] = useState('I');
  const [Q, setQ] = useState('E');
  const [R, setR] = useState('I');
  const [turns, setTurns] = useState(0);
  const [over, setOver] = useState(false);
  let s = changeBasis(STRASSEN, pick(P), pick(Q), pick(R));
  for (let t = 0; t < turns; t++) s = rotate(s);
  if (over) s = flipOver(s);
  const ok = isCorrect(s);
  const same = s.u.every((u, k) => u.join() === STRASSEN.u[k].join() && s.v[k].join() === STRASSEN.v[k].join() && s.w[k].join() === STRASSEN.w[k].join());
  const row = (label: string, value: string, set: (v: string) => void) => (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <OptionGroup aria-label={label} value={value} onValueChange={set} options={MATRICES.map((x) => ({ value: x.id, label: x.label }))} />
    </div>
  );
  return (
    <DemoFrame>
      <Board>
        <Caption>The seven products of the scheme you have made. Each is still a sum of entries of A times a sum of entries of B.</Caption>
        <div className="grid gap-1 font-mono text-xs sm:grid-cols-2">
          {s.u.map((u, k) => (
            <p key={k} className="rounded px-2 py-1" style={{ background: INK.panel }}>
              <span style={{ color: INK.product }}>M<sub>{k + 1}</sub></span> = <LinearForm coeffs={u} letter="a" columns={2} colour={INK.a} /> <LinearForm coeffs={s.v[k]} letter="b" columns={2} colour={INK.b} />
            </p>
          ))}
        </div>
        <Key items={[[INK.a, 'entries of A'], [INK.b, 'entries of B'], [INK.product, 'products']]} />
      </Board>
      <DemoControls>
        {row('Rows of A and C', P, setP)}
        {row('Columns of A and rows of B', Q, setQ)}
        {row('Columns of B and C', R, setR)}
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Turn the roles of A, B and C" value={turns} onValueChange={setTurns} options={[{ value: 0, label: 'A, B, C' }, { value: 1, label: 'B, C, A' }, { value: 2, label: 'C, A, B' }]} />
          <ToggleButton pressed={over} onPressedChange={setOver}>Transpose everything</ToggleButton>
        </div>
        <DemoCallout tone={ok ? 'emerald' : 'rose'}>
          {ok
            ? same
              ? 'This is Strassen’s scheme exactly. Change any of the choices to make another.'
              : 'A different list of seven products, checked exactly, and still correct. Every scheme you can make here has seven products, and de Groote showed in 1978 that every seven-product scheme for 2 × 2 arises this way from Strassen’s.'
            : 'Not correct.'}
        </DemoCallout>
        <DemoNote>
          Changing coordinates uses (PAQ<sup>−1</sup>)(QBR<sup>−1</sup>) = P(AB)R<sup>−1</sup>: run any scheme on the disguised matrices and undo P and R at the end. Turning uses the fact that the trace of ABC is unchanged when A, B and C are cycled, which
          is why the three sides of the tensor can swap roles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
