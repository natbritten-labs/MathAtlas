'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, toDegrees, vec } from '@/lib/geometry/core';
import { type RectangleProof, rectangleProof } from '@/lib/geometry/identities';
import { cosDeg, sinDeg } from '@/lib/geometry/trig';
import { type Board, useBoard } from '../shared/board';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { FN, soft } from './shared';

/**
 * The rectangle proof of the addition formulas. A right triangle with
 * hypotenuse 1 and angle β sits on a right triangle with angle α, and the
 * rectangle around them has the products sin α cos β, cos α sin β, … along its
 * sides. Opposite sides of a rectangle are equal, and that is the theorem.
 */

/** The largest α + β the picture allows, in degrees. */
const MAX_SUM = 89;
const VIEW = { xMin: -0.62, xMax: 1.62, yMin: -0.22, yMax: 1.18 };
const START = { alpha: 30, beta: 25 };

export function RectanglePanel() {
  const [alpha, setAlpha] = useState(START.alpha);
  const [beta, setBeta] = useState(START.beta);
  const [mistake, setMistake] = useState(false);
  const angles = useRef({ alpha, beta });
  angles.current = { alpha, beta };

  const figure = rectangleProof(alpha, beta) as RectangleProof;

  const { ref, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { Q: figure.Q, P: figure.P },
    constrain: (id, p) => {
      const a = angles.current;
      const heading = toDegrees(Math.atan2(p.y, p.x));
      if (!Number.isFinite(heading) || Math.hypot(p.x, p.y) < 1e-6) return id === 'Q' ? figure.Q : figure.P;
      if (id === 'Q') {
        const next = Math.round(clamp(heading, 0, MAX_SUM - a.beta));
        angles.current = { ...a, alpha: next };
        setAlpha(next);
        return (rectangleProof(next, a.beta) as RectangleProof).Q;
      }
      const sum = Math.round(clamp(heading, a.alpha, MAX_SUM));
      angles.current = { ...a, beta: sum - a.alpha };
      setBeta(sum - a.alpha);
      return (rectangleProof(a.alpha, sum - a.alpha) as RectangleProof).P;
    },
    draw: (b) => {
      const f = rectangleProof(angles.current.alpha, angles.current.beta);
      if (f) drawRectangle(b, f, angles.current.alpha, angles.current.beta);
    },
  });

  // Keep both handles where the figure puts them (moving Q moves P too).
  useEffect(() => {
    const f = rectangleProof(alpha, beta);
    if (f) setPoints({ Q: f.Q, P: f.P });
  }, [alpha, beta, setPoints]);

  const changeAlpha = (v: number) => {
    setAlpha(v);
    if (v + beta > MAX_SUM) setBeta(MAX_SUM - v);
  };
  const changeBeta = (v: number) => {
    setBeta(v);
    if (alpha + v > MAX_SUM) setAlpha(MAX_SUM - v);
  };

  const sa = sinDeg(alpha);
  const ca = cosDeg(alpha);
  const sb = sinDeg(beta);
  const cb = cosDeg(beta);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[380px] w-full touch-none sm:h-[440px]"
          aria-label={`The rectangle proof with α = ${alpha}° and β = ${beta}°. Drag Q to change α and P to change β, or focus the picture and use the arrow keys (Space switches between Q and P).`}
        />
      </div>
      {mistake && <MistakeBars alpha={alpha} beta={beta} />}
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="α" value={alpha} displayValue={`${alpha}°`} min={0} max={MAX_SUM} onValueChange={changeAlpha} tone="violet" />
          <LabeledSlider label="β" value={beta} displayValue={`${beta}°`} min={0} max={MAX_SUM} onValueChange={changeBeta} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={mistake} onPressedChange={setMistake}>
            The tempting mistake
          </ToggleButton>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat label="left side OU, measured" value={fixed(figure.left, 4)} tone="rose" />
          <DemoStat label="right side RQ + QT, measured" value={`${fixed(figure.rightLower, 4)} + ${fixed(figure.rightUpper, 4)} = ${fixed(figure.rightLower + figure.rightUpper, 4)}`} tone="rose" />
          <DemoStat label="sin α cos β + cos α sin β, computed" value={fixed(sa * cb + ca * sb, 4)} tone="teal" />
          <DemoStat label="top-left UP, measured" value={fixed(figure.topLeft, 4)} tone="cyan" />
          <DemoStat label="bottom OR − top-right PT, measured" value={`${fixed(figure.bottom, 4)} − ${fixed(figure.topRight, 4)} = ${fixed(figure.bottom - figure.topRight, 4)}`} tone="cyan" />
          <DemoStat label="cos α cos β − sin α sin β, computed" value={fixed(ca * cb - sa * sb, 4)} tone="teal" />
        </div>
        <DemoCallout>
          {mistake
            ? alpha === 0 || beta === 0
              ? 'With one angle 0, sin α + sin β happens to equal sin(α + β). Move both sliders away from 0 and the two bars come apart.'
              : `sin α + sin β = ${fixed(sa + sb, 4)}, but sin(α + β) = ${fixed(figure.left, 4)}: too big by ${fixed(sa + sb - figure.left, 4)}. The rectangle shows why: each sine gets multiplied by the other angle’s cosine, which is less than 1.`
            : 'The left side and the right side of a rectangle are equal: sin(α + β) = sin α cos β + cos α sin β. The top and bottom are equal too: cos(α + β) + sin α sin β = cos α cos β.'}
        </DemoCallout>
        <Legend>
          <Key colour={FN.sin}>vertical sides: they add up to sin(α + β)</Key>
          <Key colour={FN.cos}>horizontal sides: cos(α + β) and the products</Key>
          <Key colour={INK.angle}>α (appearing twice)</Key>
          <Key colour={INK.other}>β</Key>
          <Key colour={INK.handle}>Q and P, drag them</Key>
        </Legend>
        <DemoNote>
          Drag Q to turn the lower triangle (α) and P to open the upper one (β), or use the sliders. The hypotenuse OP is 1,
          so OQ = cos β and QP = sin β, and each of those is the hypotenuse of a smaller right triangle. The rectangle needs
          α + β below 90°; the formulas hold for every angle, which the rotation panel shows. Measured lengths are taken from
          the drawn points; the teal values are computed from the formula.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawRectangle(b: Board, f: RectangleProof, alpha: number, beta: number) {
  const { O, R, Q, P, T, U } = f;
  // The three triangles.
  b.polygon([O, R, Q], { fill: soft(INK.angle, 0.14), colour: 'none' });
  b.polygon([O, Q, P], { fill: soft(INK.other, 0.12), colour: 'none' });
  b.polygon([Q, T, P], { fill: soft(INK.angle, 0.14), colour: 'none' });
  // The rectangle, side by side in the colours of sine (vertical) and cosine (horizontal).
  b.segment(O, U, { colour: FN.sin, width: 3.5 });
  b.segment(R, Q, { colour: FN.sin, width: 3.5 });
  b.segment(Q, T, { colour: soft(FN.sin, 0.95), width: 3.5, dash: [7, 4] });
  b.segment(O, R, { colour: FN.cos, width: 3.5 });
  b.segment(U, P, { colour: FN.cos, width: 3.5 });
  b.segment(P, T, { colour: soft(FN.cos, 0.95), width: 3.5, dash: [7, 4] });
  // The hypotenuses.
  b.segment(O, P, { colour: INK.measured, width: 2 });
  b.segment(O, Q, { colour: INK.measured, width: 1.5 });
  b.segment(Q, P, { colour: INK.measured, width: 1.5 });

  // Right angles and the angles α, β.
  if (f.rightLower > 0.03) b.angle(R, O, Q, { colour: INK.muted, radiusPx: 10 });
  if (f.QP > 0.03 && f.OQ > 0.03) b.angle(Q, O, P, { colour: INK.muted, radiusPx: 10 });
  if (f.rightUpper > 0.03 && f.topRight > 0.03) b.angle(T, Q, P, { colour: INK.muted, radiusPx: 10 });
  if (alpha >= 3) b.angle(O, R, Q, { colour: INK.angle, radiusPx: 40, text: 'α', fill: true, right: false });
  if (beta >= 3) b.angle(O, Q, P, { colour: INK.other, radiusPx: 30, text: 'β', fill: true, right: false });
  if (alpha >= 3 && f.rightUpper > 0.06 && f.QP > 0.06) b.angle(Q, T, P, { colour: INK.angle, radiusPx: 22, text: 'α', fill: true, right: false });

  // Side labels.
  const half = (a: Vec, c: Vec) => vec((a.x + c.x) / 2, (a.y + c.y) / 2);
  if (f.left > 0.04) b.text(half(O, U), 'sin(α + β)', { colour: FN.sin, align: 'right', dx: -8, dy: 4 });
  if (f.rightLower > 0.04) b.text(half(R, Q), 'sin α cos β', { colour: FN.sin, dx: 8, dy: 4 });
  if (f.rightUpper > 0.04) b.text(half(Q, T), 'cos α sin β', { colour: FN.sin, dx: 8, dy: 4 });
  b.text(half(O, R), 'cos α cos β', { colour: FN.cos, align: 'center', dy: 18 });
  if (f.topLeft > 0.04) b.text(half(U, P), 'cos(α + β)', { colour: FN.cos, align: 'center', dy: -9 });
  if (f.topRight > 0.04) b.text(half(P, T), 'sin α sin β', { colour: FN.cos, align: f.topLeft > 0.45 ? 'center' : 'left', dy: -24 });
  // Hypotenuse labels, on the inside.
  b.text(half(O, P), '1', { colour: INK.text, align: 'right', dx: -6, dy: -2 });
  if (f.OQ > 0.1) b.text(half(O, Q), 'cos β', { colour: INK.muted, align: 'left', dx: 4, dy: 14 });
  if (f.QP > 0.08) b.text(half(Q, P), 'sin β', { colour: INK.muted, align: 'right', dx: -6, dy: -4 });

  for (const [p, name, dx, dy] of [
    [O, 'O', -12, 14],
    [R, 'R', 6, 14],
    [T, 'T', 6, -6],
    [U, 'U', -14, -6],
  ] as [Vec, string, number, number][]) {
    b.point(p, INK.measured, 2.5);
    b.text(p, name, { colour: INK.dim, dx, dy });
  }
  b.handle(Q, 'Q');
  b.handle(P, 'P');
}

