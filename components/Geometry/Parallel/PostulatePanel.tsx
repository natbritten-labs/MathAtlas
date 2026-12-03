'use client';

import React from 'react';
import { type Vec, DEG, add, dot, midpoint, scale, sub, unit, vec } from '@/lib/geometry/core';
import { twoLines } from '@/lib/geometry/models';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ANGLES, deg, exitPoint, fmt, group, inset, keepApart, onBoard } from './shared';

/**
 * Euclid's fifth postulate: two lines cut by a transversal meet on the side
 * where the interior angles add to less than two right angles. Drag the
 * lines and watch where (and whether) they cross.
 */

type Id = 'P' | 'U' | 'Q' | 'V';

const VIEW: View = { xMin: -5, xMax: 5, yMin: -3.2, yMax: 3.2 };
const BOX = inset(VIEW);
/** Interior angle sums this close to 180° snap to exactly parallel. */
const SNAP = 0.4 * DEG;

const START: Record<Id, Vec> = { P: vec(-1, 1.3), U: vec(2.5, 0.4), Q: vec(-1, -1.3), V: vec(2.5, -0.4) };
const PARALLEL: Record<Id, Vec> = { P: vec(-1, 1.3), U: vec(2.5, 1.65), Q: vec(-1, -1.3), V: vec(2.5, -0.95) };
const WIDE: Record<Id, Vec> = { P: vec(-1, 1.3), U: vec(2.5, 1.9), Q: vec(-1, -1.3), V: vec(2.5, -0.5) };

/** The point on the chosen ("right") side of the transversal Q→P, used to say which side the angles are on. */
const towards = (P: Vec, Q: Vec): Vec => {
  const d = sub(P, Q);
  return add(midpoint(P, Q), vec(d.y, -d.x));
};

/** A distance for the readouts, capped so that nearly parallel lines do not print absurd numbers. */
const far = (d: number) => (d > 1e6 ? 'more than 1,000,000' : group(d));

function analyse(pts: Record<Id, Vec>) {
  return twoLines(pts.P, pts.U, pts.Q, pts.V, towards(pts.P, pts.Q), 1e-9);
}

