'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { axisCrossing, lensmaker, sphericalLens, trace, type Vec } from '@/lib/waves/rays';
import { glassIndex } from '@/lib/waves/dispersion';
import { wavelengthColour } from '@/lib/waves/colour';
import { CanvasBox, INK, disc, fmt, label, line, polyline, useCanvas } from '../shared/kit';

/**
 * A real glass lens with spherical faces, ray by ray. Parallel light refracts at both surfaces by
 * Snell's law with the measured index of N-BK7 glass. The outer rays cross early (spherical
 * aberration) and blue crosses before red (chromatic aberration); the inset shows the blur.
 */

type Shape = 'both' | 'front' | 'back';
const F = 100; // mm, nominal focal length
const HALF = 26; // mm, half-height of the glass

/** Radii giving focal length F at 587.6 nm for each shape. A flat face is a very large radius. */
function radii(shape: Shape): [number, number, number] {
  const n = glassIndex(587.6);
  const FLAT = 1e7;
  if (shape === 'both') {
    // Solve the thick-lens equation for equal radii by bisection.
    let lo = 40;
    let hi = 300;
    const d = 16;
    for (let i = 0; i < 80; i++) {
      const R = (lo + hi) / 2;
      if (lensmaker(n, R, -R, d) < F) lo = R;
      else hi = R;
    }
    return [lo, -lo, d];
  }
  const R = F * (n - 1);
  return shape === 'front' ? [R, -FLAT, 9] : [FLAT, -R, 9];
}

const COLOURS = [450, 550, 650];

interface Ray {
  y: number;
  nm: number;
  points: Vec[];
  dir: Vec;
  cross: number;
}

