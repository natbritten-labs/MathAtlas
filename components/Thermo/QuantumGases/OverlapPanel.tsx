'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { ATOMS, ZETA_32, boxFraction, boxTc, thermalWavelength } from '@/lib/thermo/quantum-gases';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped, power } from '../Boltzmann/shared';
import { kelvin, metric } from './shared';

/** Atoms as blurs the size of their thermal wavelength: condensation begins when the blurs overlap. */

interface Case {
  name: string;
  mass: number;
  n: number;
  T: number;
  text: string;
}
/** Nitrogen at 1 atm and 293 K; liquid helium at 145 kg/m³ (https://arxiv.org/pdf/1204.2918); rubidium at the density of 1995 (Science 269, 198). */
const CASES: Case[] = [
  { name: 'Rubidium vapour', mass: ATOMS.rubidium, n: 2.6e18, T: 300e-9, text: 'The first condensate, of 1995, was some ten million times thinner than air, and its waves overlap only at some hundred-millionths of a kelvin. At the density and 170 nK quoted then, nλ³ is about a tenth of the ideal mark; the paper says that modest errors in the measured size of the cloud could explain much of that.' },
  { name: 'Liquid helium', mass: ATOMS.helium, n: 145 / ATOMS.helium, T: 4, text: 'Helium is light and dense, so its waves overlap at a few kelvin. It becomes a superfluid at 2.17 K; an ideal gas of the same density would condense at 3.1. The atoms are far from ideal, jostling all the time, and even near absolute zero only about a twelfth of them are in the lowest state.' },
  { name: 'Air, if it stayed a gas', mass: 28.0134 * (ATOMS.helium / 4.0026), n: 101_325 / (1.380649e-23 * 293), T: 293, text: 'Nitrogen at room temperature: the waves are nearly two hundred times smaller than the gaps, which is why Boltzmann’s counting is good enough for air. Long before its waves overlapped it would be liquid, then solid.' },
];
const DOTS = (() => {
  const rng = makeRng(12);
  // A jittered lattice, eight by eight, one spacing apart.
  return Array.from({ length: 64 }, (_, i) => [(i % 8) + 0.5 + 0.7 * (rng.uniform() - 0.5), Math.floor(i / 8) + 0.5 + 0.7 * (rng.uniform() - 0.5), rng.uniform()]);
})();
const MARGIN = { left: 56, right: 26, top: 18, bottom: 38 };
/** Temperatures from 10⁻³ to 10³ of the case's T_c, near enough. */
const DECADES = 3;

