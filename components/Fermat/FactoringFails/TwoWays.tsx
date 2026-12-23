'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { allFactorisations, formatQuad, quadNorm, type Quad } from '@/lib/fermat/quadratic';
import { Board, Ink } from '../shared/Kit';
import { INK } from '../shared/palette';

const DS = [2, 5, 6, 10, 13] as const;
const group = (u: Quad, D: number) => (u.a && u.b ? `(${formatQuad(u, D)})` : formatQuad(u, D));

/** Every factorisation of a + b√−D into pieces that cannot be split, found by trying all smaller norms. */
export function TwoWays() {
  const [D, setD] = useState<(typeof DS)[number]>(5);
  const [a, setA] = useState(6);
  const [b, setB] = useState(0);
  const u = useMemo(() => ({ a, b }), [a, b]);
  const ways = useMemo(() => allFactorisations(u, D), [u, D]);
  const bad = useMemo(() => {
    const out: number[] = [];
    for (let v = 2; v <= 60; v++) if (allFactorisations({ a: v, b: 0 }, D).length > 1) out.push(v);
    return out;
  }, [D]);
  const n = quadNorm(u, D);

  return (
    <DemoFrame>
      <Board className="text-center">
        <p className="font-serif text-xl">{formatQuad(u, D)}</p>
        {ways.length === 0 && <p style={{ color: INK.dim }}>{n === 0 ? '0 has no factorisation.' : '1 is a unit: there is nothing to factor.'}</p>}
        <ul className="space-y-2">
          {ways.slice(0, 8).map((w, i) => (
            <li key={i} className="font-serif text-base sm:text-lg">
              = <Ink c={i === 0 ? INK.z : INK.y}>{w.map((f) => group(f, D)).join(' · ')}</Ink>
              <span className="block font-mono text-[11px]" style={{ color: INK.dim }}>norms {w.map((f) => quadNorm(f, D)).join(' × ')} = {n}</span>
            </li>
          ))}
        </ul>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Number system" options={DS.map((d) => ({ value: d, label: `with √−${d}` }))} value={D} onValueChange={setD} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="a" value={a} min={0} max={100} onValueChange={setA} />
          <LabeledSlider label={`b, the coefficient of √−${D}`} aria-label="b, the coefficient of the square root" value={b} min={0} max={12} onValueChange={setB} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {bad.length ? 'Whole numbers that factor in more than one way:' : 'No whole number up to 60 factors in two ways.'}
          {bad.slice(0, 8).map((v) => (
            <ActionButton
              key={v}
              onClick={() => {
                setA(v);
                setB(0);
              }}
            >
              {v}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ways.length} label="different factorisations" alarming={ways.length > 1} />
          <DemoStat value={n} label={`norm a² + ${D}b²`} />
        </div>
        <DemoCallout tone={ways.length > 1 ? 'rose' : 'emerald'}>
          {ways.length > 1
            ? `${formatQuad(u, D)} breaks into unsplittable pieces in ${ways.length} ways. None of the pieces in one row is a piece of another in disguise. ${D === 5 && a === 6 && b === 0 ? 'A factor of 2 would need norm 2, and a² + 5b² is never 2. The same goes for 3. So all four pieces are final.' : 'Norms multiply, so any factor of a piece would have a smaller norm. The demo tried every element of smaller norm, and none splits a piece further.'}`
            : D === 2
              ? 'With √−2 there is only ever one way. This system behaves like the whole numbers.'
              : ways.length === 1
                ? 'Only one way for this number. Try one of the numbers listed above.'
                : 'Pick another number.'}
        </DemoCallout>
        <DemoNote>Factorisations that differ only by order or by signs count as the same. The search tries every number of smaller norm.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
