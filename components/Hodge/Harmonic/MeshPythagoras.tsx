'use client';

import React, { useMemo, useState } from 'react';
import { d0, faceVectors, inner1, seededRandom } from '@/lib/hodge/dec';
import { bumpPotential, combine, energy, type Bump } from '@/lib/hodge/harmonic';
import { ActionButton, DemoCallout, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { SurfaceView } from '../shared/SurfaceView';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { type Surface, fmt, mixColour, sci, useSurface } from './surfaces';
import { arrowScale } from './drawing';

/**
 * Pythagoras for flows on a torus: ‖h + s·dα‖² computed from the sum, beside ‖h‖² + s²‖dα‖² computed
 * from the two parts separately. They agree because gradients are orthogonal to harmonic forms, so the
 * harmonic form h has the least energy of all the flows h + dα in its class.
 */

function randomBumps(surface: Surface, seed: number): Bump[] {
  const r = seededRandom(1000 + seed);
  return Array.from({ length: 6 }, () => ({ vertex: Math.floor(r() * surface.mesh.vertexCount), height: 2 * r() - 1, width: 0.4 + 0.3 * r() }));
}

export function MeshPythagoras() {
  const surface = useSurface('torus');
  if (!surface) return <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">Computing the torus and its harmonic flows…</div>;
  return <MeshPanel surface={surface} />;
}

function MeshPanel({ surface }: { surface: Surface }) {
  const { mesh, stars, dual } = surface;
  const [s, setS] = useState(1);
  const [seed, setSeed] = useState(1);

  const h = useMemo(() => combine([1, 0.5], dual, mesh.edgeCount), [dual, mesh]);
  const hEnergy = useMemo(() => energy(stars, h), [stars, h]);
  const grad = useMemo(() => {
    const g = d0(mesh, bumpPotential(mesh, randomBumps(surface, seed)));
    // Scale α so that at s = 1 the gradient has twice the energy of h.
    const e = energy(stars, g);
    const k = e > 0 ? Math.sqrt((2 * hEnergy) / e) : 0;
    return g.map((x) => k * x);
  }, [mesh, stars, surface, seed, hEnergy]);

  const scaled = useMemo(() => grad.map((x) => s * x), [grad, s]);
  const omega = useMemo(() => combine([1, 1], [h, scaled], mesh.edgeCount), [h, scaled, mesh]);
  const whole = energy(stars, omega);
  const gradEnergy = energy(stars, scaled);
  const parts = hEnergy + gradEnergy;
  const cross = 2 * inner1(stars, h, scaled);
  const relative = parts > 0 ? Math.abs(whole - parts) / parts : 0;

  const hVectors = useMemo(() => faceVectors(mesh, h), [mesh, h]);
  const scale = useMemo(() => arrowScale(mesh, hVectors), [mesh, hVectors]);
  const vectors = useMemo(() => faceVectors(mesh, omega), [mesh, omega]);
  const share = whole > 0 ? gradEnergy / whole : 0;
  const arrowColour = mixColour(INK.harmonic, INK.exact, Math.sqrt(share));
  const hPct = parts > 0 ? (100 * hEnergy) / parts : 100;

  return (
    <div className="space-y-4">
      <SurfaceView
        mesh={mesh}
        height={300}
        vectors={vectors}
        vectorColour={arrowColour}
        vectorScale={scale}
        ariaLabel="A torus carrying the flow h plus s times a gradient, drawn as arrows. Drag to turn it."
      />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <LabeledSlider label="How much gradient s" value={s} min={0} max={3} step={0.01} displayValue={`× ${fmt(s, 2)}`} onValueChange={setS} tone="blue" />
        <ActionButton onClick={() => setSeed((x) => x + 1)}>New random α</ActionButton>
      </div>
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>‖h + s dα‖², split into its two parts</span>
          <span className="font-mono tabular-nums">{fmt(whole, 4)}</span>
        </div>
        <div className="flex h-4 w-full overflow-hidden rounded" role="img" aria-label={`The energy of h is ${fmt(hPct, 0)} percent of the total.`}>
          <div style={{ width: `${hPct}%`, background: INK.harmonic }} />
          <div style={{ width: `${100 - hPct}%`, background: INK.exact }} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={fmt(whole, 9)} label="‖h + s dα‖², from the sum" tone="cyan" />
        <DemoStat value={fmt(parts, 9)} label="‖h‖² + s²‖dα‖², from the parts" />
        <DemoStat value={sci(relative)} label="relative difference" tone="emerald" />
        <DemoStat value={sci(cross)} label="cross term 2⟨h, s dα⟩" />
      </div>
      <DemoCallout>
        {s === 0 ? (
          <>The flow is the harmonic flow h alone, with energy {fmt(hEnergy, 4)}: the least of any flow with its periods.</>
        ) : (
          <>
            The gradient adds {fmt(gradEnergy, 4)} to the energy and nothing else: the sum and the parts agree to {sci(relative)}, because
            the cross term is zero. Every flow h + dα costs more than h, by exactly ‖dα‖².
          </>
        )}
      </DemoCallout>
      <Legend>
        <Key colour={INK.harmonic}>h, harmonic</Key>
        <Key colour={INK.exact}>the gradient s dα (arrows tint towards sky as it grows)</Key>
      </Legend>
      <DemoNote>
        h is the harmonic flow with period 1 round a<sub>1</sub> and ½ round b<sub>1</sub>; α is a sum of six random bumps, scaled so that
        at s = 1 the gradient has twice the energy of h. Energy is the sum over edges of the cotangent weight times the flow squared. The
        cross term vanishes because ⟨h, dα⟩ = ⟨δh, α⟩ and δh = 0; on the mesh this holds to the rounding of the solver.
      </DemoNote>
    </div>
  );
}
