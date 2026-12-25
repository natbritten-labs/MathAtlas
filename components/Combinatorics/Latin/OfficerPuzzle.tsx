'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { OfficerSearch, officerFaults, orthogonalPair } from '@/lib/combinatorics/latin';
import { makeRng, shuffled } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, Stage, count, pressable, several, tint, useSimLoop } from '../shared/kit';

const LETTERS = 'ABCDEFGHIJ';
/** The officer in each cell for a stored solution. */
const solution = (n: number): number[] | null => {
  const pair = orthogonalPair(n);
  return pair && pair[0].flatMap((r, i) => r.map((v, j) => v * n + pair[1][i][j]));
};
const inOrder = (n: number) => Array.from({ length: n * n }, (_, i) => i);
/** For six: rows and columns in which only a few officers clash, found by the search below. */
const start = (n: number): number[] => {
  if (n === 10) return solution(10)!;
  const s = new OfficerSearch(n, inOrder(n), makeRng(3));
  if (n === 6) s.run(400_000);
  return n === 6 ? s.best : shuffled(n * n, makeRng(5));
};

/** Officers of n ranks from n regiments on a square, to be arranged with no rank or regiment twice in a line. */
export function OfficerPuzzle() {
  const [n, setN] = useState(6);
  const [board, setBoard] = useState<readonly number[]>(() => start(6));
  const [held, setHeld] = useState<number | null>(null);
  const [at, setAt] = useState<[number, number] | null>(null);
  const [searching, setSearching] = useState(false);
  const [swaps, setSwaps] = useState(0);
  const search = useRef<OfficerSearch | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const seed = useRef(20);
  const geometry = useRef({ left: 0, top: 0, cell: 1 });
  const grabbed = useRef({ from: -1, moved: false });
  const { total, cells } = useMemo(() => officerFaults(n, board), [n, board]);

  const put = (next: readonly number[]) => {
    setBoard(next);
    setSwaps(0);
    search.current = null;
    setSearching(false);
  };
  const swap = (a: number, b: number) => {
    const next = [...board];
    [next[a], next[b]] = [next[b], next[a]];
    put(next);
  };
  const tap = (c: number) => {
    if (held === null) setHeld(c);
    else {
      if (held !== c) swap(held, c);
      setHeld(null);
    }
  };
  useSimLoop(() => {
    const s = (search.current ??= new OfficerSearch(n, board, makeRng(seed.current++)));
    s.run(n === 6 ? 15_000 : 1500);
    setBoard([...s.best]);
    setSwaps(s.swaps);
    if (s.bestFaults === 0 || s.swaps > 20_000_000) setSearching(false);
  }, searching, box);
  const change = (v: number) => {
    setN(v);
    setHeld(null);
    put(start(v));
  };
  const cellAt = (x: number, y: number): number | null => {
    const { left, top, cell } = geometry.current;
    const [r, c] = [Math.floor((y - top) / cell), Math.floor((x - left) / cell)];
    return r >= 0 && c >= 0 && r < n && c < n ? r * n + c : null;
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<number>
          height={(w) => Math.min(w, 520)}
          label={`${n * n} officers on a square, with ${several(total, 'repeat')}.`}
          drag={{
            start: (x, y) => {
              const c = cellAt(x, y);
              if (c === null) return null;
              grabbed.current = { from: c, moved: false };
              return c;
            },
            move: (x, y, from) => {
              if (cellAt(x, y) !== from) grabbed.current.moved = true;
              if (grabbed.current.moved) setAt([x, y]);
            },
            end: (from) => {
              const to = at && cellAt(...at);
              setAt(null);
              if (!grabbed.current.moved) tap(from);
              else if (to !== null && to !== from) {
                swap(from, to);
                setHeld(null);
              }
            },
          }}
        >
          {(w, h) => {
            const cell = (Math.min(w, h) - 16) / n;
            const [left, top] = [(w - cell * n) / 2, (h - cell * n) / 2];
            geometry.current = { left, top, cell };
            const officer = (o: number, x: number, y: number, k: number) => (
              <g style={{ pointerEvents: 'none' }}>
                <rect x={x - k * 0.4} y={y - k * 0.4} width={k * 0.8} height={k * 0.8} rx={k * 0.14} fill={tint(Math.floor(o / n))} />
                <text x={x - k * 0.18} y={y} fontSize={k * (n > 9 ? 0.32 : 0.4)} fontWeight={800} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central">{LETTERS[Math.floor(o / n)]}</text>
                <text x={x + k * 0.17} y={y} fontSize={k * (n > 9 ? 0.32 : 0.4)} fontWeight={800} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central">{(o % n) + 1}</text>
              </g>
            );
            return (
              <>
                {board.map((o, c) => {
                  const [x, y] = [left + ((c % n) + 0.5) * cell, top + (Math.floor(c / n) + 0.5) * cell];
                  const bad = cells.has(c);
                  return (
                    <g key={c} {...pressable(`Row ${Math.floor(c / n) + 1}, column ${(c % n) + 1}: regiment ${LETTERS[Math.floor(o / n)]}, rank ${(o % n) + 1}${bad ? ', in a repeat' : ''}`, () => {}, { pressed: held === c, onKey: (k) => { if (k !== 'Enter' && k !== ' ') return false; tap(c); return true; } })} onClick={(e) => { if (e.detail === 0) tap(c); }}>
                      <rect x={x - cell / 2 + 1} y={y - cell / 2 + 1} width={cell - 2} height={cell - 2} rx={4} fill={bad ? INK.warnSoft : INK.panel} stroke={held === c ? INK.point : bad ? INK.warn : INK.grid} strokeWidth={held === c ? 3.5 : bad ? 2 : 1} strokeDasharray={bad && held !== c ? '5 3' : undefined} />
                      <g opacity={at && grabbed.current.from === c ? 0.3 : 1}>{officer(o, x, y, cell)}</g>
                    </g>
                  );
                })}
                {at && grabbed.current.from >= 0 && officer(board[grabbed.current.from], at[0], at[1], cell * 1.12)}
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.main}>letter and colour: regiment</Key>
          <Key colour={INK.exact}>number: rank</Key>
          <Key colour={INK.warn} dashed>in a repeat</Key>
        </Legend>
        <OptionGroup aria-label="Size" value={n} onValueChange={change} options={[3, 4, 5, 6, 10].map((v) => ({ value: v, label: `${v} × ${v}` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSearching(!searching)} disabled={total === 0}>{searching ? 'Stop the computer' : 'Let the computer try'}</ActionButton>
          <ActionButton onClick={() => { setHeld(null); put(shuffled(n * n, makeRng(seed.current++))); }}>Shuffle</ActionButton>
          {n !== 6 && <ActionButton onClick={() => { setHeld(null); put(solution(n)!); }}>Show a solution</ActionButton>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={total} label="repeats of a rank or regiment in a line" tone={total ? 'amber' : 'teal'} />
          <DemoStat value={swaps ? count(swaps) : '–'} label="swaps the computer has made" tone="cyan" />
        </div>
        <DemoCallout>
          {total === 0
            ? n === 10
              ? 'Ten ranks, ten regiments, and no repeat anywhere. Euler believed that this could not be done. The first example was found in 1959, and this one was made in the same way.'
              : `Solved: each row and column has every rank and every regiment once. The ranks alone form a Latin square and so do the regiments, and laid on each other they show all ${n * n} pairs.`
            : n === 6
              ? swaps > 200_000
                ? `${count(swaps)} swaps, and the best so far still has ${several(total, 'repeat')}. It will never reach zero. There is no solution for six, as Gaston Tarry proved in 1901 by going through all the cases.`
                : `Euler’s thirty-six officers. This arrangement has ${total <= 6 ? 'only ' : ''}${several(total, 'repeat')}. Drag officers to swap them, and see how each repair does damage somewhere else.`
              : n === 10 && swaps > 200_000
                ? `Solutions exist, but swapping at random is a poor way to find them among so many arrangements. The first ones needed an idea.`
                : `Drag one officer onto another to swap them. ${several(total, 'repeat')} to remove.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
