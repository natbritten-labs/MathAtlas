'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { gratingAngle } from '@/lib/waves/interference';
import { wavelengthColour } from '@/lib/waves/colour';
import { CanvasBox, DEG, INK, clamp, disc, fmt, label, line, useCanvas } from '../shared/kit';

/**
 * A compact disc as a reflection grating: white light comes down on evenly spaced tracks, and each
 * colour leaves at the angles where neighbouring tracks are a whole number of wavelengths out of
 * step, d(sin θₘ − sin θᵢ) = mλ. Spacings are the published track pitches.
 */

type Disc = 'cd' | 'dvd' | 'bluray' | 'own';
const PITCH: Record<Exclude<Disc, 'own'>, { label: string; nm: number; laser: number }> = {
  cd: { label: 'CD', nm: 1600, laser: 780 },
  dvd: { label: 'DVD', nm: 740, laser: 650 },
  bluray: { label: 'Blu-ray', nm: 320, laser: 405 },
};

const NMS = Array.from({ length: 76 }, (_, i) => 400 + 4 * i);

export function DiscGratingDemo() {
  const [kind, setKind] = useState<Disc>('cd');
  const [own, setOwn] = useState(1000);
  const [incidence, setIncidence] = useState(0);
  const d = kind === 'own' ? own : PITCH[kind].nm;
  const ti = incidence * DEG;

  const orders: { m: number; from: number; to: number }[] = [];
  const highest = Math.ceil((2 * d) / NMS[0]); // |sin θₘ − sin θᵢ| cannot pass 2
  for (let m = -highest; m <= highest; m++) {
    if (m === 0) continue;
    const angles = NMS.map((nm) => gratingAngle(m, nm, d, ti)).filter(Number.isFinite);
    if (angles.length > 1) orders.push({ m, from: Math.min(...angles), to: Math.max(...angles) });
  }
  const violet = gratingAngle(1, 420, d, ti);
  const red = gratingAngle(1, 650, d, ti);
  // With light coming in at a slant, the first order on the near side is easier to see.
  const violetBack = gratingAngle(-1, 420, d, ti);
  const redBack = gratingAngle(-1, 650, d, ti);

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height - 44;
      const R = Math.min(width / 2 - 14, cy - 14);
      const P = (th: number, r: number): [number, number] => [cx + r * Math.sin(th), cy - r * Math.cos(th)];
      for (const a of [-90, -60, -30, 0, 30, 60, 90]) {
        const [x, y] = P(a * DEG, R);
        line(ctx, cx, cy, x, y, INK.grid, 1, [3, 4]);
      }
      // Coloured rays for every order, weakest orders fainter.
      for (const o of orders) {
        // One fan per order, filled with a gradient that turns with the angle, so there are no seams.
        const fan = ctx.createConicGradient(o.from - Math.PI / 2, cx, cy);
        for (const nm of NMS) {
          const th = gratingAngle(o.m, nm, d, ti);
          if (Number.isFinite(th)) fan.addColorStop(clamp((th - o.from) / (2 * Math.PI), 0, 1), wavelengthColour(nm));
        }
        ctx.globalAlpha = 0.9 / Math.abs(o.m);
        ctx.fillStyle = fan;
        ctx.beginPath();
        ctx.arc(cx, cy, R, o.from - Math.PI / 2, o.to - Math.PI / 2);
        ctx.arc(cx, cy, 10, o.to - Math.PI / 2, o.from - Math.PI / 2, true);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const [ix, iy] = P(-ti, R);
      line(ctx, ix, iy, cx, cy, '#ffffff', 4);
      label(ctx, 'white light in', ix + (ti > 0.2 ? 4 : 8), iy + 12, '#ffffff', 'left');
      if (ti > 0.02) {
        const [mx, my] = P(ti, R);
        line(ctx, cx, cy, mx, my, 'rgba(255,255,255,0.7)', 2);
      }
      for (const o of orders) {
        const [x, y] = P((o.from + o.to) / 2, R * 0.72);
        if (Math.abs(o.m) <= 3) label(ctx, `m = ${o.m < 0 ? '−' : ''}${Math.abs(o.m)}`, x, y, INK.text, 'center');
      }
      // The tracks, drawn to a common scale so the discs can be compared.
      const px = (d / 1600) * 34;
      for (let x = cx % px; x < width; x += px) {
        ctx.fillStyle = INK.matter;
        ctx.fillRect(x - px * 0.3, cy + 4, px * 0.6, 7);
      }
      line(ctx, 0, cy + 12, width, cy + 12, INK.matter, 3);
      disc(ctx, cx, cy, 3, '#ffffff');
      label(ctx, `tracks ${fmt(d / 1000, 2)} µm apart (magnified)`, 8, height - 12, INK.dim);
    },
    [d, incidence],
  );

  const deg = (v: number) => (Number.isFinite(v) ? `${fmt(v / DEG, 1)}°` : 'none');
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[270px] w-full sm:h-[360px]" role="img" aria-label={`White light split into ${orders.length} rainbows by tracks ${fmt(d / 1000, 2)} micrometres apart`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[...(Object.keys(PITCH) as (keyof typeof PITCH)[]).map((k) => ({ value: k as Disc, label: PITCH[k].label })), { value: 'own' as Disc, label: 'Choose the spacing' }]}
          value={kind}
          onValueChange={setKind}
          aria-label="Which disc"
        />
        {kind === 'own' && <LabeledSlider label="Spacing of the lines" value={own} displayValue={`${fmt(own / 1000, 2)} µm`} min={250} max={4000} step={10} onValueChange={setOwn} />}
        <LabeledSlider label="Slant of the incoming light" value={incidence} displayValue={`${incidence}°`} min={0} max={80} step={1} onValueChange={setIncidence} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={deg(Number.isFinite(violet) ? violet : violetBack)} label="violet, 420 nm, first order" />
          <DemoStat value={deg(Number.isFinite(red) ? red : redBack)} label="red, 650 nm, first order" />
          <DemoStat value={orders.length} label="rainbows, on both sides" tone="amber" />
        </div>
        <DemoCallout>
          {orders.length === 0 ? (
            <>
              These tracks are closer together than any visible wavelength, so with light coming straight down no colour has a direction in which neighbouring tracks agree. Slant the light and a violet and blue band appears. A Blu-ray disc does
              look much plainer than a CD.
            </>
          ) : kind === 'bluray' ? (
            <>Only with slanted light does a Blu-ray disc show colour, and then only the short wavelengths, thrown back towards the light.</>
          ) : (
            <>
              Each colour leaves where neighbouring tracks differ by a whole number of wavelengths. Red needs a bigger path difference than violet, so it is thrown wider: the opposite order to a prism. Closer tracks spread the colours further,
              so a DVD shows fewer, wider rainbows than a CD.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Track pitches: CD 1.6 µm, DVD 0.74 µm, Blu-ray 0.32 µm, the values in the disc standards. They shrank as players moved to shorter wavelengths: {Object.values(PITCH).map((p) => `${p.laser} nm for ${p.label}`).join(', ')}. The finest spot a lens can focus is
          about a wavelength across, so a shorter wavelength can read finer tracks. Brightness of the orders is schematic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
