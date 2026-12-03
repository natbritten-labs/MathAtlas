'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { AIRBORNE, STANDARD, scaleHeight, standardPressure } from '@/lib/thermo/partition';
import { ZERO_C } from '@/lib/thermo/constants';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';

/** The same exponential for real gases in real gravity, and for grains in a drop of water. */

const OPTIONS = AIRBORNE.map((a) => ({ value: a.id, label: a.name }));
const EVEREST = 8849;
const DOTS = 700;
const MARGIN = { left: 46, right: 14, top: 14, bottom: 38 };

/** A round top for the picture, about 3.5 scale heights up at room temperature. */
function roundTop(H: number): number {
  const raw = 3.5 * H;
  const unit = 10 ** Math.floor(Math.log10(raw));
  return Math.ceil(raw / unit) * unit;
}

function heightText(h: number): string {
  if (h >= 9995) return `${sig(h / 1000, 3)} km`;
  if (h >= 1) return `${sig(h, 3)} m`;
  return `${sig(h * 1e6, 3)} µm`;
}

export function AirPanel() {
  const [id, setId] = useState('air');
  const [kelvin, setKelvin] = useState(288);
  const [share, setShare] = useState(EVEREST / 30_000);
  const [cooling, setCooling] = useState(false);
  const thing = AIRBORNE.find((a) => a.id === id) ?? AIRBORNE[0];
  const isAir = id === 'air';
  const isGrain = id === 'grain';
  // In water, stay between freezing and boiling.
  const T = isGrain ? clamp(kelvin, 274, 372) : kelvin;
  const H = scaleHeight(thing.mass, T);
  const top = roundTop(scaleHeight(thing.mass, 288));
  const height = share * top;
  const real = isAir && cooling && height <= 20_000;
  const fraction = Math.exp(-height / H);
  const dots = useMemo(() => {
    const rng = makeRng(99);
    return Array.from({ length: DOTS }, () => [rng.uniform(), -Math.log(1 - rng.uniform())] as const);
  }, []);
  const inKm = top >= 10_000;
  const unit = inKm ? 1000 : top >= 1 ? 1 : 1e-6;
  const unitName = inKm ? 'km' : top >= 1 ? 'm' : 'µm';

  const plotFor = (w: number, h: number) => makePlot(w, h, [0, 1], [0, top], MARGIN);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], niceTicks(0, top / unit, 5).map((v) => v * unit), {
        xLabel: isGrain ? 'number of grains, against the bottom layer' : 'pressure, against sea level',
        yLabel: `height, ${unitName}`,
        fmtX: (v) => fixed(v, 2),
        fmtY: (v) => sig(v / unit, 3),
      });
      for (const [x, rise] of dots) {
        const y = rise * H;
        if (y < top) disc(ctx, plot.left + x * plot.width, plot.y(y), isGrain ? 3 : 1.4, isGrain ? INK.work : 'rgba(56, 189, 248, 0.55)');
      }
      drawCurve(ctx, plot, Array.from({ length: 121 }, (_, i): [number, number] => [Math.exp(((-i / 120) * top) / H), (i / 120) * top]), INK.exact, 2.5, [7, 4]);
      if (isAir && cooling) {
        drawCurve(ctx, plot, Array.from({ length: 121 }, (_, i): [number, number] => [standardPressure((i / 120) * 20_000), (i / 120) * 20_000]), INK.other, 2.5);
      }
      if (isAir) {
        line(ctx, plot.left, plot.y(EVEREST), plot.left + plot.width, plot.y(EVEREST), INK.dim, 1, [2, 4]);
        label(ctx, 'Everest', plot.left + plot.width - 6, plot.y(EVEREST) - 8, INK.dim, 'right', SMALL);
      }
      line(ctx, plot.left, plot.y(height), plot.left + plot.width, plot.y(height), INK.accent, 2);
      disc(ctx, plot.x(fraction), plot.y(height), 6, INK.accent);
      if (real) disc(ctx, plot.x(standardPressure(height)), plot.y(height), 6, INK.other);
      if (H < top) {
        label(ctx, `scale height ${heightText(H)}`, plot.x(Math.exp(-1)) + 8, plot.y(H) - (Math.abs(H - height) < top * 0.05 ? 14 : 0), INK.exact, 'left', SMALL);
        disc(ctx, plot.x(Math.exp(-1)), plot.y(H), 4, INK.exact);
      }
    },
    [id, T, share, cooling, dots],
  );
  const drag = useDrag((_x, y) => {
    const el = ref.current;
    if (!el) return;
    const inner = el.clientHeight - MARGIN.top - MARGIN.bottom;
    setShare(clamp(1 - (y - MARGIN.top) / Math.max(1, inner), 0, 1));
  });

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[360px] w-full cursor-ns-resize touch-none"
          role="img"
          aria-label={`How ${thing.name.toLowerCase()} thins out with height at ${T} kelvin. Scale height ${heightText(H)}.`}
          {...drag}
        />
      </div>
      <DemoControls>
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="What is floating" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label={isGrain ? 'Temperature of the water' : 'Temperature, the same at every height'}
            value={T}
            displayValue={`${T} K = ${fixed(T - ZERO_C, 0)} °C`}
            min={isGrain ? 274 : 150}
            max={isGrain ? 372 : 400}
            step={1}
            onValueChange={setKelvin}
            tone="rose"
          />
          <LabeledSlider label="Height (or drag on the picture)" value={share} displayValue={heightText(height)} min={0} max={1} step={0.005} onValueChange={setShare} />
        </div>
        {isAir && (
          <div className="flex flex-wrap items-center gap-2">
            <ToggleButton
              pressed={cooling}
              onPressedChange={(v) => {
                setCooling(v);
                if (v) setKelvin(288);
              }}
              tone="emerald"
            >
              Compare with air that cools with height
            </ToggleButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={heightText(H)} label="scale height kT/mg: where e times fewer are left" tone="teal" />
          <DemoStat value={sig(fraction, 3)} label={`of the bottom value at ${heightText(height)}, at one temperature`} tone="teal" />
          {isAir && cooling ? (
            <DemoStat value={real ? sig(standardPressure(height), 3) : 'above 20 km'} label="in the standard atmosphere, which cools with height" tone="emerald" />
          ) : isAir ? (
            <DemoStat value={sig(Math.exp(-EVEREST / H), 3)} label="of the sea-level pressure on Everest, 8849 m" />
          ) : (
            <DemoStat value={heightText(H * Math.LN2)} label="the numbers halve with every climb of this much" />
          )}
        </div>
        <DemoCallout>
          {isGrain
            ? 'Grains a fifth of a micrometre in radius, a little heavier than the water, make an atmosphere a fraction of a millimetre deep. Count the grains under a microscope at two levels, weigh one, and the only unknown in kT/mg is k. Jean Perrin did that in 1908, and from k found how many molecules are in a mole.'
            : isAir
              ? cooling
                ? 'Real air is not at one temperature: up to about 11 km it is stirred, and cools by some 6.5 K per kilometre. Colder air hugs the ground, so the pressure on Everest is nearer 0.31 than 0.35. The exponential is close because the air stays within a third of the same absolute temperature.'
                : 'The weight of an air molecule times 8 km or so is kT. Everest, at nearly nine kilometres, has about a third of the pressure of the shore.'
              : 'The lighter the molecule, the further it reaches. Left quite still, each gas of the air would have its own scale height; in fact stirring keeps the mixture the same up to about 100 km, and only above that do the light gases stand highest.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            <span>
              e<sup>−mgh/kT</sup>, at one temperature
            </span>
          </Key>
          {isAir && cooling && <Key colour={INK.other}>standard atmosphere</Key>}
          <Key colour={INK.accent}>chosen height</Key>
        </Legend>
        <DemoNote>
          SI units, g = 9.807 m/s² at every height. The dots are scattered by the formula, as a picture of it, and are not a simulation. Standard atmosphere: {STANDARD.kelvin} K at sea
          level, 6.5 K less per kilometre up to 11 km, steady above. The grains’ mass is what is left after their buoyancy: here a density 200 kg/m³ above the water’s.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
