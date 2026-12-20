'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { efficiency, frameDragging, horizonOmega, horizons, iscoRadius, photonOrbitRadius } from '@/lib/black-holes/kerr';
import { M_SUN, formatDuration, timeUnit } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, drawHole, fmt, label, makePlot, ring, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * The equatorial plane of a Kerr black hole seen from above the spin axis, in Boyer–Lindquist r:
 * horizon, ergosphere (r = 2M on the equator), photon orbits and ISCOs for orbits with and against
 * the spin. Markers at rest relative to the local frame (zero angular momentum) are carried round at
 * the frame-dragging rate ω(r). A second panel plots the radii against spin.
 */

const VIEW = 9.4;
const MARKER_RADII = [1.6, 2.4, 3.5, 5.5];
const STELLAR_SECONDS = timeUnit(10 * M_SUN);

export function SpinRadiiDemo() {
  const [a, setA] = useState(0.9);
  const [running, setRunning] = useState(true);
  const angles = useRef(MARKER_RADII.map(() => 0));
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const { outer } = horizons(a);
  const iscoPro = iscoRadius(a, true);
  const iscoRetro = iscoRadius(a, false);
  const omegaH = horizonOmega(a);
  // Horizon rotation period for a 10-solar-mass hole.
  const period = a > 1e-4 ? ((2 * Math.PI) / omegaH) * STELLAR_SECONDS : Infinity;

  useSimLoop(
    (dt) => {
      // 40 M of coordinate time per second of animation.
      MARKER_RADII.forEach((r, i) => {
        const rr = Math.max(r, outer + 0.05);
        angles.current[i] = (angles.current[i] + frameDragging(a, rr) * 40 * dt) % (2 * Math.PI);
      });
      redraw();
    },
    running && a > 0,
    box,
  );

  const topRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const s = (Math.min(width, height) / 2 - 8) / VIEW;
      // Ergosphere: between the horizon and r = 2.
      ctx.save();
      ctx.fillStyle = 'rgba(163, 230, 53, 0.18)';
      ctx.beginPath();
      ctx.arc(cx, cy, 2 * s, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      ring(ctx, cx, cy, 2 * s, INK.energy, [], 1.2);
      drawHole(ctx, cx, cy, outer * s);
      ring(ctx, cx, cy, photonOrbitRadius(a, true) * s, INK.light, [4, 4]);
      ring(ctx, cx, cy, photonOrbitRadius(a, false) * s, INK.light, [1.5, 4]);
      ring(ctx, cx, cy, iscoPro * s, INK.gr, [], 1.8);
      ring(ctx, cx, cy, iscoRetro * s, INK.gr, [5, 4], 1.4);
      MARKER_RADII.forEach((r, i) => {
        const rr = Math.max(r, outer + 0.05);
        const th = angles.current[i];
        disc(ctx, cx + rr * s * Math.cos(th), cy - rr * s * Math.sin(th), 4, INK.text);
      });
      label(ctx, 'spin ↺', 8, 14, INK.dim);
    },
    [a, tick, outer, iscoPro, iscoRetro],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 1], [0, 9.5], { left: 40, right: 12, top: 12, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], { xLabel: 'spin a (M)', yLabel: 'r (M)', fmtX: (v) => fmt(v, 2) });
      const pts = (fn: (x: number) => number) => Array.from({ length: 201 }, (_, i) => [i / 200 * 0.9999, fn((i / 200) * 0.9999)] as [number, number]);
      drawCurve(ctx, plot, pts(() => 2), INK.energy, 1.4);
      drawCurve(ctx, plot, pts((x) => horizons(x).outer), INK.horizonEdge, 2);
      drawCurve(ctx, plot, pts((x) => photonOrbitRadius(x, true)), INK.light, 1.6, [4, 4]);
      drawCurve(ctx, plot, pts((x) => photonOrbitRadius(x, false)), INK.light, 1.6, [1.5, 4]);
      drawCurve(ctx, plot, pts((x) => iscoRadius(x, true)), INK.gr, 2.2);
      drawCurve(ctx, plot, pts((x) => iscoRadius(x, false)), INK.gr, 1.8, [5, 4]);
      drawCurve(ctx, plot, [[a, 0], [a, 9.5]], INK.muted, 1, [2, 3]);
      disc(ctx, plot.x(a), plot.y(iscoPro), 4, INK.gr);
      disc(ctx, plot.x(a), plot.y(outer), 4, INK.horizonEdge);
    },
    [a, iscoPro, outer],
  );

  return (
    <DemoFrame>
      <div ref={box} className="grid gap-3 sm:grid-cols-2">
        <CanvasBox>
          <canvas ref={topRef} className="h-[300px] w-full" role="img" aria-label={`Equatorial plane of a black hole with spin ${fmt(a, 3)}: horizon at ${fmt(outer, 3)} M, ergosphere out to 2 M, prograde ISCO at ${fmt(iscoPro, 3)} M`} />
        </CanvasBox>
        <CanvasBox>
          <canvas ref={plotRef} className="h-[300px] w-full" role="img" aria-label="Horizon, photon orbit and ISCO radii against spin" />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Spin a" value={a} displayValue={`${fmt(a, 3)} M`} min={0} max={0.999} step={0.001} onValueChange={setA} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(outer, 3)} M`} label={<>horizon r<sub>+</sub></>} />
          <DemoStat value={`${fmt(iscoPro, 3)} M`} label="ISCO, with the spin" tone="teal" />
          <DemoStat value={`${fmt(iscoRetro, 3)} M`} label="ISCO, against the spin" />
          <DemoStat value={`${fmt(efficiency(a) * 100, 1)}%`} label="disk efficiency" tone="emerald" />
        </div>
        <DemoCallout>
          {a < 0.01 ? (
            <>Without spin the ergosphere shrinks onto the horizon at 2M and nothing is dragged. Both ISCOs sit at 6M, as in Orbits. Turn the spin up.</>
          ) : a < 0.95 ? (
            <>
              At a = {fmt(a, 2)} the white markers are carried round with the spin even though they have no angular momentum of their own: frame dragging. The lime ergosphere lies between the horizon at{' '}
              {fmt(outer, 2)}M and 2M. Inside it nothing can stay still as seen from far away.
            </>
          ) : (
            <>
              Near maximal spin the ISCO with the spin falls to {fmt(iscoPro, 2)}M, close to the horizon at {fmt(outer, 2)}M, while the one against it moves out to {fmt(iscoRetro, 2)}M. A disk turning with the
              hole can release {fmt(efficiency(a) * 100, 0)}% of its rest energy. A 10-solar-mass hole spinning like this turns its horizon once every {formatDuration(period)}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.horizonEdge}>horizon</Key>
          <Key colour={INK.energy}>ergosphere edge</Key>
          <Key colour={INK.gr}>ISCO with the spin</Key>
          <Key colour={INK.gr} dashed>
            ISCO against it
          </Key>
          <Key colour={INK.light} dashed>
            photon orbits
          </Key>
        </Legend>
        <DemoNote>
          Radii are Boyer–Lindquist r in the equatorial plane: r<sub>+</sub> = M + √(M² − a²), ISCOs from Bardeen, Press and Teukolsky (1972), photon orbits 2M{'{'}1 + cos[⅔ arccos(∓a/M)]{'}'}. The markers are
          zero-angular-momentum observers, turning at ω = −g<sub>tφ</sub>/g<sub>φφ</sub>, animated at 40M of far-away time per second. Near a = M, Boyer–Lindquist r squeezes several distinct places close to r = M.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
