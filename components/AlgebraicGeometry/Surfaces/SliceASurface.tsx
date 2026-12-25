'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { add, constant, degree, poly, scale, substitute, text, variable } from '@/lib/algebraic-geometry/poly';
import { CurveError, traceTopology } from '@/lib/algebraic-geometry/curve';
import { qfrom } from '@/lib/algebraic-geometry/rational';
import { surfaceData, type Vec3 } from '@/lib/algebraic-geometry/surface';
import { VIOLET_LOOK } from '@/lib/algebraic-geometry/shade';
import { SURFACE_PRESETS } from '@/lib/algebraic-geometry/surfaces';
import { DemoCallout, disc, INK, words } from '../shared/kit';
import { inkCurve, mark, Plane } from '../shared/Plane';
import { SurfaceView } from '../shared/SurfaceView';

const CHOICES = ['clebsch', 'cayley', 'kummer', 'torus', 'heart'].map((id) => SURFACE_PRESETS.find((s) => s.id === id)!);

export function SliceASurface() {
  const [id, setId] = useState('cayley');
  const [height, setHeight] = useState(0.2);
  const [tilt, setTilt] = useState(35);
  const preset = CHOICES.find((s) => s.id === id)!;
  const p = useMemo(() => poly(preset.equation, 'xyz'), [preset]);
  const data = useMemo(() => surfaceData(p), [p]);
  // the plane's own axes: u level, v uphill, n across
  const a = (tilt * Math.PI) / 180;
  const n = useMemo<Vec3>(() => [Math.sin(a), 0, Math.cos(a)], [a]);
  const section = useMemo(() => {
    const [U, V] = [variable(2, 0), variable(2, 1)];
    const r = (x: number) => qfrom(Math.round(x * 1000) / 1000);
    const h = height * preset.radius;
    // u runs along y, v along (−cos a, 0, sin a)
    return substitute(p, [
      add(scale(V, r(-Math.cos(a))), constant(2, r(h * Math.sin(a)))),
      U,
      add(scale(V, r(Math.sin(a))), constant(2, r(h * Math.cos(a)))),
    ]);
  }, [p, a, height, preset.radius]);
  const curve = useMemo(() => {
    try {
      return { c: traceTopology(section), message: null };
    } catch (e) {
      if (e instanceof CurveError) return { c: null, message: e.message };
      throw e;
    }
  }, [section]);
  const scene = useMemo(() => ({ shape: data, coefficients: data.coefficients, radius: preset.radius, look: VIOLET_LOOK, cut: height * preset.radius, cutNormal: n }), [data, preset.radius, height, n]);
  const c = curve.c;
  const rim = preset.radius * Math.sqrt(1 - height * height);
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <SurfaceView scene={scene} label={`${preset.name}, cut by a plane. The cut edge is drawn in gold.`} className="aspect-square" start={{ yaw: 0.9, pitch: 0.75, zoom: 1 }} spin={false} />
        <Plane
          window={{ cx: 0, cy: 0, span: preset.radius * 1.12 }}
          label={`The curve in which the plane cuts the surface. ${c ? words(c.closed, 'closed loop') : ''}`}
          className="aspect-square border-t border-white/10 md:border-l md:border-t-0"
          deps={[c, rim]}
          draw={(ctx, f) => {
            ctx.strokeStyle = INK.guide;
            ctx.setLineDash([3, 5]);
            ctx.beginPath();
            ctx.arc(f.x(0), f.y(0), rim * f.unit, 0, 7);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.save();
            ctx.beginPath();
            ctx.arc(f.x(0), f.y(0), rim * f.unit, 0, 7);
            ctx.clip();
            inkCurve(ctx, f, c, INK.other);
            ctx.restore();
            for (const s of c?.singular ?? []) if (Math.hypot(s.x, s.y) < rim) {
              if (s.kind === 'isolated') disc(ctx, f.x(s.x), f.y(s.y), 4, INK.other);
              mark(ctx, f.x(s.x), f.y(s.y), 'ring', INK.singular, 9);
            }
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Surface to slice" options={CHOICES.map((s) => ({ value: s.id, label: s.name }))} value={id} onValueChange={setId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Height of the plane" value={height} min={-0.95} max={0.95} step={0.01} displayValue={height.toFixed(2)} onValueChange={setHeight} />
          <LabeledSlider label="Tilt of the plane" value={tilt} min={0} max={90} step={1} displayValue={`${tilt}°`} onValueChange={setTilt} />
        </div>
        <DemoCallout>
          {c ? (
            <p>
              The slice is a plane curve of degree {degree(section)}, the same degree as the surface{degree(section) < degree(p) ? ' at most' : ''}. In the whole plane it has {words(c.closed, 'closed loop')}, {words(c.unbounded, 'branch', 'branches')} that run off to infinity{c.isolated ? ` and ${words(c.isolated, 'isolated point')}` : ''}.{' '}
              {c.singular.length ? `It has ${words(c.singular.length, 'singular point')}, ringed in red: the plane passes through a singular point of the surface, or just touches it there.` : 'The curve is smooth.'}
            </p>
          ) : (
            <p>{curve.message}</p>
          )}
          <p className="mt-2 overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground"><MathText>{text(section, 'uv', { max: 6 })}</MathText></p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
