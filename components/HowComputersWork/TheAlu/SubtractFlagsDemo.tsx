'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { alu } from '@/lib/computers/alu';
import { columnCarries, overflowRule } from '@/lib/computers/arithmetic';
import { bitsOf, fromTwos } from '@/lib/computers/bits';
import { BitCells } from '../shared/BitCells';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * Subtraction is addition: a − b = a + (NOT b) + 1. The adder below is the same one for both
 * operations; SUB inverts B on the way in and sets the carry in to 1. Every column's carry is
 * shown, and the four flags are computed from the result: zero, negative, carry and signed
 * overflow, with both forms of the overflow rule.
 */

type Bits = 4 | 8;
type Op = 'ADD' | 'SUB';

const PRESETS: Record<string, { bits: Bits; op: Op; a: number; b: number; label: string }> = {
  over: { bits: 8, op: 'ADD', a: 100, b: 50, label: '100 + 50' },
  neg: { bits: 8, op: 'SUB', a: 5, b: 7, label: '5 − 7' },
  under: { bits: 8, op: 'SUB', a: -128, b: 1, label: '−128 − 1' },
  zero: { bits: 4, op: 'SUB', a: 6, b: 6, label: '6 − 6' },
};

const mask = (bits: number) => (BigInt(1) << BigInt(bits)) - BigInt(1);

function Flag({ name, on, text }: { name: string; on: boolean; text: string }) {
  return (
    <div className="flex items-start gap-2">
      <span
        className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold"
        style={{ background: on ? INK.one : INK.panelLight, color: on ? INK.background : INK.dim, border: `1px solid ${on ? INK.one : INK.grid}` }}
      >
        {name}
      </span>
      <span className="text-xs leading-snug" style={{ color: on ? INK.text : INK.dim }}>
        {text}
      </span>
    </div>
  );
}

