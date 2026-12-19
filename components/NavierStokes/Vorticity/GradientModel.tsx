'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { invariants, norm, runRestrictedEuler, type Matrix } from '@/lib/navier-stokes/vortex';
import { seededRandom } from '@/lib/navier-stokes/flow2d';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * The restricted Euler equations (Vieillefosse, 1982) for the velocity-gradient matrix of one drop:
 * the same equation in two dimensions stands still and in three blows up in finite time.
 */

const UNTIL = 12;

function gradient(dim: 2 | 3, strain: number, shape: number, spin: number, tilt: number): Matrix {
  if (dim === 2)
    return [
      [strain, -spin / 2],
      [spin / 2, -strain],
    ];
  // Strain with principal rates s, ms and −(1 + m)s along x, y, z; spin axis tilted from z in the xz plane.
  const wx = spin * Math.sin(tilt);
  const wz = spin * Math.cos(tilt);
  return [
    [strain, -wz / 2, 0],
    [wz / 2, shape * strain, -wx / 2],
    [0, wx / 2, -(1 + shape) * strain],
  ];
}

export function GradientModel() {
  const [dim, setDim] = useState<'2' | '3'>('3');
  const [strain, setStrain] = useState(4);
  const [shape, setShape] = useState(2);
  const [spin, setSpin] = useState(15);
  const [tilt, setTilt] = useState(40);
  const [draws, setDraws] = useState(0);
  const d = dim === '2' ? 2 : 3;
  const a0 = useMemo(() => gradient(d, strain / 10, shape / 10, spin / 10, (tilt * Math.PI) / 180), [d, strain, shape, spin, tilt]);
  const run = useMemo(() => runRestrictedEuler(a0, UNTIL, 1e4), [a0]);
  const start = norm(a0);
  const inv = invariants(a0);
  const size = Math.max(1.5, start * 2);
  const curve = useMemo(() => Array.from({ length: 161 }, (_, i) => ((i - 80) / 80) * 4).map((r) => [r, -Math.cbrt((27 / 4) * r * r)] as [number, number]), []);
  const stride = Math.max(1, Math.floor(run.path.length / 800));
  const path = run.path.filter((_, i) => i % stride === 0 || i === run.path.length - 1);

  let callout: string;
  if (start === 0) callout = 'The drop is neither strained nor spinning, so nothing happens. Move a slider.';
  else if (dim === '2')
    callout = `In two dimensions the square of the gradient matrix is a multiple of the identity, so the two terms cancel and the matrix never changes: |A| stays at ${fmt(start)} for ever. Nothing in this model can blow up in 2D.`;
  else if (run.blowUp !== null)
    callout = `In three dimensions the same equation feeds on itself. The gradient of this drop passes 10⁴ at t = ${run.blowUp.toFixed(2)} and reaches infinity there. ${inv.q > 0 ? 'It starts with spin stronger than strain, and the strain overtakes it.' : 'It starts with strain stronger than spin.'} The path in the lower chart runs off along the right-hand branch of the dashed curve.`;
  else callout = `This start has not blown up by t = ${UNTIL}: it lies very close to the exceptional ones, where strain and spin balance. Change any slider a little and it will.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Size of the velocity gradient against time, on a logarithmic scale."
          series={[{ points: path.map((p) => [p.t, p.norm]), color: INK.flow, label: 'size of the gradient |A|' }]}
          logY
          xDomain={[0, run.blowUp !== null ? Math.min(UNTIL, run.blowUp * 1.15) : UNTIL]}
          yDomain={[0.05, 1e4]}
          markers={run.blowUp !== null ? [{ x: run.blowUp, color: INK.dissipation, label: 'blow-up' }] : []}
          xLabel="time"
        />
        <LineChart
          label="The path of the drop in the plane of the invariants Q and R."
          series={[
            { points: curve, color: INK.exact, dashed: true, label: '27R²/4 + Q³ = 0' },
            { points: path.map((p) => [p.r, p.q]), color: INK.flow, label: 'path' },
            { points: [[inv.r, inv.q]], color: INK.highlight, dots: true, line: false, label: 'start' },
          ]}
          xDomain={[-size, size]}
          yDomain={[-size * 1.3, size]}
          xLabel="R = −det A"
          yLabel="Q: spin up, strain down"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Dimension"
            options={[
              { value: '2', label: 'Two dimensions' },
              { value: '3', label: 'Three dimensions' },
            ]}
            value={dim}
            onValueChange={setDim}
          />
          <ActionButton
            onClick={() => {
              const rnd = seededRandom(100 + draws);
              setDraws((k) => k + 1);
              setStrain(Math.round(-10 + 20 * rnd()));
              setShape(Math.round(-10 + 20 * rnd()));
              setSpin(Math.round(30 * rnd()));
              setTilt(Math.round(90 * rnd()));
            }}
          >
            Random start
          </ActionButton>
        </div>
        <LabeledSlider label="Strain" value={strain} min={-10} max={10} displayValue={(strain / 10).toFixed(1)} onValueChange={(v) => setStrain(Math.round(v))} />
        <LabeledSlider label="Spin" value={spin} min={0} max={30} displayValue={(spin / 10).toFixed(1)} onValueChange={(v) => setSpin(Math.round(v))} />
        {dim === '3' && (
          <>
            <LabeledSlider label="Second strain, as a share of the first" value={shape} min={-10} max={10} displayValue={(shape / 10).toFixed(1)} onValueChange={(v) => setShape(Math.round(v))} />
            <LabeledSlider label="Tilt of the spin axis" value={tilt} min={0} max={90} displayValue={`${tilt}°`} onValueChange={(v) => setTilt(Math.round(v))} />
          </>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(start)} label="Starting size |A|" />
          <DemoStat value={run.blowUp !== null ? run.blowUp.toFixed(3) : 'never seen'} label="Blow-up time" tone="rose" />
          <DemoStat value={fmt(inv.q)} label="Starting Q" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The model is dA/dt = −A² + (tr A²/d) I, integrated with steps that shrink as A grows and stopped when |A| passes 10⁴. It keeps only the part of the pressure
          that acts at the drop itself and leaves out viscosity, so a blow-up here says nothing certain about a real fluid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
