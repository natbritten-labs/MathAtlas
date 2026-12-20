'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { B_CRIT, einsteinRing, einsteinRingWeak, shadowAngle } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * How big things look from a distance r: the angular radius of the shadow (exact, for an observer
 * at rest), of the Einstein ring of a star right behind the hole (found by solving for the ray that
 * sweeps π, or 3π for the first looped image), and the weak-field ring √(4M/r).
 */

const DEG = 180 / Math.PI;
const LO = Math.log10(3.05);
const HI = 3;

export function RingAnglesDemo() {
  const [logR, setLogR] = useState(Math.log10(40));
  const r = 10 ** logR;
  const shadow = shadowAngle(r) * DEG;
  const ring0 = einsteinRing(r, 0);
  const ring1 = einsteinRing(r, 1);
  const weak = einsteinRingWeak(r) * DEG;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.4, HI], [-1, Math.log10(180)], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0.5, 1, 1.5, 2, 2.5, 3].filter((x) => Number.isInteger(x)), [-1, 0, 1, 2], { xLabel: 'distance r (M)', yLabel: 'angular radius (degrees)', fmtX: pow10, fmtY: pow10 });
      const sh: [number, number][] = [];
      const r0: [number, number][] = [];
      const r1: [number, number][] = [];
      const wk: [number, number][] = [];
      for (let x = LO; x <= HI; x += 0.01) {
        const rr = 10 ** x;
        sh.push([x, Math.log10(shadowAngle(rr) * DEG)]);
        const a = einsteinRing(rr, 0);
        const b = einsteinRing(rr, 1);
        r0.push([x, a ? Math.log10(a.angle * DEG) : NaN]);
        r1.push([x, b ? Math.log10(b.angle * DEG) : NaN]);
        wk.push([x, Math.log10(einsteinRingWeak(rr) * DEG)]);
      }
      drawCurve(ctx, plot, wk, INK.newton, 1.5, [6, 4]);
      drawCurve(ctx, plot, r1, INK.light, 1.4, [3, 3]);
      drawCurve(ctx, plot, r0, INK.light, 2.2);
      drawCurve(ctx, plot, sh, INK.gr, 2.4);
      drawCurve(ctx, plot, [[Math.log10(3), -1], [Math.log10(3), 2.3]], INK.light, 1, [2, 4]);
      const x = plot.x(logR);
      disc(ctx, x, plot.y(Math.log10(shadow)), 5, INK.gr);
      if (ring0) disc(ctx, x, plot.y(Math.log10(ring0.angle * DEG)), 5, INK.light);
    },
    [logR],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Seen from ${fmt(r, 1)} M the shadow has angular radius ${fmt(shadow, 2)} degrees`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Distance from the hole" value={logR} displayValue={`${fmt(r, r < 10 ? 2 : 0)} M`} min={LO} max={HI} step={0.001} onValueChange={setLogR} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(shadow, 2)}°`} label="shadow, angular radius" tone="teal" />
          <DemoStat value={ring0 ? `${fmt(ring0.angle * DEG, 2)}°` : '—'} label="Einstein ring" tone="amber" />
          <DemoStat value={ring1 ? `${fmt(ring1.angle * DEG, 3)}°` : '—'} label="first looped ring" />
          <DemoStat value={`${fmt(weak, 2)}°`} label="weak field √(4M/r)" tone="cyan" />
        </div>
        <DemoCallout>
          {r > 200 && ring0 && ring1 ? (
            <>
              Far away, the shadow’s radius is close to √27 M/r = {fmt((B_CRIT / r) * DEG, 3)}°: the hole looks {fmt(B_CRIT / 2, 2)} times as wide as its horizon. The Einstein ring follows √(4M/r)
              to within {fmt(Math.abs((ring0.angle * DEG) / weak - 1) * 100, 1)}%. The looped ring sits just outside the shadow, {fmt(((ring1.angle - shadowAngle(r)) / shadowAngle(r)) * 100, 2)}% bigger.
            </>
          ) : r > 3 ? (
            <>
              At {fmt(r, 1)} M the shadow is {fmt(2 * shadow, 1)}° across. The rings crowd in towards it as you approach, and the weak-field estimate is off by{' '}
              {ring0 ? `${fmt(Math.abs((ring0.angle * DEG) / weak - 1) * 100, 0)}%` : 'a lot'}.
            </>
          ) : (
            <>Inside 3M, at the photon sphere, the shadow is a full hemisphere. Closer still it covers more than half the sky, and no ray can reach you from directly behind the hole.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>shadow edge</Key>
          <Key colour={INK.light}>Einstein ring of a star directly behind</Key>
          <Key colour={INK.light} dashed>
            first looped image
          </Key>
          <Key colour={INK.newton} dashed>
            √(4M/r)
          </Key>
        </Legend>
        <DemoNote>
          Shadow: sin ψ = √27 M √(1 − 2M/r)/r, for an observer at rest. Rings: the impact parameter whose light sweeps π (or 3π) between the observer and infinity, found by bisection on an exact
          integral, then converted to the angle the observer sees.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
