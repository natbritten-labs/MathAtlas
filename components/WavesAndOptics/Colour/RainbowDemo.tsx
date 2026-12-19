'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { descartesImpact, dropDeviation, dropPath, rainbowAngle, rainbowAngleByScan, waterIndex } from '@/lib/waves/dispersion';
import { fresnel } from '@/lib/waves/rays';
import { wavelengthColour } from '@/lib/waves/colour';
import { CanvasBox, DEG, INK, clamp, cssPoint, disc, drawAxes, fmt, label, makePlot, polyline, useCanvas } from '../shared/kit';

/**
 * Descartes' rainbow. Parallel sunlight strikes a round drop; each ray's path follows from Snell's law
 * with the measured index of water. The histogram sends 20,000 rays per colour, spread evenly over the
 * face of the drop, and counts where they come out: they pile up near 42° and, after two inner
 * reflections, near 51°, with a dark gap between.
 */

const BOW_NMS = [420, 450, 480, 510, 540, 570, 600, 630, 660];
const RAYS = 20000;
const A0 = 36;
const A1 = 60;
const BINS = 96;

/** Light per bin of angle from the point opposite the Sun, for one colour: both orders. */
function bowHistogram(nm: number): Float64Array {
  const out = new Float64Array(BINS);
  const n = waterIndex(nm);
  for (let j = 0; j < RAYS; j++) {
    const b = Math.sqrt((j + 0.5) / RAYS); // even over the area of the drop's face
    const R = fresnel(Math.asin(b), 1, n);
    for (const k of [1, 2] as const) {
      const D = dropDeviation(b, n, k);
      const angle = (k === 1 ? Math.PI - D : D - Math.PI) / DEG;
      const bin = Math.floor(((angle - A0) / (A1 - A0)) * BINS);
      // Fresnel: let in, reflected k times (the same share at each bounce), let out; both polarisations.
      if (bin >= 0 && bin < BINS) out[bin] += 0.5 * ((1 - R.s) ** 2 * R.s ** k + (1 - R.p) ** 2 * R.p ** k);
    }
  }
  return out;
}

