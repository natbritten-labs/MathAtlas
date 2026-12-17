'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import { assemble } from '@/lib/computers/assembler';
import { ABI_NAMES, decode, disassemble, fields, signExtend, type Decoded } from '@/lib/computers/riscv-isa';
import { EncodedWord } from '../shared/machine';
import { FIELD_COLOURS, INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * Type one RISC-V instruction and see the 32 bits it assembles to, every field coloured; or type
 * a word in hex and see which instruction it is. Pseudo-instructions show the real instructions
 * they become.
 */

type Mode = 'encode' | 'decode';

const PRESETS = ['addi a0, a0, -3', 'add t2, t0, t1', 'lw t3, 8(sp)', 'sw ra, 4(sp)', 'beq t0, t1, -8', 'jal ra, 2048', 'lui a0, 0x12345', 'li t0, 100000'];

const FORMAT_NOTE: Record<string, string> = {
  R: 'R-type: two source registers and a destination; funct3 and funct7 together choose the operation.',
  I: 'I-type: one source register and a 12-bit immediate in the top bits, in two’s complement, so it can be −2048 to 2047.',
  S: 'S-type: the 12-bit immediate is split in two (bits 11 to 5 at the top, 4 to 0 where rd would be), so rs1 and rs2 stay in the same places as in every other format.',
  B: 'B-type: the branch offset is always even, so bit 0 is not stored; the other bits are shuffled so that as many as possible sit in the same positions as in S-type.',
  U: 'U-type: a 20-bit immediate for the upper bits of a register.',
  J: 'J-type: a 20-bit jump offset, even, shuffled like B-type so that bits line up with the other formats.',
};

/** Parse a hex word: optional 0x, 1 to 8 hex digits, underscores and spaces ignored. */
function parseWord(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/[_\s]/g, '').replace(/^0x/, '');
  if (!/^[0-9a-f]{1,8}$/.test(t)) return null;
  return parseInt(t, 16) >>> 0;
}

function describe(d: Decoded): string {
  const w = d.word >>> 0;
  const parts: string[] = [];
  parts.push(`opcode ${(w & 0x7f).toString(2).padStart(7, '0')} says ${d.def.cls}`);
  if (d.def.funct3 !== undefined && d.def.cls !== 'system') parts.push(`funct3 ${d.def.funct3.toString(2).padStart(3, '0')}${d.def.funct7 !== undefined ? ` and funct7 ${d.def.funct7.toString(2).padStart(7, '0')} pick` : ' picks'} ${d.name}`);
  const regs = fields(w, d.def.format).filter((f) => f.name === 'rd' || f.name === 'rs1' || f.name === 'rs2');
  if (regs.length) parts.push(regs.map((f) => `${f.name} = ${f.value} (${ABI_NAMES[f.value]})`).join(', '));
  if (d.def.format !== 'R' && d.def.cls !== 'system') parts.push(`the immediate is ${d.def.format === 'U' ? `0x${d.imm.toString(16)}` : num(d.imm)}`);
  return parts.join('; ');
}

export function EncoderDemo() {
  const [mode, setMode] = useState<Mode>('encode');
  const [text, setText] = useState('addi a0, a0, -3');
  const [hex, setHex] = useState('fe628ce3');

  const encoded = useMemo(() => {
    const line = text.split('\n')[0];
    if (!line.trim()) return { words: [] as number[], error: 'type an instruction' };
    if (/^\s*[A-Za-z_.][\w.]*:/.test(line)) return { words: [], error: 'type one instruction without a label; give branch targets as numbers, such as -8' };
    if (/^\s*\./.test(line)) return { words: [], error: 'directives such as .word are not instructions' };
    const p = assemble(line);
    if (p.errors.length) return { words: [], error: p.errors[0].message };
    if (!p.text.length) return { words: [], error: 'type an instruction' };
    return { words: p.text, error: null as string | null };
  }, [text]);

  const word = mode === 'encode' ? (encoded.words[0] ?? null) : parseWord(hex);
  const decoded = word === null ? null : decode(word);
  const hexError = mode === 'decode' && parseWord(hex) === null ? 'type up to eight hex digits, such as 00a50533' : null;

  let callout: React.ReactNode;
  if (mode === 'encode' && encoded.error) callout = <>Type a RISC-V instruction to see its bits.</>;
  else if (word === null) callout = <>Type a word in hex to decode it.</>;
  else if (!decoded)
    callout = (
      <>
        0x{word.toString(16).padStart(8, '0')} is not an instruction this machine knows: its opcode is {(word & 0x7f).toString(2).padStart(7, '0')}
        {(word & 3) !== 3 ? ', and its low two bits are not 11, which every 32-bit RISC-V instruction has' : ', or its funct fields match no instruction in the subset'}. If the
        processor met it, it would stop with an error.
      </>
    );
  else
    callout = (
      <>
        <span className="font-mono">{disassemble(word)}</span> = 0x{(word >>> 0).toString(16).padStart(8, '0')}. {describe(decoded)}. {FORMAT_NOTE[decoded.def.format]}
        {mode === 'encode' && encoded.words.length > 1 ? ` “${text.trim()}” is a pseudo-instruction: the assembler turned it into ${encoded.words.length} real instructions, ${encoded.words.map((w) => disassemble(w)).join(' then ')}.` : ''}
        {decoded.def.format === 'I' && decoded.imm < 0 ? ` The immediate ${num(decoded.imm)} is stored as ${(decoded.imm & 0xfff).toString(2)}, its 12-bit two’s complement.` : ''}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        {(mode === 'encode' ? encoded.words : word === null ? [] : [word]).map((w, i) => (
          <div key={i} className="space-y-1">
            <p className="font-mono text-sm" style={{ color: INK.text }}>
              0x{(w >>> 0).toString(16).padStart(8, '0')} <span style={{ color: INK.dim }}>{decode(w) ? disassemble(w) : ''}</span>
            </p>
            <EncodedWord word={w} />
          </div>
        ))}
        <p className="text-xs" style={{ color: INK.dim }}>
          {(['opcode', 'rd', 'funct3', 'rs1', 'rs2', 'funct7', 'imm'] as const).map((f) => (
            <span key={f} className="mr-3 inline-block font-mono" style={{ color: FIELD_COLOURS[f] }}>
              ■ {f}
            </span>
          ))}
        </p>
      </div>
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="Direction"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'encode', label: 'Instruction → bits' },
            { value: 'decode', label: 'Hex word → instruction' },
          ]}
        />
        {mode === 'encode' ? (
          <>
            <WordField label="One instruction" value={text} onChange={setText} error={encoded.error} />
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((s) => (
                <ActionButton key={s} onClick={() => setText(s)}>
                  <span className="font-mono">{s}</span>
                </ActionButton>
              ))}
            </div>
          </>
        ) : (
          <WordField label="A 32-bit word in hex" value={hex} onChange={setHex} error={hexError} />
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={decoded ? decoded.def.format : '–'} label="format" />
          <DemoStat value={decoded ? decoded.name : '–'} label="instruction" />
          <DemoStat value={word === null ? '–' : num(signExtend(word, 32))} label="the same bits as a signed number" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The encodings follow the RISC-V unprivileged specification, RV32I. Registers can be written by number (x10) or by their ABI name (a0).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
