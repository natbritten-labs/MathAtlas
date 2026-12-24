'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { GF256, carrylessMultiply, degree, multiplyMod } from '@/lib/codes/gf';
import { Board, Ink, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const bin = (v: number, n: number) => v.toString(2).padStart(n, '0');
const aesInverse = (b: number) => Array.from({ length: 256 }, (_, v) => v).findIndex((v) => multiplyMod(b, v, 0x11b) === 1);
type Op = 'add' | 'multiply' | 'divide';

/** Working with bytes in the field used by QR codes, with every line of the sum shown. */
export function ByteCalculator() {
  const [a, setA] = useState(77);
  const [b, setB] = useState(19);
  const [op, setOp] = useState<Op>('multiply');
  const f = GF256;
  const inverse = b === 0 ? null : f.inv(b);
  const second = op === 'divide' ? inverse ?? 0 : b;
  const result = op === 'add' ? a ^ b : f.mul(a, second);
  const undefinedNow = op === 'divide' && b === 0;
  const raw = carrylessMultiply(a, second);
  const reductions: { row: number; after: number }[] = [];
  for (let v = raw; degree(v) >= 8;) {
    const row = f.modulus << (degree(v) - 8);
    v ^= row;
    reductions.push({ row, after: v });
  }
  const WIDTH = 15;
  const Line = ({ v, note, c }: { v: string; note?: string; c?: string }) => (
    <p className="whitespace-pre"><span style={{ color: c }}>{v.padStart(WIDTH, ' ')}</span>{note && <span className="ml-2 text-xs" style={{ color: INK.dim }}>{note}</span>}</p>
  );

  return (
    <DemoFrame>
      <Board>
        <div className="overflow-x-auto font-mono text-sm leading-relaxed">
          {undefinedNow ? (
            <p>Zero is the one number nobody can divide by.</p>
          ) : op === 'add' ? (
            <>
              <Line v={bin(a, 8)} note={`${a}`} c={INK.data} />
              <Line v={bin(b, 8)} note={`${b}`} c={INK.data} />
              <Line v={bin(result, 8)} note={`${result}: a 1 wherever they differ`} c={INK.fixed} />
            </>
          ) : (
            <>
              <Line v={bin(a, 8)} note={`${a}`} c={INK.data} />
              <Line v={bin(second, 8)} note={op === 'divide' ? `${second}, which undoes ${b}` : `${b}`} c={INK.data} />
              <p style={{ color: INK.faint }}>{'─'.repeat(WIDTH)}</p>
              {Array.from({ length: 8 }, (_, i) => i).filter((i) => (second >> i) & 1).map((i) => <Line key={i} v={bin(a, 8) + '·'.repeat(i)} note={i ? `shifted ${i}` : 'as it is'} />)}
              <Line v={bin(raw, WIDTH)} note="added without carrying" c={INK.check} />
              {reductions.map((r, i) => <Line key={i} v={bin(r.row >> (degree(r.row) - 8), 9) + '·'.repeat(degree(r.row) - 8)} note={i ? '' : 'take away 100011101'} c={INK.hit} />)}
              <Line v={bin(result, 8)} note={`${result}`} c={INK.fixed} />
            </>
          )}
        </div>
        {op !== 'add' && a !== 0 && b !== 0 && (
          <p className="text-sm">
            By logarithms: {a} is x<sup>{f.log[a]}</sup> and {b} is x<sup>{f.log[b]}</sup>. {op === 'multiply' ? 'Add' : 'Subtract'} the exponents, going round after 255: x<sup>{((op === 'multiply' ? f.log[a] + f.log[b] : f.log[a] - f.log[b]) + 255) % 255}</sup> is <Ink c={INK.fixed}>{result}</Ink>.
          </p>
        )}
        <Key items={[[INK.data, 'the two bytes'], ...(op === 'add' ? [] : [[INK.check, 'too long to be a byte'] as const, [INK.hit, 'the polynomial, taken away until it fits'] as const]), [INK.fixed, 'the answer']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Operation" value={op} onValueChange={setOp} options={[{ value: 'add', label: 'Add' }, { value: 'multiply', label: 'Multiply' }, { value: 'divide', label: 'Divide' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="First byte" value={a} min={0} max={255} onValueChange={setA} />
          <LabeledSlider label="Second byte" value={b} min={0} max={255} onValueChange={setB} />
        </div>
        <ActionButton disabled={undefinedNow} onClick={() => { setA(result); setOp(op === 'multiply' ? 'divide' : op === 'divide' ? 'multiply' : 'add'); }}>Put the answer back in and undo</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={undefinedNow ? 'undefined' : result} label={`${a} ${{ add: '+', multiply: '×', divide: '÷' }[op]} ${b} for QR codes`} tone="emerald" />
          <DemoStat value={undefinedNow ? 'undefined' : op === 'add' ? result : multiplyMod(a, op === 'multiply' ? b : aesInverse(b), 0x11b)} label="the same sum in AES, which uses another polynomial" />
        </div>
        <DemoCallout tone="emerald">
          {undefinedNow
            ? 'Move the second byte off zero. Every other byte works.'
            : op === 'add'
              ? `Adding a byte twice gets you back where you started, so adding and subtracting are the same thing.`
              : op === 'multiply'
                ? `The answer is again a byte, always. ${b === 0 ? 'Multiplying by zero is the only step that cannot be undone.' : `Press the button and divide it by ${b} to recover ${a} exactly, with no remainder and no rounding.`}`
                : `Dividing by ${b} means multiplying by ${inverse}, because ${b} × ${inverse} = 1 here. The answer is exact: multiply it by ${b} and ${a} returns.`}
        </DemoCallout>
        <DemoNote>Decoders keep two tables of 256 entries, one for logarithms and one for powers, so a multiplication costs three lookups and an addition.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
