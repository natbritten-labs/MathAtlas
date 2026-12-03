'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type RealBarrier, champagneBubble, iceNucleus, logWaitInDrop, oneSecondTemperature, steamBubble } from '@/lib/thermo/nucleation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { durationText, lengthText } from '../Brownian/shared';
import { useDrag } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { PHASE, heading, upright } from './shared';

/** Real barriers: how far water can be cooled below freezing or heated above boiling, and why champagne needs dirt. */

type Case = 'freeze' | 'boil' | 'fizz';
const CASES: { value: Case; label: string }[] = [
  { value: 'freeze', label: 'Water below 0 °C' },
  { value: 'boil', label: 'Water above 100 °C' },
  { value: 'fizz', label: 'Champagne' },
];
const DROPS = [1e-6, 10e-6, 20e-6, 100e-6, 1e-3, 10e-3];
const RANGE: Record<'freeze' | 'boil', [number, number]> = { freeze: [-60, -10], boil: [270, 330] };
const MARGIN = { left: 54, right: 14, top: 26, bottom: 38 };
const Y: [number, number] = [-12, 21];
const YEAR = Math.log10(365.25 * 86400);

/** A wait given as a power of ten of seconds, in words. */
function waitText(log: number): string {
  if (log === Infinity) return 'for ever';
  if (log > YEAR + 10) return `10^{${Math.round(log - YEAR)}} years`;
  if (log < -12) return 'no time at all';
  return durationText(10 ** log);
}

