'use client';

import React, { useRef, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { contourSegments } from '@/components/Calculus/shared/three';
import { ActionButton } from '@/components/shared/DemoControls';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { ballStep, quadForm, spectral2, type Ball, type Definiteness } from '@/lib/linear-algebra/quadratic-forms';
import { INK, useAnimationLoop } from '../shared/canvas';
import type { BallSpot } from './FormSurface3D';
import { HALF, contourLevels, zeroDirections } from './forms';

/**
 * The contour map of xᵀAx seen from above: ellipses for a bowl or a dome, hyperbolas for a saddle,
 * parallel lines for a trough. Sky contours are positive heights, rose negative; the white dashed
 * lines are where the form is zero; the eigenvector axes are yellow. The ball can be dragged, or
 * dropped anywhere with a tap; let go and it rolls downhill with a little friction.
 */

const VIEW = { xMin: -HALF - 0.1, xMax: HALF + 0.1, yMin: -HALF - 0.1, yMax: HALF + 0.1 };
const FRICTION = 0.9;
const H = 1 / 240;
const START: P = { x: 1.1, y: 0.7 };

type Outcome = 'waiting' | 'rolling' | 'bottom' | 'balanced' | 'edge' | 'valley' | 'flat';

export function ContourBoard({ a, b, c, kind, ball }: { a: number; b: number; c: number; kind: Definiteness; ball: React.MutableRefObject<BallSpot> }) {
  const A: Matrix = [
    [a, b],
    [b, c],
  ];
  const sp = spectral2(a, b, c);
  const [rolling, setRolling] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>('waiting');
  const velocity = useRef<[number, number]>([0, 0]);
  const trail = useRef<P[]>([]);
  const clock = useRef(0);
  const elapsed = useRef(0);

  const { ref, points, setPoints, bind } = useBoard<'ball'>({
    view: VIEW,
    initial: { ball: START },
    constrain: (_id, p) => {
      setRolling(false);
      setOutcome('waiting');
      trail.current = [];
      const q = { x: Math.max(-HALF, Math.min(HALF, p.x)), y: Math.max(-HALF, Math.min(HALF, p.y)) };
      ball.current = q;
      return q;
    },
    onDragEnd: () => release(),
    onTap: (p) => {
      const q = { x: Math.max(-HALF, Math.min(HALF, p.x)), y: Math.max(-HALF, Math.min(HALF, p.y)) };
      ball.current = q;
      setPoints({ ball: q });
      trail.current = [];
      release();
    },
    draw: (bd, pts) => {
      const o = { x: 0, y: 0 };
      bd.grid(0.5, 'rgba(148, 163, 184, 0.12)');
      bd.axes(undefined, 'rgba(148, 163, 184, 0.35)');
      const raw = (x: number, y: number) => quadForm(A, [x, y]);
      for (const { level, segments } of contourSegments(raw, [-HALF, HALF], [-HALF, HALF], contourLevels(A), 90)) {
        const ctx = bd.ctx;
        ctx.save();
        ctx.strokeStyle = level > 0 ? INK.positive : INK.negative;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          const [sx0, sy0] = bd.toScreen({ x: x0, y: y0 });
          const [sx1, sy1] = bd.toScreen({ x: x1, y: y1 });
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx1, sy1);
        }
        ctx.stroke();
        ctx.restore();
      }
      for (const d of zeroDirections(sp.values, sp.q1, sp.q2)) bd.line(o, { x: d[0], y: d[1] }, { colour: 'rgba(255, 255, 255, 0.7)', width: 1.4, dash: [6, 5] });
      [sp.q1, sp.q2].forEach((q, k) => {
        bd.line(o, { x: q[0], y: q[1] }, { colour: 'rgba(250, 204, 21, 0.75)', width: 1.6 });
        bd.text({ x: q[0] * 1.35, y: q[1] * 1.35 }, `q_${k + 1}`, { colour: INK.eigen, dx: 6, dy: -8 });
      });
      bd.angle(o, { x: sp.q1[0], y: sp.q1[1] }, { x: sp.q2[0], y: sp.q2[1] }, { colour: INK.eigen, radiusPx: 12 });
      if (trail.current.length > 1) bd.path(trail.current, { colour: 'rgba(255, 255, 255, 0.45)', width: 1.5 });
      bd.handle(pts.ball, undefined, '#ffffff');
    },
    deps: [a, b, c, rolling],
  });

  function release() {
    velocity.current = [0, 0];
    clock.current = 0;
    elapsed.current = 0;
    setOutcome('rolling');
    setRolling(true);
  }

  useAnimationLoop((dt) => {
    clock.current += dt;
    elapsed.current += dt;
    let state: Ball = { x: [ball.current.x, ball.current.y], v: velocity.current };
    let guard = 0;
    while (clock.current >= H && guard++ < 60) {
      clock.current -= H;
      state = ballStep(A, state, H, FRICTION, HALF);
    }
    velocity.current = [state.v[0], state.v[1]];
    const p = { x: state.x[0], y: state.x[1] };
    ball.current = p;
    trail.current.push(p);
    if (trail.current.length > 400) trail.current.shift();
    setPoints({ ball: p });
    const speed = Math.hypot(state.v[0], state.v[1]);
    const g = [2 * (a * p.x + b * p.y), 2 * (b * p.x + c * p.y)];
    const atEdge = Math.abs(p.x) >= HALF - 1e-9 || Math.abs(p.y) >= HALF - 1e-9;
    // Stopped: still, and either on flat ground or pinned against the edge of the map.
    const still = speed < 2e-3 && (Math.hypot(g[0], g[1]) < 5e-3 || atEdge);
    if (still || elapsed.current > 25) {
      setRolling(false);
      setOutcome(
        atEdge
          ? 'edge'
          : kind === 'positive definite'
            ? 'bottom'
            : kind === 'positive semi-definite'
              ? 'valley'
              : kind === 'zero'
                ? 'flat'
                : 'balanced',
      );
    }
  }, rolling);

  const spot = points.ball;
  const message: Record<Outcome, string> = {
    waiting: 'Drag the white ball, or tap anywhere on the map, and let go.',
    rolling: `Rolling… height xᵀAx = ${fmt(quadForm(A, [spot.x, spot.y]), 2)}`,
    bottom: 'Settled at the bottom of the bowl, the origin: a positive definite form has its minimum there, and only there.',
    balanced: `Balanced at (${fmt(spot.x, 2)}, ${fmt(spot.y, 2)}), where the slope is zero but the ground falls away nearby: a balance point, not a minimum. Nudge it and it leaves.`,
    flat: 'The zero form is flat everywhere, so the ball stays wherever it is put.',
    edge: 'Rolled off the edge of the map: the surface keeps falling in some direction, so there is no bottom to find.',
    valley: `Came to rest at (${fmt(spot.x, 2)}, ${fmt(spot.y, 2)}), on the flat line where the form is 0: a trough has a whole line of lowest points.`,
  };

  return (
    <div className="flex flex-col">
      <canvas
        ref={ref}
        {...bind}
        className="h-[340px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="Contour map of x transpose A x seen from above, with the eigenvector axes and a ball. Drag the ball or tap to drop it; it rolls downhill."
      />
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 px-3 py-2 text-xs text-muted-foreground">
        <span className="min-w-0 flex-1" aria-live="polite">
          {message[outcome]}
        </span>
        <ActionButton
          onClick={() => {
            ball.current = START;
            trail.current = [];
            setPoints({ ball: START });
            release();
          }}
        >
          Drop the ball
        </ActionButton>
      </div>
    </div>
  );
}
