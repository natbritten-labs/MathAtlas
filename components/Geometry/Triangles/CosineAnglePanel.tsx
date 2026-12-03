'use client';

import React, { useState } from 'react';
import { type Vec, dist, polar, toDegrees, vec } from '@/lib/geometry/core';
import { angleFromSides, solveTriangle } from '@/lib/geometry/solve';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeBoard } from '../shared/board';
import { INK, SIDES, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, sideLabel, viewAround } from '../Similarity/shared';

/**
 * The law of cosines run backwards: three sides give cos C, and so the angle.
 * Sides that break the triangle inequality give no triangle, and the two
 * circles that should meet at A are drawn missing each other.
 */

const MIN = 1;
const MAX = 6;

export function CosineAnglePanel() {
  const [a, setA] = useState(4);
  const [b, setB] = useState(3);
  const [c, setC] = useState(5);

  const found = angleFromSides(a, b, c);
  const outcome = solveTriangle({ kind: 'SSS', a, b, c });
  const numerator = a * a + b * b - c * c;
  // C at the origin, B along the x-axis, A above at angle C.
  const C: Vec = vec(0, 0);
  const B: Vec = vec(a, 0);
  const A: Vec | null = found ? polar(b, found.C) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const pts = A ? [A, B, C] : [C, B, vec(-b, b), vec(a + c, c), vec(a + c, -c), vec(-b, -b)];
      const view = viewAround({ xMin: -1, xMax: a + 1, yMin: -1, yMax: 3 }, pts, 0.9);
      const bd = makeBoard(ctx, width, height, view);
      bd.grid(1);
      if (A) {
        const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
        bd.polygon([A, B, C], { colour: 'none', fill: INK.accentSoft });
        const ends: [Vec, Vec, string][] = [
          [B, C, `a = ${fmt(a, 1)}`],
          [C, A, `b = ${fmt(b, 1)}`],
          [A, B, `c = ${fmt(c, 1)}`],
        ];
        ends.forEach(([p, q, text], i) => {
          bd.segment(p, q, { colour: SIDES[i], width: 3 });
          sideLabel(bd, p, q, G, text, SIDES[i]);
        });
        bd.angle(C, B, A, { colour: INK.result, fill: true, radiusPx: 26, text: `C = ${fmt(toDegrees(found!.C), 1)}°` });
        for (const [p, name] of [
          [A, 'A'],
          [B, 'B'],
          [C, 'C'],
        ] as const) {
          bd.point(p, INK.measured, 4);
          bd.text(p, name, { colour: INK.text, dx: 8, dy: -10 });
        }
      } else {
        // Where A would have to be: b from C and c from B. The circles do not cross.
        bd.segment(C, B, { colour: SIDES[0], width: 3 });
        bd.circle(C, b, { colour: SIDES[1], width: 1.5, dash: [5, 5] });
        bd.circle(B, c, { colour: SIDES[2], width: 1.5, dash: [5, 5] });
        bd.point(C, INK.measured, 4);
        bd.point(B, INK.measured, 4);
        bd.text(C, 'C', { colour: INK.text, dx: -14, dy: -10 });
        bd.text(B, 'B', { colour: INK.text, dx: 8, dy: -10 });
        bd.text({ x: a / 2, y: 0 }, 'no point is b from C and c from B', { colour: INK.sine, align: 'center', dy: 22 });
      }
    },
    [a, b, c],
  );

  const kind = !found ? null : Math.abs(numerator) < 1e-9 ? 'right' : numerator > 0 ? 'acute' : 'obtuse';

  return (
    <>
      <canvas
        ref={ref}
        className="h-[340px] w-full"
        aria-label={found ? `A triangle with sides ${fmt(a, 1)}, ${fmt(b, 1)} and ${fmt(c, 1)} units; the angle C opposite side c is ${fmt(toDegrees(found.C), 1)} degrees.` : 'Three sides that cannot make a triangle: the two circles that should meet at A miss each other.'}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Side a (BC)" value={a} displayValue={`${a.toFixed(1)} units`} min={MIN} max={MAX} step={0.1} tone="cyan" onValueChange={setA} />
          <LabeledSlider label="Side b (CA)" value={b} displayValue={`${b.toFixed(1)} units`} min={MIN} max={MAX} step={0.1} tone="rose" onValueChange={setB} />
          <LabeledSlider label="Side c (AB), opposite C" value={c} displayValue={`${c.toFixed(1)} units`} min={MIN} max={MAX} step={0.1} tone="amber" onValueChange={setC} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fmt(numerator)} label="a² + b² − c²" tone="blue" />
          <DemoStat value={fmt(2 * a * b)} label="2ab" tone="blue" />
          <DemoStat value={found ? fmt(found.cosC, 4) : '—'} label="cos C = (a² + b² − c²) ÷ 2ab" tone="teal" />
          <DemoStat value={found ? `${fmt(toDegrees(found.C), 1)}°` : '—'} label="angle C" tone="emerald" />
          <DemoStat value={A ? fmt(dist(A, B)) : '—'} label="AB measured on the drawing" tone="amber" />
        </div>
        <DemoCallout tone={found ? (kind === 'right' ? 'emerald' : 'blue') : 'rose'}>
          {outcome.kind === 'none' ? (
            <>No triangle: {outcome.message} Each side must be shorter than the other two together.</>
          ) : kind === 'right' ? (
            <>a² + b² = c² exactly, so cos C = 0 and C = 90°: the converse of Pythagoras’ theorem.</>
          ) : kind === 'acute' ? (
            <>a² + b² is more than c², so cos C is positive and C is acute.</>
          ) : (
            <>a² + b² is less than c², so cos C is negative and C is obtuse.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={SIDES[0]}>a (BC)</Key>
          <Key colour={SIDES[1]}>b (CA)</Key>
          <Key colour={SIDES[2]}>c (AB)</Key>
          <Key colour={INK.result}>the angle found</Key>
        </Legend>
        <DemoNote>
          The angle is found from the three sides alone and the triangle is then drawn with it, so the picture is the check: AB, measured on the drawing, comes out equal to c. When the sides cannot meet, the dashed circles show every point b from C and every point c from B. Lengths are in units.
        </DemoNote>
      </DemoControls>
    </>
  );
}
