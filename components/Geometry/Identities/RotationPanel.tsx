'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, toDegrees, vec } from '@/lib/geometry/core';
import { rotationDeg, twoRotations } from '@/lib/geometry/identities';
import { cosDeg, formatDegrees, sinDeg } from '@/lib/geometry/trig';
import { type Board, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { FN } from './shared';

/**
 * Rotating the point (1, 0) by α and then by β lands where one rotation by
 * α + β does. Writing the second rotation as a matrix acting on (cos α, sin α)
 * gives the addition formulas, for any angles at all.
 */

const VIEW = { xMin: -1.55, xMax: 1.55, yMin: -1.45, yMax: 1.45 };
const START = { alpha: 50, beta: 110 };
const O = vec(0, 0);
const A = vec(1, 0);

/** An angle in degrees brought into (−180, 180]. */
function wrap180(d: number): number {
  let r = ((d % 360) + 360) % 360;
  if (r > 180) r -= 360;
  return r;
}

const onCircle = (d: number): Vec => vec(cosDeg(d), sinDeg(d));

export function RotationPanel() {
  const [alpha, setAlpha] = useState(START.alpha);
  const [beta, setBeta] = useState(START.beta);
  const angles = useRef({ alpha, beta });
  angles.current = { alpha, beta };

  const { ref, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { P1: onCircle(START.alpha), P2: onCircle(START.alpha + START.beta) },
    constrain: (id, p) => {
      const a = angles.current;
      if (Math.hypot(p.x, p.y) < 1e-6) return id === 'P1' ? onCircle(a.alpha) : onCircle(a.alpha + a.beta);
      const heading = Math.round(toDegrees(Math.atan2(p.y, p.x)));
      if (id === 'P1') {
        const next = wrap180(heading);
        angles.current = { ...a, alpha: next };
        setAlpha(next);
        return onCircle(next);
      }
      // Keep β continuous rather than jumping when the drag crosses the back of the circle.
      const raw = wrap180(heading - a.alpha - a.beta) + a.beta;
      const next = Math.max(-180, Math.min(180, raw));
      angles.current = { ...a, beta: next };
      setBeta(next);
      return onCircle(a.alpha + next);
    },
    draw: (b) => drawRotations(b, angles.current.alpha, angles.current.beta),
  });

  useEffect(() => {
    setPoints({ P1: onCircle(alpha), P2: onCircle(alpha + beta) });
  }, [alpha, beta, setPoints]);

  const { first, second, direct } = twoRotations(alpha, beta);
  const R = rotationDeg(beta);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[360px] w-full touch-none sm:h-[420px]"
          aria-label={`The unit circle: (1, 0) rotated by α = ${alpha}° to P₁, then by β = ${beta}° to P₂. Drag P₁ and P₂, or focus the picture and use the arrow keys (Space switches handle).`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="α" value={alpha} displayValue={formatDegrees(alpha, 0)} min={-180} max={180} onValueChange={setAlpha} tone="violet" />
          <LabeledSlider label="β" value={beta} displayValue={formatDegrees(beta, 0)} min={-180} max={180} onValueChange={setBeta} />
        </div>
        <div className="space-y-2 overflow-x-auto rounded-lg border border-white/10 p-3 font-mono text-xs tabular-nums sm:text-sm">
          <div className="flex min-w-max items-center gap-2">
            <span className="w-24 shrink-0 text-muted-foreground">First, α:</span>
            <span>(1, 0) →</span>
            <span>
              (cos α, sin α) = ({fixed(first.x, 3)}, {fixed(first.y, 3)})
            </span>
          </div>
          <div className="flex min-w-max items-center gap-2">
            <span className="w-24 shrink-0 text-muted-foreground">Then β:</span>
            <Matrix a={R.a} b={R.c} c={R.b} d={R.d} />
            <span>×</span>
            <span className="inline-grid grid-rows-2 border-x border-white/40 px-1.5 text-center leading-tight">
              <span>{fixed(first.x, 3)}</span>
              <span>{fixed(first.y, 3)}</span>
            </span>
            <span>=</span>
            <span className="inline-grid grid-rows-2 border-x border-white/40 px-1.5 leading-tight">
              <span style={{ color: FN.cos }}>cos β cos α − sin β sin α = {fixed(second.x, 3)}</span>
              <span style={{ color: FN.sin }}>sin β cos α + cos β sin α = {fixed(second.y, 3)}</span>
            </span>
          </div>
          <div className="flex min-w-max items-center gap-2">
            <span className="w-24 shrink-0 text-muted-foreground">At once, α + β:</span>
            <span>
              (cos(α + β), sin(α + β)) = ({fixed(direct.x, 3)}, {fixed(direct.y, 3)})
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="α + β" value={formatDegrees(alpha + beta, 0)} tone="emerald" />
          <DemoStat label="x after two steps" value={fixed(second.x, 4)} tone="cyan" />
          <DemoStat label="cos(α + β), directly" value={fixed(direct.x, 4)} tone="teal" />
          <DemoStat label="y after two steps vs sin(α + β)" value={`${fixed(second.y, 4)} vs ${fixed(direct.y, 4)}`} tone="rose" />
        </div>
        <DemoCallout>
          Two turns make one turn, so the two routes land on the same point for any α and β: negative, obtuse or reflex.
          Reading off the coordinates gives cos(α + β) = cos α cos β − sin α sin β and sin(α + β) = sin α cos β + cos α sin β.
          {Math.abs(alpha + beta) > 180 ? ` Here α + β = ${formatDegrees(alpha + beta, 0)}, more than half a turn, and nothing changes.` : ''}
        </DemoCallout>
        <Legend>
          <Key colour={INK.angle}>the first rotation, α</Key>
          <Key colour={INK.other}>the second rotation, β</Key>
          <Key colour={INK.result} dashed>
            one rotation by α + β
          </Key>
          <Key colour={FN.cos}>cos(α + β)</Key>
          <Key colour={FN.sin}>sin(α + β)</Key>
          <Key colour={INK.handle}>P₁ and P₂, drag them</Key>
        </Legend>
        <DemoNote>
          A rotation by β about O sends (x, y) to (x cos β − y sin β, x sin β + y cos β); that is the matrix above. Apply it to
          the point P₁ = (cos α, sin α) that the first rotation made. Angles are anticlockwise when positive. The values
          shown are computed; the figure is drawn from the same numbers.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A 2 × 2 matrix [[a, b], [c, d]] with brackets. */
function Matrix({ a, b, c, d }: { a: number; b: number; c: number; d: number }) {
  return (
    <span className="inline-grid grid-cols-2 gap-x-2 border-x border-white/40 px-1.5 text-right leading-tight">
      <span>{fixed(a, 3)}</span>
      <span>{fixed(b, 3)}</span>
      <span>{fixed(c, 3)}</span>
      <span>{fixed(d, 3)}</span>
    </span>
  );
}

/** An arc from angle a0 sweeping by `sweep` degrees (either way). */
function sweepArc(b: Board, r: number, a0: number, sweep: number, colour: string, dash?: number[]) {
  if (Math.abs(sweep) < 0.5) return;
  const lo = Math.min(a0, a0 + sweep) * DEG;
  const hi = Math.max(a0, a0 + sweep) * DEG;
  b.arc(O, r, lo, hi, { colour, width: 2.5, dash });
  const end = onCircle(a0 + sweep);
  const before = onCircle(a0 + sweep - Math.sign(sweep) * Math.min(6, Math.abs(sweep) / 2));
  b.arrow(vec(before.x * r, before.y * r), vec(end.x * r, end.y * r), colour, 2);
}

function drawRotations(b: Board, alpha: number, beta: number) {
  const P1 = onCircle(alpha);
  const P2 = onCircle(alpha + beta);
  b.grid(0.5);
  b.axes(0.5);
  b.circle(O, 1, { colour: INK.measured, width: 1.25 });
  // One rotation by α + β, dashed, reduced to a single turn either way.
  sweepArc(b, 0.32, 0, wrap180(alpha + beta), INK.result, [5, 4]);
  sweepArc(b, 0.72, 0, alpha, INK.angle);
  sweepArc(b, 0.86, alpha, beta, INK.other);
  // Coordinates of P₂.
  b.segment(vec(P2.x, 0), P2, { colour: FN.sin, width: 3 });
  b.segment(O, vec(P2.x, 0), { colour: FN.cos, width: 3 });
  b.segment(O, P1, { colour: INK.angle, width: 1.5 });
  b.segment(O, P2, { colour: INK.measured, width: 2 });
  b.point(A, INK.text, 4);
  b.text(A, '(1, 0)', { colour: INK.text, dx: 6, dy: 16 });
  const m1 = onCircle(alpha / 2);
  if (Math.abs(alpha) > 8) b.text(vec(m1.x * 0.6, m1.y * 0.6), 'α', { colour: INK.angle, align: 'center', dy: 4 });
  const m2 = onCircle(alpha + beta / 2);
  if (Math.abs(beta) > 8) b.text(vec(m2.x * 1.0, m2.y * 1.0), 'β', { colour: INK.other, align: 'center', dx: m2.x * 14, dy: -m2.y * 14 + 4 });
  b.handle(P1, 'P₁');
  b.handle(P2, 'P₂', INK.handle);
}
