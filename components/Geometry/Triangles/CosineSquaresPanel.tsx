'use client';

import React, { useState } from 'react';
import { type Vec, DEG, angles, dist, polar, sides, toDegrees, vec } from '@/lib/geometry/core';
import { cosineLaw, euclidSquares } from '@/lib/geometry/solve';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { fmt, useSyncedPoints, viewAround } from '../Similarity/shared';

/**
 * Squares on the three sides of a triangle whose angle C opens and closes.
 * The altitudes cut the squares into rectangles that match in pairs (Euclid,
 * Elements II.12–13); the two next to C, each of area ab cos C, are what
 * c² lacks compared with a² + b². At 90° they vanish; past it they are added.
 */

type Id = 'A' | 'B';
const C_POINT: Vec = vec(0, 0);
const BASE: View = { xMin: -4, xMax: 4, yMin: -4, yMax: 3 };
const C_MIN = 10;
const C_MAX = 170;
const SIDE_MIN = 1;
const SIDE_MAX = 5;

const PAIR_B = 'rgba(56, 189, 248, 0.22)';
const PAIR_A = INK.otherSoft;
const CORRECTION_FILL = 'rgba(251, 191, 36, 0.35)';

/** C at the top; CA and CB open symmetrically about the downward vertical. */
function layout(a: number, b: number, Cdeg: number): Record<'A' | 'B' | 'C', Vec> {
  const half = (Cdeg / 2) * DEG;
  return { C: C_POINT, A: polar(b, -Math.PI / 2 - half), B: polar(a, -Math.PI / 2 + half) };
}

/** A number for the middle of a sum: in brackets when it is negative. */
function bracketed(x: number): string {
  const s = fmt(x);
  return s.startsWith('−') ? `(${s})` : s;
}

const centreOf = (pts: readonly Vec[]): Vec => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length });

