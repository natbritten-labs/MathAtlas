'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { falloff, field, type Charge } from '@/lib/electromagnetism/charges';
import { DEG, DemoCallout, Grips, INK, Key, Legend, clamp, disc, drawAxes, drawCharge, drawCurve, fmt, label, line, makePlot, sci, superscript, useCanvas, useOverlay } from '../shared/kit';

/** How quickly the field of a cluster of charges fades with distance, and why it depends on what cancels. */

const nC = 1e-9;
type Preset = 'one' | 'two' | 'four' | 'six' | 'own';
const ring = (n: number): Charge[] => Array.from({ length: n }, (_, i) => ({ x: 0.02 * Math.cos((2 * Math.PI * i) / n + 0.3), y: 0.02 * Math.sin((2 * Math.PI * i) / n + 0.3), q: (i % 2 ? -1 : 1) * nC }));
const PRESETS: Record<Exclude<Preset, 'own'>, Charge[]> = { one: [{ x: 0, y: 0, q: nC }], two: ring(2), four: ring(4), six: ring(6) };
const NAMES = ['a single charge', 'a dipole', 'a quadrupole', 'an octupole'];
const [R0, R1] = [0.03, 30];

export function DipoleFieldDemo() {
  const [preset, setPreset] = useState<Preset>('two');
  const [charges, setCharges] = useState(PRESETS.two);
  const [logR, setLogR] = useState(-0.4);
  const [angle, setAngle] = useState(40);
  const [box, w, h] = useOverlay();
  const stacked = w < 640;
  const pic = stacked ? { x: w / 2, y: h * 0.23, r: Math.min(w * 0.4, h * 0.2) } : { x: w * 0.23, y: h / 2, r: Math.min(w * 0.2, h * 0.42) };
  // The first picture is 7 cm across; the walk goes on far outside it.
  const s = pic.r / 0.035;
  const r = 10 ** logR;
  const th = angle * DEG;
  const E = Math.hypot(...field(charges, r * Math.cos(th), r * Math.sin(th), 1e-9));
  const slope = falloff(charges, th, r);
  const curve = useMemo(
    () =>
      Array.from({ length: 140 }, (_, i) => {
        const l = Math.log10(R0) + (i / 139) * Math.log10(R1 / R0);
        return [l, Math.log10(Math.max(1e-12, Math.hypot(...field(charges, 10 ** l * Math.cos(th), 10 ** l * Math.sin(th), 1e-9))))] as [number, number];
      }),
    [charges, th],
  );
  const chart = (cw: number, ch: number) => makePlot(stacked ? cw : cw * 0.54, stacked ? ch * 0.53 : ch, [Math.log10(R0), Math.log10(R1)], [-9, 5], { left: 54, right: 14, top: 30, bottom: 42 });

  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pic.x, pic.y, pic.r, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([5, 5]);
      line(ctx, pic.x, pic.y, pic.x + pic.r * Math.cos(th), pic.y - pic.r * Math.sin(th), INK.measured, 1.5, [5, 5]);
      ctx.setLineDash([]);
      charges.forEach((c) => drawCharge(ctx, pic.x + c.x * s, pic.y - c.y * s, 11, c.q));
      line(ctx, pic.x - s * 0.01, pic.y + pic.r + 12, pic.x + s * 0.01, pic.y + pic.r + 12, INK.dim, 2);
      label(ctx, '2 cm', pic.x + s * 0.01 + 6, pic.y + pic.r + 12, INK.dim);
      ctx.save();
      ctx.translate(stacked ? 0 : cw * 0.46, stacked ? ch * 0.47 : 0);
      const p = chart(cw, ch);
      drawAxes(ctx, p, [-1, 0, 1], [-8, -4, 0, 4], { xLabel: 'distance walked', fmtX: (v) => ['10 cm', '1 m', '10 m'][v + 1] ?? '', fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`) });
      label(ctx, 'strength of the field (V/m)', p.left, 14, INK.dim);
      const y0 = Math.log10(Math.max(1e-12, E));
      [-2, -3, -4, -5].forEach((k) => {
        const on = Math.abs(slope - k) < 0.12;
        drawCurve(ctx, p, [[logR - 4, y0 - 4 * k], [logR + 4, y0 + 4 * k]], on ? INK.exact : 'rgba(148, 163, 184, 0.4)', on ? 1.6 : 1, [5, 5]);
      });
      drawCurve(ctx, p, curve, INK.E, 2.8);
      disc(ctx, p.x(logR), clamp(p.y(y0), p.top, p.top + p.height), 6, INK.measured);
      ctx.restore();
    },
    [charges, curve, logR, th, w, h],
  );

  const total = charges.reduce((a, c) => a + c.q, 0) / nC;
  const dip = Math.hypot(charges.reduce((a, c) => a + c.q * c.x, 0), charges.reduce((a, c) => a + c.q * c.y, 0)) / nC;
  const order = Math.round(-slope) - 2;
  const steady = Math.abs(slope + Math.round(-slope)) < 0.12 && order >= 0 && order < 4;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[640px] w-full sm:h-[420px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`At ${fmt(r, 2)} metres the field is ${sci(E)} volts per metre and falls as the distance to the power ${fmt(slope, 1)}`} />
        <Grips
          grips={charges.map((c, i) => ({ x: pic.x + c.x * s, y: pic.y - c.y * s, name: `Charge ${i + 1}, ${c.q > 0 ? 'positive' : 'negative'}`, ring: false }))}
          step={3}
          onMove={(i, x, y) => {
            const nx = (x - pic.x) / s;
            const ny = (pic.y - y) / s;
            const k = Math.min(1, 0.03 / Math.max(1e-9, Math.hypot(nx, ny)));
            setPreset('own');
            setCharges(charges.map((c, j) => (j === i ? { ...c, x: nx * k, y: ny * k } : c)));
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Cluster"
          options={[
            { value: 'one', label: 'One' },
            { value: 'two', label: 'Two' },
            { value: 'four', label: 'Four' },
            { value: 'six', label: 'Six' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p !== 'own') setCharges(PRESETS[p]);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="How far you have walked" value={logR} displayValue={r < 1 ? `${fmt(r * 100, r < 0.1 ? 1 : 0)} cm` : `${fmt(r, 1)} m`} min={-1.35} max={1.4} step={0.01} onValueChange={setLogR} />
          <LabeledSlider label="Which way" value={angle} displayValue={`${angle}°`} min={0} max={360} onValueChange={setAngle} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(E, 1)} V/m`} label="field where you stand" />
          <DemoStat value={fmt(slope, 2)} label="power of the distance here" />
          <DemoStat value={`${fmt(total, 0)} nC`} label="total charge" />
          <DemoStat value={`${fmt(dip * 100, 2)} nC·cm`} label="dipole moment" />
        </div>
        <DemoCallout>
          {!steady ? (
            <>In between. Here the power is {fmt(slope, 2)}, and it is still changing as you walk. Go further out and one kind of field wins.</>
          ) : order === 0 ? (
            <>From here it is as good as {NAMES[0]}: twice as far, a quarter of the field.</>
          ) : (
            <>
              From here it acts as {NAMES[order]}: twice as far, 1/{2 ** (order + 2)} of the field. {order === 1 ? 'The charges cancel, but not from exactly the same place.' : 'The charges cancel, and so does the first correction to the cancelling.'}
              {preset === 'four' || preset === 'six' ? ' Nudge one charge and walk out again: the balance is easily spoiled.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>field along your path</Key>
          <Key colour={INK.exact} dashed>powers −2, −3, −4 and −5 through your position; the matching one is bright</Key>
          <Key colour={INK.measured} dot>you</Key>
        </Legend>
        <DemoNote>Every charge is 1 nC. The circle is 7 cm across, and the walk leaves it behind. Both axes of the chart are logarithmic, so a power law is a straight line and its power is the slope.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
