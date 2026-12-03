'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, DEG, angleAt, dist, polygonCentroid, vec } from '@/lib/geometry/core';
import { type SideShape, SHAPE_AREA_FACTOR, cosineGap, shapeArea, shapeOnSide } from '@/lib/geometry/pythagoras';
import { useBoard } from '../shared/board';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * A triangle hinged at C with shapes built on its three sides. At a right
 * angle the two smaller shapes add up to the largest, whatever the shape;
 * away from it the gap is the law of cosines' −2ab cos C.
 */

const SHAPES: { value: SideShape; label: string }[] = [
  { value: 'square', label: 'Squares' },
  { value: 'semicircle', label: 'Semicircles' },
  { value: 'equilateral', label: 'Equilateral triangles' },
  { value: 'irregular', label: 'An irregular shape' },
];

const FACTOR_TEXT: Record<SideShape, string> = {
  square: '1',
  semicircle: 'π/8',
  equilateral: '√3/4',
  irregular: fixed(SHAPE_AREA_FACTOR.irregular, 3),
};

const VIEW = { xMin: -5.2, xMax: 5.2, yMin: -6.7, yMax: 3 };
const C: Vec = vec(0, 0);
const R_MIN = 1;
const R_MAX = 2.6;
/** Directions the two arms may point (degrees), so the figure stays on the board. */
const ARM_MIN = -170;
const ARM_MAX = -10;
const GAMMA_MIN = 30;
const GAMMA_MAX = 150;

const FILL = ['rgba(56, 189, 248, 0.3)', 'rgba(251, 113, 133, 0.3)', 'rgba(251, 191, 36, 0.28)'];

const armAngle = (p: Vec) => Math.atan2(p.y - C.y, p.x - C.x) / DEG;
const atAngle = (r: number, degrees: number) => vec(C.x + r * Math.cos(degrees * DEG), C.y + r * Math.sin(degrees * DEG));

/** Snap an opening to exactly 90° when it is within a degree and a half. */
const snapGamma = (g: number) => (Math.abs(g - 90) < 1.5 ? 90 : g);