export function CosineSquaresPanel() {
  const [a, setA] = useState(4);
  const [b, setB] = useState(3);
  const [Cdeg, setC] = useState(60);

  const P = layout(a, b, Cdeg);
  const squares = euclidSquares(P.A, P.B, P.C);
  const all = squares ? [P.A, P.B, P.C, ...[squares.a, squares.b, squares.c].flatMap((s) => [...s.corners, ...s.pieces.flatMap((p) => p.corners)])] : [P.A, P.B, P.C];
  const view = viewAround(BASE, all, 0.7);

  const constrain = (id: Id, p: Vec): Vec => {
    const v = { x: p.x - C_POINT.x, y: p.y - C_POINT.y };
    const r = Math.hypot(v.x, v.y);
    if (r < 1e-6) return P[id];
    // Half of angle C is the angle between the arm and the downward vertical.
    const half = toDegrees(Math.atan2(id === 'B' ? v.x : -v.x, -v.y));
    const nextC = Math.round(clamp(2 * half, C_MIN, C_MAX) * 10) / 10;
    const len = Math.round(clamp(r, SIDE_MIN, SIDE_MAX) * 10) / 10;
    setC(nextC);
    if (id === 'B') setA(len);
    else setB(len);
    const next = layout(id === 'B' ? len : a, id === 'A' ? len : b, nextC);
    return next[id];
  };

  const draw = (bd: Board) => {
    const Q = layout(a, b, Cdeg);
    const sq = euclidSquares(Q.A, Q.B, Q.C);
    if (!sq) return;
    const t = angles(Q.A, Q.B, Q.C);
    const s = sides(Q.A, Q.B, Q.C);
    const pairs = t.A < Math.PI / 2 && t.B < Math.PI / 2;
    const names = ['a', 'b', 'c'] as const;
    names.forEach((n, i) => {
      const square = sq[n];
      bd.polygon(square.corners, { colour: SIDES[i], width: 1.5, fill: pairs ? undefined : 'rgba(148, 163, 184, 0.08)' });
      for (const piece of square.pieces) {
        if (piece.near === 'C') continue;
        if (pairs) bd.polygon(piece.corners, { colour: 'none', fill: piece.near === 'B' ? PAIR_B : PAIR_A });
      }
    });
    // The altitudes, carried across the squares they cut.
    const altitude: [Vec, (typeof names)[number]][] = [
      [Q.A, 'a'],
      [Q.B, 'b'],
      [Q.C, 'c'],
    ];
    for (const [from, n] of altitude) {
      const sqn = sq[n];
      bd.segment(from, sqn.foot, { colour: INK.construct, width: 1, dash: [3, 4] });
      bd.segment(sqn.foot, sqn.footOuter, { colour: INK.construct, width: 1.25, dash: [5, 4] });
      // The side's line extended to an outside foot.
      const [p, q] = sqn.corners;
      const nearer = dist(sqn.foot, p) < dist(sqn.foot, q) ? p : q;
      if (dist(sqn.foot, p) + dist(sqn.foot, q) > dist(p, q) + 1e-9) bd.segment(nearer, sqn.foot, { colour: INK.construct, width: 1, dash: [2, 4] });
    }
    // The two rectangles next to C: removed (acute) or added (obtuse).
    const cosC = Math.cos(Cdeg * DEG);
    for (const n of ['a', 'b'] as const) {
      const piece = sq[n].pieces.find((p) => p.near === 'C');
      if (!piece || Math.abs(piece.area) < 1e-9) continue;
      bd.polygon(piece.corners, { colour: INK.area, width: 2, dash: cosC > 0 ? [6, 4] : [], fill: CORRECTION_FILL });
      if (Math.abs(piece.area) > 0.4) bd.text(centreOf(piece.corners), cosC > 0 ? '− ab cos C' : '+ ab |cos C|', { colour: INK.area, align: 'center', dy: 4 });
    }
    bd.polygon([Q.A, Q.B, Q.C], { colour: INK.measured, width: 2, fill: INK.accentSoft });
    names.forEach((n, i) => {
      const ends: Record<(typeof names)[number], [Vec, Vec]> = { a: [Q.B, Q.C], b: [Q.C, Q.A], c: [Q.A, Q.B] };
      const [p, q] = ends[n];
      bd.segment(p, q, { colour: SIDES[i], width: 3 });
      bd.text(centreOf(sq[n].corners), `${n}² = ${fmt(s[n] * s[n])}`, { colour: SIDES[i], align: 'center', dy: n === 'c' ? 18 : 4 });
    });
    bd.angle(Q.C, Q.A, Q.B, { colour: INK.angle, fill: true, radiusPx: 22, text: `${fmt(Cdeg, 1)}°` });
    bd.point(Q.C, INK.measured, 4);
    bd.text(Q.C, 'C', { colour: INK.text, dx: 8, dy: -10, align: 'left' });
    bd.handle(Q.A, 'A');
    bd.handle(Q.B, 'B');
  };

  const start = layout(a, b, Cdeg);
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view,
    initial: { A: start.A, B: start.B },
    constrain,
    draw,
    deps: [a, b, Cdeg, view.xMin, view.xMax, view.yMin, view.yMax],
  });
  useSyncedPoints(points, setPoints, { A: P.A, B: P.B });

  // Readouts: c² and a² + b² measured from the figure; the correction from the formula.
  const s = sides(P.A, P.B, P.C);
  const t = angles(P.A, P.B, P.C);
  const law = cosineLaw(a, b, Cdeg * DEG);
  const amber = squares?.a.pieces.find((p) => p.near === 'C')?.area ?? NaN;
  const amberB = squares?.b.pieces.find((p) => p.near === 'C')?.area ?? NaN;
  const measuredC2 = s.c * s.c;
  const sum = s.a * s.a + s.b * s.b;
  const right = Math.abs(Cdeg - 90) < 1e-9;
  const pairs = t.A < Math.PI / 2 && t.B < Math.PI / 2;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[400px] w-full touch-none"
        aria-label="A triangle with squares on its three sides. Drag A or B to open or close the angle at C and change the sides, or focus the picture and use the arrow keys, with Space to pick the other corner. Two amber rectangles of area ab cos C show the difference between c squared and a squared plus b squared."
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Angle C" value={Cdeg} displayValue={`${fmt(Cdeg, 1)}°`} min={C_MIN} max={C_MAX} step={1} tone="violet" onValueChange={setC} />
          <LabeledSlider label="Side a (BC)" value={a} displayValue={`${a.toFixed(1)} units`} min={SIDE_MIN} max={SIDE_MAX} step={0.1} tone="cyan" onValueChange={setA} />
          <LabeledSlider label="Side b (CA)" value={b} displayValue={`${b.toFixed(1)} units`} min={SIDE_MIN} max={SIDE_MAX} step={0.1} tone="rose" onValueChange={setB} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fmt(measuredC2)} label="c², measured" tone="amber" />
          <DemoStat value={fmt(sum)} label="a² + b², measured" tone="cyan" />
          <DemoStat value={fmt(amber)} label="amber rectangle in a², measured" tone="amber" />
          <DemoStat value={fmt(amberB)} label="amber rectangle in b², measured" tone="amber" />
          <DemoStat value={fmt(law.correction)} label="2ab cos C, from the formula" tone="teal" />
        </div>
        <DemoCallout tone={right ? 'emerald' : 'blue'}>
          c² = a² + b² − 2ab cos C: {fmt(measuredC2)} = {fmt(sum)} − {bracketed(law.correction)} = {fmt(law.c2)}.{' '}
          {right
            ? 'At 90°, cos C = 0: the rectangles vanish and this is Pythagoras’ theorem.'
            : Cdeg < 90
              ? 'C is acute, so cos C is positive: c² falls short of a² + b² by the two amber rectangles, which are cut out of the squares on a and b.'
              : 'C is obtuse, so cos C is negative: c² is more than a² + b², by the two amber rectangles, which now stick out beyond the squares on a and b.'}{' '}
          {pairs
            ? 'The other pieces match too: the blue rectangle in a² equals the blue one in c², and the green one in b² equals the green one in c².'
            : `Angle ${t.A >= Math.PI / 2 ? 'A' : 'B'} is now obtuse, so an altitude lands outside its side and the other pieces overlap; the amber rectangles, and the formula, still hold.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corners you drag</Key>
          <Key colour={INK.area}>ab cos C, twice</Key>
          {pairs && <Key colour="#38bdf8">matching pieces next to B</Key>}
          {pairs && <Key colour={INK.other}>matching pieces next to A</Key>}
          <Key colour={INK.construct} dashed>
            altitudes
          </Key>
        </Legend>
        <DemoNote>
          c² and a² + b² are measured from the drawing, as are the amber rectangles (one side is a, or b, and the other is how far the altitude’s foot is from C); 2ab cos C comes from the formula. Dashed amber means removed, solid amber means added. Lengths are in units, areas in square units.
        </DemoNote>
      </DemoControls>
    </>
  );
}
