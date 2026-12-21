'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { integrateNewtonOrbit, integrateOrbit, orbitFromTurningPoints, periapsisAdvanceExact, periapsisAngles, precessionWeakField } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, drawHole, fmt, label, useCanvas } from '../shared/kit';
import { drawOrbit } from './orbitDraw';

/**
 * A bound orbit with chosen closest and furthest distances, integrated in general relativity and in
 * Newton's gravity. The relativistic ellipse turns a little further each lap; the advance is
 * measured from the integration and compared with the exact elliptic integral and Einstein's
 * weak-field formula 6πM/(a(1 − e²)).
 */

const DEG = 180 / Math.PI;
const LAPS = 5;

export function PrecessionDemo() {
  const [rp, setRp] = useState(12);
  const [ra, setRa] = useState(30);
  const rA = Math.max(ra, rp);
  const orbit = useMemo(() => orbitFromTurningPoints(rp, rA), [rp, rA]);
  const a = (rp + rA) / 2;
  const e = (rA - rp) / (rA + rp);

  const gr = useMemo(() => {
    if (!orbit) return null;
    // Start at apoapsis, moving sideways; integrate for enough laps.
    const period = 2 * Math.PI * Math.sqrt(a ** 3);
    return integrateOrbit(rA * (1 - 1e-9), 0, orbit.L, { maxTau: period * LAPS, maxSteps: 60_000, step: 0.25, rMax: 500 });
  }, [orbit, a, rA]);
  const nw = useMemo(() => {
    const Ln = Math.sqrt((2 * rp * rA) / (rp + rA));
    const period = 2 * Math.PI * Math.sqrt(a ** 3);
    return integrateNewtonOrbit(rA, 0, Ln, { maxT: period * 1.02, maxSteps: 60_000, step: 0.25, rMax: 500 });
  }, [rp, rA, a]);

  const peri = gr ? periapsisAngles(gr.samples) : [];
  const measured = peri.length >= 2 ? ((peri[peri.length - 1] - peri[0]) / (peri.length - 1) - 2 * Math.PI) * DEG : NaN;
  const exact = orbit ? (periapsisAdvanceExact(rp, rA) - 2 * Math.PI) * DEG : NaN;
  const weak = precessionWeakField(a, e) * DEG;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = (Math.min(width, height) / 2 - 12) / (rA * 1.05);
      drawHole(ctx, cx, cy, Math.max(1, 2 * scale));
      drawOrbit(ctx, nw, cx, cy, scale, INK.newton, 1.6, [6, 4]);
      if (gr) {
        drawOrbit(ctx, gr.samples, cx, cy, scale, INK.gr, 1.4);
        for (const p of peri) disc(ctx, cx + rp * scale * Math.cos(p), cy - rp * scale * Math.sin(p), 3.5, INK.exact);
      } else label(ctx, 'No bound orbit with these turning points: the particle would plunge', cx, 18, INK.data, 'center');
    },
    [gr, nw, rp, rA],
  );

  const ratio = measured / weak;

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`Orbit between ${fmt(rp, 1)} M and ${fmt(rA, 1)} M; its closest point advances ${fmt(measured, 1)} degrees per lap`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Closest approach r_p" value={rp} displayValue={`${fmt(rp, 1)} M`} min={5} max={40} step={0.1} onValueChange={(v) => { setRp(v); if (ra < v) setRa(v); }} />
        <LabeledSlider label="Furthest distance r_a" value={rA} displayValue={`${fmt(rA, 1)} M`} min={5} max={80} step={0.1} onValueChange={(v) => { setRa(v); if (rp > v) setRp(v); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(measured) ? `${fmt(measured, 2)}°` : '—'} label="advance per lap, measured" tone="teal" />
          <DemoStat value={Number.isFinite(exact) ? `${fmt(exact, 2)}°` : '—'} label="exact, from an elliptic integral" tone="fuchsia" />
          <DemoStat value={`${fmt(weak, 2)}°`} label="weak field, 6πM/(a(1 − e²))" tone="cyan" />
          <DemoStat value={fmt(e, 3)} label="eccentricity e" />
        </div>
        <DemoCallout>
          {!orbit ? (
            <>These turning points do not make a bound orbit: the potential’s hump is too low, and a particle that came in to {fmt(rp, 1)} M would not turn back. Move r<sub>p</sub> outwards.</>
          ) : ratio > 1.15 ? (
            <>
              The closest point moves {fmt(measured, 1)}° each lap, {fmt(ratio, 2)} times Einstein’s weak-field estimate. This close in, the higher-order terms matter, and the orbit traces a rosette.
            </>
          ) : (
            <>
              The closest point moves {fmt(measured, 2)}° each lap, within {fmt(Math.abs(ratio - 1) * 100, 0)}% of 6πM/(a(1 − e²)). Newton’s dashed ellipse closes on itself exactly. Move r<sub>p</sub> inwards to
              see the gap grow.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>general relativity, about {LAPS} laps</Key>
          <Key colour={INK.newton} dashed>
            Newton, one lap
          </Key>
          <Key colour={INK.exact} dot>
            closest approaches
          </Key>
        </Legend>
        <DemoNote>
          The measured advance is the mean gap between successive closest approaches found in the RK4 integration, minus 360°. The exact value is Δφ = 4K(k)/√(2(u₃ − u₁)), with u = M/r at the
          turning points.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
