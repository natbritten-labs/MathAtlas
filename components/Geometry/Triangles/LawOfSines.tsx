'use client';

import React, { useState } from 'react';
import { type Vec, angles, centroid, dist, sides, toDegrees, vec } from '@/lib/geometry/core';
import { sineLaw } from '@/lib/geometry/solve';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { clampTo, fmt, inset, sideLabel } from '../Similarity/shared';

/**
 * Drag a triangle with its circumcircle: a ÷ sin A, b ÷ sin B and c ÷ sin C,
 * each from a measured side and a measured angle, all equal the circle's
 * diameter. "Show why" draws the diameter from B and the right-angled
 * triangle BCB′ that proves it.
 */

type Id = 'A' | 'B' | 'C';
const VIEW: View = { xMin: -5.6, xMax: 5.6, yMin: -4.2, yMax: 4.2 };
const SAFE = inset(VIEW);
const START: Record<Id, Vec> = { A: vec(-3, -1.9), B: vec(3.3, -1.6), C: vec(-0.4, 2.5) };
const PRESETS: { label: string; points: Record<Id, Vec> }[] = [
  { label: 'Acute', points: START },
  { label: 'Right angle at A', points: { A: vec(-1.6, -1.2), B: vec(3.2, -1.2), C: vec(-1.6, 2.4) } },
  { label: 'Obtuse at A', points: { A: vec(0.85, -2.89), B: vec(3.1, -0.83), C: vec(-3.1, -0.83) } },
];
/** Corners closer than this (units) are not allowed: the triangle would vanish. */
const MIN_GAP = 0.35;
/** A circle bigger than this is not drawn: the corners are nearly in a line. */
const MAX_RADIUS = 60;

const NAMES = ['a', 'b', 'c'] as const;
const OPPOSITE: Record<(typeof NAMES)[number], Id> = { a: 'A', b: 'B', c: 'C' };
const TONE: Record<(typeof NAMES)[number], AccentColor> = { a: 'cyan', b: 'rose', c: 'amber' };

