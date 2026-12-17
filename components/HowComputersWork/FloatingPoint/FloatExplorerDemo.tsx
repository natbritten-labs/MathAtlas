'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import {
  BINARY16,
  BINARY32,
  BINARY64,
  bias,
  bitFields,
  bitsHex,
  composeBits,
  decodeBits,
  encodeReal,
  errorOf,
  exactDecimal,
  infinityBits,
  maxFiniteBits,
  nanBits,
  parseReal,
  totalBits,
  type FloatFormat,
} from '@/lib/computers/float';
import { FloatBits } from './FloatBits';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * IEEE 754 by hand: tap any bit of a binary16, binary32 or binary64 number, or type a value, and
 * read its exact decimal value, the formula that produces it, and which kind of number it is.
 */

type Fmt = 'binary16' | 'binary32' | 'binary64';
const FORMAT: Record<Fmt, FloatFormat> = {
  binary16: BINARY16,
  binary32: BINARY32,
  binary64: BINARY64,
};
const SIGN = '#fb7185';
const EXP = '#38bdf8';
const FRAC = '#fbbf24';

export function FloatExplorerDemo() {
  const [fmt, setFmt] = useState<Fmt>('binary32');
  const f = FORMAT[fmt];
  const [bits, setBits] = useState<bigint>(() => encodeReal(parseReal('0.1')!, BINARY32));
  const [text, setText] = useState('0.1');
  const [typedError, setTypedError] = useState<string | null>(null);
  const n = totalBits(f);
  const d = decodeBits(bits, f);
  const fields = bitFields(bits, f);
  const all = (fields.sign + fields.exponent + fields.fraction).split('').map((c) => (c === '1' ? 1 : 0) as 0 | 1);
  const b = bias(f);
  const special = d.kind === 'nan' || d.kind === 'infinity';
  const value = exactDecimal(bits, f, fmt === 'binary64' ? 80 : 60);
  const sign = d.sign ? '−' : '+';

  const setFromText = (t: string, target: FloatFormat = f) => {
    setText(t);
    const r = parseReal(t);
    if (!r) {
      setTypedError(t.trim() ? 'type a decimal like 0.1 or -2.5e-3, a fraction like 1/3, inf or nan' : null);
      return;
    }
    setTypedError(null);
    setBits(encodeReal(r, target));
  };
  const toggle = (i: number) => {
    setText('');
    setTypedError(null);
    setBits((x) => x ^ (BigInt(1) << BigInt(n - 1 - i)));
  };
  const typed = parseReal(text);
  const typedErr = typed ? errorOf(bits, f, typed) : null;
  const inexact = !!typedErr && typedErr.value.num !== BigInt(0);

  let callout: React.ReactNode;
  const frac = `1.${fields.fraction}`;
  switch (d.kind) {
    case 'normal':
      callout = (
        <>
          A normal number: {sign}1.<span style={{ color: FRAC }}>fraction</span> × 2
          <sup>
            {d.exponent} − {b}
          </sup>{' '}
          = {sign}
          {frac.length > 30 ? `${frac.slice(0, 28)}…` : frac} (binary) × 2<sup>{num(d.unbiased)}</sup>. The leading 1 is not stored: every normal number has one, so the format gets a
          free bit. Its exact value is the decimal below, with no rounding at all.
          {inexact && (
            <>
              {' '}
              The {text.trim()} you typed has no exact binary form, so it was rounded to the nearest {fmt} value.
            </>
          )}
        </>
      );
      break;
    case 'subnormal':
      callout = (
        <>
          A subnormal number: the exponent field is all zeros, so there is no hidden 1 and the value is {sign}0.
          <span style={{ color: FRAC }}>fraction</span> × 2<sup>{num(1 - b)}</sup>. Subnormals fill the gap between zero and the smallest normal number with evenly spaced values, so
          that x − y = 0 only when x = y.
        </>
      );
      break;
    case 'zero':
      callout = (
        <>
          {d.sign ? (
            <>
              <strong>Negative zero.</strong> It compares equal to +0, but 1 ÷ (−0) is −∞, which keeps the sign of something that underflowed to zero.
            </>
          ) : (
            <>Zero: every exponent and fraction bit is 0. Flip the sign bit for −0, a different pattern for the same number.</>
          )}
        </>
      );
      break;
    case 'infinity':
      callout = (
        <span data-ieee-special>
          {d.sign ? '−∞' : '+∞'}: the exponent field is all ones and the fraction is zero. Overflow rounds here, and 1 ÷ 0 gives it; arithmetic with it keeps going instead of
          stopping the program.
        </span>
      );
      break;
    case 'nan':
      callout = (
        <span data-ieee-special>
          NaN, “not a number”: the exponent is all ones and the fraction is not zero. 0 ÷ 0, ∞ − ∞ and √−1 give NaN. It is the only value not equal to itself, and the fraction bits
          can carry a payload.
        </span>
      );
      break;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <FloatBits bits={all} expBits={f.expBits} onToggle={toggle} label={`${fmt} bits, sign first`} />
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
          <span style={{ color: SIGN }}>sign {fields.sign}</span>
          <span style={{ color: EXP }}>
            exponent {fields.exponent} = {d.exponent}
          </span>
          <span style={{ color: FRAC }}>fraction {fields.fraction.length > 23 ? `${fields.fraction.slice(0, 23)}…` : fields.fraction}</span>
          <span style={{ color: INK.dim }}>hex {bitsHex(bits, f)}</span>
        </div>
        <div
          className="rounded-md p-2 font-mono text-sm"
          style={{
            background: INK.panel,
            color: INK.text,
            overflowWrap: 'anywhere',
          }}
          data-ieee-special={special ? '' : undefined}
        >
          {value}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Fmt>
          aria-label="Format"
          value={fmt}
          onValueChange={(v) => {
            setFmt(v);
            const r = parseReal(text);
            setBits(r ? encodeReal(r, FORMAT[v]) : BigInt(0));
          }}
          options={[
            { value: 'binary16', label: 'binary16 (half)' },
            { value: 'binary32', label: 'binary32 (float)' },
            { value: 'binary64', label: 'binary64 (double)' },
          ]}
        />
        <WordField label="Type a value (it is rounded to the nearest one in this format)" value={text} onChange={(t) => setFromText(t)} error={typedError} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setFromText('0.1')}>0.1</ActionButton>
          <ActionButton onClick={() => setFromText('1')}>1</ActionButton>
          <ActionButton
            onClick={() => {
              setText('');
              setBits(composeBits(1, 0, BigInt(0), f));
            }}
          >
            −0
          </ActionButton>
          <ActionButton
            onClick={() => {
              setText('');
              setBits(BigInt(1));
            }}
          >
            Smallest subnormal
          </ActionButton>
          <ActionButton
            onClick={() => {
              setText('');
              setBits(maxFiniteBits(false, f));
            }}
          >
            Largest finite
          </ActionButton>
          <ActionButton
            onClick={() => {
              setText('');
              setBits(infinityBits(false, f));
            }}
          >
            ∞
          </ActionButton>
          <ActionButton
            onClick={() => {
              setText('');
              setBits(nanBits(f));
            }}
          >
            <span data-ieee-special>NaN</span>
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d.kind} label="kind" />
          <DemoStat value={special || d.kind === 'zero' ? '—' : num(d.unbiased)} label="exponent after the bias" />
          <DemoStat className={WRAP_STAT} value={`${1 + f.expBits + f.fracBits} = 1 + ${f.expBits} + ${f.fracBits}`} label="bits: sign + exponent + fraction" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap a bit to flip it. Rose: sign. Blue: exponent, stored with a bias of {b}. Amber: fraction. The decimal is exact: every binary fraction ends in decimal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