export function SubtractFlagsDemo() {
  const [bits, setBits] = useState<Bits>(8);
  const [op, setOp] = useState<Op>('ADD');
  const [a, setA] = useState(BigInt.asUintN(8, BigInt(100)));
  const [b, setB] = useState(BigInt.asUintN(8, BigInt(50)));
  const r = alu(op, a, b, bits);
  const adderB = r.adderB!;
  const cin = r.carryIn!;
  const carries = columnCarries(a, adderB, cin, bits);
  const rule = overflowRule(a, adderB, cin, bits);
  const sA = Number(fromTwos(a, bits));
  const sB = Number(fromTwos(b, bits));
  const sR = Number(fromTwos(r.result, bits));
  const trueSigned = op === 'ADD' ? sA + sB : sA - sB;
  const trueUnsigned = op === 'ADD' ? Number(a + b) : Number(a) - Number(b);
  const sym = op === 'ADD' ? '+' : '−';
  const { Z, N, C, V } = r.flags;
  const flip = (v: bigint, i: number) => v ^ (BigInt(1) << BigInt(bits - 1 - i));

  const cols = Array.from({ length: bits }, (_, k) => bits - 1 - k);
  const row = (v: bigint) => bitsOf(v, bits);

  let callout: React.ReactNode;
  if (V)
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Signed overflow.</strong> As signed numbers, {num(sA)} {sym} {num(sB)} = {num(trueSigned)}, which doesn’t fit in {bits} bits (they reach {num(-(2 ** (bits - 1)))}{' '}
        to {2 ** (bits - 1) - 1}), so the result reads {num(sR)}. The rule: the adder’s two inputs had the same sign bit ({rule.signA}) and the result’s sign bit is different. Equivalently,
        the carry into the top column ({rule.carryIntoTop}) differs from the carry out ({rule.carryOut}).
      </>
    );
  else if (op === 'SUB')
    callout = (
      <>
        {num(sA)} − {num(sB)} = <strong>{num(sR)}</strong>. The adder never subtracts: it adds A to B with every bit inverted, plus a carry in of 1, which is adding −B. The carry flag is{' '}
        {C ? '1, meaning no borrow: as unsigned numbers A ≥ B' : `0, meaning a borrow: as unsigned numbers ${a} < ${b}, so ${a} − ${b} = ${num(trueUnsigned)} wrapped`}.
        {Z ? ' The result is zero, so Z is set: this is how a processor with flags tests whether two numbers are equal.' : ''}
      </>
    );
  else
    callout = (
      <>
        {num(sA)} + {num(sB)} = <strong>{num(sR)}</strong>{C ? ` as signed numbers; as unsigned numbers, ${a} + ${b} = ${trueUnsigned} doesn’t fit, so the carry flag is set` : ''}. No signed overflow:
        the inputs {rule.signA === rule.signB ? 'have the same sign and so does the result' : 'have different signs, and adding numbers of opposite sign can never overflow'}.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="overflow-x-auto">
          <table className="mx-auto font-mono text-sm" style={{ color: INK.text }}>
            <tbody>
              <tr>
                <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                  carries (out {carries[bits]})
                </td>
                {cols.map((i) => (
                  <td key={i} className="w-6 text-center text-[11px]" style={{ color: carries[i] ? INK.one : INK.dim }}>
                    {carries[i]}
                  </td>
                ))}
                <td className="pl-2 text-[11px]" style={{ color: INK.dim }}>
                  carry in {cin}
                </td>
              </tr>
              <tr>
                <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                  A
                </td>
                {row(a).map((x, k) => (
                  <td key={k} className="w-6 text-center" style={{ color: x ? INK.one : INK.dim, background: k === 0 ? 'rgba(192,132,252,0.12)' : undefined }}>
                    {x}
                  </td>
                ))}
                <td className="pl-2 text-[11px]" style={{ color: INK.dim }}>
                  {num(sA)}
                </td>
              </tr>
              <tr>
                <td className="pr-3 text-right text-[11px]" style={{ color: op === 'SUB' ? INK.machine : INK.dim }}>
                  {op === 'SUB' ? '+ NOT B' : '+ B'}
                </td>
                {row(adderB).map((x, k) => (
                  <td key={k} className="w-6 text-center" style={{ color: x ? INK.one : INK.dim, background: k === 0 ? 'rgba(192,132,252,0.12)' : undefined }}>
                    {x}
                  </td>
                ))}
                <td className="pl-2 text-[11px]" style={{ color: INK.dim }}>
                  {op === 'SUB' ? `${num(fromTwos(adderB, bits))} (= −${sB < 0 ? `(${num(sB)})` : sB} − 1)` : num(sB)}
                </td>
              </tr>
              <tr style={{ borderTop: `1px solid ${INK.axis}` }}>
                <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                  result
                </td>
                {row(r.result).map((x, k) => (
                  <td key={k} className="w-6 text-center font-bold" style={{ color: x ? INK.one : INK.dim, background: k === 0 ? 'rgba(192,132,252,0.12)' : undefined }}>
                    {x}
                  </td>
                ))}
                <td className="pl-2 text-[11px]" style={{ color: V ? INK.fault : INK.dim }}>
                  {num(sR)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Flag name="Z" on={Z} text={Z ? 'Zero: every result bit is 0.' : 'Zero: off, some result bit is 1.'} />
          <Flag name="N" on={N} text={N ? 'Negative: the top bit is 1.' : 'Negative: off, the top bit is 0.'} />
          <Flag name="C" on={C} text={op === 'ADD' ? (C ? 'Carry: a 1 came out of the top column (unsigned overflow).' : 'Carry: nothing came out of the top column.') : C ? 'Carry: 1, so no borrow (A ≥ B unsigned).' : 'Carry: 0, a borrow (A < B unsigned).'} />
          <Flag name="V" on={V} text={V ? 'Overflow: the signed answer did not fit.' : 'Overflow: off, the signed answer fits.'} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup<Op>
            aria-label="Operation"
            value={op}
            onValueChange={setOp}
            options={[
              { value: 'ADD', label: 'A + B' },
              { value: 'SUB', label: 'A − B' },
            ]}
          />
          <OptionGroup<Bits>
            aria-label="Word size"
            value={bits}
            onValueChange={(k) => {
              setBits(k);
              setA((v) => v & mask(k));
              setB((v) => v & mask(k));
            }}
            options={[
              { value: 4, label: '4 bits' },
              { value: 8, label: '8 bits' },
            ]}
          />
        </div>
        <OptionGroup<string>
          aria-label="Examples"
          value=""
          onValueChange={(k) => {
            const p = PRESETS[k];
            setBits(p.bits);
            setOp(p.op);
            setA(BigInt.asUintN(p.bits, BigInt(p.a)));
            setB(BigInt.asUintN(p.bits, BigInt(p.b)));
          }}
          options={Object.entries(PRESETS).map(([k, p]) => ({ value: k, label: p.label }))}
        />
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">
            A = {num(sA)} signed, {a.toString()} unsigned
          </span>
          <BitCells bits={row(a)} onToggle={(i) => setA(flip(a, i))} label="A" size="sm" />
          <span className="text-xs text-muted-foreground">
            B = {num(sB)} signed, {b.toString()} unsigned
          </span>
          <BitCells bits={row(b)} onToggle={(i) => setB(flip(b, i))} label="B" size="sm" />
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={Z ? 1 : 0} label="Z" />
          <DemoStat value={N ? 1 : 0} label="N" />
          <DemoStat value={C ? 1 : 0} label="C" />
          <DemoStat value={V ? 1 : 0} label="V" alarming={V} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The shaded column is the sign bit. For subtraction the carry flag follows the ARM convention: 1 means no borrow.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
