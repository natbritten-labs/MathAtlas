'use client';

import React, { useRef, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import {
  intersectionNumbers,
  intersectionsWithAxis,
  PEG_CLEARANCE,
  whitneyCurve,
  whitneyHeight,
  type WhitneySetup,
} from '@/lib/poincare/knots4d';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * The Whitney trick in a cross-section. Sheet A is the line y = 0 and sheet B a curve with a dip; they
 * meet twice, with opposite signs, and the region between them is the Whitney disc. Pushing B across
 * the disc removes both points. In the second mode another part of A pierces the disc (what can happen
 * in dimension 4): B snags on it and two new intersection points appear.
 */

type Mode = 'clear' | 'pierced';
type Handle = 'dip' | 'peg';

const VIEW = { xMin: -5, xMax: 5, yMin: -3, yMax: 2.2 };
const LEVEL = 1.2;
const WIDTH = 1.3;
const PUSH_SECONDS = 2.5;
const INITIAL: Record<Handle, Vec> = { dip: { x: 0, y: -1.6 }, peg: { x: 0.35, y: -0.7 } };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function setupFrom(points: Record<Handle, Vec>, mode: Mode): WhitneySetup {
  return { x0: points.dip.x, depth: LEVEL - points.dip.y, width: WIDTH, level: LEVEL, peg: mode === 'pierced' ? points.peg : null };
}

/** The sign as it is printed beside an intersection point. */
const signText = (s: number) => (s > 0 ? '+' : '−');

export function WhitneyTrick() {
  const [mode, setMode] = useState<Mode>('clear');
  const [tau, setTau] = useState(0);
  const [running, setRunning] = useState(false);
  const tauRef = useRef(tau);
  tauRef.current = tau;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const { ref, points, bind } = useBoard<Handle>({
    view: VIEW,
    initial: INITIAL,
    draggable: (id) => id === 'dip' || modeRef.current === 'pierced',
    constrain: (id, p) => {
      // Moving either handle starts the push again: the old push belonged to the old picture.
      if (tauRef.current !== 0) {
        setTau(0);
        setRunning(false);
      }
      return id === 'dip' ? { x: clamp(p.x, -3, 3), y: clamp(p.y, -2.7, 0.9) } : { x: clamp(p.x, -4.6, 4.6), y: clamp(p.y, -2.7, 1.9) };
    },
    deps: [mode, tau],
    draw: (b, pts) => {
      const setup = setupFrom(pts, mode);
      const curve = whitneyCurve(setup, tau, b.visible.xMin, b.visible.xMax, 500);
      const start = whitneyCurve(setup, 0, b.visible.xMin, b.visible.xMax, 500);
      const { ctx } = b;

      // The Whitney disc: where B dipped below A before the push.
      ctx.save();
      ctx.beginPath();
      let open = false;
      for (const [x, y] of start) {
        const [sx, sy] = b.toScreen({ x, y: Math.min(0, y) });
        if (!open) {
          ctx.moveTo(sx, sy);
          open = true;
        } else ctx.lineTo(sx, sy);
      }
      const [ex, ey] = b.toScreen({ x: b.visible.xMax, y: 0 });
      const [bx, by] = b.toScreen({ x: b.visible.xMin, y: 0 });
      ctx.lineTo(ex, ey);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fillStyle = INK.accentSoft;
      ctx.fill();
      ctx.restore();
      const below = start.filter(([, y]) => y < 0);
      if (below.length > 0) {
        const lowest = below.reduce((m, p) => (p[1] < m[1] ? p : m));
        b.text({ x: lowest[0] - 0.8, y: lowest[1] * 0.3 }, 'Whitney disc', { colour: INK.accent, align: 'right' });
      }

      // Where B started, faintly, while it is being pushed.
      if (tau > 0) b.path(start.map(([x, y]) => ({ x, y })), { colour: INK.loopSoft, width: 2, dash: [5, 5] });

      // Sheet A and sheet B.
      b.line({ x: 0, y: 0 }, { x: 1, y: 0 }, { colour: INK.surface, width: 3 });
      b.text({ x: b.visible.xMin, y: 0 }, 'A', { colour: INK.surface, dx: 10, dy: -12 });
      b.path(curve.map(([x, y]) => ({ x, y })), { colour: INK.loop, width: 3 });
      b.text({ x: b.visible.xMin, y: LEVEL }, 'B', { colour: INK.loop, dx: 10, dy: -12 });

      // The piercing point: another part of A, crossing the picture.
      if (mode === 'pierced') {
        const snagged = whitneyHeight(setup, pts.peg.x, tau) < whitneyHeight({ ...setup, peg: null }, pts.peg.x, tau) - 1e-9;
        b.circle(pts.peg, PEG_CLEARANCE * 0.8, { colour: snagged ? INK.bad : INK.surface, width: 2, dash: [3, 3] });
        b.handle(pts.peg, '', INK.surface);
        b.text(pts.peg, 'another part of A', { colour: INK.surface, dx: 14, dy: 4 });
      }

      // Intersection points with their signs.
      for (const p of intersectionsWithAxis(curve)) {
        b.point({ x: p.x, y: 0 }, INK.bad, 6);
        b.text({ x: p.x, y: 0 }, signText(p.sign), { colour: INK.bad, align: 'center', dy: 20, font: 'bold 16px system-ui, sans-serif' });
      }

      b.handle(pts.dip, 'drag', INK.handle);
    },
  });

  useAnimationLoop((dt) => {
    const next = Math.min(1, tauRef.current + dt / PUSH_SECONDS);
    tauRef.current = next;
    setTau(next);
    if (next >= 1) setRunning(false);
  }, running);

  const setup = setupFrom(points, mode);
  const now = intersectionNumbers(intersectionsWithAxis(whitneyCurve(setup, tau, VIEW.xMin - 2, VIEW.xMax + 2, 800)));
  const startCount = intersectionNumbers(intersectionsWithAxis(whitneyCurve(setup, 0, VIEW.xMin - 2, VIEW.xMax + 2, 800)));
  const pierced = mode === 'pierced' && whitneyHeight({ ...setup, peg: null }, points.peg.x, 0) < points.peg.y && points.peg.y < 0;

  const reset = () => {
    setRunning(false);
    setTau(0);
  };
  const changeMode = (m: Mode) => {
    setMode(m);
    reset();
  };

  let message: string;
  if (startCount.geometric === 0) {
    message = 'B does not reach A, so there is nothing to remove. Drag the handle down until B dips below A.';
  } else if (tau === 0) {
    message =
      mode === 'clear'
        ? 'B crosses A twice, once going down (−) and once coming up (+). The shaded region between them is the Whitney disc. Press Play to push B across it.'
        : pierced
          ? 'Another part of A passes through the disc. Press Play to push B across anyway, or drag the piercing point out of the disc first.'
          : 'The piercing point is outside the disc now, so the disc is clear. Press Play, or drag the point back into the shaded region.';
  } else if (tau < 1) {
    message = 'Pushing B across the disc…';
  } else if (now.geometric === 0) {
    message = 'Both intersection points have gone, together. The algebraic count was 0 all along; the trick makes the actual count match it.';
  } else {
    message = `B snagged on the other part of A and wrapped round it: ${now.geometric} intersection points again, a new + and − pair. The trick failed. In five or more dimensions the disc can always be moved off everything else first; in four it often cannot.`;
  }

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none rounded-md"
        aria-label="Two sheets, A and B, crossing at two points. Drag the handle to reshape B; arrow keys move it too."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="The disc"
            options={[
              { value: 'clear', label: 'Clear disc' },
              { value: 'pierced', label: 'Disc pierced by A' },
            ]}
            value={mode}
            onValueChange={changeMode}
          />
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (tau >= 1) setTau(0);
            setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setTau((t) => Math.min(1, Math.round((t + 0.2) * 5) / 5));
          }}
          onReset={reset}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={now.geometric} label="geometric count: points of A ∩ B" alarming={tau >= 1 && now.geometric > 0} tone={now.geometric === 0 ? 'emerald' : undefined} />
          <DemoStat value={now.algebraic} label="algebraic count: sum of the signs" />
          <DemoStat value={`${Math.round(tau * 100)}%`} label="how far B has been pushed" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>sheet A</Key>
          <Key colour={INK.loop}>sheet B</Key>
          <Key colour={INK.accent}>Whitney disc</Key>
          <Key colour={INK.bad}>intersection points, with signs</Key>
        </Legend>
        <DemoNote>
          A cross-section of two surfaces meeting in a 4-dimensional manifold. A point counts + where B crosses A going up and − going down (both read left to right).
          Pushing B can create or destroy points only in + and − pairs, so the algebraic count never changes; the Whitney trick is how the geometric count is brought
          down to match it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
