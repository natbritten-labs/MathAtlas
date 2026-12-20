'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { massRadiusCurve, neutronStar } from '@/lib/black-holes/collapse';
import { HEAVIEST_NEUTRON_STAR } from '@/lib/black-holes/data/compact-stars';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas } from '../shared/kit';

/**
 * A neutron star in Newton's gravity and in general relativity (the Tolman–Oppenheimer–Volkoff
 * equation), with the same simple equation of state P = Kρ². In Newton's version mass grows without
 * limit with central density; in relativity pressure itself gravitates, and there is a maximum mass.
 */

const LOG_RHO: [number, number] = [-3.7, -1.7];

export function NeutronStarDemo() {
  const [logRho, setLogRho] = useState(-2.7);
  const tov = useMemo(() => massRadiusCurve(true, 10 ** LOG_RHO[0], 10 ** LOG_RHO[1], 45), []);
  const newton = useMemo(() => massRadiusCurve(false, 10 ** LOG_RHO[0], 10 ** LOG_RHO[1], 45), []);
  const maxTov = useMemo(() => tov.reduce((a, b) => (b.mass > a.mass ? b : a)), [tov]);
  const rhoC = 10 ** logRho;
  const gr = useMemo(() => neutronStar(rhoC, true), [rhoC]);
  const nw = useMemo(() => neutronStar(rhoC, false), [rhoC]);
  const pastPeak = rhoC > maxTov.rhoC;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_RHO[0], LOG_RHO[1]], [0, 3], { left: 46, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [-3.5, -3, -2.5, -2], [0, 0.5, 1, 1.5, 2, 2.5, 3], {
        xLabel: 'central density, log₁₀ (units of M☉ per (GM☉/c²)³)',
        yLabel: 'mass (M☉)',
        fmtX: (v) => fmt(v, 1),
        fmtY: (v) => fmt(v, 1),
      });
      // The measured heaviest neutron star, as a band.
      const { mass, massError } = HEAVIEST_NEUTRON_STAR;
      ctx.fillStyle = INK.dataSoft;
      ctx.fillRect(plot.left, plot.y(mass + massError), plot.width, plot.y(mass - massError) - plot.y(mass + massError));
      label(ctx, `${HEAVIEST_NEUTRON_STAR.name}, measured`, plot.left + 6, plot.y(mass + massError) - 6, INK.data);
      drawCurve(ctx, plot, newton.map((s) => [Math.log10(s.rhoC), s.mass] as [number, number]).filter(([, m]) => m <= 3), INK.newton, 2, [6, 4]);
      drawCurve(ctx, plot, tov.map((s) => [Math.log10(s.rhoC), s.mass] as [number, number]), INK.gr, 2.4);
      disc(ctx, plot.x(Math.log10(maxTov.rhoC)), plot.y(maxTov.mass), 4, INK.exact);
      label(ctx, `maximum ${fmt(maxTov.mass, 2)} M☉`, plot.x(Math.log10(maxTov.rhoC)), plot.y(maxTov.mass) + 18, INK.exact, 'center');
      if (nw.mass <= 3) disc(ctx, plot.x(logRho), plot.y(nw.mass), 5, INK.newton);
      disc(ctx, plot.x(logRho), plot.y(gr.mass), 6, INK.gr);
    },
    [tov, newton, maxTov, logRho, gr.mass, nw.mass],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Neutron star mass against central density: relativity gives ${fmt(gr.mass, 3)} solar masses, Newton ${fmt(nw.mass, 3)}; the relativistic maximum is ${fmt(maxTov.mass, 2)}`}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Central density (log₁₀)" value={logRho} displayValue={fmt(logRho, 2)} min={LOG_RHO[0]} max={LOG_RHO[1]} step={0.01} onValueChange={setLogRho} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(gr.mass, 3)} M☉`} label="mass, relativity (TOV)" tone="teal" />
          <DemoStat value={`${fmt(nw.mass, 3)} M☉`} label="mass, Newton" tone="blue" />
          <DemoStat value={`${fmt(gr.radiusKm, 1)} km`} label="radius, relativity" />
          <DemoStat value={fmt(gr.compactness, 3)} label="2GM/(Rc²); 1 is a black hole" />
        </div>
        <DemoCallout>
          {pastPeak ? (
            <>
              Past the peak, a denser star is lighter. These stars are unstable: squeezed a little, they cannot push back and collapse. Newton’s answer keeps climbing, to {fmt(nw.mass, 2)} M☉. In relativity
              pressure adds to gravity, so beyond {fmt(maxTov.mass, 2)} M☉ nothing in this model can hold a neutron star up, and it becomes a black hole.
            </>
          ) : gr.mass / nw.mass < 0.85 ? (
            <>
              Relativity now holds {fmt((1 - gr.mass / nw.mass) * 100, 0)}% less mass than Newton at the same central density. The pressure needed to hold the star up is itself a form of energy, and it
              pulls too. Keep going to the peak.
            </>
          ) : (
            <>At low density the two theories nearly agree. The star has a radius of {fmt(gr.radiusKm, 0)} km, the size of a city, and holds {fmt(gr.mass, 2)} M☉. Raise the central density.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>Tolman–Oppenheimer–Volkoff</Key>
          <Key colour={INK.newton} dashed>
            Newton
          </Key>
          <Key colour={INK.data}>heaviest precisely weighed neutron star, 2.08 ± 0.07 M☉</Key>
        </Legend>
        <DemoNote>
          Both curves use the same toy equation of state, P = Kρ² with K = 100 in units G = c = M☉ = 1, a standard test case whose maximum is about 1.64 M☉. Real neutron-star matter is stiffer: PSR
          J0740+6620 weighs 2.08 ± 0.07 M☉ (Fonseca et al. 2021), so the true maximum is at least that. The shape of the curve, and the existence of a maximum, are the same.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
