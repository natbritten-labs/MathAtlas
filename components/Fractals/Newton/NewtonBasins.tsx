'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { fromRoots, newtonFate, newtonOrbit } from '@/lib/fractals/newton';
import { DemoCallout, INK, PIECES } from '../shared/kit';
import { useRaster, type PlaneView } from '../shared/useRaster';
import { basinPainter } from './shade';

const HOME: PlaneView = { re: 0, im: 0, half: 1.9 };
const NAMES = ['teal', 'amber', 'sky', 'rose', 'violet'];
const start = (n: number): Complex[] => Array.from({ length: n }, (_, k) => cx(Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)));

/** Drag the roots of a polynomial and watch the starting points change allegiance. */
export function NewtonBasins() {
  const [roots, setRoots] = useState<readonly Complex[]>(() => start(3));
  const [from, setFrom] = useState(cx(-0.8, 0.3));
  const [step, setStep] = useState(1);
  const [view, setView] = useState(HOME);
  const p = useMemo(() => fromRoots(roots), [roots]);
  const paint = useMemo(() => basinPainter(p, roots, step, step < 0.5 ? 160 : 70), [p, roots, step]);
  const picture = useRaster(paint, view, { aspect: 1.25, width: 640 });
  const orbit = useMemo(() => newtonOrbit(p, from, step, 80), [p, from, step]);
  const fate = newtonFate(p, roots, from.re, from.im, step, 400);

  const overlay = useCallback((pen: Pen) => {
    pen.line(orbit, INK.exact, { width: 1.75, halo: true });
    orbit.slice(1).forEach((z) => pen.dot(z, INK.exact, 3));
  }, [orbit]);
  const far = Math.max(...orbit.map((z) => Math.hypot(z.re, z.im)));
  return (
    <DemoFrame>
      <Plane
        view={view}
        onView={setView}
        backdrop={picture}
        overlay={overlay}
        aspect={1.25}
        axes={false}
        label="Starting points coloured by the root that Newton’s method reaches"
        onTap={setFrom}
        handles={[
          ...roots.map((z, i) => ({ id: `root${i}`, label: `${NAMES[i]} root`, z, colour: PIECES[i], onMove: (to: Complex) => setRoots((old) => old.map((r, k) => (k === i ? to : r))) })),
          { id: 'from', label: 'starting point', z: from, onMove: setFrom, colour: INK.exact, tag: 'start' },
        ]}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Number of roots" value={roots.length} onValueChange={(n) => (setRoots(start(n)), setView(HOME))} options={[2, 3, 4, 5].map((n) => ({ value: n, label: `${n} roots` }))} />
          <ActionButton onClick={() => (setView(HOME), setRoots(start(roots.length)), setStep(1), setFrom(cx(-0.8, 0.3)))}>Reset</ActionButton>
        </div>
        <LabeledSlider label="Share of Newton’s step taken" displayValue={step.toFixed(2)} value={step} min={0.1} max={1.9} step={0.05} onValueChange={setStep} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fate.root < 0 ? 'no root yet' : NAMES[fate.root]} label="root reached from the white starting point" tone="amber" />
          <DemoStat value={fate.root < 0 ? '400+' : Math.ceil(fate.steps)} label="steps to come within 0.001 of it" />
        </div>
        <DemoCallout>
          {roots.length === 2
            ? Math.hypot(roots[0].re - roots[1].re, roots[0].im - roots[1].im) < 1e-6
              ? 'The two roots have become one double root, and every start goes to it, by smaller and smaller steps.'
              : 'With two roots there is no fractal. The border is the straight line half-way between them, and every start goes to the nearer root.'
            : step < 0.35
              ? 'Small steps make the method cautious. The regions become smoother, close to what you would get by flowing downhill, and each start needs many more steps.'
              : step > 1.4
                ? 'Overshooting makes the borders wilder, and near a root the method now swings from side to side as it closes in.'
                : far > 6
                  ? `This start was thrown ${far.toFixed(0)} units away before it came back. Near a point where the slope is zero, the tangent line meets the axis very far off.`
                  : 'Drag the white point across a border. Neighbouring starts end at different roots, and between any two colours a third turns up.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
