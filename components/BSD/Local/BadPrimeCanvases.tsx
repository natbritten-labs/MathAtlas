'use client';

import React from 'react';
import type { Curve, RPoint } from '@/lib/bsd/curve';
import type { ReductionPicture } from '@/lib/bsd/local';
import { INK, disc, label, useCanvas } from '../shared/canvas';

/**
 * The two pictures of "At a Bad Prime": the curve mod p on the 𝔽_p grid (or a window of it
 * centred on the singular point when p is large), and the special fibre of the Néron model,
 * a cycle of n lines with the ones carrying points over 𝔽_p lit.
 */

export interface LabelledPoint {
  name: string;
  point: RPoint;
  kind: 'O' | 'torsion' | 'generator';
}

const GRID_WHOLE = 61;
const WINDOW_HALF = 20;

const modp = (v: number, p: number) => ((v % p) + p) % p;

export function GridCanvas({
  E,
  p,
  picture,
  grid,
  highlight,
}: {
  E: Curve;
  p: number;
  picture: ReductionPicture;
  grid: { x: number; y: number }[];
  highlight: { name: string; at: { x: number; y: number } | null } | null;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const whole = p <= GRID_WHOLE;
      const size = whole ? p : 2 * WINDOW_HALF + 1;
      const ox = whole ? 0 : picture.singular.x - WINDOW_HALF;
      const oy = whole ? 0 : picture.singular.y - WINDOW_HALF;
      const top = 26;
      const bottom = 22;
      const side = 30;
      const cell = Math.max(2, Math.min((width - 2 * side) / size, (height - top - bottom) / size));
      const left = (width - cell * size) / 2;
      const base = top + cell * size;
      const col = (x: number) => modp(x - ox, p);
      const row = (y: number) => modp(y - oy, p);
      const inWindow = (x: number, y: number) => col(x) < size && row(y) < size;
      const cx = (x: number) => left + (col(x) + 0.5) * cell;
      const cy = (y: number) => base - (row(y) + 0.5) * cell;

      // Frame and faint grid.
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, cell * size, cell * size);
      if (size <= 31) {
        ctx.beginPath();
        for (let i = 1; i < size; i++) {
          ctx.moveTo(left + i * cell, top);
          ctx.lineTo(left + i * cell, base);
          ctx.moveTo(left, top + i * cell);
          ctx.lineTo(left + size * cell, top + i * cell);
        }
        ctx.stroke();
      }
      ctx.restore();

      const S = picture.singular;
      // Tangent lines at the singular point, as lines over 𝔽_p: the cells (x₀ + u, y₀ + m·u).
      for (const m of picture.slopes ?? []) {
        const span = whole ? Array.from({ length: p }, (_, u) => u) : Array.from({ length: size }, (_, u) => u - WINDOW_HALF);
        ctx.fillStyle = 'rgba(163, 230, 53, 0.28)';
        for (const u of span) {
          const x = modp(S.x + u, p);
          const y = modp(S.y + m * u, p);
          if (!inWindow(x, y)) continue;
          ctx.fillRect(left + col(x) * cell + 0.5, base - (row(y) + 1) * cell + 0.5, cell - 1, cell - 1);
        }
        // The direction itself, a short straight stroke through the node.
        const ms = m > p / 2 ? m - p : m;
        const len = Math.hypot(1, ms);
        const reach = Math.max(14, 3.5 * cell);
        const dx = reach / len;
        const dy = (reach / len) * ms;
        ctx.save();
        ctx.strokeStyle = INK.tamagawa;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx(S.x) - dx, cy(S.y) + dy);
        ctx.lineTo(cx(S.x) + dx, cy(S.y) - dy);
        ctx.stroke();
        ctx.restore();
      }

      // The points of the reduced curve.
      const r = Math.max(1.4, Math.min(4, cell * 0.32));
      for (const q of grid) {
        if (!inWindow(q.x, q.y)) continue;
        disc(ctx, cx(q.x), cy(q.y), r, INK.modp);
      }
      // The singular point.
      ctx.save();
      ctx.strokeStyle = INK.tamagawa;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx(S.x), cy(S.y), Math.max(6, cell * 0.85), 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      const nodeText =
        picture.kind === 'split' ? 'node: two tangents in 𝔽_p' : picture.kind === 'non-split' ? 'node: tangents only over 𝔽_{p²}' : 'cusp: one tangent';
      const sx = cx(S.x);
      const sy = cy(S.y);
      label(ctx, `(${S.x}, ${S.y}) ${nodeText}`, sx + (sx > width / 2 ? -12 : 12), sy - Math.max(10, cell), INK.tamagawa, sx > width / 2 ? 'right' : 'left');

      // The point being walked.
      if (highlight) {
        if (highlight.at && inWindow(highlight.at.x, highlight.at.y)) {
          const hx = cx(highlight.at.x);
          const hy = cy(highlight.at.y);
          ctx.save();
          ctx.strokeStyle = INK.sum;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, Math.max(5, cell * 0.6), 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
          disc(ctx, hx, hy, r + 1, INK.sum);
          label(ctx, highlight.name, hx + 8, hy + 10, INK.sum);
        } else {
          label(ctx, highlight.at ? `${highlight.name} reduces outside this window` : `${highlight.name} reduces to O`, width - 8, top - 12, INK.sum, 'right');
        }
      }

      // Edge labels.
      label(ctx, whole ? '0' : String(modp(ox, p)), left, base + 11, INK.dim, 'center');
      label(ctx, String(modp(ox + size - 1, p)), left + size * cell, base + 11, INK.dim, 'center');
      label(ctx, 'x', left + (size * cell) / 2, base + 11, INK.dim, 'center');
      label(ctx, whole ? '0' : String(modp(oy, p)), left - 4, base, INK.dim, 'right');
      label(ctx, String(modp(oy + size - 1, p)), left - 4, top + 2, INK.dim, 'right');
      label(ctx, `the curve mod ${p}${whole ? '' : ', a window round the singular point'}`, 8, 11, INK.dim);
    },
    [E, p, picture, grid, highlight?.name, highlight?.at?.x, highlight?.at?.y, highlight === null],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full rounded-lg sm:h-[380px]"
      aria-label="The points of the curve modulo p on a grid, with the singular point ringed and the tangent lines through it shaded when they are defined over the integers mod p."
    />
  );
}

