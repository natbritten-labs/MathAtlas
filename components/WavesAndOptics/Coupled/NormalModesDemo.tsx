'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { chainModeFrequency, chainModes, chainMotion, modeCoefficients } from '@/lib/waves/coupled';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * N equal masses joined by equal springs between two walls. The normal modes are computed as the
 * eigenvectors of the stiffness matrix (Jacobi's method). Drag the masses into any starting shape:
 * it is split into modes, and each mode swings at its own frequency, which gives the exact motion.
 */

const SPEED = 1.2;

export function NormalModesDemo() {
  const [n, setN] = useState(5);
  const [shape, setShape] = useState<number[]>(() => [0, 0, 0.8, 0, 0]);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const time = useRef(0);
  const modes = useMemo(() => chainModes(n), [n]);
  const coeffs = useMemo(() => modeCoefficients(modes, shape), [modes, shape]);

  useSimLoop(
    (dt) => {
      time.current += dt * SPEED;
      redraw();
    },
    running,
    box,
  );

  const restartWith = (next: number[]) => {
    setShape(next);
    time.current = 0;
    redraw();
  };

  const pickMode = (m: number) => restartWith(modes.shapes[m].map((v) => v * 0.9));
  const x = chainMotion(modes, shape, time.current);

  const geometry = (width: number) => {
    const left = 30;
    const right = width - 30;
    const step = (right - left) / (n + 1);
    return { left, right, step, mid: 90, amp: 60 };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const g = geometry(width);
      line(ctx, g.left, g.mid - 60, g.left, g.mid + 60, INK.matter, 3);
      line(ctx, g.right, g.mid - 60, g.right, g.mid + 60, INK.matter, 3);
      const pts: [number, number][] = [[g.left, g.mid]];
      for (let i = 0; i < n; i++) pts.push([g.left + (i + 1) * g.step, g.mid - x[i] * g.amp]);
      pts.push([g.right, g.mid]);
      polyline(ctx, pts, INK.measured, 1.2);
      for (let i = 0; i < n; i++) disc(ctx, pts[i + 1][0], pts[i + 1][1], 9, INK.wave);
      line(ctx, g.left, g.mid, g.right, g.mid, INK.grid, 1, [3, 4]);
      // How much of each mode: bars underneath.
      const top = 175;
      const barH = height - top - 26;
      const bw = (width - 60) / n;
      label(ctx, 'how much of each mode (bars), and its frequency', 30, top - 8, INK.dim);
      for (let m = 0; m < n; m++) {
        const x0 = 30 + m * bw + 4;
        const h = clamp(Math.abs(coeffs[m]) / 1.2, 0, 1) * (barH / 2);
        const yMid = top + barH / 2;
        ctx.fillStyle = coeffs[m] >= 0 ? INK.wave : INK.other;
        ctx.fillRect(x0, coeffs[m] >= 0 ? yMid - h : yMid, bw - 8, h);
        label(ctx, `ω${m + 1} = ${fmt(modes.omegas[m], 2)}`, x0 + (bw - 8) / 2, height - 10, INK.text, 'center');
      }
      line(ctx, 30, top + barH / 2, width - 30, top + barH / 2, INK.grid);
    },
    [tick, n, shape, coeffs],
  );

  const drag = useSinglePointerDrag<number>({
    onStart: (e) => {
      const [px, py] = cssPoint(e);
      const g = geometry(e.currentTarget.clientWidth);
      for (let i = 0; i < n; i++) {
        const mx = g.left + (i + 1) * g.step;
        const my = g.mid - x[i] * g.amp;
        if (Math.hypot(px - mx, py - my) < 24) {
          setRunning(false);
          // Freeze the current shape as the new start so dragging feels continuous.
          restartWith(x.map((v) => v));
          return i;
        }
      }
      return null;
    },
    onMove: (e, i) => {
      const [, py] = cssPoint(e);
      const g = geometry(e.currentTarget.clientWidth);
      setShape((s) => s.map((v, j) => (j === i ? clamp((g.mid - py) / g.amp, -1, 1) : v)));
      time.current = 0;
    },
    onEnd: () => setRunning(true),
  });

  const pure = coeffs.filter((c) => Math.abs(c) > 0.02).length === 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} {...drag} className="h-[300px] w-full cursor-grab touch-pinch-zoom" role="img" aria-label={`${n} masses joined by springs between two walls, oscillating; drag any mass up or down to set a starting shape`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => restartWith(shape)} resetLabel="Restart from this shape" />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Pure mode</span>
          {modes.shapes.map((_, m) => (
            <ActionButton key={m} onClick={() => pickMode(m)}>
              {m + 1}
            </ActionButton>
          ))}
          <ActionButton onClick={() => restartWith(Array.from({ length: n }, (_, i) => (i === 0 ? 0.9 : 0)))}>Pull the first mass</ActionButton>
        </div>
        <LabeledSlider
          label="Number of masses"
          value={n}
          min={2}
          max={8}
          step={1}
          onValueChange={(v) => {
            setN(v);
            restartWith(Array.from({ length: v }, (_, i) => (i === Math.floor(v / 2) ? 0.8 : 0)));
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(modes.omegas[0], 4)} label="lowest ω, from the eigenvalues" tone="amber" />
          <DemoStat value={fmt(chainModeFrequency(1, n), 4)} label="2 sin(π / 2(N + 1)), exact" tone="teal" />
        </div>
        <DemoCallout>
          {coeffs.every((c) => Math.abs(c) <= 0.02) ? (
            <>Every mass starts at rest in its place, so nothing moves. Drag one up or down, or press a mode number.</>
          ) : pure ? (
            <>
              A pure mode: every mass moves in step, with the same frequency, and the shape only scales up and down. A normal mode is an eigenvector of the stiffness matrix, and
              the frequency is the square root of its eigenvalue.
            </>
          ) : (
            <>
              This shape is a mixture of {coeffs.filter((c) => Math.abs(c) > 0.02).length} modes. Each swings at its own frequency, so the shape keeps changing and never quite
              repeats. Drag one mass, or press a mode number to see a pure one.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave} dot>
            masses (displacement drawn sideways)
          </Key>
          <Key colour={INK.wave}>positive amount of a mode</Key>
          <Key colour={INK.other}>negative amount</Key>
        </Legend>
        <DemoNote>
          Units with spring stiffness ÷ mass = 1. The stiffness matrix has 2 on the diagonal and −1 beside it; its eigenvectors are found with Jacobi’s rotation method and the
          motion is the exact sum of modes, each started from rest. The masses move along the line of springs; their displacements are drawn at right angles to it so they can
          be seen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
