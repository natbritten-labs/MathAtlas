'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { S2_ASTROMETRY, S2_PUBLISHED, S2_RADIAL_VELOCITY } from '@/lib/black-holes/data/s2';
import { type FitState, type OrbitElements, chiSquared, fitStep, keplerMass, pericentre, skyPosition, startFit } from '@/lib/black-holes/kepler';
import { trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Weigh the black hole at the centre of the Milky Way. The rose points are the measured positions
 * and radial velocities of the star S2 from 1992 to 2016. The teal curve is a Kepler orbit: shape it
 * by hand with the sliders, or let a Levenberg–Marquardt fit find the best one. The mass follows from
 * Kepler's third law.
 */

const OBS = { astrometry: S2_ASTROMETRY, velocity: S2_RADIAL_VELOCITY };
const SPAN_YEARS = Math.round(Math.max(S2_ASTROMETRY.at(-1)![0], S2_RADIAL_VELOCITY.at(-1)![0]) - S2_ASTROMETRY[0][0]);
const DOF = 2 * S2_ASTROMETRY.length + S2_RADIAL_VELOCITY.length - 8;
/** A searching fit needs about 150 steps from anywhere on the sliders; this is a safety cap. */
const MAX_ITERATIONS = 600;
const START: OrbitElements = {
  P: 14,
  T: S2_PUBLISHED.tPeri,
  e: 0.8,
  a: 0.11,
  i: S2_PUBLISHED.inclination,
  node: S2_PUBLISHED.node,
  peri: S2_PUBLISHED.periapsis,
  R0: 7,
};

export function S2FitDemo() {
  const [el, setEl] = useState<OrbitElements>(START);
  const [fitting, setFitting] = useState(false);
  const [stalled, setStalled] = useState(false);
  const state = useRef<FitState | null>(null);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const chi2 = useMemo(() => chiSquared(el, OBS), [el]);
  const mass = keplerMass(el);
  const peri = pericentre(el);

  useSimLoop(
    () => {
      if (!state.current) state.current = startFit(el, OBS, true);
      for (let k = 0; k < 2 && !state.current.converged; k++) state.current = fitStep(state.current, OBS);
      setEl(state.current.el);
      if (state.current.converged || state.current.iterations > MAX_ITERATIONS) {
        setFitting(false);
        setStalled(state.current.chi2 / DOF > 1.5);
        state.current = null;
      }
      redraw();
    },
    fitting,
    box,
  );

  const orbit = useMemo(() => Array.from({ length: 721 }, (_, k) => skyPosition(el, el.T + (el.P * k) / 720)), [el]);

  const skyRef = useCanvas(
    (ctx, width, height) => {
      // East is to the left on the sky, as astronomers draw it.
      const margin = { left: 44, right: 12, top: 12, bottom: 38 };
      const pw = width - margin.left - margin.right;
      const ph = height - margin.top - margin.bottom;
      const yRange: [number, number] = [-20, 200];
      const span = ((yRange[1] - yRange[0]) * pw) / ph;
      const xMid = -30;
      const plot = makePlot(width, height, [xMid + span / 2, xMid - span / 2], yRange, margin);
      drawAxes(ctx, plot, [-100, -50, 0, 50].filter((v) => Math.abs(v - xMid) < span / 2), [0, 50, 100, 150, 200], { xLabel: 'east (mas)', yLabel: 'north (mas)' });
      drawCurve(ctx, plot, orbit.map((p) => [p.x, p.y] as [number, number]), INK.gr, 2);
      for (const [, x, sx, y, sy] of S2_ASTROMETRY) {
        line(ctx, plot.x(x - sx), plot.y(y), plot.x(x + sx), plot.y(y), INK.dataSoft, 1);
        line(ctx, plot.x(x), plot.y(y - sy), plot.x(x), plot.y(y + sy), INK.dataSoft, 1);
        disc(ctx, plot.x(x), plot.y(y), 2.2, INK.data);
      }
      disc(ctx, plot.x(0), plot.y(0), 5, INK.text);
    },
    [orbit, tick],
  );

  const rvRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1999.5, 2017], [-2200, 1600], { left: 52, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [2000, 2004, 2008, 2012, 2016], [-2000, -1000, 0, 1000], { xLabel: 'year', yLabel: 'v_r (km/s)' });
      const pts: [number, number][] = [];
      for (let t = 1999.5; t <= 2017; t += 0.01) pts.push([t, skyPosition(el, t).vr]);
      drawCurve(ctx, plot, pts, INK.gr, 2);
      for (const [t, v, s] of S2_RADIAL_VELOCITY) {
        line(ctx, plot.x(t), plot.y(v - s), plot.x(t), plot.y(v + s), INK.dataSoft, 1);
        disc(ctx, plot.x(t), plot.y(v), 2.2, INK.data);
      }
    },
    [el, tick],
  );

  const set = (k: keyof OrbitElements) => (v: number) => {
    setFitting(false);
    setStalled(false);
    state.current = null;
    setEl((prev) => ({ ...prev, [k]: v }));
  };
  const reduced = chi2 / DOF;

  return (
    <DemoFrame>
      <div ref={box} className="grid gap-3 sm:grid-cols-2">
        <CanvasBox>
          <canvas ref={skyRef} className="h-[300px] w-full" role="img" aria-label={`Positions of S2 on the sky with a Kepler orbit; reduced chi squared ${fmt(reduced, 2)}`} />
        </CanvasBox>
        <CanvasBox>
          <canvas ref={rvRef} className="h-[300px] w-full" role="img" aria-label="Radial velocities of S2 against time with the model curve" />
        </CanvasBox>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setStalled(false);
              setFitting(!fitting);
            }}
          >
            {fitting ? 'Stop' : 'Fit the orbit'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setFitting(false);
              setStalled(false);
              state.current = null;
              setEl(START);
            }}
          >
            Start again
          </ActionButton>
        </div>
        <LabeledSlider label="Period P" value={el.P} displayValue={`${fmt(el.P, 2)} yr`} min={10} max={22} step={0.01} onValueChange={set('P')} />
        <LabeledSlider label="Semi-major axis a" value={el.a} displayValue={`${fmt(el.a * 1000, 1)} mas`} min={0.08} max={0.16} step={0.0005} onValueChange={set('a')} />
        <LabeledSlider label="Eccentricity e" value={el.e} displayValue={fmt(el.e, 3)} min={0.5} max={0.97} step={0.001} onValueChange={set('e')} />
        <LabeledSlider label="Distance to the Galactic Centre R₀" value={el.R0} displayValue={`${fmt(el.R0, 2)} kpc`} min={5} max={11} step={0.01} onValueChange={set('R0')} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(mass / 1e6, 3)} label="mass in millions of M☉, a³R₀³/P²" tone="teal" />
          <DemoStat value={fmt(reduced, 2)} label="χ² per degree of freedom" alarming={reduced > 20} />
          <DemoStat value={`${trim(peri.au)} au`} label="closest approach" />
          <DemoStat value={`${trim(peri.speedKmS)} km/s`} label="speed there" />
        </div>
        <DemoCallout>
          {stalled ? (
            <>
              The fit stopped short of a good orbit (χ² per point {fmt(reduced, 1)}): from this start it settled in a false minimum. Press “Start again”, or move the sliders closer to the
              points, and fit again.
            </>
          ) : fitting && reduced > 1.5 ? (
            <>
              Fitting: first a quick search over periods and eccentricities, then the timing, the distance and the shape, then all eight elements together. The mass so far is {fmt(mass / 1e6, 2)}{' '}
              million suns.
            </>
          ) : reduced > 20 ? (
            <>
              The teal orbit misses the rose points: χ² per point is {fmt(reduced, 0)}. Try shaping it by hand, then press “Fit the orbit” and watch the fit adjust all eight elements at once, including
              the distance, which the radial velocities pin down.
            </>
          ) : reduced > 1.5 ? (
            <>Close, but the orbit still misses some points; press “Fit the orbit” to finish. The mass is {fmt(mass / 1e6, 2)} million suns so far.</>
          ) : (
            <>
              The orbit fits {SPAN_YEARS} years of observations. S2 circles a dark mass of {fmt(mass / 1e6, 2)} million suns at {fmt(el.R0, 2)} kpc, passing within {trim(peri.au)} au of it at{' '}
              {trim(peri.speedKmS)} km/s, about {fmt((peri.speedKmS / 299_792.458) * 100, 1)}% of the speed of light. Nothing but a black hole can be that massive and that small.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.data} dot>
            S2 measured, Gillessen et al. 2017
          </Key>
          <Key colour={INK.gr}>Kepler orbit</Key>
          <Key colour={INK.text} dot>
            Sagittarius A*
          </Key>
        </Legend>
        <DemoNote>
          Data: {S2_ASTROMETRY.length} positions and {S2_RADIAL_VELOCITY.length} radial velocities of S2 from ESO’s NTT and VLT and from Keck, Gillessen et al., ApJ 837, 30 (2017), via VizieR J/ApJ/837/30, with error floors of 0.5 mas and 10
          km/s. The fit scans a grid of periods and eccentricities, then varies the elements by Levenberg–Marquardt, two steps per frame. Newtonian orbits only; S2’s tiny relativistic effects were measured later by GRAVITY in 2018 and 2020.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
