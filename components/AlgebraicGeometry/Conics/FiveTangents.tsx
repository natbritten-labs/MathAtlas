'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { affine, classify, conicTouching, lineThrough, meetOf, otherTangent, type L3 } from '@/lib/algebraic-geometry/conics';
import { DemoCallout, INK, Key, Legend, polyline } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';
import { inkConic, inkLine } from '../shared/conicInk';

type P = [number, number][];
const START: P = [[-1.9, -1.35], [1.5, -1.75], [2.3, 0.7], [0.1, 2.1], [-2.35, 0.75]];

export function FiveTangents() {
  const [pts, setPts] = useState<P>(START);
  const [cut, setCut] = useState(0.42);
  const lines = useMemo(() => pts.map((p, i) => lineThrough(p, pts[(i + 1) % 5])), [pts]);
  const r = useMemo(() => conicTouching(lines), [lines]);
  const kind = r ? classify(r.conic) : null;
  // the sixth tangent starts from a point on the side between corners 5 and 1 and cuts off corner 1
  const six = useMemo(() => {
    if (!r) return null;
    const [a, b] = [pts[4], pts[0]];
    const from: [number, number] = [a[0] + (b[0] - a[0]) * cut, a[1] + (b[1] - a[1]) * cut];
    const t = otherTangent(r.conic, [...from, 1] as L3, lines[4]);
    const other = affine(meetOf(t, lines[0]));
    if (!other || !t.every(Number.isFinite)) return null;
    const corners: P = [from, other, pts[1], pts[2], pts[3], pts[4]];
    const diagonals = [0, 1, 2].map((i) => lineThrough(corners[i], corners[i + 3]));
    return { t, corners, diagonals, point: affine(meetOf(diagonals[0], diagonals[1])) };
  }, [r, pts, lines, cut]);
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0.1, span: 2.6 }}
        label="Five lines, the conic that touches all of them, and a sixth tangent. The three long diagonals of the hexagon meet in one point."
        grid={false}
        deps={[r, six]}
        draw={(ctx, f) => {
          for (const l of lines) inkLine(ctx, f, l, 'rgba(203, 213, 225, 0.45)', 1.3);
          inkConic(ctx, f, r?.conic ?? null, INK.curveSoft, 9);
          inkConic(ctx, f, r?.conic ?? null, INK.curve, 2.8);
          for (const c of r?.contacts ?? []) {
            const p = affine(c);
            if (p) mark(ctx, f.x(p[0]), f.y(p[1]), 'disc', INK.curve, 5);
          }
          if (!six) return;
          inkLine(ctx, f, six.t, INK.complex, 2);
          for (let i = 0; i < 3; i++) polyline(ctx, [six.corners[i], six.corners[i + 3]].map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), INK.other, 1.8, [6, 5]);
          for (const c of six.corners.slice(0, 2)) mark(ctx, f.x(c[0]), f.y(c[1]), 'disc', INK.complex, 5);
          if (six.point) mark(ctx, f.x(six.point[0]), f.y(six.point[1]), 'disc', INK.found, 8);
        }}
        handles={pts.map(([x, y], i) => ({ id: String(i), x, y, label: `Corner ${i + 1}`, tag: String(i + 1), colour: INK.other }))}
        onMove={(id, x, y) => setPts((p) => p.map((v, i) => (i === Number(id) ? [x, y] : v)))}
      />
      <DemoControls>
        <LabeledSlider label="Slide the sixth tangent" value={cut} min={0.05} max={0.95} step={0.01} displayValue={cut.toFixed(2)} onValueChange={setCut} />
        <ActionButton onClick={() => setPts(START)}>Reset corners</ActionButton>
        <Legend>
          <Key colour={INK.curve}>conic touching five lines</Key>
          <Key colour={INK.complex}>a sixth tangent</Key>
          <Key colour={INK.other} dashed>long diagonals of the hexagon</Key>
          <Key colour={INK.found} dot>where they meet</Key>
        </Legend>
        <DemoCallout>
          {!r || !six ? (
            <p>These five lines do not fix a smooth conic: three of them pass through one point, or two coincide. Move a corner.</p>
          ) : (
            <p>
              <strong>Five lines fix a conic, just as five points do.</strong> Here it is {kind === 'hyperbola' ? 'a hyperbola' : kind === 'parabola' ? 'a parabola' : `${kind === 'ellipse' ? 'an' : 'a'} ${kind}`}. Add any sixth tangent and the six lines make a hexagon round it. Its three long diagonals always pass through one point, which Charles-Julien Brianchon proved
              as a student and published in 1806.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
