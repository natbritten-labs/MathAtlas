'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ATM, ZERO_C } from '@/lib/thermo/constants';
import {
  HYDROGEN_ATOM_MASS,
  REAL_GASES,
  collisionRate,
  escapeSpeed,
  logFractionFaster,
  meanFreePath,
  realGas,
  soundSpeed,
  speedDensity3D,
  speeds3D,
  thermalSquare,
  wallFlux,
} from '@/lib/thermo/kinetic';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line } from './shared';

/** Real molecules: how fast, how far, how often, and which of them can leave the planet. */

const OPTIONS = REAL_GASES.map((g) => ({ value: g.id, label: g.name }));
/** One colour per gas, none of them the teal of the chosen one. */
const COLOURS = [SERIES[0], SERIES[6], SERIES[2], SERIES[3], SERIES[4], SERIES[5]];
const V_MAX = 12.5; // km/s, on the escape chart
const DECADES = 40;
const EXOBASE = 500e3; // m

/** Ten to this power, for fractions far too small for a float to hold. */
function power(log: number): string {
  if (log > -3) return `${sig(100 * 10 ** log, 2)}%`;
  const exponent = Math.floor(log);
  if (exponent < -60) return `10^{−${Math.round(-log)}}`;
  return sig(10 ** log, 2);
}

/** The gases in the escape table, lightest first. */
const TABLE: { name: string; mass: number }[] = [
  { name: 'Hydrogen atom', mass: HYDROGEN_ATOM_MASS },
  { name: 'Hydrogen, H₂', mass: realGas('h2').mass },
  { name: 'Helium', mass: realGas('he').mass },
  { name: 'Nitrogen', mass: realGas('n2').mass },
  { name: 'Xenon', mass: realGas('xe').mass },
];
const TABLE_T = [288, 1000, 1500];

