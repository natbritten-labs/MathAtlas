'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { AS_OF_TEXT, CONSEQUENCES, type Assumption, type Verdict } from '@/lib/goldbach/status';
import { Board } from '../shared/Plot';
import { INK } from '../shared/palette';

const LOOK: Record<Verdict, { c: string; label: string }> = {
  yes: { c: INK.good, label: 'yes' },
  large: { c: INK.prime, label: 'for large numbers' },
  most: { c: INK.model, label: 'with a bound' },
  no: { c: INK.bad, label: 'not known' },
};
const TAKE: Record<Assumption, { label: string; text: string }> = {
  nothing: { label: 'Nothing extra', text: 'Using only accepted theorems, three primes are settled and two are not.' },
  'zero-free': { label: 'A zero-free strip', text: 'This assumes that the zeros of all L-functions stay away from the edge of the critical strip by a fixed distance. It is weaker than GRH. It helps with counting exceptions, and with nothing else here.' },
  grh: { label: 'GRH', text: 'The generalised Riemann hypothesis puts every zero on the critical line. It gives three primes with less work and makes exceptions rarer. Two primes for every even number do not follow from it by any argument that people know.' },
  goldbach: { label: 'Goldbach’s conjecture', text: 'Goldbach’s conjecture gives everything on this list. The arrows do not run backwards.' },
};

/** Pick an assumption and see which statements it would settle. */
export function WhatWouldFollow() {
  const [a, setA] = useState<Assumption>('grh');

  return (
    <DemoFrame>
      <Board>
        {CONSEQUENCES.map((c) => {
          const { verdict, why } = c.answers[a];
          return (
            <div key={c.question} className="rounded-md p-3" style={{ background: INK.panel, borderLeft: `4px solid ${LOOK[verdict].c}` }}>
              <p className="font-semibold">{c.question}</p>
              <p className="mt-1"><span className="font-semibold" style={{ color: LOOK[verdict].c }}>{LOOK[verdict].label[0].toUpperCase() + LOOK[verdict].label.slice(1)}.</span> <span style={{ color: INK.dim }}><MathText>{why}</MathText></span></p>
            </div>
          );
        })}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Assume" value={a} onValueChange={setA} options={(Object.keys(TAKE) as Assumption[]).map((k) => ({ value: k, label: TAKE[k].label }))} />
        <DemoCallout>{TAKE[a].text}</DemoCallout>
        <DemoNote>As of {AS_OF_TEXT}. GRH for Dirichlet L-functions has had a Lean proof since November 2026, re-checked independently and not yet refereed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
