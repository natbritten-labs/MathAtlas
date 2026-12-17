'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import {
  BINARY16,
  BINARY32,
  BINARY64,
  bitFields,
  decodeBits,
  encodeReal,
  errorOf,
  exactDecimal,
  floatOp,
  parseReal,
  rationalToDecimal,
  type FloatFormat,
  type FloatOp,
  type RoundingMode,
} from '@/lib/computers/float';
import { exactOp, positionInUlps } from '@/lib/computers/fp-stories';
import { INK } from '../shared/palette';

/**
 * 0.1 + 0.2, bit by bit. Each input is rounded when it is stored; the sum of the two stored values
 * is computed exactly, then rounded once more by the chosen rounding mode. The number line shows
 * the neighbouring floats, the exact sum and the float nearest the answer you expected.
 */

type Fmt = 'binary16' | 'binary32' | 'binary64';
const FORMAT: Record<Fmt, FloatFormat> = {
  binary16: BINARY16,
  binary32: BINARY32,
  binary64: BINARY64,
};
const MODES: { value: RoundingMode; label: string }[] = [
  { value: 'nearest-even', label: 'Nearest, ties to even' },
  { value: 'toward-zero', label: 'Toward zero' },
  { value: 'up', label: 'Up' },
  { value: 'down', label: 'Down' },
];
const OPS: FloatOp[] = ['+', '−', '×', '÷'];
const DIGITS = 40;

const realDecimal = (r: ReturnType<typeof parseReal>) => (r && r.kind === 'finite' ? (r.negative ? '−' : '') + rationalToDecimal(r.value, DIGITS) : '');

