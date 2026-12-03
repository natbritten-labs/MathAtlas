'use client';

import React, { useEffect, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type Vec, add, dist, heading, polar, vec } from '@/lib/geometry/core';
import { clampPolarAngle, directrixX, focusDirectrixCurves, polarRadius } from '@/lib/geometry/conics';
import { useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { num, units } from './format';

/**
 * Focus and directrix: the points whose distance to F is e times their
 * distance to a line. One slider, e, runs through ellipse, parabola and
 * hyperbola. The semi-latus rectum ℓ is held fixed, so the directrix sits
 * ℓ/e from the focus and goes off to infinity as e → 0, leaving a circle.
 */

const VIEW = { xMin: -4.5, xMax: 4.5, yMin: -3.2, yMax: 3.2 };
const F: Vec = vec(0.3, 0);
const ELL = 1.2;
/** The dragged point stays within this distance of the focus, so it stays on the canvas. */
const REACH = 3;

type Id = 'P';

function kindOf(e: number): string {
  if (e < 1e-9) return 'Circle';
  if (Math.abs(e - 1) < 1e-9) return 'Parabola';
  return e < 1 ? 'Ellipse' : 'Hyperbola';
}

/** The point of the near branch in the direction of p from F (as near as the reach allows). */
function onCurve(e: number, p: Vec): Vec {
  const th = clampPolarAngle(ELL, e, heading(F, p), REACH);
  return add(F, polar(polarRadius(ELL, e, th) ?? ELL, th));
}

export function DirectrixPanel() {
  const [e, setE] = useState(0.6);
  const k = directrixX(ELL, e);
  const lineX = k === null ? null : F.x + k;

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { P: onCurve(0.6, add(F, polar(1.6, 2.1))) },
    constrain: (_id, p) => onCurve(e, p),
    deps: [e],
    draw: (b, pts) => {
      b.grid(1);
      for (const curve of focusDirectrixCurves(ELL, e, 14)) {
        b.path(
          curve.map((q) => add(F, q)),
          { colour: INK.result, width: 3 },
        );
      }
      const P = onCurve(e, pts.P);
      const visibleLine = lineX !== null && lineX < b.visible.xMax;
      if (lineX !== null && visibleLine) {
        b.line(vec(lineX, 0), vec(lineX, 1), { colour: INK.measured, width: 2 });
        b.text(vec(lineX, b.visible.yMax), 'directrix', { colour: INK.measured, dx: 6, dy: 14 });
        const D = vec(lineX, P.y);
        b.segment(P, D, { colour: SIDES[1], width: 2.5 });
        b.angle(D, P, vec(lineX, P.y + 1), { colour: INK.angle, radiusPx: 9, right: true });
        b.point(D, SIDES[1], 3.5);
        b.text(D, 'D', { colour: SIDES[1], dx: 8, dy: 4 });
      } else {
        b.text(vec(b.visible.xMax, b.visible.yMax), lineX === null ? 'directrix at infinity →' : `directrix ${num(k, 1)} units from F →`, {
          colour: INK.muted,
          align: 'right',
          dx: -8,
          dy: 16,
        });
      }
      b.segment(P, F, { colour: SIDES[0], width: 2.5 });
      b.point(F, INK.tangent, 5.5);
      b.text(F, 'F', { colour: INK.tangent, align: 'center', dy: 18 });
      b.handle(P, 'P');
    },
  });

  // Keep the stored point on the curve, so the handle is grabbed where it is drawn.
  useEffect(() => {
    setPoints((old) => {
      const next = onCurve(e, old.P);
      return next.x !== old.P.x || next.y !== old.P.y ? { P: next } : old;
    });
  }, [e, setPoints]);

  const P = onCurve(e, points.P);
  const pf = dist(P, F);
  const pd = lineX === null ? null : Math.abs(lineX - P.x);
  const kind = kindOf(e);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none sm:h-[380px]"
          aria-label={`A focus F and a directrix line; the curve of points with PF equal to ${num(e, 2)} times PD is ${kind.toLowerCase()}. Drag P along the curve, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Eccentricity e" value={e} min={0} max={2.5} step={0.01} onValueChange={setE} displayValue={num(e, 2)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="the curve" value={kind} tone="emerald" />
          <DemoStat label="PF, measured" value={units(pf)} tone="cyan" />
          <DemoStat label="PD, measured" value={pd === null ? '— (no directrix)' : units(pd)} tone="rose" />
          <DemoStat label="PF / PD, measured" value={pd !== null && pd > 1e-9 ? num(pf / pd, 2) : '—'} />
          <DemoStat label="e, set" value={num(e, 2)} tone="teal" />
        </div>
        {e < 1e-9 && (
          <DemoCallout tone="blue">
            {`At e = 0 the directrix has gone off to infinity (it sits ℓ/e from F, and ℓ is held at ${ELL} units), and every point is the same distance ℓ from F: a circle.`}
          </DemoCallout>
        )}
        {kind === 'Parabola' && (
          <DemoCallout tone="blue">At e = 1 every point is exactly as far from F as from the line: a parabola, the boundary between closed and open curves.</DemoCallout>
        )}
        {e > 1 && (
          <DemoCallout tone="blue">
            Past e = 1 the curve opens out into a hyperbola, and a second branch appears on the far side of the directrix: its points obey PF = e · PD too.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.result}>PF = e · PD</Key>
          <Key colour={SIDES[0]}>PF, to the focus</Key>
          <Key colour={SIDES[1]}>PD, square to the directrix</Key>
        </Legend>
        <DemoNote>
          Slide e and drag P along the near branch. The distance from F straight through to the curve at right angles to the axis
          (ℓ = {ELL} units) is held fixed, so the directrix moves as e changes. Lengths are measured from the drawing; PF / PD
          should match e to the digits shown.
        </DemoNote>
      </DemoControls>
    </>
  );
}
