'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { peers, solveSudoku } from '@/lib/logic/puzzles';
import { SUDOKUS, cellsOf } from '@/lib/logic/sudokus';
import { Board, Caption, INK, Key, Presets, plural } from '../shared/kit';

const PEERS = Array.from({ length: 81 }, (_, c) => peers(c));
const spot = (c: number) => `row ${Math.floor(c / 9) + 1}, column ${(c % 9) + 1}`;
const digitsLeft = (g: readonly number[], c: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !PEERS[c].some((p) => g[p] === d));
const UNITS = Array.from({ length: 9 }, (_, i) => [
  { name: `row ${i + 1}`, cells: Array.from({ length: 9 }, (_, j) => 9 * i + j) },
  { name: `column ${i + 1}`, cells: Array.from({ length: 9 }, (_, j) => 9 * j + i) },
  { name: `the ${['top', 'middle', 'bottom'][Math.floor(i / 3)]} ${['first', 'second', 'third'][i % 3]} box`, cells: Array.from({ length: 9 }, (_, j) => 27 * Math.floor(i / 3) + 3 * (i % 3) + 9 * Math.floor(j / 3) + (j % 3)) },
]).flat();

/** One digit that the rules force from what is on the board, with the reason. */
function hint(g: readonly number[]): { cell: number; digit: number; why: string; because: number[] } | null {
  for (let c = 0; c < 81; c++) {
    if (g[c]) continue;
    const left = digitsLeft(g, c);
    if (left.length === 1) return { cell: c, digit: left[0], why: `Every other digit already appears in the same row, column or box as ${spot(c)}. Only ${left[0]} is left.`, because: PEERS[c].filter((p) => g[p]) };
  }
  for (const u of UNITS)
    for (let d = 1; d <= 9; d++) {
      if (u.cells.some((c) => g[c] === d)) continue;
      const room = u.cells.filter((c) => !g[c] && digitsLeft(g, c).includes(d));
      if (room.length === 1) return { cell: room[0], digit: d, why: `In ${u.name}, the digit ${d} has to go somewhere, and every other empty cell is blocked. So it goes in ${spot(room[0])}.`, because: u.cells.filter((c) => c !== room[0]) };
    }
  return null;
}

