'use client';

import React, { useRef, useState } from 'react';
import { seeded } from '@/lib/group-theory/perm';
import { isSolved, mix, neighbours, parity, slide, solvedBoard, swapTiles, type Board } from '@/lib/group-theory/shuffles';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, OptionGroup, alpha, blend, count, ease, mark, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { useHelper } from '../shared/useHelper';

const SIDES = [{ value: '4', label: 'Fifteen tiles' }, { value: '3', label: 'Eight tiles' }];
type Note = null | { kind: 'solving' | 'solved'; moves: number; shortest: boolean } | { kind: 'impossible' } | { kind: 'gave up' };

/** The sliding-tile puzzle, with the two quantities that decide whether it can be solved. */
export function SlidingTiles() {
  const [board, setBoard] = useState<Board>(() => swapTiles(solvedBoard(4), 13, 14));
  const [note, setNote] = useState<Note>(null);
  const [thinking, setThinking] = useState(false);
  const ask = useHelper();
  const now = useRef(board);
  now.current = board;
  const [moves, setMoves] = useState(0);
  const [lifted, setLifted] = useState(true);
  const seed = useRef(7);
  const queue = useRef<Board[]>([]);
  const seen = useRef<{ board: Board; t: number }>({ board, t: 1 });
  const still = useStill();
  const n = board.side;
  const { arrangement, gapSteps, solvable } = parity(board);
  const done = isSolved(board);

  const show = (b: Board) => {
    seen.current = { board, t: still ? 1 : 0 };
    setBoard(b);
  };
  const stop = () => {
    queue.current = [];
    setNote(null);
  };
  const press = (cell: number) => {
    const steps = slide(board, cell);
    if (!steps.length) return;
    stop();
    setLifted(false);
    setMoves((m) => m + steps.length);
    show(steps.at(-1)!);
  };
  const place = (b: Board) => {
    stop();
    setMoves(0);
    show(b);
  };
  const solve = async () => {
    stop();
    setThinking(true);
    const r = await ask('tiles', board);
    setThinking(false);
    if (now.current !== board) return;
    if (r.path === null) return setNote({ kind: r.gaveUp ? 'gave up' : 'impossible' });
    const out: Board[] = [];
    let b = board;
    for (const cell of r.path) out.push((b = slide(b, cell)[0]));
    queue.current = still ? [] : out;
    setNote({ kind: still ? 'solved' : 'solving', moves: out.length, shortest: r.shortest });
    setMoves(0);
    if (still && out.length) show(b);
  };
  const cells = (b: Board) => {
    const at = new Array<number>(n * n);
    b.tiles.forEach((t, c) => (at[t] = c));
    return at;
  };

  return (
    <DemoFrame>
      <Space
        still
        height={400}
        label={`A ${n} by ${n} board of sliding tiles. Tap a tile in line with the gap, or use the arrow keys. Rows: ${Array.from({ length: n }, (_, r) => board.tiles.slice(r * n, r * n + n).map((t) => t || 'gap').join(' ')).join('; ')}.`}
        frame={(dt) => {
          const s = seen.current;
          if (s.t < 1) {
            s.t = Math.min(1, s.t + dt / 0.16);
            return true;
          }
          const next = queue.current.shift();
          if (!next) return false;
          show(next);
          if (!queue.current.length) setNote((v) => (v?.kind === 'solving' ? { ...v, kind: 'solved' } : v));
          return true;
        }}
        draw={(ctx, { width: w, height: h }) => {
          const size = Math.min(w, h) - 28;
          const [x0, y0, u] = [(w - size) / 2, (h - size) / 2, size / n];
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.roundRect(x0 - 8, y0 - 8, size + 16, size + 16, 14);
          ctx.fill();
          const [from, to] = [cells(seen.current.board.side === n ? seen.current.board : board), cells(board)];
          const t = ease(seen.current.t);
          for (let tile = 1; tile < n * n; tile++) {
            const lerp = (f: (c: number) => number) => f(from[tile]) + (f(to[tile]) - f(from[tile])) * t;
            const [x, y] = [x0 + lerp((c) => c % n) * u, y0 + lerp((c) => Math.floor(c / n)) * u];
            const home = to[tile] === tile - 1;
            const row = Math.floor((tile - 1) / n);
            const base = blend(row % 2 ? INK.a : INK.chosen, row > 1 ? INK.result : '#e2e8f0', 0.18 * row);
            const g = ctx.createLinearGradient(x, y, x, y + u);
            g.addColorStop(0, blend(base, '#ffffff', 0.18));
            g.addColorStop(1, blend(base, '#0f172a', 0.22));
            ctx.fillStyle = g;
            ctx.globalAlpha = home ? 1 : 0.8;
            ctx.beginPath();
            ctx.roundRect(x + 3, y + 3, u - 6, u - 6, 9);
            ctx.fill();
            ctx.globalAlpha = 1;
            if (home) {
              ctx.strokeStyle = alpha(INK.home, 0.75);
              ctx.lineWidth = 2;
              ctx.stroke();
            }
            mark(ctx, String(tile), x + u / 2, y + u / 2 + 1, u * 0.38);
          }
        }}
        onTap={(x, y, { width: w, height: h }) => {
          const size = Math.min(w, h) - 28;
          const [c, r] = [Math.floor((x - (w - size) / 2) / (size / n)), Math.floor((y - (h - size) / 2) / (size / n))];
          if (c >= 0 && c < n && r >= 0 && r < n) press(r * n + c);
        }}
        onKey={(k) => {
          const gap = board.tiles.indexOf(0);
          const to = k === 'ArrowUp' ? gap + n : k === 'ArrowDown' ? gap - n : k === 'ArrowLeft' ? gap + 1 : k === 'ArrowRight' ? gap - 1 : -1;
          if (!k.startsWith('Arrow')) return false;
          if (neighbours(n, gap).includes(to)) press(to);
          return true;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Size" options={SIDES} value={String(n)} onValueChange={(v) => {
          place(solvedBoard(Number(v)));
          setLifted(false);
        }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            place(mix(solvedBoard(n), 400, seeded(seed.current++)));
            setLifted(false);
          }}>Mix by sliding</ActionButton>
          <ActionButton onClick={() => {
            const [i, j] = board.tiles.map((t, c) => (t ? c : -1)).filter((c) => c >= 0).slice(-2);
            place(swapTiles(board, i, j));
            setLifted(true);
          }}>Lift two tiles and swap them</ActionButton>
          <ActionButton onClick={solve} disabled={done || thinking || note?.kind === 'solving'}>{thinking ? 'Searching…' : 'Solve it'}</ActionButton>
          <ActionButton onClick={() => {
            place(solvedBoard(n));
            setLifted(false);
          }} disabled={done}>Put in order</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center text-sm">
          {[['Tiles and gap, as a permutation', arrangement === 1], ['Steps from the gap to its corner', gapSteps % 2 === 0]].map(([what, even], i) => (
            <div key={i} className={`rounded-md border p-2 ${even ? 'border-sky-500/60 bg-sky-500/10' : 'border-amber-500/60 bg-amber-500/10'}`}>
              <div className="text-xs text-muted-foreground">{what}</div>
              <div className="text-lg font-semibold">{even ? 'even' : 'odd'}</div>
            </div>
          ))}
        </div>
        <DemoCallout>
          {note?.kind === 'impossible' ? (
            <>No solution exists, so there was nothing to search for. One reading is even and the other is odd, and in the finished puzzle both are even.</>
          ) : note?.kind === 'gave up' ? (
            <>A solution exists, but the search ran out of room before finding one. Slide a few tiles and ask again.</>
          ) : note ? (
            <>{note.kind === 'solving' ? 'Solving' : 'Solved'} in {several(note.moves, 'slide')}. {note.shortest ? 'No shorter solution exists.' : 'The search takes the first good route it meets, so a shorter one may exist.'}</>
          ) : done ? (
            <>In order. Both readings are even.</>
          ) : solvable ? (
            <>The two readings agree, so this can be solved. {moves > 0 && <>You have made {several(moves, 'slide')}, and each one changed both readings together.</>}</>
          ) : (
            <>The readings disagree. {lifted ? <>Two tiles have changed places by hand. </> : null}Every slide changes both readings at once, so they will go on disagreeing, and this can never be put in order.</>
          )}
          <span className="mt-1 block">
            Of the {n === 4 ? '20,922,789,888,000' : count(362880)} ways to fill the board, sliding reaches half.
          </span>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