export function RainbowDemo() {
  const [k, setK] = useState<1 | 2>(1);
  const [b, setB] = useState(0.6);
  const [nm, setNm] = useState(600);
  const n = waterIndex(nm);

  const hist = useMemo(() => BOW_NMS.map((w) => ({ nm: w, h: bowHistogram(w) })), []);
  const top = useMemo(() => Math.max(...hist.map(({ h }) => Math.max(...h))), [hist]);
  const deviation = dropDeviation(b, n, k);
  const angle = (k === 1 ? Math.PI - deviation : deviation - Math.PI) / DEG;
  const bow = rainbowAngle(n, k) / DEG;
  const scan = useMemo(() => rainbowAngleByScan(n, k) / DEG, [n, k]);
  const best = descartesImpact(n, k);

  const geo = (width: number) => ({ r: Math.min(82, width * 0.22), cx: width * 0.6, cy: 140 });
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = geo(width);
      const P = ([x, y]: [number, number]): [number, number] => [g.cx + x * g.r, g.cy - y * g.r];
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, 285);
      ctx.clip();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, g.r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = INK.other;
      ctx.stroke();
      // Sunlight enters the top half for the first bow. For the second it enters below, so that the light comes down to the viewer.
      const flip = (pts: [number, number][]) => (k === 2 ? pts.map(([x, y]) => [x, -y] as [number, number]) : pts);
      const colour = wavelengthColour(nm);
      const edge = -g.cx / g.r; // sunlight comes in from the edge of the picture
      for (let j = 1; j < 24; j++) {
        const path = flip(dropPath(j / 24, n, k));
        path[path.length - 1] = [path[path.length - 2][0] + (path[path.length - 1][0] - path[path.length - 2][0]) * 3, path[path.length - 2][1] + (path[path.length - 1][1] - path[path.length - 2][1]) * 3];
        path[0] = [edge, path[0][1]];
        ctx.globalAlpha = 0.28;
        polyline(ctx, path.map(P), colour, 1);
      }
      ctx.globalAlpha = 1;
      const path = flip(dropPath(b, n, k));
      path[path.length - 1] = [path[path.length - 2][0] + (path[path.length - 1][0] - path[path.length - 2][0]) * 3, path[path.length - 2][1] + (path[path.length - 1][1] - path[path.length - 2][1]) * 3];
      path[0] = [edge, path[0][1]];
      polyline(ctx, path.map(P), colour, 3);
      const [hx, hy] = P(path[1]);
      disc(ctx, hx, hy, 6, INK.measured);
      ctx.restore();
      label(ctx, 'sunlight →', 8, k === 1 ? g.cy - g.r - 14 : g.cy + g.r + 18, INK.text);
      label(ctx, 'raindrop', g.cx + g.r * 0.2, g.cy - g.r - 12, INK.other);
      const plot = makePlot(width, height, [A0, A1], [0, 1.02], { left: 16, right: 16, top: 312, bottom: 40 });
      drawAxes(ctx, plot, [40, 45, 50, 55], [], { xLabel: 'angle from the shadow of your head', fmtX: (v) => `${v}°` });
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bw = plot.width / BINS;
      for (const { nm: w, h } of hist) {
        ctx.fillStyle = wavelengthColour(w, 0.42);
        for (let q = 0; q < BINS; q++) {
          const v = Math.sqrt(h[q] / top) * plot.height;
          if (v > 0.5) ctx.fillRect(plot.left + q * bw, plot.top + plot.height - v, bw + 0.4, v);
        }
      }
      ctx.restore();
      if (angle >= A0 && angle <= A1) {
        ctx.strokeStyle = INK.measured;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(plot.x(angle), plot.top);
        ctx.lineTo(plot.x(angle), plot.top + plot.height);
        ctx.stroke();
      }
      label(ctx, 'where the light of nine colours comes out', 16, 300, INK.dim);
      label(ctx, 'dark gap', plot.x(46.6), plot.top + 16, INK.dim, 'center');
    },
    [b, nm, k, hist],
  );
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = geo(e.currentTarget.clientWidth);
    const y = (g.cy - cssPoint(e)[1]) / g.r;
    setB(clamp(k === 2 ? -y : y, 0, 0.995));
  };
  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      if (cssPoint(e)[1] > 285) return null;
      move(e);
      return true;
    },
    onMove: move,
  });

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} {...drag} className="h-[460px] w-full cursor-ns-resize touch-pinch-zoom" role="img" aria-label={`Light entering a raindrop, reflecting ${k === 1 ? 'once' : 'twice'} inside, and leaving at ${fmt(angle, 1)} degrees`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 1, label: 'One inner reflection' },
            { value: 2, label: 'Two inner reflections' },
          ]}
          value={k}
          onValueChange={setK}
          aria-label="Reflections inside the drop"
        />
        <LabeledSlider label="How far off-centre the ray strikes" value={b} displayValue={`${fmt(b, 2)} of the radius`} min={0} max={0.995} step={0.005} onValueChange={setB} />
        <LabeledSlider label="Wavelength" value={nm} displayValue={`${nm} nm, n = ${fmt(n, 4)}`} min={400} max={700} step={5} onValueChange={setNm} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(angle, 1)}°`} label="this ray comes out at" tone="amber" />
          <DemoStat value={`${fmt(scan, 2)}°`} label="edge of the bow, by scanning rays" />
          <DemoStat value={`${fmt(bow, 2)}°`} label="edge of the bow, by calculus" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(b - best) < 0.04 ? (
            <>
              This is Descartes’ ray. Around it the exit angle is almost the same for a whole band of neighbours, so light of this colour piles up at {fmt(bow, 1)}°. Red piles up at {fmt(rainbowAngle(waterIndex(660), k) / DEG, 1)}° and violet
              at {fmt(rainbowAngle(waterIndex(420), k) / DEG, 1)}°, so you see them as separate bands.
            </>
          ) : k === 1 ? (
            <>Move the ray from the middle to the edge of the drop. Its exit angle climbs to about 42°, stops, and comes back down. No light leaves at a larger angle, and the most leaves near the turning point.</>
          ) : (
            <>With two inner reflections the light comes out above 50° and the colours are in the opposite order. This is the second, fainter bow outside the first. Between the two no light arrives at all, so the sky there is darker.</>
          )}
        </DemoCallout>
        <DemoNote>
          Index of water at 20 °C from Daimon and Masumura (2007), via refractiveindex.info. Each colour’s {RAYS.toLocaleString('en-US')} rays fall evenly over the drop’s face; each is weighted by the share of light
          that Fresnel’s equations send along that path. Bars show the square root of the total, so the second bow looks stronger here than in the sky.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