export function PostulatePanel() {
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: START,
    constrain: (id, p, all) => {
      const others = (Object.keys(all) as Id[]).filter((k) => k !== id).map((k) => all[k]);
      let q = keepApart(p, others, 0.6, BOX);
      // Snap to exactly parallel when the sum is within a whisker of 180°.
      const next = { ...all, [id]: q };
      const t = analyse(next);
      if (t && Math.abs(t.sum - Math.PI) < SNAP) {
        const pivot = id === 'P' ? next.U : id === 'U' ? next.P : id === 'Q' ? next.V : next.Q;
        const along = id === 'P' || id === 'U' ? unit(sub(next.V, next.Q)) : unit(sub(next.U, next.P));
        if (along) {
          const s = dot(sub(q, pivot), along);
          const snapped = add(pivot, scale(along, s));
          if (Math.abs(s) > 0.6 && snapped.x >= BOX.xMin && snapped.x <= BOX.xMax && snapped.y >= BOX.yMin && snapped.y <= BOX.yMax) q = snapped;
        }
      }
      return q;
    },
    draw: (b, pts) => {
      b.grid(1);
      const t = analyse(pts);
      const T = towards(pts.P, pts.Q);
      // the transversal
      b.line(pts.P, pts.Q, { colour: INK.construct, width: 1.5 });
      // the triangle the two lines make with the transversal, when they cross on the board
      if (t?.crossing && onBoard(b, t.crossing, 4)) {
        b.polygon([pts.P, pts.Q, t.crossing], { colour: 'none', fill: INK.resultSoft });
      }
      b.line(pts.P, pts.U, { colour: INK.measured, width: 2.25 });
      b.line(pts.Q, pts.V, { colour: INK.measured, width: 2.25 });
      if (t) {
        // interior angles on the chosen side
        const rP = sideRay(pts.P, pts.U, pts.Q, T);
        const rQ = sideRay(pts.Q, pts.V, pts.P, T);
        b.angle(pts.P, pts.Q, rP, { colour: ANGLES[0], radiusPx: 30, fill: true, text: `α ${deg(t.angleP)}` });
        b.angle(pts.Q, pts.P, rQ, { colour: ANGLES[1], radiusPx: 30, fill: true, text: `β ${deg(t.angleQ)}` });
        if (t.crossing && t.distance !== null) {
          if (onBoard(b, t.crossing, 4)) {
            b.point(t.crossing, INK.result, 6);
            b.angle(t.crossing, pts.P, pts.Q, { colour: ANGLES[2], radiusPx: 22, text: deg(Math.abs(Math.PI - t.sum)) });
            b.text(t.crossing, 'they meet', { colour: INK.result, align: 'center', dy: 22 });
          } else {
            const from = midpoint(pts.P, pts.Q);
            const edge = exitPoint(b, from, t.crossing, 26);
            if (edge) {
              const u = unit(sub(t.crossing, from))!;
              b.arrow(sub(edge, scale(u, 46 / b.scale)), edge, INK.result, 2.5);
              b.text(sub(edge, scale(u, 52 / b.scale)), `meet ${far(t.distance)} units away`, {
                colour: INK.result,
                align: u.x >= 0 ? 'right' : 'left',
                dy: u.y > 0.5 ? 14 : -10,
              });
            }
          }
        }
      }
      b.handle(pts.P, 'P');
      b.handle(pts.Q, 'Q');
      b.handle(pts.U);
      b.handle(pts.V);
    },
  });

  const t = analyse(points);
  const sum = t?.sum ?? null;
  const parallel = t !== null && t.crossing === null;
  let story: React.ReactNode;
  if (!t) story = 'P, Q and the lines need room: drag the points apart.';
  else if (parallel)
    story = (
      <>
        α + β is exactly 180°, on both sides of the transversal. The lines never meet: they are parallel. Euclid’s postulate says
        nothing about this case directly; it only promises a meeting when the sum falls short of 180°.
      </>
    );
  else if (t.meets === 'this')
    story = (
      <>
        α + β = {deg(t.sum)}, less than 180° by {deg(Math.PI - t.sum)}, so the postulate says the lines meet on this side, and they
        do, {t.distance! < 100 ? fmt(t.distance, 1) : far(t.distance!)} units from P. The triangle they make with the transversal has its third angle
        equal to the shortfall, {deg(Math.PI - t.sum)}.
      </>
    );
  else
    story = (
      <>
        α + β = {deg(t.sum)}, more than 180°. On the other side of the transversal the two interior angles are 180° − α and 180° − β,
        which add to {deg(2 * Math.PI - t.sum)}, less than 180°, so the lines meet over there instead.
      </>
    );

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="Two lines crossed by a transversal PQ, with the interior angles α and β marked. Drag P, Q or the unlabelled points to turn the lines, or focus the picture and use the arrow keys, with Space to switch points."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPoints(START)}>Meeting nearby</ActionButton>
          <ActionButton onClick={() => setPoints(WIDE)}>Meeting far away</ActionButton>
          <ActionButton onClick={() => setPoints(PARALLEL)}>Parallel</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="α, measured at P" value={deg(t?.angleP)} tone="violet" />
          <DemoStat label="β, measured at Q" value={deg(t?.angleQ)} tone="fuchsia" />
          <DemoStat label="α + β" value={deg(sum)} />
          <DemoStat
            label="the lines"
            value={!t ? '—' : parallel ? 'never meet' : t.meets === 'this' ? 'meet this side' : 'meet the other side'}
            tone="emerald"
          />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <p>
            <strong>Euclid’s wording</strong> (in Heath’s translation): “if a straight line falling on two straight lines make the
            interior angles on the same side less than two right angles, the two straight lines, if produced indefinitely, meet on
            that side on which are the angles less than the two right angles.”
          </p>
          <p>
            <strong>Playfair’s form</strong> (John Playfair, 1795): through a point not on a line there is exactly one line parallel
            to it. Turn the top line through P: only one direction misses the bottom line.
          </p>
        </div>
        <Legend>
          <Key colour={INK.handle}>points to drag</Key>
          <Key colour={INK.construct}>transversal PQ</Key>
          <Key colour={ANGLES[0]}>α</Key>
          <Key colour={ANGLES[1]}>β</Key>
          <Key colour={INK.result}>where the lines meet</Key>
        </Legend>
        <DemoNote>
          α and β are the interior angles on the side of PQ the lines start out heading towards; the numbers are measured from the
          drawing. A sum within 0.4° of 180° snaps to exactly parallel, so that case can be reached by hand.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A point on the ray of the line through O and d that lies on the same side of the transversal as T. */
function sideRay(O: Vec, d: Vec, other: Vec, T: Vec): Vec {
  const n = vec(-(O.y - other.y), O.x - other.x);
  const s = dot(sub(d, O), n) * dot(sub(T, O), n);
  return s >= 0 ? d : sub(scale(O, 2), d);
}
