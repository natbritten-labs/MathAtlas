'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { axisCrossing, normalize, reflect, type Vec } from '@/lib/waves/rays';
import { CanvasBox, INK, Key, Legend, disc, fmt, label, line, polyline, useCanvas } from '../shared/kit';

/**
 * Parallel light, or light from a point on the axis, reflected by a round mirror and by a parabolic
 * one. Each ray is reflected by the law of reflection at the true surface. A sphere brings the outer
 * rays in short and draws a bright cusped curve; a parabola sends a parallel beam to one point.
 */

const R = 10; // radius of curvature at the vertex, so f = 5

type Shape = 'sphere' | 'parabola';

/** x of the mirror at height y (the hollow faces left, vertex at the origin, centre at −R). */
const surfaceX = (shape: Shape, y: number) => (shape === 'sphere' ? -R + Math.sqrt(R * R - y * y) : -(y * y) / (2 * R));
/** Unit normal on the hollow side. */
const normalAt = (shape: Shape, y: number): Vec => (shape === 'sphere' ? normalize([-R - surfaceX(shape, y), -y]) : normalize([-1, -y / R]));

export function CurvedMirrorDemo() {
  const [shape, setShape] = useState<Shape>('sphere');
  const [half, setHalf] = useState(7);
  const [source, setSource] = useState(31); // distance of the source; above 30 means parallel light
  const parallel = source > 30;

  const rays = useMemo(() => {
    const out: { y: number; hit: Vec; dir: Vec; from: Vec; cross: number }[] = [];
    for (let k = -12; k <= 12; k++) {
      if (k === 0) continue;
      const y = (half * k) / 12;
      const hit: Vec = [surfaceX(shape, y), y];
      const from: Vec = parallel ? [-30, y] : [-source, 0];
      const dir = reflect(normalize([hit[0] - from[0], hit[1] - from[1]]), normalAt(shape, y));
      out.push({ y, hit, dir, from, cross: axisCrossing(hit, dir) });
    }
    return out;
  }, [shape, half, source, parallel]);

  const predicted = parallel ? R / 2 : 1 / (2 / R - 1 / source);
  const inner = -rays.find((r) => r.y > 0)!.cross;
  const outer = -rays[rays.length - 1].cross;

  const ref = useCanvas(
    (ctx, width, height) => {
      const s = Math.min(width / 17, height / 21);
      const ox = width - Math.max(18, width * 0.06);
      const cy = height / 2;
      const X = (x: number) => ox + x * s;
      const Y = (y: number) => cy - y * s;
      line(ctx, 0, cy, width, cy, INK.grid, 1, [4, 4]);
      for (const r of rays) {
        ctx.globalAlpha = 0.75;
        line(ctx, parallel ? 0 : X(r.from[0]), Y(r.from[1]), X(r.hit[0]), Y(r.hit[1]), 'rgba(251, 191, 36, 0.35)', 1);
        // A ray leaving forwards from the far rim of a deep bowl would hit the mirror again: stop it there.
        line(ctx, X(r.hit[0]), Y(r.hit[1]), X(r.hit[0] + r.dir[0] * 150), Y(r.hit[1] + r.dir[1] * 150), INK.measured, 1.3);
        ctx.globalAlpha = 1;
      }
      const m: [number, number][] = [];
      for (let j = -60; j <= 60; j++) m.push([X(surfaceX(shape, (half * j) / 60)), Y((half * j) / 60)]);
      polyline(ctx, m, INK.matter, 5);
      if (predicted > 0 && predicted < 60) {
        disc(ctx, X(-predicted), cy, 5, INK.exact);
        label(ctx, parallel ? 'f = R/2' : 'predicted image', X(-predicted), cy + 18, INK.exact, 'center');
      }
      disc(ctx, X(-R), cy, 3, INK.dim);
      label(ctx, 'centre', X(-R), cy - 12, INK.dim, 'center');
      if (!parallel) {
        disc(ctx, X(-source), cy, 6, INK.drive);
        label(ctx, 'lamp', X(-source), cy - 16, INK.drive, 'center');
      }
    },
    [rays, shape, half, parallel],
  );

  const spread = Math.abs(outer - inner);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[340px] w-full sm:h-[420px]" role="img" aria-label={`Rays reflecting from a ${shape === 'sphere' ? 'round' : 'parabolic'} mirror`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'sphere', label: 'Round mirror' },
            { value: 'parabola', label: 'Parabolic mirror' },
          ]}
          value={shape}
          onValueChange={setShape}
          aria-label="Shape of the mirror"
        />
        <LabeledSlider label="Half-width of the mirror (R = 10)" value={half} displayValue={fmt(half, 1)} min={1} max={8.5} step={0.1} onValueChange={setHalf} />
        <LabeledSlider label="Distance of the lamp" value={source} displayValue={parallel ? 'very far (parallel light)' : fmt(source, 1)} min={6} max={31} step={0.5} onValueChange={setSource} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(inner, 2)} label="inner rays cross at" tone="amber" />
          <DemoStat value={fmt(outer, 2)} label="outer rays cross at" tone="amber" />
          <DemoStat value={fmt(predicted, 2)} label={parallel ? 'predicted focus R/2' : '1/u + 1/v = 2/R'} tone="teal" />
        </div>
        <DemoCallout>
          {shape === 'sphere' ? (
            spread > 0.15 ? (
              <>
                The outer rays cross {fmt(spread, 2)} closer to the mirror than the inner ones. The crossing rays trace a bright curve with a sharp point, the same one that sunlight draws inside a coffee cup. Narrow the mirror and the rays
                agree.
              </>
            ) : (
              <>Used near its middle, or with the lamp near its centre of curvature, a round mirror focuses well.</>
            )
          ) : parallel ? (
            <>Every ray from a far source meets at exactly R/2, however wide the mirror. That is why reflecting telescopes and satellite dishes are parabolas.</>
          ) : (
            <>The parabola is perfect only for parallel light. With the lamp nearby, its outer rays now cross at {fmt(outer, 2)} and its inner ones at {fmt(inner, 2)}.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>reflected rays</Key>
          <Key colour={INK.exact} dot>
            formula for rays near the axis
          </Key>
        </Legend>
        <DemoNote>
          Each ray is reflected with equal angles at the true curve, in one plane; second bounces are left out. Both mirrors have the same curvature in the middle, R = 10, so for a narrow beam they behave alike.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
