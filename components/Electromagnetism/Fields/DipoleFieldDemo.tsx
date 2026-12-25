'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { falloff, field, potential, type Charge } from '@/lib/electromagnetism/charges';
import { DEG, DemoCallout, Grips, INK, Key, Legend, arrow, clamp, disc, drawAxes, drawCharge, drawCurve, fmt, label, line, makePlot, paintGrid, sci, signed, superscript, useCanvas, useOverlay, written } from '../shared/kit';

/** How quickly the field of a cluster of charges fades with distance, and why it depends on what cancels. */

const nC = 1e-9;
type Preset = 'one' | 'two' | 'four' | 'six' | 'own';
const ring = (n: number): Charge[] => Array.from({ length: n }, (_, i) => ({ x: 0.02 * Math.cos((2 * Math.PI * i) / n + 0.3), y: 0.02 * Math.sin((2 * Math.PI * i) / n + 0.3), q: (i % 2 ? -1 : 1) * nC }));
const PRESETS: Record<Exclude<Preset, 'own'>, Charge[]> = { one: [{ x: 0, y: 0, q: nC }], two: ring(2), four: ring(4), six: ring(6) };
const NAMES = ['a single charge', 'a dipole', 'a quadrupole', 'an octupole'];
const [R0, R1] = [0.03, 30];
/** Where you stand in the first picture, as a part of its radius; and the radius of the lens over the cluster, m. */
const YOU = 0.78;
const LENS = 0.035;

