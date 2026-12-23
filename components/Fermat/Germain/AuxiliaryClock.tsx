'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { firstAuxiliary, testAuxiliary } from '@/lib/fermat/germain';
import { primesUpTo } from '@/lib/langlands/arith';
import { num } from '@/lib/fermat/text';
import { Board, Ink, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRIMES = primesUpTo(199).filter((p) => p > 2);

/** The p-th powers on a clock with q = 2kp + 1 hours, and Germain's two conditions on them. */
export function AuxiliaryClock() {
  const [i, setI] = useState(1);
  const [k, setK] = useState(1);
  const p = PRIMES[i];
  const q = 2 * k * p + 1;
  const t = useMemo(() => testAuxiliary(p, k), [p, k]);
  const first = useMemo(() => firstAuxiliary(p), [p]);

  let callout: string;
  if (!t) callout = `q = 2 × ${k} × ${p} + 1 = ${num(q)} is not prime, so it cannot be used. Move k.`;
  else if (t.works)
    callout = `Both conditions hold. No two ${p}th powers are neighbours on this clock, and ${p} is not one of them. So by Germain’s theorem, any solution with exponent ${p} has x, y or z divisible by ${p}². One small clock has ruled out every solution in which ${p} divides none of them.`;
  else if (t.consecutive.length)
    callout = `Condition 1 fails: ${t.consecutive[0]} and ${t.consecutive[0] + 1} are both ${p === 3 ? 'cubes' : `${p}th powers`} mod ${num(q)}. That does not mean Fermat is wrong for ${p}. It only means that this clock says nothing. Try another k.`;
  else callout = `Condition 1 holds, but ${p} is itself a ${p === 3 ? 'cube' : `${p}th power`} mod ${num(q)}, so condition 2 fails. Try another k.`;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(380, w * 0.92)} label={`Residues mod ${q}, with the ${p}-th powers marked.`}>
          {(w, h) => {
            const r = Math.min(w, h) / 2 - 26;
            const at = (v: number, rr = r): [number, number] => [w / 2 + rr * Math.sin((2 * Math.PI * v) / q), h / 2 - rr * Math.cos((2 * Math.PI * v) / q)];
            const label = t && t.powers.length <= 24;
            return (
              <>
                <circle cx={w / 2} cy={h / 2} r={r} fill="none" stroke={INK.faint} />
                {q <= 260 && [...Array(q)].map((_, v) => <circle key={v} cx={at(v)[0]} cy={at(v)[1]} r={q < 80 ? 3 : 1.6} fill={INK.faint} />)}
                {t?.consecutive.map((v) => <path key={v} d={`M${at(v).join(',')}Q${at(v + 0.5, r * 0.72).join(',')} ${at(v + 1).join(',')}`} stroke={INK.fails} strokeWidth={3} fill="none" />)}
                {t?.powers.map((v) => <circle key={v} cx={at(v)[0]} cy={at(v)[1]} r={q < 80 ? 6 : 4.5} fill={INK.z} />)}
                {label && t.powers.map((v) => (
                  <text key={v} x={at(v, r + 15)[0]} y={at(v, r + 15)[1] + 4} textAnchor="middle" fontSize={11} fill={INK.z}>{v}</text>
                ))}
                {t && <circle cx={at(p % q)[0]} cy={at(p % q)[1]} r={9} fill="none" stroke={INK.picked} strokeWidth={2.5} />}
                <text x={w / 2} y={h / 2 - 4} textAnchor="middle" fontSize={20} fontWeight={700} fill={t ? INK.text : INK.fails}>mod {num(q)}</text>
                <text x={w / 2} y={h / 2 + 16} textAnchor="middle" fontSize={12} fill={INK.dim}>{t ? `${t.powers.length} non-zero ${p}${p === 3 ? 'rd' : 'th'} powers` : 'not prime'}</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.z, `${p}${p === 3 ? 'rd' : 'th'} powers`], [INK.fails, 'neighbouring powers'], [INK.picked, `the number ${p}`]]} />
        <div className="grid gap-1 text-xs sm:grid-cols-2">
          <p><Ink c={!t || t.consecutive.length ? INK.fails : INK.z}>{!t || t.consecutive.length ? '✗' : '✓'}</Ink> 1. No two powers are neighbours</p>
          <p><Ink c={!t || t.pIsPower ? INK.fails : INK.z}>{!t || t.pIsPower ? '✗' : '✓'}</Ink> 2. {p} is not a power</p>
        </div>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent p" value={i} min={0} max={PRIMES.length - 1} displayValue={p} onValueChange={setI} />
          <LabeledSlider label="k, giving q = 2kp + 1" value={k} min={1} max={20} displayValue={`${k}, q = ${num(q)}`} onValueChange={setK} />
        </div>
        {first && <ActionButton onClick={() => setK(first.k)} disabled={first.k === k}>Go to the first k that works</ActionButton>}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={t ? t.consecutive.length : '—'} label="neighbouring pairs of powers" alarming={!!t && t.consecutive.length > 0} />
          <DemoStat value={t ? (t.works ? 'both hold' : 'not both') : 'q not prime'} label="Germain’s conditions" tone={t?.works ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={t?.works ? 'emerald' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>On this clock there are exactly 2k non-zero p-th powers. The larger k is, the more crowded they are, and the likelier it is that two are neighbours.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
