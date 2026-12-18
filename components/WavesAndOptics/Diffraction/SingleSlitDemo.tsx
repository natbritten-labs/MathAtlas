'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { apertureIntensity, apertureIntensityNear, sinc } from '@/lib/waves/interference';
import { CanvasBox, DEG, INK, Key, Legend, drawAxes, drawCurve, fmt, label, line, makePlot, paintField, useCanvas } from '../shared/kit';

/**
 * A straight wave through one slit. The opening is filled with closely spaced sources and their
 * wavelets are added with the right phase at every point: near the slit for the picture, and far
 * away for the curve, which is compared with sin²β/β². The first dark angle is found from the sum.
 */

const DEPTH = 46; // wavelengths shown to the right of the slit
const HALF = 17;
const NX = 120;
const NY = 88;
const ANGLE = 60 * DEG;

export function SingleSlitDemo() {
  const [a, setA] = useState(4); // slit width in wavelengths

  const slit = useMemo<[number, number][]>(() => [[-a / 2, a / 2]], [a]);
  const picture = useMemo(() => {
    const f = new Float32Array(NX * NY);
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const x = HALF - ((j + 0.5) / NY) * 2 * HALF;
        const y = ((i + 0.5) / NX) * DEPTH;
        // Scaled by distance so the spreading beam stays visible.
        f[j * NX + i] = Math.sqrt((apertureIntensityNear(x, y, 1, slit, 8) * (y + a * a * 0.4)) / (a * a)) * 0.95;
      }
    return f;
  }, [slit, a]);

  const { curve, exact, firstDark } = useMemo(() => {
    const c: [number, number][] = [];
    const e: [number, number][] = [];
    const centre = apertureIntensity(0, 1, slit, 24);
    const n = 720;
    for (let k = 0; k <= n; k++) {
      const th = -ANGLE + (2 * ANGLE * k) / n;
      c.push([th / DEG, apertureIntensity(th, 1, slit, 24) / centre]);
      e.push([th / DEG, sinc(Math.PI * a * Math.sin(th)) ** 2]);
    }
    // First minimum of the Huygens sum, walking out from the middle and then refining.
    let dark = NaN;
    const I = (th: number) => apertureIntensity(th, 1, slit, 24);
    const step = 0.002;
    for (let th = step; th < Math.PI / 2 - step; th += step) {
      if (I(th) <= I(th - step) && I(th) <= I(th + step)) {
        let lo = th - step;
        let hi = th + step;
        for (let it = 0; it < 40; it++) {
          const m1 = lo + (hi - lo) / 3;
          const m2 = hi - (hi - lo) / 3;
          if (I(m1) < I(m2)) hi = m2;
          else lo = m1;
        }
        dark = (lo + hi) / 2;
        break;
      }
    }
    return { curve: c, exact: e, firstDark: dark };
  }, [slit, a]);

  const predicted = a > 1 ? Math.asin(1 / a) : NaN;
  const ref = useCanvas(
    (ctx, width, height) => {
      const ph = height * 0.5;
      const wall = 12;
      paintField(ctx, picture, NX, NY, { x: wall, y: 0, w: width - wall, h: ph }, 1, undefined, 'magnitude');
      const Y = (x: number) => ph / 2 - (x / HALF) * (ph / 2);
      ctx.fillStyle = INK.matter;
      ctx.fillRect(wall - 5, 0, 5, Y(a / 2));
      ctx.fillRect(wall - 5, Y(-a / 2), 5, ph - Y(-a / 2));
      if (Number.isFinite(predicted)) {
        const sx = (width - wall) / DEPTH;
        const sy = ph / 2 / HALF;
        for (const s of [1, -1]) line(ctx, wall, ph / 2, wall + DEPTH * sx, ph / 2 - s * DEPTH * Math.tan(predicted) * sy, INK.exact, 1, [5, 5]);
      }
      label(ctx, 'slit', 18, Y(a / 2) - 10, INK.matter);
      const plot = makePlot(width, height, [-60, 60], [0, 1.05], { left: 40, right: 12, top: ph + 28, bottom: 40 });
      drawAxes(ctx, plot, [-60, -30, 0, 30, 60], [0, 0.5, 1], { xLabel: 'angle', fmtX: (v) => `${v}°` });
      drawCurve(ctx, plot, curve, INK.wave, 3);
      drawCurve(ctx, plot, exact, INK.exact, 1.5, [5, 4]);
      label(ctx, 'brightness far away', plot.left, ph + 14, INK.wave);
    },
    [picture, curve, exact],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[420px] w-full" role="img" aria-label={`A beam spreading from a slit ${fmt(a, 1)} wavelengths wide, and its brightness at each angle`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Slit width" value={a} displayValue={`${fmt(a, 1)} wavelengths`} min={0.4} max={14} step={0.1} onValueChange={setA} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={Number.isFinite(firstDark) && a > 1 ? `${fmt(firstDark / DEG, 2)}°` : 'none'} label="first dark angle, from the wavelets" tone="amber" />
          <DemoStat value={Number.isFinite(predicted) ? `${fmt(predicted / DEG, 2)}°` : 'none'} label="predicted: sin θ = λ/a" tone="teal" />
        </div>
        <DemoCallout>
          {a <= 1 ? (
            <>The slit is no wider than a wavelength, so there is no direction in which the wavelets cancel. The wave spreads into the whole half-plane.</>
          ) : a < 6 ? (
            <>
              At {fmt(predicted / DEG, 1)}° the two edges of the slit differ by a full wavelength, so every wavelet from the top half has a partner in the bottom half that cancels it. Narrow the slit and the beam gets wider.
            </>
          ) : (
            <>A wide slit gives a narrow beam with nearly sharp edges. This is why light seems to travel in straight lines: everyday openings are thousands of wavelengths across.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>sum of wavelets</Key>
          <Key colour={INK.exact} dashed>
            exact: (sin β / β)², β = πa sin θ / λ; and first dark direction
          </Key>
        </Legend>
        <DemoNote>
          Lengths are in wavelengths; the picture shows {DEPTH} wavelengths past the slit, adding 8 sources per wavelength of opening with their exact distances, and brightened with distance. The curve uses 24 per
          wavelength in the far field. Each source radiates equally in every direction, a simplification that matters only for very narrow slits and steep angles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
