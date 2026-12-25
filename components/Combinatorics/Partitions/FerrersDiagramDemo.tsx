'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { conjugate, durfee, partitionCount, randomPartition, size } from '@/lib/combinatorics/partitions';
import { full } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Words, pressable, several, tint } from '../shared/kit';
import { useTween } from '../shared/useTween';

const N = 12;

/** A Ferrers diagram whose edge can be dragged, with its mirror image in the diagonal. */
export function FerrersDiagramDemo() {
  const [rows, setRows] = useState<readonly number[]>([8, 6, 6, 3, 2, 1]);
  const [square, setSquare] = useState(false);
  // 0: as drawn; 1: folded over the diagonal.
  const [turning, setTurning] = useState(0);
  const [fold] = useTween([turning], 0.9);
  const rng = useRef(makeRng(5));
  const total = size(rows);
  const flipped = useMemo(() => conjugate(rows), [rows]);
  const d = durfee(rows);
  const same = rows.join() === flipped.join();
  const geometry = useRef({ left: 0, top: 0, cell: 1 });

  const set = (r: number, c: number, fill: boolean) => {
    // Fill or clear one square, and whatever has to follow so that no row is longer than the one above.
    const next = Array.from({ length: N }, (_, i) => rows[i] ?? 0);
    if (fill) for (let i = 0; i <= r; i++) next[i] = Math.max(next[i], c + 1);
    else for (let i = r; i < N; i++) next[i] = Math.min(next[i], c);
    const p = next.filter((v) => v > 0);
    if (p.length && p.join() !== rows.join()) setRows(p);
  };
  const grow = (r: number, by: number) => {
    const c = rows[r] ?? 0;
    if (by > 0 && c < N) set(r, c, true);
    if (by < 0 && c > 0) set(r, c - 1, false);
  };
  const shownFlipped = turning === 1;
  return (
    <DemoFrame>
      <Stage<{ fill: boolean }>
        height={(w) => Math.min(w * 0.98, 520)}
        label={`A diagram of the partition ${rows.join(' + ')} of ${total}. ${shownFlipped ? `It is shown turned over, as ${flipped.join(' + ')}.` : 'Drag its edge to change it.'}`}
        drag={{
          start: (x, y) => {
            if (shownFlipped) return null;
            const { left, top, cell } = geometry.current;
            const [r, c] = [Math.floor((y - top) / cell), Math.floor((x - left) / cell)];
            if (r < 0 || c < 0 || r >= N || c >= N) return null;
            const fill = !(c < (rows[r] ?? 0));
            set(r, c, fill);
            return { fill };
          },
          move: (x, y, s) => {
            const { left, top, cell } = geometry.current;
            const [r, c] = [Math.floor((y - top) / cell), Math.floor((x - left) / cell)];
            if (r >= 0 && c >= 0 && r < N && c < N) set(r, c, s.fill);
          },
        }}
      >
        {(w, h) => {
          const cell = Math.min((w - 90) / N, (h - 62) / N);
          const left = (w - cell * N) / 2;
          const top = (h - cell * N) / 2 + 6;
          geometry.current = { left, top, cell };
          const shown = shownFlipped ? flipped : rows;
          const other = shownFlipped ? rows : flipped;
          return (
            <>
              {Array.from({ length: N * N }, (_, i) => {
                const [r, c] = [Math.floor(i / N), i % N];
                return <rect key={i} x={left + c * cell + 1} y={top + r * cell + 1} width={cell - 2} height={cell - 2} rx={3} fill="none" stroke={INK.grid} />;
              })}
              <line x1={left - 10} y1={top - 10} x2={left + N * cell} y2={top + N * cell} stroke={INK.exact} strokeDasharray="5 6" opacity={0.45} />
              {rows.map((len, r) => Array.from({ length: len }, (_, c) => {
                // Turning over the diagonal: the square (r, c) crosses to (c, r).
                const y = r + (c - r) * fold;
                const x = c + (r - c) * fold;
                const lift = Math.sin(Math.PI * fold) * 0.12;
                const inside = square && r < d && c < d;
                return <rect key={`${r},${c}`} x={left + x * cell + 1.5 - lift * cell} y={top + y * cell + 1.5 - lift * cell} width={cell - 3} height={cell - 3} rx={3} fill={inside ? INK.point : tint(r)} fillOpacity={inside ? 0.95 : 0.82} stroke={INK.background} />;
              }))}
              {square && <rect x={left} y={top} width={d * cell} height={d * cell} fill="none" stroke={INK.point} strokeWidth={3} />}
              {shown.map((v, r) => <Words key={`r${r}`} x={left - 9} y={top + (r + 0.5) * cell} anchor="end" size={13} bold>{String(v)}</Words>)}
              {other.map((v, c) => <Words key={`c${c}`} x={left + (c + 0.5) * cell} y={top - 13} size={12} colour={INK.dim}>{String(v)}</Words>)}
              {!shownFlipped && Array.from({ length: Math.min(N, rows.length + 1) }, (_, r) => {
                const len = rows[r] ?? 0;
                return (
                  <g key={`h${r}`} {...pressable(`Row ${r + 1}: ${len}. Arrow keys make it longer or shorter`, () => {}, { onKey: (key) => (key === 'ArrowRight' || key === '+' ? (grow(r, 1), true) : key === 'ArrowLeft' || key === '-' ? (grow(r, -1), true) : false) })}>
                    <circle cx={left + len * cell} cy={top + (r + 0.5) * cell} r={5.5} fill={INK.background} stroke={INK.point} strokeWidth={2} />
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setTurning(turning ? 0 : 1)}>{shownFlipped ? 'Turn it back' : 'Turn over the diagonal'}</ActionButton>
          <ActionButton onClick={() => {
            setTurning(0);
            // Random partitions of a middling size, kept to those that fit the board.
            for (let t = 0; t < 200; t++) {
              const p = randomPartition(16 + Math.floor(rng.current() * 18), rng.current);
              if (p && p.length <= N && p[0] <= N) return setRows(p);
            }
          }}>Another partition</ActionButton>
          <ActionButton onClick={() => {
            // L-shaped layers with odd numbers of squares make a diagram that is its own mirror image.
            setTurning(0);
            const arms = Array.from({ length: N }, (_, i) => N - 1 - i).filter(() => rng.current() < 0.45);
            const p = new Array<number>(N).fill(0);
            (arms.length ? arms : [4, 1]).forEach((arm, i) => {
              for (let k = 0; k <= arm; k++) p[i + k] = Math.max(p[i + k], k ? i + 1 : i + arm + 1);
            });
            setRows(p.filter(Boolean));
          }}>One that mirrors itself</ActionButton>
          <ToggleButton pressed={square} onPressedChange={setSquare}>Largest square</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={total} label="squares in all" />
          <DemoStat value={rows.length} label="parts" tone="cyan" />
          <DemoStat value={rows[0]} label="largest part" tone="teal" />
          <DemoStat value={full(partitionCount(total))} label={`partitions of ${total}`} tone="amber" />
        </div>
        <DemoCallout>
          {square
            ? `The largest square in the corner is ${d} by ${d}. What is left over splits in two: a partition with at most ${several(d, 'part')} beside it, and one with no part above ${d} below it. Together they hold the other ${total - d * d} squares.`
            : same
              ? `${rows.join(' + ')} is its own mirror image. Peel it into L-shaped layers and each has an odd number of squares, all different: ${Array.from({ length: d }, (_, i) => 2 * (rows[i] - i) - 1).join(' + ')} = ${total}.`
              : shownFlipped
                ? `Turned over, ${rows.join(' + ')} becomes ${flipped.join(' + ')}. The number of parts has become the largest part. So as many partitions of ${total} have ${several(rows.length, 'part')} as have largest part ${rows.length}.`
                : `${total} = ${rows.join(' + ')}. Read by columns instead of rows, the same squares say ${total} = ${flipped.join(' + ')}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
