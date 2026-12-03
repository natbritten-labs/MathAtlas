'use client';

import React, { useEffect, useState } from 'react';
import { type Vec, add, dist, distanceToLine, dot, intersectLines, scale, sub, vec } from '@/lib/geometry/core';
import { enlargementFrom } from '@/lib/geometry/isometries';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { clampTo, fmt, inset } from './shared';

/**
 * Two triangles, one an enlargement of the other with matching sides
 * parallel: the lines through matching corners all meet at the centre of
 * enlargement, unless the triangles are the same size.
 */

type Id = 'A' | 'B' | 'C' | 'A2' | 'K';
const VIEW: View = { xMin: -6, xMax: 6, yMin: -4.2, yMax: 4.2 };
const SAFE = inset(VIEW);
const START_CENTRE = vec(-4.5, 1.2);
const START_K = 2.5;
const START: Record<'A' | 'B' | 'C', Vec> = { A: vec(-3.4, 0.2), B: vec(-2.4, 0.1), C: vec(-3.0, 1.3) };
const at = (p: Vec, k: number) => add(START_CENTRE, scale(sub(p, START_CENTRE), k));

/** |k| below this would crush the second triangle; k this close to 1 snaps to exactly 1. */
const MIN_K = 0.2;
const SNAP_ONE = 0.03;

/** The second triangle: A₂ where it was put, and each other corner at A₂ + k × (corner − A). */
const second = (pts: Record<Id, Vec>, k: number): Vec[] => [pts.A2, add(pts.A2, scale(sub(pts.B, pts.A), k)), add(pts.A2, scale(sub(pts.C, pts.A), k))];

const inside = (p: Vec) => p.x >= SAFE.xMin && p.x <= SAFE.xMax && p.y >= SAFE.yMin && p.y <= SAFE.yMax;

export function CentrePanel() {
  const [k, setK] = useState(START_K);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { ...START, A2: at(START.A, START_K), K: at(START.B, START_K) },
    constrain: (id, p, all) => {
      const c = clampTo(p, SAFE);
      if (id === 'K') {
        // The handle slides along the line through A₂ parallel to AB, and sets k.
        const u = sub(all.B, all.A);
        const uu = dot(u, u);
        if (uu < 1e-9) return all.K;
        let next = dot(sub(c, all.A2), u) / uu;
        if (Math.abs(next) < MIN_K) next = MIN_K * (Math.sign(next) || 1);
        if (Math.abs(next - 1) < SNAP_ONE) next = 1;
        next = Math.max(-3, Math.min(3, next));
        const pos = add(all.A2, scale(u, next));
        if (!inside(pos)) return all.K;
        setK(next);
        return pos;
      }
      // Any other corner: refuse a move that would push the second triangle's handle off the picture.
      const moved = { ...all, [id]: c };
      return second(moved, k).every(inside) ? c : all[id];
    },
    draw: (b, pts) => {
      b.grid(1);
      const tri = [pts.A, pts.B, pts.C];
      const img = second(pts, k);
      const found = enlargementFrom(pts.A, pts.A2, pts.B, img[1], 1e-9);
      // The lines through matching corners.
      tri.forEach((p, i) => b.line(p, img[i], { colour: INK.construct, width: 1.25 }));
      b.polygon(img, { colour: INK.other, width: 2.25, fill: INK.otherSoft });
      b.polygon(tri, { colour: INK.measured, width: 2, fill: 'rgba(203, 213, 225, 0.14)' });
      const meet = intersectLines(pts.A, img[0], pts.B, img[1]);
      if (found?.kind === 'enlargement') b.circle(found.centre, 9 / b.scale, { colour: INK.exact, width: 2, dash: [3, 3] });
      if (meet) b.point(meet, INK.measured, 4);
      if (found?.kind === 'enlargement') b.text(found.centre, 'centre', { colour: INK.exact, dx: 12, dy: -10 });
      ['A', 'B', 'C'].forEach((n, i) => b.text(img[i], `${n}′`, { colour: INK.other, dx: 9, dy: 14 }));
      b.handle(pts.A, 'A');
      b.handle(pts.B, 'B');
      b.handle(pts.C, 'C');
      b.handle(pts.A2);
      b.handle(pts.K, undefined, INK.other);
    },
    deps: [k],
  });

  // Keep the scale handle on the second triangle when the first one changes.
  useEffect(() => {
    const target = second(points, k)[1];
    if (dist(points.K, target) > 1e-9) setPoints({ ...points, K: target });
  }, [points, k, setPoints]);

  const tri = [points.A, points.B, points.C];
  const img = second(points, k);
  const found = enlargementFrom(points.A, img[0], points.B, img[1], 1e-9);
  const meetAB = intersectLines(points.A, img[0], points.B, img[1]);
  const miss = meetAB && dist(points.C, img[2]) > 1e-9 ? distanceToLine(meetAB, points.C, img[2]) : null;
  const offPicture = found?.kind === 'enlargement' && !(found.centre.x > VIEW.xMin && found.centre.x < VIEW.xMax && found.centre.y > VIEW.yMin && found.centre.y < VIEW.yMax);
  const degenerate = tri.some((p, i) => dist(p, img[i]) < 1e-6);

  let story: string;
  if (found?.kind === 'translation') story = 'The triangles are the same size (k = 1): the lines through matching corners are parallel and never meet. There is no centre; the motion is a translation.';
  else if (k < 0) story = 'k is negative: the second triangle is upside down, and the centre lies between the two triangles, where the lines cross.';
  else if (degenerate) story = 'A corner and its match are in the same place, so that line is not defined; the centre is that point.';
  else story = `All three lines pass through one point, the centre of enlargement: the second triangle is the first enlarged by k = ${fmt(k)} from there.`;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label="Two triangles with matching sides parallel, and the lines through matching corners. Drag the corners A, B, C of the first, the first corner of the second, or its lime handle to change the scale; or focus the picture and use the arrow keys, with Space to pick the next point."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(k)} label="scale factor k = A′B′ ÷ AB" />
          <DemoStat value={meetAB ? `(${fmt(meetAB.x)}, ${fmt(meetAB.y)})` : '—'} label="where AA′ meets BB′ (measured)" />
          <DemoStat
            value={found?.kind === 'enlargement' ? `(${fmt(found.centre.x)}, ${fmt(found.centre.y)})` : '—'}
            label="(A′ − kA) ÷ (1 − k) (predicted)"
            tone="teal"
          />
          <DemoStat value={miss === null ? '—' : fmt(miss)} label="how far CC′ misses that point, units" tone="emerald" />
        </div>
        <DemoCallout>
          {story}
          {offPicture && ' The centre is off the picture: the triangles are nearly the same size, so the lines meet far away.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corners you drag</Key>
          <Key colour={INK.other}>scale handle (slides along A′B′)</Key>
          <Key colour={INK.construct}>lines through matching corners</Key>
          <Key colour={INK.exact} dashed>
            predicted centre
          </Key>
        </Legend>
        <DemoNote>
          The second triangle keeps its sides parallel to the first, so it is an enlargement of it from some centre. The white dot is where two of the lines are measured to cross, the teal ring is the centre predicted from the formula, and the last readout is the distance from the crossing to the third line. Coordinates are in units, with the origin at the middle of the picture.
        </DemoNote>
      </DemoControls>
    </>
  );
}
