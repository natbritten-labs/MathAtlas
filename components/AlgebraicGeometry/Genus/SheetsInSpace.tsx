'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { patches } from '@/lib/algebraic-geometry/cover';
import { sheetsOf, slicePoly } from '@/lib/algebraic-geometry/monodromy';
import { degreeIn } from '@/lib/algebraic-geometry/poly';
import { polyRoots } from '@/lib/complex/polynomial';
import { abs, cx, type Complex } from '@/lib/complex/arithmetic';
import { clamp, DemoCallout, Examples, INK, Key, Legend, PolyInput, plural, usePoly } from '../shared/kit';
import { paintSorted, patch, Space, tube, type Item, type P3 } from '../shared/Space';

const LIST = [
  { name: 'Square root', value: 'y^2 - x' },
  { name: 'Cube root', value: 'y^3 - x' },
  { name: 'A smooth cubic', value: 'y^2 - x^3 + x' },
  { name: 'Three sheets', value: 'y^3 - 3y - 2x' },
  { name: 'A circle', value: 'x^2 + y^2 - 1' },
];
/** Colour by the direction of y, so that places which only seem to cross have different colours. */
function hue(y: Complex): [number, number, number] {
  const a = Math.atan2(y.im, y.re);
  const c = (k: number) => 150 + 95 * Math.cos(a - k);
  return [c(0.4), c(2.6) * 0.72, c(4.4) + 15];
}

export function SheetsInSpace() {
  const state = usePoly(LIST[0].value, 'xy', { maxDegree: 5, check: (p) => (degreeIn(p, 1) < 1 ? 'Type an equation with y in it.' : null) });
  const [part, setPart] = useState<'re' | 'im'>('re');
  const [cut, setCut] = useState(100);
  const s = useMemo(() => sheetsOf(state.poly), [state.poly]);
  const reach = Math.max(1, ...s.branch.map((b) => Math.max(Math.abs(b.re), Math.abs(b.im)))) * 1.3 + 0.1;
  const faces = useMemo(() => patches(s, reach, s.n > 3 ? 22 : 28), [s, reach]);
  const tall = useMemo(() => Math.max(1e-6, ...faces.flatMap((p) => p.corners.map((c) => Math.abs(c.y[part])))), [faces, part]);
  const joins = useMemo(() => s.branch.map((b) => {
    // the values of y that have come together there
    const y = polyRoots(slicePoly(s, cx(b.re + 1e-9, b.im))).sort((p, q) => p.re - q.re || p.im - q.im);
    const near = y.find((v, i) => y.some((u, k) => k !== i && abs({ re: u.re - v.re, im: u.im - v.im }) < 1e-3)) ?? y[0];
    return { b, y: near ?? cx(0) };
  }), [s]);
  const put = (x: Complex, y: Complex): P3 => [x.re / reach, x.im / reach, (clamp(y[part] / tall, -1.05, 1.05)) * 0.8];
  const limit = (cut / 100) * 2 - 1;
  return (
    <DemoFrame>
      <Space
        size={1.62}
        centre={[0, 0, -0.08]}
        start={{ yaw: 0.65, pitch: 0.5 }}
        spin
        className="aspect-square sm:aspect-[8/5]"
        deps={[faces, tall, part, cut, joins]}
        label={`The complex curve as ${plural(s.n, 'sheet')} over the x-plane.`}
        draw={(ctx, shot) => {
          const items: Item[] = [];
          for (const f of faces) {
            const p = f.corners.map((c) => put(c.x, c.y));
            if (p[0][1] > limit) continue;
            const y = f.corners[0].y;
            items.push(patch(shot, p, hue(y), 0.93));
          }
          const e: P3[] = [[-1, -1, -0.95], [1, -1, -0.95], [1, 1, -0.95], [-1, 1, -0.95]];
          items.push(...tube(shot, e, 'rgba(148, 163, 184, 0.55)', 1.2, true).map((i) => ({ ...i, depth: -9 })));
          for (const j of joins) {
            const p = put(j.b, j.y);
            if (p[1] > limit) continue;
            const [x, y] = shot.at(p);
            const floor = shot.at([p[0], p[1], -0.95]);
            items.push({ depth: -8, paint: (c) => dot(c, floor[0], floor[1], 3.5) }, { depth: 9, paint: (c) => dot(c, x, y, 5) });
          }
          paintSorted(ctx, items);
        }}
      />
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples items={LIST} onPick={state.setText} />
        <OptionGroup aria-label="What the height shows" options={[{ value: 're', label: 'Height: real part of y' }, { value: 'im', label: 'Height: imaginary part of y' }]} value={part} onValueChange={setPart} />
        <LabeledSlider label="Cut away the far side" value={cut} min={5} max={100} displayValue={cut === 100 ? 'whole' : `${cut}%`} onValueChange={setCut} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={s.n} label="sheets" />
          <DemoStat value={s.branch.length} label="branch points in the plane" />
        </div>
        <Legend>
          <Key colour={INK.singular} dot>a branch point, and the place below it on the x-plane</Key>
        </Legend>
        <DemoCallout>
          <p>
            <strong>{s.n === 1 ? 'One sheet, so nothing to join.' : `${s.n} sheets, joined into one surface.`}</strong> The floor is the plane of complex numbers x, and the surface shows the values of y above it. Colour shows the direction of y as a complex number.
            {s.n > 1 && ' Where two sheets pass through each other in different colours, they do not meet. The missing fourth dimension keeps them apart. They really join only at the rose dots.'}
          </p>
          {s.n > 1 && <p className="mt-2">Follow the colours once round a rose dot and you arrive on a different sheet. Switch the height to the other part of y, and the false crossings move while the rose dots stay over the same places.</p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = INK.singular;
  c.strokeStyle = INK.background;
  c.lineWidth = 2;
  c.fill();
  c.stroke();
}
