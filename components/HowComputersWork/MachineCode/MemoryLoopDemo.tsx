'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { WordField } from '@/components/TheoryOfComputation/shared/CodeField';
import { DATA_BASE } from '@/lib/computers/assembler';
import { load, type StepRecord } from '@/lib/computers/cpu';
import { BUBBLE_SORT, SUM_ARRAY } from '@/lib/computers/programs';
import { disassemble } from '@/lib/computers/riscv-isa';
import { Listing, MemoryTable, labelsByAddress, useMachine } from '../shared/machine';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * Loops, branches and memory: sum an array or bubble-sort one, with the words in memory shown as
 * the program loads and stores them. The reader can change the array; the program is rebuilt
 * from the preset with the new values and length.
 */

type Which = 'sum' | 'sort';

const MAX_VALUES = 12;

/** Parse a comma- or space-separated list of 2 to 12 integers that fit in 32 bits. */
function parseValues(text: string): { values: number[] | null; error: string | null } {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length < 2) return { values: null, error: 'give at least two whole numbers, separated by commas' };
  if (parts.length > MAX_VALUES) return { values: null, error: `keep the array to ${MAX_VALUES} numbers` };
  const values: number[] = [];
  for (const p of parts) {
    if (!/^-?\d{1,10}$/.test(p)) return { values: null, error: `“${p}” is not a whole number` };
    const v = Number(p);
    if (v < -2147483648 || v > 2147483647) return { values: null, error: `${p} does not fit in a 32-bit word` };
    values.push(v);
  }
  return { values, error: null };
}

/** The preset program with its array (and the length it loops over) replaced. */
function programFor(which: Which, values: readonly number[]): string {
  const list = values.join(', ');
  if (which === 'sum') return SUM_ARRAY.source.replace(/\.word [^\n]*/, `.word ${list}`).replace(/li\s+t1,\s*8(\s+# count)/, `li   t1, ${values.length}$1`);
  return BUBBLE_SORT.source.replace(/\.word [^\n]*/, `.word ${list}`).replace(/li\s+t0,\s*9(\s+# passes left)/, `li   t0, ${values.length - 1}$1`);
}

const DEFAULT: Record<Which, string> = { sum: '3, 1, 4, 1, 5, 9, 2, 6', sort: '9, 4, 7, 1, 8, 2, 6, 3, 10, 5' };

interface Counts {
  loads: number;
  stores: number;
  taken: number;
  notTaken: number;
  lastMem: StepRecord | null;
}

const zero = (): Counts => ({ loads: 0, stores: 0, taken: 0, notTaken: 0, lastMem: null });

export function MemoryLoopDemo() {
  const [which, setWhich] = useState<Which>('sort');
  const [text, setText] = useState(DEFAULT.sort);
  const parsed = useMemo(() => parseValues(text), [text]);
  const [values, setValues] = useState<number[]>(parseValues(DEFAULT.sort).values!);
  if (parsed.values && parsed.values.join(',') !== values.join(',')) setValues(parsed.values);
  const source = useMemo(() => programFor(which, values), [which, values]);
  const ref = useRef<HTMLDivElement>(null);
  const counts = useRef<Counts>(zero());
  const countedFor = useRef(source);
  if (countedFor.current !== source) {
    countedFor.current = source;
    counts.current = zero();
  }
  const m = useMachine(source, ref, (r) => {
    const c = counts.current;
    if (r.memAddress !== null && !r.error) {
      if (r.store) c.stores++;
      else c.loads++;
      c.lastMem = r;
    }
    if (r.taken === true) c.taken++;
    if (r.taken === false) c.notTaken++;
  });
  const { machine, program } = m;
  const c = counts.current;
  const reset = () => {
    counts.current = zero();
    m.reset();
  };

  const stepToMemory = () => {
    const before = counts.current.loads + counts.current.stores;
    for (let k = 0; k < 2000 && !machine.halted; k++) {
      m.step();
      if (counts.current.loads + counts.current.stores > before) break;
    }
  };

  const n = values.length;
  const now = Array.from({ length: n }, (_, i) => load(machine.mem, DATA_BASE + 4 * i, 4, true)!);
  const mem = c.lastMem;
  const idx = mem && mem.memAddress !== null ? (mem.memAddress - DATA_BASE) / 4 : null;

  let callout: React.ReactNode;
  if (machine.halted && !machine.error)
    callout =
      which === 'sum' ? (
        <>
          Done: a0 = <strong>{num(machine.regs[10])}</strong>, the sum of all {n} words, after {c.loads} loads, one per word, and {c.taken} taken branches back to the top of the loop.
          Each lw read the address in t0 and the loop added 4 to t0, because each word is 4 bytes.
        </>
      ) : (
        <>
          Sorted: {now.map(num).join(', ')}. That took {c.loads} loads, {c.stores} stores (two per swap, so {c.stores / 2} swaps) and {machine.steps} instructions. Bubble sort compares
          every neighbouring pair on each pass, so its work grows with the square of the array’s length.
        </>
      );
  else if (mem && idx !== null)
    callout = (
      <>
        <span className="font-mono">{disassemble(mem.word)}</span> {mem.store ? 'stored' : 'loaded'} {mem.store ? mem.store.value : mem.memValue} {mem.store ? 'to' : 'from'}{' '}
        0x{mem.memAddress!.toString(16)}, which is element {idx} of the array: the base address 0x{DATA_BASE.toString(16)} plus {idx} × 4 bytes. The base and offset are added by
        the ALU, as for every load and store. {c.loads} loads and {c.stores} stores so far.
      </>
    );
  else
    callout = (
      <>
        The array sits in memory from 0x{DATA_BASE.toString(16)}, one 32-bit word every 4 bytes. Registers cannot be indexed by a variable, but memory addresses can be computed,
        which is why arrays live in memory. Step until the first lw.
      </>
    );

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>
            Program
          </p>
          <Listing program={program} pc={machine.halted ? undefined : machine.pc} maxRows={30} />
        </div>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>
            Memory from 0x{DATA_BASE.toString(16)} (sky blue: last load, amber: last store)
          </p>
          <MemoryTable mem={machine.mem} start={DATA_BASE} words={n} highlight={mem && mem.memAddress !== null ? { address: mem.memAddress, kind: mem.store ? 'store' : 'load' } : null} labels={labelsByAddress(program)} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Program"
          value={which}
          onValueChange={(w) => {
            setWhich(w);
            setText(DEFAULT[w]);
            setValues(parseValues(DEFAULT[w]).values!);
          }}
          options={[
            { value: 'sum', label: 'Sum an array' },
            { value: 'sort', label: 'Bubble sort' },
          ]}
        />
        <WordField label="The array (2 to 12 whole numbers)" value={text} onChange={setText} error={parsed.error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={m.step} disabled={machine.halted || m.running}>
            Step
          </ActionButton>
          <ActionButton onClick={stepToMemory} disabled={machine.halted || m.running}>
            Step to the next memory access
          </ActionButton>
          {m.running ? <ActionButton onClick={m.stop}>Stop</ActionButton> : <ActionButton onClick={m.run} disabled={machine.halted}>Run to the end</ActionButton>}
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={c.loads} label="loads" />
          <DemoStat value={c.stores} label="stores" />
          <DemoStat value={c.taken} label="branches taken" />
          <DemoStat value={c.notTaken} label="not taken" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Change the array and the program is rebuilt with the new values and length. Loops are branches that jump backwards; the loop ends when its branch is not taken.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
