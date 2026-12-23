'use client';

import React, { useState } from 'react';
import { cx, div, formatComplex, isFinite2, type Complex } from '@/lib/complex/arithmetic';
import { gammaIntegral } from '@/lib/complex/continuation';
import { formula } from '@/lib/complex/formula';
import { gamma } from '@/lib/complex/special';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, OptionGroup, PortraitKey, tidyZero, TwoSides } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Γ defined by an integral on the right half-plane, then extended to the left a strip at a time. */

const VIEW = { re: 0.7, im: 0, half: 4.7 };
const GAMMA = formula('gamma(z)');
const PLACES = [
  { value: 0, label: '5', z: cx(5) },
  { value: 1, label: '½', z: cx(0.5) },
  { value: 2, label: '−½', z: cx(-0.5) },
  { value: 3, label: '−2.5 + i', z: cx(-2.5, 1) },
];

export function GammaStepByStep() {
  const [strips, setStrips] = useState(0);
  const [z, setZ] = useState(cx(1.5, 1));
  const edge = -strips;
  const covered = z.re > edge;
  // shift right until the integral converges comfortably, but never by more steps than are unlocked
  const used = covered ? Math.max(0, Math.min(strips, Math.ceil(0.5 - z.re))) : 0;
  const from = cx(z.re + used, z.im);
  const divisors = Array.from({ length: used }, (_, k) => cx(z.re + k, z.im));
  const integral = covered && from.re > 0.02 ? gammaIntegral(from).value : null;
  const value = integral && divisors.reduce((v, d) => div(v, d), integral);
  const direct = gamma(z);
  const ok = value !== null && isFinite2(value) && isFinite2(direct);
  const show = (w: Complex, d = 2) => formatComplex(tidyZero(w, 1e-6), d);
  const place = PLACES.find((p) => Math.abs(p.z.re - z.re) + Math.abs(p.z.im - z.im) < 1e-9);
  return (
    <DemoFrame>
      <div className="p-3 sm:p-4">
        <div className="mx-auto max-w-xl">
          <Plane view={VIEW} paint={GAMMA} label="Phase portrait of the gamma function" handles={[{ id: 'z', label: 'the point z', z, onMove: setZ, tag: 'z' }]} overlay={(pen) => {
            const x = Math.max(0, Math.min(pen.width, pen.x(edge)));
            pen.ctx.fillStyle = 'rgba(10,10,26,0.86)';
            pen.ctx.fillRect(0, 0, x, pen.height);
            pen.line([cx(edge, -9), cx(edge, 9)], INK.path, { width: 2 });
            for (let k = 0; k < strips + 1 && k < 5; k++) pen.dot(cx(-k), INK.bad, 5);
            if (used > 0) {
              for (let k = 0; k <= used; k++) pen.dot(cx(z.re + k, z.im), INK.output, 4);
              pen.arrow(z, from, INK.output, 2);
            }
          }} />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="strips added on the left" value={strips} min={0} max={4} displayValue={String(strips)} onValueChange={setStrips} />
        <OptionGroup aria-label="Places for z" className="flex-wrap" options={PLACES.map(({ value: v, label }) => ({ value: v, label: `z = ${label}` }))} value={place?.value ?? -1} onValueChange={(v) => {
          const next = PLACES[v].z;
          setZ(next);
          if (next.re <= edge) setStrips(Math.min(4, Math.ceil(-next.re)));
        }} />
        <Legend items={[[INK.path, 'edge of what is defined so far'], [INK.output, 'steps to the right'], [INK.bad, 'poles']]} />
        <p className="font-mono text-xs leading-relaxed text-muted-foreground">
          {!covered
            ? 'Not defined here yet. Add a strip.'
            : used === 0
              ? `Γ(${show(z)}) = ∫ tᶻ⁻¹ e⁻ᵗ dt, from 0 to ∞`
              : `Γ(${show(z)}) = Γ(${show(from)}) / (${divisors.map((d) => `(${show(d)})`).join('')})`}
        </p>
        <TwoSides left={ok ? value : null} right={ok ? direct : null} leftLabel={used ? 'from the integral and the divisions' : 'from the integral'} rightLabel="from an independent formula for Γ" tolerance={1e-6} />
        <DemoCallout tone={covered ? undefined : 'rose'}>
          {!covered
            ? 'To the left of the yellow line nothing has been defined yet.'
            : place?.value === 0
              ? 'Γ(5) = 4! = 24. At whole numbers Γ(n) = (n − 1)!, and the integral fills in everything between.'
              : place?.value === 1
                ? 'Γ(½) = √π ≈ 1.772: in this sense (−½)! is the square root of π.'
                : used
                  ? 'The integral diverges here. The rule Γ(z + 1) = zΓ(z) still says what the value must be, given values further right.'
                  : 'Here the integral converges and gives the value directly.'}
        </DemoCallout>
        <DemoNote>The whole portrait is painted from the start and uncovered as you go. The independent formula is Lanczos’s approximation, with the reflection formula on the left.</DemoNote>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