export function RealPanel() {
  const [which, setWhich] = useState<Case>('freeze');
  const [drop, setDrop] = useState(2);
  const [freeze, setFreeze] = useState(-30);
  const [boil, setBoil] = useState(290);
  const [gamma, setGamma] = useState(26);
  const [bars, setBars] = useState(6);
  const size = DROPS[drop];
  const side = which === 'boil' ? 'boil' : 'freeze';
  const nucleus = useMemo<(c: number) => RealBarrier>(() => (side === 'freeze' ? (c) => iceNucleus(c, gamma / 1000) : steamBubble), [side, gamma]);
  const celsius = side === 'freeze' ? freeze : boil;
  const here = which === 'fizz' ? champagneBubble(bars * 1e5) : nucleus(celsius);
  const wait = which === 'fizz' ? Infinity : logWaitInDrop(here, size);
  const [lo, hi] = RANGE[side];
  const second = useMemo(() => oneSecondTemperature(nucleus, size, side === 'freeze' ? -100 : 101, side === 'freeze' ? -1 : 373), [nucleus, size, side]);

  const curve = useMemo(
    () => Array.from({ length: 241 }, (_, i): [number, number] => {
      const c = lo + ((hi - lo) * i) / 240;
      return [c, clamp(logWaitInDrop(nucleus(c), size), -60, 60)];
    }),
    [nucleus, size, lo, hi],
  );
  const plotFor = (w: number, h: number) => makePlot(w, h, [lo, hi], Y, MARGIN);
  const ref = useCanvas(
    (ctx, w, h) => {
      if (which === 'fizz') {
        drawGlass(ctx, w, h, here);
        return;
      }
      const plot = plotFor(w, h);
      const ticks = side === 'freeze' ? [-60, -50, -40, -30, -20, -10] : [270, 280, 290, 300, 310, 320, 330];
      drawAxes(ctx, plot, ticks, [-10, -5, 0, 5, 10, 15, 20], { xLabel: 'temperature (°C)', yLabel: 'mean wait (s)', fmtX: (v) => (v < 0 ? `−${-v}` : String(v)), fmtY: power });
      heading(ctx, plot, 'drag the temperature');
      for (const [log, name] of [[0, 'a second'], [Math.log10(86400), 'a day'], [YEAR + 10.14, 'age of the universe']] as [number, string][]) {
        drawCurve(ctx, plot, [[lo, log], [hi, log]], INK.muted, 1, [3, 4]);
        label(ctx, name, side === 'freeze' ? plot.left + 6 : plot.left + plot.width - 6, plot.y(log) - 9, INK.dim, side === 'freeze' ? 'left' : 'right');
      }
      drawCurve(ctx, plot, curve, side === 'freeze' ? PHASE.solid : PHASE.gas, 2.5);
      upright(ctx, plot, celsius, INK.accentSoft, [], 2);
      if (second !== null) upright(ctx, plot, second, INK.exact);
      disc(ctx, plot.x(celsius), plot.y(clamp(wait, Y[0], Y[1])), 7, INK.accent);
    },
    [which, curve, celsius, wait, second, side, here.radius],
  );
  const drag = useDrag((x) => {
    const el = ref.current;
    if (!el || which === 'fizz') return;
    const c = clamp(Math.round(plotFor(el.clientWidth, el.clientHeight).xInv(x) * 2) / 2, lo, hi);
    if (side === 'freeze') setFreeze(c);
    else setBoil(c);
  });

  return (
    <div>
      <div className="border-b p-3">
        <OptionGroup options={CASES} value={which} onValueChange={(v) => setWhich(v as Case)} aria-label="Which case" />
      </div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className={`h-[320px] w-full ${which === 'fizz' ? '' : 'cursor-ew-resize touch-none'}`} role="img" aria-label={which === 'fizz' ? 'A glass of champagne with bubbles rising from a fibre.' : 'Mean wait for the first nucleus against temperature, on a logarithmic scale.'} {...drag} />
      </div>
      <DemoControls>
        {which === 'fizz' ? (
          <LabeledSlider label="Pressure of carbon dioxide the wine would balance" value={bars} displayValue={`${fixed(bars, 1)} bar`} min={1.5} max={8} step={0.1} onValueChange={setBars} tone="purple" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Temperature (or drag on the chart)" value={celsius} displayValue={`${fixed(celsius, 1)} °C`} min={lo} max={hi} step={0.5} onValueChange={side === 'freeze' ? setFreeze : setBoil} tone="rose" />
            <LabeledSlider label="Size of the pure drop" value={drop} displayValue={`${lengthText(size)} across`} min={0} max={DROPS.length - 1} onValueChange={setDrop} tone="blue" />
            {side === 'freeze' && <LabeledSlider label="Cost of a surface between ice and water" value={gamma} displayValue={`${fixed(gamma, 1)} mJ/m²`} min={23} max={33} step={0.1} onValueChange={setGamma} tone="orange" />}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(here.radius) ? `${sig(here.radius * 1e9, 3)} nm` : '—'} label="critical radius" tone="teal" />
          <DemoStat value={Number.isFinite(here.barrier) ? `${here.barrier > 1e5 ? sig(here.barrier, 2) : fixed(here.barrier, 1)} kT` : '—'} label="barrier in the pure liquid" tone="teal" />
          <DemoStat value={which === 'fizz' ? 'for ever' : waitText(wait)} label={which === 'fizz' ? 'wait for a bubble in the pure wine' : 'mean wait for the first nucleus in this drop'} />
          <DemoStat value={which === 'fizz' ? '—' : second === null ? '—' : second < -60 ? 'below −60 °C' : `${fixed(second, 1)} °C`} label={which === 'fizz' ? 'no temperature would do' : 'where this drop would last a second'} tone="rose" />
        </div>
        <DemoCallout>
          {which === 'fizz'
            ? 'A bubble of nothing has to be opened against the surface tension of the wine, and the barrier is of the order of a million kT: in a perfectly clean glass champagne would lie flat. It sparkles because cellulose fibres, shed by a cloth or fallen from the air, hold pockets of gas already larger than the critical radius.'
            : which === 'freeze'
              ? 'The water in a fine, clean drop can be cooled to about −40 °C before it freezes, and clouds are full of drops far below zero. A bucket of water freezes near zero because somewhere in it there is a speck. Now move the surface cost by a tenth and see how far the curve goes.'
              : 'Clean water in a smooth cup in a microwave oven can pass 100 °C by many degrees, and then boil over all at once when it is touched. The limit for perfectly pure water is near 300 °C by this reckoning; drops floating in hot oil have been taken well above 250 °C.'}
        </DemoCallout>
        {which !== 'fizz' && (
          <Legend>
            <Key colour={side === 'freeze' ? PHASE.solid : PHASE.gas}>mean wait for one nucleus, calculated</Key>
            <Key colour={INK.exact} dashed>
              one second
            </Key>
          </Legend>
        )}
        <DemoNote>
          Classical nucleation theory in SI units, not a measurement. For ice: latent heat 333.55 kJ/kg with the extra heat capacity of water (2 kJ per kg and kelvin) taken off, and 10<sup>41</sup> attempts per
          cubic metre per second; the surface cost cannot be measured directly below zero and is usually put at 25 to 33 mJ/m², so 26 was chosen here to agree with the −40 °C. For steam: measured surface tension and vapour pressure,
          one atmosphere outside. For champagne: 47 mN/m at 10 °C. A number in an exponent that is off by a little puts the rate off by a lot; the temperature where it happens moves far less.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

/** A glass, a fibre in it, and bubbles rising in a line. */
function drawGlass(ctx: CanvasRenderingContext2D, w: number, h: number, b: RealBarrier): void {
  const cx = w * 0.32;
  const wide = Math.min(62, w * 0.16);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
  ctx.beginPath();
  ctx.moveTo(cx - wide, 70);
  ctx.lineTo(cx - wide * 0.7, h - 60);
  ctx.quadraticCurveTo(cx, h - 20, cx + wide * 0.7, h - 60);
  ctx.lineTo(cx + wide, 70);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - wide * 1.05, 30);
  ctx.lineTo(cx - wide * 0.7, h - 60);
  ctx.quadraticCurveTo(cx, h - 20, cx + wide * 0.7, h - 60);
  ctx.lineTo(cx + wide * 1.05, 30);
  ctx.stroke();
  // The fibre, and the bubbles growing as they climb.
  ctx.strokeStyle = INK.work;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 8, h - 58);
  ctx.lineTo(cx + 6, h - 72);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    ctx.strokeStyle = PHASE.gas;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx + 5 + 3 * Math.sin(i * 1.7), h - 80 - u * u * (h - 165), 1.5 + 4 * u, 0, 2 * Math.PI);
    ctx.stroke();
  }
  label(ctx, 'a fibre', cx + 16, h - 64, INK.work);
  const x = w * 0.74;
  const y = h * 0.45;
  const r = Math.min(64, w * 0.15);
  ctx.strokeStyle = PHASE.gas;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  disc(ctx, x, y, 2, INK.text);
  ctx.strokeStyle = INK.exact;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + r, y);
  ctx.stroke();
  label(ctx, `${sig(b.radius * 1e9, 3)} nm`, x + r / 2, y - 10, INK.exact, 'center');
  label(ctx, 'smallest bubble that grows', x, y + r + 18, INK.text, 'center');
  label(ctx, `pushed by ${fixed(0.094 / b.radius / 1e5, 1)} bar from within`, x, y + r + 38, INK.pressure, 'center');
}
