'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { airmass, rayleighDepth, skyRadiance, sunTransmission } from '@/lib/waves/dispersion';
import { SUN_KELVIN, VISIBLE_NM, cie, fitGamut, planck, reflectedColour, rgbString, xyzToLinearRgb, gammaEncode } from '@/lib/waves/colour';
import { CanvasBox, DEG, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas } from '../shared/kit';

/**
 * The sky's colour from first principles: sunlight scattered once by air molecules, with Rayleigh's
 * λ⁻⁴ strength, added over the visible wavelengths and turned into a screen colour at every point
 * of the view. The Sun's own colour is what is left after the scattering along its path.
 */

const W = 90;
const H = 45;

/** Colour-matching weights under sunlight, normalised so that plain sunlight is D65 white. */
const WEIGHTS = (() => {
  const raw = VISIBLE_NM.map((nm) => {
    const [x, y, z] = cie(nm);
    const s = planck(nm, SUN_KELVIN);
    return [x * s, y * s, z * s];
  });
  const total = raw.reduce((a, r) => [a[0] + r[0], a[1] + r[1], a[2] + r[2]], [0, 0, 0]);
  const white = [0.95047, 1, 1.08883];
  return raw.map((r) => r.map((v, c) => (v / total[c]) * white[c]));
})();

function skyXyz(zs: number, zv: number, cosTheta: number): [number, number, number] {
  let X = 0;
  let Y = 0;
  let Z = 0;
  for (let i = 0; i < VISIBLE_NM.length; i += 2) {
    const L = skyRadiance(VISIBLE_NM[i], zs, zv, cosTheta);
    X += L * WEIGHTS[i][0];
    Y += L * WEIGHTS[i][1];
    Z += L * WEIGHTS[i][2];
  }
  return [2 * X, 2 * Y, 2 * Z];
}

export function SkyDemo() {
  const [alt, setAlt] = useState(50);
  const zs = (90 - alt) * DEG;

  const view = useMemo(() => {
    const rgb: [number, number, number][] = [];
    const lum: number[] = [];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = (90 * (1 - (j + 0.5) / H)) * DEG;
        const az = (-90 + (180 * (i + 0.5)) / W) * DEG;
        const cosT = Math.sin(a) * Math.sin(alt * DEG) + Math.cos(a) * Math.cos(alt * DEG) * Math.cos(az);
        const xyz = skyXyz(zs, Math.PI / 2 - a, cosT);
        rgb.push(xyzToLinearRgb(xyz));
        lum.push(xyz[1]);
      }
    // Expose the picture for the sky, as a camera or an eye would.
    const sorted = [...lum].sort((a, b) => a - b);
    const gain = 0.62 / (sorted[Math.floor(sorted.length * 0.8)] || 1);
    return { rgb, gain };
  }, [alt, zs]);

  const sun = useMemo(() => {
    const c = reflectedColour((nm) => sunTransmission(nm, zs));
    const top = Math.max(...fitGamut(c, Infinity), 1e-9);
    return rgbString(fitGamut([c[0] / top, c[1] / top, c[2] / top]));
  }, [zs]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const ph = height * 0.55;
      const img = new ImageData(W, H);
      view.rgb.forEach((c, q) => {
        const f = fitGamut([c[0] * view.gain, c[1] * view.gain, c[2] * view.gain]);
        img.data[4 * q] = 255 * gammaEncode(f[0]);
        img.data[4 * q + 1] = 255 * gammaEncode(f[1]);
        img.data[4 * q + 2] = 255 * gammaEncode(f[2]);
        img.data[4 * q + 3] = 255;
      });
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      off.getContext('2d')?.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, width, ph);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, ph);
      ctx.clip();
      disc(ctx, width / 2, ph * (1 - alt / 90), 11, sun);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#05070c';
      ctx.fillRect(0, ph - 2, width, 6);
      label(ctx, 'straight up', 8, 12, '#ffffff');
      label(ctx, 'horizon', 8, ph - 12, '#ffffff');
      const plot = makePlot(width, height, [400, 700], [0, 1], { left: 44, right: 14, top: ph + 30, bottom: 40 });
      drawAxes(ctx, plot, [400, 500, 600, 700], [0, 0.5, 1], { xLabel: 'wavelength (nm)', fmtY: (v) => `${Math.round(v * 100)}%` });
      const direct: [number, number][] = [];
      const lost: [number, number][] = [];
      for (let nm = 400; nm <= 700; nm += 3) {
        const t = sunTransmission(nm, zs);
        direct.push([nm, t]);
        lost.push([nm, 1 - t]);
      }
      drawCurve(ctx, plot, direct, INK.measured, 2.5);
      drawCurve(ctx, plot, lost, INK.other, 2.5);
      label(ctx, 'what happens to sunlight on its way to you', plot.left, ph + 17, INK.dim);
    },
    [view, alt, sun],
  );

  const ratio = rayleighDepth(450) / rayleighDepth(650);
  const m = airmass(zs);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[420px] w-full" role="img" aria-label={`The computed colour of a clear sky with the Sun ${alt} degrees above the horizon`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Height of the Sun above the horizon" value={alt} displayValue={`${fmt(alt, 1)}°`} min={0} max={90} step={0.5} onValueChange={setAlt} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setAlt(65)}>Midday</ActionButton>
          <ActionButton onClick={() => setAlt(12)}>Late afternoon</ActionButton>
          <ActionButton onClick={() => setAlt(0.5)}>Sunset</ActionButton>
          <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden className="inline-block h-6 w-6 rounded-full border" style={{ background: sun }} /> colour of the Sun
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(m, m < 10 ? 2 : 0)}×`} label="air crossed, compared with straight up" />
          <DemoStat value={`${fmt(100 * sunTransmission(450, zs), sunTransmission(450, zs) < 0.01 ? 4 : 0)}%`} label="blue light (450 nm) that gets through" tone="cyan" />
          <DemoStat value={`${fmt(100 * sunTransmission(650, zs), 0)}%`} label="red light (650 nm) that gets through" tone="rose" />
          <DemoStat value={`${fmt(ratio, 1)}×`} label="blue scattered more than red" tone="teal" />
        </div>
        <DemoCallout>
          {alt < 4 ? (
            <>
              The light now crosses {fmt(m, 0)} times as much air as at noon overhead. Almost all the blue has been scattered out of the beam along the way, over somebody else’s head, and what reaches you directly is {alt < 2 ? 'orange and red' : 'orange'}.
            </>
          ) : alt < 20 ? (
            <>As the Sun sinks its light crosses more air and loses more blue, so it yellows. Near the horizon the sky is paler, because there you look through so much air that even red has been scattered.</>
          ) : (
            <>
              Look away from the Sun and the only light you get is light that air has scattered. Molecules scatter 450 nm light {fmt(ratio, 1)} times as strongly as 650 nm light, so the sky is blue.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>reaches you straight from the Sun</Key>
          <Key colour={INK.other}>scattered out of the beam</Key>
        </Legend>
        <DemoNote>
          Single scattering by clean, dry air: optical depth from the fit of Hansen and Travis (1974), path through the air from Kasten and Young (1989), the Sun as a {SUN_KELVIN.toLocaleString('en-US')} K black body, no dust, clouds or ozone, and
          exposure set automatically. Real skies near sunset also need ozone, which keeps the sky overhead blue at dusk, and light scattered more than once, which this leaves out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
