'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { brewsterAngle, fresnel, snellAngle } from '@/lib/waves/rays';
import { glassIndex, waterIndex } from '@/lib/waves/dispersion';
import { CanvasBox, DEG, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * Unpolarised light reflecting off water or glass. Fresnel's equations give the reflected share for each
 * direction of vibration; at Brewster's angle the one in the plane of the page vanishes, and the glare
 * is completely polarised. The angle is found from the curve's zero and from tan θ = n.
 */

type Surface = 'water' | 'glass';

/** Where the p curve reaches its least value, by golden-section search. */
function leastP(n: number): number {
  let lo = 0.2;
  let hi = 1.5;
  for (let i = 0; i < 80; i++) {
    const a = lo + (hi - lo) * 0.382;
    const b = lo + (hi - lo) * 0.618;
    if (fresnel(a, 1, n).p < fresnel(b, 1, n).p) hi = b;
    else lo = a;
  }
  return (lo + hi) / 2;
}

export function BrewsterDemo() {
  const [surface, setSurface] = useState<Surface>('water');
  const [deg, setDeg] = useState(35);
  const [glasses, setGlasses] = useState(0); // angle of sunglasses' axis from vertical
  const n = surface === 'water' ? waterIndex(589) : glassIndex(589);
  const th = deg * DEG;
  const R = fresnel(th, 1, n);
  const degree = R.s + R.p > 0 ? (R.s - R.p) / (R.s + R.p) : 0;
  const found = useMemo(() => leastP(n) / DEG, [n]);
  const exact = brewsterAngle(1, n) / DEG;
  const bent = snellAngle(th, 1, n) / DEG;
  // Sunglasses with a vertical axis pass the in-plane part; s is horizontal.
  const c2 = Math.cos(glasses * DEG) ** 2;
  const glare = 0.5 * (R.p * c2 + R.s * (1 - c2));

  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = 128;
      const r = Math.min(120, width * 0.36);
      ctx.fillStyle = INK.glass;
      ctx.fillRect(0, cy, width, 100);
      line(ctx, 0, cy, width, cy, INK.other, 1.5);
      line(ctx, cx, 8, cx, 226, INK.axis, 1, [4, 4]);
      const P = (angle: number, len: number, down = false): [number, number] => [cx + Math.sin(angle) * len, cy + (down ? 1 : -1) * Math.cos(angle) * len];
      /** A ray with its two vibrations: dots stick out of the page (s), strokes lie in it (p). */
      const ray = (from: [number, number], to: [number, number], s: number, p: number, bright: number) => {
        ctx.globalAlpha = 0.25 + 0.75 * Math.sqrt(bright);
        line(ctx, ...from, ...to, INK.measured, 1.5 + 2.5 * Math.sqrt(bright));
        ctx.globalAlpha = 1;
        const dx = to[0] - from[0];
        const dy = to[1] - from[1];
        const l = Math.hypot(dx, dy) || 1;
        for (let k = 1; k <= 5; k++) {
          const x = from[0] + (dx * (k - 0.5)) / 5;
          const y = from[1] + (dy * (k - 0.5)) / 5;
          if (k % 2) disc(ctx, x, y, 5.5 * Math.sqrt(s), INK.other);
          else line(ctx, x - (dy / l) * 12 * Math.sqrt(p), y + (dx / l) * 12 * Math.sqrt(p), x + (dy / l) * 12 * Math.sqrt(p), y - (dx / l) * 12 * Math.sqrt(p), INK.wave, 2.5);
        }
      };
      ray(P(-th, r), [cx, cy], 0.7, 0.7, 1);
      const top = Math.max(R.s, 1e-9);
      ray([cx, cy], P(th, r), 0.9, (0.9 * R.p) / top, (R.s + R.p) / 2);
      ray([cx, cy], P(bent * DEG, 95, true), 0.7 * (1 - R.s), 0.7 * (1 - R.p), 1 - (R.s + R.p) / 2);
      label(ctx, 'sunlight', 8, 14, INK.measured);
      label(ctx, 'glare', width - 8, 14, INK.measured, 'right');
      const plot = makePlot(width, height, [0, 90], [0, 1], { left: 48, right: 16, top: 262, bottom: 40 });
      drawAxes(ctx, plot, [0, 30, 60, 90], [0, 0.5, 1], { xLabel: 'angle of incidence', fmtX: (v) => `${v}°`, fmtY: (v) => `${Math.round(v * 100)}%` });
      const s: [number, number][] = [];
      const p: [number, number][] = [];
      for (let a = 0; a <= 90; a += 0.5) {
        const f = fresnel(Math.min(a, 89.99) * DEG, 1, n);
        s.push([a, f.s]);
        p.push([a, f.p]);
      }
      line(ctx, plot.x(exact), plot.top, plot.x(exact), plot.top + plot.height, INK.exact, 1.5, [5, 4]);
      drawCurve(ctx, plot, s, INK.other, 2.5);
      drawCurve(ctx, plot, p, INK.wave, 2.5);
      disc(ctx, plot.x(deg), plot.y(R.s), 5, INK.other);
      disc(ctx, plot.x(deg), plot.y(R.p), 5, INK.wave);
      label(ctx, 'share of light reflected', plot.left, 248, INK.dim);
    },
    [deg, n, R.s, R.p, bent],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[440px] w-full" role="img" aria-label={`Light reflecting from ${surface} at ${deg} degrees; the reflection is ${fmt(degree * 100, 0)} per cent polarised`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'water', label: 'Water' },
            { value: 'glass', label: 'Glass' },
          ]}
          value={surface}
          onValueChange={setSurface}
          aria-label="Reflecting surface"
        />
        <LabeledSlider label="Angle of incidence" value={deg} displayValue={`${fmt(deg, 1)}°`} min={0} max={89} step={0.5} onValueChange={setDeg} />
        <ActionButton onClick={() => setDeg(Math.round(exact * 2) / 2)}>Go to Brewster’s angle</ActionButton>
        <LabeledSlider label="Tilt of polarising sunglasses" value={glasses} displayValue={`${glasses}°`} min={0} max={90} step={1} onValueChange={setGlasses} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(degree * 100, 0)}%`} label="of the glare is polarised" tone="amber" />
          <DemoStat value={`${fmt(found, 2)}°`} label="where the pink curve is zero" />
          <DemoStat value={`${fmt(exact, 2)}°`} label="Brewster’s angle, arctan n" tone="teal" />
          <DemoStat value={`${fmt((100 * glare) / Math.max(1e-9, (R.s + R.p) / 2), 0)}%`} label="of the glare gets through the glasses" tone="rose" />
        </div>
        <DemoCallout>
          {Math.abs(deg - exact) < 1 ? (
            <>
              Brewster’s angle. The reflected and bent rays are at right angles ({fmt(deg + bent, 0)}° in all). The glare vibrates purely sideways, out of the page, so sunglasses with an upright axis remove it. Tilt your head, and it comes
              back.
            </>
          ) : deg < 12 ? (
            <>Looking straight down, both directions of vibration reflect equally, about {fmt(R.s * 100, 1)}%, and the glare is not polarised.</>
          ) : (
            <>Sideways vibration (blue dots) reflects more strongly than vibration in the plane of the page (pink strokes), so the glare is partly polarised. At {fmt(exact, 1)}° the pink part vanishes altogether.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.other} dot>
            vibration out of the page
          </Key>
          <Key colour={INK.wave}>vibration in the page</Key>
          <Key colour={INK.exact} dashed>
            Brewster’s angle
          </Key>
        </Legend>
        <DemoNote>
          Shares from Fresnel’s equations with n = {fmt(n, 4)} at 589 nm. The sunglasses are an ideal polariser whose axis is upright at 0° tilt. Sizes of dots and strokes on the reflected ray are relative to its stronger part.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
