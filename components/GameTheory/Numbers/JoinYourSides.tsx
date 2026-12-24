'use client';

import React, { useEffect, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { hexPath, type HexCell } from '@/lib/game-theory/hex';
import { Board, Caption, Key, PixelSvg, plural } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useHexSolver } from '../shared/useHexSolver';

const empty = (n: number): HexCell[] => Array.from({ length: n * n }, () => 0);

/** Hex on a board small enough to solve completely while you play. */
export function JoinYourSides() {
  const [n, setN] = useState(4);
  const [board, setBoard] = useState<HexCell[]>(() => empty(4));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [you, setYou] = useState<1 | 2>(1);
  const [shown, setShown] = useState(false);
  const path = hexPath(n, board, 1) ?? hexPath(n, board, 2);
  const winner = path ? board[path[0]] : null;
  const wins = useHexSolver(winner ? null : { n, board, player: turn });
  const place = (i: number) => {
    if (board[i] || winner) return;
    setBoard(board.map((c, k) => (k === i ? turn : c)));
    setTurn((3 - turn) as 1 | 2);
  };
  // The computer moves once the position is solved.
  useEffect(() => {
    if (winner || turn === you || !wins) return;
    const free = board.flatMap((c, i) => (c === 0 ? [i] : []));
    const options = wins.length ? wins : free;
    const rng = makeRng(board.reduce<number>((s, c) => (3 * s + c) % 1000003, 11));
    const i = options[Math.floor(rng() * options.length)];
    const timer = setTimeout(() => {
      setBoard((b) => b.map((c, k) => (k === i ? turn : c)));
      setTurn(you);
    }, 350);
    return () => clearTimeout(timer);
  }, [wins, winner, turn, you, board]);
  const begin = (size: number, side: 1 | 2) => { setN(size); setBoard(empty(size)); setTurn(1); setYou(side); };
  const mine = turn === you && !winner;
  const started = board.some((c) => c !== 0);
  const colour = { 1: INK.you, 2: INK.other };

  return (
    <DemoFrame>
      <Board>
        <Caption>Blue starts and joins top to bottom; orange joins side to side. You are <span style={{ color: colour[you] }}>{you === 1 ? 'blue' : 'orange'}</span>. {mine ? 'Press a cell.' : winner ? '' : 'The computer is thinking.'}</Caption>
        <PixelSvg height={(w) => Math.min(330, (Math.min(w, 460) / (1.5 * n + 1)) * (1.5 * n + 1) * 0.66 + 20)} label={`Hex board, ${n} by ${n}.`}>
          {(w, h) => {
            const r = Math.min((w - 20) / (Math.sqrt(3) * (1.5 * n - 0.5) + 1), (h - 24) / (1.5 * n + 0.5));
            const step = Math.sqrt(3) * r;
            const left = (w - step * (1.5 * n - 0.5)) / 2;
            const centre = (i: number): [number, number] => [left + step * ((i % n) + 0.5 * Math.floor(i / n) + 0.5), 12 + r + 1.5 * r * Math.floor(i / n)];
            const corner = ([x, y]: [number, number], k: number) => `${x + r * Math.sin((k * Math.PI) / 3)},${y - r * Math.cos((k * Math.PI) / 3)}`;
            const edge = (cells: number[], corners: number[], c: string) => <path d={cells.map((i, k) => corners.map((v, j) => `${k === 0 && j === 0 ? 'M' : 'L'}${corner(centre(i), v)}`).join('')).join('')} fill="none" stroke={c} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />;
            const line = Array.from({ length: n }, (_, k) => k);
            return (
              <>
                {edge(line, [5, 0, 1], INK.you)}
                {edge(line.map((k) => n * (n - 1) + k), [4, 3, 2], INK.you)}
                {edge(line.map((k) => k * n), [5, 4, 3], INK.other)}
                {edge(line.map((k) => k * n + n - 1), [1, 2, 3], INK.other)}
                {board.map((c, i) => {
                  const p = centre(i);
                  const good = shown && mine && wins?.includes(i);
                  const free = c === 0 && mine;
                  return (
                    <g key={i} role={free ? 'button' : undefined} tabIndex={free ? 0 : undefined} aria-label={free ? `Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}` : undefined} onClick={() => { if (free) place(i); }} onKeyDown={(e) => { if (free && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); place(i); } }} style={{ cursor: free ? 'pointer' : 'default' }}>
                      <path d={`M${[0, 1, 2, 3, 4, 5].map((k) => corner(p, k)).join('L')}Z`} fill={good ? 'rgba(253, 224, 71, 0.35)' : INK.panel} stroke={INK.axis} />
                      {c !== 0 && <circle cx={p[0]} cy={p[1]} r={r * 0.62} fill={colour[c]} stroke={path?.includes(i) ? INK.text : 'none'} strokeWidth={4} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, 'blue: top to bottom'], [INK.other, 'orange: side to side'], ...(shown ? [[INK.solved, 'winning moves for you'] as const] : [])]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Board" value={n} onValueChange={(s) => begin(s, you)} options={[{ value: 3, label: '3 by 3' }, { value: 4, label: '4 by 4' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={winner !== null} onClick={() => begin(n, 1)}>New game, you start</ActionButton>
          <ActionButton onClick={() => begin(n, 2)}>New game, they start</ActionButton>
          <ToggleButton pressed={shown} onPressedChange={setShown}>Show winning moves</ToggleButton>
        </div>
        <DemoStat value={winner ? '–' : wins === null ? 'working' : turn === you ? wins.length : '–'} label="moves that win for you against anything" tone="amber" />
        <DemoCallout tone={winner ? (winner === you ? 'emerald' : 'rose') : undefined}>
          {winner
            ? winner === you ? 'You joined your sides and win.' : 'The computer joined its sides and wins.'
            : wins === null || turn !== you
              ? 'Working through every continuation.'
              : !started
                ? `You start, and ${plural(wins.length, 'opening')} of ${n * n} ${wins.length === 1 ? 'wins' : 'win'}. The first player can win on a board of any size: an extra stone never hurts in Hex, so a winning plan for the second player could be stolen by the first.`
                : wins.length ? `You can still win, with ${plural(wins.length, 'move')}.` : 'Against perfect play you are lost, although the computer may still have work to do.'}
        </DemoCallout>
        <DemoNote>Piet Hein invented Hex in 1942 and John Nash found it again in 1948. A full board always has exactly one winner. The stealing argument names no move: on the usual 11 by 11 board nobody has proved a winning opening. Every opening has been settled by computer only up to 9 by 9.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
