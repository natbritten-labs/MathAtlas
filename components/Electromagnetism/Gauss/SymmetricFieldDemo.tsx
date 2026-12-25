'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Handles } from '@/components/QuantumMechanics/shared/Handles';
import { fieldOfProfile, type Shape } from '@/lib/electromagnetism/profile';
import { DemoCallout, Grips, INK, Key, Legend, above, arrow, clamp, disc, drawArea, drawAxes, drawCurve, fmt, label, line, panel, sci, tick, ticks, useCanvas, useOverlay, written } from '../shared/kit';

/** Shape a cloud of charge with your fingers; Gauss's law gives the field at every distance. */

/** The charge fills 10 cm; the picture reaches 20 cm. Densities in nC per litre, which is µC/m³. */
const R = 0.1;
const REACH = 0.2;
const RHO = 1e-6;
const SAMPLES = 200;
type Preset = 'even' | 'core' | 'shell' | 'atom' | 'own';
const PRESETS: Record<Exclude<Preset, 'own'>, number[]> = { even: [2, 2, 2, 2, 2, 2], core: [3, 2.2, 1.2, 0.5, 0.1, 0], shell: [0, 0, 0, 0.4, 3, 3], atom: [3, 1.1, -0.3, -0.6, -0.5, 0] };
const NAMES: Record<Shape, string> = { ball: 'ball', cylinder: 'long rod', slab: 'wide slab' };
const OUTSIDE: Record<Shape, string> = { ball: '1/r²', cylinder: '1/r', slab: 'a constant' };

