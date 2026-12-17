'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import { assemble, MEMORY_SIZE } from '@/lib/computers/assembler';
import { createMachine, run } from '@/lib/computers/cpu';
import { MEMORY_MAP, binarySize, locations, parseAddress, regionOf } from '@/lib/computers/memory';
import { BUBBLE_SORT, FACTORIAL_RECURSIVE, SUM_ARRAY } from '@/lib/computers/programs';
import { INK } from '../shared/palette';

/**
 * How many locations an n-bit address can name, and the memory map of the module's RISC-V
 * machine: run a program and see where in its 64 KiB the instruction fetches, loads and stores
 * land. Type any address to see which region it falls in.
 */

const PROGRAMS = [SUM_ARRAY, BUBBLE_SORT, FACTORIAL_RECURSIVE] as const;

const MILESTONES: Record<number, string> = {
  8: 'An 8-bit address names 256 bytes: one page of an early 8-bit machine.',
  16: 'That is exactly the memory of this module’s RISC-V machine, and of 8-bit home computers built on the 6502 or Z80.',
  20: 'Twenty bits give 1 MiB, the address space of the original IBM PC’s 8088 processor.',
  32: 'Thirty-two bits give 4 GiB, the ceiling that pushed desktop processors to 64-bit addresses in the 2000s. RV32I, the instruction set used here, has 32-bit addresses.',
  48: 'Many 64-bit processors translate only 48 bits of virtual address, 256 TiB, because no machine yet needs more.',
  64: 'Sixty-four bits name 16 EiB, about 1.8 × 10¹⁹ bytes.',
};

/**
 * Each region is drawn as a 256-byte window where these programs work: the start of the code and
 * the data, and the top of the stack. The regions themselves are far larger.
 */
const WINDOW = { code: [0, 0x100], data: [0x2000, 0x2100], stack: [0xff00, 0x10000] } as const;

const inWindow = (a: number) => Object.values(WINDOW).some(([lo, hi]) => a >= lo && a < hi);

const COLOURS = { fetch: INK.machine, load: INK.selected, store: INK.data };

