'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { binary, hex, inclusionExclusion, OP_SYMBOL, applyOp, type BinaryOp } from '@/lib/set-theory/algebra';
import { complement, formatSet, fullMask, has, size } from '@/lib/set-theory/finite';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { INK, SETS } from '../shared/canvas';

/**
 * Demo 3, "Sets as bit strings". A universe of 8 or 16 elements; A, B (and optionally C) are rows of
 * bits the reader toggles. The chosen operation is computed bitwise (OR, AND, AND NOT, XOR) and shown
 * as bits, as a binary number with its decimal and hexadecimal values, and as a set. Element 0 is the
 * rightmost bit, as in a binary number, so the bit string and the number agree. Below, the counts
 * check inclusion–exclusion live.
 */

const OPS: { value: BinaryOp; word: string }[] = [
  { value: 'union', word: 'OR' },
  { value: 'inter', word: 'AND' },
  { value: 'minus', word: 'AND NOT' },
  { value: 'xor', word: 'XOR' },
];

const DEFAULTS = [0b10110100, 0b01110010, 0b00011101];

type Row = { name: string; colour: string; mask: number; onToggle?: (i: number) => void };

function BitRow({ row, n }: { row: Row; n: number }) {
  const order = Array.from({ length: n }, (_, t) => n - 1 - t);
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 shrink-0 text-right font-mono text-xs" style={{ color: row.colour }}>
        {row.name}
      </div>
      <div className="flex gap-0.5">
        {order.map((i) => {
          const on = has(row.mask, i);
          const style = {
            background: on ? row.colour : 'rgba(30, 41, 59, 0.9)',
            color: on ? '#0b1020' : INK.muted,
            borderColor: on ? row.colour : 'rgba(148, 163, 184, 0.25)',
          };
          const cls = 'flex h-8 w-6 shrink-0 items-center justify-center rounded border font-mono text-sm';
          return row.onToggle ? (
            <button
              key={i}
              type="button"
              aria-pressed={on}
              aria-label={`${row.name}: element ${i} ${on ? 'in' : 'not in'} the set`}
              onClick={() => row.onToggle?.(i)}
              className={`${cls} transition-colors`}
              style={style}
            >
              {on ? 1 : 0}
            </button>
          ) : (
            <div key={i} className={cls} style={style} aria-hidden>
              {on ? 1 : 0}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BitStrings() {
  const [n, setN] = useState<8 | 16>(8);
  const [masks, setMasks] = useState<number[]>(DEFAULTS);
  const [op, setOp] = useState<BinaryOp>('inter');
  const [showComplements, setShowComplements] = useState(false);
  const [three, setThree] = useState(false);

  const full = fullMask(n);
  const [A, B, C] = masks.map((m) => m & full);
  const toggle = (j: number) => (i: number) => setMasks((ms) => ms.map((m, t) => (t === j ? m ^ (1 << i) : m)));
  const result = applyOp(op, A, B);
  const word = OPS.find((o) => o.value === op)?.word ?? '';

  const ie = useMemo(() => inclusionExclusion(three ? [A, B, C] : [A, B]), [A, B, C, three]);
  const unionAll = three ? A | B | C : A | B;

  const randomise = () => {
    const rng = seededRng(freshSeed());
    setMasks([0, 1, 2].map(() => randomInt(rng, 1 << 16)));
  };

  const rows: Row[] = [
    { name: 'A', colour: SETS[0], mask: A, onToggle: toggle(0) },
    { name: 'B', colour: SETS[1], mask: B, onToggle: toggle(1) },
  ];
  if (three) rows.push({ name: 'C', colour: SETS[2], mask: C, onToggle: toggle(2) });
  const resultRow: Row = { name: `A ${word} B`, colour: INK.result, mask: result };
  const extra: Row[] = showComplements
    ? [
        { name: 'NOT A', colour: INK.a, mask: complement(A, n) },
        { name: 'NOT B', colour: INK.b, mask: complement(B, n) },
      ]
    : [];

  const lineFor = (name: string, mask: number) => `${name.padEnd(11)}= ${binary(mask, n)}  ${String(mask).padStart(n === 8 ? 3 : 5)}  ${hex(mask, n)}`;
  const inCount = Array.from({ length: n }, (_, i) => (has(A, i) ? 1 : 0) + (has(B, i) ? 1 : 0) + (three && has(C, i) ? 1 : 0));
  const names = ['A', 'B', 'C'];
  const termText = (indices: number[]) => `|${indices.map((j) => names[j]).join(' ∩ ')}|`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <div className="overflow-x-auto pb-1">
          <div className="inline-block min-w-max space-y-1.5">
            <div className="flex items-center gap-2" aria-hidden>
              <div className="w-20 shrink-0 text-right text-[10px] text-slate-400">element</div>
              <div className="flex gap-0.5">
                {Array.from({ length: n }, (_, t) => n - 1 - t).map((i) => (
                  <div key={i} className="w-6 shrink-0 text-center font-mono text-[10px] text-slate-400">
                    {i}
                  </div>
                ))}
              </div>
            </div>
            {rows.map((row) => (
              <BitRow key={row.name} row={row} n={n} />
            ))}
            <div className="ml-[5.5rem] border-t border-slate-600" style={{ width: `${n * 1.625}rem` }} />
            <BitRow row={resultRow} n={n} />
            {extra.map((row) => (
              <BitRow key={row.name} row={row} n={n} />
            ))}
            <div className="flex items-center gap-2 pt-1" aria-label="How many of the sets contain each element">
              <div className="w-20 shrink-0 text-right text-[10px] text-slate-400">in how many</div>
              <div className="flex gap-0.5">
                {Array.from({ length: n }, (_, t) => n - 1 - t).map((i) => (
                  <div
                    key={i}
                    className="w-6 shrink-0 text-center font-mono text-xs"
                    style={{ color: inCount[i] === 0 ? INK.muted : inCount[i] === 1 ? INK.good : INK.missed }}
                  >
                    {inCount[i]}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <pre className="overflow-x-auto rounded-md border border-slate-700 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-200" aria-label="The operation written as binary numbers">
          {[
            lineFor('A', A),
            lineFor('B', B),
            ...(three ? [lineFor('C', C)] : []),
            lineFor(`A ${word} B`, result),
            ...(showComplements ? [lineFor('NOT A', complement(A, n)), lineFor('NOT B', complement(B, n))] : []),
          ].join('\n')}
        </pre>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Operation"
            options={OPS.map((o) => ({ value: o.value, label: `${o.word} · ${OP_SYMBOL[o.value]}` }))}
            value={op}
            onValueChange={(v) => setOp(v as BinaryOp)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Size of the universe"
            options={[
              { value: 8, label: '8 elements' },
              { value: 16, label: '16 elements' },
            ]}
            value={n}
            onValueChange={(v) => setN(v as 8 | 16)}
          />
          <ToggleButton pressed={showComplements} onPressedChange={setShowComplements}>
            Complements (NOT)
          </ToggleButton>
          <ToggleButton pressed={three} onPressedChange={setThree}>
            Three sets
          </ToggleButton>
          <ActionButton onClick={randomise}>Random sets</ActionButton>
          <ActionButton onClick={() => setMasks([0, 0, 0])}>Clear</ActionButton>
          <ActionButton onClick={() => setMasks(DEFAULTS)}>Reset</ActionButton>
        </div>
        <DemoCallout>
          A {OP_SYMBOL[op]} B = {formatSet(result)}: {size(result)} {size(result) === 1 ? 'element' : 'elements'}, stored as the number {result} ({hex(result, n)}).
          {showComplements ? ` In a universe of ${n}, A′ = ${formatSet(complement(A, n))}: switch between 8 and 16 elements and the complement changes, though A does not.` : ''}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(size(A))} label="|A| (bits set in A)" tone="cyan" />
          <DemoStat value={String(size(B))} label="|B|" tone="amber" />
          {three ? <DemoStat value={String(size(C))} label="|C|" tone="fuchsia" /> : <DemoStat value={String(size(A & B))} label="|A ∩ B|" />}
          <DemoStat value={String(size(unionAll))} label={three ? '|A ∪ B ∪ C|' : '|A ∪ B|'} />
        </div>
        <DemoCallout tone="emerald">
          Counting with bits: {three ? '|A ∪ B ∪ C|' : '|A ∪ B|'} ={' '}
          {ie.terms.map((t, i) => `${i === 0 ? '' : t.sign > 0 ? ' + ' : ' − '}${termText(t.indices)}`).join('')} ={' '}
          {ie.terms.map((t, i) => `${i === 0 ? '' : t.sign > 0 ? ' + ' : ' − '}${t.size}`).join('')} = {ie.total}, and counting the union’s bits directly gives{' '}
          {size(unionAll)}.{' '}
          {three
            ? 'An element in all three sets is added three times, taken away three times and added back once.'
            : 'Adding |A| and |B| counts every element of A ∩ B twice (the orange 2s), so it is taken away once.'}
        </DemoCallout>
        <DemoNote>
          Tap a bit to put an element in or take it out. As in a binary number, element 0 is the rightmost bit, so the bit string, the decimal number and the
          hexadecimal number all describe the same set. Union is OR, intersection AND, difference AND NOT, symmetric difference XOR and complement NOT, one bit
          at a time. The bottom row counts how many of the sets hold each element.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
