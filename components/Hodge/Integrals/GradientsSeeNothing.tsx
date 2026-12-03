'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { d0, faceVectors, inner1, integrate, loopThroughPoints, seededRandom } from '@/lib/hodge/dec';
import { type Bump, bumpPotential, harmonicWithPeriods, tubeLoopPoints, tubeShiftRange } from '@/lib/hodge/periods';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { type Surface, fmt, mixColour, sci, useSurface } from './surfaces';
import { LoopName, potentialColours } from './shared';

/**
 * A flow ω = h + s·dα on a torus or a genus-2 surface: h harmonic, dα the gradient of a potential made
 * of bumps. The integrals of ω round the standard loops, and round a copy of a₁ the reader slides along
 * its ring, do not move as the gradient grows or bumps are added: gradients integrate to zero round
 * every loop, and closed flows give the same answer round loops that can be slid into each other.
 */

type G = 1 | 2;

const CHOICES: Record<G, { label: string; targets: number[] }[]> = {
  1: [
    { label: '1 round a₁, 0 round b₁', targets: [1, 0] },
    { label: '0 round a₁, 1 round b₁', targets: [0, 1] },
    { label: 'A mixture', targets: [1, -0.7] },
  ],
  2: [
    { label: '1 round a₁, 0 round the rest', targets: [1, 0, 0, 0] },
    { label: '1 round b₂, 0 round the rest', targets: [0, 0, 0, 1] },
    { label: 'A mixture', targets: [1, -0.6, 0.4, 0.8] },
  ],
};

const WIDTH: Record<G, number> = { 1: 0.6, 2: 0.4 };
const HEIGHTS = [1.6, -1.4, 1.2, -1.0];

function defaultBumps(surface: Surface): Bump[] {
  const r = seededRandom(7 * surface.genus);
  const g = surface.genus as G;
  return HEIGHTS.map((height) => ({ vertex: Math.floor(r() * surface.mesh.vertexCount), height, width: WIDTH[g] }));
}

export function GradientsSeeNothing() {
  const [genus, setGenus] = useState<G>(1);
  const surface = useSurface(genus);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[
            { value: 1 as G, label: 'Doughnut (genus 1)' },
            { value: 2 as G, label: 'Two holes (genus 2)' },
          ]}
          value={genus}
          onValueChange={setGenus}
          aria-label="Which surface"
        />
      </DemoControls>
      {surface ? (
        <GradientPanel key={genus} surface={surface} />
      ) : (
        <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">Computing the surface and its harmonic flows…</div>
      )}
    </DemoFrame>
  );
}

