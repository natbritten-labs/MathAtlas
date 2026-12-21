'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { GAIA_BH1, PLANETS, type OrbitPoint } from '@/lib/black-holes/data/orbits';
import { S2_PUBLISHED } from '@/lib/black-holes/data/s2';
import { sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * Kepler's third law, a³/P² = M in au, years and solar masses, tested on real orbits around three
 * very different masses: the planets around the Sun, a star around the black hole Gaia BH1, and S2
 * around Sagittarius A*. The teal line is every orbit around the mass the reader chooses.
 */

const S2: OrbitPoint = { name: 'S2', a: S2_PUBLISHED.a * S2_PUBLISHED.distanceKpc * 1000, P: S2_PUBLISHED.period, around: 'Sagittarius A*' };
const BH1: OrbitPoint = { name: 'Gaia BH1’s star', a: GAIA_BH1.aAu, P: GAIA_BH1.Pdays / 365.25, around: 'Gaia BH1' };
const POINTS: readonly OrbitPoint[] = [...PLANETS, BH1, S2];
const LOG_A: [number, number] = [-1, 3.5];
const LOG_P: [number, number] = [-2, 2.7];
const massOf = (p: OrbitPoint) => p.a ** 3 / p.P ** 2;

export function KeplerLawDemo() {
  const [logM, setLogM] = useState(3);
  const M = 10 ** logM;
  const onLine = POINTS.filter((p) => Math.abs(massOf(p) / M - 1) < 0.08);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, LOG_A, LOG_P, { left: 46, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [-1, 0, 1, 2, 3], [-2, -1, 0, 1, 2], { xLabel: 'semi-major axis (au)', yLabel: 'period (years)', fmtX: pow10, fmtY: pow10 });
      // Reference lines for other masses, faint.
      for (const m of [1, 10, 1e3, 1e6]) {
        drawCurve(ctx, plot, [LOG_A[0], LOG_A[1]].map((la) => [la, 1.5 * la - 0.5 * Math.log10(m)] as [number, number]), 'rgba(148, 163, 184, 0.25)', 1, [2, 4]);
      }
      drawCurve(ctx, plot, [LOG_A[0], LOG_A[1]].map((la) => [la, 1.5 * la - 0.5 * logM] as [number, number]), INK.gr, 2.4);
      for (const p of POINTS) {
        const x = plot.x(Math.log10(p.a));
        const y = plot.y(Math.log10(p.P));
        disc(ctx, x, y, onLine.includes(p) ? 6 : 4, INK.data);
      }
      label(ctx, 'planets', plot.x(Math.log10(5)), plot.y(Math.log10(11.86)) - 14, INK.data, 'right');
      label(ctx, BH1.name, plot.x(Math.log10(BH1.a)) + 8, plot.y(Math.log10(BH1.P)) + 4, INK.data);
      label(ctx, 'S2', plot.x(Math.log10(S2.a)) - 8, plot.y(Math.log10(S2.P)) - 8, INK.data, 'right');
    },
    [logM],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Period against semi-major axis on log scales, with the line for a central mass of ${sci(M, 2)} suns`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Central mass" value={logM} displayValue={`${sci(M, 3)} M☉`} min={-0.5} max={7.5} step={0.005} onValueChange={setLogM} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLogM(Math.log10(massOf(PLANETS[2])))}>Through the planets</ActionButton>
          <ActionButton onClick={() => setLogM(Math.log10(massOf(BH1)))}>Through Gaia BH1</ActionButton>
          <ActionButton onClick={() => setLogM(Math.log10(massOf(S2)))}>Through S2</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${sci(M, 3)} M☉`} label="mass of the line" tone="teal" />
          <DemoStat value={`${trim(Math.sqrt(1 / M) * 365.25)} days`} label="period at 1 au" />
          <DemoStat value={onLine.length ? onLine.map((p) => p.name).join(', ') : 'none'} label="orbits on the line (within 8%)" />
        </div>
        <DemoCallout>
          {onLine.some((p) => p.around === 'the Sun') ? (
            <>
              The line passes through all {PLANETS.length} planets at once: they orbit one mass, {fmt(M, 3)} M☉. Kepler found the pattern in 1619; Newton explained it. Now move the line to the other points.
            </>
          ) : onLine.includes(BH1) ? (
            <>
              Gaia BH1’s star circles a total of {fmt(M, 1)} solar masses every {trim(BH1.P * 365.25)} days. The star itself is about {fmt(GAIA_BH1.starMass, 2)} M☉, so its companion has about{' '}
              {fmt(M - GAIA_BH1.starMass, 1)} M☉ and gives off no light: too heavy to be a neutron star, it is a black hole.
            </>
          ) : onLine.includes(S2) ? (
            <>
              S2 needs {fmt(M / 1e6, 2)} million suns inside its orbit, all within its closest approach of about 120 au. The same law that weighs the Sun weighs the black hole at the centre of the
              Galaxy.
            </>
          ) : (
            <>Every orbit around one mass lies on one straight line of slope 3/2 on these log scales. Slide the mass until the line passes through a group of points.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.data} dot>
            measured orbits
          </Key>
          <Key colour={INK.gr}>P² = a³/M for the chosen mass</Key>
          <Key colour={INK.muted} dashed>
            1, 10, 1,000 and 1,000,000 M☉
          </Key>
        </Legend>
        <DemoNote>
          Planets: NASA Planetary Fact Sheet. Gaia BH1: El-Badry et al. 2023 (period 185.6 days, semi-major axis 1.40 au). S2: a = 0.1255″ at 8.32 kpc and P = 16.0 years (Gillessen et al. 2017); from these
          rounded elements the law gives {fmt(massOf(S2) / 1e6, 2)} million M☉, against {S2_PUBLISHED.massMillionSolar} million from the full fit. The law weighs the total mass of both bodies.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
