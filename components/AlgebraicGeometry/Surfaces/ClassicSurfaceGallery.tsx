'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { degree, equal, poly, terms, type Poly } from '@/lib/algebraic-geometry/poly';
import { MAX_SURFACE_DEGREE, surfaceData } from '@/lib/algebraic-geometry/surface';
import { SURFACE_PRESETS } from '@/lib/algebraic-geometry/surfaces';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { DemoCallout, PolyInput, usePoly } from '../shared/kit';
import { SurfaceView } from '../shared/SurfaceView';

const surfaceCheck = (p: Poly) => (degree(p) < 1 ? 'That has no letters left in it, so there is no surface.' : null);

/** Mirror symmetries that can be read off the exponents. */
function mirrors(p: Poly): string[] {
  return ['x', 'y', 'z'].filter((_, i) => terms(p).every((t) => t.e[i] % 2 === 0));
}

export function ClassicSurfaceGallery() {
  const [id, setId] = useState('barth');
  const eq = usePoly(SURFACE_PRESETS.find((s) => s.id === 'barth')!.equation, 'xyz', { maxDegree: MAX_SURFACE_DEGREE, check: surfaceCheck });
  const [radius, setRadius] = useState(1.75);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(0.15);
  const data = useMemo(() => surfaceData(eq.poly), [eq.poly]);
  const preset = SURFACE_PRESETS.find((s) => s.id === id)!;
  const same = useMemo(() => equal(eq.poly, poly(preset.equation, 'xyz')), [eq.poly, preset]);
  const scene = useMemo(() => ({ shape: data, coefficients: data.coefficients, radius, look: VIOLET_LOOK, cut: open ? cut * radius : undefined }), [data, radius, open, cut]);
  const d = degree(eq.poly);
  const m = mirrors(eq.poly);
  const left = data.degree;
  return (
    <DemoFrame>
      <SurfaceView scene={scene} label={`The surface ${same ? preset.name : 'typed below'}, of degree ${d}.`} />
      <DemoControls>
        <OptionGroup
          aria-label="Surface"
          options={[...SURFACE_PRESETS.map((s) => ({ value: s.id, label: s.name })), { value: 'own', label: 'Your own' }]}
          value={same ? id : 'own'}
          onValueChange={(v) => {
            if (v === 'own') {
              eq.setText('x^2 + y^2 - z^2 - 1/4');
              return;
            }
            const s = SURFACE_PRESETS.find((q) => q.id === v)!;
            setId(v);
            eq.setText(s.equation);
            setRadius(s.radius);
          }}
        />
        <PolyInput state={eq} label="Equation of the surface in x, y and z" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of the viewing ball" value={radius} min={0.5} max={5} step={0.05} displayValue={radius.toFixed(2)} onValueChange={setRadius} />
          <div className="space-y-2">
            <ToggleButton pressed={open} onPressedChange={setOpen} aria-label="Cut the surface open">{open ? 'Cut open' : 'Cut it open'}</ToggleButton>
            {open && <LabeledSlider label="Where to cut" value={cut} min={-0.95} max={0.95} step={0.01} displayValue={cut.toFixed(2)} onValueChange={setCut} />}
          </div>
        </div>
        <DemoCallout>
          <p>
            {same ? <><strong>{preset.name}.</strong> {preset.note} </> : <><strong>Your surface.</strong> </>}
            <MathText>{`Its degree is ${d}, so a straight line that does not lie on it crosses it ${d === 1 ? 'at most once' : `at most ${d} times`}.`}</MathText>
            {m.length > 0 && ` Every power of ${m.join(' and of ')} is even, so ${m.length === 1 ? `swapping ${m[0]} for −${m[0]} changes nothing: a mirror.` : 'each of those letters gives a mirror.'}`}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{left < d ? `This equation has a repeated factor. A repeat adds no points, so the surface is drawn from the equation of degree ${left} that is left when each factor is taken once. Violet and orange are its two sides.` : 'Violet is one side of the surface and orange the other: the sides where the polynomial is positive and negative.'}</p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
