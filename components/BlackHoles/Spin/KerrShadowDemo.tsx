'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { shadowOutline } from '@/lib/black-holes/kerr';
import { DEG, INK, CanvasBox, Key, Legend, disc, fmt, label, line, polyline, useCanvas } from '../shared/kit';

/**
 * The outline of the shadow of a Kerr black hole seen from far away, from Bardeen's formula, against
 * the circle of radius √27 M for no spin. Spin flattens the side moving towards us and shifts the
 * shadow sideways; the effect is strongest seen from the equator.
 */

const R27 = Math.sqrt(27);
const VIEW = 7.5;

/** Width, height and horizontal centre of a closed outline. */
function measure(pts: readonly [number, number][]) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { width: x1 - x0, height: 2 * y1, centre: (x0 + x1) / 2, left: x0, right: x1 };
}

export function KerrShadowDemo() {
  const [a, setA] = useState(0.99);
  const [incDeg, setIncDeg] = useState(90);
  const outline = useMemo(() => shadowOutline(a, incDeg * DEG, 500), [a, incDeg]);
  const m = measure(outline);
  const flattening = 1 - m.width / m.height;

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const s = (Math.min(width, height) / 2 - 12) / VIEW;
      line(ctx, cx - VIEW * s, cy, cx + VIEW * s, cy, INK.grid, 1);
      line(ctx, cx, cy - VIEW * s, cx, cy + VIEW * s, INK.grid, 1);
      // The shadow: filled black, teal edge.
      const px = outline.map(([x, y]) => [cx + x * s, cy - y * s] as [number, number]);
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      px.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      polyline(ctx, px, INK.gr, 2.4);
      ctx.save();
      ctx.strokeStyle = INK.exact;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R27 * s, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      disc(ctx, cx + m.centre * s, cy, 3.5, INK.gr);
      label(ctx, 'spin axis ↑', cx + 6, cy - VIEW * s + 12, INK.dim);
      label(ctx, '← side turning towards us', cx - VIEW * s + 4, cy + VIEW * s - 6, INK.dim);
    },
    [outline, m.centre],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[320px] w-full"
          role="img"
          aria-label={`Shadow outline for spin ${fmt(a, 3)} seen at ${fmt(incDeg, 0)} degrees from the spin axis: ${fmt(m.width, 2)} M wide and ${fmt(m.height, 2)} M tall`}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Spin a" value={a} displayValue={`${fmt(a, 3)} M`} min={0} max={0.999} step={0.001} onValueChange={setA} />
        <LabeledSlider label="Viewing angle from the spin axis" value={incDeg} displayValue={`${fmt(incDeg, 0)}°`} min={1} max={90} step={1} onValueChange={setIncDeg} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setIncDeg(17)}>As we see M87*, about 17°</ActionButton>
          <ActionButton onClick={() => (setA(0.999), setIncDeg(90))}>Most D-shaped</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(m.width, 3)} M`} label="width" tone="teal" />
          <DemoStat value={`${fmt(m.height, 3)} M`} label="height" tone="teal" />
          <DemoStat value={`${fmt(m.centre, 3)} M`} label="centre shift" />
          <DemoStat value={`${fmt(flattening * 100, 1)}%`} label="flattening, 1 − width/height" />
        </div>
        <DemoCallout>
          {a < 0.05 ? (
            <>Without spin the shadow is the fuchsia circle, radius √27 M ≈ 5.196 M, from every direction. Spin it up.</>
          ) : incDeg < 30 ? (
            <>
              Seen nearly along the spin axis, the shadow stays almost round: {fmt(flattening * 100, 1)}% flattened, and {fmt(Math.abs(m.height / (2 * R27) - 1) * 100, 1)}% {m.height < 2 * R27 ? 'smaller' : 'larger'} than with no spin. This is roughly how we
              see M87*, which is one reason its spin cannot be read off the shape of its ring.
            </>
          ) : (
            <>
              Seen from {fmt(incDeg, 0)}° the shadow shifts {fmt(Math.abs(m.centre), 2)}M sideways and its approaching side flattens: light orbiting with the spin can pass closer before it is captured. Its
              height barely changes, {fmt(m.height, 2)}M against {fmt(2 * R27, 2)}M for no spin.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>shadow outline, Bardeen’s formula</Key>
          <Key colour={INK.exact} dashed>
            no spin, radius √27 M
          </Key>
        </Legend>
        <DemoNote>
          Each point of the outline is a photon orbit of constant Boyer–Lindquist radius r between the prograde and retrograde equatorial photon orbits, with constants ξ = L/E and η = Q/E² (Bardeen,
          1973). It appears at α = −ξ/sin θ₀, β = ±√(η + a² cos²θ₀ − ξ² cot²θ₀) on the observer’s sky. The 17° for M87* is the angle of its jet to our line of sight (Mertens et al. 2016; Walker et al.
          2018), taking the spin to lie along the jet.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
