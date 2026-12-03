'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fractionWalk, gcd, pair } from '@/lib/set-theory/countable';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useWalk } from './useWalk';

/**
 * Demo 2, third tab: the positive rationals. The grid of fractions p/q, p across and q up, 1 to 7
 * each, walked along the diagonals in the same order as the pairs (cell p/q is the pair (p − 1, q − 1)).
 * A fraction in lowest terms gets the next number; one that is not (2/2, 4/2, …) has already been
 * listed under its lowest-terms name, so it is struck through in grey and skipped.
 */

const G = 7;
const H = 360;
const L = 34;
const MAX_STEPS = pair(G - 1, G - 1) + 1;

export function FractionGridPanel() {
  const walk = useWalk(MAX_STEPS, 12, 4);
  const [focus, setFocus] = useState<[number, number] | null>(null);
  const cells = useMemo(() => fractionWalk(MAX_STEPS), []);
  const byKey = useMemo(() => new Map(cells.map((c, i) => [`${c.p}/${c.q}`, { ...c, order: i }])), [cells]);

  const geometry = (width: number) => {
    const cell = Math.min((width - L - 12) / G, (H - 40) / G);
    const left = L + (width - L - 12 - cell * G) / 2;
    return { cell, left, bottom: H - 28 };
  };

  const ref = useCanvas(
    (ctx, width) => {
      const { cell, left, bottom } = geometry(width);
      const size = Math.max(10, Math.min(14, cell * 0.28));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let p = 1; p <= G; p++)
        for (let q = 1; q <= G; q++) {
          const c = byKey.get(`${p}/${q}`)!;
          const visited = c.order < walk.step;
          const isCurrent = c.order === walk.step - 1;
          const px = left + (p - 1) * cell;
          const py = bottom - q * cell;
          const reduced = c.index !== null;
          ctx.fillStyle = !visited ? INK.universeSoft : reduced ? (isCurrent ? INK.result : INK.resultSoft) : isCurrent ? INK.badSoft : 'rgba(148, 163, 184, 0.08)';
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          if (focus && focus[0] === p && focus[1] === q) {
            ctx.strokeStyle = INK.handle;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
          }
          const midX = px + cell / 2;
          const midY = py + cell / 2;
          ctx.font = `${size}px ui-monospace, monospace`;
          ctx.fillStyle = !visited ? INK.muted : reduced ? (isCurrent ? INK.background : INK.text) : INK.dim;
          const text = `${p}/${q}`;
          ctx.fillText(text, midX, midY - (visited && reduced ? size * 0.45 : 0));
          if (visited && !reduced) {
            const half = ctx.measureText(text).width / 2 + 3;
            ctx.strokeStyle = INK.dim;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(midX - half, midY);
            ctx.lineTo(midX + half, midY);
            ctx.stroke();
          }
          if (visited && reduced) {
            ctx.font = `bold ${size * 0.85}px ui-monospace, monospace`;
            ctx.fillStyle = isCurrent ? INK.background : INK.result;
            ctx.fillText(`#${c.index}`, midX, midY + size * 0.6);
          }
        }
      ctx.textBaseline = 'alphabetic';
      for (let i = 1; i <= G; i++) {
        label(ctx, String(i), left + (i - 0.5) * cell, bottom + 16, INK.muted, 'center');
        label(ctx, String(i), L - 8, bottom - (i - 0.5) * cell + 4, INK.muted, 'right');
      }
      label(ctx, 'p →', left + G * cell, bottom + 16, INK.muted, 'right');
      label(ctx, 'q', L - 8, bottom - G * cell - 4, INK.muted, 'right');
    },
    [walk.step, focus],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cell, left, bottom } = geometry(e.currentTarget.getBoundingClientRect().width);
    const p = Math.floor((px - left) / cell) + 1;
    const q = Math.floor((bottom - py) / cell) + 1;
    if (p >= 1 && p <= G && q >= 1 && q <= G) setFocus([p, q]);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const [p, q] = focus ?? [1, 1];
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const d = moves[e.key];
    if (!d) return;
    e.preventDefault();
    setFocus([Math.max(1, Math.min(G, p + d[0])), Math.max(1, Math.min(G, q + d[1]))]);
  };

  const visited = cells.slice(0, walk.step);
  const listed = visited.filter((c) => c.index !== null);
  const latest = visited[visited.length - 1];
  const describe = (c: { p: number; q: number; index: number | null }) => {
    if (c.index !== null) return `${c.p}/${c.q} is in lowest terms, so it gets number ${c.index}.`;
    const d = gcd(c.p, c.q);
    const lowest = byKey.get(`${c.p / d}/${c.q / d}`)!;
    return `${c.p}/${c.q} = ${c.p / d}/${c.q / d} (divide top and bottom by ${d}), which was already listed as number ${lowest.index}: skip it.`;
  };
  const inspected = focus ? byKey.get(`${focus[0]}/${focus[1]}`)! : null;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full cursor-pointer touch-manipulation"
          style={{ height: H }}
          onPointerDown={pick}
          onKeyDown={onKey}
          tabIndex={0}
          role="img"
          aria-label={`The grid of fractions p over q for p and q from 1 to ${G}; ${listed.length} fractions numbered and ${visited.length - listed.length} skipped so far. Use the arrow keys to inspect a cell.`}
        />
      </div>
      <DemoControls>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset} />
        <DemoCallout>{latest ? describe(latest) : 'Press Play or Step to walk the grid.'}</DemoCallout>
        {inspected && (
          <DemoNote>
            You picked {inspected.p}/{inspected.q}: it is cell {inspected.order} of the walk.{' '}
            {inspected.order < walk.step ? describe(inspected) : 'The walk has not reached it yet.'}
          </DemoNote>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={visited.length} label="cells visited" />
          <DemoStat value={listed.length} label="fractions listed" tone="emerald" />
          <DemoStat value={visited.length - listed.length} label="skipped as repeats" />
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          The list so far: {listed.map((c) => `${c.p}/${c.q}`).join(', ') || '—'}
        </p>
        <Legend>
          <Key colour={INK.result}>listed, with its number</Key>
          <Key colour={INK.dim}>struck through: a repeat, skipped</Key>
          <Key colour={INK.handle}>the cell you picked</Key>
        </Legend>
        <DemoNote>
          p runs across and q up, and the walk follows the same diagonals as the pairs. Every positive fraction appears somewhere in the grid, infinitely often in
          fact, so skipping repeats leaves a list of ℚ⁺ with nothing missed. The Calkin–Wilf tree below lists them with no skipping at all.
        </DemoNote>
      </DemoControls>
    </>
  );
}
