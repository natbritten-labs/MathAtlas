'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { MILESTONES, reduceExponent } from '@/lib/fermat/exponents';
import { num } from '@/lib/fermat/text';
import { Board, Ink } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Pull any exponent apart: n = m·d turns an n-th power into a d-th power. */
export function ExponentReducer() {
  const [n, setN] = useState(60);
  const [choice, setChoice] = useState(0);
  const r = useMemo(() => reduceExponent(n), [n]);
  const d = r.divisors[Math.min(choice, r.divisors.length - 1)] ?? 4;
  const m = n / d;
  const first = r.first;
  const pick = (v: number) => {
    setN(v);
    setChoice(0);
  };

  return (
    <DemoFrame>
      <Board className="text-center">
        <p className="font-serif text-2xl">
          x<sup>{n}</sup> + y<sup>{n}</sup> = z<sup>{n}</sup>
        </p>
        <p className="font-serif text-base" style={{ color: INK.dim }}>
          {n} ={' '}
          {r.factors.map(([p, e], i) => (
            <React.Fragment key={p}>
              {i > 0 && ' × '}
              <Ink c={p === 2 ? (e > 1 ? INK.data : INK.dim) : INK.z}>
                {p}
                {e > 1 && <sup>{e}</sup>}
              </Ink>
            </React.Fragment>
          ))}{' '}
          = {num(m)} × <Ink c={INK.picked}>{d}</Ink>
        </p>
        <p className="font-serif text-xl sm:text-2xl">
          {m === 1 ? (
            <>
              <Ink c={INK.x}>x</Ink>
              <sup>{d}</sup> + <Ink c={INK.y}>y</Ink>
              <sup>{d}</sup> = <Ink c={INK.z}>z</Ink>
              <sup>{d}</sup>
            </>
          ) : (
            <>
              (<Ink c={INK.x}>x<sup>{m}</sup></Ink>)<sup>{d}</sup> + (<Ink c={INK.y}>y<sup>{m}</sup></Ink>)<sup>{d}</sup> = (<Ink c={INK.z}>z<sup>{m}</sup></Ink>)<sup>{d}</sup>
            </>
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {r.divisors.map((q, i) => (
            <button
              key={q}
              type="button"
              aria-pressed={q === d}
              onClick={() => setChoice(i)}
              className="rounded-full border px-3 py-1.5 text-sm"
              style={{ borderColor: q === d ? INK.picked : INK.faint, color: q === d ? INK.picked : INK.text }}
            >
              use {q}
            </button>
          ))}
        </div>
      </Board>
      <DemoControls>
        <LabeledSlider label="Exponent n" value={n} min={3} max={400} onValueChange={pick} />
        <div className="flex flex-wrap gap-2">
          {[12, 16, 35, 37, 74, 210, 256, 391].map((v) => (
            <ActionButton key={v} onClick={() => pick(v)}>
              {v}
            </ActionButton>
          ))}
        </div>
        <DemoCallout>
          {m === 1
            ? `${n} is ${n === 4 ? 'the smallest power of 2 that matters' : 'an odd prime'}, so it cannot be reduced. It needs a proof of its own.`
            : `If x, y, z solved the equation for ${n}, then their ${num(m)}${m === 2 ? 'nd' : m === 3 ? 'rd' : 'th'} powers would solve it for ${d}. So a proof for ${d} settles ${n} with no more work.`}{' '}
          {first && `Exponent ${n} was settled ${first.milestone.year === 1640 ? 'by Fermat himself' : `in ${first.milestone.year}`}, through ${first.divisor}${first.milestone === MILESTONES[MILESTONES.length - 1] ? ', by Wiles and Taylor' : first.milestone.year === 1640 ? '' : `, by ${first.milestone.who}`}.`}
        </DemoCallout>
        <DemoNote>Green primes are odd. The prime 2 on its own is no help, because the equation has solutions for exponent 2. Its square, 4, is.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
