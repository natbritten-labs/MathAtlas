'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { CHANDRASEKHAR, DWARFS, SUN, slowElectronRadius, whiteDwarf, whiteDwarfOfMass } from '@/lib/thermo/quantum-gases';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped } from '../Boltzmann/shared';

/** White dwarfs: gravity against the pressure of a cold Fermi gas, and the mass at which gravity wins. */

const EARTH = 6.371e6;
const M_LO = 0.1;
const M_HI = 1.6;
const KM = 22_000;
const MARGIN = { left: 70, right: 16, top: 18, bottom: 38 };

export function StarPanel() {
  const [mass, setMass] = useState(0.6);
  const [slow, setSlow] = useState(false);
  const [, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const fall = useRef(1);

  const curve = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => whiteDwarf(Math.exp(Math.log(0.25) + (Math.log(250 / 0.25) * i) / 89))).map((w): [number, number] => [w.mass, w.radius / 1e3]),
    [],
  );
  const star = useMemo(() => whiteDwarfOfMass(mass), [mass]);
  const slowRadius = slowElectronRadius(mass);
  const radius = slow ? slowRadius : (star?.radius ?? NaN);
  const gone = !slow && star === null;
  if (!gone) fall.current = 1;
  useAnimationLoop((dt) => {
    fall.current = Math.max(0, fall.current - dt * 0.7);
    redraw();
  }, gone && visible && fall.current > 0);
  const lastRadius = 1.6e6;

  const starRef = useCanvas(
    (ctx, w, h) => {
      const scale = Math.min(w, h) / 2 / 1.5e7;
      const cx = w / 2;
      const cy = h / 2 + 4;
      ctx.strokeStyle = INK.other;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, EARTH * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'size of the Earth', cx, cy + EARTH * scale + 11, INK.other, 'center', SMALL);
      const R = (gone ? lastRadius * fall.current ** 2 + 12_000 : radius) * scale;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      const profile = gone || slow || !star ? whiteDwarf(slow ? 0.3 : 30).profile : star.profile;
      profile.forEach(([r, d]) => g.addColorStop(clamp(r, 0, 1), `rgba(${Math.round(190 + 65 * d)}, ${Math.round(215 + 30 * d)}, 255, ${0.12 + 0.85 * Math.sqrt(d)})`));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.5, R), 0, 2 * Math.PI);
      ctx.fill();
      if (!gone) {
        ctx.strokeStyle = 'rgba(190, 215, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      label(ctx, gone ? (fall.current > 0 ? 'falling in' : 'no white dwarf this heavy can stand') : 'brighter is denser', cx, 13, gone ? INK.hot : INK.dim, 'center', SMALL);
    },
    [mass, slow, gone, gone ? fall.current : 1],
  );

  const plotFor = (w: number, h: number) => makePlot(w, h, [0, M_HI], [0, KM], MARGIN);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5], [0, 5000, 10_000, 15_000, 20_000], { xLabel: 'mass, in Suns', yLabel: 'radius, km', fmtY: (v) => (v === 0 ? '0' : `${v / 1000} 000`) });
      const grid = Array.from({ length: 80 }, (_, i) => M_LO + ((M_HI - M_LO) * i) / 79);
      drawCurve(ctx, plot, grid.map((m): [number, number] => [m, slowElectronRadius(m) / 1e3]), INK.other, slow ? 3 : 1.5, slow ? [] : [5, 4]);
      drawCurve(ctx, plot, curve, INK.exact, slow ? 1.5 : 3, slow ? [5, 4] : []);
      const limit = plot.x(CHANDRASEKHAR);
      line(ctx, limit, plot.top, limit, plot.top + plot.height, INK.hot, 1.5, [4, 4]);
      label(ctx, `${fixed(CHANDRASEKHAR, 2)}`, limit - 4, plot.top + 12, INK.hot, 'right', SMALL);
      clipped(ctx, plot, () => {
        DWARFS.forEach((d) => {
          const x = plot.x(d.mass);
          const y = plot.y((d.radius * SUN.radius) / 1e3);
          line(ctx, plot.x(d.mass - d.massError), y, plot.x(d.mass + d.massError), y, INK.measured, 1.5);
          const e = (d.radiusError * SUN.radius) / 1e3;
          line(ctx, x, plot.y((d.radius * SUN.radius) / 1e3 - e), x, plot.y((d.radius * SUN.radius) / 1e3 + e), INK.measured, 1.5);
          disc(ctx, x, y, 3.5, INK.measured);
        });
        line(ctx, plot.x(mass), plot.top, plot.x(mass), plot.top + plot.height, INK.accent, 1);
        if (Number.isFinite(radius)) disc(ctx, plot.x(mass), plot.y(radius / 1e3), 6, INK.accent);
      });
      DWARFS.forEach((d, i) => label(ctx, d.name, plot.x(d.mass) + (i === 1 ? -8 : 8), plot.y((d.radius * SUN.radius) / 1e3) + (i === 1 ? 12 : -8), INK.measured, i === 1 ? 'right' : 'left', SMALL));
    },
    [mass, slow],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (el) setMass(clamp(Math.round(plotFor(el.clientWidth, el.clientHeight).xInv(x) * 100) / 100, M_LO, M_HI));
  });

  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={starRef} className="h-[250px] w-full sm:h-[320px]" role="img" aria-label={gone ? 'A star collapsing.' : `A white dwarf of radius ${Math.round(radius / 1e3)} kilometres beside the outline of the Earth.`} />
        <canvas
          ref={chartRef}
          className="h-[320px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label="Radius against mass for white dwarfs, with three measured stars. Drag to choose the mass."
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {DWARFS.slice(0, 1).map((d) => (
            <ActionButton key={d.name} onClick={() => setMass(d.mass)}>
              {d.name}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setMass(1.44)}>Nearly too much</ActionButton>
          <ActionButton onClick={() => setMass(1.5)}>Too much</ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow} tone="emerald">
            Let electrons outrun light
          </ToggleButton>
        </div>
        <LabeledSlider label="Mass, in Suns (or drag on the chart)" value={mass} displayValue={fixed(mass, 2)} min={M_LO} max={M_HI} step={0.01} onValueChange={setMass} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={gone ? 'none' : `${sig(Math.round(radius / 1e3), 4)} km`} label="radius at which it balances" tone="rose" alarming={gone} />
          <DemoStat value={gone || slow || !star ? '—' : `${sig(star.centre / 1e9, 3)} t/cm³`} label="density at the centre" />
          <DemoStat value={gone || slow || !star ? '—' : `${sig(star.speed, 3)} c`} label="speed of the fastest electrons there" tone="cyan" />
          <DemoStat value={`${fixed(CHANDRASEKHAR, 3)} Suns`} label="where the radius reaches zero" tone="rose" />
        </div>
        <DemoCallout>
          {slow
            ? 'Without a speed limit a heavier star is simply a smaller one, for ever, as the cube root of the mass. It is relativity that puts an end to this: fast electrons gain less and less push for each bit of momentum they are squeezed into.'
            : gone
              ? 'There is no radius at which the two forces meet, and the star falls in. In nature the electrons are pushed into protons, and what stops the fall, if anything does, is the same rule applied to neutrons, helped by nuclear forces: a neutron star about 12 km in radius. If that is too heavy as well, a black hole.'
              : mass > 1.2
                ? 'Each gram added makes the star smaller, its electrons faster, and the push less able to keep up with the pull. The curve is heading straight down.'
                : 'This star has burnt out. It is held up by nothing but the rule of one electron to a state, and would be held up just as well at absolute zero. Add mass and it shrinks.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>cold electrons, any speed</Key>
          <Key colour={INK.other} dashed>
            no speed limit
          </Key>
          <Key colour={INK.measured}>measured stars</Key>
          <Key colour={INK.hot} dashed>
            the limit
          </Key>
        </Legend>
        <DemoNote>
          SI units, solved from the centre outwards by RK4: Newton’s gravity against a Fermi gas at absolute zero with two atomic mass units per electron, as in helium, carbon or oxygen. Attraction
          between electrons and nuclei, electron capture, rotation, warmth and general relativity are all left out; books quote the limit as 1.4 or 1.44. Measured: Bond and colleagues, 2015 and
          2017. The fall is drawn, not computed, and the neutron star’s size is not from this model.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
