'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ISCO, orbitClockRate, staticClockRate } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas } from '../shared/kit';

/**
 * How fast a clock ticks, compared with one far away: hovering at radius r, √(1 − 2M/r); on a
 * circular orbit, √(1 − 3M/r), slower still because the orbiting clock also moves.
 */

const R_MAX = 30;

export function ClockRatesDemo() {
  const [r, setR] = useState(6);
  const hover = staticClockRate(r);
  const orbit = r > 3 ? orbitClockRate(r) : NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, R_MAX], [0, 1], { left: 52, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [2, 3, 6, 10, 15, 20, 25, 30], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'r (M)', yLabel: 'clock rate', fmtY: (v) => fmt(v, 2) });
      const st: [number, number][] = [];
      const ob: [number, number][] = [];
      for (let x = 2; x <= R_MAX; x += 0.02) {
        st.push([x, staticClockRate(x)]);
        ob.push([x, x > 3 ? orbitClockRate(x) : NaN]);
      }
      drawCurve(ctx, plot, ob.filter(([x]) => x < ISCO), INK.gr, 1.8, [4, 4]);
      drawCurve(ctx, plot, ob.filter(([x]) => x >= ISCO), INK.gr, 2.4);
      drawCurve(ctx, plot, st, INK.light, 2.4);
      drawCurve(ctx, plot, [[ISCO, 0], [ISCO, 1]], INK.muted, 1, [2, 4]);
      label(ctx, 'ISCO', plot.x(ISCO) + 4, plot.top + 10, INK.dim);
      disc(ctx, plot.x(r), plot.y(hover), 5, INK.light);
      if (Number.isFinite(orbit)) disc(ctx, plot.x(r), plot.y(orbit), 5, INK.gr);
    },
    [r],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[280px] w-full" role="img" aria-label={`At ${fmt(r, 2)} M a hovering clock runs at ${fmt(hover, 3)} of the far-away rate`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Radius" value={r} displayValue={`${fmt(r, 2)} M`} min={2.02} max={R_MAX} step={0.01} onValueChange={setR} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(hover, 4)} label="hovering clock, √(1 − 2M/r)" tone="amber" />
          <DemoStat value={Number.isFinite(orbit) ? fmt(orbit, 4) : 'no orbit'} label="orbiting clock, √(1 − 3M/r)" tone="teal" />
          <DemoStat value={`${fmt(60 / hover, 1)} min`} label="far away, per hovering hour" />
          <DemoStat value={Number.isFinite(orbit) ? `${fmt(60 / orbit, 1)} min` : '—'} label="far away, per orbiting hour" />
        </div>
        <DemoCallout>
          {r < 3 ? (
            <>
              Inside 3M nothing can orbit, but a rocket can still hover, at enormous thrust. Its clock runs at {fmt(hover, 3)} of the far-away rate and slows to zero at the horizon.
            </>
          ) : r < ISCO ? (
            <>Circular orbits here exist but are unstable (dashed). An orbiting clock runs at {fmt(orbit, 3)}: its speed adds its own time dilation to gravity’s.</>
          ) : (
            <>
              At {fmt(r, 1)} M a hovering clock loses {fmt((1 - hover) * 100, 1)}% against a far-away clock and an orbiting one {fmt((1 - orbit) * 100, 1)}%. At the ISCO the orbiting clock runs at
              exactly √(1/2) ≈ 0.707.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>hovering at fixed r</Key>
          <Key colour={INK.gr}>on a circular orbit</Key>
        </Legend>
        <DemoNote>
          A circular orbit has dt/dτ = 1/√(1 − 3M/r), which combines the gravitational factor √(1 − 2M/r) and the special-relativistic factor of the orbital speed v = √(M/(r − 2M)) measured by a
          hovering observer.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
