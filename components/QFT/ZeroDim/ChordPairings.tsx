'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { allPairings, quarticIntegral } from '@/lib/qft/zero-dimensional';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';

/**
 * Step 1 of Wick's theorem: the Gaussian moment ⟨x^2n⟩ counts the ways to
 * join 2n points in pairs. The reader builds a pairing by tapping dots on a
 * circle and sees it light up among all (2n − 1)!! of them.
 */

type Pair = [number, number];

const keyOf = (pairs: Pair[]) =>
  pairs
    .map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`))
    .sort()
    .join(' ');

/** Where point i of `points` sits on a circle of radius r about (cx, cy). */
function onCircle(i: number, points: number, cx: number, cy: number, r: number): [number, number] {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / points;
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
}

function drawChord(
  ctx: CanvasRenderingContext2D,
  a: [number, number],
  b: [number, number],
  centre: [number, number],
  colour: string,
  width: number,
) {
  // Bend each chord towards the centre so that neighbours do not hide on the rim.
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(mx + 0.45 * (centre[0] - mx), my + 0.45 * (centre[1] - my), b[0], b[1]);
  ctx.stroke();
}

/** Columns, rows and cell size of the thumbnail grid in a width × height box. */
function gridLayout(count: number, width: number, height: number) {
  let cols = Math.max(1, Math.ceil(Math.sqrt((count * width) / height)));
  while (Math.ceil(count / cols) * (width / cols) > height) cols++;
  const cell = width / cols;
  const rows = Math.ceil(count / cols);
  return { cols, rows, cell, top: (height - rows * cell) / 2, left: (width - Math.min(count, cols) * cell) / 2 };
}

const FACTORS = ['1', '1', '3 × 1', '5 × 3 × 1', '7 × 5 × 3 × 1', '9 × 7 × 5 × 3 × 1'];
const POWERS = ['⁰', '²', '⁴', '⁶', '⁸', '¹⁰'];

export function ChordPairings() {
  const [n, setN] = useState(3);
  const points = 2 * n;
  const pairings = useMemo(() => allPairings(points), [points]);
  const indexOf = useMemo(() => new Map(pairings.map((p, i) => [keyOf(p), i])), [pairings]);
  const [pairs, setPairs] = useState<Pair[]>(() => allPairings(6)[7]);
  const [pending, setPending] = useState<number | null>(null);

  const complete = pairs.length === n;
  const index = complete ? (indexOf.get(keyOf(pairs)) ?? -1) : -1;
  const moment = useMemo(() => quarticIntegral(0, points), [points]);

  const choose = (next: number) => {
    setN(next);
    setPairs(allPairings(2 * next)[0]);
    setPending(null);
  };
  const show = (i: number) => {
    setPairs(pairings[((i % pairings.length) + pairings.length) % pairings.length]);
    setPending(null);
  };

  const tap = (i: number) => {
    const paired = pairs.findIndex(([a, b]) => a === i || b === i);
    if (paired >= 0) {
      setPairs(pairs.filter((_, k) => k !== paired));
      setPending(null);
    } else if (pending === null) setPending(i);
    else if (pending === i) setPending(null);
    else {
      setPairs([...pairs, [Math.min(pending, i), Math.max(pending, i)]]);
      setPending(null);
    }
  };

  const circleRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 6;
      const r = Math.min(width, height) / 2 - 44;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.stroke();
      for (const [a, b] of pairs) {
        drawChord(ctx, onCircle(a, points, cx, cy, r), onCircle(b, points, cx, cy, r), [cx, cy], INK.text, 2.5);
      }
      const paired = new Set(pairs.flat());
      for (let i = 0; i < points; i++) {
        const [px, py] = onCircle(i, points, cx, cy, r);
        if (i === pending) disc(ctx, px, py, 13, INK.accentSoft);
        disc(ctx, px, py, 7, paired.has(i) ? INK.particle : INK.background);
        ctx.strokeStyle = i === pending ? INK.accent : INK.particle;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, 2 * Math.PI);
        ctx.stroke();
        const [lx, ly] = onCircle(i, points, cx, cy, r + 20);
        label(ctx, 'x', lx, ly, INK.dim, 'center');
      }
      const message = complete
        ? `pairing ${index + 1} of ${pairings.length}`
        : pending === null
          ? `${pairs.length} of ${n} pairs made — tap a free dot`
          : 'now tap the dot to join it to';
      label(ctx, message, 12, 16, complete ? INK.accent : INK.text);
    },
    [pairs, pending, points, complete, index, pairings.length, n],
  );

  const gridRef = useCanvas(
    (ctx, width, height) => {
      const pad = 8;
      const { cols, cell, top, left } = gridLayout(pairings.length, width - 2 * pad, height - 2 * pad);
      pairings.forEach((pairing, i) => {
        const x0 = pad + left + (i % cols) * cell;
        const y0 = pad + top + Math.floor(i / cols) * cell;
        const cx = x0 + cell / 2;
        const cy = y0 + cell / 2;
        const r = cell * 0.36;
        const selected = i === index;
        if (selected) {
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(x0 + 1, y0 + 1, cell - 2, cell - 2);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x0 + 1, y0 + 1, cell - 2, cell - 2);
        }
        for (const [a, b] of pairing) {
          drawChord(
            ctx,
            onCircle(a, points, cx, cy, r),
            onCircle(b, points, cx, cy, r),
            [cx, cy],
            selected ? INK.text : INK.dim,
            cell > 40 ? 1.5 : 1,
          );
        }
        if (cell > 26) {
          for (let k = 0; k < points; k++) {
            const [px, py] = onCircle(k, points, cx, cy, r);
            disc(ctx, px, py, cell > 60 ? 2.5 : 1.5, INK.particle);
          }
        }
      });
    },
    [pairings, index, points],
  );

  const tapCircle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const cx = box.width / 2;
    const cy = box.height / 2 + 6;
    const r = Math.min(box.width, box.height) / 2 - 44;
    let best = -1;
    let bestDistance = 30;
    for (let i = 0; i < points; i++) {
      const [x, y] = onCircle(i, points, cx, cy, r);
      const d = Math.hypot(px - x, py - y);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    if (best >= 0) tap(best);
  };

  const tapGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const pad = 8;
    const { cols, cell, top, left } = gridLayout(pairings.length, box.width - 2 * pad, box.height - 2 * pad);
    const col = Math.floor((px - pad - left) / cell);
    const row = Math.floor((py - pad - top) / cell);
    const i = row * cols + col;
    if (col >= 0 && col < cols && row >= 0 && i < pairings.length) show(i);
  };

  return (
    <>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={circleRef}
          className="h-[300px] w-full cursor-pointer"
          onPointerDown={tapCircle}
          role="img"
          aria-label={`${points} copies of x on a circle, joined in ${pairs.length} pairs. Tap two free dots to join them, or a joined dot to free it.`}
        />
        <canvas
          ref={gridRef}
          className="h-[300px] w-full cursor-pointer"
          onPointerDown={tapGrid}
          role="img"
          aria-label={`All ${pairings.length} ways to pair ${points} points, drawn as chord diagrams. Tap one to show it.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Number of copies of x"
            value={n}
            onValueChange={choose}
            options={[1, 2, 3, 4, 5].map((k) => ({ value: k, label: `${2 * k} points` }))}
          />
          <ActionButton onClick={() => show(index < 0 ? 0 : index - 1)}>Previous</ActionButton>
          <ActionButton primary onClick={() => show(index + 1)}>
            Next pairing
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPairs([]);
              setPending(null);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat
            value={pairings.length.toLocaleString('en-US')}
            label={`ways to pair ${points} points: ${FACTORS[n]}`}
          />
          <DemoStat
            value={moment.toFixed(6)}
            label={`the Gaussian average ⟨x${POWERS[n]}⟩, by numerical integration`}
            tone="emerald"
          />
          <DemoStat
            value={complete ? `${index + 1} of ${pairings.length}` : `${pairs.length} of ${n} pairs`}
            label={complete ? 'the pairing on the left, highlighted on the right' : 'tap two free dots to join them'}
          />
        </div>
        <DemoNote>
          Each amber dot is one copy of x inside the average. The Gaussian integral of x multiplied by itself{' '}
          {points} times equals the number of ways to join the copies in pairs: every pairing contributes exactly 1,
          because ⟨x<sup>2</sup>⟩ = 1 here. The emerald number is the integral done numerically; it does not know
          about pairings, and agrees anyway.
        </DemoNote>
      </DemoControls>
    </>
  );
}
