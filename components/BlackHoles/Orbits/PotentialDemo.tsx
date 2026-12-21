'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { circularRadii, integrateOrbit, vTimelike } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, drawHole, fmt, label, makePlot, ring, useCanvas } from '../shared/kit';
import { drawOrbit } from './orbitDraw';

/**
 * The effective potential V(r) = (1 − 2M/r)(1 + L²/r²) for a particle of angular momentum L per
 * unit mass, against Newton's 1 − 2M/r + L²/r². Release the particle at rest (radially) at r₀ and
 * its energy line E² = V(r₀) decides its fate; the orbit itself is integrated alongside.
 */

const R_MAX = 40;
const newton = (r: number, L: number) => 1 - 2 / r + (L * L) / (r * r);

export function PotentialDemo() {
  const [L, setL] = useState(4);
  const [r0, setR0] = useState(20);
  const E2 = vTimelike(r0, L);
  const radii = circularRadii(L);
  const orbit = useMemo(() => integrateOrbit(r0, 0, L, { maxTau: 4000, maxSteps: 20_000, rMax: 120, sampleEvery: 2 }), [r0, L]);
  const rMin = Math.min(...orbit.samples.map((s) => s.r));
  const rMaxSeen = Math.max(...orbit.samples.map((s) => s.r));

  const ref = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 600;
      const orbitW = narrow ? 0 : Math.min(300, width * 0.38);
      const plotH = height;
      const plot = makePlot(width - orbitW, plotH, [2, R_MAX], [0.8, 1.12], { left: 52, right: 12, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [2, 6, 10, 20, 30, 40], [0.8, 0.9, 1, 1.1], { xLabel: 'r (M)', yLabel: 'V(r)', fmtY: (v) => fmt(v, 1) });
      const gr: [number, number][] = [];
      const nw: [number, number][] = [];
      for (let r = 2; r <= R_MAX; r += 0.05) {
        gr.push([r, vTimelike(r, L)]);
        nw.push([r, newton(r, L)]);
      }
      drawCurve(ctx, plot, nw, INK.newton, 1.8, [6, 4]);
      drawCurve(ctx, plot, gr, INK.gr, 2.4);
      // The energy line, solid where the particle can be.
      drawCurve(ctx, plot, [[2, E2], [R_MAX, E2]], INK.energy, 1, [2, 4]);
      const allowed: [number, number][] = [];
      for (let r = Math.max(2.01, rMin - 0.05); r <= Math.min(R_MAX, rMaxSeen + 0.05); r += 0.05) allowed.push([r, vTimelike(r, L) <= E2 + 1e-9 ? E2 : NaN]);
      drawCurve(ctx, plot, allowed, INK.energy, 2.4);
      disc(ctx, plot.x(r0), plot.y(Math.min(1.12, E2)), 5, INK.energy);
      if (radii) {
        const [unstable, stable] = radii;
        disc(ctx, plot.x(stable), plot.y(vTimelike(stable, L)), 4, INK.gr);
        if (unstable <= R_MAX) {
          ctx.strokeStyle = INK.gr;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(plot.x(unstable), plot.y(vTimelike(unstable, L)), 4, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      label(ctx, 'horizon', plot.x(2) + 4, plot.top + plot.height - 10, INK.dim);
      if (orbitW > 0) {
        const cx = width - orbitW / 2;
        const cy = height / 2;
        const reach = Math.min(60, Math.max(r0, rMaxSeen) * 1.08);
        const scale = (orbitW / 2 - 8) / reach;
        drawHole(ctx, cx, cy, 2 * scale);
        ring(ctx, cx, cy, 6 * scale, INK.grSoft, [3, 3]);
        drawOrbit(ctx, orbit.samples, cx, cy, scale, INK.gr, 1.3);
        disc(ctx, cx + r0 * scale, cy, 4, INK.energy);
        label(ctx, 'the orbit', cx, 12, INK.dim, 'center');
      }
    },
    [L, r0, orbit],
  );

  const fate =
    orbit.fate === 'plunged' ? 'plunges into the hole' : orbit.fate === 'escaped' ? 'escapes' : Math.abs(rMaxSeen - rMin) < 0.05 ? 'stays on a circular orbit' : `orbits between ${fmt(rMin, 2)} M and ${fmt(rMaxSeen, 2)} M`;

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`Effective potential for angular momentum ${fmt(L, 2)}; a particle released at ${fmt(r0, 1)} M ${fate}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Angular momentum L (per unit mass)" value={L} displayValue={`${fmt(L, 2)} M`} min={3} max={6} step={0.01} onValueChange={setL} />
        <LabeledSlider label="Released at r₀, moving only sideways" value={r0} displayValue={`${fmt(r0, 1)} M`} min={3} max={R_MAX} step={0.1} onValueChange={setR0} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(Math.sqrt(E2), 4)} label="energy E per unit mass" tone="emerald" />
          <DemoStat value={radii ? `${fmt(radii[1], 2)} M` : 'none'} label="stable circular orbit" tone="teal" />
          <DemoStat value={radii ? `${fmt(radii[0], 2)} M` : 'none'} label="unstable circular orbit" />
          <DemoStat value={orbit.fate === 'running' ? 'bound' : orbit.fate} label="fate" alarming={orbit.fate === 'plunged'} />
        </div>
        <DemoCallout>
          {!radii ? (
            <>
              With L below √12 M ≈ 3.46 M the potential has no dip and no hump: there is no circular orbit at all, and the particle {fate}. Newton’s dashed curve always has a centrifugal wall
              that keeps it out; Einstein’s has none.
            </>
          ) : (
            <>
              The particle {fate}. Unlike Newton’s dashed curve, the teal one turns over at {fmt(radii[0], 2)} M and falls to zero at the horizon: the extra −2ML²/r³ term beats the
              centrifugal wall close in. {E2 > vTimelike(radii[0], L) ? 'The energy line clears the hump, so nothing stops the fall.' : 'The energy line stays below the hump, which holds the particle out.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>V(r) = (1 − 2M/r)(1 + L²/r²)</Key>
          <Key colour={INK.newton} dashed>
            Newton: 1 − 2M/r + L²/r²
          </Key>
          <Key colour={INK.energy}>E², where the particle can go</Key>
        </Legend>
        <DemoNote>The orbit is integrated with RK4 for 4,000 M of proper time. The faint dashed circle on the right is r = 6M.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