export function SquaresOrAnyShape() {
  const [shape, setShape] = useState<SideShape>('square');

  const { ref, points, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { A: atAngle(1.8, -135), B: atAngle(2.4, -45) },
    constrain: (id, p, all) => {
      const r = clamp(dist(p, C), R_MIN, R_MAX);
      let theta = armAngle(p);
      if (p.y > C.y && p.x < C.x) theta -= 360; // keep the angle continuous above the hinge on the left
      if (id === 'B') {
        const tA = armAngle(all.A);
        theta = clamp(theta, tA + GAMMA_MIN, Math.min(tA + GAMMA_MAX, ARM_MAX));
        theta = tA + snapGamma(theta - tA);
      } else {
        const tB = armAngle(all.B);
        theta = clamp(theta, Math.max(tB - GAMMA_MAX, ARM_MIN), tB - GAMMA_MIN);
        theta = tB - snapGamma(tB - theta);
      }
      return atAngle(r, theta);
    },
    deps: [shape],
    draw: (b, pts) => {
      const { A, B } = pts;
      const sides: [Vec, Vec, Vec, string][] = [
        [C, B, A, 'a'],
        [C, A, B, 'b'],
        [A, B, C, 'c'],
      ];
      sides.forEach(([p, q, away, name], i) => {
        const poly = shapeOnSide(shape, p, q, away);
        b.polygon(poly, { fill: FILL[i], colour: SIDES[i], width: 1.5 });
        if (poly.length === 0) return;
        const value = fixed(shapeArea(shape, dist(p, q)), 2);
        b.text(polygonCentroid(poly), shape === 'square' ? `${name}^2 = ${value}` : value, { colour: SIDES[i], align: 'center', dy: 4 });
      });
      b.polygon([C, B, A], { fill: 'rgba(15, 23, 42, 0.9)', colour: 'none' });
      b.segment(C, B, { colour: SIDES[0], width: 3 });
      b.segment(C, A, { colour: SIDES[1], width: 3 });
      b.segment(A, B, { colour: SIDES[2], width: 3 });
      const gamma = angleAt(A, C, B) / DEG;
      b.angle(C, A, B, { colour: INK.angle, radiusPx: 20, text: `${fixed(gamma, 1)}°`, fill: true });
      b.text(C, 'C', { colour: INK.text, align: 'center', dy: -14 });
      b.handle(A, 'A');
      b.handle(B, 'B');
    },
  });

  const { A, B } = points;
  const a = dist(C, B);
  const b = dist(C, A);
  const c = dist(A, B);
  const angleC = angleAt(A, C, B);
  const gamma = angleC / DEG;
  const Sa = shapeArea(shape, a);
  const Sb = shapeArea(shape, b);
  const Sc = shapeArea(shape, c);
  const gap = Sc - (Sa + Sb);
  const right = Math.abs(gamma - 90) < 1e-9;

  const setGamma = (g: number) => {
    const tA = armAngle(A);
    const tB = armAngle(B);
    const bisector = clamp((tA + tB) / 2, ARM_MIN + g / 2, ARM_MAX - g / 2);
    setPoints({ A: atAngle(b, bisector - g / 2), B: atAngle(a, bisector + g / 2) });
  };

  const kind = right ? 'right' : gamma > 90 ? 'obtuse' : 'acute';
  const shapeWord = SHAPES.find((s) => s.value === shape)!.label.toLowerCase();

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[360px] w-full touch-none sm:h-[420px]"
          aria-label={`Triangle hinged at C with angle C = ${fixed(gamma, 1)} degrees and ${shapeWord} on its sides, of areas ${fixed(Sa, 2)}, ${fixed(Sb, 2)} and ${fixed(Sc, 2)}. Drag corners A and B, or focus the picture and use the arrow keys; Space switches corners.`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={SHAPES} value={shape} onValueChange={setShape} aria-label="Shape on each side" />
        <LabeledSlider
          label="Angle at C"
          value={Math.round(gamma)}
          displayValue={`${fixed(gamma, 1)}°`}
          min={GAMMA_MIN}
          max={GAMMA_MAX}
          step={1}
          onValueChange={setGamma}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={`on a = ${fixed(a, 2)}`} value={fixed(Sa, 2)} tone="cyan" />
          <DemoStat label={`on b = ${fixed(b, 2)}`} value={fixed(Sb, 2)} tone="rose" />
          <DemoStat label="the two together" value={fixed(Sa + Sb, 2)} />
          <DemoStat label={`on c = ${fixed(c, 2)}, opposite C`} value={fixed(Sc, 2)} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="gap: on c − (on a + on b)" value={fixed(gap, 2)} tone={right ? 'emerald' : undefined} />
          {shape === 'square' && <DemoStat label="−2ab cos C (see Solving Triangles)" value={fixed(cosineGap(a, b, angleC), 2)} tone="teal" />}
          {shape !== 'square' && (
            <DemoStat label={`${FACTOR_TEXT[shape]} × (c^2 − a^2 − b^2)`} value={fixed(SHAPE_AREA_FACTOR[shape] * (c * c - a * a - b * b), 2)} tone="teal" />
          )}
        </div>
        <DemoCallout tone={right ? 'emerald' : undefined}>
          {kind === 'right' &&
            `A right angle: the ${shapeWord} on a and b add up exactly to the one on c. ${shape === 'square' ? 'This is Pythagoras’ theorem.' : 'Each area is the square’s times the same number, so the squares’ equation carries over (Euclid VI.31).'}`}
          {kind === 'obtuse' && `Angle C is obtuse (more than 90°): c has grown, and the shape on c is bigger than the other two together.`}
          {kind === 'acute' && `Angle C is acute (less than 90°): c has shrunk, and the shape on c falls short of the other two together.`}
        </DemoCallout>
        <Legend>
          <Key colour={SIDES[0]}>on side a (CB)</Key>
          <Key colour={SIDES[1]}>on side b (CA)</Key>
          <Key colour={SIDES[2]}>on side c (AB)</Key>
          <Key colour={INK.angle}>angle C</Key>
          <Key colour={INK.handle}>drag</Key>
        </Legend>
        <DemoNote>
          Areas are in square units, measured from the drawing: each side is measured, and every copy of a shape on a side
          of length s has area {FACTOR_TEXT[shape]} × s². The angle snaps to exactly 90° when you come within 1.5° of it. The
          teal figure is computed from the measured a, b and angle C, independently of c.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
