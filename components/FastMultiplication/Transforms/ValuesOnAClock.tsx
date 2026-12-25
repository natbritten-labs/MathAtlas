'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { CLOCK, powMod, readDigits, transform, untransform } from '@/lib/fast-multiplication/numbers';
import { Board, Caption, Cells, Key, PixelSvg, TextField, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

const T = CLOCK;
const POINTS = Array.from({ length: T.size }, (_, k) => powMod(T.root, k, T.prime));

/**
 * Multiply two numbers through values: digits become coefficients, the transform gives values at the sixteen
 * powers of 64 in arithmetic modulo 65,537, values are multiplied one pair at a time, and the inverse
 * transform gives back the digits of the product before carrying.
 */
export function ValuesOnAClock() {
  const [left, setLeft] = useState('31415926');
  const [right, setRight] = useState('27182818');
  const [picked, setPicked] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const a = readDigits(left, 8);
  const b = readDigits(right, 8);
  const ok = 'digits' in a && 'digits' in b;
  const x = ok ? a.digits : '0';
  const y = ok ? b.digits : '0';
  const ca = useMemo(() => x.split('').reverse().map(Number), [x]);
  const cb = useMemo(() => y.split('').reverse().map(Number), [y]);
  const va = transform(ca, T);
  const vb = transform(cb, T);
  const vc = va.map((v, i) => (v * vb[i]) % T.prime);
  const cc = untransform(vc, T);
  let carry = BigInt(0);
  cc.forEach((c, i) => (carry += BigInt(c) * BigInt(10) ** BigInt(i)));
  const exact = BigInt(x) * BigInt(y);
  const cells = (values: number[], colour: string, name: string) =>
    values.map((v, i) => ({ text: <span className="text-xs">{v}</span>, colour: i === picked ? INK.picked : colour, label: `${name} at point ${i}: ${v}. Press to choose this point.` }));

  return (
    <DemoFrame>
      <Board>
        <Caption>The sixteen points are the powers of 64, worked out on a clock with 65,537 hours. The sixteenth power comes back round to 1, like the sixteen roots of unity on a circle. Press a point.</Caption>
        <PixelSvg height={260} label="Sixteen points on a clock of 65,537 hours, the powers of 64">
          {(w, h) => {
            const [cx, cy, r] = [w / 2, h / 2, Math.min(w, h) / 2 - 24];
            return POINTS.map((p, k) => {
              const angle = (2 * Math.PI * k) / T.size - Math.PI / 2;
              const [px, py] = [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
              const on = k === picked;
              return (
                <g key={k} onClick={() => setPicked(k)} style={{ cursor: 'pointer' }}>
                  <circle cx={px} cy={py} r={on ? 21 : 18} fill={on ? INK.picked : INK.panel} stroke={INK.faint} />
                  <text x={px} y={py + 4} fontSize={10} textAnchor="middle" fill={on ? '#0a0a1a' : INK.text}>{p}</text>
                </g>
              );
            }).concat(
              <text key="c" x={cx} y={cy + 4} fontSize={12} textAnchor="middle" fill={INK.dim}>64 to the power {picked} = {POINTS[picked]}</text>,
            );
          }}
        </PixelSvg>
        <div className="space-y-2">
          <Caption>Values of the first number’s digits as a polynomial, at each point</Caption>
          <Cells label="Values of the first polynomial" size={44} cells={cells(va, INK.a, 'First value')} onPick={setPicked} />
          <Caption>Values of the second</Caption>
          <Cells label="Values of the second polynomial" size={44} cells={cells(vb, INK.b, 'Second value')} onPick={setPicked} />
          <Caption>Their products, one point at a time: sixteen multiplications in all</Caption>
          <Cells label="Products of values" size={44} cells={cells(vc, INK.product, 'Product')} onPick={setPicked} />
        </div>
        <p className="font-mono text-xs" style={{ color: INK.dim }}>
          At point {picked}: {va[picked]} × {vb[picked]} = {va[picked] * vb[picked]}, which is {vc[picked]} on the clock.
        </p>
        <div>
          <Caption>The inverse transform turns the sixteen products back into coefficients: the digit sums of the slanting lines in school multiplication.</Caption>
          <p className="mt-1 font-mono text-xs" style={{ color: INK.c }}>{(showAll ? cc : cc.slice(0, ca.length + cb.length - 1)).slice().reverse().join(' · ')}</p>
          <p className="mt-1 font-mono text-sm" style={{ color: INK.c }}>after carrying: {whole(carry)}</p>
        </div>
        <Key items={[[INK.a, 'first number'], [INK.b, 'second number'], [INK.product, 'one multiplication each'], [INK.c, 'the answer'], [INK.picked, 'chosen point']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First number (up to 8 digits)" value={left} onChange={setLeft} error={'error' in a ? a.error : null} />
          <TextField label="Second number (up to 8 digits)" value={right} onChange={setRight} error={'error' in b ? b.error : null} />
        </div>
        <ToggleButton pressed={showAll} onPressedChange={setShowAll}>Show all sixteen coefficients</ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={T.size} label="multiplications of values" tone="violet" />
          <DemoStat value={whole(x.length * y.length)} label="digit products in school multiplication" />
        </div>
        <DemoCallout tone={carry === exact ? 'emerald' : 'rose'}>
          {carry === exact
            ? 'The answer is exact. Each coefficient is a sum of at most eight products of two digits, so at most 648, far below 65,537: the clock never wraps round and nothing is lost.'
            : 'The answer is wrong.'}
          {' '}The transform itself takes many additions and small multiplications, and with sixteen points this is slower than the school method. The point is what happens with a million digits: the fast Fourier transform does it in about n log n steps.
        </DemoCallout>
        <DemoNote>Real programs use the same idea with far more points, on a clock of a prime size chosen so that it has enough roots of unity, or with complex numbers and careful rounding. The answer here is checked against exact arithmetic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