export function AberrationDemo() {
  const [shape, setShape] = useState<Shape>('both');
  const [aperture, setAperture] = useState(22);
  const [light, setLight] = useState<'green' | 'white'>('green');

  const data = useMemo(() => {
    const [R1, R2, d] = radii(shape);
    const nms = light === 'green' ? [550] : COLOURS;
    const rays: Ray[] = [];
    for (const nm of nms) {
      const lens = sphericalLens(0, R1, R2, d, glassIndex(nm), HALF);
      for (let k = -8; k <= 8; k++) {
        if (k === 0) continue;
        const y = (aperture * k) / 8;
        const r = trace([-60, y], [1, 0], lens, { escapeLength: 1 });
        if (r.events.length !== 2 || r.events.some((e) => e.kind !== 'refract')) continue;
        const last = r.points[r.points.length - 2];
        rays.push({ y, nm, points: r.points.slice(0, -1), dir: r.direction, cross: axisCrossing(last, r.direction) });
      }
    }
    // Paraxial focus for green light, from a ray very close to the axis.
    const g = trace([-60, 0.01], [1, 0], sphericalLens(0, R1, R2, d, glassIndex(550), HALF), { escapeLength: 1 });
    const paraxial = axisCrossing(g.points[g.points.length - 2], g.direction);
    const heightAt = (r: Ray, x: number) => {
      const p = r.points[r.points.length - 1];
      return p[1] + ((x - p[0]) * r.dir[1]) / r.dir[0];
    };
    // Best focus: the screen position where the largest ray height is smallest.
    let best = { x: paraxial, r: Infinity };
    for (let x = paraxial - 30; x <= paraxial + 5; x += 0.05) {
      let worst = 0;
      for (const r of rays) worst = Math.max(worst, Math.abs(heightAt(r, x)));
      if (worst < best.r) best = { x, r: worst };
    }
    return { R1, R2, d, rays, paraxial, best, heightAt };
  }, [shape, aperture, light]);

  const outer = data.rays.filter((r) => r.nm === 550 && r.y > 0).pop();
  const colourShift = useMemo(() => {
    const at = (nm: number) => lensmaker(glassIndex(nm), data.R1, data.R2, data.d);
    return at(650) - at(450);
  }, [data]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const topH = height * 0.56;
      const s = Math.min((width - 16) / 168, topH / 62);
      const X = (x: number) => 8 + (x + 40) * s;
      const cy = topH / 2;
      const Y = (y: number) => cy - y * s;
      line(ctx, 0, cy, width, cy, INK.grid, 1, [4, 4]);
      const colour = (nm: number) => (light === 'green' ? INK.measured : wavelengthColour(nm));
      // The glass outline.
      const face = (R: number, vertex: number) => {
        const pts: [number, number][] = [];
        for (let j = -30; j <= 30; j++) {
          const y = (HALF * j) / 30;
          const sag = Math.abs(R) > 1e6 ? 0 : R - Math.sign(R) * Math.sqrt(R * R - y * y);
          pts.push([X(vertex + sag), Y(y)]);
        }
        return pts;
      };
      const outline = [...face(data.R1, -data.d / 2), ...face(data.R2, data.d / 2).reverse()];
      ctx.fillStyle = INK.glass;
      ctx.beginPath();
      outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      polyline(ctx, [...outline, outline[0]], INK.other, 1.2);
      ctx.globalAlpha = light === 'green' ? 0.8 : 0.65;
      // Carry the rays on to the edge of the picture, however wide it is.
      const xEnd = (width - 8) / s - 40 + 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, topH);
      ctx.clip();
      for (const r of data.rays) {
        polyline(ctx, [...r.points.map(([x, y]) => [X(x), Y(y)] as [number, number]), [X(xEnd), Y(data.heightAt(r, xEnd))]], colour(r.nm), 1);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      disc(ctx, X(data.paraxial), cy, 4, INK.exact);
      // Inset: the region round the focus, stretched.
      const x0 = data.paraxial - 26;
      const x1 = data.paraxial + 8;
      const iy = topH + (height - topH) / 2 + 6;
      const half = (height - topH) / 2 - 20;
      const IX = (x: number) => 10 + ((x - x0) / (x1 - x0)) * (width - 20);
      const IY = (y: number) => iy - (y / 3.2) * half;
      ctx.save();
      ctx.beginPath();
      ctx.rect(10, topH + 22, width - 20, height - topH - 32);
      ctx.clip();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(10, topH + 22, width - 20, height - topH - 32);
      line(ctx, 0, iy, width, iy, INK.grid, 1, [4, 4]);
      ctx.globalAlpha = 0.85;
      for (const r of data.rays) line(ctx, IX(x0), IY(data.heightAt(r, x0)), IX(x1), IY(data.heightAt(r, x1)), colour(r.nm), 1.3);
      ctx.globalAlpha = 1;
      line(ctx, IX(data.best.x), IY(data.best.r) - 6, IX(data.best.x), IY(-data.best.r) + 6, INK.drive, 3);
      disc(ctx, IX(data.paraxial), iy, 4.5, INK.exact);
      ctx.restore();
      label(ctx, 'close-up near the focus (heights stretched)', 10, topH + 12, INK.dim);
    },
    [data, light],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[400px] w-full sm:h-[480px]" role="img" aria-label="Parallel rays refracted by a glass lens, with a close-up of where they cross" />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'both', label: 'Both faces curved' },
            { value: 'front', label: 'Curved face first' },
            { value: 'back', label: 'Flat face first' },
          ]}
          value={shape}
          onValueChange={setShape}
          aria-label="Shape of the lens"
        />
        <OptionGroup
          options={[
            { value: 'green', label: 'Green light only' },
            { value: 'white', label: 'Blue, green and red' },
          ]}
          value={light}
          onValueChange={setLight}
          aria-label="Light used"
        />
        <LabeledSlider label="Half-width of the beam" value={aperture} displayValue={`${fmt(aperture, 0)} mm (f/${fmt(F / (2 * aperture), 1)})`} min={2} max={25} step={1} onValueChange={setAperture} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(data.paraxial, 1)} mm`} label="focus of rays near the axis" tone="teal" />
          <DemoStat value={outer ? `${fmt(outer.cross, 1)} mm` : '—'} label="focus of the outermost green ray" tone="amber" />
          <DemoStat value={`${fmt(2 * data.best.r, 2)} mm`} label="smallest blur, full width" tone="rose" />
          <DemoStat value={`${fmt(colourShift, 2)} mm`} label="red focus beyond blue focus" />
        </div>
        <DemoCallout>
          {aperture <= 8 && light === 'green' ? (
            <>With a narrow beam every ray crosses at nearly the same point, and the thin-lens formula is as good as exact. Photographers stop down a lens to sharpen it, up to the point where diffraction takes over.</>
          ) : light === 'white' ? (
            <>Glass slows blue more than red, so blue focuses {fmt(colourShift, 1)} mm closer. Bright edges get coloured fringes. Cameras pair two kinds of glass whose colour errors cancel.</>
          ) : shape === 'back' ? (
            <>The same glass turned round, with its flat face to the beam, blurs far more: all of the bending happens at one surface, at steep angles. Point the curved face at the distant light instead.</>
          ) : (
            <>
              The outer rays cross {outer ? fmt(data.paraxial - outer.cross, 1) : '—'} mm short of the inner ones, so there is no perfect focus anywhere. The red bar marks the narrowest place. Splitting the bending evenly between the faces helps, and so does a
              narrower beam.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Lens of Schott N-BK7 glass with spherical faces, focal length {F} mm at 588 nm, traced in one plane with Snell’s law at each face. Distances to the focus are from the middle of the lens. The teal dot is the focus for
          rays near the axis.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
