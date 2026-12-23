'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { eulerStepCases, formatQuad } from '@/lib/fermat/quadratic';
import { Board, Ink } from '../shared/Kit';
import { INK } from '../shared/palette';

const DS = [1, 2, 3, 5, 7, 11, 26] as const;

/** Euler's step for cubes, tested in the ring it was used in and in others where it is false. */
export function EulerStep() {
  const [D, setD] = useState<number>(3);
  const cases = useMemo(() => eulerStepCases(D, 1000, 400), [D]);
  const bad = cases.filter((c) => !c.root);
  const shown = [...bad.slice(0, 4), ...cases.filter((c) => c.root)].slice(0, 8).sort((a, b) => a.r - b.r);
  const f = bad[0];

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-base">
          p² + {D === 1 ? '' : D}q² = r³ &nbsp;⟹?&nbsp; p + q√−{D} = (a + b√−{D})³
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="font-sans" style={{ color: INK.dim }}>
              <tr>
                <th className="py-1 pr-3 font-normal">p² + {D === 1 ? '' : D}q²</th>
                <th className="pr-3 font-normal">cube</th>
                <th className="font-normal">cube root of p + q√−{D}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={`${c.p},${c.q}`} className="border-t border-slate-800">
                  <td className="py-1.5 pr-3">
                    <Ink c={INK.x}>{c.p}²</Ink> + {D === 1 ? '' : `${D}·`}<Ink c={INK.y}>{c.q}²</Ink>
                  </td>
                  <td className="pr-3">{c.r}³</td>
                  <td>{c.root ? <Ink c={INK.z}>{formatQuad(c.root, D)}</Ink> : <Ink c={INK.fails}>none</Ink>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="D" options={DS.map((d) => ({ value: d, label: `D = ${d}` }))} value={D as (typeof DS)[number]} onValueChange={(v) => setD(v)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={cases.length} label="cubes p² + Dq² found, p ≤ 1000, q ≤ 400" />
          <DemoStat value={bad.length} label="where the step fails" alarming={bad.length > 0} />
        </div>
        <DemoCallout tone={bad.length ? 'rose' : 'emerald'}>
          {f
            ? `The step is false for D = ${D}. ${f.p}² + ${D}·${f.q}² = ${f.r}³, and yet ${formatQuad({ a: f.p, b: f.q }, D)} is not the cube of any a + b√−${D} with whole a and b. So the step needs a reason, and Euler’s reason would have worked just as well here.`
            : D === 3
              ? 'For D = 3 every example obeys Euler’s step, and it can be proved. Euler’s argument for it did not prove it: he treated numbers a + b√−3 as if they factored like whole numbers, and they do not. 4 = 2 · 2 = (1 + √−3)(1 − √−3).'
              : `No failure for D = ${D}. The step is true here too, for a reason that depends on D.`}
        </DemoCallout>
        <DemoNote>Only coprime p and q are listed, failures first. The table is a finite search. It can refute the step for some D, and for the others it can only fail to refute it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
