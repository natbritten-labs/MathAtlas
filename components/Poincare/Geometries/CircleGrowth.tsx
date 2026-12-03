'use client';

import React, { useMemo, useState } from 'react';
import { DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { circumference, discArea, type Model } from '@/lib/poincare/geometries';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MODEL_COLOUR } from './modelPicture';

/**
 * Demo 2, second tab: a circle of radius r (measured inside the space) in each geometry, and its
 * circumference as r grows: 2π sin r on the unit sphere, 2πr in the plane, 2π sinh r in the hyperbolic
 * plane.
 */

const MODELS: Model[] = ['spherical', 'flat', 'hyperbolic'];
const R_MAX = Math.PI;
const FORMULA: Record<Model, string> = { spherical: '2π sin r', flat: '2πr', hyperbolic: '2π sinh r' };

function drawSphere(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, r: number) {
  const tilt = (22 * Math.PI) / 180;
  const project = (colat: number, phi: number) => {
    const X = Math.sin(colat) * Math.cos(phi);
    const Y = Math.cos(colat);
    const Z = Math.sin(colat) * Math.sin(phi);
    return { x: cx + R * X, y: cy - R * (Y * Math.cos(tilt) - Z * Math.sin(tilt)), front: Y * Math.sin(tilt) + Z * Math.cos(tilt) >= 0 };
  };
  const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0.06)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // The circle of points at distance r from the north pole, front half solid, back half dashed.
  ctx.strokeStyle = MODEL_COLOUR.spherical;
  ctx.lineWidth = 2.5;
  const n = 120;
  for (let i = 0; i < n; i++) {
    const a = project(r, (2 * Math.PI * i) / n);
    const b = project(r, (2 * Math.PI * (i + 1)) / n);
    ctx.setLineDash(a.front ? [] : [3, 4]);
    ctx.globalAlpha = a.front ? 1 : 0.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  // The radius: an arc of a meridian from the pole, on the front.
  ctx.strokeStyle = INK.loop;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const p = project((r * i) / 40, Math.PI / 2);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  const pole = project(0, 0);
  disc(ctx, pole.x, pole.y, 3.5, INK.text);
}

export function CircleGrowth() {
  const [r, setR] = useState(1.2);

  const curves = useMemo(
    () =>
      MODELS.map((model) => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 300; i++) {
          const x = (R_MAX * i) / 300;
          pts.push([x, circumference(model, x)]);
        }
        return pts;
      }),
    [],
  );
  const yMax = circumference('hyperbolic', R_MAX) * 1.05;

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, R_MAX], [0, yMax], { left: 44, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2, 2.5, 3], [0, 10, 20, 30, 40, 50, 60, 70], { xLabel: 'radius r', fmtX: (v) => String(v) });
      MODELS.forEach((model, i) => drawCurve(ctx, plot, curves[i], MODEL_COLOUR[model], 2.5));
      ctx.strokeStyle = INK.loop;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(r), plot.top);
      ctx.lineTo(plot.x(r), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const model of MODELS) disc(ctx, plot.x(r), plot.y(circumference(model, r)), 5, MODEL_COLOUR[model]);
      label(ctx, 'circumference', plot.left + 6, plot.top + 10, INK.muted);
      label(ctx, '2π sinh r', plot.x(2.7) - 6, plot.y(circumference('hyperbolic', 2.7)), MODEL_COLOUR.hyperbolic, 'right');
      label(ctx, '2πr', plot.x(2.85), plot.y(2 * Math.PI * 2.85) - 10, INK.text, 'right');
      label(ctx, '2π sin r', plot.x(1.6), plot.y(2 * Math.PI) - 10, MODEL_COLOUR.spherical, 'center');
    },
    [r, curves, yMax],
  );

  const picturesRef = useCanvas(
    (ctx, width, height) => {
      const w = width / 3;
      const R = Math.max(20, Math.min(w / 2 - 10, (height - 30) / 2));
      const cy = (height - 22) / 2 + 2;
      MODELS.forEach((model, i) => {
        const cx = w * i + w / 2;
        if (model === 'spherical') drawSphere(ctx, cx, cy, R, r);
        else if (model === 'flat') {
          const k = R / R_MAX;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
          ctx.lineWidth = 1;
          for (let g = -3; g <= 3; g++) {
            ctx.beginPath();
            ctx.moveTo(cx + g * k, cy - R);
            ctx.lineTo(cx + g * k, cy + R);
            ctx.moveTo(cx - R, cy + g * k);
            ctx.lineTo(cx + R, cy + g * k);
            ctx.stroke();
          }
          ctx.strokeStyle = MODEL_COLOUR.flat;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(0.5, r * k), 0, 2 * Math.PI);
          ctx.stroke();
          ctx.strokeStyle = INK.loop;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy - r * k);
          ctx.stroke();
          disc(ctx, cx, cy, 3.5, INK.text);
        } else {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
          ctx.beginPath();
          ctx.arc(cx, cy, R, 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          const rr = Math.tanh(r / 2) * R;
          ctx.strokeStyle = MODEL_COLOUR.hyperbolic;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(0.5, rr), 0, 2 * Math.PI);
          ctx.stroke();
          ctx.strokeStyle = INK.loop;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy - rr);
          ctx.stroke();
          disc(ctx, cx, cy, 3.5, INK.text);
        }
        label(ctx, `C = ${circumference(model, r).toFixed(2)}`, cx, height - 8, MODEL_COLOUR[model] === INK.flat ? INK.text : MODEL_COLOUR[model], 'center');
      });
    },
    [r],
  );

  const flatC = circumference('flat', r);

  return (
    <div className="space-y-4 p-4">
      <canvas ref={picturesRef} className="block h-[190px] w-full rounded-md" aria-label="A circle of the chosen radius on a sphere, in the plane and in the Poincaré disc" />
      <canvas ref={plotRef} className="block h-[260px] w-full rounded-md" aria-label="Circumference against radius in the three geometries" />
      <LabeledSlider label="Radius r" value={r} min={0} max={R_MAX} step={0.01} displayValue={r.toFixed(2)} onValueChange={setR} />
      <div className="grid grid-cols-3 gap-3">
        {MODELS.map((model) => {
          const c = circumference(model, r);
          return (
            <DemoStat
              key={model}
              value={c.toFixed(2)}
              label={`${FORMULA[model]}${r > 0 && model !== 'flat' ? ` (${(c / flatC).toFixed(2)} × flat)` : ''}`}
              tone={model === 'spherical' ? 'rose' : model === 'hyperbolic' ? 'teal' : undefined}
            />
          );
        })}
        {MODELS.map((model) => (
          <DemoStat key={`a-${model}`} value={discArea(model, r).toFixed(2)} label={`area inside, ${model === 'flat' ? 'flat' : model}`} />
        ))}
      </div>
      <Legend>
        <Key colour={INK.spherical}>sphere, curvature +1</Key>
        <Key colour={INK.flat}>plane</Key>
        <Key colour={INK.hyperbolic}>hyperbolic plane, curvature −1</Key>
        <Key colour={INK.loop}>the radius r, measured inside the space</Key>
      </Legend>
      <DemoNote>
        On the sphere the circle is largest at r = π/2 (the equator) and shrinks to a point at r = π, the opposite pole. In the hyperbolic plane the circumference grows
        like e<sup>r</sup>: at r = 3 it is about 3.4 times the flat value, at r = 10 over 1000 times. Someone inside the space could measure this with a rope.
      </DemoNote>
    </div>
  );
}
