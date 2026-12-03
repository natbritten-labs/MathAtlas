'use client';

import React, { useRef, useState } from 'react';
import { type Vec, DEG, add, angleAt, dist, dot, heading, intersectLines, polar, scale, sub, toDegrees, vec } from '@/lib/geometry/core';
import { interceptRatios } from '@/lib/geometry/congruence';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, inset, sideLabel, useSyncedPoints } from './shared';

/**
 * The intercept theorem: two rays from O cut by two parallel lines are cut
 * in proportion. Tilt one line and the proportion breaks.
 */

const O = vec(-5, -2.6);
const VIEW: View = { xMin: -5.9, xMax: 6.1, yMin: -3.4, yMax: 4.6 };
const SAFE = inset(VIEW);
/** The nearest a point may come to O along its ray. */
const NEAR = 0.7;

/** How far the ray from O in direction u runs before it leaves the safe part of the board. */
function reach(u: Vec): number {
  let s = Infinity;
  if (u.x > 1e-9) s = Math.min(s, (SAFE.xMax - O.x) / u.x);
  if (u.x < -1e-9) s = Math.min(s, (SAFE.xMin - O.x) / u.x);
  if (u.y > 1e-9) s = Math.min(s, (SAFE.yMax - O.y) / u.y);
  if (u.y < -1e-9) s = Math.min(s, (SAFE.yMin - O.y) / u.y);
  return Number.isFinite(s) ? s : 1;
}

interface Model {
  t1: number;
  t2: number;
  sA: number;
  sB: number;
  sA2: number;
  sB2: number;
}

type Id = 'R1' | 'R2' | 'A' | 'B' | 'A2' | 'B2';

const START: Model = { t1: 8 * DEG, t2: 42 * DEG, sA: 3, sB: 2.8, sA2: 7.6, sB2: 7.1 };

function derive(m: Model, parallel: boolean) {
  const u1 = polar(1, m.t1);
  const u2 = polar(1, m.t2);
  const far1 = reach(u1) - 0.6;
  const far2 = reach(u2) - 0.6;
  const on = (u: Vec, s: number, far: number) => add(O, scale(u, Math.max(NEAR, Math.min(far, s))));
  const A = on(u1, m.sA, far1);
  const B = on(u2, m.sB, far2);
  const A2 = on(u1, m.sA2, far1);
  let B2 = on(u2, m.sB2, far2);
  let sB2 = m.sB2;
  if (parallel) {
    const hit = intersectLines(A2, add(A2, sub(B, A)), O, add(O, u2));
    if (hit) {
      B2 = hit;
      sB2 = dot(sub(hit, O), u2);
    } else sB2 = NaN;
  }
  return { u1, u2, far1, far2, A, B, A2, B2, sB2, R1: add(O, scale(u1, far1 + 0.6)), R2: add(O, scale(u2, far2 + 0.6)) };
}