export function DipoleFieldDemo() {
  const [preset, setPreset] = useState<Preset>('two');
  const [charges, setCharges] = useState(PRESETS.two);
  const [logR, setLogR] = useState(-0.4);
  const [angle, setAngle] = useState(40);
  const [box, w, h] = useOverlay();
  const stacked = w < 640;
  const land = { w: stacked ? w : w * 0.47, h: stacked ? h * 0.47 : h };
  const pic = { x: land.w * 0.57, y: land.h * 0.45, r: Math.min(land.w * 0.41, land.h * 0.42) };
  // The cluster is kept in sight under a lens while the picture itself zooms out with the walk.
  const lens = { r: stacked ? 58 : 74, x: stacked ? 66 : 84, y: land.h - (stacked ? 66 : 84) };
  const s = lens.r / LENS;
  const r = 10 ** logR;
  const zoom = (pic.r * YOU) / r;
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
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, land.w, land.h);
      ctx.clip();
      // Rose and blue where the potential is positive and negative, against the largest at the same distance.
      const far = Math.hypot(land.w, land.h);
      const rings = Array.from({ length: 40 }, (_, i) => {
        const d = ((i + 0.5) / 40) * (far / zoom);
        return Math.max(1e-300, ...Array.from({ length: 48 }, (_, k) => Math.abs(potential(charges, d * Math.cos((k * Math.PI) / 24), d * Math.sin((k * Math.PI) / 24), 1e-9))));
      });
      const nx = Math.ceil(land.w / 5);
      const ny = Math.ceil(land.h / 5);
      paintGrid(ctx, nx, ny, { x: 0, y: 0, w: land.w, h: land.h }, (k, c) => {
        const x = (((k % nx) + 0.5) / nx) * land.w - pic.x;
        const y = pic.y - ((Math.floor(k / nx) + 0.5) / ny) * land.h;
        const at = (Math.hypot(x, y) / far) * 40 - 0.5;
        const i = clamp(Math.floor(at), 0, 38);
        const f = clamp(at - i, 0, 1);
        signed(potential(charges, x / zoom, y / zoom, 1e-9) / (rings[i] ** (1 - f) * rings[i + 1] ** f), c, 0.55);
      });
      const gap = stacked ? 27 : 34;
      ctx.globalAlpha = 0.75;
      for (let y = (pic.y % gap) + gap / 2 - gap; y < land.h + gap; y += gap)
        for (let x = (pic.x % gap) + gap / 2 - gap; x < land.w + gap; x += gap) {
          const [ex, ey] = field(charges, (x - pic.x) / zoom, (pic.y - y) / zoom, 1e-9);
          const e = Math.hypot(ex, ey);
          const l = gap * 0.3;
          if (e > 0) arrow(ctx, x - (l * ex) / e, y + (l * ey) / e, x + (l * ex) / e, y - (l * ey) / e, INK.E, 1.3);
        }
      ctx.globalAlpha = 1;
      const [yx, yy] = [pic.x + pic.r * YOU * Math.cos(th), pic.y - pic.r * YOU * Math.sin(th)];
      line(ctx, pic.x, pic.y, yx, yy, INK.measured, 1.6, [5, 5]);
      // The lens, joined to the spot that it enlarges.
      const spot = Math.max(3, LENS * zoom);
      const lean = Math.atan2(lens.y - pic.y, lens.x - pic.x);
      for (const e of [-1, 1]) {
        const [a, b] = [Math.cos(lean + (e * Math.PI) / 2), Math.sin(lean + (e * Math.PI) / 2)];
        line(ctx, pic.x + spot * a, pic.y + spot * b, lens.x + lens.r * a, lens.y + lens.r * b, INK.axis, 1);
      }
      for (const [x, y, q, fill] of [[pic.x, pic.y, spot, false], [lens.x, lens.y, lens.r, true]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, q, 0, 2 * Math.PI);
        ctx.fillStyle = INK.background;
        if (fill) ctx.fill();
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      charges.forEach((c) => drawCharge(ctx, lens.x + c.x * s, lens.y - c.y * s, 9, c.q));
      disc(ctx, yx, yy, 8, INK.measured);
      const span = (0.84 * land.w) / zoom;
      const unit = 10 ** Math.floor(Math.log10(span / 3));
      const bar = [5, 2, 1].map((k) => k * unit).find((v) => v <= span / 3) ?? unit;
      const [bx, by] = [land.w - 14, land.h - 16];
      line(ctx, bx - bar * zoom, by, bx, by, INK.force, 2.5);
      label(ctx, bar < 1 ? `${Math.round(bar * 1000) / 10} cm` : `${bar} m`, bx - bar * zoom - 6, by, INK.force, 'right');
      ctx.restore();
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
  const steady = Math.abs(slope + Math.round(-slope)) < 0.12 && order >= 0 && order < 4 && Math.abs(falloff(charges, th, 3 * r) - slope) < 0.15;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[720px] w-full overflow-hidden sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`At ${fmt(r, 2)} metres the field is ${written(E)} volts per metre and falls as the distance to the power ${fmt(slope, 1)}`} />
        <Grips
          grips={[
            { x: pic.x + pic.r * YOU * Math.cos(th), y: pic.y - pic.r * YOU * Math.sin(th), name: 'You, on a circle round the cluster', value: `${angle} degrees`, ring: false },
            ...charges.map((c, i) => ({ x: lens.x + c.x * s, y: lens.y - c.y * s, name: `Charge ${i + 1}, ${c.q > 0 ? 'positive' : 'negative'}`, ring: false, size: 34 })),
          ]}
          step={4}
          onMove={(g, x, y) => {
            if (g === 0) {
              if (Math.hypot(x - pic.x, y - pic.y) > 6) setAngle((Math.round(Math.atan2(pic.y - y, x - pic.x) / DEG) + 360) % 360);
              return;
            }
            const i = g - 1;
            const nx = (x - lens.x) / s;
            const ny = (lens.y - y) / s;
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
              From here it acts as {NAMES[order]}: twice as far, 1/{2 ** (order + 2)} of the field. {order === 1 ? 'The charges cancel, but not from exactly the same place.' : order === 2 ? 'The charges cancel, and so does the first correction to the cancelling.' : 'The charges cancel, and so do the first two corrections to the cancelling.'}
              {order > 0 && preset === 'two' ? ' From any distance the picture has the same two halves.' : order > 1 && preset !== 'own' ? ` From any distance the picture has the same ${preset} sectors.` : ''}
              {preset === 'four' || preset === 'six' ? ' Nudge one charge and walk out again: the balance is easily spoiled.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>direction of the field; its strength along your path</Key>
          <Key colour={INK.pos}>potential above zero</Key>
          <Key colour={INK.neg}>and below, each against the largest at that distance</Key>
          <Key colour={INK.exact} dashed>powers −2, −3, −4 and −5 through your position; the matching one is bright</Key>
          <Key colour={INK.measured} dot>you</Key>
        </Legend>
        <DemoNote>Every charge is 1 nC. The first picture zooms out as you walk, and a lens keeps the cluster in sight, 7 cm across. Drag yourself round it, or drag a charge under the lens. Both axes of the chart are logarithmic, so a power law is a straight line and its power is the slope.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
