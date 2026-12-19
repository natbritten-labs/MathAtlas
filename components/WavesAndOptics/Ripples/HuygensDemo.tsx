'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { huygensEnvelope } from '@/lib/waves/membrane';
import { snellAngle } from '@/lib/waves/rays';
import { CanvasBox, DEG, INK, Key, Legend, disc, fmt, label, line, polyline, useCanvas } from '../shared/kit';

/**
 * Huygens' construction. Every point of a wavefront sends out a circular wavelet; the new front is
 * the curve that touches them all. The envelope is computed from the circles (the points no
 * other wavelet has passed), not drawn from the answer. In the third scene a slanting front
 * enters a slower material, and the angle of the new front is measured from the wavelets.
 */

type Scene = 'straight' | 'curved' | 'gap' | 'bend';

const SCENES: { value: Scene; label: string }[] = [
  { value: 'straight', label: 'Straight front' },
  { value: 'curved', label: 'Curved front' },
  { value: 'gap', label: 'Through a gap' },
  { value: 'bend', label: 'Into glass' },
];

const N_GLASS = 1.5;
/** Half the length of the boundary shown in the glass scene, in picture units. */
const HALF = 4;

export function HuygensDemo() {
  const [scene, setScene] = useState<Scene>('straight');
  const [time, setTime] = useState(1.2);
  const [count, setCount] = useState(13);
  const [angle, setAngle] = useState(40);

  // The old front, as points; the waves move to the right (+x).
  const front = useMemo<[number, number][]>(() => {
    const n = count;
    if (scene === 'curved') return Array.from({ length: n }, (_, i) => { const a = (-60 + (120 * i) / (n - 1)) * DEG; return [-4 + 2.2 * Math.cos(a), 2.2 * Math.sin(a)]; });
    const half = scene === 'gap' ? 0.9 : 2.6;
    return Array.from({ length: n }, (_, i) => [-2, -half + (2 * half * i) / (n - 1)]);
  }, [scene, count]);

  const envelope = useMemo(() => {
    if (scene === 'bend') return [];
    const keep = (p: [number, number]) => (scene === 'curved' ? Math.hypot(p[0] + 4, p[1]) > 2.2 : p[0] > -2 + 1e-9);
    return huygensEnvelope(front, time, keep, 240);
  }, [front, time, scene]);

  // Glass: the boundary is the x axis here, the front arrives slanting down from the left. Each
  // boundary point starts its wavelet when the front reaches it.
  const bend = useMemo(() => {
    const th = angle * DEG;
    const T = time * 2.2;
    const wavelets = Array.from({ length: count }, (_, i) => {
      const x = -HALF + (2 * HALF * i) / (count - 1);
      const arrive = ((x + HALF) * Math.sin(th)) / 1; // speed 1 in air
      const age = Math.max(0, T - arrive);
      return { x, r: age / N_GLASS, rAir: age };
    });
    const live = wavelets.filter((w) => w.r > 0);
    // The common tangent of two circles on the boundary: sin θ = difference of radii ÷ distance.
    const measured = live.length >= 2 ? Math.asin((live[0].r - live[live.length - 1].r) / (live[live.length - 1].x - live[0].x)) : NaN;
    return { wavelets, live, measured, predicted: snellAngle(th, 1, N_GLASS), T };
  }, [angle, time, count]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const u = Math.min(width / 9.4, height / (scene === 'bend' ? 6.2 : 10)); // room for the curls at the ends
      const cx = width / 2;
      const X = (x: number) => cx + x * u;
      if (scene !== 'bend') {
        const cy = height / 2;
        const Y = (y: number) => cy - y * u;
        if (scene === 'gap') {
          line(ctx, X(-2), 0, X(-2), Y(0.95), INK.matter, 5);
          line(ctx, X(-2), Y(-0.95), X(-2), height, INK.matter, 5);
          for (let k = 1; k <= 3; k++) line(ctx, X(-2 - 0.7 * k), 0, X(-2 - 0.7 * k), height, INK.waveSoft, 1.5);
        }
        ctx.strokeStyle = INK.other;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.5;
        for (const [x, y] of front) {
          ctx.beginPath();
          ctx.arc(X(x), Y(y), time * u, 0, 2 * Math.PI);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        polyline(ctx, front.map(([x, y]) => [X(x), Y(y)]), INK.wave, 2.5);
        for (const [x, y] of front) disc(ctx, X(x), Y(y), 3, INK.wave);
        for (const [x, y] of envelope) disc(ctx, X(x), Y(y), 1.8, INK.exact);
        label(ctx, 'old front', X(scene === 'curved' ? -1.9 : -2) - 8, height - 12, INK.wave, 'right');
        label(ctx, 'new front', Math.min(width - 60, X((scene === 'curved' ? -1.8 : -2) + time) + 10), 14, INK.exact);
        return;
      }
      const cy = height * 0.42;
      const Y = (y: number) => cy - y * u;
      ctx.fillStyle = INK.glass;
      ctx.fillRect(0, cy, width, height - cy);
      line(ctx, 0, cy, width, cy, INK.matter, 1.5);
      label(ctx, 'air', 8, 14, INK.dim);
      label(ctx, `glass, n = ${N_GLASS}`, 8, height - 12, INK.dim);
      const th = angle * DEG;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, cy, width, height - cy);
      ctx.clip();
      ctx.strokeStyle = INK.other;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.6;
      for (const w of bend.live) {
        ctx.beginPath();
        ctx.arc(X(w.x), cy, w.r * u, 0, Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      for (const w of bend.wavelets) disc(ctx, X(w.x), cy, 3, w.r > 0 ? INK.wave : INK.muted);
      // Where the incoming front meets the boundary now.
      const xHit = -HALF + bend.T / Math.max(1e-6, Math.sin(th));
      // The incoming front above the boundary: perpendicular to the direction (sin θ, −cos θ).
      polyline(ctx, [[X(xHit), cy], [X(xHit + 8 * Math.cos(th)), Y(8 * Math.sin(th))]], INK.wave, 2.5);
      if (bend.live.length >= 2) {
        // The envelope: touch points of the common tangent on the first and last live circles.
        const a = bend.measured;
        const touch = (w: { x: number; r: number }): [number, number] => [X(w.x + w.r * Math.sin(a)), Y(-w.r * Math.cos(a))];
        const pts = bend.live.map(touch);
        polyline(ctx, pts, INK.exact, 2.5);
        for (const p of pts) disc(ctx, p[0], p[1], 2.5, INK.exact);
      }
    },
    [scene, time, front, envelope, bend, angle],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label="Circular wavelets from points on a wavefront, and the new front that touches them all" />
      </CanvasBox>
      <DemoControls>
        <OptionGroup options={SCENES} value={scene} onValueChange={setScene} aria-label="Shape of the wavefront" />
        <LabeledSlider label="Time since the old front" value={time} displayValue={fmt(time, 2)} min={0.05} max={3} step={0.01} onValueChange={setTime} />
        <LabeledSlider label="Number of wavelets drawn" value={count} min={3} max={60} step={1} onValueChange={setCount} />
        {scene === 'bend' && <LabeledSlider label="Angle of the incoming front" value={angle} displayValue={`${angle}°`} min={10} max={75} step={1} onValueChange={setAngle} />}
        {scene === 'bend' && (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={Number.isFinite(bend.measured) ? `${fmt(bend.measured / DEG, 2)}°` : '—'} label="angle of the new front, from the wavelets" tone="amber" />
            <DemoStat value={`${fmt(bend.predicted / DEG, 2)}°`} label="Snell’s law: sin θ / 1.5" tone="teal" />
          </div>
        )}
        <DemoCallout>
          {scene === 'straight' && <>Along the middle the wavelets line up into a new straight front, {fmt(time, 2)} further on. Add more wavelets and the teal edge gets smoother. Only at the ends does it curl.</>}
          {scene === 'curved' && <>A circle grows into a bigger circle: each wavelet touches the new front directly in line with the centre.</>}
          {scene === 'gap' && <>Behind the wall only the points in the gap send wavelets. The front is straight opposite the gap and curls into quarter-circles at its edges, so the wave reaches places that a straight line from the source could not.</>}
          {scene === 'bend' && (
            <>
              The left of the front reaches the glass first, and its wavelets have had longest to grow, but in glass they grow only 1/{N_GLASS} as fast. So the new front lies flatter, and the wave turns. The angle measured
              from the circles is the one Snell’s law gives.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>front, and points on it</Key>
          <Key colour={INK.other}>wavelets</Key>
          <Key colour={INK.exact}>new front</Key>
        </Legend>
        <DemoNote>
          The teal points are computed: they are the points of the wavelets that no other wavelet has overtaken. In the glass scene the angle comes from the common tangent of the first and last circles. Huygens’ rule says
          where the front goes; how strong the wave is in each direction needs the wavelets added with their phases.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