export function SymmetricFieldDemo() {
  const [shape, setShape] = useState<Shape>('ball');
  const [preset, setPreset] = useState<Preset>('even');
  const [rho, setRho] = useState(PRESETS.even);
  const [r, setR] = useState(0.075);
  const [box, w, h] = useOverlay();
  const out = useMemo(() => fieldOfProfile(shape, rho.map((v) => v * RHO), R, REACH, SAMPLES), [shape, rho]);
  const i = Math.round((r / REACH) * SAMPLES);
  const E = out.E[i];
  const top = Math.max(50, ...out.E.map(Math.abs)) * 1.12;
  const stacked = w < 640;
  const pic = stacked ? { x: 0, y: 0, w, h: h * 0.38 } : { x: 0, y: 0, w: w * 0.46, h };
  const half = stacked ? { x: 0, w } : { x: w * 0.46, w: w * 0.54 };
  const upper = panel(w, h, { x: half.x, w: half.w, y: stacked ? h * 0.38 : 0, h: stacked ? h * 0.29 : h * 0.46 }, [0, 20], [-3.4, 3.4], { left: 52, right: 14, top: 30, bottom: 22 });
  const lower = panel(w, h, { x: half.x, w: half.w, y: stacked ? h * 0.67 : h * 0.46, h: stacked ? h * 0.33 : h * 0.54 }, [0, 20], [out.E.some((e) => e < -0.02 * top) ? -top : -0.12 * top, top], { left: 52, right: 14, top: 30, bottom: 42 });
  const s = Math.min(pic.w, pic.h) / 2 / (REACH * 1.02);
  const [cx, cy] = [pic.x + pic.w / 2, pic.y + pic.h / 2];
  const density = (x: number) => {
    const t = (x / R) * (rho.length - 1);
    if (t >= rho.length - 1) return x > R ? 0 : rho[rho.length - 1];
    const k = Math.floor(t);
    return rho[k] + (t - k) * (rho[k + 1] - rho[k]);
  };

  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(pic.x, pic.y, pic.w, pic.h);
      ctx.clip();
      const colour = (v: number) => (v >= 0 ? `rgba(251, 113, 133, ${(0.72 * Math.min(1, v / 3)).toFixed(3)})` : `rgba(56, 189, 248, ${(0.72 * Math.min(1, -v / 3)).toFixed(3)})`);
      if (shape === 'slab') {
        const g = ctx.createLinearGradient(cx - R * s, 0, cx + R * s, 0);
        for (let k = 0; k <= 40; k++) g.addColorStop(k / 40, colour(density(Math.abs(k / 20 - 1) * R)));
        ctx.fillStyle = g;
        ctx.fillRect(cx - R * s, pic.y, 2 * R * s, pic.h);
        line(ctx, cx - r * s, pic.y, cx - r * s, pic.y + pic.h, INK.power, 2.5, [8, 5]);
        line(ctx, cx + r * s, pic.y, cx + r * s, pic.y + pic.h, INK.power, 2.5, [8, 5]);
      } else {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * s);
        for (let k = 0; k <= 30; k++) g.addColorStop(k / 30, colour(density((k / 30) * R)));
        disc(ctx, cx, cy, R * s, g as unknown as string);
        ctx.strokeStyle = INK.power;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, r * s), 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Arrows of the field at a few distances, the same size all the way round.
      for (const d of [0.02, 0.045, 0.07, 0.095, 0.12, 0.15, 0.18]) {
        const e = out.E[Math.round((d / REACH) * SAMPLES)];
        const l = clamp((e / top) * 34, -34, 34);
        if (Math.abs(l) < 1) continue;
        if (shape === 'slab') {
          for (let y = pic.y + 24; y < pic.h; y += 48) for (const side of [-1, 1]) arrow(ctx, cx + side * d * s, y, cx + side * (d * s + l), y, INK.E, 2);
        } else {
          const n = Math.max(4, Math.round((2 * Math.PI * d * s) / 46));
          for (let k = 0; k < n; k++) {
            const a = (2 * Math.PI * (k + 0.5)) / n;
            arrow(ctx, cx + d * s * Math.cos(a), cy + d * s * Math.sin(a), cx + (d * s + l) * Math.cos(a), cy + (d * s + l) * Math.sin(a), INK.E, 2);
          }
        }
      }
      ctx.restore();

      drawAxes(ctx, upper, [0, 5, 10, 15, 20], [-3, 0, 3], { fmtX: () => '', fmtY: tick });
      above(ctx, upper, 'charge density (nC per litre); drag the grips');
      const profile = Array.from({ length: 101 }, (_, k) => [(k / 100) * 10, density((k / 100) * R * 0.99999)] as [number, number]);
      drawArea(ctx, upper, profile.map(([x, y]) => [x, Math.max(0, y)] as [number, number]), 0, INK.posSoft);
      drawArea(ctx, upper, profile.map(([x, y]) => [x, Math.min(0, y)] as [number, number]), 0, INK.negSoft);
      drawCurve(ctx, upper, [...profile, [10, 0], [20, 0]], INK.exact, 2);

      drawAxes(ctx, lower, [0, 5, 10, 15, 20], ticks(-top, top, 6).filter((v) => lower.y(v) <= lower.top + lower.height + 1), { xLabel: shape === 'slab' ? 'distance from the middle (cm)' : 'distance from the centre (cm)', fmtX: tick, fmtY: tick });
      above(ctx, lower, 'field (V/m)');
      drawCurve(ctx, lower, out.r.map((x, k) => [x * 100, out.E[k]] as [number, number]), INK.E, 2.8);
      for (const p of [upper, lower]) line(ctx, p.x(r * 100), p.top, p.x(r * 100), p.top + p.height, INK.power, 2, [8, 5]);
      disc(ctx, lower.x(r * 100), lower.y(E), 5.5, INK.measured);
      if (Math.abs(E) < 0.004 * top) label(ctx, 'no field here', Math.min(cw - 80, lower.x(r * 100) + 8), lower.y(0) - 14, INK.measured);
      void ch;
    },
    [rho, shape, r, w, h, out],
  );

  const Q = out.inside[i];
  const per = shape === 'ball' ? 4 * Math.PI : shape === 'cylinder' ? 2 * Math.PI : 2;
  const unit = shape === 'ball' ? 'nC' : shape === 'cylinder' ? 'nC per metre' : 'nC per m²';
  const all = out.inside[SAMPLES] * per * 1e9;
  const none = out.E.every((e) => Math.abs(e) < 1e-9);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[760px] w-full sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Field of a ${NAMES[shape]} of charge: ${written(E)} volts per metre at ${fmt(r * 100, 1)} centimetres`} />
        {w > 0 && (
          <>
            <Handles
              plot={upper}
              at={rho.map((_, k) => 2 * k)}
              values={rho}
              min={-3}
              max={3}
              step={0.1}
              colour={INK.exact}
              name={(k) => `Density ${2 * k} centimetres out`}
              onChange={(k, v) => {
                setPreset('own');
                setRho(rho.map((x, j) => (j === k ? (Math.abs(v) < 0.08 ? 0 : v) : x)));
              }}
            />
            <Grips grips={[{ x: cx + r * s * (shape === 'slab' ? 1 : Math.SQRT1_2), y: cy - r * s * (shape === 'slab' ? 0 : Math.SQRT1_2), name: 'Size of the imagined surface', value: `${fmt(r * 100, 1)} centimetres`, colour: INK.power }]} onMove={(_, x, y) => setR(clamp((shape === 'slab' ? Math.abs(x - cx) : Math.hypot(x - cx, y - cy)) / s, 0.003, REACH))} />
          </>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Symmetry" options={[{ value: 'ball', label: 'Ball' }, { value: 'cylinder', label: 'Long rod' }, { value: 'slab', label: 'Wide slab' }]} value={shape} onValueChange={setShape} />
          <OptionGroup
            aria-label="Charge density"
            options={[{ value: 'even', label: 'Even' }, { value: 'core', label: 'Dense core' }, { value: 'shell', label: 'Outer layer' }, { value: 'atom', label: 'Plus in minus' }, { value: 'own', label: 'Your own', disabled: preset !== 'own' }]}
            value={preset}
            onValueChange={(p) => {
              setPreset(p);
              if (p !== 'own') setRho(PRESETS[p]);
            }}
          />
        </div>
        <LabeledSlider label="Size of the imagined surface" value={r} displayValue={`${fmt(r * 100, 1)} cm`} min={0.003} max={REACH} step={0.001} onValueChange={setR} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sci(Q * per * 1e9, 1)} label={`charge inside, ${unit}`} />
          <DemoStat value={`${sci(E, 1)} V/m`} label="field on the surface" />
          <DemoStat value={sci(all, 1)} label={`all the charge, ${unit}`} />
        </div>
        <DemoCallout>
          {none ? (
            <>There is no charge anywhere, and no field.</>
          ) : r > R ? (
            Math.abs(all) < 1e-3 * Math.max(...out.inside.map(Math.abs)) * per * 1e9 ? (
              <>The charge adds up to nothing, so out here there is no field, however strong it is inside.</>
            ) : (
              <>
                Outside the charge its arrangement no longer matters, only the total. The field goes as {OUTSIDE[shape]}
                {shape === 'ball' ? ', the same as if all of it sat at the centre' : shape === 'slab' ? ', however far you go, as long as the slab looks endless' : ''}.
              </>
            )
          ) : Math.abs(Q) * per * 1e9 < 1e-3 * Math.max(1e-9, ...out.inside.map((v) => Math.abs(v) * per * 1e9)) ? (
            <>The dashed surface holds no net charge, so there is no field on it, whatever lies further out.</>
          ) : (
            <>Only the charge inside the dashed surface counts here. What lies further out pushes equally from all sides and cancels.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>positive charge</Key>
          <Key colour={INK.neg}>negative charge</Key>
          <Key colour={INK.E}>electric field</Key>
          <Key colour={INK.power} dashed>the imagined closed surface</Key>
        </Legend>
        <DemoNote>A cut through the middle. The charge fills the inner 10 cm. The rod and the slab are taken to go on for ever, {shape === 'ball' ? 'and the ball is a whole ball.' : 'so their charge is given for each metre of length or each square metre of area.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
