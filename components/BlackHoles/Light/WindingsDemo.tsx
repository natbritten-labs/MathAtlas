'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { B_CRIT, closestApproach, deflectionExact, deflectionStrong, lightPathFromTurning } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, drawHole, fmt, label, makePlot, polyline, ring, useCanvas } from '../shared/kit';

/**
 * Light aimed just outside b = √27 M winds round the photon sphere before it escapes. With
 * b = √27 M (1 + 10^−k), the bending grows linearly in k: each extra loop needs b closer to the
 * critical value by a factor e^(2π) ≈ 535.
 */

const K_MAX = 10;

export function WindingsDemo() {
  const [k, setK] = useState(3);
  const b = B_CRIT * (1 + 10 ** -k);
  const path = useMemo(() => lightPathFromTurning(b, { rMax: 30, h: 0.004 }), [b]);
  const defl = deflectionExact(b);
  const strong = deflectionStrong(b);
  const loops = (defl + Math.PI) / (2 * Math.PI);
  const rmin = closestApproach(b) ?? NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 560;
      const picW = narrow ? width : Math.min(width * 0.48, height * 1.25);
      const cx = picW / 2;
      const cy = height / 2;
      const scale = Math.min(picW, height) / 2 / 9;
      ring(ctx, cx, cy, 3 * scale, INK.light, [3, 3]);
      drawHole(ctx, cx, cy, 2 * scale);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, picW, height);
      ctx.clip();
      if (path) polyline(ctx, path.points.map(([x, y]) => [cx + x * scale, cy - y * scale] as [number, number]), '#f8fafc', 1.4);
      ctx.restore();
      if (!narrow) {
        const plot = makePlot(width, height, [0, K_MAX], [0, 25], { left: picW + 52, right: 14, top: 14, bottom: 40 });
        drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [0, 5, 10, 15, 20, 25], { xLabel: 'k, where b = √27 M (1 + 10^{−k})', });
        label(ctx, 'bending (radians)', plot.left + 6, plot.top + 10, INK.dim);
        const ex: [number, number][] = [];
        const st: [number, number][] = [];
        for (let x = 0.2; x <= K_MAX; x += 0.05) {
          const bb = B_CRIT * (1 + 10 ** -x);
          ex.push([x, deflectionExact(bb)]);
          st.push([x, deflectionStrong(bb)]);
        }
        drawCurve(ctx, plot, st, INK.exact, 1.6, [6, 4]);
        drawCurve(ctx, plot, ex, INK.light, 2.2);
        disc(ctx, plot.x(k), plot.y(defl), 5, INK.light);
      }
    },
    [path, k],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`A ray with b = √27 M times 1 plus 10 to the minus ${fmt(k, 1)} is bent by ${fmt(defl, 2)} radians, about ${fmt(loops, 2)} turns round the hole`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="How close to √27 M: k in b = √27 M (1 + 10⁻ᵏ)" aria-label="How close to the critical impact parameter" value={k} displayValue={fmt(k, 2)} min={0.3} max={K_MAX} step={0.01} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(defl, 3)} rad`} label="bending, exact" tone="amber" />
          <DemoStat value={`${fmt(strong, 3)} rad`} label="−ln(b/b_c − 1) − 0.400" tone="fuchsia" />
          <DemoStat value={fmt(loops, 2)} label="turns round the hole" />
          <DemoStat value={rmin - 3 > 1e-3 ? `${fmt(rmin, 4)} M` : `3 + ${(rmin - 3).toExponential(1).replace('e', ' × 10^')} M`} label="closest approach" tone="teal" />
        </div>
        <DemoCallout>
          {loops < 1 ? (
            <>The ray swings round the hole by less than a full turn. Push k up: the closer b gets to √27 M, the longer the ray lingers near the photon sphere at 3M.</>
          ) : (
            <>
              The ray goes round {Math.floor(loops)} full {Math.floor(loops) === 1 ? 'time' : 'times'} before escaping. Each extra loop takes another factor of e<sup>2π</sup> ≈ 535 in closeness, so the
              bending grows by 2π every 2.73 steps of k. These rays make the thin rings of light around a black hole’s shadow.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#f8fafc">the ray</Key>
          <Key colour={INK.light} dashed>
            photon sphere, 3M
          </Key>
          <Key colour={INK.light}>exact bending</Key>
          <Key colour={INK.exact} dashed>
            strong-deflection formula
          </Key>
        </Legend>
        <DemoNote>
          The ray is integrated outwards from its closest approach, where its direction is known exactly, so the errors do not grow along the unstable photon orbit. Strong-deflection
          formula: V. Bozza, Phys. Rev. D 66, 103001 (2002), with constant ln(216(7 − 4√3)) − π ≈ −0.400 for a non-spinning hole.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
