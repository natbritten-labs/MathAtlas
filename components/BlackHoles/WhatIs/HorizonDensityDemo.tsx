'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { M_SUN, horizonDensity, massForHorizonDensity, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, label, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * The mean density inside the horizon, M / (4/3 π r_s³) = 3c⁶ / (32πG³M²). It falls as 1/M², so
 * small black holes are denser than an atomic nucleus and the largest are thinner than air.
 */

const REFERENCES = [
  { name: 'atomic nucleus', rho: 2.3e17 },
  { name: 'water', rho: 1000 },
  { name: 'air at sea level', rho: 1.2 },
];

const LOG_MIN = 0; // 1 solar mass
const LOG_MAX = 11;

export function HorizonDensityDemo() {
  const [logM, setLogM] = useState(6.6);
  const Msun = 10 ** logM;
  const rho = horizonDensity(Msun * M_SUN);
  const waterMass = massForHorizonDensity(1000) / M_SUN;
  const airMass = massForHorizonDensity(1.2) / M_SUN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_MIN, LOG_MAX], [-4, 20], { left: 56, right: 16, top: 16, bottom: 40 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [-4, 0, 4, 8, 12, 16, 20], { xLabel: 'mass in solar masses', yLabel: 'density, kg/m³', fmtX: pow10, fmtY: pow10 });
      for (const r of REFERENCES) {
        const y = Math.log10(r.rho);
        drawCurve(ctx, plot, [[LOG_MIN, y], [LOG_MAX, y]], INK.muted, 1, [3, 4]);
        const right = r.rho > 1e10;
        label(ctx, r.name, right ? plot.left + plot.width - 4 : plot.left + 6, plot.y(y) - 9, INK.dim, right ? 'right' : 'left');
      }
      const pts: [number, number][] = [];
      for (let x = LOG_MIN; x <= LOG_MAX; x += 0.1) pts.push([x, Math.log10(horizonDensity(10 ** x * M_SUN))]);
      drawCurve(ctx, plot, pts, INK.gr, 2.2);
      for (const b of KNOWN_BLACK_HOLES) {
        const x = Math.log10(b.mass);
        const y = Math.log10(horizonDensity(b.mass * M_SUN));
        disc(ctx, plot.x(x), plot.y(y), 4, INK.data);
      }
      // Label only the far ends so the points do not crowd.
      const ends = [KNOWN_BLACK_HOLES.find((b) => b.id === 'sgr-a')!, KNOWN_BLACK_HOLES.find((b) => b.id === 'm87')!];
      for (const b of ends) {
        const x = Math.log10(b.mass);
        label(ctx, b.name, plot.x(x) - 6, plot.y(Math.log10(horizonDensity(b.mass * M_SUN))) - 12, INK.data, 'right');
      }
      label(ctx, 'stellar black holes', plot.x(1.2), plot.y(Math.log10(horizonDensity(20 * M_SUN))) + 14, INK.data, 'left');
      const cx = plot.x(logM);
      const cy = plot.y(Math.log10(rho));
      disc(ctx, cx, cy, 6, INK.gr);
    },
    [logM],
  );

  const compare = rho > 2.3e17 ? 'denser than an atomic nucleus' : rho > 1000 ? `${trim(rho / 1000)} times as dense as water` : rho > 1.2 ? `${trim(1000 / rho)} times less dense than water` : `${trim(1.2 / rho)} times thinner than air`;

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Mean density inside the horizon of ${sci(Msun)} solar masses: ${sci(rho)} kilograms per cubic metre`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Mass" value={logM} displayValue={`${sci(Msun)} M☉`} min={LOG_MIN} max={LOG_MAX} step={0.01} onValueChange={setLogM} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={sci(rho)} label="density in kg/m³, mass ÷ volume inside r_s" tone="teal" />
          <DemoStat value={`${sci(waterMass)} M☉`} label="as dense as water" />
          <DemoStat value={`${sci(airMass)} M☉`} label="as dense as air" />
        </div>
        <DemoCallout>
          At {sci(Msun)} solar masses the hole is {compare}. The volume grows as M³ and the mass only as M, so the density falls as 1/M²: ten times the mass, a hundred times thinner.
          {Msun > airMass && ' A black hole does not need extreme density to form; it needs enough mass inside a small enough radius, and for a big enough mass that radius is enormous.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>3c⁶ / (32πG³M²)</Key>
          <Key colour={INK.data} dot>
            measured black holes
          </Key>
        </Legend>
        <DemoNote>
          The “volume” here is the flat-space (4/3)πr<sub>s</sub>³; inside a horizon space and time trade roles, so this is a bookkeeping density, not something an observer could measure. Nuclear
          density 2.3 × 10¹⁷ kg/m³ is a typical value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
