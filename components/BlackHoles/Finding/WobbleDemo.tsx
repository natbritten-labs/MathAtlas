'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { type Binary, massFunction, minimumCompanionMass, radialVelocity, semiAmplitude, starWobble } from '@/lib/black-holes/binary';
import { GAIA_BH1 } from '@/lib/black-holes/data/orbits';
import { HEAVIEST_NEUTRON_STAR } from '@/lib/black-holes/data/compact-stars';
import { CanvasBox, INK, Key, Legend, drawAxes, drawCurve, fmt, makePlot, useCanvas } from '../shared/kit';

/**
 * A star with an unseen companion. Its spectrum shifts back and forth with period P and amplitude K;
 * from those alone the mass function gives the least mass the companion can have. If that minimum
 * is above the heaviest neutron star and the companion gives no light, it is a black hole.
 */

const PERI = 40;

export function WobbleDemo() {
  const [M2, setM2] = useState(9.62);
  const [iDeg, setIDeg] = useState(126.6);
  const [Pdays, setPdays] = useState(185.6);
  const b: Binary = { M1: GAIA_BH1.starMass, M2, Pdays, e: GAIA_BH1.e, iDeg, periDeg: PERI };
  const K = semiAmplitude(b);
  const f = massFunction(Pdays, K, b.e);
  const mMin = minimumCompanionMass(f, b.M1);
  const wobble = starWobble(b, GAIA_BH1.distancePc);
  const ns = HEAVIEST_NEUTRON_STAR.mass;

  const ref = useCanvas(
    (ctx, width, height) => {
      const vMax = Math.max(20, Math.ceil((K * (1 + b.e)) / 20) * 20 + 10);
      const plot = makePlot(width, height, [0, 2], [-vMax, vMax], { left: 50, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [-vMax, 0, vMax].map((v) => Math.round(v)), { xLabel: 'time (orbits)', yLabel: 'v_r (km/s)', fmtX: (v) => fmt(v, 1) });
      const pts: [number, number][] = [];
      for (let k = 0; k <= 800; k++) pts.push([k / 400, radialVelocity(b, (k / 400) % 1)]);
      drawCurve(ctx, plot, pts, INK.gr, 2.4);
    },
    [M2, iDeg, Pdays, K],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[240px] w-full" role="img" aria-label={`Radial velocity of the visible star: semi-amplitude ${fmt(K, 1)} km/s; minimum companion mass ${fmt(mMin, 2)} solar masses`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Unseen companion’s mass" value={M2} displayValue={`${fmt(M2, 2)} M☉`} min={0.2} max={30} step={0.01} onValueChange={setM2} />
        <LabeledSlider label="Inclination (90° is edge-on)" value={iDeg} displayValue={`${fmt(iDeg, 1)}°`} min={5} max={175} step={0.1} onValueChange={setIDeg} />
        <LabeledSlider label="Period" value={Pdays} displayValue={`${fmt(Pdays, 1)} days`} min={2} max={1500} step={0.1} onValueChange={setPdays} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setM2(GAIA_BH1.holeMass);
              setIDeg(GAIA_BH1.iDeg);
              setPdays(GAIA_BH1.Pdays);
            }}
          >
            Gaia BH1
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(K, 1)} km/s`} label="velocity amplitude K" tone="teal" />
          <DemoStat value={`${fmt(f, 3)} M☉`} label="mass function" />
          <DemoStat value={`${fmt(mMin, 2)} M☉`} label="companion at least" tone="amber" />
          <DemoStat value={`${fmt(wobble, 2)} mas`} label={`star’s orbit on the sky at ${GAIA_BH1.distancePc} pc`} />
        </div>
        <DemoCallout>
          {mMin > ns ? (
            <>
              From the period and the velocity amplitude alone, the companion must have at least {fmt(mMin, 2)} M☉, more than the heaviest precisely weighed neutron star ({ns} M☉). A normal star that heavy would
              outshine its partner, but nothing is seen. It is a black hole.
            </>
          ) : mMin > 1.4 ? (
            <>The companion must have at least {fmt(mMin, 2)} M☉: heavier than any white dwarf, but it could still be a neutron star. Raise its mass, or shorten the period.</>
          ) : (
            <>
              The minimum mass is only {fmt(mMin, 2)} M☉. A dim ordinary star or a white dwarf could explain the wobble, so this would not prove anything. A heavier companion makes the star swing faster.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>the visible star’s radial velocity</Key>
        </Legend>
        <DemoNote>
          The visible star has {GAIA_BH1.starMass} M☉ and eccentricity {GAIA_BH1.e}, as for Gaia BH1 (El-Badry et al. 2023). The mass function f = PK³(1 − e²)<sup>3/2</sup>/(2πG) = (M₂ sin i)³/(M₁ +
          M₂)² uses only the period and velocities; the minimum mass takes i = 90°. Gaia also measures the star’s wobble on the sky, which fixes the inclination and so the true mass.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
