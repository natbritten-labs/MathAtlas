'use client';

import React, { useMemo, useState } from 'react';
import { GAMMA_QUARTER, GAMMA_THIRD, nome, ramanujan } from '@/lib/schanuel/periods';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, pathThrough, Plot, signed, small, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const CORNER = Math.sqrt(3) / 2;
const [FROM, TO] = [0.45, 1.6];
const LINES = [['P', INK.path], ['Q', INK.other], ['R', INK.algebraic]] as const;
/** Three power series of Ramanujan. At two special places one of them is 0, and three famous numbers are left. */
export function RamanujanThree() {
  const [t, setT] = useState(1);
  const [half, setHalf] = useState(false);
  const q = nome(t, half);
  const now = ramanujan(q);
  const curves = useMemo(() => LINES.map(([k]) => Array.from({ length: 231 }, (_, i): [number, number] => {
    const x = FROM + ((TO - FROM) * i) / 230;
    return [x, ramanujan(nome(x, half))[k]];
  })), [half]);
  const special = !half && t === 1 ? 'square' : half && t === CORNER ? 'corner' : null;
  const [lo, hi] = [-2.6, 4.6];
  return (
    <DemoFrame>
      <Board>
        <Plot height={310} label="The values of the three series P, Q and R as t grows" x={[FROM, TO]} y={[lo, hi]} xLabel="t" yLabel="value">
          {(s) => (
            <g>
              <clipPath id="ramanujan-window"><rect x={s.box.left} y={s.box.top} width={s.box.right - s.box.left} height={s.box.bottom - s.box.top} /></clipPath>
              <line x1={s.box.left} x2={s.box.right} y1={s.y(0)} y2={s.y(0)} stroke={INK.slate} />
              <g clipPath="url(#ramanujan-window)">
                {curves.map((c, i) => <path key={i} d={pathThrough(c.map(([x, y]): [number, number] => [s.x(x), s.y(Math.max(lo - 5, Math.min(hi + 5, y)))]))} stroke={LINES[i][1]} strokeWidth={2.8} fill="none" />)}
              </g>
              <line x1={s.x(t)} x2={s.x(t)} y1={s.box.top} y2={s.box.bottom} stroke={INK.input} strokeWidth={2} strokeDasharray="5 4" />
              {LINES.map(([k, colour]) => now[k] > lo && now[k] < hi && <circle key={k} cx={s.x(t)} cy={s.y(now[k])} r={6} fill={colour} stroke={INK.background} strokeWidth={2} />)}
            </g>
          )}
        </Plot>
        <Key items={LINES.map(([k, c]) => [c, k] as [string, string])} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Sign of q" value={half ? 1 : 0} onValueChange={(v) => setHalf(v === 1)} options={[{ value: 0, label: withMath('q = e^(−2πt)') }, { value: 1, label: withMath('q = −e^(−2πt)') }]} />
        <LabeledSlider label="t" value={t} min={FROM} max={TO} step={0.01} onValueChange={(v) => setT(Number(v.toFixed(2)))} displayValue={t === CORNER ? '√3/2' : t.toFixed(2)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setHalf(false), setT(1))} disabled={special === 'square'}>Where R is 0</ActionButton>
          <ActionButton onClick={() => (setHalf(true), setT(CORNER))} disabled={special === 'corner'}>Where Q is 0</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value={withMath(small(q, 4))} label="q" />
          <Stat value={signed(now.P, 6)} label="P" />
          <Stat value={special === 'corner' ? '0' : signed(now.Q, 6)} label="Q" />
          <Stat value={special === 'square' ? '0' : signed(now.R, 6)} label="R" />
        </div>
        <DemoCallout>
          {special === 'square' ? (
            <><Verdict good>R is 0, so the other three must be free.</Verdict> Here P = 3/π ≈ {signed(3 / Math.PI, 6)} and Q = 3Γ(1/4)<sup>8</sup>/(64π<sup>6</sup>) ≈ {signed((3 * GAMMA_QUARTER ** 8) / (64 * Math.PI ** 6), 6)}. So π, e<sup>π</sup> and Γ(1/4) are algebraically independent.</>
          ) : special === 'corner' ? (
            <><Verdict good>Q is 0, so the other three must be free.</Verdict> Here P = 2√3/π ≈ {signed((2 * Math.sqrt(3)) / Math.PI, 6)} and R = 27Γ(1/3)<sup>18</sup>/(512π<sup>12</sup>) ≈ {signed((27 * GAMMA_THIRD ** 18) / (512 * Math.PI ** 12), 6)}. So π, e<sup>π√3</sup> and Γ(1/3) are algebraically independent.</>
          ) : (
            <>Nesterenko’s theorem holds here as well: at least three of the four numbers q, P, Q and R are free. It says most where one of them is 0. Try the two buttons.</>
          )}
        </DemoCallout>
        <DemoNote>P = 1 − 24Σ nq<sup>n</sup>/(1 − q<sup>n</sup>), and Q and R are alike with n<sup>3</sup> and n<sup>5</sup> and the factors +240 and −504. The page used {now.terms} terms. Γ is the function that extends factorials to fractions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