export function SudokuLogicDemo() {
  const [clues, setClues] = useState<number[]>(() => cellsOf(SUDOKUS.gentle.cells));
  const [mine, setMine] = useState<Record<number, number>>({});
  const [at, setAt] = useState(40);
  const [why, setWhy] = useState<ReturnType<typeof hint>>(null);
  const [x, setX] = useState(false);
  const g = useMemo(() => clues.map((d, c) => d || mine[c] || 0), [clues, mine]);
  const report = useMemo(() => solveSudoku(clues), [clues]);
  const given = clues.filter(Boolean).length;
  const bad = (c: number) => !!g[c] && PEERS[c].some((p) => g[p] === g[c]);
  const anyBad = g.some((_, c) => bad(c));
  const slips = report.status === 'one' ? Object.entries(mine).filter(([c, d]) => d && report.solution![+c] !== d).length : 0;
  const full = g.every(Boolean) && !anyBad;
  const load = (cells: number[]) => {
    setClues(cells);
    setMine({});
    setWhy(null);
    setX(false);
  };
  const put = (d: number) => {
    setWhy(null);
    if (clues[at]) return;
    setMine({ ...mine, [at]: d });
  };
  const turn = () => {
    // A clue becomes an ordinary cell, or the reader's digit becomes a clue.
    const next = [...clues];
    const { [at]: old, ...rest } = mine;
    if (clues[at]) next[at] = 0;
    else if (old) next[at] = old;
    else return;
    setClues(next);
    setMine(clues[at] ? mine : rest);
    setWhy(null);
  };
  const next = () => {
    const h = anyBad ? null : hint(g);
    setWhy(h);
    if (h) {
      setMine({ ...mine, [h.cell]: h.digit });
      setAt(h.cell);
    }
  };
  const move = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 9, ArrowUp: -9 }[e.key];
    if (d) setAt((at + d + 81) % 81);
    else if (/^[1-9]$/.test(e.key)) put(+e.key);
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0);
    else return;
    e.preventDefault();
  };
  const [one, two] = [report.solution, report.second];
  const noHint = !anyBad && !full && !hint(g);
  const differ = one && two ? one.filter((d, c) => d !== two[c]).length : 0;
  return (
    <DemoFrame>
      <Board>
        <Caption>Pick a cell and type a digit. Or let the rules speak: every forced digit comes with its reason.</Caption>
        <div className="mx-auto grid w-full max-w-[420px] grid-cols-9 focus-visible:outline-2 focus-visible:outline-yellow-300" role="group" aria-label="Sudoku. Arrow keys move, digits fill, delete clears." tabIndex={0} data-keyboard-scope onKeyDown={move} style={{ border: `2px solid ${INK.text}` }}>
          {g.map((d, c) => {
            const [r, k] = [Math.floor(c / 9), c % 9];
            const split = x && !d && one && two && one[c] !== two[c];
            const reason = why?.because.includes(c);
            return (
              <button key={c} type="button" tabIndex={-1} aria-label={`${spot(c)}: ${d || 'empty'}${clues[c] ? ', a clue' : ''}`} onClick={() => setAt(c)} className="flex aspect-square items-center justify-center font-mono text-lg font-semibold sm:text-xl"
                style={{ borderRight: `${k % 3 === 2 && k < 8 ? 2 : 1}px solid ${k % 3 === 2 && k < 8 ? INK.text : INK.faint}`, borderBottom: `${r % 3 === 2 && r < 8 ? 2 : 1}px solid ${r % 3 === 2 && r < 8 ? INK.text : INK.faint}`, background: c === why?.cell ? 'rgba(52,211,153,0.35)' : bad(c) ? 'rgba(251,113,133,0.35)' : c === at ? 'rgba(253,224,71,0.3)' : reason ? 'rgba(196,181,253,0.22)' : clues[c] ? 'rgba(148,163,184,0.2)' : undefined, color: clues[c] ? INK.text : INK.yes }}>
                {d || (split ? <span className="text-xs leading-tight sm:text-sm" style={{ color: INK.no }}>{one[c]}/{two[c]}</span> : '')}
              </button>
            );
          })}
        </div>
        <div className="mx-auto flex max-w-[420px] flex-wrap justify-center gap-1" role="group" aria-label="Digits">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <button key={d} type="button" className="h-10 min-w-9 rounded font-mono text-lg hover:bg-white/15" style={{ background: INK.panel }} onClick={() => put(d)} aria-label={`Write ${d}`}>{d}</button>)}
          <button type="button" className="h-10 rounded px-2 text-sm hover:bg-white/15" style={{ background: INK.panel }} onClick={() => put(0)}>clear</button>
        </div>
        <Key items={[['rgba(148,163,184,0.5)', 'clue (white)'], [INK.yes, 'filled in'], [INK.good, 'just forced'], [INK.violet, 'the reason'], [INK.bad, 'breaks a rule']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={full || anyBad || noHint || slips > 0} onClick={next}>{noHint ? 'Nothing simple is forced' : 'What is forced next?'}</ActionButton>
          <ActionButton disabled={!one || full} onClick={() => { setWhy(null); setMine(Object.fromEntries(one!.flatMap((d, c) => (clues[c] ? [] : [[c, d]])))); }}>Let the solver finish</ActionButton>
          <ActionButton disabled={!Object.keys(mine).length} onClick={() => { setMine({}); setWhy(null); }}>Only the clues</ActionButton>
          {slips > 0 && <ActionButton onClick={() => { setWhy(null); setMine(Object.fromEntries(Object.entries(mine).filter(([c, d]) => one![+c] === d))); }}>Take out what cannot be right</ActionButton>}
          <ActionButton disabled={!clues[at] && !mine[at]} onClick={turn}>{clues[at] ? 'Remove this clue' : 'Make this a clue'}</ActionButton>
          {two && <ToggleButton pressed={x} onPressedChange={setX}>Show two solutions at once</ToggleButton>}
        </div>
        <Presets label="Puzzles" items={[...Object.values(SUDOKUS).map((s) => [s.name] as const), ['An empty board']]} onPick={(n) => load(cellsOf(Object.values(SUDOKUS).find((s) => s.name === n)?.cells ?? '0'.repeat(81)))} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={given} label="clues" />
          <DemoStat value={`${report.forced.length} of ${81 - given}`} label="empty cells the solver fills without a guess" />
          <DemoStat value={report.decisions} label="guesses the solver makes" />
        </div>
        <DemoCallout tone={full || report.status === 'one' ? 'emerald' : report.status === 'none' ? 'rose' : undefined}>
          {why ? <>{why.why}</> : report.status === 'none' ? <>These clues contradict each other or lead to a dead end. The solver has proved that no solution exists.</> : report.status === 'many' ? <>This puzzle has more than one solution, so it is not a proper sudoku. Two of them differ in {plural(differ, 'cell')}.</> : report.status === 'one' ? (full ? <>Solved. The rules allow this board and no other.</> : slips ? <>These clues allow exactly one board, and {slips === 1 ? 'one of your digits is' : `${slips} of your digits are`} not on it. {anyBad ? '' : 'Nothing clashes yet, but sooner or later it will.'}</> : <>Exactly one solution. The solver proved it by finding one, then asking for a different one and failing.{noHint && !anyBad ? ' From here, no single rule forces a digit. You have to suppose something and see where it leads.' : ''}</>) : <>The solver gave up before it could tell.</>}
          {anyBad && report.status !== 'none' ? ' A red digit clashes with another one.' : ''}
        </DemoCallout>
        <DemoNote>The board is 729 switches, one for each digit in each cell. The rules are {plural(11988, 'clause')} about them, and each clue is one more. Gary McGuire, Bastian Tugemann and Gilles Civario showed by an exhaustive computer search in 2012 that a proper sudoku needs at least 17 clues.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