export function LawOfSines() {
  const [why, setWhy] = useState(false);

  const constrain = (id: Id, p: Vec, all: Record<Id, Vec>): Vec => {
    const q = clampTo(p, SAFE);
    const others = (['A', 'B', 'C'] as Id[]).filter((k) => k !== id);
    return others.some((k) => dist(all[k], q) < MIN_GAP) ? all[id] : q;
  };

  const draw = (b: Board, P: Record<Id, Vec>) => {
    b.grid(1);
    const law = sineLaw(P.A, P.B, P.C);
    const s = sides(P.A, P.B, P.C);
    const t = angles(P.A, P.B, P.C);
    const G = centroid(P.A, P.B, P.C);
    if (law && law.radius < MAX_RADIUS) {
      b.circle(law.centre, law.radius, { colour: INK.construct, width: 1.25, dash: [5, 5] });
      b.point(law.centre, INK.construct, 3);
      b.text(law.centre, 'O', { colour: INK.dim, dx: 6, dy: 14 });
    }
    b.polygon([P.A, P.B, P.C], { colour: 'none', fill: INK.accentSoft });
    // Biggest side and biggest angle get the same emphasis.
    const big = NAMES.reduce((p, q) => (s[q] > s[p] ? q : p));
    const ends: Record<(typeof NAMES)[number], [Vec, Vec]> = { a: [P.B, P.C], b: [P.C, P.A], c: [P.A, P.B] };
    NAMES.forEach((n, i) => {
      const [p, q] = ends[n];
      b.segment(p, q, { colour: SIDES[i], width: n === big && law ? 4.5 : 2.5 });
      sideLabel(b, p, q, G, `${n} = ${fmt(s[n])}`, SIDES[i]);
    });
    if (law) {
      const arms: Record<Id, [Vec, Vec, Vec]> = { A: [P.A, P.B, P.C], B: [P.B, P.C, P.A], C: [P.C, P.A, P.B] };
      for (const id of ['A', 'B', 'C'] as Id[]) {
        const [v, p, q] = arms[id];
        b.angle(v, p, q, { colour: INK.angle, fill: OPPOSITE[big] === id, radiusPx: OPPOSITE[big] === id ? 24 : 18, text: `${fmt(toDegrees(t[id]), 1)}°`, right: false });
      }
    }
    if (why && law) {
      const w = law.witness;
      const Bp = w.Bprime;
      b.segment(P.B, Bp, { colour: INK.result, width: 2.5 });
      b.text(law.centre, '2R', { colour: INK.result, dx: -22, dy: -6 });
      if (w.angleAtBprime !== null) {
        b.segment(Bp, P.C, { colour: INK.result, width: 2, dash: [6, 4] });
        b.angle(P.C, P.B, Bp, { colour: INK.result, radiusPx: 14 });
        b.angle(Bp, P.B, P.C, {
          colour: INK.angle,
          fill: true,
          radiusPx: 22,
          text: w.sameSide ? '= A' : '= 180° − A',
          right: false,
        });
      }
      b.point(Bp, INK.result, 5);
      b.text(Bp, 'B′', { colour: INK.result, dx: 8, dy: -8 });
    }
    for (const id of ['A', 'B', 'C'] as Id[]) b.handle(P[id], id);
  };

  const { ref, points, setPoints, bind } = useBoard<Id>({ view: VIEW, initial: START, constrain, draw, deps: [why] });

  const law = sineLaw(points.A, points.B, points.C);
  const s = sides(points.A, points.B, points.C);
  const t = angles(points.A, points.B, points.C);
  const big = NAMES.reduce((p, q) => (s[q] > s[p] ? q : p));
  const bigAngle = (['A', 'B', 'C'] as Id[]).reduce((p, q) => (t[q] > t[p] ? q : p));
  const w = law?.witness;

  let whyText: React.ReactNode = null;
  if (why && law && w) {
    whyText =
      w.angleAtBprime === null ? (
        <>
          A is a right angle, so BC is itself a diameter: B′ lands on C, and a = 2R exactly, with sin A = 1.
        </>
      ) : (
        <>
          BB′ is a diameter, so the angle at C in triangle BCB′ is a right angle ({fmt(toDegrees(w.angleAtC ?? NaN), 1)}° measured). The angle at B′ is{' '}
          {fmt(toDegrees(w.angleAtBprime), 1)}°, {w.sameSide ? 'equal to A: both stand on the arc BC' : 'which is 180° − A: B′ and A see the arc BC from opposite sides'}, and it has the same sine as A. So a = BB′ × sin(angle at B′) = 2R sin A.
        </>
      );
  }

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label="Triangle ABC with its circumcircle. Drag a blue corner, or focus the picture and use the arrow keys, with Space to pick the next corner. Each side divided by the sine of the opposite angle equals the circle’s diameter."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={why} onPressedChange={setWhy} tone="emerald">
            Show why
          </ToggleButton>
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setPoints(p.points)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {NAMES.map((n) => (
            <DemoStat key={n} value={law ? fmt(law.ratios[n]) : '—'} label={`${n} ÷ sin ${OPPOSITE[n]} (measured)`} tone={TONE[n]} />
          ))}
          <DemoStat value={law ? fmt(law.diameter) : '—'} label="diameter 2R of the circle (measured)" tone="emerald" />
        </div>
        <DemoCallout tone={law ? 'blue' : 'rose'}>
          {law ? (
            <>
              Biggest side: <strong>{big}</strong> = {fmt(s[big])}, opposite the biggest angle, <strong>{bigAngle}</strong> = {fmt(toDegrees(t[bigAngle]), 1)}°. A bigger angle has a bigger sine (up to 90°, and an obtuse angle is always the largest), so the law of sines puts the longest side across from it.
              {law.radius >= MAX_RADIUS && <> The corners are nearly in a line, so the circle is too big to draw and the ratios are huge, but they still agree.</>}
              {whyText && <> {whyText}</>}
            </>
          ) : (
            <>The corners are in a line: no circle passes through them, and the angles are 0° and 180°, whose sines are 0, so there are no ratios to compare.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corners you drag</Key>
          <Key colour={SIDES[0]}>a (BC)</Key>
          <Key colour={SIDES[1]}>b (CA)</Key>
          <Key colour={SIDES[2]}>c (AB)</Key>
          <Key colour={INK.angle}>angles (biggest filled)</Key>
          <Key colour={INK.construct} dashed>
            circumcircle, centre O
          </Key>
          {why && <Key colour={INK.result}>diameter BB′ and triangle BCB′</Key>}
        </Legend>
        <DemoNote>
          Each ratio is worked out from a side and an angle measured off the drawing, and the diameter from the circle through the three corners, separately: they agree to the two decimal places shown. Lengths are in units, angles in degrees; the longest side is drawn thicker.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
