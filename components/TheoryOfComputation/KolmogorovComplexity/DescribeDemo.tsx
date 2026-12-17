'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { binaryCounting, encode, programSize, randomBits, shortestDescription, showProgram, thueMorse, gammaLength, MAX_DESCRIBE_LENGTH } from '@/lib/computation/describe';
import { lzBits, lzCompress, lzToString } from '@/lib/computation/lz77';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * Describe a bit string by the shortest program in a toy language (literals, concatenation,
 * repetition), found exactly, next to the size LZ77 compresses it to: two computable upper bounds
 * on how much information the string holds.
 */

const LZ = { window: 255, maxMatch: 255, minMatch: 3 };

export function DescribeDemo() {
  const [preset, setPreset] = useState('repeat');
  const [seed, setSeed] = useState(7);
  const [custom, setCustom] = useState('0110101101101101');
  const bits = useMemo(() => {
    switch (preset) {
      case 'zeros':
        return '0'.repeat(64);
      case 'repeat':
        return '01'.repeat(32);
      case 'thue':
        return thueMorse(64);
      case 'count':
        return binaryCounting(64);
      case 'random':
        return randomBits(64, seed);
      default:
        return custom;
    }
  }, [preset, seed, custom]);
  const error = !bits ? 'type some 0s and 1s' : !/^[01]+$/.test(bits) ? 'use only 0s and 1s' : bits.length > MAX_DESCRIBE_LENGTH ? `at most ${MAX_DESCRIBE_LENGTH} bits` : null;
  const result = useMemo(() => {
    if (error) return null;
    const program = shortestDescription(bits);
    const tokens = lzCompress(bits, LZ);
    return { program, size: programSize(program), code: encode(program), lz: lzBits(tokens, { ...LZ, literalBits: 1 }), lzText: lzToString(tokens) };
  }, [bits, error]);
  const n = bits.length;
  const literal = 2 + gammaLength(Math.max(1, n)) + n;

  let callout = 'Fix the string above.';
  let tone: 'teal' | 'emerald' | 'orange' = 'teal';
  if (result) {
    const saved = literal - result.size;
    if (saved > 0) {
      tone = 'emerald';
      callout = `The shortest program in the toy language is ${result.size} bits, ${saved} fewer than writing the ${n} bits out (${literal} bits with the literal’s header). LZ77 needs ${result.lz} bits. Both are upper bounds on how much information the string holds.`;
    } else {
      tone = 'orange';
      callout = `No program in the toy language beats writing the string out: ${result.size} bits for ${n} bits of string. LZ77 needs ${result.lz} bits. ${preset === 'random' ? 'Random strings are like this: they have no pattern to exploit.' : ''}${preset === 'count' ? 'The counting sequence has a short description in English (“write 1, 2, 3, … in binary”), but not in this language: the bound depends on the describer.' : ''}`;
    }
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="break-all font-mono text-sm" style={{ color: INK.symbol }} aria-label="The string">
          {bits || '…'}
        </p>
        {result && (
          <>
            <div className="rounded-md p-2 text-sm" style={{ background: INK.panel }}>
              <p className="text-xs" style={{ color: INK.dim }}>
                Shortest program
              </p>
              <p className="break-all font-mono" style={{ color: INK.machine }}>
                {showProgram(result.program)}
              </p>
              <p className="mt-1 break-all font-mono text-xs" style={{ color: INK.dim }}>
                code: {result.code}
              </p>
            </div>
            <PixelSvg height={120} label={`Sizes in bits: the string ${n}, the toy program ${result.size}, LZ77 ${result.lz}.`}>
              {(w) => {
                const bars = [
                  { label: 'written out', v: literal, c: INK.symbol },
                  { label: 'toy program', v: result.size, c: INK.machine },
                  { label: 'LZ77', v: result.lz, c: INK.stack },
                ];
                const max = Math.max(...bars.map((b) => b.v));
                const left = 96;
                const pw = w - left - 50;
                return bars.map((b, i) => (
                  <g key={b.label}>
                    <text x={left - 6} y={22 + i * 36} textAnchor="end" fontSize={FONT.label} fill={INK.text}>
                      {b.label}
                    </text>
                    <rect x={left} y={8 + i * 36} width={Math.max(2, (b.v / max) * pw)} height={20} fill={b.c} rx={3} />
                    <text x={left + Math.max(2, (b.v / max) * pw) + 6} y={22 + i * 36} fontSize={FONT.label} fill={INK.text}>
                      {b.v}
                    </text>
                  </g>
                ));
              }}
            </PixelSvg>
            <p className="break-all font-mono text-xs" style={{ color: INK.dim }}>
              LZ77: {result.lzText}
            </p>
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="String"
          options={[
            { value: 'zeros', label: '64 zeros' },
            { value: 'repeat', label: '(01)³²' },
            { value: 'thue', label: 'Thue–Morse' },
            { value: 'count', label: 'Counting in binary' },
            { value: 'random', label: 'Random' },
            { value: 'custom', label: 'Your own' },
          ]}
          value={preset}
          onValueChange={setPreset}
        />
        {preset === 'random' && <ActionButton onClick={() => setSeed((s) => s + 1)}>New random string (seed {seed})</ActionButton>}
        {preset === 'custom' && <WordField label={`Bits (up to ${MAX_DESCRIBE_LENGTH})`} value={custom} onChange={setCustom} error={error} />}
        {result && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={n} label="Length of the string" />
            <DemoStat value={result.size} label="Toy program (bits)" />
            <DemoStat value={result.lz} label="LZ77 (bits)" />
          </div>
        )}
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Programs: a literal “…” (code 00, its length in Elias gamma code, the bits), two programs one after the other (01, then both), or k× a program (1, then k − 1 in gamma code,
          then the program). The code is prefix-free. LZ77 here: a flag bit, then 1 bit for a literal or 16 for a back-reference of up to 255.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
