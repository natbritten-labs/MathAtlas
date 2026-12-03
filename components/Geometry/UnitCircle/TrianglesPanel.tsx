'use client';

import React, { useState } from 'react';
import { DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, dist, vec } from '@/lib/geometry/core';
import { exactTrig } from '@/lib/geometry/trig';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * Half a square (45°–45°–90°, sides 1, 1, √2) and half an equilateral
 * triangle (30°–60°–90°, sides 1, √3, 2), each resizable. The ratios of the
 * sides, measured off the figure, stay at the exact values whatever the size.
 */

const VIEW = { xMin: -0.5, xMax: 6.6, yMin: -1.9, yMax: 3.25 };
const O1 = vec(0, 0);
const O2 = vec(3.5, 0);
const ROOT3 = Math.sqrt(3);
const S1 = [0.8, 2.8] as const;
const S2 = [0.5, 1.5] as const;

type Angle = 30 | 45 | 60;
const ANGLES: { value: Angle; label: string }[] = [
  { value: 30, label: '30°' },
  { value: 45, label: '45°' },
  { value: 60, label: '60°' },
];

/** Leg of the half square from its top corner B, kept in range. */
const legOf = (B: Vec) => clamp((B.x - O1.x + B.y - O1.y) / 2, S1[0], S1[1]);
/** Short side of the half equilateral triangle from its top corner D (which lies on the 30° line from O2). */
const shortOf = (D: Vec) => clamp(((D.x - O2.x) * (ROOT3 / 2) + (D.y - O2.y) * 0.5) / 2, S2[0], S2[1]);

