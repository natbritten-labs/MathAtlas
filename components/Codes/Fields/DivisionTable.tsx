'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { multiplyMod } from '@/lib/codes/gf';
import { Board, Caption, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const MODULI: Record<number, number> = { 4: 0b111, 8: 0b1011, 16: 0b10011 };

/** Two multiplication tables on the same numbers: the ordinary clock, and one where division always works. */
export function DivisionTable() {
  const [size, setSize] = useState(8);
  const [way, setWay] = useState<'clock' | 'field'>('clock');
  const [row, setRow] = useState(6);
  const a = Math.min(row, size - 1);
  const table = useMemo(() => Array.from({ length: size }, (_, i) => Array.from({ length: size }, (__, j) => (way === 'clock' ? (i * j) % size : multiplyMod(i, j, MODULI[size])))), [size, way]);
  const mine = table[a];
  const one = mine.indexOf(1);
  const distinct = new Set(mine).size;
  const lost = table.slice(1).filter((r) => new Set(r).size < size).length;

  return (
    <DemoFrame>
      <Board>
        <Caption>{way === 'clock' ? `Multiplying on a clock with ${size} hours` : `Multiplying by the new rule on the same ${size} numbers`}. The chosen row is all the multiples of {a}.</Caption>
        <PixelSvg height={(w) => Math.min(w, size * 34 + 24)} label={`Multiplication table of ${size} numbers. Row ${a} reads ${mine.join(', ')}.`}>
          {(w, h) => {
            const cell = Math.min((w - 24) / size, (h - 24) / size);
            const x0 = (w - cell * size - 24) / 2 + 24;
            return (
              <>
                {table.map((r, i) => (
                  <g key={i} onClick={() => i > 0 && setRow(i)} style={{ cursor: i > 0 ? 'pointer' : undefined }}>
                    <text x={x0 - 6} y={24 + (i + 0.5) * cell + 4} textAnchor="end" fontSize={11} fill={i === a ? INK.picked : INK.dim}>{i}</text>
                    {r.map((v, j) => {
                      const special = v === 1 ? INK.fixed : v === 0 && i > 0 && j > 0 ? INK.hit : null;
                      return (
                        <g key={j}>
                          <rect x={x0 + j * cell + 0.5} y={24 + i * cell + 0.5} width={cell - 1} height={cell - 1} rx={2} fill={special ?? INK.data} opacity={special ? (i === a ? 1 : 0.55) : i === a ? 0.32 : 0.09} />
                          <text x={x0 + (j + 0.5) * cell} y={24 + (i + 0.5) * cell + 4} textAnchor="middle" fontSize={Math.max(10, Math.min(14, cell * 0.5))} fontWeight={i === a ? 700 : 400} fill={special && i === a ? '#0a0a1a' : INK.text}>{v}</text>
                        </g>
                      );
                    })}
                  </g>
                ))}
                {table.map((_, j) => <text key={j} x={x0 + (j + 0.5) * cell} y={16} textAnchor="middle" fontSize={11} fill={INK.dim}>{j}</text>)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.fixed, 'the product is 1, so the two undo each other'], [INK.hit, 'zero from two numbers that are not zero'], [INK.picked, 'chosen row']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <OptionGroup aria-label="How many numbers" value={size} onValueChange={setSize} options={[4, 8, 16].map((v) => ({ value: v, label: `${v} numbers` }))} />
          <OptionGroup aria-label="Way of multiplying" value={way} onValueChange={setWay} options={[{ value: 'clock', label: 'Ordinary clock' }, { value: 'field', label: 'New rule' }]} />
        </div>
        <LabeledSlider label="Row to look at" value={a} min={1} max={size - 1} onValueChange={setRow} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${distinct} of ${size}`} label={`numbers reached by multiples of ${a}`} tone={distinct === size ? 'emerald' : 'rose'} />
          <DemoStat value={one < 0 ? 'none' : one} label={`undoes multiplying by ${a}`} tone={one < 0 ? 'rose' : 'emerald'} />
          <DemoStat value={lost} label="rows you cannot divide by" tone={lost ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={one < 0 ? 'rose' : 'emerald'}>
          {one < 0
            ? `Multiples of ${a} hit some numbers twice and miss others, so “which number times ${a} gives 1?” has no answer. You cannot divide by ${a}. ${way === 'clock' ? 'Switch to the new rule.' : ''}`
            : `Row ${a} contains every number exactly once, so dividing by ${a} always has one answer: multiply by ${one}.${lost ? ` But ${lost === 1 ? 'one other row is' : `${lost} other rows are`} broken.` : ' The same is true of every row.'}`}
        </DemoCallout>
        <DemoNote>The new rule multiplies the binary digits without carrying, then reduces by a fixed polynomial. Its addition is also new: digits are added with no carry, so 5 + 3 is 6 and every number is its own opposite.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