export function RealGasPanel() {
  const [id, setId] = useState('n2');
  const [kelvin, setKelvin] = useState(300);
  const [others, setOthers] = useState(true);
  const gas = realGas(id);
  const s2 = thermalSquare(kelvin, gas.mass);
  const speeds = speeds3D(s2);
  const sound = soundSpeed(gas, kelvin);
  const path = meanFreePath(kelvin, ATM, gas.diameter);
  const ground = escapeSpeed(0);

  const speedRef = useCanvas(
    (ctx, w, h) => {
      // Round steps, so that heating visibly moves the curve and only now and then rescales the axis.
      const vMax = [1000, 2000, 4000, 7000, 12_000].find((v) => v > 2.1 * speeds.rms) ?? 12_000;
      const top = speedDensity3D(speeds.mostLikely, s2) * 1.3;
      const plot = makePlot(w, h, [0, vMax], [0, top], { left: 22, right: 24, top: 26, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, vMax, 4), [], { xLabel: 'speed (m/s)', fmtX: (v) => String(Math.round(v)) });
      if (others) {
        REAL_GASES.forEach((other, k) => {
          if (other.id === id) return;
          const t2 = thermalSquare(kelvin, other.mass);
          drawCurve(ctx, plot, Array.from({ length: 160 }, (_, i) => [(vMax * i) / 159, speedDensity3D((vMax * i) / 159, t2)]), COLOURS[k], 1);
        });
      }
      const points: [number, number][] = Array.from({ length: 220 }, (_, i) => [(vMax * i) / 219, speedDensity3D((vMax * i) / 219, s2)]);
      drawCurve(ctx, plot, points, INK.exact, 3);
      line(ctx, plot.x(speeds.rms), plot.top, plot.x(speeds.rms), plot.top + plot.height, INK.measured, 1.5, [5, 4]);
      line(ctx, plot.x(sound), plot.top, plot.x(sound), plot.top + plot.height, INK.work, 1.5, [2, 3]);
      label(ctx, 'sound', plot.x(sound) - 4, 14, INK.work, 'right');
      label(ctx, 'r.m.s.', plot.x(speeds.rms) + 4, 14, INK.measured, 'left');
      label(ctx, `${gas.name}, ${kelvin} K`, plot.left + plot.width - 6, plot.top + 14, INK.exact, 'right');
    },
    [id, kelvin, others],
  );

  const tails = useMemo(
    () =>
      REAL_GASES.map((g) => {
        const t2 = thermalSquare(kelvin, g.mass);
        return Array.from({ length: 140 }, (_, i): [number, number] => {
          const v = (V_MAX * (i + 0.02)) / 139;
          return [v, Math.max(-2 * DECADES, logFractionFaster(1000 * v, t2))];
        });
      }),
    [kelvin],
  );
  const tailRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, V_MAX], [-DECADES, 1], { left: 64, right: 14, top: 26, bottom: 36 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10, 12], [0, -10, -20, -30, -40], {
        xLabel: 'speed (km/s)',
        yLabel: 'fraction faster',
        fmtY: (v) => (v === 0 ? '1' : `10^{−${-v}}`),
      });
      REAL_GASES.forEach((g, k) => {
        drawCurve(ctx, plot, tails[k], g.id === id ? INK.exact : COLOURS[k], g.id === id ? 3 : 1);
      });
      line(ctx, plot.x(ground / 1000), plot.top, plot.x(ground / 1000), plot.top + plot.height, INK.accent, 1.5, [5, 4]);
      label(ctx, 'escape, 11.2 km/s', plot.x(ground / 1000), 14, INK.accent, 'center');
    },
    [id, tails],
  );

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={speedRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`Distribution of molecular speeds of ${gas.name} at ${kelvin} kelvin. Root-mean-square speed ${Math.round(speeds.rms)} metres per second, speed of sound ${Math.round(sound)}.`}
        />
        <canvas ref={tailRef} className="h-[260px] w-full" role="img" aria-label="Fraction of molecules faster than each speed, on a logarithmic scale, with the Earth's escape speed marked." />
      </div>
      <DemoControls>
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Which gas" />
        <LabeledSlider label="Temperature" value={kelvin} displayValue={`${kelvin} K = ${fixed(kelvin - ZERO_C, 0)} °C`} min={50} max={2000} step={5} onValueChange={setKelvin} tone="rose" />
        <ToggleButton pressed={others} onPressedChange={setOthers}>
          Show the other gases
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${Math.round(speeds.rms)} m/s`} label="r.m.s. speed, √(3kT/m)" tone="teal" />
          <DemoStat value={`${Math.round(sound)} m/s`} label="speed of sound in this gas, √(γkT/m)" tone="amber" />
          <DemoStat value={`${fixed(path * 1e9, 0)} nm`} label="average distance between collisions, at 1 atm" />
          <DemoStat value={`${sig(collisionRate(gas, kelvin), 2)} a second`} label="collisions of each molecule, at 1 atm" />
          <DemoStat value={sig(wallFlux(gas, kelvin) * 1e-4, 2)} label="molecules striking each square centimetre of wall every second, at 1 atm" tone="fuchsia" />
          <DemoStat value={power(logFractionFaster(ground, s2))} label="fraction faster than escape speed at this temperature" tone="rose" />
        </div>
        <DemoCallout>
          Sound is carried by the molecules themselves, so it cannot outrun them: it travels at about two-thirds to three-quarters of their
          r.m.s. speed. At one temperature every gas has the same average energy per molecule of travel, (3/2)kT, so the light ones are the fast ones.
        </DemoCallout>
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Why the air has lost its hydrogen and helium</h4>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <caption className="pb-2 text-left text-muted-foreground">
                Fraction of molecules moving fast enough to leave for good from 500 km up, where the escape speed is{' '}
                {fixed(escapeSpeed(EXOBASE) / 1000, 1)} km/s
              </caption>
              <thead>
                <tr className="border-b">
                  <th className="py-1 pr-3 font-medium">Gas</th>
                  {TABLE_T.map((t) => (
                    <th key={t} className="py-1 pr-3 font-medium">
                      {t} K{t === 288 ? ' (as at the ground)' : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono">
                {TABLE.map((row) => (
                  <tr key={row.name} className="border-b last:border-0">
                    <td className="py-1 pr-3 font-sans">{row.name}</td>
                    {TABLE_T.map((t) => (
                      <td key={t} className="py-1 pr-3">
                        <Fraction log={logFractionFaster(escapeSpeed(EXOBASE), thermalSquare(t, row.mass))} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            At the temperature of the ground the answer would be “hardly anything”. But the thin air where a molecule
            can leave without hitting another is at about 1000 K, and hotter when the Sun is active. There, a useful fraction of
            hydrogen atoms always has escape speed, and the collisions keep replacing them. For nitrogen the fraction is so small that
            it stays for the life of the planet. Helium is in between; on the Earth much of its loss is of charged atoms, by routes other than this one.
          </p>
        </div>
        <Legend>
          <Key colour={INK.exact}>the chosen gas</Key>
          {REAL_GASES.map((g, k) =>
            g.id === id ? null : (
              <Key key={g.id} colour={COLOURS[k]}>
                {g.name}
              </Key>
            ),
          )}
          <Key colour={INK.measured} dashed>
            r.m.s. speed
          </Key>
          <Key colour={INK.work} dashed>
            speed of sound
          </Key>
        </Legend>
        <DemoNote>
          Real, three-dimensional gases in SI units, treated as ideal at every temperature shown, though xenon and carbon dioxide would not be gases at the cold end. The ratio of heat capacities γ is fixed at its
          room-temperature value. Distances between collisions use one diameter per molecule, deduced from the viscosity, and are good to
          about a fifth. The table assumes Maxwell’s distribution right out to the tail.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function Fraction({ log }: { log: number }) {
  if (log < -60) {
    return (
      <>
        10<sup>−{Math.round(-log)}</sup>
      </>
    );
  }
  return <>{power(log)}</>;
}
