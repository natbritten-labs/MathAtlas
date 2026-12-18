'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { criticalAngle, fresnel, snellAngle, trace, type Surface } from '@/lib/waves/rays';
import { glassIndex, waterIndex } from '@/lib/waves/dispersion';
import { CanvasBox, DEG, INK, Key, Legend, clamp, cssPoint, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * A ray meeting a flat surface. Directions come from the vector ray tracer, the share of light in
 * each ray from Fresnel's equations, and the curve shows the reflected share at every angle,
 * reaching 100% at the critical angle when the light is inside the denser material.
 */

type Medium = 'air' | 'water' | 'glass' | 'diamond';
const NM = 589;
const MEDIA: Record<Medium, { label: string; n: number }> = {
  air: { label: 'Air', n: 1.0003 },
  water: { label: 'Water', n: waterIndex(NM) },
  glass: { label: 'Glass', n: glassIndex(NM) },
  diamond: { label: 'Diamond', n: 2.417 },
};
const OPTIONS = (Object.keys(MEDIA) as Medium[]).map((m) => ({ value: m, label: MEDIA[m].label }));

export function SnellDemo() {
  const [from, setFrom] = useState<Medium>('air');
  const [to, setTo] = useState<Medium>('glass');
  const [deg, setDeg] = useState(50);
  const n1 = MEDIA[from].n;
  const n2 = MEDIA[to].n;
  const th = deg * DEG;

  // Trace the ray through a real surface: above it (the front) is the first medium.
  const { reflected, refracted } = useMemo(() => {
    const surface: Surface = { kind: 'segment', a: [50, 0], b: [-50, 0], front: n1, back: n2 };
    const origin: [number, number] = [-Math.sin(th) * 3, Math.cos(th) * 3];
    const dir: [number, number] = [Math.sin(th), -Math.cos(th)];
    const a = trace(origin, dir, [surface], { choose: () => 'reflect' });
    const b = trace(origin, dir, [surface]);
    return { reflected: a.direction, refracted: b.events[0]?.kind === 'refract' ? b.direction : null };
  }, [th, n1, n2]);
  const measured = refracted ? Math.atan2(refracted[0], -refracted[1]) : NaN;
  const R = fresnel(th, n1, n2);
  const share = (R.s + R.p) / 2;
  const crit = criticalAngle(n1, n2);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let a = 0; a <= 90; a += 0.25) {
      const f = fresnel(Math.min(a, 89.99) * DEG, n1, n2);
      pts.push([a, (50 * (f.s + f.p))]);
    }
    return pts;
  }, [n1, n2]);

  const centre = (width: number) => ({ cx: width / 2, cy: 130 });
  const ref = useCanvas(
    (ctx, width, height) => {
      const { cx, cy } = centre(width);
      const bottom = 262;
      const density = (n: number) => clamp((n - 1) / 1.45, 0, 1) * 0.35;
      ctx.fillStyle = `rgba(125, 211, 252, ${density(n1)})`;
      ctx.fillRect(0, 0, width, cy);
      ctx.fillStyle = `rgba(125, 211, 252, ${density(n2)})`;
      ctx.fillRect(0, cy, width, bottom - cy);
      line(ctx, 0, cy, width, cy, INK.matter, 1.5);
      line(ctx, cx, 12, cx, bottom - 8, INK.axis, 1, [4, 4]);
      const r = Math.min(118, width * 0.36);
      const ray = (dx: number, dy: number, alpha: number, width2: number) => {
        ctx.globalAlpha = clamp(alpha, 0, 1);
        line(ctx, cx, cy, cx + dx * r, cy - dy * r, INK.measured, width2);
        ctx.globalAlpha = 1;
      };
      line(ctx, cx - Math.sin(th) * r, cy - Math.cos(th) * r, cx, cy, INK.measured, 4);
      disc(ctx, cx - Math.sin(th) * r, cy - Math.cos(th) * r, 8, INK.drive);
      ray(reflected[0], reflected[1], 0.2 + 0.8 * Math.sqrt(share), 1 + 3 * Math.sqrt(share));
      if (refracted) ray(refracted[0], refracted[1], 0.25 + 0.75 * Math.sqrt(1 - share), 1 + 3 * Math.sqrt(1 - share));
      label(ctx, `${MEDIA[from].label}, n = ${fmt(n1, 3)}`, 10, 14, INK.text);
      label(ctx, `${MEDIA[to].label}, n = ${fmt(n2, 3)}`, 10, bottom - 14, INK.text);
      label(ctx, 'drag', cx - Math.sin(th) * r - 12, cy - Math.cos(th) * r - 2, INK.drive, 'right');
      const plot = makePlot(width, height, [0, 90], [0, 105], { left: 44, right: 16, top: bottom + 30, bottom: 40 });
      drawAxes(ctx, plot, [0, 30, 60, 90], [0, 50, 100], { xLabel: 'angle of incidence', fmtX: (v) => `${v}°`, fmtY: (v) => `${v}%` });
      drawCurve(ctx, plot, curve, INK.wave, 2.5);
      if (Number.isFinite(crit)) line(ctx, plot.x(crit / DEG), plot.top, plot.x(crit / DEG), plot.top + plot.height, INK.exact, 1.5, [5, 4]);
      disc(ctx, plot.x(deg), plot.y(share * 100), 6, INK.measured);
      label(ctx, 'share of light reflected', plot.left, plot.top - 12, INK.wave);
    },
    [reflected, refracted, share, curve, from, to],
  );
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { cx, cy } = centre(e.currentTarget.clientWidth);
    const [px, py] = cssPoint(e);
    setDeg(clamp(Math.round(Math.atan2(cx - px, Math.max(1, cy - py)) / DEG), 0, 89));
  };
  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      if (cssPoint(e)[1] > 262) return null;
      move(e);
      return true;
    },
    onMove: move,
  });

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          {...drag}
          className="h-[440px] w-full cursor-pointer touch-pinch-zoom"
          role="img"
          aria-label={`Light going from ${MEDIA[from].label} to ${MEDIA[to].label} at ${deg} degrees: ${refracted ? `bends to ${fmt(measured / DEG, 1)} degrees` : 'totally reflected'}`}
        />
      </CanvasBox>
      <DemoControls>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="w-8">From</span>
            <OptionGroup options={OPTIONS} value={from} onValueChange={setFrom} aria-label="Material the light comes from" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="w-8">To</span>
            <OptionGroup options={OPTIONS} value={to} onValueChange={setTo} aria-label="Material the light enters" />
          </div>
          <ActionButton
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
          >
            Swap them
          </ActionButton>
        </div>
        <LabeledSlider label="Angle of incidence" value={deg} displayValue={`${deg}°`} min={0} max={89} step={1} onValueChange={setDeg} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={refracted ? `${fmt(measured / DEG, 2)}°` : 'none'} label="refracted angle, traced" tone="amber" />
          <DemoStat value={refracted ? `${fmt(snellAngle(th, n1, n2) / DEG, 2)}°` : 'none'} label="Snell’s law" tone="teal" />
          <DemoStat value={`${fmt(share * 100, 1)}%`} label="reflected" />
          <DemoStat value={Number.isFinite(crit) ? `${fmt(crit / DEG, 1)}°` : 'none'} label="critical angle" tone="teal" />
        </div>
        <DemoCallout>
          {from === to ? (
            <>The same material on both sides: nothing bends and nothing reflects. A glass rod in oil of the same index disappears.</>
          ) : !refracted ? (
            <>Past the critical angle, {fmt(crit / DEG, 1)}°. Snell’s law would need a sine above 1, so no ray can leave and all of the light is reflected. No silvered mirror does as well.</>
          ) : n1 < n2 ? (
            <>
              Entering a slower material, the ray bends towards the dashed line. Light moves {fmt(n2 / n1, 2)} times slower there. Only {fmt(share * 100, 1)}% reflects at this angle; tilt towards grazing and the surface turns into a mirror.
            </>
          ) : (
            <>
              Leaving for a faster material, the ray bends away from the dashed line. Raise the angle to {fmt(crit / DEG, 1)}° and it would run along the surface.{' '}
              {from === 'diamond' && 'Diamond’s small critical angle traps light inside, which is why cut stones sparkle.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>light (thicker is brighter)</Key>
          <Key colour={INK.wave}>reflected share</Key>
          <Key colour={INK.exact} dashed>
            critical angle
          </Key>
        </Legend>
        <DemoNote>
          Indices at {NM} nm: water from Daimon and Masumura (20 °C), glass is Schott N-BK7, both via refractiveindex.info; air 1.0003 and diamond 2.417 are standard values. Reflected share from Fresnel’s equations, averaged over the two
          polarisations.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
