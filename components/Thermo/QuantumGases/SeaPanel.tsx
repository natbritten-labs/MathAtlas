'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { K_B, R_GAS } from '@/lib/thermo/constants';
import { METALS, electronCapacity, fermiEnergy, fermiMu, inEv, occupationAt, shareAbove } from '@/lib/thermo/quantum-gases';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped } from '../Boltzmann/shared';
import { kelvin } from './shared';

/** The free electrons of a metal: a sea filled to the Fermi energy, with a soft edge kT wide. */

const MARGIN = { left: 46, right: 14, top: 18, bottom: 38 };
/** Energies up to this many E_F are drawn. */
const TOP = 2.2;
const LO = 1.5;
const HI = 5.6;
const CEILING = 1.6;
const MELTING: Record<string, number> = { Sodium: 371, Silver: 1235, Copper: 1358, Aluminium: 933 };

/** Places scattered evenly under the curve √x; each is lit if f exceeds its own threshold. */
const PLACES = (() => {
  const rng = makeRng(21);
  return Array.from({ length: 1500 }, () => {
    const x = TOP * rng.uniform() ** (2 / 3);
    return { x, y: Math.sqrt(x) * rng.uniform(), u: rng.uniform() };
  });
})();

export function SeaPanel() {
  const [which, setWhich] = useState(2);
  const [logT, setLogT] = useState(Math.log10(293));
  const T = 10 ** logT;
  const metal = METALS[which];
  const ef = fermiEnergy(metal.n);
  const tf = ef / K_B;
  const t = T / tf;
  const mu = fermiMu(t);
  const ev = inEv(ef);

  const c = useMemo(() => electronCapacity(metal, T), [metal, T]);
  const classical = 1.5 * R_GAS * metal.valence;
  const capacity = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i): [number, number] => {
        const u = LO + ((HI - LO) * i) / 39;
        return [u, Math.log10(electronCapacity(metal, 10 ** u) / (1.5 * R_GAS * metal.valence))];
      }),
    [metal],
  );

  const seaRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, TOP * ev], [0, CEILING], MARGIN);
      const ticks = Array.from({ length: 9 }, (_, i) => i * (ev > 9 ? 5 : ev > 5 ? 3 : 2)).filter((v) => v <= TOP * ev);
      drawAxes(ctx, plot, ticks, [], { xLabel: 'energy of the level, eV', yLabel: 'levels there' });
      const xs = Array.from({ length: 301 }, (_, i) => (TOP * i) / 300);
      clipped(ctx, plot, () => {
        // The soft edge, kT either side of μ.
        ctx.fillStyle = 'rgba(251, 113, 133, 0.12)';
        ctx.fillRect(plot.x((mu - 2 * t) * ev), plot.top, plot.x((mu + 2 * t) * ev) - plot.x((mu - 2 * t) * ev), plot.height);
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        xs.forEach((x) => ctx.lineTo(plot.x(x * ev), plot.y(Math.sqrt(x) * occupationAt('fermions', (x - mu) / t))));
        ctx.lineTo(plot.x(TOP * ev), plot.y(0));
        ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.fill();
        PLACES.forEach((p) => {
          const on = p.u < occupationAt('fermions', (p.x - mu) / t);
          disc(ctx, plot.x(p.x * ev), plot.y(p.y), on ? 2 : 1, on ? (p.x > 1 ? INK.hot : INK.cold) : 'rgba(148, 163, 184, 0.35)');
        });
      });
      drawCurve(ctx, plot, xs.map((x): [number, number] => [x * ev, Math.sqrt(x)]), INK.axis, 1.5);
      line(ctx, plot.x(ev), plot.top, plot.x(ev), plot.top + plot.height, INK.exact, 1.5, [5, 4]);
      label(ctx, 'E_F', plot.x(ev) + 5, plot.top + 10, INK.exact, 'left', SMALL);
    },
    [which, logT],
  );

  const plotFor = (w: number, h: number) => makePlot(w, h, [LO, HI], [-4, 0.2], { ...MARGIN, left: 58 });
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [2, 3, 4, 5], [-4, -3, -2, -1, 0], {
        xLabel: 'temperature, K',
        yLabel: 'heat capacity ÷ classical',
        fmtX: (v) => (10 ** v).toLocaleString('en-GB').replace(',', ' '),
        fmtY: (v) => String(10 ** v),
      });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.other, 2);
      drawCurve(ctx, plot, capacity, INK.exact, 2.5);
      const real = MELTING[metal.name];
      drawCurve(
        ctx,
        plot,
        [LO, Math.log10(real)].map((u): [number, number] => [u, Math.log10((metal.gamma * 10 ** u) / classical)]),
        INK.measured,
        2,
        [3, 4],
      );
      line(ctx, plot.x(Math.log10(tf)), plot.top, plot.x(Math.log10(tf)), plot.top + plot.height, INK.dim, 1, [4, 4]);
      label(ctx, 'T_F', plot.x(Math.log10(tf)) - 5, plot.top + plot.height - 10, INK.dim, 'right', SMALL);
      disc(ctx, plot.x(logT), plot.y(Math.log10(c / classical)), 6, INK.accent);
    },
    [which, logT],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (el) setLogT(clamp(plotFor(el.clientWidth, el.clientHeight).xInv(x), LO, HI));
  });

  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={seaRef} className="h-[290px] w-full" role="img" aria-label={`Levels of the free electrons of ${metal.name.toLowerCase()}, filled to ${sig(ev, 3)} electronvolts, at ${kelvin(T)}.`} />
        <canvas
          ref={chartRef}
          className="h-[290px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label="Heat capacity of the electrons over the classical value, against temperature. Drag to change the temperature."
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={METALS.map((m, i) => ({ value: i, label: m.name }))} value={which} onValueChange={setWhich} aria-label="Which metal" />
          <ActionButton onClick={() => setLogT(Math.log10(293))}>A room</ActionButton>
          <ActionButton onClick={() => setLogT(Math.log10(MELTING[metal.name]))}>Where it melts</ActionButton>
          <ActionButton onClick={() => setLogT(Math.log10(tf / 5))}>
            <span>
              A fifth of T<sub>F</sub>
            </span>
          </ActionButton>
        </div>
        <LabeledSlider label="Temperature (or drag on the second chart)" value={logT} displayValue={kelvin(T)} min={LO} max={HI} step={0.01} onValueChange={setLogT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(ev, 3)} eV = ${sig(tf, 3)} K`} label="energy of the top of the sea, E_F, and as a temperature" tone="teal" />
          <DemoStat value={shareAbove(t) > 0.001 ? `${sig(100 * shareAbove(t), 3)}%` : `1 in ${sig(1 / shareAbove(t), 2)}`} label="of the electrons lifted above it" tone="rose" />
          <DemoStat value={`${sig(c, 3)} J/(mol K)`} label="heat capacity of the electrons, free-electron model" tone="teal" />
          <DemoStat value={`${fixed(classical, 1)} J/(mol K)`} label="if they were an ordinary gas" tone="emerald" />
        </div>
        <DemoCallout>
          {t < 0.03
            ? `kT is ${sig(t, 2)} of E_F. All but the electrons at the very edge have no empty level within reach, so they take up no heat: the electrons of ${metal.name.toLowerCase()} hold ${sig((100 * c) / classical, 2)}% of what a gas would. For a quarter of a century the missing heat of the electrons was a puzzle. They are not missing: they are stuck.`
            : t < 0.5
              ? 'Few metals are still liquid here, but the sea has at last begun to soften. The number lifted is in proportion to T, each by about kT, so the energy goes as T² and the heat capacity as T.'
              : 'Hotter than its own Fermi temperature, the sea has boiled into an ordinary gas, and the heat capacity is the classical one.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cold}>filled levels</Key>
          <Key colour={INK.hot}>above the sea</Key>
          <Key colour={INK.exact}>free electrons</Key>
          <Key colour={INK.measured} dashed>
            measured γT
          </Key>
          <Key colour={INK.other}>classical gas</Key>
        </Legend>
        <DemoNote>
          SI units. Free electrons in a box at the metal’s real density ({metal.valence === 1 ? 'one' : 'three'} from each atom), with no forces between them and no lattice; integrals are done exactly, and the dots are scattered at
          random among the levels in proportion. The measured line is γT with γ from low-temperature experiments, carried on as a straight line to the melting point. Its height differs from the model’s because real
          electrons feel the lattice and one another. Absolute zero does not stop them: the average energy there is three fifths of E<sub>F</sub>.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
