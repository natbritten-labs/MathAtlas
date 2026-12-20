'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { C, M_EARTH, M_SUN, escapeVelocity, formatLength, schwarzschildRadius, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, decades, disc, drawAxes, drawCurve, drawHole, label, makePlot, pow10, vmark, useCanvas } from '../shared/kit';

/**
 * Michell's dark star: squeeze a body of fixed mass and watch its Newtonian escape speed √(2GM/R)
 * climb. It reaches the speed of light at R = 2GM/c², which is also the radius of the horizon in
 * general relativity.
 */

const BODIES = [
  { value: 'earth', label: 'Earth', the: 'the Earth', mass: M_EARTH, radius: 6.371e6 },
  { value: 'sun', label: 'Sun', the: 'the Sun', mass: M_SUN, radius: 6.957e8 },
  { value: 'ns', label: 'Neutron star', the: 'the neutron star', mass: 1.4 * M_SUN, radius: 1.2e4 },
] as const;
type BodyId = (typeof BODIES)[number]['value'];

export function DarkStarDemo() {
  const [bodyId, setBodyId] = useState<BodyId>('sun');
  const body = BODIES.find((b) => b.value === bodyId)!;
  const rs = schwarzschildRadius(body.mass);
  // Slider: log10(R / r_s), from the real radius down to a third of r_s.
  const top = Math.log10(body.radius / rs);
  const [squeeze, setSqueeze] = useState(0); // 0 = the real body, 1 = squeezed all the way
  const logRatio = top - squeeze * (top + 0.5);
  const R = rs * 10 ** logRatio;
  const v = escapeVelocity(body.mass, R);
  const beta = v / C;

  const ref = useCanvas(
    (ctx, width, height) => {
      const xLo = -0.6;
      const xHi = Math.max(3, top + 0.2);
      const plot = makePlot(width, height, [xLo, xHi], [-3, 0.5], { left: 56, right: 16, top: 16, bottom: 40 });
      const xt = decades(10 ** xLo, 10 ** xHi);
      drawAxes(ctx, plot, xt, [-3, -2, -1, 0], {
        xLabel: 'radius R ÷ 2GM/c²',
        yLabel: 'escape speed ÷ c',
        fmtX: pow10,
        fmtY: pow10,
      });
      // Light speed.
      drawCurve(ctx, plot, [[xLo, 0], [xHi, 0]], INK.light, 1.5, [6, 4]);
      label(ctx, 'speed of light', plot.left + plot.width - 4, plot.y(0) - 9, INK.light, 'right');
      // v/c = 1/√(R/r_s), a straight line of slope −½ on log axes.
      const pts: [number, number][] = [];
      for (let i = 0; i <= 60; i++) {
        const x = xLo + ((xHi - xLo) * i) / 60;
        pts.push([x, -0.5 * x]);
      }
      drawCurve(ctx, plot, pts, INK.newton, 2);
      vmark(ctx, plot.x(0), plot.top, plot.top + plot.height, INK.exact);
      label(ctx, 'R = 2GM/c²', plot.x(0) + 5, plot.top + 10, INK.exact);
      // The real body.
      disc(ctx, plot.x(top), plot.y(-0.5 * top), 3.5, INK.dim);
      // The current squeeze.
      const y = Math.max(-3, Math.min(0.5, Math.log10(beta)));
      disc(ctx, plot.x(logRatio), plot.y(y), 6, R <= rs ? INK.horizon : INK.gr);
      ctx.strokeStyle = R <= rs ? INK.horizonEdge : INK.gr;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(plot.x(logRatio), plot.y(y), 6, 0, 2 * Math.PI);
      ctx.stroke();
      // Inset: the body against its horizon to scale.
      const cx = plot.left + 62;
      const cy = plot.top + plot.height - 50;
      const maxR = 40;
      const ratio = R / rs;
      const unit = ratio > 1 ? maxR / ratio : maxR;
      if (ratio > 1) {
        disc(ctx, cx, cy, Math.max(0.5, maxR), INK.grSoft);
        drawHole(ctx, cx, cy, Math.max(0.6, unit));
      } else {
        drawHole(ctx, cx, cy, maxR);
        disc(ctx, cx, cy, Math.max(0.6, maxR * ratio), INK.grSoft);
      }
      label(ctx, 'to scale', cx, cy + maxR + 10, INK.dim, 'center');
    },
    [bodyId, squeeze],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Escape speed of ${body.the} squeezed to ${formatLength(R)}: ${trim(beta)} times the speed of light`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Body" options={BODIES.map((b) => ({ value: b.value, label: b.label }))} value={bodyId} onValueChange={(v) => { setBodyId(v); setSqueeze(0); }} />
        <LabeledSlider label="Squeeze, keeping the mass" value={squeeze} displayValue={`R = ${formatLength(R)}`} min={0} max={1} step={0.002} onValueChange={setSqueeze} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatLength(R)} label="radius R" tone="teal" />
          <DemoStat value={beta < 0.01 ? `${trim(v / 1000)} km/s` : `${trim(beta)} c`} label="escape speed √(2GM/R)" tone="cyan" />
          <DemoStat value={formatLength(rs)} label="2GM/c² for this mass" tone="fuchsia" />
          <DemoStat value={trim(R / rs)} label="R ÷ 2GM/c²" />
        </div>
        <DemoCallout>
          {R > 100 * rs ? (
            <>
              {body.the.charAt(0).toUpperCase() + body.the.slice(1)} would have to shrink {trim(R / rs)} times more before its escape speed reached that of light. Light leaves easily, losing a little energy on the way up.
            </>
          ) : R > rs ? (
            <>
              Escape now needs {trim(beta)} of the speed of light. Michell’s reasoning was Newtonian: light thrown upwards slows down, so squeeze a little more and even light falls back.
            </>
          ) : (
            <>
              The whole mass is inside 2GM/c² = {formatLength(rs)}. Newton’s formula says escape would need more than light speed. General relativity gives a stronger answer: inside this radius
              every path, even a light ray’s, leads inwards. The surface at 2GM/c² is the event horizon.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.newton}>Newtonian escape speed</Key>
          <Key colour={INK.light} dashed>
            speed of light
          </Key>
          <Key colour={INK.exact} dashed>
            2GM/c²
          </Key>
          <Key colour={INK.dim} dot>
            the real body
          </Key>
        </Legend>
        <DemoNote>
          Masses: Earth from GM = 3.986 004 × 10¹⁴ m³/s², the Sun from GM = 1.327 124 4 × 10²⁰ m³/s² (IAU), a neutron star of 1.4 solar masses and 12 km. Radii: Earth’s mean 6,371 km and the
          Sun’s nominal 695,700 km.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