/** sin α + sin β stacked against sin(α + β), as horizontal bars. */
function MistakeBars({ alpha, beta }: { alpha: number; beta: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const left = Math.min(130, w * 0.32);
      const right = w - 16;
      const unit = (right - left) / 1.5;
      const rows = [h * 0.32, h * 0.7];
      const bar = Math.min(22, h * 0.2);
      const sum = sinDeg(alpha + beta);
      const sa = sinDeg(alpha);
      const sb = sinDeg(beta);
      // Scale: 0, 0.5, 1, 1.5.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const v of [0, 0.5, 1, 1.5]) {
        const x = left + v * unit;
        ctx.beginPath();
        ctx.moveTo(x, 8);
        ctx.lineTo(x, h - 16);
        ctx.stroke();
        label(ctx, v === 0 ? '0' : String(v), x, h - 6, INK.dim, 'center');
      }
      ctx.fillStyle = FN.sin;
      ctx.fillRect(left, rows[0] - bar / 2, sum * unit, bar);
      label(ctx, 'sin(α + β)', left - 8, rows[0] + 4, FN.sin, 'right');
      ctx.fillStyle = FN.sin;
      ctx.fillRect(left, rows[1] - bar / 2, sa * unit, bar);
      ctx.fillStyle = soft(FN.sin, 0.5);
      ctx.fillRect(left + sa * unit, rows[1] - bar / 2, sb * unit, bar);
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left + sa * unit, rows[1] - bar / 2);
      ctx.lineTo(left + sa * unit, rows[1] + bar / 2);
      ctx.stroke();
      label(ctx, 'sin α + sin β', left - 8, rows[1] + 4, FN.sin, 'right');
      // The excess, outlined.
      if (sa + sb - sum > 0.002) {
        ctx.strokeStyle = INK.text;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.25;
        ctx.strokeRect(left + sum * unit, rows[1] - bar / 2 - 3, (sa + sb - sum) * unit, bar + 6);
        ctx.setLineDash([]);
        label(ctx, 'too much', left + ((sum + sa + sb) / 2) * unit, rows[1] - bar / 2 - 9, INK.text, 'center');
      }
    },
    [alpha, beta],
  );
  return (
    <div style={{ background: INK.background }} className="border-t border-white/10">
      <canvas
        ref={ref}
        className="h-[120px] w-full"
        aria-label={`Bars: sin(α + β) = ${fixed(sinDeg(alpha + beta), 3)} against sin α + sin β = ${fixed(sinDeg(alpha) + sinDeg(beta), 3)}.`}
      />
    </div>
  );
}
