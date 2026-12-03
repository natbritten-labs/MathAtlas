'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { formatBig } from '@/lib/set-theory/counting';
import { pair, triangular, unpair, unpairBig } from '@/lib/set-theory/countable';
import { INK, MONO, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useWalk } from './useWalk';

/**
 * Demo 2, first tab: ℕ × ℕ paired with ℕ. The grid of pairs (x, y), x across and y up, 0 to 7 each.
 * Cantor's walk runs along the diagonals x + y = 0, 1, 2, …, numbering each cell π(x, y) as it goes
 * (Play / Step / Reset). Tap a cell, or move with the arrow keys, to see π evaluated; type any
 * whole number, however large, to run the inverse and find its pair.
 */

const G = 8;
const H = 380;
const L = 34;
const MAX_STEPS = pair(G - 1, G - 1) + 1;
const MAX_DIGITS = 400;

export function PairingPanel() {
  const walk = useWalk(MAX_STEPS, 15, 5);
  const [focus, setFocus] = useState<[number, number] | null>(null);
  const [typed, setTyped] = useState('1000');

  const current = walk.step > 0 ? unpair(walk.step - 1) : null;
  const shown = focus ?? current ?? [0, 0];

  const inverse = useMemo(() => {
    const clean = typed.replace(/[\s,_]/g, '');
    if (clean === '') return { error: 'Type a whole number such as 1000.' };
    if (!/^\d+$/.test(clean)) return { error: 'Only the digits 0 to 9: ℕ has no negatives or fractions.' };
    if (clean.length > MAX_DIGITS) return { error: `That is more than ${MAX_DIGITS} digits; try a shorter number.` };
    return { n: BigInt(clean), ...unpairBig(BigInt(clean)) };
  }, [typed]);
  const found =
    'x' in inverse && inverse.x < BigInt(G) && inverse.y < BigInt(G) ? ([Number(inverse.x), Number(inverse.y)] as [number, number]) : null;

  const geometry = (width: number) => {
    const cell = Math.min((width - L - 12) / G, (H - 40) / G);
    const left = L + (width - L - 12 - cell * G) / 2;
    const bottom = H - 28;
    return { cell, left, bottom };
  };

  const ref = useCanvas(
    (ctx, width) => {
      const { cell, left, bottom } = geometry(width);
      const cx = (x: number) => left + (x + 0.5) * cell;
      const cy = (y: number) => bottom - (y + 0.5) * cell;

      // Diagonal guides x + y = w.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let w = 0; w <= 2 * G - 2; w++) {
        const x0 = Math.min(w, G - 1);
        const x1 = Math.max(0, w - (G - 1));
        ctx.beginPath();
        ctx.moveTo(cx(x0) + cell * 0.35, cy(w - x0) + cell * 0.35);
        ctx.lineTo(cx(x1) - cell * 0.35, cy(w - x1) - cell * 0.35);
        ctx.stroke();
      }

      // Cells.
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let x = 0; x < G; x++)
        for (let y = 0; y < G; y++) {
          const n = pair(x, y);
          const done = n < walk.step;
          const isCurrent = n === walk.step - 1;
          const px = left + x * cell;
          const py = bottom - (y + 1) * cell;
          ctx.fillStyle = isCurrent ? INK.result : done ? INK.resultSoft : INK.universeSoft;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.font = done ? `bold ${Math.max(10, Math.min(14, cell * 0.32))}px ui-monospace, monospace` : MONO;
          ctx.fillStyle = isCurrent ? INK.background : done ? INK.text : INK.dim;
          ctx.fillText(done ? String(n) : '·', px + cell / 2, py + cell / 2);
        }
      ctx.textBaseline = 'alphabetic';

      // The walk so far, through consecutive numbers that are both on the grid.
      ctx.strokeStyle = INK.result;
      ctx.lineWidth = 1.5;
      for (let n = 1; n < walk.step; n++) {
        const [x0, y0] = unpair(n - 1);
        const [x1, y1] = unpair(n);
        if (x0 >= G || y0 >= G || x1 >= G || y1 >= G) continue;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(cx(x0), cy(y0) + cell * 0.28);
        ctx.lineTo(cx(x1), cy(y1) + cell * 0.28);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Rings: the cell under inspection, and the cell the typed number names.
      const ring = ([x, y]: [number, number], colour: string, inset: number) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(left + x * cell + inset, bottom - (y + 1) * cell + inset, cell - 2 * inset, cell - 2 * inset);
      };
      if (found) ring(found, INK.good, 1);
      if (focus) ring(focus, INK.handle, 4);

      // Axes.
      for (let i = 0; i < G; i++) {
        label(ctx, String(i), cx(i), bottom + 16, INK.muted, 'center');
        label(ctx, String(i), L - 8, cy(i) + 4, INK.muted, 'right');
      }
      label(ctx, 'x →', left + G * cell, bottom + 16, INK.muted, 'right');
      label(ctx, 'y', L - 8, bottom - G * cell - 4, INK.muted, 'right');
      if (walk.step > 0 && current && (current[0] >= G || current[1] >= G)) {
        disc(ctx, left + G * cell - 6, bottom - G * cell + 6, 3, INK.result);
      }
    },
    [walk.step, focus, found?.[0], found?.[1]],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const { cell, left, bottom } = geometry(width);
    const x = Math.floor((px - left) / cell);
    const y = Math.floor((bottom - py) / cell);
    if (x >= 0 && x < G && y >= 0 && y < G) setFocus([x, y]);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const [x, y] = focus ?? shown;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const d = moves[e.key];
    if (!d) return;
    e.preventDefault();
    setFocus([Math.max(0, Math.min(G - 1, x + d[0])), Math.max(0, Math.min(G - 1, y + d[1]))]);
  };

  const [x, y] = shown;
  const w = x + y;
  const n = pair(x, y);
  const beyond = current && (current[0] >= G || current[1] >= G);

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
          aria-label={`The grid of pairs (x, y) for x and y from 0 to ${G - 1}; ${walk.step} cells numbered so far. Selected: (${x}, ${y}) is number ${n}. Use the arrow keys to move the selection.`}
        />
      </div>
      <DemoControls>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset} />
        <DemoCallout>
          π({x}, {y}) = ({x} + {y})({x} + {y} + 1)/2 + {y} = {w}·{w + 1}/2 + {y} = {triangular(w)} + {y} = <strong>{n}</strong>.{' '}
          {w === 0
            ? 'It is the very first cell, alone on diagonal 0.'
            : `The pair sits on diagonal ${w}, after the ${triangular(w)} cells of diagonals 0 to ${w - 1}, and is number ${y} along its own diagonal.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={walk.step} label="cells numbered: 0 to one less than this" />
          <DemoStat value={current ? `(${current[0]}, ${current[1]})` : '—'} label={beyond ? 'last cell visited (off the drawn grid)' : 'last cell visited'} />
          <DemoStat value={`diagonal ${current ? current[0] + current[1] : 0}`} label="the walk is on" />
        </div>
        <div className="space-y-2">
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span>Find the pair numbered n =</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              inputMode="numeric"
              className="w-full max-w-xs rounded-md border bg-background px-2 py-1 font-mono text-sm"
              aria-label="A whole number n to turn back into a pair"
            />
          </label>
          {'error' in inverse ? (
            <DemoNote>{inverse.error}</DemoNote>
          ) : (
            <DemoCallout tone="emerald">
              <span className="break-all">
                Diagonal w = ⌊(√(8n + 1) − 1)/2⌋ = {formatBig(inverse.w)}, which starts at number T(w) = w(w + 1)/2 = {formatBig(inverse.t)}. So y = n − T(w) ={' '}
                {formatBig(inverse.y)} and x = w − y = {formatBig(inverse.x)}: number {formatBig(inverse.n)} is the pair <strong>({formatBig(inverse.x)}, {formatBig(inverse.y)})</strong>
                {found ? ', ringed on the grid.' : ', beyond the drawn grid.'}
              </span>
            </DemoCallout>
          )}
        </div>
        <Legend>
          <Key colour={INK.result}>numbered by the walk (brightest: the latest)</Key>
          <Key colour={INK.handle}>the cell you picked</Key>
          <Key colour={INK.good}>the pair for the number you typed</Key>
        </Legend>
        <DemoNote>
          x runs across and y up; ℕ starts at 0, so (0, 0) is number 0. Each diagonal x + y = w has w + 1 cells and is walked from (w, 0) up to (0, w), so every pair gets
          a number and every number gets a pair. The square root is taken exactly, so the inverse works for numbers hundreds of digits long.
        </DemoNote>
      </DemoControls>
    </>
  );
}
