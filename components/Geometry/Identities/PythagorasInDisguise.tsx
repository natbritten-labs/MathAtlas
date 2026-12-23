'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, add, perp, toDegrees, vec } from '@/lib/geometry/core';
import { pythagoreanSquares, sixSegments, tangentSquares } from '@/lib/geometry/identities';
import { cosDeg, formatDegrees, quadrant, reduceDegrees, sinDeg, unwrapAngle } from '@/lib/geometry/trig';
import { type Board, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { FN, centreOf, clipFar, soft } from './shared';

/**
 * sin²θ + cos²θ = 1 as Pythagoras on the unit circle: squares on the two legs
 * of the triangle under P add up to the unit square on the radius. A second
 * view divides through by cos²θ: the tangent triangle (1, tan θ, sec θ). A
 * third puts all six trigonometric functions on one figure as segments.
 */

type Mode = 'squares' | 'tangent' | 'six';
const MODES: { value: Mode; label: string }[] = [
  { value: 'squares', label: 'sin²θ + cos²θ = 1' },
  { value: 'tangent', label: '1 + tan²θ = sec²θ' },
  { value: 'six', label: 'All six as segments' },
];

const VIEW = { xMin: -2.3, xMax: 2.3, yMin: -2.3, yMax: 2.3 };
const START = 35;
/** Within this many degrees of an axis, P snaps onto it, so 90° itself can be reached by dragging. */
const SNAP = 0.75;

const O = vec(0, 0);
const onCircle = (d: number): Vec => vec(cosDeg(d), sinDeg(d));

function snapToAxis(d: number): number {
  const k = Math.round(d / 90);
  return Math.abs(d - 90 * k) < SNAP ? 90 * k : d;
}

export function PythagorasInDisguise() {
  const [mode, setMode] = useState<Mode>('squares');
  const [degrees, setDegrees] = useState(START);
  const degRef = useRef(degrees);
  degRef.current = degrees;

  const { ref, bind } = useBoard({
    view: VIEW,
    initial: { P: onCircle(START) },
    constrain: (_id, p) => {
      if (Math.hypot(p.x, p.y) < 1e-6) return onCircle(degRef.current);
      const next = snapToAxis(toDegrees(unwrapAngle(degRef.current * DEG, Math.atan2(p.y, p.x))));
      degRef.current = next;
      setDegrees(next);
      return onCircle(next);
    },
    deps: [mode],
    draw: (b) => {
      const d = degRef.current;
      backdrop(b, d);
      if (mode === 'squares') drawSquares(b, d);
      else if (mode === 'tangent') drawTangent(b, d);
      else drawSix(b, d);
      b.handle(onCircle(d), 'P');
    },
  });

  const shown = reduceDegrees(degrees);
  const sq = pythagoreanSquares(degrees);
  const tn = tangentSquares(degrees);
  const six = sixSegments(degrees);
  const q = quadrant(degrees);

  return (
    <DemoFrame embedId="pythagorean-identities">
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Which identity" />
      </DemoControls>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[400px] w-full touch-none sm:h-[460px]"
          aria-label={`A unit circle with the point P at ${formatDegrees(shown, 1)}, showing ${MODES.find((m) => m.value === mode)?.label}. Drag P round the circle, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        {mode === 'squares' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <DemoStat label="θ" value={formatDegrees(shown, 1)} tone="violet" />
              <DemoStat label="cos θ (signed)" value={fixed(sq.P.x, 3)} tone="cyan" />
              <DemoStat label="sin θ (signed)" value={fixed(sq.P.y, 3)} tone="rose" />
              <DemoStat label="sky square + rose square" value={`${fixed(sq.cosArea, 3)} + ${fixed(sq.sinArea, 3)}`} />
              <DemoStat label="their sum, measured" value={fixed(sq.cosArea + sq.sinArea, 3)} tone="emerald" />
            </div>
            <DemoCallout>
              {q === null
                ? 'P is on an axis: one leg has shrunk to nothing, and the other leg is the whole radius, so its square alone is the unit square.'
                : q === 1
                  ? 'Both legs are positive here. The two small squares together have exactly the area of the square on the radius: Pythagoras with hypotenuse 1.'
                  : `In this quadrant ${q === 2 ? 'cos θ is negative' : q === 3 ? 'both cos θ and sin θ are negative' : 'sin θ is negative'}, but a square has no sign: the squares stand on legs of length |cos θ| = ${fixed(Math.abs(sq.P.x), 3)} and |sin θ| = ${fixed(Math.abs(sq.P.y), 3)}, and still add up to 1.`}
            </DemoCallout>
          </>
        )}
        {mode === 'tangent' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <DemoStat label="θ" value={formatDegrees(shown, 1)} tone="violet" />
              <DemoStat label="tan θ (signed)" value={tn ? fixed(tn.tan, 3) : '—'} tone="amber" />
              <DemoStat label="sec θ = 1 ÷ cos θ" value={tn ? fixed(tn.sec, 3) : '—'} tone="fuchsia" />
              <DemoStat label="1 + amber square, measured" value={tn ? fixed(tn.oneArea + tn.tanArea, 3) : '—'} />
              <DemoStat label="fuchsia square, measured" value={tn ? fixed(tn.secArea, 3) : '—'} tone="fuchsia" />
            </div>
            <DemoCallout>
              {!tn
                ? `At ${formatDegrees(shown, 0)} the line OP is parallel to the tangent line x = 1 and never meets it. There is no point T, so tan θ and sec θ are undefined, and so is this identity (cos θ = 0, and the identity is sin²θ + cos²θ = 1 divided by cos²θ).`
                : Math.abs(tn.tan) > 1.4
                  ? `The squares have grown past the edge of the picture (tan θ = ${fixed(tn.tan, 2)}); the readouts still measure them. As θ nears 90°, T runs off up the tangent line without limit.`
                  : 'Extend OP until it meets the tangent line x = 1 at T. The triangle OAT has legs 1 and tan θ and hypotenuse sec θ, and its squares obey Pythagoras like any other.'}
            </DemoCallout>
          </>
        )}
        {mode === 'six' && (
          <>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              <DemoStat label="|sin θ| = QP" value={fixed(six.sin, 3)} tone="rose" />
              <DemoStat label="|cos θ| = OQ" value={fixed(six.cos, 3)} tone="cyan" />
              <DemoStat label="|tan θ| = PE" value={six.tan === null ? '—' : fixed(six.tan, 3)} tone="amber" />
              <DemoStat label="|cot θ| = PF" value={six.cot === null ? '—' : fixed(six.cot, 3)} />
              <DemoStat label="|sec θ| = OE" value={six.sec === null ? '—' : fixed(six.sec, 3)} tone="fuchsia" />
              <DemoStat label="|csc θ| = OF" value={six.csc === null ? '—' : fixed(six.csc, 3)} tone="emerald" />
            </div>
            <DemoCallout>
              {six.E === null
                ? `At ${formatDegrees(shown, 0)} the tangent at P is horizontal and never meets the x-axis: tan θ and sec θ are undefined. The triangle OPF still gives 1 + cot²θ = csc²θ.`
                : six.F === null
                  ? `At ${formatDegrees(shown, 0)} the tangent at P is vertical and never meets the y-axis: cot θ and csc θ are undefined. The triangle OPE still gives 1 + tan²θ = sec²θ.`
                  : `The radius OP is at right angles to the tangent, so OPE and OPF are right triangles with a leg of 1: OP² + PE² = ${fixed(1 + six.tan! ** 2, 3)} and OE² = ${fixed(six.sec! ** 2, 3)}; OP² + PF² = ${fixed(1 + six.cot! ** 2, 3)} and OF² = ${fixed(six.csc! ** 2, 3)}.`}
            </DemoCallout>
          </>
        )}
        <Legend>
          {mode === 'squares' && (
            <>
              <Key colour={FN.cos}>cos θ and its square</Key>
              <Key colour={FN.sin}>sin θ and its square</Key>
              <Key colour={INK.result}>the unit square on the radius</Key>
            </>
          )}
          {mode === 'tangent' && (
            <>
              <Key colour={INK.measured}>the side OA = 1 and its square</Key>
              <Key colour={FN.tan}>tan θ = AT and its square</Key>
              <Key colour={FN.sec}>sec θ = OT and its square</Key>
            </>
          )}
          {mode === 'six' && (
            <>
              <Key colour={FN.sin}>sin</Key>
              <Key colour={FN.cos}>cos</Key>
              <Key colour={FN.tan}>tan, along the tangent to the x-axis</Key>
              <Key colour={FN.cot}>cot, along the tangent to the y-axis</Key>
              <Key colour={FN.sec}>sec, from O to E (drawn just below the axis)</Key>
              <Key colour={FN.csc}>csc, from O to F (drawn just beside the axis)</Key>
            </>
          )}
          <Key colour={INK.handle}>P, drag it</Key>
        </Legend>
        <DemoNote>
          Drag the blue point P round the circle of radius 1 (it snaps onto the axes within ¾°, so 90° can be reached).
          θ is measured anticlockwise from the positive x-axis. Areas and lengths are measured from the drawn figure;
          the signed values of cos θ, sin θ, tan θ and sec θ are the coordinates they come from. The six segments are
          lengths: their signs come from the quadrant.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Grid, axes, the circle and the angle θ. */
function backdrop(b: Board, d: number) {
  b.grid(0.5);
  b.axes(0.5);
  b.circle(O, 1, { colour: INK.measured, width: 1.25 });
  const r = reduceDegrees(d);
  if (r > 0.5) {
    b.arc(O, 0.22, 0, r * DEG, { colour: INK.angle, width: 2 });
    const mid = (r / 2) * DEG;
    b.text(vec(0.36 * Math.cos(mid), 0.36 * Math.sin(mid)), 'θ', { colour: INK.angle, align: 'center', dy: 4 });
  }
}

function drawSquares(b: Board, d: number) {
  const s = pythagoreanSquares(d);
  b.polygon(s.radiusSquare, { fill: soft(INK.result, 0.14), colour: INK.result, width: 1.25, dash: [5, 4] });
  b.polygon(s.cosSquare, { fill: soft(FN.cos, 0.28), colour: FN.cos, width: 1.5 });
  b.polygon(s.sinSquare, { fill: soft(FN.sin, 0.28), colour: FN.sin, width: 1.5 });
  b.segment(O, s.P, { colour: INK.measured, width: 2 });
  b.segment(O, s.Q, { colour: FN.cos, width: 3.5 });
  b.segment(s.Q, s.P, { colour: FN.sin, width: 3.5 });
  if (Math.abs(s.P.x) > 0.06 && Math.abs(s.P.y) > 0.06) b.angle(s.Q, O, s.P, { colour: INK.measured, radiusPx: 11 });
  b.text(centreOf(s.radiusSquare), '1', { colour: INK.result, align: 'center', dy: 4 });
  if (s.cosArea > 0.03) b.text(centreOf(s.cosSquare), 'cos²θ', { colour: FN.cos, align: 'center', dy: 4 });
  if (s.sinArea > 0.03) b.text(centreOf(s.sinSquare), 'sin²θ', { colour: FN.sin, align: 'center', dy: 4 });
}

function drawTangent(b: Board, d: number) {
  const t = tangentSquares(d);
  const P = onCircle(d);
  // The tangent line x = 1 and the line OP, extended both ways.
  b.line(vec(1, -1), vec(1, 1), { colour: FN.tan, width: 1, dash: [4, 4] });
  b.line(O, P, { colour: INK.construct, width: 1 });
  b.text(vec(1, VIEW.yMin + 0.1), 'x = 1', { colour: FN.tan, dx: 5, dy: -4 });
  if (!t) {
    b.segment(O, P, { colour: INK.measured, width: 2 });
    return;
  }
  b.polygon(t.secSquare, { fill: soft(FN.sec, 0.16), colour: FN.sec, width: 1.25, dash: [5, 4] });
  b.polygon(t.oneSquare, { fill: soft(INK.measured, 0.16), colour: INK.measured, width: 1.25 });
  b.polygon(t.tanSquare, { fill: soft(FN.tan, 0.26), colour: FN.tan, width: 1.5 });
  b.segment(O, P, { colour: INK.measured, width: 1.5 });
  b.segment(O, t.A, { colour: INK.measured, width: 3.5 });
  b.segment(t.A, t.T, { colour: FN.tan, width: 3.5 });
  b.segment(O, t.T, { colour: FN.sec, width: 3 });
  if (Math.abs(t.T.y) > 0.08) b.angle(t.A, O, t.T, { colour: INK.measured, radiusPx: 11 });
  b.point(t.T, FN.tan, 4);
  b.text(t.T, 'T', { colour: FN.tan, dx: 7, dy: t.T.y >= 0 ? -6 : 14 });
  b.text(t.A, 'A', { colour: INK.text, dx: 6, dy: t.T.y >= 0 ? 14 : -6 });
  b.text(centreOf(t.oneSquare), '1', { colour: INK.measured, align: 'center', dy: 4 });
  if (t.tanArea > 0.04) b.text(centreOf(t.tanSquare), 'tan²θ', { colour: FN.tan, align: 'center', dy: 4 });
  b.text(centreOf(t.secSquare), 'sec²θ', { colour: FN.sec, align: 'center', dy: 4 });
}

function drawSix(b: Board, d: number) {
  const s = sixSegments(d);
  const { P, Q, E, F } = s;
  const off = 5 / b.scale;
  b.line(P, add(P, perp(P)), { colour: INK.construct, width: 1 });
  b.segment(O, P, { colour: INK.measured, width: 2 });
  b.text(vec(P.x / 2, P.y / 2), '1', { colour: INK.muted, align: 'center', dx: -8 * Math.sign(P.y || 1), dy: 8 * Math.sign(P.x || 1) });
  if (E) {
    const e = clipFar(P, E);
    b.segment(vec(0, -off), vec(clipFar(O, E).x, -off), { colour: FN.sec, width: 3 });
    b.segment(P, e, { colour: FN.tan, width: 3.5 });
    if (Math.abs(E.x) < 2.2) {
      b.point(E, FN.sec, 4);
      b.text(E, 'E', { colour: FN.sec, align: 'center', dy: 20 });
    }
    labelSegment(b, P, e, 'tan', FN.tan);
    if (Math.abs(E.x) < 2.2) b.text(vec(E.x / 2, 0), 'sec', { colour: FN.sec, align: 'center', dy: 28 });
  }
  if (F) {
    const f = clipFar(P, F);
    b.segment(vec(-off, 0), vec(-off, clipFar(O, F).y), { colour: FN.csc, width: 3 });
    b.segment(P, f, { colour: FN.cot, width: 3.5 });
    if (Math.abs(F.y) < 2.2) {
      b.point(F, FN.csc, 4);
      b.text(F, 'F', { colour: FN.csc, align: 'right', dx: -10, dy: 4 });
      b.text(vec(0, F.y / 2), 'csc', { colour: FN.csc, align: 'right', dx: -10, dy: 4 });
    }
    labelSegment(b, P, f, 'cot', FN.cot);
  }
  b.segment(O, Q, { colour: FN.cos, width: 3.5 });
  b.segment(Q, P, { colour: FN.sin, width: 3.5 });
  if (s.cos > 0.12) b.text(vec(Q.x / 2, 0), 'cos', { colour: FN.cos, align: 'center', dy: P.y >= 0 ? -6 : 14 });
  if (s.sin > 0.12) b.text(vec(Q.x, P.y / 2), 'sin', { colour: FN.sin, align: P.x >= 0 ? 'left' : 'right', dx: P.x >= 0 ? 5 : -5, dy: 4 });
}

/** A name at the middle of the visible part of a segment, pushed off it to the outside of the circle. */
function labelSegment(b: Board, a: Vec, c: Vec, text: string, colour: string) {
  const m = vec((a.x + c.x) / 2, (a.y + c.y) / 2);
  if (Math.max(Math.abs(m.x), Math.abs(m.y)) > 2.2 || Math.hypot(c.x - a.x, c.y - a.y) < 0.12) return;
  const r = Math.hypot(m.x, m.y) || 1;
  b.text(m, text, { colour, align: 'center', dx: (m.x / r) * 14, dy: -(m.y / r) * 14 + 4 });
}
