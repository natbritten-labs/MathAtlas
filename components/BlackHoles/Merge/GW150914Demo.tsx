'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { GW150914_H1, GW150914_NR_H1, GW150914_RATE, GW150914_START } from '@/lib/black-holes/data/gw150914';
import { chirpMass, chirpTime, fitChirpMass, zeroCrossingFrequencies } from '@/lib/black-holes/inspiral';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, makePlot, useCanvas } from '../shared/kit';

/**
 * The first gravitational waves, GW150914, as recorded at LIGO Hanford. Zero crossings of the
 * strain give the frequency as it climbed; at leading order f^(−8/3) falls in a straight line whose
 * slope is set by the chirp mass alone. Fit the line by hand or by least squares.
 */

const T = GW150914_H1.map((_, i) => GW150914_START + i / GW150914_RATE);
const WINDOW: [number, number] = [0.36, 0.42];
const NR_WINDOW: [number, number] = [0.33, 0.42];
const F_REF = 100;
/** Zero-crossing frequency track of a signal within a time window. */
function track(x: readonly number[], [a, b]: [number, number]) {
  const idx = T.map((t, i) => i).filter((i) => T[i] > a && T[i] < b);
  return zeroCrossingFrequencies(
    idx.map((i) => T[i]),
    idx.map((i) => x[i]),
  );
}
const DATA = track(GW150914_H1, WINDOW);
const NR = track(GW150914_NR_H1, NR_WINDOW);
const FIT_DATA = fitChirpMass(DATA)!;
const FIT_NR = fitChirpMass(NR)!;
const PUBLISHED = { m1: 36, m2: 29 };

/** (f/100 Hz)^(−8/3) on the line of chirp mass mc reaching zero at tc. */
function line(mc: number, tc: number, t: number) {
  const k = (256 / 5) * Math.PI ** (8 / 3) * chirpTime(mc) ** (5 / 3);
  return Math.max(0, k * (tc - t)) * F_REF ** (8 / 3);
}

export function GW150914Demo() {
  const [mc, setMc] = useState(20);
  const [tc, setTc] = useState(0.43);
  const ys = (pts: { t: number; f: number }[]) => pts.map((p) => [p.t, (p.f / F_REF) ** (-8 / 3)] as [number, number]);

  const strainRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.3, 0.46], [-1.3, 1.3], { left: 44, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [0.3, 0.34, 0.38, 0.42, 0.46], [-1, 0, 1], { xLabel: 's after 09:50:45 UTC, 14 Sept 2015', yLabel: 'strain (10⁻²¹)', fmtX: (v) => fmt(v, 2) });
      ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.fillRect(plot.x(WINDOW[0]), plot.top, plot.x(WINDOW[1]) - plot.x(WINDOW[0]), plot.height);
      const sel = (x: readonly number[]) => T.map((t, i) => [t, x[i]] as [number, number]).filter(([t]) => t >= 0.3 && t <= 0.46);
      drawCurve(ctx, plot, sel(GW150914_H1), INK.data, 1.4);
      drawCurve(ctx, plot, sel(GW150914_NR_H1), INK.exact, 1.6);
    },
    [],
  );

  const fitRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.33, 0.44], [0, 12], { left: 44, right: 12, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [0.34, 0.36, 0.38, 0.4, 0.42, 0.44], [0, 4, 8, 12], { xLabel: 's after 09:50:45 UTC', yLabel: '(f / 100 Hz)^{−8/3}', fmtX: (v) => fmt(v, 2) });
      for (const [t, y] of ys(NR)) disc(ctx, plot.x(t), plot.y(Math.min(12, y)), 3, INK.exact);
      for (const [t, y] of ys(DATA)) disc(ctx, plot.x(t), plot.y(Math.min(12, y)), 4, INK.data);
      drawCurve(ctx, plot, [0.33, 0.44].map((t) => [t, line(mc, tc, t)] as [number, number]).map(([t, y]) => [t, Math.min(13, y)] as [number, number]), INK.gr, 2.2);
    },
    [mc, tc],
  );

  const close = Math.abs(mc / FIT_DATA.mc - 1) < 0.1 && Math.abs(tc - FIT_DATA.tc) < 0.003;

  return (
    <DemoFrame>
      <div className="grid gap-3 sm:grid-cols-2">
        <CanvasBox>
          <canvas ref={strainRef} className="h-[240px] w-full" role="img" aria-label="GW150914 strain at LIGO Hanford with the numerical-relativity waveform" />
        </CanvasBox>
        <CanvasBox>
          <canvas ref={fitRef} className="h-[240px] w-full" role="img" aria-label={`Frequency to the power minus eight thirds against time, with a line for chirp mass ${fmt(mc, 1)} solar masses`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="Chirp mass" value={mc} displayValue={`${fmt(mc, 1)} M☉`} min={5} max={60} step={0.1} onValueChange={setMc} />
        <LabeledSlider label="Time of merger" value={tc} displayValue={`${fmt(tc, 4)} s`} min={0.41} max={0.46} step={0.0005} onValueChange={setTc} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setMc(FIT_DATA.mc), setTc(FIT_DATA.tc))}>Least-squares fit to the data</ActionButton>
          <ActionButton onClick={() => (setMc(FIT_NR.mc), setTc(FIT_NR.tc))}>Fit to the relativity waveform</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(mc, 1)} M☉`} label="your chirp mass" tone="teal" />
          <DemoStat value={`${fmt(FIT_DATA.mc, 1)} M☉`} label="least squares, data" tone="rose" />
          <DemoStat value={`${fmt(FIT_NR.mc, 1)} M☉`} label="least squares, waveform" tone="fuchsia" />
          <DemoStat value={`${fmt(chirpMass(PUBLISHED.m1, PUBLISHED.m2), 1)} M☉`} label="published 36 + 29, at the source" />
        </div>
        <DemoCallout>
          {close ? (
            <>
              A chirp mass of about {fmt(mc, 0)} M☉ fits the measured frequencies; the cleaner relativity waveform gives {fmt(FIT_NR.mc, 0)} M☉. Two neutron stars of 1.4 M☉ would have a chirp mass of {fmt(chirpMass(1.4, 1.4), 2)} M☉, and two objects this heavy that orbited at {fmt(DATA.at(-1)!.f, 0)}{' '}
              Hz must be within a few hundred kilometres of each other. Only black holes are that massive and that compact.
            </>
          ) : (
            <>
              Turn the slope with the chirp mass and slide the line with the time of merger until it runs through the rose points. Each point is half a wave cycle of the real signal, from {DATA.length + 1}{' '}
              zero crossings in the shaded window.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.data}>LIGO Hanford strain, filtered</Key>
          <Key colour={INK.exact}>numerical-relativity waveform</Key>
          <Key colour={INK.gr}>leading-order chirp line</Key>
        </Legend>
        <DemoNote>
          Data: GW150914 at LIGO Hanford, bandpassed 35–350 Hz, from the Gravitational Wave Open Science Center (CC BY 4.0; LIGO Scientific Collaboration and Virgo Collaboration). The discovery paper
          estimated about 30 M☉ the same way. The measured chirp mass is redshifted by the expansion of the universe; corrected to the source, masses of 36 and 29 M☉ give 28 M☉.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
