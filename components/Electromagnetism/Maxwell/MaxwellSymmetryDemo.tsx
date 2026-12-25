'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { C, EPS0, MU0 } from '@/lib/electromagnetism/constants';
import { LIGHT_HISTORY, plateForce, wireForce } from '@/lib/electromagnetism/displacement';
import { mulberry } from '@/lib/electromagnetism/random';
import { DemoCallout, INK, Key, Legend, arrow, clamp, disc, fmt, label, line, sci, useCanvas, useOverlay, written } from '../shared/kit';

/** Two weighings on a bench, one electric and one magnetic, and the speed of light comes out. */

const SIDE = 0.2;
const LENGTH = 0.5;
const G = 9.80665;
/** Each setting of a gap is off by about this fraction, and each reading of the balance by this many kilograms. */
const GAP_ERROR = 0.012;
const BALANCE_ERROR = 0.4e-6;
const LO = 2.7e8;
const HI = 3.3e8;
interface Readings {
  eps: number[];
  mu: number[];
}
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
/** Standard error of a mean, as a fraction of it. */
const spread = (v: number[]) => (v.length < 2 ? 0.03 : Math.sqrt(v.reduce((a, b) => a + (b - mean(v)) ** 2, 0) / (v.length - 1) / v.length) / mean(v));

