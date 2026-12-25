'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { shuffledSudoku, sudokuClashes, sudokuPuzzle, sudokuSolutions } from '@/lib/combinatorics/latin';
import { below, makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, count, pressable, several } from '../shared/kit';

const CAP = 2000;
const START = (() => {
  const rng = makeRng(17);
  const p = sudokuPuzzle(shuffledSudoku(rng), 26, rng);
  // Two clues fewer than the puzzle needs, so there is something to count.
  let left = 2;
  return p.map((v) => (v && left > 0 && left-- ? 0 : v));
})();

/** A sudoku whose completions are counted again after every change. */
export function SudokuCounter() {
  const [cells, setCells] = useState<readonly number[]>(START);
  const [at, setAt] = useState(40);
  const [clues, setClues] = useState(28);
  const [shown, setShown] = useState(false);
  const rng = useRef(makeRng(23));
  const bad = useMemo(() => sudokuClashes(cells), [cells]);
  const { count: found, first, finished } = useMemo(() => sudokuSolutions(cells, CAP, 60_000), [cells]);
  const filled = cells.filter(Boolean).length;
  const set = (v: number, k = at) => setCells(cells.map((c, i) => (i === k ? v : c)));
  const onKey = (key: string, k: number): boolean => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[key];
    if (step !== undefined) {
      const to = k + step;
      if (to >= 0 && to < 81 && (Math.abs(step) === 9 || Math.floor(to / 9) === Math.floor(k / 9))) {
        setAt(to);
        document.getElementById(`sudoku-count-${to}`)?.focus();
      }
      return true;
    }
    if (/^[1-9]$/.test(key)) set(Number(key), k);
    else if (key === '0' || key === 'Backspace' || key === 'Delete') set(0, k);
    else return false;
    return true;
  };
  const many = found >= CAP;
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(w, 480)} label={`A sudoku with ${filled} cells filled. ${bad.size ? 'Two equal digits clash.' : many ? `At least ${CAP} ways to finish it.` : `${found} ways to finish it.`}`}>
        {(w, h) => {
          const cell = (Math.min(w, h) - 16) / 9;
          const [left, top] = [(w - 9 * cell) / 2, (h - 9 * cell) / 2];
          return (
            <>
              {cells.map((v, k) => {
                const [r, c] = [Math.floor(k / 9), k % 9];
                const [x, y] = [left + c * cell, top + r * cell];
                const near = !!cells[at] && v === cells[at];
                const ghost = shown && !v && first ? first[k] : 0;
                return (
                  <g key={k} id={`sudoku-count-${k}`} {...pressable(`Row ${r + 1}, column ${c + 1}: ${v || (ghost ? `empty, ${ghost} in a solution` : 'empty')}${bad.has(k) ? ', clashes' : ''}. Type a digit.`, () => setAt(k), { pressed: at === k, onKey: (key) => onKey(key, k) })}>
                    <rect x={x} y={y} width={cell} height={cell} fill={bad.has(k) ? INK.warnSoft : at === k ? INK.pointSoft : near ? INK.mainSoft : (Math.floor(r / 3) + Math.floor(c / 3)) % 2 ? INK.background : INK.panel} stroke={INK.grid} />
                    {(v || ghost) > 0 && <text x={x + cell / 2} y={y + cell / 2 + 1} fontSize={cell * 0.55} fontWeight={v ? 700 : 400} fontStyle={v ? undefined : 'italic'} fill={bad.has(k) ? INK.warn : v ? INK.text : INK.other} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{v || ghost}</text>}
                    {bad.has(k) && <line x1={x + 5} y1={y + cell - 5} x2={x + cell - 5} y2={y + 5} stroke={INK.warn} strokeWidth={1.5} style={{ pointerEvents: 'none' }} />}
                  </g>
                );
              })}
              {[0, 3, 6, 9].map((i) => (
                <g key={i} stroke={INK.exact} strokeWidth={2} style={{ pointerEvents: 'none' }}>
                  <line x1={left + i * cell} y1={top} x2={left + i * cell} y2={top + 9 * cell} />
                  <line x1={left} y1={top + i * cell} x2={left + 9 * cell} y2={top + i * cell} />
                </g>
              ))}
              <rect x={left + (at % 9) * cell + 1.5} y={top + Math.floor(at / 9) * cell + 1.5} width={cell - 3} height={cell - 3} fill="none" stroke={INK.point} strokeWidth={3} style={{ pointerEvents: 'none' }} />
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10" role="group" aria-label="Digit for the marked cell">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => <ActionButton key={v} onClick={() => set(v)} className="h-10 font-mono text-base">{v}</ActionButton>)}
          <ActionButton onClick={() => set(0)} className="h-10" aria-label="Empty the cell">Empty</ActionButton>
        </div>
        <LabeledSlider label="Clues in the next puzzle" min={24} max={40} value={clues} onValueChange={setClues} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setCells(sudokuPuzzle(shuffledSudoku(rng.current), clues, rng.current)); setShown(false); }}>New puzzle</ActionButton>
          <ActionButton disabled={!filled} onClick={() => { const full = cells.flatMap((v, i) => (v ? [i] : [])); const k = full[below(full.length, rng.current)]; setAt(k); set(0, k); }}>Take a digit away</ActionButton>
          <ActionButton disabled={!first} onClick={() => setShown(!shown)}>{shown ? 'Hide the solution' : 'Show a solution'}</ActionButton>
          <ActionButton onClick={() => { setCells(new Array(81).fill(0)); setShown(false); }}>Empty the grid</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={many ? `≥ ${count(CAP)}` : finished ? count(found) : `≥ ${count(found)}`} label="ways to finish the grid" tone={found === 1 && finished ? 'teal' : 'orange'} />
          <DemoStat value={filled} label="cells filled" tone="cyan" />
        </div>
        <DemoCallout>
          {bad.size
            ? 'Two equal digits share a row, a column or a box (crossed out), so there is no way to finish.'
            : !finished
              ? 'The count was stopped before it was complete, because this grid needs too much searching.'
              : found === 0
                ? 'Nothing clashes yet, but this grid can no longer be finished.'
                : filled === 81
                  ? 'The grid is complete.'
                  : found === 1
                    ? `Exactly one way: a proper puzzle with ${several(filled, 'digit')}. Take one away and see whether it survives.`
                    : many
                      ? filled === 0
                        ? 'The count stops at 2,000. An empty grid can be filled in 6,670,903,752,021,072,936,960 ways, by a clever sorting into cases rather than one by one.'
                        : `The count stops at ${count(CAP)}. With so few digits the grid is wide open.`
                      : `${count(found)} ways to finish, so this is not a proper puzzle yet. Fill in a digit and watch the number fall.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
