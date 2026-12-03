'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import { blackbodyRgb, peakFrequency, peakWavelength, photonFlux, planck, powerShare, radiatedPower, rayleighJeans, wien } from '@/lib/thermo/quantum-gases';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped, power } from '../Boltzmann/shared';
import { kelvin, metric, rgba } from './shared';

/** Planck's law at any temperature, the colour it makes, and what happens as h shrinks. */

const LO = Math.log10(2.725);
const HI = Math.log10(30_000);
const MARGIN = { left: 56, right: 14, top: 18, bottom: 38 };
type Scale = 'linear' | 'log';
const SCALES: { value: Scale; label: string }[] = [
  { value: 'linear', label: 'One curve, close up' },
  { value: 'log', label: 'All wavelengths' },
];
interface Preset {
  name: string;
  T: number;
  text: string;
}
const PERSON = 306;
const AREA = 1.8;
const ROOM = 293;
/*
 * Sources: the background, https://arxiv.org/abs/0911.1955 and (its 0.03%) Mather's review at https://lambda.gsfc.nasa.gov;
 * lava, https://usgs.gov/observatories/calvo/news/how-hot-hot-when-it-comes-volcanoes; the Sun, IAU 2015 Resolution B3;
 * Sirius, Davis et al. 2011, https://arxiv.org/abs/1010.3790. The person, room and filament are round illustrative values.
 */
const PRESETS: Preset[] = [
  { name: 'The sky', T: 2.725, text: `The cosmic microwave background fits this curve to better than 0.03%, one of the most perfect thermal spectra known. Per unit of frequency, as it is usually drawn, its peak is at ${sig(peakFrequency(2.725) / 1e9, 3)} GHz.` },
  { name: 'A person', T: PERSON, text: `Skin at 33 °C. Counted as black (in the infrared, skin nearly is), ${AREA} m² of it would send out ${sig(AREA * radiatedPower(PERSON), 2)} W and take in ${sig(AREA * radiatedPower(ROOM), 2)} W from a room at 20 °C: a net loss near ${sig(AREA * (radiatedPower(PERSON) - radiatedPower(ROOM)), 2)} W, if nothing were worn.` },
  { name: 'Lava', T: 1450, text: 'Basalt at about 1180 °C. Almost all of its light is infrared; the little that can be seen is the red and yellow end, so it looks orange.' },
  { name: 'A filament', T: 2800, text: 'An old-fashioned bulb: more than nine tenths of the power is heat that nobody sees. It could not be made much whiter without melting.' },
  { name: 'The Sun', T: 5772, text: 'The temperature that gives the Sun’s whole output through its whole surface. The light is close to white, and the peak of this curve is in the visible, though slightly more of the power is infrared.' },
  { name: 'Sirius', T: 9845, text: 'The brightest star in the night sky, measured at 9845 K. Most of the light is now ultraviolet, and what can be seen is blue-white.' },
];
const XL = { lo: -8, hi: -1 };
const YL = { lo: -8, hi: 17 };

/** A colour for each visible wavelength, roughly, for the band behind the curve. */
const RAINBOW: [number, string][] = [
  [380, '#5b21b6'],
  [440, '#2563eb'],
  [490, '#06b6d4'],
  [530, '#22c55e'],
  [580, '#eab308'],
  [620, '#f97316'],
  [750, '#991b1b'],
];
/** Below this there is too little visible light to see, or to give a colour to. */
const DIM = 800;

/** The colour of the glow: with a smaller h, the colour a body as many times hotter would have. */
function swatch(T: number, h: number): string | null {
  return T / h < DIM ? null : rgba(blackbodyRgb(Math.max(900, T / h)));
}

