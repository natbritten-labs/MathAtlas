'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { glassIndex, prismDeviation, prismMinimumDeviation } from '@/lib/waves/dispersion';
import { trace, type Surface, type Vec } from '@/lib/waves/rays';
import { wavelengthColour } from '@/lib/waves/colour';
import { CanvasBox, DEG, INK, Key, Legend, drawAxes, drawCurve, disc, fmt, label, makePlot, polyline, useCanvas } from '../shared/kit';

/**
 * White light through a glass prism: thirty-odd wavelengths traced through both faces with the
 * measured index of the glass. The true spread is about a degree, so a switch widens the glass's
 * dispersion for the picture only; every number uses the real index.
 */

const NMS = Array.from({ length: 36 }, (_, i) => 400 + i * 8.5);
const D_LINE = 589;

export function PrismDemo() {
  const [apex, setApex] = useState(60);
  const [inc, setInc] = useState(49);
  const [wide, setWide] = useState(true);

  const A = apex * DEG;
  const i = inc * DEG;
  const n = glassIndex(D_LINE);

  // Apex at the top. Side length 1; the left face is hit at its middle.
  const geometry = useMemo(() => {
    const half = Math.sin(A / 2);
    const h = Math.cos(A / 2);
    const top: Vec = [0, h / 2];
    const left: Vec = [-half, -h / 2];
    const right: Vec = [half, -h / 2];
    const hit: Vec = [(top[0] + left[0]) / 2, (top[1] + left[1]) / 2];
    // Outward normal of the left face, and an incoming direction at angle i to it, from below.
    const nl: Vec = [-h, half];
    const c = Math.cos(i);
    const s = Math.sin(i);
    const t: Vec = [half, h]; // up the left face
    const d: Vec = [-nl[0] * c + t[0] * s, -nl[1] * c + t[1] * s];
    const start: Vec = [hit[0] - 1.2 * d[0], hit[1] - 1.2 * d[1]];
    const surfaces = (index: number): Surface[] => [
      // Front is to the right of a → b, so go round clockwise... with the glass on the left.
      { kind: 'segment', a: top, b: left, front: 1, back: index },
      { kind: 'segment', a: right, b: top, front: 1, back: index },
      { kind: 'segment', a: left, b: right, front: 1, back: index, absorber: true },
    ];
    return { top, left, right, start, d, surfaces };
  }, [A, i]);

  const rays = useMemo(
    () =>
      NMS.map((nm) => {
        const real = glassIndex(nm);
        const index = wide ? n + (real - n) * 6 : real;
        const r = trace(geometry.start, geometry.d, geometry.surfaces(index), { escapeLength: 4 });
        return { nm, r };
      }),
    [geometry, n, wide],
  );
  const traced = useMemo(() => {
    const at = (nm: number) => {
      const r = trace(geometry.start, geometry.d, geometry.surfaces(glassIndex(nm)), { escapeLength: 1 });
      if (!r.escaped || r.events.length !== 2 || r.events.some((e) => e.kind !== 'refract')) return NaN;
      const [a, b] = [geometry.d, r.direction];
      return Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1]));
    };
    return { yellow: at(D_LINE), violet: at(400), red: at(700) };
  }, [geometry]);
  const least = prismMinimumDeviation(A, n);
  const atLeast = (A + least) / 2 / DEG;

  const ref = useCanvas(
    (ctx, width, height) => {
      const ph = height * 0.58;
      const s = Math.min(width / 3.1, ph / 1.35);
      const X = (x: number) => width * 0.42 + x * s;
      const Y = (y: number) => ph * 0.5 - y * s;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, ph);
      ctx.clip();
      const { top, left, right } = geometry;
      ctx.fillStyle = INK.glass;
      ctx.beginPath();
      ctx.moveTo(X(top[0]), Y(top[1]));
      ctx.lineTo(X(left[0]), Y(left[1]));
      ctx.lineTo(X(right[0]), Y(right[1]));
      ctx.closePath();
      ctx.fill();
      polyline(ctx, [top, left, right, top].map(([x, y]) => [X(x), Y(y)] as [number, number]), INK.other, 1.5);
      ctx.globalCompositeOperation = 'lighter';
      for (const { nm, r } of rays) {
        const pts = r.points.map(([x, y]) => [X(x), Y(y)] as [number, number]);
        ctx.globalAlpha = 0.5;
        polyline(ctx, pts.slice(1), wavelengthColour(nm), 1.8);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      // The incoming ray, carried back to the edge of the picture.
      const p0 = rays[0].r.points;
      const back = X(p0[0][0]) / (X(p0[1][0]) - X(p0[0][0]));
      polyline(ctx, [[0, Y(p0[0][1]) - back * (Y(p0[1][1]) - Y(p0[0][1]))], [X(p0[1][0]), Y(p0[1][1])]], '#ffffff', 4);
      ctx.restore();
      label(ctx, 'white light', Math.max(8, X(p0[0][0]) + 4), Y(p0[0][1]) + 16, '#ffffff');
      const plot = makePlot(width, height, [20, 90], [20, 75], { left: 44, right: 14, top: ph + 26, bottom: 40 });
      drawAxes(ctx, plot, [20, 40, 60, 80], [30, 50, 70], { xLabel: 'angle of incidence', fmtX: (v) => `${v}°`, fmtY: (v) => `${v}°` });
      for (const nm of [430, 530, 650]) {
        const pts: [number, number][] = [];
        for (let a = 20; a <= 90; a += 0.5) pts.push([a, prismDeviation(Math.min(a, 89.9) * DEG, A, glassIndex(nm)) / DEG]);
        drawCurve(ctx, plot, pts, wavelengthColour(nm), 2);
      }
      if (Number.isFinite(traced.yellow) && traced.yellow / DEG <= 75) disc(ctx, plot.x(inc), plot.y(traced.yellow / DEG), 6, INK.measured);
      label(ctx, 'total turn of the light', plot.left, ph + 12, INK.dim);
    },
    [rays, geometry, traced, A, inc],
  );

  const ok = Number.isFinite(traced.yellow);
  const spread = (traced.violet - traced.red) / DEG;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[420px] w-full" role="img" aria-label="White light entering a glass prism and leaving as a spectrum" />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Angle of incidence" value={inc} displayValue={`${inc}°`} min={20} max={85} step={0.5} onValueChange={setInc} />
        <LabeledSlider label="Angle at the top of the prism" value={apex} displayValue={`${apex}°`} min={45} max={70} step={1} onValueChange={setApex} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setInc(Math.round(atLeast * 2) / 2)}>Least turn</ActionButton>
          <ToggleButton pressed={wide} onPressedChange={setWide}>
            Widen the colours 6× in the picture
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={ok ? `${fmt(traced.yellow / DEG, 2)}°` : 'trapped'} label="turn of yellow light, traced" tone="amber" />
          <DemoStat value={`${fmt(least / DEG, 2)}°`} label="least possible turn" tone="teal" />
          <DemoStat value={Number.isFinite(spread) ? `${fmt(spread, 2)}°` : '—'} label="true spread, violet to red" />
          <DemoStat value={`${fmt(glassIndex(400), 4)} / ${fmt(glassIndex(700), 4)}`} label="index, violet / red" className="[&>*:first-child]:text-sm" />
        </div>
        <DemoCallout>
          {!ok ? (
            <>At this angle yellow light meets the second face beyond the critical angle and is trapped inside. Raise the angle of incidence.</>
          ) : Math.abs(inc - atLeast) < 1.5 ? (
            <>The light now crosses the prism symmetrically and is turned as little as it can be, {fmt(least / DEG, 1)}°. Measuring this least angle is the classic way to find the index of a glass: n = sin((A + D)/2) / sin(A/2).</>
          ) : (
            <>Violet has the higher index, so it is bent more at both faces. The colours were in the white light all along; the glass only sends them different ways.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured} dot>
            this ray (yellow, 589 nm)
          </Key>
        </Legend>
        <DemoNote>
          Schott N-BK7 glass, index from the maker’s formula via refractiveindex.info. The curves are the exact turn for 430, 530 and 650 nm. With the widening on, the picture uses six times the true difference in index between colours;
          the numbers and curves never do.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
