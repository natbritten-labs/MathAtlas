'use client';

import React, { useMemo, useState } from 'react';
import { digitsBase, factorialValuation, padicExp, valuation } from '@/lib/schanuel/periods';
import { Board, Caption, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Plot, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const [TERMS, DIGITS] = [24, 14];
const TINTS = ['#1e293b', '#4c1d95', '#7c3aed', '#a78bfa', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#f472b6', '#fde047', '#94a3b8'];
/** The exponential series over the p-adic numbers, where only numbers divisible enough by p are allowed. */
export function PadicExponential() {
  const [p, setP] = useState(3);
  const [power, setPower] = useState(1);
  const [unit, setUnit] = useState(1);
  const x = BigInt(unit) * BigInt(p) ** BigInt(power);
  const v = valuation(x, BigInt(p));
  const sizes = Array.from({ length: TERMS }, (_, n) => n * v - factorialValuation(n, p));
  const works = v * (p - 1) > 1;
  const value = useMemo(() => padicExp(x, p, DIGITS), [x, p]);
  const back = useMemo(() => padicExp(-x, p, DIGITS), [x, p]);
  const check = value !== null && back !== null ? (value * back) % BigInt(p) ** BigInt(DIGITS) : null;
  const strip = (label: string, digits: number[]) => (
    <div className="grid grid-cols-[3.2rem_1fr] items-center gap-2">
      <span className="text-right text-sm" style={{ color: INK.text }}>{withMath(label)}</span>
      <span className="flex gap-0.5">
        {digits.map((d, k) => <span key={k} className="flex h-8 min-w-0 flex-1 items-center justify-center rounded-sm text-xs font-bold" style={{ background: TINTS[d], color: d < 3 ? INK.white : INK.background }}>{d}</span>)}
      </span>
    </div>
  );
  const [lo, hi] = [Math.min(-2, ...sizes) - 1, Math.max(6, ...sizes) + 1];
  return (
    <DemoFrame>
      <Board>
        <Plot height={250} label="The number of factors p in each term of the exponential series" x={[-0.6, TERMS - 0.4]} y={[lo, hi]} xLabel="n" yLabel={`factors ${p} in the term number n`}>
          {(s) => (
            <g>
              <line x1={s.box.left} x2={s.box.right} y1={s.y(0)} y2={s.y(0)} stroke={INK.slate} strokeWidth={1.5} />
              {sizes.map((e, n) => (
                <g key={n}>
                  <line x1={s.x(n)} x2={s.x(n)} y1={s.y(0)} y2={s.y(e)} stroke={works ? INK.good : INK.bad} strokeWidth={3} opacity={0.6} />
                  <circle cx={s.x(n)} cy={s.y(e)} r={4.5} fill={works ? INK.good : INK.bad} />
                </g>
              ))}
            </g>
          )}
        </Plot>
        <Key items={[[works ? INK.good : INK.bad, works ? 'the terms shrink: more and more factors' : 'the terms do not shrink']]} />
        <Caption>Digits in base {p}, with the ones place first</Caption>
        <div className="space-y-1.5">
          {strip('x', digitsBase(x, p, DIGITS))}
          {value !== null ? strip('e^x', digitsBase(value, p, DIGITS)) : <p className="py-1.5 text-center text-sm" style={{ color: INK.bad }}>{withMath('e^x')} does not exist for this x</p>}
          {value !== null && back !== null && strip('e^(−x)', digitsBase(back, p, DIGITS))}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Prime p" value={p} onValueChange={setP} options={[2, 3, 5, 7].map((q) => ({ value: q, label: `p = ${q}` }))} />
        <LabeledSlider label={`Factors ${p} put into x`} value={power} min={0} max={3} step={1} onValueChange={setPower} />
        <LabeledSlider label="Other factor of x" value={unit} min={1} max={9} step={1} onValueChange={setUnit} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={x.toString()} label="x" />
          <Stat value={check === null ? 'none' : check === BigInt(1) ? `1, in all ${DIGITS} digits` : 'not 1'} label={withMath('e^x · e^(−x)')} />
        </div>
        <DemoCallout>
          {works ? (
            <><Verdict good>The series converges.</Verdict> {x.toString()} has {v} {v === 1 ? 'factor' : 'factors'} {p}. Dividing by n! costs factors, but x<sup>n</sup> brings in more. So the terms get smaller in the {p}-adic sense, and the digits settle one by one.</>
          ) : p === 2 && v === 1 ? (
            <><Verdict good={false}>Just not enough.</Verdict> For p = 2 one factor is too few. Whenever n is a power of 2, the term x<sup>n</sup>/n! has only one factor 2. Put in two.</>
          ) : (
            <><Verdict good={false}>The series does not converge.</Verdict> x has no factor {p}, so dividing by n! makes the terms larger and larger in the {p}-adic sense.</>
          )}
        </DemoCallout>
        <DemoNote>In the p-adic world a number is small when it has many factors p. There is no number like 2πi here, because the p-adic exponential does not repeat.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
