'use client';

import React, { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import { useChunkLoop } from '@/components/TheoryOfComputation/shared/useChunkLoop';
import { assemble, DATA_BASE, STACK_TOP, type Program } from '@/lib/computers/assembler';
import { createMachine, step as stepMachine, load, type Machine, type StepRecord } from '@/lib/computers/cpu';
import { ABI_NAMES, decode, fields, type Field } from '@/lib/computers/riscv-isa';
import { FIELD_COLOURS, INK } from './palette';

/** Most instructions a "Run" will execute before stopping to say the program may not end. */
export const MAX_RUN_STEPS = 200_000;
const STEPS_PER_TICK = 2_000;

export interface MachineControls {
  program: Program;
  machine: Machine;
  /** The last step taken, if any. */
  last: StepRecord | null;
  /** Recent steps, newest last (at most 64). */
  history: StepRecord[];
  running: boolean;
  /** True when Run stopped at MAX_RUN_STEPS without the program ending. */
  outOfSteps: boolean;
  version: number;
  step: () => void;
  run: () => void;
  stop: () => void;
  reset: () => void;
}

/**
 * Assemble `source` and keep a machine for it with step, run and reset. Running executes in
 * time slices while the demo is on screen (see useChunkLoop) and stops after MAX_RUN_STEPS, so an
 * infinite loop never freezes the page. `onStep` sees every record (for traces).
 */
export function useMachine(source: string, ref: RefObject<Element | null>, onStep?: (r: StepRecord) => void): MachineControls {
  const program = useMemo(() => assemble(source), [source]);
  const [state, setState] = useState(() => ({ program, machine: createMachine(program) }));
  const [version, setVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const [outOfSteps, setOutOfSteps] = useState(false);
  const historyRef = useRef<StepRecord[]>([]);
  const ranRef = useRef(0);
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  // A new program replaces the machine.
  let current = state;
  if (state.program !== program) {
    current = { program, machine: createMachine(program) };
    setState(current);
    historyRef.current = [];
    if (running) setRunning(false);
    if (outOfSteps) setOutOfSteps(false);
  }
  const machine = current.machine;

  const record = useCallback((r: StepRecord) => {
    const h = historyRef.current;
    h.push(r);
    if (h.length > 64) h.shift();
    onStepRef.current?.(r);
  }, []);

  const step = useCallback(() => {
    if (machine.halted || program.errors.length) return;
    record(stepMachine(machine));
    setVersion((v) => v + 1);
  }, [machine, program, record]);

  useChunkLoop(ref, running, () => {
    if (machine.halted || program.errors.length) {
      setRunning(false);
      setVersion((v) => v + 1);
      return false;
    }
    for (let k = 0; k < STEPS_PER_TICK && !machine.halted; k++) {
      record(stepMachine(machine));
      ranRef.current++;
      if (ranRef.current >= MAX_RUN_STEPS) {
        setRunning(false);
        setOutOfSteps(true);
        setVersion((v) => v + 1);
        return false;
      }
    }
    setVersion((v) => v + 1);
    return !machine.halted;
  });

  const run = useCallback(() => {
    if (machine.halted || program.errors.length) return;
    ranRef.current = 0;
    setOutOfSteps(false);
    setRunning(true);
  }, [machine, program]);

  const stop = useCallback(() => setRunning(false), []);

  const reset = useCallback(() => {
    setRunning(false);
    setOutOfSteps(false);
    historyRef.current = [];
    setState({ program, machine: createMachine(program) });
    setVersion((v) => v + 1);
  }, [program]);

  const history = historyRef.current;
  return { program, machine, last: history[history.length - 1] ?? null, history: [...history], running, outOfSteps, version, step, run, stop, reset };
}

/** A register's value for display. */
export const regText = (v: number, mode: 'dec' | 'hex') => (mode === 'hex' ? `0x${(v >>> 0).toString(16).padStart(8, '0')}` : String(v));

/** The 32 registers in a grid, the one just written highlighted. */
export function RegisterTable({ regs, written, mode = 'dec', only }: { regs: Int32Array; written?: number | null; mode?: 'dec' | 'hex'; only?: readonly number[] }) {
  const list = only ?? Array.from({ length: 32 }, (_, k) => k);
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-xs sm:grid-cols-4" aria-label="Registers">
      {list.map((k) => (
        <div key={k} className="flex justify-between gap-2 rounded px-1" style={{ background: written === k ? 'rgba(52, 211, 153, 0.18)' : undefined }}>
          <span className="text-muted-foreground">
            {ABI_NAMES[k]}
            <span className="opacity-60"> x{k}</span>
          </span>
          <span style={{ color: written === k ? INK.good : regs[k] !== 0 ? INK.text : INK.dim }}>{regText(regs[k], mode)}</span>
        </div>
      ))}
    </div>
  );
}

/** A window of memory as words, with the last access highlighted. */
export function MemoryTable({
  mem,
  start,
  words,
  highlight,
  labels,
  sp,
}: {
  mem: Uint8Array;
  start: number;
  words: number;
  highlight?: { address: number; kind: 'load' | 'store' } | null;
  /** Names for addresses, e.g. from the program's labels. */
  labels?: Map<number, string>;
  /** Mark the word the stack pointer points to. */
  sp?: number;
}) {
  const rows = Array.from({ length: words }, (_, i) => start + 4 * i).filter((a) => a >= 0 && a + 4 <= mem.length);
  return (
    <table className="font-mono text-xs" aria-label="Memory">
      <tbody>
        {rows.map((a) => {
          const v = load(mem, a, 4, true)!;
          const hit = highlight && highlight.address >= a && highlight.address < a + 4;
          return (
            <tr key={a} style={{ background: hit ? (highlight!.kind === 'store' ? 'rgba(251, 191, 36, 0.2)' : 'rgba(56, 189, 248, 0.18)') : undefined }}>
              <td className="pr-2 text-muted-foreground">0x{a.toString(16).padStart(4, '0')}</td>
              <td className="pr-2" style={{ color: v !== 0 ? INK.text : INK.dim }}>
                {v}
              </td>
              <td className="pr-2 text-muted-foreground">{labels?.get(a) ?? ''}</td>
              <td style={{ color: INK.selected }}>{sp === a ? '← sp' : ''}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Address → label name, for memory tables. */
export const labelsByAddress = (p: Program) => new Map([...p.labels.entries()].map(([name, a]) => [a, name]));

export const DATA_WINDOW = DATA_BASE;
export const STACK_WINDOW_TOP = STACK_TOP;

/** A 32-bit instruction word as coloured bits, one group per field, with field names beneath. */
export function EncodedWord({ word, compact = false }: { word: number; compact?: boolean }) {
  const d = decode(word);
  const fs: Field[] = d ? fields(word, d.def.format) : [{ name: 'imm', hi: 31, lo: 0, value: word >>> 0, label: 'not an instruction' }];
  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-1" aria-label={`Encoding of 0x${(word >>> 0).toString(16).padStart(8, '0')}`}>
      {fs.map((f, i) => {
        const width = f.hi - f.lo + 1;
        const bits = ((word >>> f.lo) & (width === 32 ? 0xffffffff : (1 << width) - 1)) >>> 0;
        const colour = d ? FIELD_COLOURS[f.name] : INK.fault;
        return (
          <div key={i} className="flex flex-col items-start">
            <span className="font-mono text-xs leading-tight tracking-tight" style={{ color: colour }}>
              {bits.toString(2).padStart(width, '0')}
            </span>
            {!compact && (
              <span className="text-[10px] leading-tight" style={{ color: colour }}>
                {f.label}
                {f.name === 'rd' || f.name === 'rs1' || f.name === 'rs2' ? ` = ${ABI_NAMES[f.value]}` : ''}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** The assembled program: address, machine word and source, with the next instruction highlighted. */
export function Listing({ program, pc, onSelect, selected, maxRows = 40 }: { program: Program; pc?: number; onSelect?: (address: number) => void; selected?: number | null; maxRows?: number }) {
  const rows = program.listing.slice(0, maxRows);
  return (
    <div className="overflow-x-auto">
      <table className="font-mono text-xs" aria-label="Assembled program">
        <tbody>
          {rows.map((e) => {
            const here = e.address === pc;
            return (
              <tr
                key={e.address}
                onClick={onSelect ? () => onSelect(e.address) : undefined}
                className={onSelect ? 'cursor-pointer' : undefined}
                style={{ background: here ? 'rgba(192, 132, 252, 0.22)' : selected === e.address ? 'rgba(56, 189, 248, 0.15)' : undefined }}
              >
                <td className="pr-2" style={{ color: here ? INK.machine : INK.dim }}>
                  {here ? '▶' : ''}
                </td>
                <td className="pr-2 text-muted-foreground">{e.address.toString(16).padStart(4, '0')}</td>
                <td className="pr-3" style={{ color: INK.text }}>
                  {(e.word >>> 0).toString(16).padStart(8, '0')}
                </td>
                <td className="whitespace-pre text-muted-foreground">{e.part && e.part[0] > 1 ? `  (part ${e.part[0]} of ${e.part[1]})` : e.source.replace(/\s+#.*$/, '')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {program.listing.length > maxRows && <p className="text-xs text-muted-foreground">… {program.listing.length - maxRows} more instructions</p>}
    </div>
  );
}

/** Assembly errors as a list, or null. */
export function AsmErrors({ program }: { program: Program }) {
  if (!program.errors.length) return null;
  return (
    <ul className="space-y-0.5 text-xs" style={{ color: INK.fault }} aria-live="polite">
      {program.errors.slice(0, 6).map((e, i) => (
        <li key={i}>
          Line {e.line}: {e.message[0].toUpperCase() + e.message.slice(1)}
          {/[.!?]$/.test(e.message) ? '' : '.'}
        </li>
      ))}
      {program.errors.length > 6 && <li>… and {program.errors.length - 6} more.</li>}
    </ul>
  );
}
