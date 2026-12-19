'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { arrow } from '@/components/Mechanics/shared/canvas';
import { CanvasBox, INK, Key, Legend, clamp, cssPoint, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * Waves of the same frequency add like arrows. Each source contributes an arrow of length 1 turned by
 * its phase; placed tip to tail, they give the combined wave, and the square of its length is the
 * brightness. Moving along the screen changes the path difference and so the angle between arrows.
 */

const RANGE = 2.5;

function resultant(N: number, delta: number): { tips: [number, number][]; re: number; im: number } {
  const tips: [number, number][] = [[0, 0]];
  let re = 0;
  let im = 0;
  for (let k = 0; k < N; k++) {
    re += Math.cos(2 * Math.PI * delta * k);
    im += Math.sin(2 * Math.PI * delta * k);
    tips.push([re, im]);
  }
  return { tips, re, im };
}

export function PhasorsDemo() {
  const [delta, setDelta] = useState(0.18);
  const [N, setN] = useState(2);
  const top = useRef(190);

  const sum = resultant(N, delta);
  const length = Math.hypot(sum.re, sum.im);
  const brightness = (length * length) / (N * N);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let j = 0; j <= 1000; j++) {
      const x = -RANGE + (2 * RANGE * j) / 1000;
      const r = resultant(N, x);
      pts.push([x, (r.re * r.re + r.im * r.im) / (N * N)]);
    }
    return pts;
  }, [N]);

  const plotFor = (width: number, height: number) => makePlot(width, height, [-RANGE, RANGE], [0, 1.08], { left: 40, right: 14, top: top.current + 26, bottom: 40 });
  const ref = useCanvas(
    (ctx, width, height) => {
      // Arrows, kept inside the top panel whatever N is.
      let x0 = 0;
      let x1 = 0;
      let y0 = 0;
      let y1 = 0;
      for (const [x, y] of sum.tips) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      const panel = top.current;
      const u = Math.min(62, (width - 60) / Math.max(1, x1 - x0), (panel - 50) / Math.max(1, y1 - y0));
      const ox = width / 2 - ((x0 + x1) / 2) * u;
      const oy = panel / 2 + 12 + ((y0 + y1) / 2) * u;
      for (let k = 0; k < N; k++) {
        const [ax, ay] = sum.tips[k];
        const [bx, by] = sum.tips[k + 1];
        arrow(ctx, ox + ax * u, oy - ay * u, (bx - ax) * u, -(by - ay) * u, k % 2 ? INK.other : INK.wave, 2.5);
      }
      if (length > 0.03) arrow(ctx, ox, oy, sum.re * u, -sum.im * u, INK.measured, 3.5);
      else disc(ctx, ox, oy, 4, INK.measured);
      label(ctx, 'arrows tip to tail, and their sum', 10, 14, INK.dim);
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2], [0, 0.5, 1], { xLabel: 'path difference (wavelengths)' });
      drawCurve(ctx, plot, curve, INK.measured, 2);
      line(ctx, plot.x(delta), plot.top, plot.x(delta), plot.top + plot.height, INK.exact, 1.5, [4, 4]);
      disc(ctx, plot.x(delta), plot.y(brightness), 6, INK.measured);
      label(ctx, 'brightness ÷ brightest (drag)', plot.left, plot.top - 12, INK.measured);
    },
    [delta, N, curve],
  );
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    setDelta(clamp(plot.xInv(cssPoint(e)[0]), -RANGE, RANGE));
  };
  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      if (cssPoint(e)[1] < top.current) return null;
      move(e);
      return true;
    },
    onMove: move,
  });

  const near = Math.abs(delta - Math.round(delta));
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} {...drag} className="h-[400px] w-full cursor-ew-resize touch-pinch-zoom" role="img" aria-label={`${N} unit arrows added tip to tail; the sum has length ${fmt(length, 2)}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Path difference between neighbours" value={delta} displayValue={`${fmt(delta, 2)} λ`} min={-RANGE} max={RANGE} step={0.01} onValueChange={setDelta} />
        <LabeledSlider label="Number of sources" value={N} min={2} max={12} step={1} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(((((delta % 1) + 1) % 1) * 360), 0)}°`} label="angle between arrows" />
          <DemoStat value={fmt(length, 2)} label="length of the sum" tone="amber" />
          <DemoStat value={`${fmt(100 * brightness, 0)}%`} label="brightness (length squared)" tone="amber" />
        </div>
        <DemoCallout>
          {near < 0.03 ? (
            <>A whole number of wavelengths of path difference: every arrow points the same way, and the sum is {N} long. Brightness goes as the square, {N * N} times that of one source.</>
          ) : length < 0.12 * N && brightness < 0.015 ? (
            <>The arrows close up and the sum is almost nothing: light added to light gives darkness here. The energy has not vanished; it has gone to the bright places.</>
          ) : N === 2 ? (
            <>With two sources, brightness follows cos² of half the angle between the arrows. Move to half a wavelength and they point opposite ways.</>
          ) : (
            <>
              With {N} sources the arrows curl round unless the path difference is very near a whole number, so the bright peaks are narrow, with {N - 2} small bump{N > 3 ? 's' : ''} between them. That is how a diffraction grating
              separates colours.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>one source each (alternating colours)</Key>
          <Key colour={INK.measured}>their sum, and its square</Key>
        </Legend>
        <DemoNote>
          Each source has the same strength, and neighbours differ by the same path. Over one cycle the whole figure turns round once; only its shape matters for brightness, so it is drawn standing still.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