export function TrianglesPanel() {
  const [angle, setAngle] = useState<Angle>(30);

  const { ref, points, bind } = useBoard({
    view: VIEW,
    initial: { B: vec(2, 2), D: vec(O2.x + 1.2 * ROOT3, 1.2) },
    constrain: (id, p) => {
      if (id === 'B') {
        const s = legOf(p);
        return vec(O1.x + s, O1.y + s);
      }
      const s = shortOf(p);
      return vec(O2.x + s * ROOT3, O2.y + s);
    },
    deps: [angle],
    draw: (b, { B, D }) => {
      const A = vec(B.x, 0);
      const C = vec(D.x, 0);
      const Dm = vec(D.x, -D.y);
      const on45 = angle === 45;

      // Where they come from: the whole square, and the whole equilateral triangle.
      b.polygon([O1, A, B, vec(O1.x, B.y)], { colour: INK.construct, width: 1, dash: [4, 4] });
      b.segment(O1, B, { colour: INK.construct, width: 1 });
      b.polygon([O2, D, Dm], { colour: INK.construct, width: 1, dash: [4, 4] });
      b.text(vec(O1.x, B.y), 'a square, cut on its diagonal', { colour: INK.muted, dy: -10 });
      b.text(Dm, 'an equilateral triangle, cut in half', { colour: INK.muted, align: 'right', dy: 16 });

      // Half a square.
      b.polygon([O1, A, B], { fill: on45 ? INK.resultSoft : 'rgba(148, 163, 184, 0.08)', colour: 'none' });
      const opp1 = on45 ? INK.sine : INK.measured;
      const adj1 = on45 ? INK.cosine : INK.measured;
      b.segment(O1, A, { colour: adj1, width: on45 ? 3.5 : 2 });
      b.segment(A, B, { colour: opp1, width: on45 ? 3.5 : 2 });
      b.segment(O1, B, { colour: INK.measured, width: on45 ? 3 : 2 });
      b.angle(A, O1, B, { colour: INK.measured, radiusPx: 12 });
      b.angle(O1, A, B, { colour: INK.angle, radiusPx: 26, text: '45°', fill: on45 });
      b.angle(B, O1, A, { colour: INK.angle, radiusPx: 22, text: '45°' });
      b.text(vec((O1.x + A.x) / 2, 0), fixed(dist(O1, A), 2), { colour: adj1, align: 'center', dy: 16 });
      b.text(vec(A.x, B.y / 2), fixed(dist(A, B), 2), { colour: opp1, dx: 6, dy: 4 });
      b.text(vec(B.x / 2, B.y / 2), fixed(dist(O1, B), 2), { colour: INK.measured, align: 'right', dx: -8, dy: -6 });
      b.text(vec(B.x / 2, 0), 'sides 1 : 1 : √2', { colour: INK.exact, align: 'center', dy: 34 });

      // Half an equilateral triangle.
      const onT2 = !on45;
      const opp2 = angle === 30 ? INK.sine : angle === 60 ? INK.cosine : INK.measured;
      const adj2 = angle === 30 ? INK.cosine : angle === 60 ? INK.sine : INK.measured;
      b.polygon([O2, C, D], { fill: onT2 ? INK.resultSoft : 'rgba(148, 163, 184, 0.08)', colour: 'none' });
      b.segment(O2, C, { colour: adj2, width: onT2 ? 3.5 : 2 });
      b.segment(C, D, { colour: opp2, width: onT2 ? 3.5 : 2 });
      b.segment(O2, D, { colour: INK.measured, width: onT2 ? 3 : 2 });
      b.angle(C, O2, D, { colour: INK.measured, radiusPx: 12 });
      b.angle(O2, C, D, { colour: INK.angle, radiusPx: 30, text: '30°', fill: angle === 30 });
      b.angle(D, O2, C, { colour: INK.angle, radiusPx: 20, text: '60°', fill: angle === 60 });
      b.text(vec((O2.x + C.x) / 2, 0), fixed(dist(O2, C), 2), { colour: adj2, align: 'center', dy: 16 });
      b.text(vec(C.x, D.y / 2), fixed(dist(C, D), 2), { colour: opp2, dx: 6, dy: 4 });
      b.text(vec((O2.x + D.x) / 2, D.y / 2), fixed(dist(O2, D), 2), { colour: INK.measured, align: 'right', dx: -8, dy: -6 });
      b.text(vec((O2.x + C.x) / 2, 0), 'sides 1 : √3 : 2', { colour: INK.exact, align: 'center', dy: 34 });

      b.handle(B, 'drag');
      b.handle(D, 'drag');
    },
  });

  const { B, D } = points;
  const A = vec(B.x, 0);
  const C = vec(D.x, 0);
  // Opposite, adjacent and hypotenuse for the chosen angle, measured off the figure.
  const [opp, adj, hyp] =
    angle === 45 ? [dist(A, B), dist(O1, A), dist(O1, B)] : angle === 30 ? [dist(C, D), dist(O2, C), dist(O2, D)] : [dist(O2, C), dist(C, D), dist(O2, D)];
  const exact = exactTrig(angle);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none sm:h-[380px]"
          aria-label={`Two right triangles: half a square with legs ${fixed(dist(O1, A), 2)}, and half an equilateral triangle with sides ${fixed(dist(C, D), 2)}, ${fixed(dist(O2, C), 2)} and ${fixed(dist(O2, D), 2)}. Drag their top corners to resize them, or focus the picture and use the arrow keys; Space switches triangles.`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={ANGLES} value={angle} onValueChange={setAngle} aria-label="Angle to read" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label={`sin ${angle}°, measured: opposite ÷ hypotenuse`} value={fixed(opp / hyp, 4)} tone="rose" />
          <DemoStat label={`cos ${angle}°, measured: adjacent ÷ hypotenuse`} value={fixed(adj / hyp, 4)} tone="cyan" />
          <DemoStat label={`tan ${angle}°, measured: opposite ÷ adjacent`} value={fixed(opp / adj, 4)} tone="amber" />
          <DemoStat label={`sin ${angle}°, exact`} value={exact ? `${exact.sin.text} ≈ ${fixed(exact.sin.value, 4)}` : '—'} tone="teal" />
          <DemoStat label={`cos ${angle}°, exact`} value={exact ? `${exact.cos.text} ≈ ${fixed(exact.cos.value, 4)}` : '—'} tone="teal" />
          <DemoStat label={`tan ${angle}°, exact`} value={exact?.tan ? `${exact.tan.text} ≈ ${fixed(exact.tan.value, 4)}` : '—'} tone="teal" />
        </div>
        <Legend>
          <Key colour={INK.sine}>opposite the chosen angle</Key>
          <Key colour={INK.cosine}>adjacent to it</Key>
          <Key colour={INK.measured}>hypotenuse</Key>
          <Key colour={INK.construct} dashed>
            the square and the equilateral triangle they come from
          </Key>
        </Legend>
        <DemoNote>
          Drag the blue corners to make either triangle bigger or smaller, and pick an angle to read. The side lengths
          change, but the ratios measured from the drawing stay at the exact values: they depend only on the angles. With
          the legs of the half square called 1, Pythagoras gives the diagonal √2; with the short side of the half
          equilateral triangle called 1, the hypotenuse is 2 and the other side √3.
        </DemoNote>
      </DemoControls>
    </>
  );
}