export function AddressMapDemo() {
  const [bits, setBits] = useState(16);
  const [progId, setProgId] = useState<string>(FACTORIAL_RECURSIVE.id);
  const [typed, setTyped] = useState('0xfff8');

  const trace = useMemo(() => {
    const p = PROGRAMS.find((x) => x.id === progId)!;
    const program = assemble(p.source);
    const m = createMachine(program);
    const fetch = new Set<number>();
    const load = new Set<number>();
    const store = new Set<number>();
    let minSp = m.regs[2];
    const summary = run(m, 20_000, (r) => {
      fetch.add(r.pc);
      if (r.memAddress !== null && !r.error) (r.store ? store : load).add(r.memAddress & ~3);
    });
    for (const a of store) if (regionOf(a) === 'stack') minSp = Math.min(minSp, a);
    return { title: p.title, fetch, load, store, steps: summary.steps, minSp, textEnd: program.text.length * 4 };
  }, [progId]);

  const n = Math.round(bits);
  const count = locations(n);
  const address = parseAddress(typed);
  const region = address === null ? null : regionOf(address);
  const milestone = MILESTONES[n];

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={MEMORY_MAP.length * 62 + 20} label="The machine's memory map with the addresses a program touched">
          {(w) => {
            const left = 8;
            const right = 8;
            const bw = w - left - right;
            return (
              <g fontFamily="ui-monospace, monospace">
                {MEMORY_MAP.map((reg, i) => {
                  const y = 22 + i * 62;
                  const [lo, hi] = WINDOW[reg.id as 'code' | 'data' | 'stack'];
                  const x = (a: number) => left + ((a - lo) / (hi - lo)) * bw;
                  const marks: [number, string][] = [];
                  for (const [kind, set] of [
                    ['fetch', trace.fetch],
                    ['load', trace.load],
                    ['store', trace.store],
                  ] as const)
                    for (const a of set) if (a >= lo && a < hi) marks.push([a, COLOURS[kind]]);
                  const here = address !== null && address >= lo && address < hi;
                  return (
                    <g key={reg.id}>
                      <text x={left} y={y - 6} fontSize={12} fill={INK.text}>
                        {reg.name}
                      </text>
                      <text x={w - right} y={y - 6} textAnchor="end" fontSize={11} fill={INK.dim}>
                        0x{lo.toString(16).padStart(4, '0')} – 0x{(hi - 1).toString(16).padStart(4, '0')} of {(reg.end - reg.start) / 1024} KiB
                      </text>
                      <rect x={left} y={y} width={bw} height={26} rx={4} fill={INK.panel} stroke={here ? INK.one : INK.machineDim} strokeWidth={here ? 2 : 1} />
                      {marks.map(([a, c], k) => (
                        <rect key={k} x={x(a) + 0.5} y={y + 3} width={Math.max(1.5, (4 / (hi - lo)) * bw - 1)} height={20} fill={c} opacity={0.9} />
                      ))}
                      {here && <line x1={x(address!)} x2={x(address!)} y1={y - 2} y2={y + 30} stroke={INK.one} strokeWidth={2} />}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
        <p className="mt-1 text-xs" style={{ color: INK.dim }}>
          <span style={{ color: COLOURS.fetch }}>■</span> instructions fetched · <span style={{ color: COLOURS.load }}>■</span> loads ·{' '}
          <span style={{ color: COLOURS.store }}>■</span> stores
        </p>
      </div>
      <DemoControls>
        <OptionGroup<string> aria-label="Program" value={progId} onValueChange={setProgId} options={PROGRAMS.map((p) => ({ value: p.id, label: p.title }))} />
        <WordField
          label="An address (hex like 0x2000, or decimal)"
          value={typed}
          onChange={setTyped}
          error={address === null ? 'type a whole number from 0 to 0xFFFFFFFF, in hex (0x…), binary (0b…) or decimal' : null}
        />
        <LabeledSlider label="Address width (bits)" value={bits} min={1} max={64} onValueChange={setBits} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={binarySize(count)} label={`locations with ${n}-bit addresses (one byte each)`} className={WRAP_STAT} />
          <DemoStat value={trace.textEnd} label="bytes of code" />
          <DemoStat value={`0x${trace.minSp.toString(16)}`} label="lowest stack address used" />
        </div>
        <DemoCallout>
          With {n} address bits there are 2<sup>{n}</sup> = {count.toLocaleString('en-US')} addresses, {binarySize(count)} if each names a byte.{' '}
          {milestone ?? 'Every extra bit doubles the memory an address can reach.'}{' '}
          {address === null
            ? ''
            : region === 'outside'
              ? `Address 0x${address.toString(16)} needs ${Math.max(17, address.toString(2).length)} bits, more than the 16 this machine decodes, so a load from it stops the machine with an error.`
              : `Address 0x${address.toString(16)} is in the ${region} region (${address.toString(2).padStart(16, '0')} in 16 bits)${region !== 'free' && MEMORY_MAP.some((r) => r.id === region) && !inWindow(address) ? ', beyond the 256 bytes drawn for it' : ''}.`}{' '}
          {trace.title} ran {trace.steps} instructions, fetching from {trace.fetch.size} code addresses
          {trace.store.size ? `, storing to ${trace.store.size} word${trace.store.size === 1 ? '' : 's'}` : ''}
          {trace.minSp < MEMORY_SIZE ? ` and pushing the stack down to 0x${trace.minSp.toString(16)}` : ''}.
        </DemoCallout>
        <DemoNote>
          The machine has 64 KiB: code from 0, data from 0x2000, and the stack pointer starting at 0x10000 and moving down. Each bar shows the 256 bytes where these programs
          work, one slot per 4-byte word. Where data stops and stack begins depends on the program; the split at 0x8000 is only for the picture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
