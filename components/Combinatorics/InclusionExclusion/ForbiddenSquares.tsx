'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { factorial, full, ratio } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { avoidingSums, countAvoiding, randomAvoiding, rookNumbers } from '@/lib/combinatorics/sieve';
import { DemoCallout, INK, Stage, Stepper, Words, pressable } from '../shared/kit';
import { useTween } from '../shared/useTween';

const diagonal = (n: number) => Array.from({ length: n }, (_, r) => 1 << r);
const couples = (n: number) => Array.from({ length: n }, (_, r) => (1 << r) | (1 << ((r + 1) % n)));
const same = (a: readonly number[], b: readonly number[]) => a.join() === b.join();

/** A board with forbidden squares, and rooks that stand on none of them and never attack each other. */
export function ForbiddenSquares() {
  const [n, setN] = useState(6);
  const [rows, setRows] = useState<readonly number[]>(() => diagonal(6));
  const rng = useRef(makeRng(9));
  const [seats, setSeats] = useState<readonly number[] | null>(() => randomAvoiding(diagonal(6), 6, makeRng(4)));
  const rooks = useMemo(() => rookNumbers(rows, n), [rows, n]);
  const sums = useMemo(() => avoidingSums(rooks), [rooks]);
  const direct = useMemo(() => countAvoiding(rows, n), [rows, n]);
  const all = factorial(n);
  const share = ratio(direct, all);
  const board = useRef({ left: 0, top: 0, cell: 1 });
  const shown = useTween(seats ?? Array.from({ length: n }, () => n + 1));

  const apply = (next: readonly number[], size = n) => {
    setRows(next);
    // Keep the rooks where they are while they still break no rule.
    if (size !== n || !seats || seats.some((c, r) => next[r] & (1 << c))) setSeats(randomAvoiding(next, size, rng.current));
  };
  const paint = (r: number, c: number, forbid: boolean) => {
    if (!!(rows[r] & (1 << c)) !== forbid) apply(rows.map((m, i) => (i === r ? m ^ (1 << c) : m)));
  };
  const cellAt = (x: number, y: number): [number, number] | null => {
    const { left, top, cell } = board.current;
    const [r, c] = [Math.floor((y - top) / cell), Math.floor((x - left) / cell)];
    return r >= 0 && c >= 0 && r < n && c < n ? [r, c] : null;
  };
  const resize = (size: number) => {
    const next = same(rows, diagonal(n)) ? diagonal(size) : same(rows, couples(n)) ? couples(size) : Array.from({ length: size }, (_, r) => (rows[r] ?? 0) & ((1 << size) - 1));
    setN(size);
    apply(next, size);
  };
  const forbidden = rows.reduce((s, m) => s + m.toString(2).replace(/0/g, '').length, 0);
  return (
    <DemoFrame>
      <Stage<{ forbid: boolean }>
        height={(w) => Math.min(w * 0.94, 480)}
        label={`A board of ${n} by ${n} with ${forbidden} forbidden squares. ${full(direct)} ways to place ${n} rooks that do not attack each other.`}
        drag={{
          start: (x, y) => {
            const at = cellAt(x, y);
            if (!at) return null;
            const forbid = !(rows[at[0]] & (1 << at[1]));
            paint(at[0], at[1], forbid);
            return { forbid };
          },
          move: (x, y, s) => {
            const at = cellAt(x, y);
            if (at) paint(at[0], at[1], s.forbid);
          },
        }}
      >
        {(w, h) => {
          const cell = Math.min(w - 24, h - 24) / n;
          const [left, top] = [(w - cell * n) / 2, (h - cell * n) / 2];
          board.current = { left, top, cell };
          return (
            <>
              {Array.from({ length: n * n }, (_, i) => {
                const [r, c] = [Math.floor(i / n), i % n];
                const no = !!(rows[r] & (1 << c));
                const [x, y] = [left + c * cell, top + r * cell];
                const k = cell * 0.3;
                return (
                  <g key={i} {...pressable(`Row ${r + 1}, column ${c + 1}${no ? ', forbidden' : ''}`, () => {}, { pressed: no, onKey: (key) => (key === 'Enter' || key === ' ' ? (paint(r, c, !no), true) : false) })}>
                    <rect x={x + 1} y={y + 1} width={cell - 2} height={cell - 2} rx={4} fill={no ? INK.warnSoft : (r + c) % 2 ? '#1e2240' : '#2a3055'} stroke={no ? INK.warn : 'transparent'} strokeWidth={1.5} />
                    {no && <path d={`M${x + k},${y + k}L${x + cell - k},${y + cell - k}M${x + cell - k},${y + k}L${x + k},${y + cell - k}`} stroke={INK.warn} strokeWidth={2.5} strokeLinecap="round" />}
                  </g>
                );
              })}
              {seats && shown.map((c, r) => {
                const [x, y, u] = [left + (c + 0.5) * cell, top + (r + 0.5) * cell, cell * 0.3];
                return (
                  <g key={r} transform={`translate(${x},${y}) scale(${u})`} style={{ pointerEvents: 'none' }}>
                    <path d="M-.9,-1 h.45 v.3 h.25 v-.3 h.4 v.3 h.25 v-.3 h.45 v.65 l-.35,.3 v.65 l.4,.45 h-1.9 l.4,-.45 v-.65 l-.35,-.3 z" fill={INK.main} stroke={INK.background} strokeWidth={0.09} strokeLinejoin="round" />
                  </g>
                );
              })}
              {!seats && <Words x={w / 2} y={h / 2} size={17} bold colour={INK.warn}>no way to place them</Words>}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Stepper label="Board" value={n} min={2} max={8} onChange={resize} />
          <ActionButton primary onClick={() => setSeats(randomAvoiding(rows, n, rng.current))} disabled={!seats}>Another placement</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => apply(diagonal(n))}>Nobody in their own place</ActionButton>
          <ActionButton onClick={() => apply(couples(n))}>Couples round a table</ActionButton>
          <ActionButton onClick={() => apply(new Array(n).fill(0))}>Allow every square</ActionButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[19rem] text-right font-mono text-sm tabular-nums">
            <thead>
              <tr className="font-sans text-xs text-muted-foreground">
                <th className="pb-1 text-left font-normal">rooks on forbidden squares</th>
                <th className="pb-1 font-normal">ways × rest</th>
                <th className="pb-1 font-normal">running total</th>
              </tr>
            </thead>
            <tbody>
              {rooks.map((r, k) => (r === BigInt(0) ? null : (
                <tr key={k}>
                  <td className="text-left">{k}</td>
                  <td style={{ color: k % 2 ? INK.warn : INK.good }}>{k % 2 ? '−' : '+'} {full(r)} × {n - k}!</td>
                  <td>{full(sums[k])}</td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(direct)} label={`ways, counted directly, out of ${full(all)}`} tone="teal" />
          <DemoStat value={share.toFixed(4)} label="chance that a random placement will do" tone="cyan" />
        </div>
        <DemoCallout>
          {!seats
            ? 'Some rows have too few squares left between them, so no placement works and the sum comes to zero.'
            : same(rows, diagonal(n))
              ? `Each row is a person and each column a coat, and nobody may get their own. The chance settles fast on 1/e = 0.3679${n < 6 ? ', and with six people it is already within a thousandth of that.' : `, so it hardly matters whether there are ${n} people or a million.`}`
              : same(rows, couples(n))
                ? `The columns are the gaps between ${n} seated guests, and nobody may sit next to their partner. For large tables the chance tends to 1/e² = 0.1353, though much more slowly.`
                : forbidden === 0
                  ? `With nothing forbidden every one of the ${full(all)} arrangements is allowed. Tap a square to rule it out.`
                  : `Counting the bad placements is easy when they are allowed to be bad in other ways too. Taking them off and putting them back in turn leaves ${full(sums[n])}, the same as going through the rows one by one.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
