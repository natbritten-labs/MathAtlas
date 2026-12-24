'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { hayesSplit, polynomialText } from '@/lib/goldbach/cousins';
import { Board, Key } from '../shared/Plot';
import { INK } from '../shared/palette';

const START = [6, -1, 3, 0, 1];

/** Hayes's theorem, carried out: any polynomial with whole-number coefficients is a sum of two irreducible ones. */
export function SplitAnyPolynomial() {
  const [f, setF] = useState<readonly number[]>(START);
  const s = useMemo(() => hayesSplit(f), [f]);
  const top = f.length - 1;
  const set = (i: number, v: number) => setF(f.map((c, j) => (j === i ? v : c)));
  const degree = (d: number) => {
    const next = Array.from({ length: d + 1 }, (_, i) => f[i] ?? 0);
    if (!next[d]) next[d] = 1;
    setF(next);
  };
  const row = (list: readonly number[], prime: number, c: string) => (
    <div className="rounded-md p-2" style={{ background: INK.panel }}>
      <p className="text-base [overflow-wrap:anywhere]" style={{ color: c }}><MathText>{polynomialText(list)}</MathText></p>
      <p className="mt-1 text-xs" style={{ color: INK.dim }}>
        {`Below the first term, every coefficient is a multiple of ${prime}. The last one, ${String(list[0]).replace('-', '−')} = ${prime} × ${String(list[0] / prime).replace('-', '−')}, is not a multiple of ${prime * prime}. So it cannot be factored.`}
      </p>
    </div>
  );

  return (
    <DemoFrame>
      <Board>
        <p className="text-lg font-semibold" style={{ color: INK.sum }}><MathText>{polynomialText(f)}</MathText></p>
        <p>=</p>
        {row(s.first, s.p, INK.prime)}
        <p>+</p>
        {row(s.second, s.q, INK.good)}
        <Key items={[[INK.sum, 'your polynomial'], [INK.prime, `built on ${s.p}`], [INK.good, `built on ${s.q}`]]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Degree" value={top} min={1} max={6} onValueChange={degree} />
        <div className="grid gap-3 sm:grid-cols-2">
          {f.map((c, i) => <LabeledSlider key={i} label={i === 0 ? 'Number on its own' : i === 1 ? 'Coefficient of x' : `Coefficient of x^${i}`} value={c} min={-12} max={12} onValueChange={(v) => set(i, i === top && v === 0 ? (c > 0 ? -1 : 1) : v)} />).reverse()}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setF([0, 0, 1])}>x squared</ActionButton>
          <ActionButton onClick={() => setF([-1, 0, 0, 0, 1])}>x to the fourth, minus 1</ActionButton>
          <ActionButton onClick={() => setF(START)}>Start again</ActionButton>
        </div>
        <DemoCallout>
          {`It works for every choice you can make. Each coefficient of your polynomial is written as a multiple of ${s.p} plus a multiple of ${s.q}, which is always possible for two different primes. Here Goldbach’s question has an easy answer, because polynomials leave so much freedom.`}
        </DemoCallout>
        <DemoNote>David Hayes proved this in 1965. The test used is Eisenstein’s criterion, and “cannot be factored” means into polynomials of lower degree. The first coefficient cannot be 0, so the slider skips it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
