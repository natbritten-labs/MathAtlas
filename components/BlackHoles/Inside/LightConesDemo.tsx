'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { coneEdges, ingoingRay, outgoingRay, outgoingSlope, properTimeToSingularity } from '@/lib/black-holes/inside';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, fmt, label, line, makePlot, polyline, useCanvas } from '../shared/kit';

/**
 * Light cones in ingoing Eddington–Finkelstein coordinates, which stay regular at the horizon.
 * Outside r = 2M the outgoing edge of each cone points outwards; at the horizon it points straight up;
 * inside it points inwards, so every future direction leads to smaller r.
 */

const R_MAX = 6;
const T0 = 0.6;

export function LightConesDemo() {
  const [r0, setR0] = useState(3);
  const slope = outgoingSlope(r0);
  const inside = r0 < 2;
  const atHorizon = Math.abs(r0 - 2) < 1e-9;
  const longest = inside ? properTimeToSingularity(0, r0) : NaN;
  // EF time at which the outgoing flash reaches r = 0, for an event inside.
  const flashEnd = inside ? outgoingRay(r0, T0, 1e-9) - T0 : NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const margin = { left: 44, right: 14, top: 14, bottom: 40 };
      const pw = width - margin.left - margin.right;
      const ph = height - margin.top - margin.bottom;
      // Equal scales where the canvas allows, so light rays at 45° look like it.
      const tMax = Math.max(2.5, Math.min(9, (R_MAX * ph) / pw));
      const plot = makePlot(width, height, [0, R_MAX], [0, tMax], margin);
      const sx = plot.x(1) - plot.x(0);
      const sy = plot.y(0) - plot.y(1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(plot.x(0), plot.top, plot.x(2) - plot.x(0), ph);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v <= tMax), { xLabel: 'r (M)', yLabel: 't̃ (M)' });
      line(ctx, plot.x(2), plot.top, plot.x(2), plot.top + ph, INK.horizonEdge, 1.4, [5, 4]);
      line(ctx, plot.x(0), plot.top, plot.x(0), plot.top + ph, INK.captured, 3);
      label(ctx, 'horizon', plot.x(2) + 4, plot.top + 10, INK.dim);
      label(ctx, 'singularity', plot.x(0) + 6, plot.top + 10, INK.captured);

      // A lattice of small future cones.
      const size = Math.min(30, pw / 14);
      const cone = (r: number, t: number, s: number, fill: string, edge: string) => {
        const { ingoing, outgoing } = coneEdges(r);
        const x = plot.x(r);
        const y = plot.y(t);
        // Convert each edge direction to pixels before scaling it to length s, so the cone keeps its shape.
        const toPx = ([dr, dt]: [number, number]): [number, number] => {
          const px = dr * sx;
          const py = -dt * sy;
          const n = Math.hypot(px, py) || 1;
          return [x + (px / n) * s, y + (py / n) * s];
        };
        const a = toPx(ingoing);
        const b = toPx(outgoing);
        ctx.save();
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(...a);
        ctx.lineTo(...b);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        line(ctx, x, y, a[0], a[1], edge, 1.2);
        line(ctx, x, y, b[0], b[1], edge, 1.2);
      };
      for (let r = 0.5; r < R_MAX; r += 1) for (let t = 0.9; t < tMax; t += 1.2) cone(r, t, size, INK.grSoft, INK.gr);

      // The chosen event and its two light rays.
      const inRay: [number, number][] = [];
      const outRay: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const r = (R_MAX * i) / 400;
        if (r <= r0) inRay.push([plot.x(r), plot.y(ingoingRay(r0, T0, r))]);
        const t = outgoingRay(r0, T0, r);
        if (Number.isFinite(t) && ((inside && r <= r0) || (!inside && r >= r0))) outRay.push([plot.x(r), plot.y(t)]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, pw, ph);
      ctx.clip();
      if (atHorizon) line(ctx, plot.x(2), plot.y(T0), plot.x(2), plot.top, INK.light, 2.4);
      else polyline(ctx, inside ? outRay.reverse() : outRay, INK.light, 2.4);
      polyline(ctx, inRay, INK.light, 1.8, [6, 4]);
      ctx.restore();
      cone(r0, T0, size * 1.8, 'rgba(251, 191, 36, 0.28)', INK.light);
      disc(ctx, plot.x(r0), plot.y(T0), 5, INK.text);
    },
    [r0],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[340px] w-full sm:h-[400px]"
          role="img"
          aria-label={`Light cones in Eddington–Finkelstein coordinates. At r = ${fmt(r0, 2)} M the outgoing light ray ${inside ? 'moves inwards' : atHorizon ? 'stays at the horizon' : 'moves outwards'}.`}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Where the flash is sent from" value={r0} displayValue={`r = ${fmt(r0, 2)} M`} min={0.2} max={5.5} step={0.01} onValueChange={setR0} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={atHorizon ? 'vertical' : fmt(slope, 3)} label="outgoing slope dt̃/dr" tone="amber" />
          <DemoStat value={inside ? 'inwards' : atHorizon ? 'stays put' : 'outwards'} label="the outgoing flash moves" />
          <DemoStat value={inside ? `${fmt(longest, 3)} M` : '—'} label="longest proper time left" tone="teal" />
        </div>
        <DemoCallout>
          {inside ? (
            <>
              Inside the horizon both edges of the cone point to smaller r. Even the flash aimed outwards moves in, reaching r = 0 after {fmt(flashEnd, 2)} M of t̃. Anything slower than light, with its
              path inside the cone, does too: at most {fmt(longest, 3)} M of its own time remains. Here r behaves like a time, and it only runs one way.
            </>
          ) : atHorizon ? (
            <>
              On the horizon the outgoing edge points straight up: a flash aimed outwards stays at r = 2M forever, neither escaping nor falling in. The horizon is made of these trapped rays.
            </>
          ) : r0 < 3 ? (
            <>The cones lean towards the hole. The outgoing flash still escapes, but it climbs slowly: its slope dt̃/dr is {fmt(slope, 2)}, against 1 far away. Move the event inside the horizon.</>
          ) : (
            <>Far out the cones are nearly symmetric: one flash goes in, one goes out, both at about 45°. Slide the event towards r = 2M and watch the outgoing edge swing up.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>future light cones</Key>
          <Key colour={INK.light}>outgoing flash</Key>
          <Key colour={INK.light} dashed>
            ingoing flash
          </Key>
          <Key colour={INK.captured}>singularity, r = 0</Key>
        </Legend>
        <DemoNote>
          Ingoing Eddington–Finkelstein time t̃ = t + 2M ln|r/2M − 1| keeps the metric regular at r = 2M. Radial light obeys dt̃/dr = −1 going in and (r + 2M)/(r − 2M) going out. In Schwarzschild’s
          own t the cones seem to close up at the horizon; that is a fault of the coordinate, not of spacetime.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
