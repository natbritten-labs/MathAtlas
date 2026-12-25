'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { add, constant, equal, poly } from '@/lib/algebraic-geometry/poly';
import { criticalPoints } from '@/lib/algebraic-geometry/critical';
import { qfrom, qneg } from '@/lib/algebraic-geometry/rational';
import { surfaceData } from '@/lib/algebraic-geometry/surface';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { DemoCallout, plural, PolyInput, usePoly } from '../shared/kit';
import { SurfaceView } from '../shared/SurfaceView';

const FAMILIES = [
  { id: 'waves', name: 'A lattice', equation: '4(x^4+y^4+z^4) - 4(x^2+y^2+z^2)', radius: 1.6, start: -1.5 },
  { id: 'cayley', name: 'A cubic', equation: 'x^2+y^2+z^2 + 4xyz', radius: 1.6, start: 0.16 },
  { id: 'two', name: 'Two hills', equation: '(x^2+y^2+z^2)^2 - 2(x^2-y^2) + z^2 + x/5', radius: 1.8, start: -0.1 },
];

export function SingularityExplorer() {
  const [id, setId] = useState('cayley');
  const family = FAMILIES.find((f) => f.id === id)!;
  const eq = usePoly(family.equation, 'xyz', { maxDegree: 6, check: (p) => (surfaceData(p).exponents.every((e) => e.every((k) => k === 0)) ? 'That has no letters left in it.' : null) });
  const same = useMemo(() => equal(eq.poly, poly(family.equation, 'xyz')), [eq.poly, family]);
  const [level, setLevel] = useState(family.start);
  const points = useMemo(() => criticalPoints(eq.poly, family.radius), [eq.poly, family.radius]);
  const values = useMemo(() => points.reduce<number[]>((v, p) => (v.length && Math.abs(v[v.length - 1] - p.value) < 1e-6 * (1 + Math.abs(p.value)) ? v : [...v, p.value]), []), [points]);
  const spread = Math.max(0.5, values.length ? values[values.length - 1] - values[0] : 1);
  const lo = Math.floor(10 * ((values[0] ?? 0) - 0.4 * spread)) / 10;
  const hi = Math.ceil(10 * ((values[values.length - 1] ?? 0) + 0.4 * spread)) / 10;
  const step = (hi - lo) / 400;
  const shown = Math.min(hi, Math.max(lo, level));
  const here = points.filter((p) => Math.abs(p.value - shown) < 0.55 * step);
  const data = useMemo(() => surfaceData(add(eq.poly, constant(3, qneg(qfrom(shown))))), [eq.poly, shown]);
  const scene = useMemo(
    () => ({
      shape: data,
      coefficients: data.coefficients,
      radius: family.radius,
      look: VIOLET_LOOK,
      balls: points.filter((p) => Math.abs(p.value - shown) < 0.55 * step).slice(0, 20).map((p) => ({ at: p.at, size: 0.035 * family.radius, ink: [1, 0.12, 0.2] as [number, number, number] })),
    }),
    [data, points, shown, step, family.radius],
  );
  const next = values.find((v) => v > shown + 0.55 * step);
  const before = [...values].reverse().find((v) => v < shown - 0.55 * step);
  const kinds = ['a new closed piece appears', 'a neck opens and joins the surface on its two sides', 'a neck pinches off', 'a closed piece shrinks away'];
  return (
    <DemoFrame>
      <SurfaceView scene={scene} label={`The points where the polynomial equals ${shown.toFixed(3)}.`} spin={false} />
      <DemoControls>
        <OptionGroup
          aria-label="Family of surfaces"
          options={[...FAMILIES.map((f) => ({ value: f.id, label: f.name })), { value: 'own', label: 'Your own' }]}
          value={same ? id : 'own'}
          onValueChange={(v) => {
            if (v === 'own') {
              eq.setText('x^2 + y^2 + z^4 - z^2');
              return;
            }
            const f = FAMILIES.find((q) => q.id === v)!;
            setId(v);
            eq.setText(f.equation);
            setLevel(f.start);
          }}
        />
        <PolyInput state={eq} label="Polynomial p in x, y and z" suffix="= level" />
        <LabeledSlider label="Level" value={shown} min={lo} max={hi} step={step} displayValue={shown.toFixed(3)} onValueChange={setLevel} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => before !== undefined && setLevel(before)} disabled={before === undefined}>← Special level below</ActionButton>
          <ActionButton onClick={() => next !== undefined && setLevel(next)} disabled={next === undefined} primary>Special level above →</ActionButton>
        </div>
        <DemoCallout>
          {here.length ? (
            <p>
              <strong>A singular surface.</strong> At this level it has {plural(here.length, 'cone point')}, marked in red, where all three partial derivatives are zero at once. Going up through this level,{' '}
              {[...new Set(here.map((p) => kinds[p.index]))].join(', and ')}. A cone is the instant in between.
            </p>
          ) : points.length ? (
            <p>
              <strong>Smooth here.</strong> In this ball the search found {plural(points.length, 'point')} where all three partial derivatives vanish, at {plural(values.length, 'level')}: {values.slice(0, 6).map((v) => v.toFixed(3).replace('-', '−')).join(', ')}
              {values.length > 6 ? ', …' : ''}. At each of them the shape changes near that point.
            </p>
          ) : (
            <p>The search found no simple cone point at any level in this ball. It does not report worse singular points, such as cusps and pinch points.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