/** Where component i of an n-cycle runs, as a polyline, and a point at fraction t along it. */
function componentGeometry(n: number, i: number, cx: number, cy: number, r: number): { path: [number, number][]; at: (t: number) => [number, number]; outward: [number, number] } {
  if (n === 1) {
    // A nodal cubic (x, y) = (t² − 1, t(t² − 1)) with its loop hanging below the node.
    const point = (t: number): [number, number] => [cx + 2.4 * r * t * (t * t - 1), cy - 0.9 * r + 1.8 * r * (1 - t * t)];
    const path: [number, number][] = [];
    for (let k = 0; k <= 120; k++) path.push(point(-1.3 + (2.6 * k) / 120));
    return { path, at: (t) => point(-0.85 + 1.7 * t), outward: [0, 1] };
  }
  if (n === 2) {
    const sign = i === 0 ? 1 : -1;
    const A: [number, number] = [cx, cy - r];
    const B: [number, number] = [cx, cy + r];
    const C: [number, number] = [cx + sign * 1.3 * r, cy];
    const bez = (t: number): [number, number] => [
      (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0],
      (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1],
    ];
    const path: [number, number][] = [];
    for (let k = -8; k <= 108; k++) path.push(bez(k / 100));
    return { path, at: (t) => bez(0.2 + 0.6 * t), outward: [sign, 0] };
  }
  // A polygon of n lines, component 0 along the bottom, each extended past its corners.
  const mid = Math.PI / 2 + (2 * Math.PI * i) / n;
  const a0 = mid - Math.PI / n;
  const a1 = mid + Math.PI / n;
  const P0: [number, number] = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
  const P1: [number, number] = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  const lerp = (t: number): [number, number] => [P0[0] + t * (P1[0] - P0[0]), P0[1] + t * (P1[1] - P0[1])];
  return { path: [lerp(-0.18), lerp(1.18)], at: (t) => lerp(0.2 + 0.6 * t), outward: [Math.cos(mid), Math.sin(mid)] };
}

export function CycleCanvas({
  n,
  lit,
  points,
  components,
  highlight,
}: {
  n: number;
  lit: number[];
  points: LabelledPoint[];
  components: number[];
  highlight: { name: string; component: number } | null;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 8;
      const r = Math.max(40, Math.min(width, height) * (n <= 2 ? 0.3 : 0.34));
      const stroke = (path: [number, number][], colour: string, w: number, dash: number[] = []) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.setLineDash(dash);
        ctx.beginPath();
        path.forEach(([x, y], k) => (k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.restore();
      };
      const geometry = Array.from({ length: n }, (_, i) => componentGeometry(n, i, cx, cy, r));
      if (highlight) stroke(geometry[highlight.component]?.path ?? [], 'rgba(251, 113, 133, 0.45)', 10);
      geometry.forEach((g, i) => {
        const on = lit.includes(i);
        stroke(g.path, on ? INK.tamagawa : INK.muted, on ? 3 : 1.5, on ? [] : [5, 4]);
        if (n <= 24) {
          const [mx, my] = g.at(0.5);
          const off = n <= 2 ? 22 : 16;
          label(ctx, String(i), mx + g.outward[0] * off, my + g.outward[1] * off, on ? INK.tamagawa : INK.dim, 'center');
        }
      });

      // The rational points, spread along their components.
      const byComponent = new Map<number, number[]>();
      components.forEach((c, k) => byComponent.set(c, [...(byComponent.get(c) ?? []), k]));
      byComponent.forEach((list, c) => {
        const g = geometry[c];
        if (!g) return;
        list.forEach((k, j) => {
          const t = list.length === 1 ? 0.5 : j / (list.length - 1);
          const [x, y] = g.at(t);
          const q = points[k];
          const colour = q.kind === 'torsion' ? INK.torsion : q.kind === 'generator' ? INK.generator : INK.text;
          disc(ctx, x, y, 5.5, INK.background);
          disc(ctx, x, y, 4, colour);
          // Names go inside the cycle, component numbers outside.
          label(ctx, q.name, x - g.outward[0] * 14, y - g.outward[1] * 14, colour, 'center');
        });
      });
      if (highlight) {
        const g = geometry[highlight.component];
        if (g) {
          const [x, y] = g.at(0.5);
          label(ctx, `${highlight.name} is here`, x + g.outward[0] * 40, y + g.outward[1] * 40, INK.sum, 'center');
        }
      }
      label(ctx, `special fibre of the Néron model: type I_${n}, ${lit.length} lit`, 8, 11, INK.dim);
      if (n >= 2) label(ctx, '0 = the identity component', 8, height - 10, INK.dim);
    },
    [n, lit, points, components, highlight?.name, highlight?.component, highlight === null],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full rounded-lg sm:h-[380px]"
      aria-label="The special fibre of the Néron model: a cycle of lines, with the lines that carry points over the integers mod p drawn bright, and the rational points placed on the lines they reduce to."
    />
  );
}
