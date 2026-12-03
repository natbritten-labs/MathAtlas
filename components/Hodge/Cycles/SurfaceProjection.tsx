'use client';

import React from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import type { C2, Quadrature } from '@/lib/hodge/cycles';
import { INK, useCanvas } from '../shared/canvas';

/**
 * A surface in ℂ² = ℝ⁴ drawn by a linear projection onto the screen: each of the four real axes
 * Re z₁, Im z₁, Re z₂, Im z₂ goes to a fixed direction (shown in the corner), after an optional turn of
 * ℝ⁴ by the angle φ in the planes (Re z₁, Im z₂) and (Im z₁, Re z₂). Each triangle of the quadrature is
 * filled by its share of the integral of dz₁ ∧ dz₂: hue for the phase, brightness for the size, a quiet
 * fuchsia where the share is zero. Triangles not yet summed (during a sweep) are drawn as outlines.
 */

const AXES: { name: string; dir: Vec }[] = [
  { name: 'Re z_1', dir: vec(1, 0) },
  { name: 'Im z_1', dir: vec(0.35, 0.75) },
  { name: 'Re z_2', dir: vec(-0.25, 0.9) },
  { name: 'Im z_2', dir: vec(0.8, 0.3) },
];

function project(p: C2, phi: number): Vec {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const r1 = c * p[0].re - s * p[1].im;
  const i2 = s * p[0].re + c * p[1].im;
  const i1 = c * p[0].im - s * p[1].re;
  const r2 = s * p[0].im + c * p[1].re;
  const coords = [r1, i1, r2, i2];
  let x = 0;
  let y = 0;
  for (let k = 0; k < 4; k++) {
    x += coords[k] * AXES[k].dir.x;
    y += coords[k] * AXES[k].dir.y;
  }
  return vec(x, y);
}

function shareColour(re: number, im: number, ref: number): string {
  const size = Math.hypot(re, im);
  if (!(ref > 1e-12) || size < 1e-12) return 'rgba(232, 121, 249, 0.2)';
  const hue = ((Math.atan2(im, re) * 180) / Math.PI + 360) % 360;
  const light = 22 + 40 * Math.min(1, size / ref);
  return `hsl(${hue.toFixed(0)}, 85%, ${light.toFixed(0)}%)`;
}

export function SurfaceProjection({
  quadrature,
  phi,
  swept,
  U,
  V,
}: {
  quadrature: Quadrature | null;
  phi: number;
  /** how many triangles have been summed so far; all of them when null */
  swept: number | null;
  U: C2;
  V: C2;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      if (!quadrature) return;
      const pts = quadrature.points.map((p) => project(p, phi));
      let xMin = Infinity;
      let xMax = -Infinity;
      let yMin = Infinity;
      let yMax = -Infinity;
      for (const p of pts) {
        xMin = Math.min(xMin, p.x);
        xMax = Math.max(xMax, p.x);
        yMin = Math.min(yMin, p.y);
        yMax = Math.max(yMax, p.y);
      }
      xMin = Math.min(xMin, 0);
      yMin = Math.min(yMin, 0);
      const span = Math.max(xMax - xMin, yMax - yMin, 0.5);
      const pad = 0.14 * span;
      const b = makeBoard(ctx, width, height, { xMin: xMin - pad, xMax: xMax + pad, yMin: yMin - pad * 1.6, yMax: yMax + pad });

      const n = quadrature.faces.length;
      const done = swept === null ? n : Math.max(0, Math.min(n, swept));
      const refSize = quadrature.largest;
      const fine = Math.sqrt(n / 2) <= 16;
      for (let k = 0; k < n; k++) {
        const f = quadrature.faces[k];
        const tri = [pts[f.a], pts[f.b], pts[f.c]];
        if (k < done) b.polygon(tri, { fill: shareColour(f.value.re, f.value.im, refSize), colour: fine ? 'rgba(15, 23, 42, 0.55)' : 'transparent', width: 0.6 });
        else b.polygon(tri, { colour: 'rgba(148, 163, 184, 0.18)', width: 0.6 });
      }
      // The spanning vectors from the origin.
      const o = project([{ re: 0, im: 0 }, { re: 0, im: 0 }], phi);
      b.arrow(o, project(U, phi), INK.loopA, 2.5);
      b.arrow(o, project(V, phi), INK.loopB, 2.5);
      b.text(project(U, phi), 'U', { colour: INK.loopA, dx: 6, dy: -6 });
      b.text(project(V, phi), 'V', { colour: INK.loopB, dx: 6, dy: -6 });

      // The axis key: where each real axis of ℂ² points on the screen.
      const ox = 46;
      const oy = height - 40;
      ctx.lineWidth = 1.5;
      for (const axis of AXES) {
        // The image of each unit axis vector after the turn.
        const unit: Record<string, C2> = {
          'Re z_1': [{ re: 1, im: 0 }, { re: 0, im: 0 }],
          'Im z_1': [{ re: 0, im: 1 }, { re: 0, im: 0 }],
          'Re z_2': [{ re: 0, im: 0 }, { re: 1, im: 0 }],
          'Im z_2': [{ re: 0, im: 0 }, { re: 0, im: 1 }],
        };
        const d = project(unit[axis.name], phi);
        const ex = ox + 26 * d.x;
        const ey = oy - 26 * d.y;
        ctx.strokeStyle = INK.muted;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        b.text(b.toWorld(ex, ey), axis.name, { colour: INK.muted, dx: d.x >= 0 ? 3 : -3, dy: d.y >= 0 ? -3 : 10, align: d.x >= 0 ? 'left' : 'right', font: '10px ui-sans-serif, system-ui, sans-serif' });
      }
      b.text(b.toWorld(width - 8, height - 10), 'a projection of ℂ² = ℝ⁴', { colour: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [quadrature, phi, swept, U, V],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full"
      aria-label="The chosen surface in the four-dimensional space ℂ², drawn by a projection onto the screen. It is cut into triangles, each coloured by its share of the integral of dz₁ ∧ dz₂: faint fuchsia where the share is zero, bright colours where it is not. Arrows U and V are the two lattice vectors that span the surface."
    />
  );
}