function GradientPanel({ surface }: { surface: Surface }) {
  const g = surface.genus as G;
  const { mesh, stars, basis, loops, drawn, tubeKind } = surface;
  const [choice, setChoice] = useState(0);
  const [amount, setAmount] = useState(2);
  const [bumps, setBumps] = useState<Bump[]>(() => defaultBumps(surface));
  const [lo, hi] = tubeShiftRange(tubeKind);
  const [shift, setShift] = useState(lo + 0.35 * (hi - lo));
  const [playing, setPlaying] = useState(false);
  const [direction, setDirection] = useState(1);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const h = useMemo(() => harmonicWithPeriods(basis, loops, CHOICES[g][choice].targets, mesh.edgeCount)?.form ?? new Float64Array(mesh.edgeCount), [basis, loops, g, choice, mesh]);
  const alpha = useMemo(() => bumpPotential(mesh, bumps), [mesh, bumps]);
  const grad = useMemo(() => d0(mesh, alpha), [mesh, alpha]);
  const omega = useMemo(() => h.map((x, e) => x + amount * grad[e]), [h, grad, amount]);
  const scaledGrad = useMemo(() => grad.map((x) => amount * x), [grad, amount]);
  const vectors = useMemo(() => faceVectors(mesh, omega), [mesh, omega]);
  const colours = useMemo(() => potentialColours(mesh, alpha.map((x) => amount * x), 4), [mesh, alpha, amount]);

  const movedPoints = useMemo(() => tubeLoopPoints(tubeKind, shift, 40), [tubeKind, shift]);
  const moved = useMemo(() => loopThroughPoints(mesh, movedPoints), [mesh, movedPoints]);
  const movedDrawn = useMemo(() => tubeLoopPoints(tubeKind, shift, 96, g === 1 ? 1.05 : 1.08), [tubeKind, shift, g]);

  useAnimationLoop((dt) => {
    let next = shift + direction * 0.7 * dt;
    if (g === 1) {
      next = ((next % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    } else if (next > hi || next < lo) {
      setDirection(-direction);
      next = Math.max(lo, Math.min(hi, next));
    }
    setShift(next);
  }, playing);

  const viewLoops: SurfaceLoop[] = useMemo(
    () => [...drawn.map((points, i) => ({ points, colour: i % 2 === 0 ? INK.loopA : INK.loopB })), { points: movedDrawn, colour: INK.accent, width: 0.011 }],
    [drawn, movedDrawn],
  );
  const markers = useMemo(() => bumps.map((b) => ({ vertex: b.vertex, colour: INK.exact })), [bumps]);

  const energyH = inner1(stars, h, h);
  const energyG = inner1(stars, scaledGrad, scaledGrad);
  const share = energyH + energyG > 0 ? energyG / (energyH + energyG) : 0;
  const arrowColour = mixColour(INK.harmonic, INK.exact, share);

  const rows = [
    ...loops.map((loop, i) => ({ name: <LoopName index={i} />, loop, moved: false })),
    { name: <span style={{ color: INK.accent }}>moved copy of a₁</span>, loop: moved, moved: true },
  ];
  const values = rows.map((row) => ({ omega: integrate(omega, row.loop), h: integrate(h, row.loop), grad: integrate(scaledGrad, row.loop) }));
  const agree = Math.abs(values[0].omega - values[values.length - 1].omega);
  const worstGrad = Math.max(...values.map((v) => Math.abs(v.grad)));

  const addBump = (vertex: number) =>
    setBumps((old) => [...old.slice(-11), { vertex, height: old.length % 2 === 0 ? 1.5 : -1.5, width: WIDTH[g] }]);

  return (
    <>
      <SurfaceView
        mesh={mesh}
        faceColours={colours}
        vectors={vectors}
        vectorColour={arrowColour}
        loops={viewLoops}
        markers={markers}
        onPickVertex={addBump}
        ariaLabel="A surface carrying a flow drawn as arrows, shaded by the potential of the gradient part, with the standard loops and a movable cyan copy of the first tube loop. Drag to turn it; click or tap to add a bump."
      />
      <DemoControls>
        <OptionGroup
          options={CHOICES[g].map((c, i) => ({ value: i, label: c.label, tone: 'emerald' as const }))}
          value={choice}
          onValueChange={setChoice}
          aria-label="Which harmonic flow h"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="How much gradient" value={amount} min={0} max={10} step={0.1} displayValue={`× ${fmt(amount, 1)}`} onValueChange={setAmount} tone="blue" />
          <LabeledSlider
            label="Slide the copy of a₁ along its ring"
            value={shift}
            min={lo}
            max={hi}
            step={0.01}
            displayValue={`${fmt((shift * 180) / Math.PI, 0)}°`}
            onValueChange={(v) => {
              setPlaying(false);
              setShift(v);
            }}
            tone="cyan"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!playing} onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Slide it round'}
          </ActionButton>
          <ActionButton onClick={() => setBumps([])}>Remove the bumps</ActionButton>
          <ActionButton onClick={() => setBumps(defaultBumps(surface))}>Reset the bumps</ActionButton>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">loop</th>
                <th className="py-1 pr-3 font-normal">∫ ω, the whole flow</th>
                <th className="py-1 pr-3 font-normal">∫ h, harmonic part</th>
                <th className="py-1 font-normal">∫ dα, gradient part</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans">{row.name}</td>
                  <td className="py-1 pr-3">{fmt(values[i].omega, 9)}</td>
                  <td className="py-1 pr-3">{fmt(values[i].h, 9)}</td>
                  <td className="py-1">{mounted ? sci(values[i].grad) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(100 * share, 1)}%`} label="share of the flow’s energy in the gradient" tone="blue" />
          <DemoStat value={String(bumps.length)} label="bumps in the potential α" />
          <DemoStat value={mounted ? sci(agree) : '—'} label="a₁ against its moved copy: difference" tone="cyan" />
          <DemoStat value={mounted ? sci(worstGrad) : '—'} label="largest integral of the gradient round a loop" />
        </div>
        <DemoCallout>
          {amount === 0 || bumps.length === 0 ? (
            <>
              There is no gradient now: the flow is the harmonic flow h alone. Raise the gradient or click the surface to add bumps, and
              watch the arrows change while the first column of numbers does not.
            </>
          ) : (
            <>
              The gradient carries {fmt(100 * share, 0)}% of the flow’s energy, so the arrows look nothing like h, yet every integral
              round a loop is exactly what h gives: round a closed loop a gradient climbs and descends by the same amount. The cyan copy
              of a₁ gives the same number as a₁ wherever it is slid.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.harmonic}>arrows: harmonic part</Key>
          <Key colour={INK.exact}>arrows tint towards sky as the gradient takes over; shading: the potential</Key>
          <Key colour={INK.loopA}>a-loops</Key>
          <Key colour={INK.loopB}>b-loops</Key>
          <Key colour={INK.accent}>the movable copy of a₁</Key>
        </Legend>
        <DemoNote>
          The flow is a number on each edge of the mesh, and an integral round a loop is the sum along its edges, so a gradient’s
          integral telescopes to exactly zero; what is left is rounding. The harmonic part and the gradient are perpendicular, so
          their energies simply add. Bumps are Gaussian hills (sky) and valleys (dark) in the potential α; click or tap the surface to
          add one. On the mesh, h is a discrete stand-in for the smooth harmonic form.
        </DemoNote>
      </DemoControls>
    </>
  );
}
