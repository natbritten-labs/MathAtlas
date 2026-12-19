'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { equalStepsTransmission, throughPolarisers } from '@/lib/waves/polarisation';
import { CanvasBox, DEG, INK, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * Two crossed polarisers stop all light. Put a third between them and light comes back. In the second
 * mode many polarisers turn the light through 90° in equal steps, and almost all of it survives.
 */

type Mode = 'three' | 'many';

export function ThreePolarisersDemo() {
  const [mode, setMode] = useState<Mode>('three');
  const [inserted, setInserted] = useState<'out' | 'in'>('out');
  const [middle, setMiddle] = useState(45);
  const [count, setCount] = useState(6);

  const angles = mode === 'three' ? (inserted === 'in' ? [0, middle, 90] : [0, 90]) : Array.from({ length: count }, (_, i) => (90 * i) / (count - 1));
  const after = angles.map((_, i) => throughPolarisers(angles.slice(0, i + 1).map((a) => a * DEG)));
  const final = after[after.length - 1];

  const ref = useCanvas(
    (ctx, width, height) => {
      const cy = 92;
      const n = angles.length;
      const left = 34;
      const right = width - 44;
      const xs = angles.map((_, i) => left + ((right - left) * (i + 0.5)) / n);
      const r = Math.min(40, ((right - left) / n) * 0.42);
      // The beam, as bright as the light that is left.
      const beam = (x0: number, x1: number, I: number) => {
        ctx.fillStyle = `rgba(232, 121, 249, ${Math.sqrt(I) * 0.95})`;
        ctx.fillRect(x0, cy - 8, x1 - x0, 16);
      };
      beam(0, xs[0], 1);
      for (let i = 0; i < n; i++) beam(xs[i], i + 1 < n ? xs[i + 1] : width, after[i]);
      angles.forEach((a, i) => {
        const x = xs[i];
        ctx.fillStyle = 'rgba(30, 41, 59, 0.82)';
        ctx.beginPath();
        ctx.ellipse(x, cy, r, r * 1.25, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = INK.matter;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const ux = Math.sin(a * DEG);
        const uy = -Math.cos(a * DEG);
        ctx.save();
        ctx.clip();
        for (let k = -3; k <= 3; k++) {
          const ox = x - uy * k * r * 0.3;
          const oy = cy + ux * k * r * 0.3;
          line(ctx, ox - ux * r * 1.4, oy - uy * r * 1.4, ox + ux * r * 1.4, oy + uy * r * 1.4, k === 0 ? INK.measured : 'rgba(148,163,184,0.4)', k === 0 ? 2.5 : 1);
        }
        ctx.restore();
        if (n <= 7) label(ctx, `${fmt(a, 0)}°`, x, cy - r * 1.25 - 12, INK.measured, 'center');
        if (n <= 6) label(ctx, `${fmt(after[i] * 100, after[i] < 0.2 && after[i] > 1e-9 ? 1 : 0)}%`, x, cy + r * 1.25 + 14, INK.wave, 'center');
      });
      label(ctx, 'unpolarised light in: 100%', 8, 14, INK.wave);
      if (mode === 'three') {
        const plot = makePlot(width, height, [0, 90], [0, 0.15], { left: 48, right: 16, top: 208, bottom: 40 });
        drawAxes(ctx, plot, [0, 30, 45, 60, 90], [0, 0.05, 0.1, 0.15], { xLabel: 'angle of the middle polariser', fmtX: (v) => `${v}°`, fmtY: (v) => `${Math.round(v * 100)}%` });
        const pts: [number, number][] = [];
        for (let a = 0; a <= 90; a++) pts.push([a, throughPolarisers([0, a * DEG, 90 * DEG])]);
        drawCurve(ctx, plot, pts, INK.wave, 2.5);
        if (inserted === 'in') disc(ctx, plot.x(middle), plot.y(final), 6, INK.measured);
        label(ctx, 'light through all three', plot.left, 194, INK.wave);
      } else {
        const plot = makePlot(width, height, [2, 40], [0, 0.52], { left: 48, right: 16, top: 208, bottom: 40 });
        drawAxes(ctx, plot, [2, 10, 20, 30, 40], [0, 0.25, 0.5], { xLabel: 'number of polarisers', fmtY: (v) => `${Math.round(v * 100)}%` });
        for (let k = 2; k <= 40; k++) disc(ctx, plot.x(k), plot.y(equalStepsTransmission(k)), 2.5, INK.exact);
        disc(ctx, plot.x(count), plot.y(final), 6, INK.measured);
        label(ctx, 'light through the whole stack', plot.left, 194, INK.exact);
      }
    },
    [mode, inserted, middle, count],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[400px] w-full" role="img" aria-label={`A beam through ${angles.length} polarisers; ${fmt(final * 100, 1)} per cent comes out`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'three', label: 'Two or three' },
            { value: 'many', label: 'A whole stack' },
          ]}
          value={mode}
          onValueChange={setMode}
          aria-label="How many polarisers"
        />
        {mode === 'three' ? (
          <>
            <OptionGroup
              options={[
                { value: 'out', label: 'Middle one out' },
                { value: 'in', label: 'Middle one in' },
              ]}
              value={inserted}
              onValueChange={setInserted}
              aria-label="Whether the middle polariser is in the beam"
            />
            <LabeledSlider label="Angle of the middle polariser" value={middle} displayValue={`${middle}°`} min={0} max={90} step={1} disabled={inserted === 'out'} onValueChange={setMiddle} />
          </>
        ) : (
          <LabeledSlider label="Polarisers, turned in equal steps from 0° to 90°" value={count} min={2} max={40} step={1} onValueChange={setCount} />
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(final * 100, 2)}%`} label="of the light comes out" tone="amber" />
          <DemoStat value={mode === 'three' ? (inserted === 'in' ? `${fmt(12.5 * Math.sin(2 * middle * DEG) ** 2, 2)}%` : '0%') : `${fmt(equalStepsTransmission(count) * 100, 2)}%`} label={mode === 'three' ? '⅛ sin² 2θ' : '½ cos^{2(N−1)}(90°/(N − 1))'} tone="teal" />
        </div>
        <DemoCallout>
          {mode === 'many' && count === 2 ? (
            <>With only two polarisers, the single step is the full 90°, and nothing gets through. Add more and the steps get smaller.</>
          ) : mode === 'many' && count <= 4 ? (
            <>
              The steps are still big, {fmt(90 / (count - 1), 0)}° each, and each one loses a good share of the light: {fmt(final * 100, 1)}% gets through, out of the 50% that passes the first. Add more polarisers and the steps get
              smaller.
            </>
          ) : mode === 'many' ? (
            <>
              Each small turn loses only a little, about the square of the step, and with more steps the total loss shrinks. With {count} polarisers {fmt(final * 100, 1)}% gets through, out of the 50% that passes the first. A stack
              of filters, each of which can only remove light, has turned its direction by 90°.
            </>
          ) : inserted === 'out' ? (
            <>The first passes half the light and leaves it vertical. The second, at 90°, stops it all. Now put another polariser between them. It can only absorb. What will happen?</>
          ) : final < 0.0005 ? (
            <>Lined up with one of the others, the middle polariser changes nothing, and it stays dark.</>
          ) : (
            <>
              Adding a filter has let light through. After the middle one, the light no longer vibrates at 0°; it vibrates at {middle}°, so it has a part along 90° again. The most gets through at 45°, one eighth of the light that came in.
            </>
          )}
        </DemoCallout>
        <DemoNote>Ideal polarisers, lit by unpolarised light. Each stage is a product of Jones matrices; the closed forms are printed beside for comparison. The percentages under the filters show the light left after each.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
