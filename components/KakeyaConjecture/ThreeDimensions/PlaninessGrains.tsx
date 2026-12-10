'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Vec3, direction } from '@/lib/kakeya/tubes3d';
import { localShape, planeFit, planyBush, spreadBush } from '@/lib/kakeya/sticky';
import { TubeViewer3D } from '../shared/TubeViewer3D';
import { INK, disc, drawAxes, makePlot, makeView, useCanvas } from '../shared/canvas';
import { degrees, fixed } from '../shared/format';

/**
 * Planiness: the directions of the tubes through a point, with the plane they lie closest to and the
 * moment eigenvalues. Graininess: the union of those tubes near the point, sampled and measured
 * along its principal axes, is a thin slab when the tubes are plany.
 */

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => {
  const n = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

export function PlaninessGrains() {
  const [family, setFamily] = useState<'plany' | 'spread'>('plany');
  const [theta, setTheta] = useState(0.1);
  const [count, setCount] = useState(30);
  const [delta, setDelta] = useState(0.04);
  const tubes = useMemo(() => (family === 'plany' ? planyBush(count, theta, 3) : spreadBush(count)), [family, count, theta]);
  const dirs = useMemo(() => tubes.map(direction), [tubes]);
  const fit = useMemo(() => planeFit(dirs), [dirs]);
  const R = Math.sqrt(delta) / 2;
  const shape = useMemo(() => localShape(tubes, delta / 2, [0, 0, 0], R, 32), [tubes, delta, R]);
  const grainRatio = shape.widths[2] > 0 ? shape.widths[0] / shape.widths[2] : 0;

  // Directions as (azimuth within the fitted plane, elevation above it).
  const strip = useCanvas(
    (ctx, width, height) => {
      const nrm = fit.normal;
      const e1 = unit(Math.abs(nrm[2]) < 0.9 ? cross(nrm, [0, 0, 1]) : cross(nrm, [1, 0, 0]));
      const e2 = cross(nrm, e1);
      const plot = makePlot(width, height, [0, 180], [-90, 90], { left: 40, right: 10, top: 12, bottom: 34 });
      drawAxes(ctx, plot, [0, 45, 90, 135, 180], [-90, -45, 0, 45, 90], { xLabel: 'direction within the plane (°)', fmtY: (v) => `${v}°` });
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.y(0));
      ctx.lineTo(plot.x(180), plot.y(0));
      ctx.stroke();
      for (const d0 of dirs) {
        let d = d0;
        let az = (Math.atan2(dot(d, e2), dot(d, e1)) * 180) / Math.PI;
        if (az < 0) {
          d = [-d[0], -d[1], -d[2]];
          az += 180;
        }
        const el = (Math.asin(Math.max(-1, Math.min(1, dot(d, nrm)))) * 180) / Math.PI;
        disc(ctx, plot.x(az), plot.y(el), 3.5, INK.tube);
      }
    },
    [dirs, fit]
  );

  // The union near the point, seen edge-on: thin axis vertical, longest axis horizontal.
  const grain = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height, [-R * 1.1, R * 1.1], [-R * 1.1, R * 1.1], 12);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.arc(view.x(0), view.y(0), R * view.scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = INK.areaSoft;
      for (const [t, l] of shape.points) ctx.fillRect(view.x(l) - 1, view.y(t) - 1, 2, 2);
      // A δ × 2R reference slab.
      ctx.strokeStyle = INK.accent;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(view.x(-R), view.y(delta / 2), 2 * R * view.scale, delta * view.scale);
      ctx.setLineDash([]);
    },
    [shape, R, delta]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <TubeViewer3D tubes={tubes} radius={delta / 2} colours={0xfbbf24} opacity={0.4} height={320} ariaLabel={`${count} tubes through one point; drag to rotate`} />
        <div className="space-y-3">
          <canvas
            ref={strip}
            className="h-[170px] w-full rounded"
            role="img"
            aria-label="Each tube direction plotted by its angle within the best-fitting plane and its elevation above it"
          />
          <canvas
            ref={grain}
            className="h-[170px] w-full rounded"
            role="img"
            aria-label="The union of the tubes inside a small ball around the point, seen edge-on along its thinnest direction, with a slab of thickness delta for comparison"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
        <DemoStat value={fixed(fit.eigenvalues[0], 3)} label="smallest moment eigenvalue (1/3 if spread)" tone="fuchsia" />
        <DemoStat value={degrees(fit.maxAngle)} label="largest angle from the plane" />
        <DemoStat value={fixed(shape.widths[0], 3)} label={`union’s thickness near the point (δ = ${fixed(delta, 2)})`} tone="cyan" />
        <DemoStat value={fixed(shape.widths[2], 3)} label="its width (ball diameter 2R)" tone="cyan" />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Family"
          options={[
            { value: 'plany', label: 'Tubes near a plane' },
            { value: 'spread', label: 'Tubes in all directions' },
          ]}
          value={family}
          onValueChange={(v) => setFamily(v as 'plany' | 'spread')}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider
            label="Tilt allowed out of the plane"
            min={0}
            max={0.8}
            step={0.01}
            value={theta}
            displayValue={degrees(theta)}
            onValueChange={setTheta}
            disabled={family !== 'plany'}
          />
          <LabeledSlider label="Tubes" min={8} max={60} value={count} onValueChange={(v) => setCount(Math.round(v))} />
          <LabeledSlider label="Tube width δ" min={0.02} max={0.08} step={0.005} value={delta} displayValue={fixed(delta, 3)} onValueChange={setDelta} />
        </div>
        <Legend>
          <Key colour={INK.tube}>tubes and their directions</Key>
          <Key colour={INK.accent}>best-fitting plane; a δ-thick slab for comparison</Key>
          <Key colour={INK.area}>the union inside a ball of radius √δ/2</Key>
        </Legend>
        <GrainCallout family={family} lambda={fit.eigenvalues[0]} ratio={grainRatio} theta={theta} delta={delta} thickness={shape.widths[0]} />
        <DemoNote>
          Every tube passes through the origin. The plane is the one minimising the mean squared sine of the angle to the directions: its normal is the eigenvector
          of the smallest eigenvalue of Σ dᵢdᵢᵀ / N, and that eigenvalue is the mean squared sine itself. The union inside the ball B(0, R), R = √δ/2, is sampled on a
          32³ grid; its thickness and width are √(12 × variance) along the thinnest and widest principal axes, the side of a uniform slab with the same spread.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function GrainCallout({ family, lambda, ratio, theta, delta, thickness }: { family: string; lambda: number; ratio: number; theta: number; delta: number; thickness: number }) {
  if (family === 'spread')
    return (
      <DemoCallout tone="rose">
        Tubes in all directions are not plany: the smallest eigenvalue is {fixed(lambda, 2)}, close to 1/3, and near the point their union is a round blob, thickness to
        width {fixed(ratio, 2)}. The multilinear Kakeya theorem says that tubes meeting from well-spread directions cannot pile up much, so wherever tubes do overlap
        heavily they must be plany.
      </DemoCallout>
    );
  const grainy = theta <= Math.sqrt(delta);
  return (
    <DemoCallout tone={grainy ? 'emerald' : 'violet'}>
      The directions lie within {degrees(theta)} of a plane (smallest eigenvalue {fixed(lambda, 3)}), so the tubes are plany. Inside the ball of radius √δ/2 their
      union is a slab {fixed(thickness, 3)} thick and about √δ = {fixed(Math.sqrt(delta), 2)} wide: {grainy ? `a grain, comparable to δ × √δ × √δ, because the tilt is below √δ = ${degrees(Math.sqrt(delta))}.` : `thicker than δ, because a tilt above √δ = ${degrees(Math.sqrt(delta))} lets the tubes fan out of the slab. Lower the tilt to see a grain.`}
    </DemoCallout>
  );
}
