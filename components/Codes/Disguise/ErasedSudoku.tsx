'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { candidates, completions, peelSudoku } from '@/lib/codes/puzzles';
import { makeRng, sample } from '@/lib/codes/random';
import { Board, Caption, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const ALL = completions(new Array<number>(16).fill(0));
const START = 100;
const differ = (a: readonly number[], b: readonly number[]) => a.flatMap((v, i) => (v !== b[i] ? [i] : []));

/** A 4 × 4 sudoku is an erasure code: the rules are the checks, and solving is decoding. */
export function ErasedSudoku() {
  const [which, setWhich] = useState(START);
  const [erased, setErased] = useState<ReadonlySet<number>>(new Set([0, 1, 4, 6, 7, 9, 10, 12, 15]));
  const [solve, setSolve] = useState(false);
  const [seed, setSeed] = useState(1);
  const full = ALL[which];
  const grid = useMemo(() => full.map((v, i) => (erased.has(i) ? 0 : v)), [erased, full]);
  const answers = useMemo(() => completions(grid).length, [grid]);
  const { grid: filled, order } = useMemo(() => peelSudoku(grid), [grid]);
  const stuck = 16 - erased.size + order.length < 16;
  const toggle = (i: number) => {
    setErased((s) => { const n = new Set(s); if (!n.delete(i)) n.add(i); return n; });
    setSolve(false);
  };
  const show = (cells: Iterable<number>) => {
    setErased(new Set(cells));
    setSolve(false);
  };
  const four = () => {
    // The first set of four clues, in a random order of trying, that leaves one answer.
    const rng = makeRng(seed * 13);
    setSeed(seed + 1);
    for (let tries = 0; tries < 5000; tries++) {
      const keep = new Set(sample(16, 4, rng));
      if (completions(full.map((v, i) => (keep.has(i) ? v : 0)), 2).length === 1) {
        show(Array.from({ length: 16 }, (_, i) => i).filter((i) => !keep.has(i)));
        return;
      }
    }
  };
  const twin = () => {
    const near = ALL.map((g) => differ(g, full)).filter((x) => x.length === 4);
    if (near.length) show(near[seed % near.length]);
    setSeed(seed + 1);
  };

  return (
    <DemoFrame>
      <Board>
        <Caption>Every row, column and outlined box holds 1, 2, 3 and 4. Press a cell to erase it or restore it.</Caption>
        <div className="mx-auto grid w-full max-w-72 grid-cols-4" role="group" aria-label="Sudoku grid">
          {grid.map((v, i) => {
            const got = solve ? filled[i] : v;
            const line = (on: boolean) => `${on ? 3 : 1}px solid ${on ? INK.axis : INK.faint}`;
            return (
              <button key={i} type="button" onClick={() => toggle(i)} aria-label={`Row ${(i >> 2) + 1}, column ${(i & 3) + 1}: ${v ? `${v}. Press to erase` : `${got ? `worked out as ${got}` : 'erased'}. Press to restore`}`}
                className="relative flex aspect-square items-center justify-center text-2xl font-semibold focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ color: v ? INK.data : INK.fixed, background: v ? INK.panel : 'rgba(167,139,250,0.16)', borderTop: line(i < 4 || (i >> 2) === 2), borderLeft: line((i & 3) === 0 || (i & 3) === 2), borderRight: (i & 3) === 3 ? line(true) : undefined, borderBottom: i > 11 ? line(true) : undefined }}>
                {got || <span className="text-xs font-normal" style={{ color: INK.erased }}>{candidates(solve ? filled : grid, i).join(' ')}</span>}
                {solve && !v && got > 0 && <span className="absolute right-1 top-0.5 text-[11px] font-normal" style={{ color: INK.dim }}>{order.indexOf(i) + 1}</span>}
              </button>
            );
          })}
        </div>
        <Key items={[[INK.data, 'received'], [INK.erased, 'erased: digits its neighbours still allow'], [INK.fixed, 'worked out, with its place in the order']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={erased.size === 0} onClick={() => setSolve((s) => !s)}>{solve ? 'Hide the working' : 'Fill every cell that has one choice'}</ActionButton>
          <ActionButton onClick={four}>Leave only four clues</ActionButton>
          <ActionButton onClick={twin}>Erase four that matter</ActionButton>
          <ActionButton onClick={() => { setWhich((w) => (w * 5 + 41) % ALL.length); setSolve(false); }}>Another grid</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${erased.size} of 16`} label="cells erased" />
          <DemoStat value={answers} label={answers === 1 ? 'grid fits what is left' : 'grids fit what is left'} tone={answers === 1 ? 'emerald' : 'rose'} />
          <DemoStat value={order.length} label="cells that one-choice filling recovers" tone="emerald" />
        </div>
        <DemoCallout tone={erased.size === 0 ? undefined : answers === 1 ? 'emerald' : 'rose'}>
          {erased.size === 0
            ? `This is one of the ${ALL.length} codewords. Erase some cells.`
            : answers > 1
              ? `${answers} complete grids agree with what is left, so nobody can say which was sent. ${erased.size === 4 ? 'Swapping two digits around a rectangle turns one grid into another, and these four cells are such a rectangle.' : 'Too much has been erased, or the wrong cells.'}`
              : stuck
                ? `Only one grid fits, but filling cells with a single choice stops after ${order.length}. Finding the rest takes more thought.`
                : `Only one grid fits. ${erased.size <= 3 ? 'Any three erasures can always be repaired, because two different grids differ in at least four cells.' : `Each filled cell narrows the choices of others until all ${plural(erased.size, 'missing digit')} are found.`}`}
        </DemoCallout>
        <DemoNote>Both numbers come from listing every grid that fits. There are 288 grids out of 4¹⁶, about four billion, ways to fill sixteen cells, so this is a code that carries just over eight bits in 32.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
