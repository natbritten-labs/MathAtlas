'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { C_LIGHT, H_PLANCK, K_B } from '@/lib/thermo/constants';
import { SECOND_LEVEL, balmerPeak, balmerWavelength, calciumReady, hydrogenStates } from '@/lib/thermo/partition';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped, power } from './shared';

/** Why hydrogen's lines are strongest in stars near 10 000 K: one Boltzmann factor makes the atoms ready, another destroys them. */

const LO = 3000;
const HI = 25_000;
const MARGIN = { left: 50, right: 28, top: 24, bottom: 38 };
const GRID = Array.from({ length: 221 }, (_, i) => LO + ((HI - LO) * i) / 220);
type Scale = 'share' | 'log';
const SCALES: { value: Scale; label: string }[] = [
  { value: 'share', label: 'Hydrogen lines' },
  { value: 'log', label: 'Every state, logarithmic' },
];
/** Rough boundaries of the spectral classes, K. */
const CLASSES: [string, number][] = [
  ['M', 3900],
  ['K', 5300],
  ['G', 6000],
  ['F', 7300],
  ['A', 10_000],
  ['B', 30_000],
];

/** An approximate colour for thermal light: Planck's law at three wavelengths, the brightest set to full. */
function glow(T: number, shade = 1): string {
  const at = (nm: number) => 1 / ((nm * 1e-9) ** 5 * Math.expm1((H_PLANCK * C_LIGHT) / (nm * 1e-9 * K_B * T)));
  const rgb = [at(610) * 0.92, at(550), at(465) * 1.02];
  const most = Math.max(...rgb);
  return `rgb(${rgb.map((v) => Math.round(255 * shade * (v / most) ** 0.45)).join(', ')})`;
}

/** The colour of light of one wavelength, roughly. */
function spectral(nm: number): [number, number, number] {
  const ramp: [number, number, number, number][] = [
    [380, 80, 0, 120],
    [440, 40, 60, 255],
    [490, 0, 200, 255],
    [520, 0, 230, 80],
    [580, 255, 230, 0],
    [620, 255, 130, 0],
    [700, 190, 0, 0],
  ];
  const i = Math.max(0, ramp.findIndex((r) => r[0] >= nm) - 1);
  const [a, b] = [ramp[i], ramp[Math.min(ramp.length - 1, i + 1)]];
  const f = clamp((nm - a[0]) / Math.max(1, b[0] - a[0]), 0, 1);
  return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f) as [number, number, number];
}

