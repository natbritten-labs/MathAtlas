'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { chandrasekharMass, electronDensity, whiteDwarf } from '@/lib/black-holes/collapse';
import { WHITE_DWARFS } from '@/lib/black-holes/data/compact-stars';
import { M_SUN, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * White dwarfs held up by the pressure of degenerate electrons. Each central density gives one star,
 * integrated live from hydrostatic equilibrium with the exact zero-temperature electron pressure. As
 * the density rises the electrons become relativistic, the pressure softens, and the mass creeps up
 * to the Chandrasekhar limit while the radius goes to zero.
 */

/** Slider: log10 of the central Fermi momentum p_F/(m_e c). */
const LOGX: [number, number] = [-1, 2.3];
const MCH = chandrasekharMass() / M_SUN;

export function WhiteDwarfDemo() {
  const [logx, setLogx] = useState(0.5);
  const curve = useMemo(() => Array.from({ length: 70 }, (_, i) => whiteDwarf(10 ** (LOGX[0] + ((LOGX[1] - LOGX[0]) * i) / 69))), []);
  const star = useMemo(() => whiteDwarf(10 ** logx), [logx]);
  const rhoC = electronDensity(10 ** logx);
  const earthRadius = 6371;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 25000], [0, 1.6], { left: 46, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 5000, 10000, 15000, 20000, 25000], [0, 0.4, 0.8, 1.2, 1.6], { xLabel: 'radius (km)', yLabel: 'mass (M☉)', fmtX: (v) => (v === 0 ? '0' : `${v / 1000}k`), fmtY: (v) => fmt(v, 1) });
      drawCurve(ctx, plot, [[0, MCH], [25000, MCH]], INK.exact, 1.4, [6, 4]);
      label(ctx, `Chandrasekhar limit ${fmt(MCH, 2)} M☉`, plot.x(25000) - 4, plot.y(MCH) - 8, INK.exact, 'right');
      line(ctx, plot.x(earthRadius), plot.top, plot.x(earthRadius), plot.y(0), INK.muted, 1, [2, 4]);
      label(ctx, 'Earth', plot.x(earthRadius) + 4, plot.y(0) - 8, INK.dim);
      drawCurve(ctx, plot, curve.filter((s) => s.radiusKm <= 25000).map((s) => [s.radiusKm, s.mass] as [number, number]), INK.gr, 2.4);
      for (const w of WHITE_DWARFS) {
        line(ctx, plot.x(w.radiusKm), plot.y(w.mass - w.massError), plot.x(w.radiusKm), plot.y(w.mass + w.massError), INK.data, 1.5);
        line(ctx, plot.x(w.radiusKm - w.radiusErrorKm), plot.y(w.mass), plot.x(w.radiusKm + w.radiusErrorKm), plot.y(w.mass), INK.data, 1.5);
        disc(ctx, plot.x(w.radiusKm), plot.y(w.mass), 4, INK.data);
        label(ctx, w.name, plot.x(w.radiusKm) + 8, plot.y(w.mass) - 8, INK.data);
      }
      disc(ctx, plot.x(Math.min(star.radiusKm, 25000)), plot.y(star.mass), 6, INK.gr);
    },
    [curve, star],
  );

  const x = 10 ** logx;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`White dwarf mass against radius; this star has ${fmt(star.mass, 3)} solar masses and radius ${trim(star.radiusKm)} km`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Central density" value={logx} displayValue={`${sci(rhoC, 2)} kg/m³`} min={LOGX[0]} max={LOGX[1]} step={0.01} onValueChange={setLogx} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(star.mass, 3)} M☉`} label="mass" tone="teal" />
          <DemoStat value={`${trim(star.radiusKm)} km`} label="radius" />
          <DemoStat value={fmt(x, 2)} label="central p_F/(m_e c)" />
          <DemoStat value={`${fmt((star.mass / MCH) * 100, 1)}%`} label="of the Chandrasekhar mass" tone="fuchsia" />
        </div>
        <DemoCallout>
          {x < 0.5 ? (
            <>
              At low density the electrons are slow and the star behaves like any gas held up by pressure, except stranger: heavier white dwarfs are smaller. This one has {fmt(star.mass, 2)} M☉ in a ball
              {star.radiusKm > earthRadius ? ' larger than' : ' about the size of'} the Earth.
            </>
          ) : x < 10 ? (
            <>
              Squeeze harder and the electrons near the centre move close to the speed of light. Their pressure then grows more slowly with density, and each extra bit of mass shrinks the star more. The
              rose points are two real white dwarfs, Sirius B and 40 Eridani B, close to the curve.
            </>
          ) : (
            <>
              With the electrons fully relativistic the star is {trim(star.radiusKm)} km across and holds {fmt((star.mass / MCH) * 100, 1)}% of the limit. More density adds almost no mass: no white dwarf
              can be heavier than {fmt(MCH, 3)} M☉. A heavier core must collapse further.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>zero-temperature white dwarfs, computed</Key>
          <Key colour={INK.exact} dashed>
            Chandrasekhar mass, from the n = 3 polytrope
          </Key>
          <Key colour={INK.data} dot>
            measured: Sirius B, 40 Eridani B
          </Key>
        </Legend>
        <DemoNote>
          Each point solves dP/dr = −Gmρ/r², dm/dr = 4πr²ρ with the exact pressure of a cold electron gas and two nucleons per electron, as for carbon and oxygen. The limit is (√(3π)/2) ω₃ (ħc/G)<sup>3/2</sup>{' '}
          / (2m<sub>u</sub>)² with ω₃ = 2.018 from the Lane–Emden equation, solved here too. Measurements: Bond et al. 2017 (Sirius B; 40 Eridani B), Mason et al. 2017.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
