'use client';

import React, { useState } from 'react';
import { type Vec, add, angleAt, collinear, heading, midpoint, orientedAngle, rotate, sub, vec } from '@/lib/geometry/core';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ANGLES, ANGLES_SOFT, deg, fmt, inset, keepApart, wedge } from './shared';

/**
 * Why the angles of a triangle add to 180°: draw the parallel to AB through C.
 * The angles at A and B each turn a half-turn about the middle of a side and
 * land at C as alternate angles, filling the straight line.
 */

type Id = 'A' | 'B' | 'C';

const VIEW: View = { xMin: -4.6, xMax: 4.6, yMin: -2.6, yMax: 3.2 };
const BOX = inset(VIEW);
const START: Record<Id, Vec> = { A: vec(-2.8, -1.6), B: vec(2.6, -1.6), C: vec(-0.6, 1.4) };
/** Seconds for the angles to travel. */
const DURATION = 2.4;

export function AngleSumPanel() {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);

  useAnimationLoop((dt) => {
    setT((old) => {
      const next = Math.min(1, old + Math.min(dt, 0.05) / DURATION);
      if (next >= 1) setRunning(false);
      return next;
    });
  }, running);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: START,
    constrain: (id, p, all) => {
      const others = (Object.keys(all) as Id[]).filter((k) => k !== id).map((k) => all[k]);
      return keepApart(p, others, 0.5, BOX);
    },
    deps: [t],
    draw: (b, pts) => {
      const { A, B, C } = pts;
      b.grid(1);
      // the parallel to AB through C
      if (!collinear(A, B, C)) b.line(C, add(C, sub(B, A)), { colour: INK.result, width: 2, dash: [8, 5] });
      b.polygon([A, B, C], { colour: INK.measured, width: 2, fill: 'rgba(148, 163, 184, 0.08)' });

      const ease = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
      const turn = Math.PI * ease;
      // angle at C stays where it is
      const hCA = heading(C, A);
      wedge(b, C, hCA, orientedAngle(sub(A, C), sub(B, C)), 34, ANGLES[2], ANGLES_SOFT[2]);
      // angle at A: half-turn about the midpoint of AC
      const mAC = midpoint(A, C);
      const hAB = heading(A, B);
      const sweepA = orientedAngle(sub(B, A), sub(C, A));
      wedge(b, rotate(A, turn, mAC), hAB + turn, sweepA, 34, ANGLES[0], ANGLES_SOFT[0]);
      // angle at B: half-turn about the midpoint of BC
      const mBC = midpoint(B, C);
      const hBA = heading(B, A);
      const sweepB = orientedAngle(sub(A, B), sub(C, B));
      wedge(b, rotate(B, turn, mBC), hBA + turn, sweepB, 34, ANGLES[1], ANGLES_SOFT[1]);
      if (t > 0 && t < 1) {
        b.point(mAC, INK.dim, 2.5);
        b.point(mBC, INK.dim, 2.5);
      }
      if (t >= 1 && !collinear(A, B, C)) b.text(C, 'a straight line: 180°', { colour: INK.result, align: 'center', dy: -48 });
      b.handle(A, 'A');
      b.handle(B, 'B');
      b.handle(C, 'C');
    },
  });

  const a = angleAt(points.B, points.A, points.C);
  const bAngle = angleAt(points.A, points.B, points.C);
  const c = angleAt(points.A, points.C, points.B);
  const flat = collinear(points.A, points.B, points.C);

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="A triangle ABC with the line through C parallel to AB. Press Play to slide the angles at A and B up to C. Drag A, B or C, or focus the picture and use the arrow keys, with Space to switch points."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary={!running}
            onClick={() => {
              if (running) setRunning(false);
              else {
                if (t >= 1) setT(0);
                setRunning(true);
              }
            }}
          >
            {running ? 'Pause' : t >= 1 ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setT((x) => Math.min(1, Math.round((x + 0.25) * 4) / 4))} disabled={running || t >= 1}>
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setT(0);
              setPoints(START);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <LabeledSlider
          label="Slide the angles to C"
          value={t}
          min={0}
          max={1}
          step={0.01}
          onValueChange={(v) => {
            setRunning(false);
            setT(v);
          }}
          displayValue={`${fmt(t * 100, 0)}%`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="angle at A, measured" value={deg(a, 2)} tone="violet" />
          <DemoStat label="angle at B, measured" value={deg(bAngle, 2)} tone="fuchsia" />
          <DemoStat label="angle at C, measured" value={deg(c, 2)} tone="amber" />
          <DemoStat label="sum" value={deg(a + bAngle + c, 2)} tone="emerald" />
        </div>
        <DemoCallout>
          {flat
            ? 'The three points are in a line, so the “triangle” has angles 0°, 0° and 180°: the sum is still 180°, but there is no triangle left.'
            : 'Each angle turns half a turn about the middle of a side and lands at C beside the angle already there. A half-turn about the middle of AC swaps A and C and turns AB round to point along the parallel, so the angle at A arrives exactly between CA and the parallel: alternate angles are equal (Elements I.29). Together the three fill the straight line (I.32).'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corners to drag</Key>
          <Key colour={INK.result} dashed>
            the parallel to AB through C
          </Key>
          <Key colour={ANGLES[0]}>angle at A</Key>
          <Key colour={ANGLES[1]}>angle at B</Key>
          <Key colour={ANGLES[2]}>angle at C</Key>
        </Legend>
        <DemoNote>
          The angles are measured from the drawing to two decimal places. The slide only works because there is exactly one parallel
          through C, and alternate angles along it are equal: both need the fifth postulate.
        </DemoNote>
      </DemoControls>
    </>
  );
}