export function GlowPanel() {
  const [logT, setLogT] = useState(Math.log10(5772));
  const [logH, setLogH] = useState(0);
  const [scale, setScale] = useState<Scale>('linear');
  const T = 10 ** logT;
  const h = 10 ** logH;
  const b = peakWavelength(T, h);
  const colour = swatch(T, h);
  const seen = powerShare(380e-9, 750e-9, T, h);
  const preset = PRESETS.find((p) => Math.abs(p.T / T - 1) < 0.004);
  const log = scale === 'log';

  const chartRef = useCanvas(
    (ctx, w, ht) => {
      const visible = (xOf: (m: number) => number, top: number, height: number) => {
        const x0 = xOf(380e-9);
        const x1 = xOf(750e-9);
        const g = ctx.createLinearGradient(x0, 0, Math.max(x1, x0 + 0.1), 0);
        RAINBOW.forEach(([nm, c]) => g.addColorStop(clamp((xOf(nm * 1e-9) - x0) / Math.max(0.1, x1 - x0), 0, 1), c));
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = g;
        ctx.fillRect(x0, top, Math.max(1, x1 - x0), height);
        ctx.globalAlpha = 1;
      };
      if (log) {
        const plot = makePlot(w, ht, [XL.lo, XL.hi], [YL.lo, YL.hi], MARGIN);
        drawAxes(ctx, plot, [-8, -7, -6, -5, -4, -3, -2, -1], [-5, 0, 5, 10, 15], {
          xLabel: 'wavelength',
          yLabel: 'radiance, W/(m² sr m)',
          fmtX: (v) => ['10 nm', '', '1 µm', '', '0.1 mm', '', '1 cm', ''][v + 8],
          fmtY: power,
        });
        clipped(ctx, plot, () => visible((m) => plot.x(Math.log10(m)), plot.top, plot.height));
        const grid = Array.from({ length: 281 }, (_, i) => XL.lo + ((XL.hi - XL.lo) * i) / 280);
        const curve = (f: (m: number) => number, ink: string, width = 2, dash: number[] = []) =>
          drawCurve(ctx, plot, grid.map((u): [number, number] => [u, Math.max(YL.lo - 4, Math.log10(f(10 ** u)))]), ink, width, dash);
        PRESETS.forEach((p) => curve((m) => planck(m, p.T, h), 'rgba(148, 163, 184, 0.35)', 1));
        curve((m) => rayleighJeans(m, T), INK.other, 1.75);
        curve((m) => wien(m, T, h), INK.entropy, 1.5, [3, 4]);
        curve((m) => planck(m, T, h), INK.exact, 3);
        clipped(ctx, plot, () => disc(ctx, plot.x(Math.log10(b)), plot.y(Math.log10(planck(b, T, h))), 5, INK.accent));
        return;
      }
      const span = 5 * peakWavelength(T);
      const top = planck(peakWavelength(T), T) * 1.6;
      const unit = span >= 5e-3 ? { v: 1e-3, n: 'mm' } : span >= 2e-6 ? { v: 1e-6, n: 'µm' } : { v: 1e-9, n: 'nm' };
      const plot = makePlot(w, ht, [0, span], [0, top], MARGIN);
      const rough = span / unit.v / 5;
      const step = [1, 2, 5, 10].map((f) => f * 10 ** Math.floor(Math.log10(rough))).find((f) => f >= rough) ?? rough;
      const ticks = Array.from({ length: 6 }, (_, i) => i * step * unit.v).filter((v) => v <= span * 1.001);
      drawAxes(ctx, plot, ticks, [0], { xLabel: `wavelength, ${unit.n}`, yLabel: 'radiance per wavelength', fmtX: (v) => sig(v / unit.v, 3) });
      clipped(ctx, plot, () => visible(plot.x, plot.top, plot.height));
      const grid = Array.from({ length: 301 }, (_, i) => (span * (i + 0.5)) / 301);
      clipped(ctx, plot, () => {
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(0));
        grid.forEach((m) => ctx.lineTo(plot.x(m), plot.y(Math.min(top * 2, planck(m, T, h)))));
        ctx.lineTo(plot.x(span), plot.y(0));
        ctx.fillStyle = colour ?? 'rgba(251, 113, 133, 0.5)';
        ctx.globalAlpha = 0.22;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      const points = (f: (m: number) => number) => grid.map((m): [number, number] => [m, Math.min(top * 3, f(m))]);
      drawCurve(ctx, plot, points((m) => rayleighJeans(m, T)), INK.other, 2);
      drawCurve(ctx, plot, points((m) => wien(m, T, h)), INK.entropy, 1.5, [3, 4]);
      drawCurve(ctx, plot, points((m) => planck(m, T, h)), INK.exact, 3);
      const peakHere = planck(b, T, h);
      if (peakHere < top) {
        line(ctx, plot.x(b), plot.y(0), plot.x(b), plot.y(peakHere), INK.accent, 1.5, [4, 4]);
        label(ctx, `peak ${metric(b, 'm')}`, plot.x(b) + 8, plot.y(peakHere) - 10, INK.accent);
      }
    },
    [logT, logH, scale],
  );

  const swatchRef = useCanvas(
    (ctx, w, ht) => {
      const r = Math.min(ht * 0.3, w * 0.36);
      const cx = w / 2;
      const cy = ht / 2;
      if (colour) {
        const g = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 1.7);
        g.addColorStop(0, colour);
        g.addColorStop(0.28, colour);
        g.addColorStop(0.45, colour.replace(', 1)', ', 0.35)'));
        g.addColorStop(1, colour.replace(', 1)', ', 0)'));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, ht);
        disc(ctx, cx, cy, r, colour);
      } else {
        disc(ctx, cx, cy, r, '#14141f');
        ctx.strokeStyle = INK.axis;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'too faint to see', cx, cy, INK.dim, 'center', SMALL);
      }
      label(ctx, kelvin(T), cx, ht - 14, INK.text, 'center');
    },
    [logT, logH],
  );

  const strip = { left: 14, right: 14 };
  const at = (w: number, u: number) => strip.left + ((u - LO) / (HI - LO)) * (w - strip.left - strip.right);
  const stripRef = useCanvas(
    (ctx, w, ht) => {
      for (let x = strip.left; x < w - strip.right; x++) {
        const t = 10 ** (LO + ((x - strip.left) / (w - strip.left - strip.right)) * (HI - LO));
        ctx.fillStyle = swatch(t, h) ?? '#14141f';
        ctx.fillRect(x, 8, 1.2, 20);
      }
      PRESETS.forEach((p) => line(ctx, at(w, Math.log10(p.T)), 28, at(w, Math.log10(p.T)), 34, INK.dim));
      [10, 100, 1000, 10_000].forEach((t) => label(ctx, `${t} K`, at(w, Math.log10(t)), ht - 9, INK.dim, 'center', SMALL));
      const x = at(w, logT);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 4, 4, 8, 28);
    },
    [logT, logH],
  );
  const drag = useDrag((x) => {
    const el = stripRef.current;
    if (el) setLogT(clamp(LO + ((x - strip.left) / (el.clientWidth - strip.left - strip.right)) * (HI - LO), LO, HI));
  });

  return (
    <div>
      <div style={{ background: INK.background }}>
        <div className="grid sm:grid-cols-[3fr_1fr]">
          <canvas ref={chartRef} className="h-[300px] w-full" role="img" aria-label={`The spectrum of a body at ${kelvin(T)}, with its peak at ${metric(b, 'm')}.`} />
          <canvas ref={swatchRef} className="h-[150px] w-full sm:h-[300px]" role="img" aria-label={colour ? `Its colour, ${colour}.` : 'It gives no visible light to speak of.'} />
        </div>
        <canvas ref={stripRef} className="h-[54px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Colours against temperature. Drag to choose the temperature." {...drag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SCALES} value={scale} onValueChange={setScale} aria-label="Which axes" />
          {PRESETS.map((p) => (
            <ActionButton
              key={p.name}
              onClick={() => {
                setLogT(Math.log10(p.T));
                setLogH(0);
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature (or drag the coloured strip)" value={logT} displayValue={kelvin(T, 4)} min={LO} max={HI} step={0.002} onValueChange={setLogT} tone="rose" />
          <LabeledSlider label="If h were smaller" value={logH} displayValue={h === 1 ? 'the real h' : `${sig(h, 2)} × real h`} min={-3} max={0} step={0.05} onValueChange={setLogH} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={metric(b, 'm')} label="wavelength at the peak: 2.898 mm K ÷ T, times h’s factor" tone="rose" />
          <DemoStat value={`${sig(radiatedPower(T, h), 3)} W/m²`} label="leaves each square metre: σT⁴ (over h’s factor cubed)" tone="orange" />
          <DemoStat value={seen < 1e-9 ? 'next to none' : `${sig(100 * seen, 3)}%`} label="of it visible (380 to 750 nm)" tone="amber" />
          <DemoStat value={sig(photonFlux(T, h), 3)} label="photons leave each square metre each second" />
        </div>
        <DemoCallout>
          {h < 0.99
            ? `With h at ${sig(h, 2)} of its real size the curve hugs the classical one to shorter waves, and the power is ${sig(1 / h ** 3, 3)} times as great. As h goes to nothing the power goes to infinity at every temperature: a warm cup would pour out endless light. The whole world of colour and cool rooms rests on h not being zero.`
            : (preset?.text ?? 'Twice as hot is sixteen times the power, at half the wavelength. The curve for a hotter body is above a cooler one’s at every wavelength: switch to all wavelengths to see them side by side.')}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>Planck</Key>
          <Key colour={INK.other}>classical (Rayleigh and Jeans)</Key>
          <Key colour={INK.entropy} dashed>
            Wien’s law
          </Key>
        </Legend>
        <DemoNote>
          Formulas for a perfectly black surface, in SI units. The colour is computed from the spectrum with a fit to the CIE 1931 colour-matching functions (Wyman, Sloan and Shirley, 2013) and converted to
          sRGB with the brightness turned up to full, so it shows the hue only; what your screen cannot show is clipped, and below about {DIM} K there is too little light for a hue. The strip of colour behind the curve marks the visible wavelengths. The peak moves if you plot per unit of frequency instead.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