export function InterceptPanel() {
  const [parallel, setParallelState] = useState(true);
  const [model, setModelState] = useState<Model>(START);
  const modelRef = useRef(model);
  const setModel = (m: Model) => {
    modelRef.current = m;
    setModelState(m);
  };
  const d = derive(model, parallel);
  const handles: Record<Id, Vec> = { R1: d.R1, R2: d.R2, A: d.A, B: d.B, A2: d.A2, B2: d.B2 };

  const constrain = (id: Id, p: Vec, all: Record<Id, Vec>): Vec => {
    const cur = modelRef.current;
    const next = { ...cur };
    const now = derive(cur, parallel);
    const along = (u: Vec) => Math.max(NEAR, Math.min(u === now.u1 ? now.far1 : now.far2, dot(sub(p, O), u)));
    if (id === 'R1' || id === 'R2') {
      const t = heading(O, p);
      if (id === 'R1') next.t1 = Math.max(0, Math.min(next.t2 - 10 * DEG, t));
      else next.t2 = Math.min(80 * DEG, Math.max(next.t1 + 10 * DEG, t));
    } else if (id === 'A') next.sA = along(now.u1);
    else if (id === 'A2') next.sA2 = along(now.u1);
    else if (id === 'B') next.sB = along(now.u2);
    else next.sB2 = along(now.u2);
    const after = derive(next, parallel);
    // With the lines kept parallel, B′ must stay on the visible part of its ray.
    if (parallel && !(after.sB2 >= NEAR * 0.5 && after.sB2 <= after.far2)) return all[id];
    setModel(next);
    return after[id];
  };

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: handles,
    constrain,
    draggable: (id) => id !== 'B2' || !parallel,
    draw: (b) => {
      b.grid(1);
      b.ray(O, d.R1, { colour: INK.construct, width: 1.25 });
      b.ray(O, d.R2, { colour: INK.construct, width: 1.25 });
      b.polygon([O, d.A2, d.B2], { colour: 'none', fill: INK.otherSoft });
      b.polygon([O, d.A, d.B], { colour: 'none', fill: INK.accentSoft });
      b.line(d.A, d.B, { colour: 'rgba(203, 213, 225, 0.35)', width: 1, dash: [4, 4] });
      b.segment(d.A, d.B, { colour: INK.measured, width: 2.5 });
      b.segment(d.A2, d.B2, { colour: parallel ? INK.other : INK.sine, width: 2.5 });
      sideLabel(b, O, d.A, add(O, scale(d.u2, 5)), fmt(dist(O, d.A)), INK.measured);
      sideLabel(b, O, d.B, add(O, scale(d.u1, 5)), fmt(dist(O, d.B)), INK.measured);
      sideLabel(b, d.A, d.A2, add(O, scale(d.u2, 9)), fmt(dist(d.A, d.A2)), INK.dim);
      sideLabel(b, d.B, d.B2, add(O, scale(d.u1, 9)), fmt(dist(d.B, d.B2)), INK.dim);
      b.point(O, INK.text, 4);
      b.text(O, 'O', { colour: INK.text, dx: -6, dy: 16, align: 'right' });
      b.handle(d.R1, '', INK.handle);
      b.handle(d.R2, '', INK.handle);
      b.handle(d.A, 'A');
      b.handle(d.B, 'B');
      b.handle(d.A2, 'A′');
      if (parallel) {
        b.point(d.B2, INK.other, 5);
        b.text(d.B2, 'B′', { colour: INK.other, dx: 10, dy: -10 });
      } else b.handle(d.B2, 'B′');
    },
    deps: [model, parallel],
  });
  useSyncedPoints(points, setPoints, handles);

  const setParallel = (on: boolean) => {
    // Unlocking leaves B′ where it was; locking moves it onto the parallel.
    if (!on) setModel({ ...modelRef.current, sB2: d.sB2 });
    setParallelState(on);
  };

  const q = interceptRatios(O, d.A, d.B, d.A2, d.B2);
  const crossing = toDegrees(angleAt(sub(d.B, d.A), vec(0, 0), sub(d.B2, d.A2)));
  const tilt = Math.min(crossing, 180 - crossing);
  const agree = q ? Math.abs(q.first - q.second) < 0.005 && Math.abs(q.first - q.across) < 0.005 : false;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label="Two rays from a point O, cut by line AB and line A′B′. Drag A, B, A′ and the ends of the rays, or focus the picture and use the arrow keys, with Space to pick the next point."
      />
      <DemoControls>
        <ToggleButton pressed={parallel} onPressedChange={setParallel}>
          Keep A′B′ parallel to AB
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={q ? fmt(q.first, 3) : '—'} label="OA′ ÷ OA" />
          <DemoStat value={q ? fmt(q.second, 3) : '—'} label="OB′ ÷ OB" />
          <DemoStat value={q ? fmt(q.across, 3) : '—'} label="A′B′ ÷ AB" />
          <DemoStat value={`${fmt(tilt, 1)}°`} label="angle between AB and A′B′" tone={tilt < 0.05 ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={agree ? 'emerald' : 'rose'}>
          {agree
            ? 'The three ratios agree: the big triangle OA′B′ is an enlargement of OAB from O, so every length in it is the same multiple of the matching length. Drag anything; while the lines stay parallel the ratios stay equal.'
            : 'A′B′ is no longer parallel to AB, and the ratios part company: OA′B′ is not an enlargement of OAB any more. Lock the lines parallel again to bring them back together.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>points you drag (the unlabelled ones turn the rays)</Key>
          <Key colour={INK.measured}>AB</Key>
          <Key colour={INK.other}>A′B′, parallel</Key>
          <Key colour={INK.sine}>A′B′, not parallel</Key>
        </Legend>
        <DemoNote>Lengths in units, measured from the drawing; the ratios are shown to three decimal places.</DemoNote>
      </DemoControls>
    </>
  );
}