export function StarsPanel() {
  const [T, setT] = useState(8500);
  const [logPe, setLogPe] = useState(1.3);
  const [scale, setScale] = useState<Scale>('share');
  const [calcium, setCalcium] = useState(false);
  const pe = 10 ** logPe;
  const now = hydrogenStates(T, pe);
  const peak = useMemo(() => balmerPeak(pe), [pe]);
  const peakValue = hydrogenStates(peak, pe).ready;
  const unit = 10 ** Math.floor(Math.log10(peakValue));

  const log = scale === 'log';
  const plotFor = (w: number, h: number) => makePlot(w, h, [LO, HI], log ? [-12, 0.3] : [0, (peakValue / unit) * 1.15], MARGIN);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [5000, 10_000, 15_000, 20_000, 25_000], log ? [-12, -9, -6, -3, 0] : [0, peakValue / unit], {
        xLabel: 'temperature of the star’s surface gas, K',
        yLabel: log ? 'share of the atoms' : `share ready, units of ${power(Math.round(Math.log10(unit)))}`,
        fmtX: (v) => `${v / 1000} 000`,
        fmtY: log ? power : (v) => sig(v, 2),
      });
      let from = LO;
      CLASSES.forEach(([name, to]) => {
        const end = Math.min(HI, to);
        ctx.fillStyle = glow((from + end) / 2, 0.9);
        ctx.globalAlpha = 0.5;
        ctx.fillRect(plot.x(from), plot.top, plot.x(end) - plot.x(from), 5);
        ctx.globalAlpha = 1;
        label(ctx, name, plot.x((from + end) / 2), 12, INK.text, 'center', SMALL);
        from = end;
      });
      const curve = (f: (t: number) => number, colour: string, width = 2, dash: number[] = []) =>
        drawCurve(ctx, plot, GRID.map((t): [number, number] => [t, log ? Math.log10(f(t)) : f(t) / unit]), colour, width, dash);
      if (log) {
        curve((t) => hydrogenStates(t, pe).excited, INK.hot, 1.75, [5, 4]);
        curve((t) => hydrogenStates(t, pe).neutral, INK.cold, 1.75, [5, 4]);
        if (calcium) curve((t) => calciumReady(t, pe), INK.other, 2);
      }
      curve((t) => hydrogenStates(t, pe).ready, INK.exact, 3);
      line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accent, 2);
      clipped(ctx, plot, () => disc(ctx, plot.x(T), plot.y(log ? Math.log10(now.ready) : now.ready / unit), 6, INK.accent));
      line(ctx, plot.x(peak), plot.top + plot.height, plot.x(peak), plot.y(log ? Math.log10(peakValue) : peakValue / unit), INK.dim, 1, [2, 4]);
    },
    [T, logPe, scale, calcium],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (el) setT(clamp(Math.round(plotFor(el.clientWidth, el.clientHeight).xInv(x) / 10) * 10, LO, HI));
  });

  const starRef = useCanvas(
    (ctx, w, h) => {
      const r = h * 0.36;
      const g = ctx.createRadialGradient(48 + r * 0.2, h / 2, r * 0.1, 48 + r * 0.2, h / 2, r * 1.8);
      g.addColorStop(0, glow(T));
      g.addColorStop(0.5, glow(T));
      g.addColorStop(0.56, 'rgba(255, 255, 255, 0.12)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 96 + r * 2, h);
      // The spectrum strip: continuous light with a dark line at each wavelength.
      const x0 = 60 + r * 1.9;
      const x1 = w - 14;
      const top = 20;
      const bottom = h - 24;
      const nm = (x: number) => 385 + ((x - x0) / (x1 - x0)) * 300;
      const at = (n: number) => x0 + ((n - 385) / 300) * (x1 - x0);
      const planck = (n: number) => 1 / ((n * 1e-9) ** 5 * Math.expm1((H_PLANCK * C_LIGHT) / (n * 1e-9 * K_B * T)));
      const most = Math.max(...[385, 450, 500, 550, 600, 650, 685].map(planck));
      for (let x = x0; x < x1; x++) {
        const bright = 0.25 + 0.75 * (planck(nm(x)) / most);
        const [r1, g1, b1] = spectral(nm(x));
        ctx.fillStyle = `rgb(${Math.round(r1 * bright)}, ${Math.round(g1 * bright)}, ${Math.round(b1 * bright)})`;
        ctx.fillRect(x, top, 1.2, bottom - top);
      }
      const strength = Math.sqrt(now.ready / peakValue);
      [3, 4, 5, 6].forEach((n, k) => {
        const x = at(balmerWavelength(n));
        ctx.fillStyle = `rgba(6, 6, 16, ${clamp(strength, 0, 1) * 0.95})`;
        ctx.fillRect(x - 1.5 - strength, top, 3 + 2 * strength, bottom - top);
        label(ctx, ['Hα', 'Hβ', 'Hγ', 'Hδ'][k], x, bottom + 11, INK.dim, 'center', SMALL);
      });
      if (calcium) {
        const x = at(393.4);
        ctx.fillStyle = `rgba(6, 6, 16, ${0.95 * Math.sqrt(calciumReady(T, pe))})`;
        ctx.fillRect(x - 2, top, 4, bottom - top);
        label(ctx, 'Ca', x, bottom + 11, INK.other, 'center', SMALL);
      }
      label(ctx, 'light spread into colours', (x0 + x1) / 2, 10, INK.dim, 'center', SMALL);
    },
    [T, logPe, calcium],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={starRef} className="h-[120px] w-full" role="img" aria-label={`A star at ${T} kelvin and its spectrum, the hydrogen lines ${now.ready > 0.5 * peakValue ? 'strong' : 'weak'}.`} />
        <canvas
          ref={chartRef}
          className="h-[300px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label={`Share of hydrogen atoms able to make the visible lines, against temperature, with a peak at ${Math.round(peak)} kelvin.`}
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SCALES} value={scale} onValueChange={setScale} aria-label="What to plot" />
          <ToggleButton
            pressed={calcium}
            onPressedChange={(v) => {
              setCalcium(v);
              if (v) setScale('log');
            }}
            tone="emerald"
          >
            Compare calcium
          </ToggleButton>
          <ActionButton onClick={() => setT(5772)}>The Sun</ActionButton>
          <ActionButton onClick={() => setT(clamp(Math.round(peak / 10) * 10, LO, HI))}>The strongest lines</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature (or drag on the chart)" value={T} displayValue={`${T} K`} min={LO} max={HI} step={10} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Pressure of the free electrons" value={logPe} displayValue={`${sig(pe, 2)} Pa`} min={0} max={3} step={0.1} onValueChange={setLogPe} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(now.excited, 3)} label="of the whole atoms, lifted to the second level (Boltzmann)" tone="rose" />
          <DemoStat value={now.neutral > 0.995 ? `all but ${sig(1 - now.neutral, 2)}` : sig(now.neutral, 3)} label="of all the atoms, still whole (Saha)" tone="cyan" />
          <DemoStat value={sig(now.ready, 3)} label="both: ready to take a bite out of visible light" tone="teal" />
          <DemoStat value={`${Math.round(peak / 10) * 10} K`} label={`where that is greatest, at ${sig(pe, 2)} Pa`} tone="teal" />
        </div>
        <DemoCallout>
          {calcium
            ? `At ${T} K, ${sig(calciumReady(T, pe), 2)} of the calcium has lost one electron and is ready to absorb violet light, but only ${sig(now.ready, 2)} of the hydrogen is ready to absorb anything visible. In the Sun, calcium’s lines are the stronger, though it has some half a million hydrogen atoms for each one of calcium. Strong lines do not mean much of the stuff.`
            : T < peak * 0.8
              ? 'A hydrogen atom absorbs visible light only from its second level, which is 10.2 electronvolts up. At this temperature kT is a fraction of one electronvolt, and almost no atom has borrowed that much, though the star is mostly hydrogen.'
              : T > peak * 1.2
                ? 'Now plenty of atoms could be lifted, but most have lost their electron altogether. It costs 13.6 electronvolts, but a free electron has so many more places to be that it wins. Few whole atoms are left, and the lines fade again.'
                : 'Between too cold to be lifted and too hot to stay whole, the lines are near their strongest. White stars like Vega and Sirius show them best.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>hydrogen ready to make the lines</Key>
          {log && (
            <>
              <Key colour={INK.hot} dashed>
                lifted, of those whole
              </Key>
              <Key colour={INK.cold} dashed>
                still whole
              </Key>
            </>
          )}
          {log && calcium && <Key colour={INK.other}>calcium ready to absorb</Key>}
        </Legend>
        <DemoNote>
          Formulas, in SI units; nothing here is a photograph. Hydrogen’s second level is {fixed(SECOND_LEVEL, 1)} eV up with four states for each one below, and Saha’s formula balances whole atoms against
          free electrons at the pressure chosen (20 Pa is usual in textbooks for such stars); higher levels and different depths are ignored. Letters are the classes of stars, with rough edges;
          colours are approximate, and the darkness of the drawn lines only follows the share.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