export function OverlapPanel() {
  const [which, setWhich] = useState(0);
  const [logT, setLogT] = useState(Math.log10(CASES[0].T));
  const [logN, setLogN] = useState(Math.log10(CASES[0].n));
  const it = CASES[which];
  const T = 10 ** logT;
  const n = 10 ** logN;
  const Tc = boxTc(n, it.mass);
  const centre = Math.round(Math.log10(boxTc(it.n, it.mass)));
  const [lo, hi] = which === 2 ? [centre - 2, 3] : [centre - DECADES, centre + DECADES];
  const wave = thermalWavelength(it.mass, T);
  const spacing = n ** (-1 / 3);
  const density = n * wave ** 3;
  const share = boxFraction(T / Tc);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const cell = Math.max(w, h - 30) / 8;
      const x0 = (w - 8 * cell) / 2;
      const y0 = 26 + (h - 26 - 8 * cell) / 2;
      const r = clamp((wave / spacing / 2) * cell, 1.2, 2.2 * cell);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 24, w, h);
      ctx.clip();
      if (share > 0) {
        ctx.fillStyle = `rgba(251, 113, 133, ${0.5 * share})`;
        ctx.fillRect(0, 24, w, h);
      }
      ctx.globalCompositeOperation = 'lighter';
      DOTS.forEach(([x, y, u]) => {
        if (u < share) return;
        const px = x0 + x * cell;
        const py = y0 + y * cell;
        const g = ctx.createRadialGradient(px, py, 0, px, py, 1.6 * r);
        const strong = clamp(0.85 - 0.5 * (r / (1.2 * cell)), 0.16, 0.85);
        g.addColorStop(0, `rgba(251, 191, 36, ${strong})`);
        g.addColorStop(0.5, `rgba(251, 146, 60, ${strong * 0.45})`);
        g.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - 1.6 * r, py - 1.6 * r, 3.2 * r, 3.2 * r);
        disc(ctx, px, py, 1.2, 'rgba(255, 237, 200, 0.7)');
      });
      ctx.restore();
      label(ctx, share > 0 ? `${sig(100 * share, 2)}% in one wave that fills the box` : 'each blur is one thermal wavelength wide', w / 2, 12, share > 0 ? INK.accent : INK.dim, 'center', SMALL);
    },
    [which, logT, logN],
  );

  const plotFor = (w: number, h: number) => makePlot(w, h, [lo, hi], [-8, 6], MARGIN);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      drawAxes(ctx, plot, ticks, [-8, -6, -4, -2, 0, 2, 4, 6], { xLabel: 'temperature', yLabel: 'nλ^3', fmtX: (v) => ((v - lo) % 2 ? '' : kelvin(10 ** v, 1)), fmtY: power });
      const y = Math.log10(ZETA_32);
      line(ctx, plot.left, plot.y(y), plot.left + plot.width, plot.y(y), INK.exact, 1.75, [6, 4]);
      label(ctx, '2.612', plot.left + 8, plot.y(y) - 10, INK.exact, 'left', SMALL);
      drawCurve(ctx, plot, [lo, hi].map((u): [number, number] => [u, Math.log10(n * thermalWavelength(it.mass, 10 ** u) ** 3)]), INK.work, 2.5);
      clipped(ctx, plot, () => disc(ctx, plot.x(logT), plot.y(Math.log10(density)), 6, INK.accent));
    },
    [which, logT, logN],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (el) setLogT(clamp(plotFor(el.clientWidth, el.clientHeight).xInv(x), lo, hi));
  });

  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[300px] w-full" role="img" aria-label={`Atoms drawn as blurs ${sig(wave / spacing, 2)} spacings wide.`} />
        <canvas
          ref={chartRef}
          className="h-[300px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label="Atoms per cubed wavelength against temperature, with the critical value 2.612. Drag to change the temperature."
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {CASES.map((c, i) => (
            <ActionButton
              key={c.name}
              primary={i === which}
              onClick={() => {
                setWhich(i);
                setLogT(Math.log10(c.T));
                setLogN(Math.log10(c.n));
              }}
            >
              {c.name}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setLogT(clamp(Math.log10(Tc), lo, hi))}>To where it begins</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature (or drag on the chart)" value={logT} displayValue={kelvin(T)} min={lo} max={hi} step={0.01} onValueChange={setLogT} tone="rose" />
          <LabeledSlider
            label="Atoms per cubic metre"
            value={logN}
            displayValue={sig(n, 2)}
            min={Math.log10(it.n) - 1}
            max={Math.log10(it.n) + 1}
            step={0.02}
            onValueChange={setLogN}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={metric(wave, 'm')} label="thermal wavelength λ" tone="amber" />
          <DemoStat value={metric(spacing, 'm')} label="typical gap between atoms" />
          <DemoStat value={sig(density, 3)} label="atoms per cubed wavelength, nλ³ (condensing at 2.612)" tone="teal" />
          <DemoStat value={kelvin(Tc)} label="ideal condensation temperature" tone="teal" />
        </div>
        <DemoCallout>{it.text}</DemoCallout>
        <Legend>
          <Key colour={INK.work}>nλ³ at this density</Key>
          <Key colour={INK.exact} dashed>
            where an ideal gas condenses
          </Key>
        </Legend>
        <DemoNote>
          SI units; λ = h/√(2πmkT). A flat drawing of atoms scattered one gap apart, each blur λ wide and no wider than a few gaps, with the share of them given by 1 − (T/T<sub>c</sub>)<sup>3/2</sup> melted into one even glow; it is a picture of the sizes, not of
          the atoms. For a gas of fixed pressure, as air would be, the density would rise on cooling; here it is held.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