export function PointOnePlusPointTwoDemo() {
  const [fmt, setFmt] = useState<Fmt>('binary64');
  const [mode, setMode] = useState<RoundingMode>('nearest-even');
  const [op, setOp] = useState<FloatOp>('+');
  const [aText, setA] = useState('0.1');
  const [bText, setB] = useState('0.2');
  const f = FORMAT[fmt];
  const a = parseReal(aText);
  const b = parseReal(bText);
  const ok = !!a && !!b && a.kind === 'finite' && b.kind === 'finite';

  const r = useMemo(() => {
    if (!ok) return null;
    const aBits = encodeReal(a!, f);
    const bBits = encodeReal(b!, f);
    const result = floatOp(op, aBits, bBits, f, mode);
    const exact = exactOp(op, aBits, bBits, f);
    // What the reader expects: the exact answer on the typed decimals, rounded to nearest.
    const ar = a as Extract<typeof a, { kind: 'finite' }>;
    const br = b as Extract<typeof b, { kind: 'finite' }>;
    const tA = (ar.negative ? -BigInt(1) : BigInt(1)) * ar.value.num;
    const tB = (br.negative ? -BigInt(1) : BigInt(1)) * br.value.num;
    let num: bigint;
    let den: bigint;
    if (op === '+' || op === '−') {
      num = tA * br.value.den + (op === '+' ? BigInt(1) : -BigInt(1)) * tB * ar.value.den;
      den = ar.value.den * br.value.den;
    } else if (op === '×') {
      num = tA * tB;
      den = ar.value.den * br.value.den;
    } else {
      num = tA * br.value.den;
      den = ar.value.den * (tB === BigInt(0) ? BigInt(1) : tB);
      if (den < BigInt(0)) {
        num = -num;
        den = -den;
      }
    }
    const intended =
      tB === BigInt(0) && op === '÷'
        ? null
        : {
            kind: 'finite' as const,
            negative: num < BigInt(0),
            value: { num: num < BigInt(0) ? -num : num, den },
          };
    const intendedBits = intended ? encodeReal(intended, f) : null;
    const exactInputs = [errorOf(aBits, f, a!), errorOf(bBits, f, b!)].every((e) => !!e && e.value.num === BigInt(0));
    const exactResult = !!exact && positionInUlps(exact, result, f) === 0;
    return {
      aBits,
      bBits,
      result,
      exact,
      intended,
      intendedBits,
      exactInputs,
      exactResult,
    };
  }, [ok, a, b, f, mode, op]);

  const special = r ? ['nan', 'infinity'].includes(decodeBits(r.result, f).kind) : false;
  const ulpsOff = r && r.intendedBits !== null && !special && decodeBits(r.intendedBits, f).sign === decodeBits(r.result, f).sign ? Number(r.result - r.intendedBits) : null;

  let callout: React.ReactNode;
  if (!ok) callout = <>Type two finite numbers, such as 0.1 and 0.2, or fractions such as 1/3.</>;
  else if (special) callout = <span data-ieee-special>The result is {exactDecimal(r!.result, f)}: the answer is beyond the format’s range, or undefined.</span>;
  else if (ulpsOff === 0)
    callout = (
      <>
        Here {aText.trim()} {op} {bText.trim()} gives exactly the {fmt} value nearest to the true answer, {exactDecimal(r!.result, f, DIGITS)}.{' '}
        {r!.exactInputs && r!.exactResult
          ? 'Nothing was rounded at all: both inputs and the answer are sums of powers of two that fit in the format.'
          : 'The rounding errors in the inputs and in the result happened to cancel out. Change the format or the rounding mode and they may not.'}
      </>
    );
  else
    callout = (
      <>
        {aText.trim()} is stored as {exactDecimal(r!.aBits, f, 22)} and {bText.trim()} as {exactDecimal(r!.bBits, f, 22)}. Their exact {op === '+' ? 'sum' : 'result'} lies between
        two {fmt} values and is rounded {MODES.find((m) => m.value === mode)!.label.toLowerCase()} to{' '}
        <strong style={{ color: INK.machine }}>{exactDecimal(r!.result, f, 22)}</strong>, which is {Math.abs(ulpsOff ?? 0)} step
        {Math.abs(ulpsOff ?? 0) === 1 ? '' : 's'} {(ulpsOff ?? 0) > 0 ? 'above' : 'below'} the float nearest the true answer. So a test like{' '}
        <code>
          {aText.trim()} {op === '−' ? '-' : op === '×' ? '*' : op === '÷' ? '/' : '+'} {bText.trim()} == {realDecimal(r!.intended).slice(0, 12)}
        </code>{' '}
        fails.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        {r && !special && (
          <PixelSvg height={120} label="Number line around the result, in steps of one float">
            {(w) => {
              const pos = (x: number) => w / 2 + x * Math.min(70, (w - 40) / 5);
              const exactPos = r.exact ? positionInUlps(r.exact, r.result, f) : null;
              const intendedPos = r.intended ? positionInUlps(r.intended, r.result, f) : null;
              const ticks = [-2, -1, 0, 1, 2];
              const inside = (p: number | null): p is number => p !== null && Number.isFinite(p) && Math.abs(p) <= 2.6;
              return (
                <g fontSize={FONT.tick}>
                  <line x1={10} x2={w - 10} y1={60} y2={60} stroke={INK.axis} />
                  {ticks.map((t) => (
                    <g key={t}>
                      <line x1={pos(t)} x2={pos(t)} y1={52} y2={68} stroke={t === 0 ? INK.machine : INK.dim} strokeWidth={t === 0 ? 3 : 1.5} />
                      <text x={pos(t)} y={84} textAnchor="middle" fill={t === 0 ? INK.machine : INK.dim}>
                        {t === 0 ? 'result' : `${t > 0 ? '+' : '−'}${Math.abs(t)}`}
                      </text>
                    </g>
                  ))}
                  {inside(intendedPos) && (
                    <g>
                      <line x1={pos(intendedPos)} x2={pos(intendedPos)} y1={36} y2={60} stroke={INK.good} strokeWidth={2} />
                      <text x={pos(intendedPos)} y={30} textAnchor="middle" fill={INK.good}>
                        true answer
                      </text>
                    </g>
                  )}
                  {inside(exactPos) && (
                    <g>
                      <path d={`M${pos(exactPos)},${92} l5,8 l-5,8 l-5,-8 z`} fill={INK.data} />
                      <text x={pos(exactPos)} y={116} textAnchor="middle" fill={INK.data}>
                        exact sum of stored values
                      </text>
                    </g>
                  )}
                  <text x={10} y={14} fill={INK.dim}>
                    {w < 460 ? `Ticks: neighbouring ${fmt} values, 1 ulp apart` : `Ticks are neighbouring ${fmt} values, one unit in the last place (ulp) apart`}
                  </text>
                </g>
              );
            }}
          </PixelSvg>
        )}
        {r && (
          <div className="space-y-1 overflow-x-auto font-mono text-xs" style={{ color: INK.text }}>
            {[
              { name: aText.trim() || 'a', bits: r.aBits, colour: INK.text },
              { name: bText.trim() || 'b', bits: r.bBits, colour: INK.text },
              { name: 'result', bits: r.result, colour: INK.machine },
              ...(r.intendedBits !== null
                ? [
                    {
                      name: 'nearest to true',
                      bits: r.intendedBits,
                      colour: INK.good,
                    },
                  ]
                : []),
            ].map((row, i) => {
              const fl = bitFields(row.bits, f);
              return (
                <div key={i} className="flex gap-2 whitespace-nowrap" data-ieee-special={special ? '' : undefined}>
                  <span className="w-28 shrink-0 truncate" style={{ color: row.colour }}>
                    {row.name}
                  </span>
                  <span style={{ color: '#fb7185' }}>{fl.sign}</span>
                  <span style={{ color: '#38bdf8' }}>{fl.exponent}</span>
                  <span style={{ color: '#fbbf24' }}>{fl.fraction}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <DemoControls>
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <WordField label="a" value={aText} onChange={setA} error={a ? null : 'not a number'} />
          <OptionGroup<FloatOp> aria-label="Operation" value={op} onValueChange={setOp} options={OPS.map((o) => ({ value: o, label: o }))} />
          <WordField label="b" value={bText} onChange={setB} error={b ? null : 'not a number'} />
        </div>
        <OptionGroup<Fmt>
          aria-label="Format"
          value={fmt}
          onValueChange={setFmt}
          options={(Object.keys(FORMAT) as Fmt[]).map((k) => ({
            value: k,
            label: k,
          }))}
        />
        <OptionGroup<RoundingMode> aria-label="Rounding mode" value={mode} onValueChange={setMode} options={MODES} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ulpsOff === null ? '—' : ulpsOff === 0 ? 'yes' : 'no'} label="result = nearest float to the true answer?" alarming={ulpsOff !== null && ulpsOff !== 0} />
          <DemoStat value={ulpsOff === null ? '—' : `${ulpsOff > 0 ? '+' : ''}${ulpsOff}`} label="steps (ulps) from it" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The inputs are rounded to nearest, as a compiler rounds constants; the rounding mode applies to the operation. Every value here is computed exactly with integers and then
          rounded once, as IEEE 754 requires.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
