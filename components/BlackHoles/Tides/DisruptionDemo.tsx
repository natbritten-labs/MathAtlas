'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { disruptionRadius, hillsMass } from '@/lib/black-holes/tides';
import { M_SUN, formatLength, schwarzschildRadius, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * A star wandering too close to a black hole is torn apart at the tidal radius
 * r_t ≈ R*(M/m*)^(1/3). That grows more slowly with mass than the horizon 2GM/c², so above the Hills
 * mass the star is swallowed whole before it is torn.
 */

const R_SUN = 6.957e8;
const STARS = [
  { value: 'sun', label: 'Sun-like star', mass: 1, radius: 1 },
  { value: 'giant', label: 'Red giant', mass: 1.2, radius: 30 },
  { value: 'dwarf', label: 'White dwarf', mass: 0.6, radius: 0.0126 },
] as const;
type StarId = (typeof STARS)[number]['value'];

export function DisruptionDemo() {
  const [starId, setStarId] = useState<StarId>('sun');
  const [logM, setLogM] = useState(6.6);
  const star = STARS.find((s) => s.value === starId)!;
  const mStar = star.mass * M_SUN;
  const rStar = star.radius * R_SUN;
  const M = 10 ** logM * M_SUN;
  const rt = disruptionRadius(M, mStar, rStar);
  const rs = schwarzschildRadius(M);
  const MH = hillsMass(mStar, rStar);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, 10], [3, 15], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [2, 4, 6, 8, 10], [3, 6, 9, 12, 15], { xLabel: 'mass of the hole (M☉)', yLabel: 'radius (m)', fmtX: pow10, fmtY: pow10 });
      const hz: [number, number][] = [];
      const td: [number, number][] = [];
      for (let x = 2; x <= 10; x += 0.05) {
        hz.push([x, Math.log10(schwarzschildRadius(10 ** x * M_SUN))]);
        td.push([x, Math.log10(disruptionRadius(10 ** x * M_SUN, mStar, rStar))]);
      }
      drawCurve(ctx, plot, hz, INK.horizonEdge, 2.2);
      drawCurve(ctx, plot, td, INK.light, 2.2);
      const xh = Math.log10(MH / M_SUN);
      if (xh >= 2 && xh <= 10) {
        drawCurve(ctx, plot, [[xh, 3], [xh, 15]], INK.exact, 1.2, [5, 4]);
      }
      disc(ctx, plot.x(logM), plot.y(Math.log10(rt)), 5, INK.light);
      disc(ctx, plot.x(logM), plot.y(Math.log10(rs)), 5, INK.horizonEdge);
    },
    [logM, starId],
  );

  const torn = rt > rs;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`A ${star.label.toLowerCase()} near a ${sci(10 ** logM)} solar mass hole is ${torn ? 'torn apart outside' : 'swallowed whole inside'} the horizon`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Star" options={STARS.map((s) => ({ value: s.value, label: s.label }))} value={starId} onValueChange={setStarId} />
        <LabeledSlider label="Mass of the hole" value={logM} displayValue={`${sci(10 ** logM)} M☉`} min={2} max={10} step={0.01} onValueChange={setLogM} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatLength(rt)} label="tidal radius R*(M/m*)¹ᐟ³" tone="amber" />
          <DemoStat value={formatLength(rs)} label="horizon 2GM/c²" />
          <DemoStat value={trim(rt / rs)} label="tidal radius ÷ horizon" tone="teal" />
          <DemoStat value={`${sci(MH / M_SUN)} M☉`} label="Hills mass for this star" tone="fuchsia" />
        </div>
        <DemoCallout>
          {torn ? (
            <>
              The star is torn apart {formatLength(rt)} from the hole, {trim(rt / rs)} times the horizon radius. About half its gas is flung out; the rest falls back, forms a disk and flares for months,
              a tidal disruption event that telescopes can see.
            </>
          ) : (
            <>
              The horizon is bigger than the tidal radius, so the star crosses it intact: no flare, nothing to see. Above {sci(MH / M_SUN)} solar masses this kind of star is swallowed whole.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>tidal radius</Key>
          <Key colour={INK.horizonEdge}>horizon</Key>
          <Key colour={INK.exact} dashed>
            Hills mass
          </Key>
        </Legend>
        <DemoNote>
          r<sub>t</sub> = R<sub>*</sub>(M/m<sub>*</sub>)<sup>1/3</sup> is the usual order-of-magnitude estimate, where the hole’s tide across the star matches the star’s own gravity; detailed simulations shift it by factors of order one.
          Stars: a Sun-like star; a red giant of 1.2 solar masses and 30 solar radii; a white dwarf of 0.6 solar masses and 8,800 km.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