export function MaxwellSymmetryDemo() {
  const [volts, setVolts] = useState(600);
  const [gap, setGap] = useState(5);
  const [amps, setAmps] = useState(12);
  const [apart, setApart] = useState(10);
  const random = useRef(mulberry(1861));
  const normal = () => Math.sqrt(-2 * Math.log(1 - random.current())) * Math.cos(2 * Math.PI * random.current());
  /** One weighing: the force there really is, seen through a gap and a balance that are both a little off. */
  const weighPlates = () => {
    const f = plateForce(EPS0, SIDE, (gap / 1000) * (1 + GAP_ERROR * normal()), volts) + BALANCE_ERROR * G * normal();
    return (2 * (gap / 1000) ** 2 * f) / (SIDE * SIDE * volts * volts);
  };
  const weighWires = () => {
    const f = wireForce(MU0, LENGTH, (apart / 1000) * (1 + GAP_ERROR * normal()), amps) + BALANCE_ERROR * G * normal();
    return (f * 2 * Math.PI * (apart / 1000)) / (amps * amps * LENGTH);
  };
  const [log, setLog] = useState<Readings>(() => ({ eps: [weighPlates()], mu: [weighWires()] }));
  const take = (which: 'eps' | 'mu', n: number) => setLog((old) => ({ ...old, [which]: [...old[which], ...Array.from({ length: n }, which === 'eps' ? weighPlates : weighWires)] }));
  const [box, w, h] = useOverlay();
  const eps = mean(log.eps);
  const mu = mean(log.mu);
  const c = 1 / Math.sqrt(eps * mu);
  const err = 0.5 * Math.hypot(spread(log.eps), spread(log.mu));
  const f1 = plateForce(EPS0, SIDE, gap / 1000, volts);
  const f2 = wireForce(MU0, LENGTH, apart / 1000, amps);

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const ph = h * 0.5;
      const mid = w / 2;
      const k = Math.min(1, w / 640);
      const balance = (cx: number, grams: number) => {
        // A pan balance whose beam tips a little with the pull.
        const y = 34;
        const arm = 74 * k + 18;
        const tip = clamp(grams * 0.05, 0, 0.12);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - arm * Math.cos(tip), y - arm * Math.sin(tip));
        ctx.lineTo(cx + arm * Math.cos(tip), y + arm * Math.sin(tip));
        ctx.stroke();
        disc(ctx, cx, y, 5, '#cbd5e1');
        return { load: [cx + arm * Math.cos(tip), y + arm * Math.sin(tip)] as const, pan: [cx - arm * Math.cos(tip), y - arm * Math.sin(tip)] as const };
      };
      const weigh = (cx: number, kg: number) => {
        const b = balance(cx, kg * 1000);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(b.pan[0], b.pan[1]);
        ctx.lineTo(b.pan[0] - 18, b.pan[1] + 48);
        ctx.lineTo(b.pan[0] + 18, b.pan[1] + 48);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = INK.measured;
        const s = 7 + 5 * clamp(Math.log10(kg * 1e6), 0, 4);
        ctx.fillRect(b.pan[0] - s / 2, b.pan[1] + 48 - s, s, s);
        label(ctx, `${written(kg * 1e6)} mg`, b.pan[0], b.pan[1] + 64, INK.measured, 'center');
        return b.load;
      };
      // Plates.
      const a = weigh(mid * 0.5, f1 / G);
      const wide = 58 * k + 16;
      const top = ph - 66;
      const d = 6 + gap * 2.2;
      line(ctx, a[0], a[1], a[0], top, '#cbd5e1', 1.4);
      ctx.fillStyle = INK.pos;
      ctx.fillRect(a[0] - wide / 2, top, wide, 6);
      ctx.fillStyle = INK.neg;
      ctx.fillRect(a[0] - wide / 2, top + 6 + d, wide, 6);
      for (let i = 0; i < 5; i++) arrow(ctx, a[0] - wide / 2 + (wide * (i + 0.5)) / 5, top + 7, a[0] - wide / 2 + (wide * (i + 0.5)) / 5, top + 5 + d, INK.E, 1.6);
      label(ctx, 'two charged plates pull', mid * 0.5, ph - 8, INK.dim, 'center');
      // Wires, seen end on: opposite currents push apart, like currents pull together.
      const b = weigh(mid * 1.5, f2 / G);
      const e = 12 + apart * 1.5;
      line(ctx, b[0], b[1], b[0], top + 4, '#cbd5e1', 1.4);
      for (const y of [top + 4, top + 4 + e]) {
        disc(ctx, b[0], y, 7, INK.current);
        disc(ctx, b[0], y, 2.4, '#0a0a1a');
        ctx.strokeStyle = INK.Bsoft;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(b[0], y, 15, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, 'two currents pull', mid * 1.5, ph - 8, INK.dim, 'center');
      line(ctx, mid, 14, mid, ph - 14, INK.grid, 1);
      line(ctx, 0, ph, w, ph, INK.axis, 1);

      // The answer, on a scale of speeds.
      const [x0, x1] = [26, w - 26];
      const X = (v: number) => x0 + ((v - LO) / (HI - LO)) * (x1 - x0);
      const y = h - 36;
      line(ctx, x0, y, x1, y, INK.axis, 1.4);
      for (let v = 2.7; v < 3.301; v += 0.1) {
        line(ctx, X(v * 1e8), y - 4, X(v * 1e8), y + 4, INK.axis, 1.4);
        label(ctx, fmt(v * 100, 0), X(v * 1e8), y + 14, INK.dim, 'center');
      }
      label(ctx, 'thousand kilometres a second', w / 2, y + 29, INK.dim, 'center');
      line(ctx, X(C), ph + 12, X(C), y, INK.exact, 1.5, [5, 5]);
      const rows = LIGHT_HISTORY.length + 1;
      const step = (y - ph - 26) / rows;
      LIGHT_HISTORY.forEach((p, i) => {
        const yy = ph + 24 + i * step;
        const x = X(p.value);
        disc(ctx, x, yy, 5, p.light ? '#fde68a' : INK.power);
        ctx.font = '12px ui-sans-serif, system-ui';
        const right = x + 11 + ctx.measureText(`${p.who}, ${p.year}`).width < w - 6;
        label(ctx, `${p.who}, ${p.year}`, x + (right ? 11 : -11), yy, p.light ? '#fde68a' : INK.power, right ? 'left' : 'right');
      });
      const yy = ph + 24 + LIGHT_HISTORY.length * step;
      const x = X(clamp(c, LO, HI));
      line(ctx, X(clamp(c * (1 - 2 * err), LO, HI)), yy, X(clamp(c * (1 + 2 * err), LO, HI)), yy, INK.measured, 3);
      disc(ctx, x, yy, 6, INK.measured);
      label(ctx, 'your bench', x, yy + 15, INK.measured, 'center');
    },
    [w, h, f1, f2, gap, apart, c, err],
  );
  const off = Math.abs(c / C - 1);
  const pairs = Math.min(log.eps.length, log.mu.length);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[430px] w-full overflow-hidden sm:h-[460px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Two balances, and a scale of speeds. The bench gives ${fmt(c / 1e6, 1)} thousand kilometres a second. Light goes at ${fmt(C / 1e6, 1)}.`} />
      </div>
      <DemoControls>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="space-y-3">
            <LabeledSlider label="Voltage between the plates" value={volts} displayValue={`${volts} V`} min={100} max={1500} step={50} onValueChange={setVolts} />
            <LabeledSlider label="Gap between the plates" value={gap} displayValue={`${gap} mm`} min={2} max={15} step={1} onValueChange={setGap} />
            <ActionButton primary onClick={() => take('eps', 10)}>Weigh the plates ten times</ActionButton>
          </div>
          <div className="space-y-3">
            <LabeledSlider label="Current in each wire" value={amps} displayValue={`${amps} A`} min={1} max={30} step={1} onValueChange={setAmps} />
            <LabeledSlider label="Distance between the wires" value={apart} displayValue={`${apart} mm`} min={4} max={30} step={1} onValueChange={setApart} />
            <ActionButton primary onClick={() => take('mu', 10)}>Weigh the wires ten times</ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={`${sci(eps, 3)} F/m`} label={<>ε<sub>0</sub> from {log.eps.length} {log.eps.length === 1 ? 'weighing' : 'weighings'}</>} />
          <DemoStat value={`${sci(mu, 3)} N/A²`} label={<>μ<sub>0</sub> from {log.mu.length} {log.mu.length === 1 ? 'weighing' : 'weighings'}</>} />
          <DemoStat value={`${fmt(c / 1e6, 1)} thousand km/s`} label={<>1/√(ε<sub>0</sub>μ<sub>0</sub>)</>} />
        </div>
        <DemoCallout>
          {pairs < 5 ? (
            <>{pairs === 1 ? 'With one rough weighing of at least one of them' : 'After only a few weighings'}, the number is already {fmt(c / 1e6, 0)} thousand kilometres a second. Nothing on this bench has anything to do with light. Take more readings.</>
          ) : (
            <>Your bench says {fmt(c / 1e6, 1)} thousand kilometres a second, {off < 0.0005 ? 'within a twentieth of a per cent' : `within ${fmt(100 * off, 1)}%`} of the speed of light. The plates know about ε₀ and the wires about μ₀. Neither has heard of light.</>
          )}{' '}
          {f1 / G < 2e-5 || f2 / G < 2e-5 ? 'One of the pulls is very small, so the balance cannot read it well.' : ''}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => setLog({ eps: [weighPlates()], mu: [weighWires()] })}>Start again</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.measured} dot>weights that balance each pull; your answer, with its likely error</Key>
          <Key colour="#fde68a" dot>speed of light, measured with light</Key>
          <Key colour={INK.power} dot>speed found from electricity alone</Key>
          <Key colour={INK.exact} dashed>speed of light today</Key>
        </Legend>
        <DemoNote>
          Plates 20 cm square and wires 50 cm long. Each weighing sets the gap afresh, off by about 1%, and reads the balance to about 0.4 mg; averaging beats both down. Voltages and currents like these are for a laboratory and not for the kitchen table. Weber and Kohlrausch got their number by measuring one charge in two ways, which comes to the same thing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
