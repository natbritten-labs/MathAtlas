'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ALU_OPS, type AluOp } from '@/lib/computers/alu';
import { ALU_UNIT, RV32I_MNEMONIC, allResults } from '@/lib/computers/arithmetic';
import { bin, bitsOf, fromTwos } from '@/lib/computers/bits';
import { BitCells } from '../shared/BitCells';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * An 8-bit ALU with an operation selector. Inside, every unit computes at once, the adder (for add
 * and subtract), the bitwise logic, the shifter and the comparator, and a multiplexer driven by
 * the operation code keeps one result. The flags come from the chosen result. The operations are
 * the ten register–register operations of RISC-V's RV32I.
 */

const BITS = 8;

const UNIT_LABEL = { adder: 'adder', logic: 'logic', shifter: 'shifter', compare: 'comparator' } as const;

const ABOUT: Record<AluOp, string> = {
  ADD: 'adds A and B; the carry out of the top is dropped.',
  SUB: 'adds A to NOT B with a carry in of 1, which is A − B.',
  AND: 'is 1 in each position where both A and B are 1: used to mask off bits.',
  OR: 'is 1 in each position where either is 1: used to set bits.',
  XOR: 'is 1 where A and B differ: XOR with all ones inverts, and A XOR A is 0.',
  SLL: 'shifts A left by B places (only B’s low three bits count here), filling with zeros: multiplying by a power of two.',
  SRL: 'shifts A right, filling with zeros: unsigned division by a power of two.',
  SRA: 'shifts A right, copying the sign bit into the gap, so negative numbers stay negative: signed division by a power of two, rounding down.',
  SLT: 'is 1 if A < B as signed numbers, else 0.',
  SLTU: 'is 1 if A < B as unsigned numbers, else 0.',
};

export function AluSelectorDemo() {
  const [op, setOp] = useState<AluOp>('SRA');
  const [a, setA] = useState(BigInt(0b1001_0110));
  const [b, setB] = useState(BigInt(3));
  const results = useMemo(() => allResults(a, b, BITS), [a, b]);
  const r = results[op];
  const flip = (v: bigint, i: number) => v ^ (BigInt(1) << BigInt(BITS - 1 - i));
  const signed = (v: bigint) => num(fromTwos(v, BITS));
  const unit = ALU_UNIT[op];

  let extra = '';
  if ((op === 'SLT' || op === 'SLTU') && results.SLT.result !== results.SLTU.result)
    extra = ` Here SLT and SLTU disagree: A is ${signed(a)} signed but ${a} unsigned, and B is ${signed(b)} signed but ${b} unsigned. The same bits, compared two ways.`;
  else if ((op === 'SRA' || op === 'SRL') && results.SRA.result !== results.SRL.result)
    extra = ` A’s top bit is 1, so SRA fills with 1s and SRL with 0s: ${signed(a)} becomes ${signed(results.SRA.result)} one way and ${results.SRL.result} the other.`;
  else if (op === 'SUB' && r.flags.Z) extra = ' The zero flag is set: A equals B.';
  else if (op === 'XOR' && a === b) extra = ' A XOR A is 0, a common way to clear a register.';

  const callout = (
    <>
      The multiplexer is set to <strong style={{ color: INK.machine }}>{op}</strong> (RISC-V <span className="font-mono">{RV32I_MNEMONIC[op]}</span>), so the output is the{' '}
      {UNIT_LABEL[unit]}’s result, {bin(r.result, BITS)} = {r.result.toString()} ({signed(r.result)} signed). {op} {ABOUT[op]}
      {extra} The other nine results were computed too, and thrown away.
    </>
  );

  return (
    <DemoFrame>
      <div className="space-y-1 overflow-x-auto p-3" style={{ background: INK.background }}>
        <div className="mb-2 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs" style={{ color: INK.dim }}>
          <span>
            A = <span style={{ color: INK.text }}>{bin(a, BITS)}</span> ({a.toString()}, {signed(a)} signed)
          </span>
          <span>
            B = <span style={{ color: INK.text }}>{bin(b, BITS)}</span> ({b.toString()}, {signed(b)} signed)
          </span>
        </div>
        <table className="w-full font-mono text-xs" style={{ color: INK.dim }}>
          <thead>
            <tr>
              <th className="pr-2 text-left font-normal">unit</th>
              <th className="pr-2 text-left font-normal">op</th>
              <th className="pr-2 text-left font-normal">result</th>
              <th className="text-right font-normal">value</th>
            </tr>
          </thead>
          <tbody>
            {ALU_OPS.map((o, k) => {
              const sel = o === op;
              const res = results[o].result;
              const firstOfUnit = k === 0 || ALU_UNIT[ALU_OPS[k - 1]] !== ALU_UNIT[o];
              return (
                <tr
                  key={o}
                  onClick={() => setOp(o)}
                  className="cursor-pointer"
                  style={{ background: sel ? 'rgba(192, 132, 252, 0.2)' : undefined, color: sel ? INK.text : INK.dim, borderTop: firstOfUnit ? `1px solid ${INK.grid}` : undefined }}
                >
                  <td className="pr-2" style={{ color: sel ? INK.machine : INK.dim }}>
                    {firstOfUnit ? UNIT_LABEL[ALU_UNIT[o]] : ''}
                  </td>
                  <td className="pr-2">{o}</td>
                  <td className="pr-2 tracking-wider">
                    {bitsOf(res, BITS).map((x, j) => (
                      <span key={j} style={{ color: sel && x ? INK.one : undefined }}>
                        {x}
                      </span>
                    ))}
                  </td>
                  <td className="text-right">{sel ? '▶ ' : ''}{res.toString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-2 flex flex-wrap items-center gap-3 rounded border px-2 py-1.5 font-mono text-xs" style={{ borderColor: INK.machine, color: INK.text }}>
          <span style={{ color: INK.machine }}>multiplexer → output</span>
          <span style={{ color: INK.one }}>{bin(r.result, BITS)}</span>
          {(['Z', 'N', 'C', 'V'] as const).map((f) => (
            <span key={f} style={{ color: r.flags[f] ? INK.one : INK.dim }}>
              {f}={r.flags[f] ? 1 : 0}
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<AluOp> aria-label="Operation" value={op} onValueChange={setOp} options={ALU_OPS.map((o) => ({ value: o, label: o }))} />
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">A</span>
          <BitCells bits={bitsOf(a, BITS)} onToggle={(i) => setA(flip(a, i))} label="A" size="sm" />
          <span className="text-xs text-muted-foreground">B</span>
          <BitCells bits={bitsOf(b, BITS)} onToggle={(i) => setB(flip(b, i))} label="B" size="sm" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r.result.toString()} label="output, unsigned" />
          <DemoStat value={signed(r.result)} label="output, signed" />
          <DemoStat value={UNIT_LABEL[unit]} label="unit selected" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap an operation, or a row of the table. The carry and overflow flags are only set by the adder’s operations. Shift amounts use B’s low three bits, as a 32-bit RISC-V
          processor uses the low five.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
