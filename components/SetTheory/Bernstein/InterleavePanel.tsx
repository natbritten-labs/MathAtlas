'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { frac } from '@/lib/linear-algebra/fraction';
import { decimalDigits, deinterleave, interleave, MISSED_Z } from '@/lib/set-theory/bernstein';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useSteps } from './useSteps';

/**
 * Demo 3, first tab: the square and the line. The reader drags (x, y) in the unit square [0, 1)²;
 * the first eight decimal digits of x (sky) and y (amber) interleave into z = 0.x₁y₁x₂y₂… on the
 * line [0, 1), digit by digit (Play / Step), and the line zooms in on z twice. The injection the
 * other way, z ↦ (z, 0), is drawn on the bottom edge of the square. "A point interleaving misses"
 * shows z = 111/1100 = 0.100909…, which would need y = 0.0999….
 */

const SCALE = 100_000_000;
const DIGITS = 8;
const SQ_H = 300;
const LINE_H = 300;

const digitsOf = (k: number) => decimalDigits(frac(k, SCALE), DIGITS);

export function InterleavePanel() {
  const [kx, setKx] = useState(31_415_926);
  const [ky, setKy] = useState(27_182_818);
  const [missed, setMissed] = useState(false);
  const walk = useSteps(2 * DIGITS, 2 * DIGITS, 4);

  const xd = useMemo(() => digitsOf(kx), [kx]);
  const yd = useMemo(() => digitsOf(ky), [ky]);
  const missedZ = useMemo(() => decimalDigits(MISSED_Z, 2 * DIGITS), []);
  const [mx, my] = useMemo(() => deinterleave(missedZ), [missedZ]);
  const ghostZ = useMemo(() => interleave(mx, '1'.padEnd(DIGITS, '0')), [mx]);
  const zd = missed ? missedZ : interleave(xd, yd);
  const shownX = missed ? mx : xd;
  const shownY = missed ? my : yd;
  const r = missed ? 2 * DIGITS : walk.step;
  // z as far as its digits have been revealed (all of them in the missed-point view).
  const zKnown = zd.slice(0, r);
  const zValue = Number(`0.${zKnown || '0'}`);
  const xValue = Number(`0.${shownX}`);
  const yValue = missed ? 0.1 : Number(`0.${shownY}`);

  const square = (width: number) => {
    const side = Math.min(width - 56, SQ_H - 56);
    return { side, left: (width - side) / 2 + 8, top: 20 };
  };

  const sqRef = useCanvas(
    (ctx, width) => {
      const { side, left, top } = square(width);
      const X = (t: number) => left + t * side;
      const Y = (t: number) => top + (1 - t) * side;
      ctx.fillStyle = INK.universeSoft;
      ctx.fillRect(left, top, side, side);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(X(i / 10), Y(0));
        ctx.lineTo(X(i / 10), Y(1));
        ctx.moveTo(X(0), Y(i / 10));
        ctx.lineTo(X(1), Y(i / 10));
        ctx.stroke();
      }
      ctx.strokeStyle = INK.universe;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, top, side, side);
      label(ctx, '0', X(0) - 6, Y(0) + 12, INK.muted, 'right');
      label(ctx, '1', X(1), Y(0) + 12, INK.muted, 'center');
      label(ctx, '1', X(0) - 6, Y(1), INK.muted, 'right');

      // (x, y) with guides to the axes.
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK.a;
      ctx.beginPath();
      ctx.moveTo(X(xValue), Y(yValue));
      ctx.lineTo(X(xValue), Y(0));
      ctx.stroke();
      ctx.strokeStyle = INK.b;
      ctx.beginPath();
      ctx.moveTo(X(xValue), Y(yValue));
      ctx.lineTo(X(0), Y(yValue));
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, X(xValue), Y(0), 3.5, INK.a);
      disc(ctx, X(0), Y(yValue), 3.5, INK.b);
      if (missed) {
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(xValue), Y(yValue), 9, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, '(0.1, 0.0999…) = (0.1, 0.1)?', X(xValue) + 12, Y(yValue) - 12, INK.bad, 'left');
      } else {
        disc(ctx, X(xValue), Y(yValue), 9, INK.handle);
        disc(ctx, X(xValue), Y(yValue), 3.5, INK.background);
      }
      // The injection the other way: z ↦ (z, 0).
      disc(ctx, X(zValue), Y(0), 5, INK.result);
      ctx.strokeStyle = INK.result;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(zValue), Y(0) + 6);
      ctx.lineTo(X(zValue), Y(0) + 16);
      ctx.stroke();
      label(ctx, '(z, 0)', X(zValue), Y(0) + 26, INK.result, 'center');
    },
    [xValue, yValue, zValue, missed],
  );

  const lineRef = useCanvas(
    (ctx, width) => {
      const L = 22;
      const Rr = width - 22;
      const rows: { lo: number; hi: number; y: number; lo$: string; hi$: string }[] = [];
      const prefix = (n: number) => zKnown.slice(0, n).padEnd(n, '0');
      rows.push({ lo: 0, hi: 1, y: 60, lo$: '0', hi$: '1' });
      for (const [n, y] of [
        [2, 150],
        [4, 240],
      ] as [number, number][]) {
        const p = prefix(n);
        const lo = Number(`0.${p}`);
        const last = Number(p) + 1;
        const hi$ = last === 10 ** n ? '1' : `0.${String(last).padStart(n, '0')}`;
        rows.push({ lo, hi: lo + 10 ** -n, y, lo$: `0.${p}`, hi$ });
      }
      label(ctx, 'the line [0, 1)', L, 22, INK.result, 'left');
      rows.forEach((row, i) => {
        const P = (t: number) => L + ((t - row.lo) / (row.hi - row.lo)) * (Rr - L);
        ctx.strokeStyle = i === 0 ? INK.result : INK.dim;
        ctx.lineWidth = i === 0 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(L, row.y);
        ctx.lineTo(Rr, row.y);
        ctx.stroke();
        for (let j = 0; j <= 10; j++) {
          ctx.strokeStyle = INK.grid;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(L + (j / 10) * (Rr - L), row.y - 4);
          ctx.lineTo(L + (j / 10) * (Rr - L), row.y + 4);
          ctx.stroke();
        }
        label(ctx, row.lo$, L, row.y + 16, INK.muted, 'left');
        label(ctx, row.hi$, Rr, row.y + 16, INK.muted, 'right');
        disc(ctx, P(zValue), row.y, 6, INK.result);
        if (i < rows.length - 1) {
          // Zoom guides down to the next, magnified row.
          const next = rows[i + 1];
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.25)';
          ctx.beginPath();
          ctx.moveTo(P(next.lo), row.y + 6);
          ctx.lineTo(L, next.y - 6);
          ctx.moveTo(P(next.hi), row.y + 6);
          ctx.lineTo(Rr, next.y - 6);
          ctx.stroke();
        }
      });
      label(ctx, `×100`, Rr, 128, INK.dim, 'right');
      label(ctx, `×10 000`, Rr, 218, INK.dim, 'right');
      label(ctx, `z = 0.${zKnown}…`, width / 2, LINE_H - 18, INK.result, 'center');
    },
    [zKnown, zValue],
  );

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [cx, cy] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const { side, left, top } = square(width);
    const tx = Math.max(0, Math.min(1, (cx - left) / side));
    const ty = Math.max(0, Math.min(1, 1 - (cy - top) / side));
    setKx(Math.min(SCALE - 1, Math.round(tx * SCALE)));
    setKy(Math.min(SCALE - 1, Math.round(ty * SCALE)));
    setMissed(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.shiftKey ? SCALE / 10 : SCALE / 100;
    const move: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    const m = move[e.key];
    if (!m) return;
    e.preventDefault();
    setMissed(false);
    setKx((k) => Math.max(0, Math.min(SCALE - 1, k + m[0])));
    setKy((k) => Math.max(0, Math.min(SCALE - 1, k + m[1])));
  };

  const digitSpan = (d: string, colour: string, i: number, on: boolean, current = false) => (
    <span
      key={i}
      className={current ? 'rounded-sm underline decoration-2 underline-offset-4' : undefined}
      style={{ color: on ? colour : INK.dim }}
    >
      {on ? d : '·'}
    </span>
  );

  return (
    <>
      <div className="grid gap-px sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={sqRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: SQ_H }}
          tabIndex={0}
          role="img"
          aria-label={`The unit square with the point (0.${shownX}, 0.${shownY}). Drag, or use the arrow keys (Shift for bigger steps).`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
          }}
          onKeyDown={onKey}
        />
        <canvas ref={lineRef} className="block w-full" style={{ height: LINE_H }} role="img" aria-label={`The line [0, 1) with z = 0.${zd}, zoomed in twice`} />
      </div>
      <DemoControls>
        <div className="space-y-1 overflow-x-auto font-mono text-base tabular-nums" aria-live="polite">
          <div>
            <span className="text-muted-foreground">x = 0.</span>
            {shownX.split('').map((d, i) => digitSpan(d, INK.a, i, true, !missed && r > 0 && r <= 2 * DIGITS && (r - 1) === 2 * i))}
            <span className="text-muted-foreground">…</span>
          </div>
          <div>
            <span className="text-muted-foreground">y = 0.</span>
            {shownY.split('').map((d, i) => digitSpan(d, missed ? INK.bad : INK.b, i, true, !missed && r > 0 && (r - 1) === 2 * i + 1))}
            <span className="text-muted-foreground">…</span>
          </div>
          <div>
            <span className="text-muted-foreground">z = 0.</span>
            {zd.split('').map((d, i) => digitSpan(d, i % 2 === 0 ? INK.a : missed ? INK.bad : INK.b, i, i < r, i === r - 1 && !missed))}
            <span className="text-muted-foreground">…</span>
          </div>
        </div>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset}>
          <ToggleButton pressed={missed} onPressedChange={setMissed} tone="rose">
            A point interleaving misses
          </ToggleButton>
        </SimButtons>
        {missed ? (
          <DemoCallout tone="rose">
            z = 111/1100 = 0.{missedZ.slice(0, 10)}… Splitting its digits gives x = 0.{mx.slice(0, 4)}… and y = 0.{my.slice(0, 4)}…, but 0.0999… is just 0.1 written the
            other way, and each number is given its expansion that does not end in 9s. So the only candidate is (0.1, 0.1), which interleaves to 0.{ghostZ.slice(0, 6)}…, not
            z. Nothing lands on 111/1100: interleaving is one-to-one but not onto.
          </DemoCallout>
        ) : (
          <DemoCallout tone="emerald">
            Interleaving is one-to-one: from z, its odd-placed digits give back x and its even-placed digits give back y. And z ↦ (z, 0) is one-to-one the other way. An
            injection each way, so by Schröder–Bernstein a bijection between the square and the line exists.
          </DemoCallout>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton
            size="sm"
            onClick={() => {
              setMissed(false);
              setKx(50_000_000);
              setKy(25_000_000);
            }}
          >
            (0.5, 0.25)
          </ActionButton>
          <ActionButton
            size="sm"
            onClick={() => {
              setMissed(false);
              setKx(0);
              setKy(0);
            }}
          >
            The corner (0, 0)
          </ActionButton>
          <ActionButton
            size="sm"
            onClick={() => {
              setMissed(false);
              setKx(SCALE - 1);
              setKy(SCALE - 1);
            }}
          >
            Near the far corner
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.a}>digits of x</Key>
          <Key colour={INK.b}>digits of y</Key>
          <Key colour={INK.result}>z on the line, and (z, 0) back in the square</Key>
        </Legend>
        <DemoNote>
          The square is [0, 1) × [0, 1) and the line is [0, 1), so every number has one decimal expansion that does not end in 9s; dragging sets the first eight digits. The
          second and third lines zoom in 100 and 10 000 times on the part of the line where z lies.
        </DemoNote>
      </DemoControls>
    </>
  );
}
