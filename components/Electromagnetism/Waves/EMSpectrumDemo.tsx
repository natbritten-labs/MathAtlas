'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { C, E_CHARGE } from '@/lib/electromagnetism/constants';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, label, line, sci, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** The whole spectrum: one kind of wave, drawn at its true size beside things of the same size. */

const PLANCK = 6.62607015e-34;
const BOLTZMANN = 1.380649e-23;
/** Wien's constant for the peak of the power in each equal step of log λ, m·K. */
const WIEN = 3.6697e-3;
/** Ends of the axis, log₁₀ of the wavelength in metres. */
const LONG = 5;
const SHORT = -14.5;
interface Thing {
  name: string;
  size: number;
  shape: 'round' | 'tall' | 'wide' | 'person' | 'pair' | 'tree';
}
/** Typical sizes, m. */
const THINGS: Thing[] = [
  { name: 'the Earth', size: 1.27e7, shape: 'round' },
  { name: 'the Moon', size: 3.47e6, shape: 'round' },
  { name: 'a large city', size: 3e4, shape: 'wide' },
  { name: 'Mount Everest', size: 8849, shape: 'tree' },
  { name: 'the Eiffel Tower', size: 330, shape: 'tall' },
  { name: 'an oak tree', size: 22, shape: 'tree' },
  { name: 'a person', size: 1.7, shape: 'person' },
  { name: 'an apple', size: 0.08, shape: 'round' },
  { name: 'a bee', size: 0.014, shape: 'wide' },
  { name: 'a pinhead', size: 1.5e-3, shape: 'round' },
  { name: 'the width of a hair', size: 7e-5, shape: 'round' },
  { name: 'a red blood cell', size: 7.5e-6, shape: 'round' },
  { name: 'a bacterium', size: 1.5e-6, shape: 'wide' },
  { name: 'a flu virus', size: 1e-7, shape: 'round' },
  { name: 'the width of DNA', size: 2e-9, shape: 'round' },
  { name: 'a water molecule', size: 2.8e-10, shape: 'pair' },
  { name: 'a hydrogen atom', size: 1.06e-10, shape: 'round' },
  { name: 'a gold nucleus', size: 1.4e-14, shape: 'round' },
];
interface Band {
  name: string;
  /** Shorter end, log₁₀ m. */
  to: number;
  colour: string;
  says: string;
}
/** The borders between the bands are customs, and differ a little from book to book. */
const BANDS: Band[] = [
  { name: 'Radio', to: 0, colour: '#475569', says: 'Broadcasting, ships and aircraft. The longest waves bend round the curve of the Earth, and some reach submarines.' },
  { name: 'Microwave', to: -3, colour: '#0f766e', says: 'Telephones, radar, wireless networks and ovens. The faint glow left by the hot early universe is brightest here.' },
  { name: 'Infrared', to: Math.log10(7.5e-7), colour: '#9f1239', says: 'Warm things shine here, people included. Remote controls and most of the internet’s glass fibres use the short end.' },
  { name: 'Visible', to: Math.log10(3.8e-7), colour: '#fbbf24', says: 'Less than one octave out of more than sixty. The Sun is brightest near here, water and air are clear to it, and eyes grew up to match.' },
  { name: 'Ultraviolet', to: -8, colour: '#6d28d9', says: 'A single photon now carries enough energy to break a chemical bond. That is why it burns skin and hardens glue.' },
  { name: 'X-ray', to: -11, colour: '#1d4ed8', says: 'Short enough to be scattered by rows of atoms and hard enough to pass through flesh. Both have been put to use.' },
  { name: 'Gamma ray', to: -99, colour: '#86198f', says: 'From nuclei and from the most violent places in the sky. The waves are smaller than an atom, and each photon hits like a particle.' },
];
const bandOf = (x: number) => BANDS.find((b) => x > b.to) ?? BANDS[BANDS.length - 1];
/** Everyday lengths. */
function length(m: number): string {
  const units: [number, string][] = [[1e3, 'km'], [1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm'], [1e-15, 'fm']];
  const [u, name] = units.find(([k]) => m >= k * 0.9999) ?? units[units.length - 1];
  return `${sci(m / u, 2)} ${name}`;
}
function rate(hz: number): string {
  const units: [number, string][] = [[1e18, 'EHz'], [1e15, 'PHz'], [1e12, 'THz'], [1e9, 'GHz'], [1e6, 'MHz'], [1e3, 'kHz']];
  const [u, name] = units.find(([k]) => hz >= k) ?? units[units.length - 1];
  return `${sci(hz / u, 2)} ${name}`;
}
/** A rough screen colour for a wavelength of visible light. */
function hue(nm: number): string {
  if (nm < 380 || nm > 750) return '#e2e8f0';
  const h = nm > 620 ? 0 : nm > 580 ? ((620 - nm) / 40) * 55 : nm > 490 ? 55 + ((580 - nm) / 90) * 125 : nm > 440 ? 180 + ((490 - nm) / 50) * 60 : 240 + ((440 - nm) / 60) * 35;
  return `hsl(${h}, 95%, 60%)`;
}
/** Power of a glowing body in each step of log λ, 1 at its peak. */
const glow = (lambda: number, T: number) => {
  const x = (PLANCK * C) / (lambda * BOLTZMANN * T);
  const top = (PLANCK * C) / (WIEN * BOLTZMANN);
  return x > 600 ? 0 : (x / top) ** 4 * ((Math.exp(top) - 1) / (Math.exp(x) - 1));
};
const BODIES = [{ T: 2.725, name: 'The sky behind everything' }, { T: 310, name: 'A person' }, { T: 2700, name: 'A lamp filament' }, { T: 5772, name: 'The Sun' }, { T: 1.6e7, name: 'The Sun’s middle' }] as const;

export function EMSpectrumDemo() {
  const [x, setX] = useState(-6.26);
  const [T, setT] = useState<number>(5772);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const t = useRef(0);
  useSimLoop(
    (dt) => {
      t.current += dt;
      redraw();
    },
    running,
    box,
  );
  const lambda = 10 ** x;
  const hz = C / lambda;
  const eV = (PLANCK * hz) / E_CHARGE;
  const band = bandOf(x);
  const nm = lambda * 1e9;
  const seen = nm >= 380 && nm <= 750;
  const tint = seen ? hue(nm) : band.name === 'Visible' ? '#fbbf24' : '#e2e8f0';
  const ph = h * 0.58;
  /** Waves across the picture. */
  const span = 2.4;
  const px = w / span / lambda;
  const [x0, x1] = [16, w - 16];
  const X = (v: number) => x0 + ((LONG - v) / (LONG - SHORT)) * (x1 - x0);
  const axis = h - 64;
  const curve = useMemo(() => Array.from({ length: 261 }, (_, i) => { const v = LONG + ((SHORT - LONG) * i) / 260; return [v, glow(10 ** v, T)] as [number, number]; }), [T]);

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, ph);
      ctx.clip();
      const floor = ph - 34;
      // Things standing on the ground, at the scale of the wave.
      const shown = THINGS.map((o) => ({ ...o, d: o.size * px })).filter((o) => o.d > 7 && o.d < 14 * w);
      let edge = 14;
      for (const o of [...shown].sort((a, b) => a.d - b.d)) {
        const wide = o.shape === 'tall' ? o.d * 0.38 : o.shape === 'person' ? o.d * 0.3 : o.shape === 'tree' ? o.d * 0.8 : o.d;
        const cx = edge + Math.max(wide / 2, 4);
        if (cx - wide / 2 > w) break;
        ctx.fillStyle = 'rgba(100, 116, 139, 0.34)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (o.shape === 'round') ctx.arc(cx, floor - o.d / 2, o.d / 2, 0, 2 * Math.PI);
        else if (o.shape === 'wide') ctx.ellipse(cx, floor - o.d * 0.22, o.d / 2, o.d * 0.22, 0, 0, 2 * Math.PI);
        else if (o.shape === 'tall') {
          ctx.moveTo(cx - wide / 2, floor);
          ctx.quadraticCurveTo(cx - wide * 0.06, floor - o.d * 0.4, cx, floor - o.d);
          ctx.quadraticCurveTo(cx + wide * 0.06, floor - o.d * 0.4, cx + wide / 2, floor);
        } else if (o.shape === 'tree') {
          ctx.moveTo(cx - wide / 2, floor);
          ctx.lineTo(cx - wide * 0.1, floor - o.d * 0.92);
          ctx.lineTo(cx + wide * 0.06, floor - o.d);
          ctx.lineTo(cx + wide / 2, floor);
          ctx.closePath();
        } else if (o.shape === 'pair') {
          ctx.arc(cx, floor - o.d * 0.4, o.d * 0.3, 0, 2 * Math.PI);
          for (const s of [-1, 1]) {
            ctx.moveTo(cx + s * o.d * 0.27 + o.d * 0.17, floor - o.d * 0.18);
            ctx.arc(cx + s * o.d * 0.27, floor - o.d * 0.18, o.d * 0.17, 0, 2 * Math.PI);
          }
        } else {
          ctx.arc(cx, floor - o.d * 0.92, o.d * 0.075, 0, 2 * Math.PI);
          ctx.rect(cx - o.d * 0.12, floor - o.d * 0.83, o.d * 0.24, o.d * 0.38);
          ctx.rect(cx - o.d * 0.1, floor - o.d * 0.46, o.d * 0.08, o.d * 0.46);
          ctx.rect(cx + o.d * 0.02, floor - o.d * 0.46, o.d * 0.08, o.d * 0.46);
        }
        ctx.fill();
        ctx.stroke();
        ctx.font = '12px ui-sans-serif, system-ui';
        const tw = ctx.measureText(o.name).width;
        const tx = clamp(cx, edge + tw / 2, Math.max(edge + tw / 2, w - tw / 2 - 6));
        label(ctx, o.name, tx, floor + 14, INK.dim, 'center');
        edge = Math.max(cx + wide / 2, tx + tw / 2) + 16;
      }
      line(ctx, 0, floor, w, floor, 'rgba(148, 163, 184, 0.35)', 1);
      ctx.strokeStyle = tint;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const mid = Math.min(ph * 0.4, 110);
      const A = mid * 0.62;
      for (let i = 0; i <= w; i += 2) {
        const y = mid - A * Math.sin((2 * Math.PI * i * span) / w - 2.2 * t.current);
        if (i) ctx.lineTo(i, y);
        else ctx.moveTo(i, y);
      }
      ctx.stroke();
      const [m0, m1] = [w * 0.5 - w / span / 2, w * 0.5 + w / span / 2];
      line(ctx, m0, 16, m1, 16, INK.measured, 2);
      for (const m of [m0, m1]) line(ctx, m, 10, m, 22, INK.measured, 2);
      label(ctx, `one wave: ${length(lambda)}`, w / 2, 32, INK.measured, 'center', 'bold 13px ui-sans-serif, system-ui');
      ctx.restore();

      // The glow of a hot body over the axis.
      const base = axis - 12;
      const tall = base - ph - 14;
      ctx.beginPath();
      curve.forEach(([v, g], i) => (i ? ctx.lineTo(X(v), base - g * tall) : ctx.moveTo(X(v), base)));
      ctx.lineTo(X(SHORT), base);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.fill();
      ctx.strokeStyle = INK.E;
      ctx.lineWidth = 2;
      ctx.beginPath();
      curve.forEach(([v, g], i) => (i ? ctx.lineTo(X(v), base - g * tall) : ctx.moveTo(X(v), base - g * tall)));
      ctx.stroke();
      // The bands.
      ctx.lineJoin = 'round';
      let from = LONG;
      for (const b of BANDS) {
        const to = Math.max(SHORT, b.to);
        if (b.name === 'Visible') {
          for (let i = 0; i < 24; i++) {
            const v = from + ((to - from) * i) / 24;
            ctx.fillStyle = hue(10 ** v * 1e9);
            ctx.fillRect(X(v), axis - 8, (X(to) - X(from)) / 24 + 0.6, 22);
          }
        } else {
          ctx.fillStyle = b.colour;
          ctx.fillRect(X(from), axis - 8, X(to) - X(from), 22);
        }
        const room = X(to) - X(from);
        ctx.font = '11px ui-sans-serif, system-ui';
        if (room > ctx.measureText(b.name).width + 8) label(ctx, b.name, (X(from) + X(to)) / 2, axis + 3, '#f8fafc', 'center', '11px ui-sans-serif, system-ui');
        from = to;
      }
      for (const [v, s] of [[3, '1 km'], [0, '1 m'], [-3, '1 mm'], [-6, '1 µm'], [-9, '1 nm'], [-12, '1 pm']] as const) {
        line(ctx, X(v), axis + 14, X(v), axis + 20, INK.axis, 1.2);
        label(ctx, s, X(v), axis + 30, INK.dim, 'center');
      }
      line(ctx, X(x), ph + 6, X(x), axis + 18, INK.measured, 2);
    },
    [w, h, x, T, t.current, tint],
  );
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[430px] w-full overflow-hidden sm:h-[500px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A wave ${length(lambda)} long, in the ${band.name.toLowerCase()} band, beside things of about its size.`} />
        {w > 0 && <Grips grips={[{ x: X(x), y: axis + 46, name: 'Wavelength', value: length(lambda), colour: INK.measured }]} step={3} onMove={(_, a) => setX(clamp(LONG - ((a - x0) / (x1 - x0)) * (LONG - SHORT), SHORT, LONG))} />}
      </div>
      <DemoControls>
        <LabeledSlider label="Wavelength" value={-x} displayValue={length(lambda)} min={-LONG} max={-SHORT} step={0.02} onValueChange={(v) => setX(-v)} />
        <OptionGroup aria-label="Something that glows" options={BODIES.map((b) => ({ value: b.T, label: b.name }))} value={T} onValueChange={setT} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={band.name} label="what this band is called" />
          <DemoStat value={rate(hz)} label="crests that pass each second" />
          <DemoStat value={`${sci(eV, 2)} eV`} label="energy of one photon" />
          <DemoStat value={`${sci(WIEN / lambda, 2)} K`} label="a body this hot is brightest here" />
        </div>
        <DemoCallout>{band.says} {seen ? `At ${fmt(nm, 0)} nm it looks ${nm > 620 ? 'red' : nm > 590 ? 'orange' : nm > 565 ? 'yellow' : nm > 495 ? 'green' : nm > 450 ? 'blue' : 'violet'}.` : ''}</DemoCallout>
        <Legend>
          <Key colour={tint}>the wave, at the scale of the things below it</Key>
          <Key colour={INK.E}>glow of a body at {T >= 1e5 ? `${sci(T)} K` : `${fmt(T, T < 10 ? 1 : 0)} K`}, for each step along the axis</Key>
          <Key colour={INK.measured}>where you are</Key>
        </Legend>
        <DemoNote>Each centimetre along the coloured band multiplies the wavelength by the same amount. Drag the ring under it. Sizes of things are typical ones, drawn as outlines to one scale. The glow is Planck’s law, with its peak set to full height for every temperature.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
