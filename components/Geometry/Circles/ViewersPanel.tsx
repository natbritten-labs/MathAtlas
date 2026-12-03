'use client';

import React from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { angleAt, dist, polar } from '@/lib/geometry/core';
import { arcSide } from '@/lib/geometry/circles';
import { useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CIRCLE, TOUCH, VIEW, deg, degShort, drawCircle, stayOnCircle } from './figure';

/**
 * Angles on the same arc are equal (Elements III.21): five viewers on one
 * arc all see the "stage" AB at the same angle, like seats in a theatre.
 */

const O = CIRCLE.c;
const DEG1 = Math.PI / 180;
const VIEWERS = ['P1', 'P2', 'P3', 'P4', 'P5'] as const;
const COLOURS = [SERIES[1], SERIES[2], SERIES[3], SERIES[4], SERIES[6]];

type Id = 'A' | 'B' | (typeof VIEWERS)[number];

const initial = {
  A: polar(2, 235 * DEG1),
  B: polar(2, 305 * DEG1),
  P1: polar(2, 335 * DEG1),
  P2: polar(2, 20 * DEG1),
  P3: polar(2, 90 * DEG1),
  P4: polar(2, 150 * DEG1),
  P5: polar(2, 200 * DEG1),
} as Record<Id, { x: number; y: number }>;

export function ViewersPanel() {
  const onCircle = stayOnCircle(CIRCLE);
  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial,
    constrain: (id, p, all) => onCircle(p, all[id]),
    draw: (b, pts) => {
      drawCircle(b, CIRCLE);
      const { A, B } = pts;
      b.segment(A, B, { colour: INK.result, width: 5 });
      b.text({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, 'stage', { colour: INK.result, align: 'center', dy: 18 });
      VIEWERS.forEach((id, i) => {
        const P = pts[id];
        if (dist(P, A) < TOUCH || dist(P, B) < TOUCH) return;
        b.segment(P, A, { colour: COLOURS[i], width: 1.5 });
        b.segment(P, B, { colour: COLOURS[i], width: 1.5 });
        b.angle(P, A, B, { colour: COLOURS[i], radiusPx: 20, fill: true });
      });
      VIEWERS.forEach((id, i) => {
        const P = pts[id];
        const d = dist(P, O);
        const ux = d > 1e-9 ? P.x / d : 1;
        const uy = d > 1e-9 ? P.y / d : 0;
        b.handle(P);
        const seen = dist(P, A) < TOUCH || dist(P, B) < TOUCH ? '—' : degShort(angleAt(A, P, B));
        b.text(P, `P_${i + 1}: ${seen}`, { colour: COLOURS[i], align: ux > 0.3 ? 'left' : ux < -0.3 ? 'right' : 'center', dx: ux * 14, dy: -uy * 16 + 4 });
      });
      b.handle(A, 'A');
      b.handle(B, 'B');
    },
  });

  const { A, B } = points;
  const chord = dist(A, B) > 1e-3;
  const seen = VIEWERS.map((id) => {
    const P = points[id];
    const where = chord ? arcSide(A, B, P, O, TOUCH) : null;
    return { where, angle: where ? angleAt(A, P, B) : null };
  });
  const sides = new Set(seen.map((s) => s.where).filter((w) => w === 'major' || w === 'minor'));

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[400px]"
          aria-label={`A circle with a chord AB, the stage, and five viewers on the circle, who see it at angles ${seen.map((s) => deg(s.angle, 1)).join(', ')}. Drag any point, or focus the picture and use the arrow keys; Space switches points.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {seen.map((s, i) => (
            <DemoStat key={VIEWERS[i]} label={`P_${i + 1} sees`} value={deg(s.angle)} />
          ))}
          <DemoStat
            label="predicted on the long arc: ½∠AOB"
            value={deg(chord ? angleAt(A, O, B) / 2 : null)}
            tone="teal"
          />
        </div>
        {!chord && <DemoCallout tone="amber">A and B are at the same place: the stage has shrunk to a point.</DemoCallout>}
        {chord && sides.size > 1 && (
          <DemoCallout tone="blue">
            Some viewers have crossed to the other side of the stage. They agree with each other too, at 180° minus the
            angle the others see: the two arcs give supplementary angles.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.result}>the stage AB</Key>
          <Key colour={SERIES[1]}>each viewer’s lines of sight, in their own colour</Key>
        </Legend>
        <DemoNote>
          Every seat on the same arc sees the stage at the same angle, measured separately for each from the drawing.
          A seat close to the stage and a seat far across the circle see it at exactly the same angle. Drag A and B to
          change the stage.
        </DemoNote>
      </DemoControls>
    </>
  );
}
