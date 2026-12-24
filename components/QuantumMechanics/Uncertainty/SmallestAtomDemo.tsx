'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BOHR, COULOMB, H2M, PROTON } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, sci, useCanvas } from '../shared/kit';

/** The size of an atom as a bargain between confinement and attraction. */

type Kind = 'electron' | 'helium' | 'muon';
const MUON = 206.7682830;
const KINDS: Record<Kind, { label: string; mass: number; Z: number; name: string }> = {
  electron: { label: 'Hydrogen', mass: PROTON / (1 + PROTON), Z: 1, name: 'an electron and a proton' },
  helium: { label: 'Helium ion, He⁺', mass: 1 / (1 + 1 / 7294.29954), Z: 2, name: 'one electron and a helium nucleus' },
  muon: { label: 'Muonic hydrogen', mass: (MUON * PROTON) / (MUON + PROTON), Z: 1, name: 'a muon and a proton' },
};

export function SmallestAtomDemo() {
  const [kind, setKind] = useState<Kind>('electron');
  const [size, setSize] = useState(2.6);
  const { mass, Z, name } = KINDS[kind];
  const unit = BOHR / (mass * Z);
  const a = size * unit;
  const kinetic = (r: number) => H2M / mass / (r * r);
  const potential = (r: number) => (-Z * COULOMB) / r;
  const depth = kinetic(unit);
  const total = kinetic(a) + potential(a);
  const big = depth > 1000 ? 1000 : 1;
  const show = (e: number) => `${fmt(e / big, big > 1 || Math.abs(e) < 100 ? 2 : 1)} ${big > 1 ? 'keV' : 'eV'}`;
  // The pull towards the best size: minus the slope of the total.
  const best = Math.abs(size - 1) < 0.03;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cloud = Math.min(150, width * 0.36);
      const p = makePlot(width - cloud, height, [0, 5], [-3, 3], { left: 48, right: 6, top: 14, bottom: 42 });
      drawAxes(ctx, p, [0, 1, 2, 3, 4], [-2, -1, 0, 1, 2], { xLabel: `radius a (units of ${sci(unit, 2)} nm)`, yLabel: 'energy', fmtY: (v) => (v === 0 ? '0' : fmt((v * depth) / big, big > 1 || depth * v < 10 ? 1 : 0)) });
      const pts = Array.from({ length: 300 }, (_, i) => 0.3 + (i / 299) * 4.7);
      drawCurve(ctx, p, pts.map((r) => [r, kinetic(r * unit) / depth]), INK.re, 2);
      drawCurve(ctx, p, pts.map((r) => [r, potential(r * unit) / depth]), INK.potential, 2);
      drawCurve(ctx, p, pts.map((r) => [r, (kinetic(r * unit) + potential(r * unit)) / depth]), INK.energy, 3);
      const px = p.x(size);
      line(ctx, px, p.top, px, p.top + p.height, INK.muted, 1, [3, 3]);
      for (const [e, c] of [[kinetic(a), INK.re], [potential(a), INK.potential], [total, INK.energy]] as const) if (Math.abs(e / depth) < 3) disc(ctx, px, p.y(e / depth), 5, c);
      // The cloud |ψ|² ∝ e^(−2r/a), drawn to the same scale as the axis.
      const cx = width - cloud / 2 - 4;
      const cy = height / 2;
      const R = (cloud / 2 - 6) / 5;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 5 * R);
      for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(52, 211, 153, ${(Math.exp((-2 * i * 0.5) / size) * 0.9).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 5 * R, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = INK.exact;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, size * R, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, cx, cy, 2.5, INK.data);
      label(ctx, 'the cloud', cx, cy - 5 * R - 12, INK.dim, 'center');
    },
    [kind, size],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`At radius ${sci(a, 2)} nanometres the total energy is ${show(total)}`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Atom" options={(Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k].label }))} value={kind} onValueChange={setKind} />
        <div className="flex items-end gap-3">
          <LabeledSlider className="flex-1" label="Radius of the cloud, a" value={size} displayValue={`${sci(a, 2)} nm`} min={0.4} max={5} step={0.02} onValueChange={setSize} />
          <ActionButton onClick={() => setSize(1)}>Lowest</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={show(kinetic(a))} label="energy of motion, from confinement" />
          <DemoStat value={show(potential(a))} label="energy of attraction" tone="amber" />
          <DemoStat value={show(total)} label="total" tone="emerald" />
        </div>
        <DemoCallout>
          {best ? (
            <>
              This is the lowest the total can go: {show(total)} at a radius of {sci(a, 2)} nm. {kind === 'electron' ? 'Those are the measured size and binding energy of hydrogen.' : kind === 'muon' ? 'The muon is 207 times heavier than the electron, so confinement costs it less, and its atom is about 186 times smaller.' : 'Twice the charge makes the atom half the size and four times as tightly bound.'}
            </>
          ) : size < 1 ? (
            <>Too small. Attraction has gained, but confinement costs more: halving the radius doubles the first and quadruples the second. That is why an atom does not collapse.</>
          ) : (
            <>Too large. The cloud can lower its energy by drawing in closer to the nucleus. Slide the radius down to where the green curve is lowest.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.re}>energy of motion, ħ²/2ma²</Key>
          <Key colour={INK.potential}>attraction, −Ze²/4πε₀a</Key>
          <Key colour={INK.energy}>total</Key>
        </Legend>
        <DemoNote>
          For {name}. These are the exact averages for a wave shaped like e<sup>−r/a</sup>, which at the best radius is the true lowest state. The mass is the reduced mass of the pair. The second picture shows the cloud,
          with a dashed circle at a.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
