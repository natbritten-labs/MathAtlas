'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bernoulliModP } from '@/lib/fermat/bernoulli';
import { parseWhole } from '@/lib/fermat/input';
import { isPrime } from '@/lib/langlands/arith';
import { num } from '@/lib/fermat/text';
import { Board, Key, NumberField, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Kummer's test for one prime: every Bernoulli number it needs, modulo p, one cell each. */
export function RegularityTest() {
  const [text, setText] = useState('37');
  const parsed = useMemo(() => parseWhole(text, { min: 3, max: 6000 }), [text]);
  const p = parsed.ok ? Number(parsed.value) : null;
  const prime = p !== null && isPrime(p) && p > 2;
  const values = useMemo(() => (prime && p !== null ? bernoulliModP(p) : null), [p, prime]);
  const zeros = values ? [...values].flatMap((v, i) => (v === 0 ? [2 * (i + 1)] : [])) : [];
  const step = (d: number) => {
    let q = (p ?? 37) + d;
    while (q > 2 && q <= 6000 && !isPrime(q)) q += d;
    if (q > 2 && q <= 6000) setText(String(q));
  };

  return (
    <DemoFrame>
      <Board>
        {values && p !== null ? (
          values.length === 0 ? (
            <p className="py-8 text-center" style={{ color: INK.dim }}>For p = 3 there is nothing to test, so 3 is regular.</p>
          ) : (
            <PixelSvg
              height={(w) => {
                const s = values.length <= 60 ? 34 : values.length <= 400 ? 15 : 7;
                return Math.ceil(values.length / Math.floor(w / s)) * s + 2;
              }}
              label={`Bernoulli numbers B2 to B${p - 3} modulo ${p}; ${zeros.length} of them are zero.`}
            >
              {(w) => {
                const s = values.length <= 60 ? 34 : values.length <= 400 ? 15 : 7;
                const cols = Math.floor(w / s);
                return [...values].map((v, i) => {
                  const [x, y] = [(i % cols) * s, Math.floor(i / cols) * s];
                  return (
                    <g key={i}>
                      <rect x={x} y={y} width={s - 1.5} height={s - 1.5} rx={s > 20 ? 4 : 1.5} fill={v === 0 ? INK.fails : INK.z} opacity={v === 0 ? 1 : 0.18 + 0.45 * (v / p)} />
                      {s > 20 && (
                        <text x={x + (s - 1.5) / 2} y={y + s / 2 + 3.5} textAnchor="middle" fontSize={12} fontWeight={v === 0 ? 700 : 400} fill={v === 0 ? INK.background : INK.text}>{v}</text>
                      )}
                    </g>
                  );
                });
              }}
            </PixelSvg>
          )
        ) : (
          <p className="py-8 text-center" style={{ color: INK.dim }}>Type an odd prime.</p>
        )}
        <Key items={[[INK.z, 'not divisible by p'], [INK.fails, 'divisible by p: an irregular pair']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => step(-1)}>Previous prime</ActionButton>
          <ActionButton onClick={() => step(1)}>Next prime</ActionButton>
          {[23, 37, 59, 67, 157, 691, 4001].map((v) => (
            <ActionButton key={v} onClick={() => setText(String(v))}>
              {v}
            </ActionButton>
          ))}
        </div>
        <NumberField label="An odd prime p up to 6000" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={values ? (zeros.length ? 'irregular' : 'regular') : '—'} label={p !== null ? `p = ${num(p)}` : ''} tone={zeros.length ? 'rose' : 'emerald'} />
          <DemoStat className="[&>div:first-child]:whitespace-normal" value={zeros.length ? zeros.join(', ') : values ? 'none' : '—'} label="indices 2k where p divides the numerator" />
        </div>
        <DemoCallout tone={!values || zeros.length ? 'rose' : 'emerald'}>
          {!values
            ? parsed.ok
              ? `${num(Number(parsed.value))} is not an odd prime. Only primes need testing.`
              : 'Type an odd prime up to 6000.'
            : zeros.length === 0
              ? `None of the ${num(values.length)} numerators is divisible by ${num(p!)}. So ${num(p!)} is regular, and Kummer’s theorem proves Fermat’s Last Theorem for this exponent. The test took a moment, and it proves both case I and case II.`
              : `${num(p!)} divides the numerator of B with index ${zeros.join(' and ')}. ${p === 37 ? '37 is the smallest irregular prime.' : p === 157 ? '157 is the smallest prime that fails twice.' : 'This prime needs extra work.'} Fermat’s Last Theorem is still true for it, but not by this argument.`}
        </DemoCallout>
        <DemoNote>Cells run through B₂, B₄, …, Bₚ₋₃ in order, each reduced modulo p without ever forming the huge fractions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
