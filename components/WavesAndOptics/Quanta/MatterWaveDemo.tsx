'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ATOMIC_MASS_UNIT, ELECTRON_MASS, ELEMENTARY_CHARGE, NEUTRON_MASS, deBroglie, electronWavelength, firstOrderAngle } from '@/lib/waves/quanta';
import { CanvasBox, DEG, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * de Broglie's λ = h/p for things from an electron to a baseball, on one ruler, and the angle at which
 * a row of atoms would send an electron beam: Davisson and Germer's experiment with nickel.
 */

type Thing = 'electron' | 'neutron' | 'c60' | 'cluster' | 'ball';
const THINGS: Record<Exclude<Thing, 'electron'>, { label: string; mass: number; speed: [number, number, number]; size: number }> = {
  // speed: slider minimum, start, maximum (m/s)
  neutron: { label: 'Neutron', mass: NEUTRON_MASS, speed: [300, 2200, 5000], size: 1.7e-15 },
  c60: { label: 'C_60 molecule', mass: 720 * ATOMIC_MASS_UNIT, speed: [50, 220, 500], size: 1e-9 },
  cluster: { label: 'Sodium cluster', mass: 170000 * ATOMIC_MASS_UNIT, speed: [50, 160, 400], size: 8e-9 },
  ball: { label: 'Baseball', mass: 0.145, speed: [1, 40, 45], size: 0.074 },
};
const NICKEL = 0.215e-9; // spacing of atom rows on the nickel surface used by Davisson and Germer
const MARKS: [number, string][] = [
  [1e-35, ''],
  [1e-30, ''],
  [1e-25, ''],
  [1e-20, ''],
  [1e-15, 'proton'],
  [1e-10, 'atom'],
  [5e-7, 'light'],
  [1e-1, 'ball'],
];

function length(m: number): string {
  if (!(m > 0)) return '—';
  if (m >= 1e-9) return `${fmt(m * 1e9, 2)} nm`;
  if (m >= 1e-12) return `${fmt(m * 1e12, m < 1e-11 ? 2 : 0)} pm`;
  if (m >= 1e-15) return `${fmt(m * 1e15, 1)} fm`;
  const e = Math.floor(Math.log10(m));
  return `${fmt(m / 10 ** e, 1)} × 10^{${String(e).replace('-', '−')}} m`;
}

export function MatterWaveDemo() {
  const [thing, setThing] = useState<Thing>('electron');
  const [volts, setVolts] = useState(54);
  const [speed, setSpeed] = useState(2200);

  const electron = thing === 'electron';
  const lambda = electron ? electronWavelength(volts) : deBroglie(THINGS[thing].mass, speed);
  const v = electron ? Math.sqrt((2 * ELEMENTARY_CHARGE * volts) / ELECTRON_MASS) : speed;
  const theta = firstOrderAngle(lambda, NICKEL);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 22;
      const right = width - 22;
      const X = (m: number) => left + ((Math.log10(m) + 36) / 36) * (right - left);
      const y = 70;
      line(ctx, left, y, right, y, INK.axis, 2);
      for (const [m, name] of MARKS) {
        line(ctx, X(m), y - 5, X(m), y + 5, INK.axis, 1.5);
        const e = Math.round(Math.log10(m));
        if (name) label(ctx, name, X(m), y + 18, INK.dim, 'center');
        else if (e % 10 === 0 || width > 500) label(ctx, `10^{−${-e}} m`, X(m), y + 18, INK.dim, 'center');
      }
      disc(ctx, X(lambda), y, 8, INK.wave);
      label(ctx, 'its wavelength', X(lambda), y - 22, INK.wave, 'center');
      if (!electron) {
        const s = THINGS[thing as Exclude<Thing, 'electron'>].size;
        disc(ctx, X(s), y, 6, INK.measured);
        label(ctx, 'its size', X(s), y - 40, INK.measured, 'center');
        line(ctx, X(s), y - 32, X(s), y - 8, INK.measured, 1);
      }
      const top = 138;
      const plot = makePlot(width, height, [30, 200], [0, 90], { left: 44, right: 16, top, bottom: 40 });
      drawAxes(ctx, plot, [50, 100, 150, 200], [0, 30, 60, 90], { xLabel: 'accelerating voltage of the electrons (V)', fmtY: (t) => `${t}°` });
      const pts: [number, number][] = [];
      for (let V = 30; V <= 200; V += 1) pts.push([V, firstOrderAngle(electronWavelength(V), NICKEL) / DEG]);
      drawCurve(ctx, plot, pts, INK.exact, 2, [6, 4]);
      disc(ctx, plot.x(54), plot.y(50), 5, INK.measured);
      label(ctx, 'measured 1927: 54 V, 50°', plot.x(54) + 10, plot.y(50) - 12, INK.measured);
      if (electron && volts >= 30 && volts <= 200 && Number.isFinite(theta)) disc(ctx, plot.x(volts), plot.y(theta / DEG), 6, INK.wave);
      label(ctx, 'angle of the strong beam off nickel', plot.left, top - 14, INK.dim);
    },
    [thing, volts, lambda, theta],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label="A logarithmic ruler of lengths showing the wavelength of the chosen object, and the angle of electrons diffracted by nickel" />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[{ value: 'electron' as Thing, label: 'Electron' }, ...(Object.keys(THINGS) as Exclude<Thing, 'electron'>[]).map((k) => ({ value: k as Thing, label: THINGS[k].label }))]}
          value={thing}
          onValueChange={(t) => {
            setThing(t);
            if (t !== 'electron') setSpeed(THINGS[t].speed[1]);
          }}
          aria-label="Object"
        />
        {electron ? (
          <LabeledSlider label="Voltage that sped the electron up" value={volts} displayValue={`${volts} V`} min={5} max={500} step={1} onValueChange={setVolts} />
        ) : (
          <LabeledSlider label="Speed" value={speed} displayValue={`${fmt(speed, 0)} m/s`} min={THINGS[thing].speed[0]} max={THINGS[thing].speed[2]} step={1} onValueChange={setSpeed} />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={<MathLength m={lambda} />} label="de Broglie wavelength h/mv" tone="amber" />
          <DemoStat value={v > 10000 ? `${fmt(v / 1000, 0)} km/s` : `${fmt(v, 0)} m/s`} label="speed" />
          {electron ? (
            <DemoStat value={Number.isFinite(theta) ? `${fmt(theta / DEG, 1)}°` : 'none'} label="angle off nickel, sin θ = λ/d" tone="teal" />
          ) : (
            <DemoStat value={<MathRatio r={THINGS[thing].size / lambda} />} label="its size ÷ its wavelength" tone="teal" />
          )}
        </div>
        <DemoCallout>
          {electron ? (
            <>At {volts} V the electron’s wavelength is {length(lambda).replace(/\^\{(.*)\}/, '')}, about the spacing of atoms, so a crystal acts on it as a grating. At 54 V the predicted angle is {fmt(firstOrderAngle(electronWavelength(54), NICKEL) / DEG, 0)}°; Davisson and Germer saw a strong beam at 50°.</>
          ) : thing === 'neutron' ? (
            <>Neutrons from a reactor, slowed to room temperature, have wavelengths about the size of an atom. Beams of them are used every day to find where the atoms sit in a crystal.</>
          ) : thing === 'c60' ? (
            <>This football-shaped molecule of sixty carbon atoms is hundreds of times larger than its wavelength. A team in Vienna still saw it diffract from a fine grating in 1999.</>
          ) : thing === 'cluster' ? (
            <>In 2026 a Vienna team reported interference of sodium clusters of more than 7,000 atoms, heavier than most proteins. Their wavelength is hundreds of thousands of times smaller than they are.</>
          ) : (
            <>The formula gives a wavelength nearly twenty powers of ten smaller than a proton. No grating could be that fine, so a ball’s wave nature can never be seen this way.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave} dot>
            wavelength
          </Key>
          <Key colour={INK.measured} dot>
            size; the 1927 measurement
          </Key>
          <Key colour={INK.exact} dashed>
            prediction from λ = h/p
          </Key>
        </Legend>
        <DemoNote>
          Nickel rows 0.215 nm apart. Molecules and cluster: Arndt and others, Nature 401, 680 (1999), and Pedalino and others, Nature 649, 866 (2026); the cluster’s speed here is a typical value. The prediction treats the surface as a flat grating;
          deeper layers of atoms also shape the real beam.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A length with a raised power of ten where needed. */
function MathLength({ m }: { m: number }) {
  const match = /^(.*)\^\{(.*)\}(.*)$/.exec(length(m));
  return match ? (
    <>
      {match[1]}
      <sup>{match[2]}</sup>
      {match[3]}
    </>
  ) : (
    <>{length(m)}</>
  );
}

function MathRatio({ r }: { r: number }) {
  if (r < 0.01) return (
      <>
        {r.toExponential(0).split('e-')[0]} × 10<sup>−{r.toExponential(0).split('e-')[1]}</sup>
      </>
    );
  if (r < 1e7) return <>{r < 10 ? fmt(r, 2) : Math.round(r).toLocaleString('en-US')}</>;
  return (
    <>
      10<sup>{Math.round(Math.log10(r))}</sup>
    </>
  );
}
