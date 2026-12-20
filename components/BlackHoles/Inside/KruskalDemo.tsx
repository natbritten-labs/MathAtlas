'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { kruskalFall, kruskalPoint, kruskalProduct, penrose } from '@/lib/black-holes/inside';
import { etaAtProperTime, properFallTime } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, fmt, label, polyline, useCanvas } from '../shared/kit';

/**
 * A fall from rest at R drawn on the Kruskal diagram, where light always moves at 45°, or on its
 * Penrose compactification, which brings infinity to a finite edge. The marker moves along the fall
 * by proper time; two light rays leave it.
 */

type View = 'kruskal' | 'penrose';
const VIEWS = [
  { value: 'kruskal', label: 'Kruskal' },
  { value: 'penrose', label: 'Penrose' },
] as const;

/** Map (U, V) to the drawn (x, y): Kruskal X = (V − U)/2, T = (V + U)/2, or the Penrose pair. */
function toView(view: View, U: number, V: number): [number, number] {
  return view === 'kruskal' ? [(V - U) / 2, (V + U) / 2] : penrose(U, V);
}

/** Curves of constant r in (U, V): UV = p, as a list of points on the branch with V > 0. */
function constantR(r: number, n = 240): [number, number][] {
  const p = kruskalProduct(r);
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const s = -9 + (18 * i) / n;
    // V = √|p| e^s, U = p/V: covers the branch in regions I (p < 0) and II (p > 0).
    const V = Math.sqrt(Math.abs(p)) * Math.exp(s);
    pts.push([p / V, V]);
  }
  return pts;
}

export function KruskalDemo() {
  const [view, setView] = useState<View>('penrose');
  const [R, setR] = useState(5);
  const [frac, setFrac] = useState(0.55);
  const total = properFallTime(R);
  const tau = frac * total;
  const here = kruskalPoint(R, etaAtProperTime(R, tau));
  const inside = here.U > 0;
  const path = useMemo(() => kruskalFall(R, 500), [R]);
  const tauHorizon = useMemo(() => path.find((p) => p.U > 0)?.tau ?? total, [path, total]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const pad = 22;
      // Content box in diagram units, drawn with equal scales.
      const box = view === 'kruskal' ? { x0: -2.6, x1: 2.6, y0: -1.6, y1: 2.1 } : { x0: -Math.PI - 0.15, x1: Math.PI + 0.15, y0: -Math.PI / 2 - 0.25, y1: Math.PI / 2 + 0.35 };
      const scale = Math.min((width - 2 * pad) / (box.x1 - box.x0), (height - 2 * pad) / (box.y1 - box.y0));
      const cx = width / 2 - ((box.x0 + box.x1) / 2) * scale;
      const cy = height / 2 + ((box.y0 + box.y1) / 2) * scale;
      const px = ([x, y]: [number, number]): [number, number] => [cx + x * scale, cy - y * scale];
      const uv = (U: number, V: number) => px(toView(view, U, V));
      const curve = (pts: [number, number][]) => pts.map(([U, V]) => uv(U, V));
      // Far enough to leave the canvas: Kruskal coordinates are unbounded, Penrose ones are not.
      const BIG = view === 'kruskal' ? 50 : 1e12;

      // The black-hole interior, U > 0 and V > 0 below the singularity, shaded.
      const interior: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const V = Math.exp(-8 + (16 * i) / 200);
        interior.push(uv(1 / V, V));
      }
      interior.push(uv(0, BIG), uv(0, 0), uv(BIG, 0));
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      interior.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Horizons U = 0 and V = 0 (the parts bounding our region solid, the rest of the extension faint).
      polyline(ctx, [uv(0, 0), uv(0, BIG)], INK.horizonEdge, 1.4, [5, 4]);
      polyline(ctx, [uv(0, 0), uv(-BIG, 0)], 'rgba(148, 163, 184, 0.35)', 1, [5, 4]);
      polyline(ctx, [uv(0, 0), uv(BIG, 0)], 'rgba(148, 163, 184, 0.35)', 1, [5, 4]);
      polyline(ctx, [uv(0, 0), uv(0, -BIG)], 'rgba(148, 163, 184, 0.35)', 1, [5, 4]);
      // Future and past singularities, UV = 1.
      const sing = (sign: number) => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 300; i++) {
          const V = Math.exp(-9 + (18 * i) / 300);
          pts.push(uv(sign / V, sign * V));
        }
        return pts;
      };
      polyline(ctx, sing(1), INK.captured, 3);
      polyline(ctx, sing(-1), 'rgba(249, 115, 22, 0.35)', 2);
      if (view === 'penrose') {
        // Far away: the edges V = ∞ and U = −∞ of our region.
        polyline(ctx, [uv(0, BIG), uv(-BIG, BIG), uv(-BIG, 0)], INK.muted, 1.2);
        polyline(ctx, [uv(BIG, 0), uv(BIG, -BIG), uv(0, -BIG)], 'rgba(148, 163, 184, 0.3)', 1);
      }
      // Constant-r curves.
      for (const r of [1, 3, 6]) polyline(ctx, curve(constantR(r)), 'rgba(148, 163, 184, 0.4)', 1, [2, 4]);

      // The fall, and the marker's two light rays.
      polyline(ctx, curve(path.map((p) => [p.U, p.V])), INK.gr, 2.6);
      const outEnd: [number, number] = here.U > 0 ? [here.U, 1 / here.U] : [here.U, BIG];
      const inEnd: [number, number] = [1 / here.V, here.V];
      const ray = (a: [number, number], b: [number, number]) => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 200; i++) {
          const t = i / 200;
          // Interpolate in arctan so the Penrose picture is sampled evenly.
          const U = Math.tan(Math.atan(a[0]) + (Math.atan(b[0]) - Math.atan(a[0])) * t);
          const V = Math.tan(Math.atan(a[1]) + (Math.atan(b[1]) - Math.atan(a[1])) * t);
          pts.push([U, V]);
        }
        return curve(pts);
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      polyline(ctx, ray([here.U, here.V], outEnd), INK.light, 2);
      polyline(ctx, ray([here.U, here.V], inEnd), INK.light, 1.6, [6, 4]);
      ctx.restore();
      const [mx, my] = uv(here.U, here.V);
      disc(ctx, mx, my, 6, INK.text);

      const [sx, sy] = uv(1, 1);
      label(ctx, 'singularity', sx, sy - 10, INK.captured, 'center');
      const [hx, hy] = uv(0, view === 'kruskal' ? 1.8 : 0.8);
      label(ctx, 'horizon', hx - 6, hy, INK.dim, 'right');
      const [ox, oy] = uv(-1.2, view === 'kruskal' ? 1.4 : 0.4);
      label(ctx, 'outside', ox, oy, INK.dim, 'center');
      if (view === 'penrose') {
        const [fx, fy] = uv(-6, 6e3);
        label(ctx, 'far away', fx + 4, fy - 14, INK.muted, 'center');
      }
    },
    [view, R, frac, path, here.U, here.V],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[260px] w-full sm:h-[320px]"
          role="img"
          aria-label={`${view === 'kruskal' ? 'Kruskal' : 'Penrose'} diagram of a fall from rest at ${fmt(R, 1)} M; the marker is at r = ${fmt(here.r, 2)} M, ${inside ? 'inside' : 'outside'} the horizon`}
        />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Diagram" options={VIEWS} value={view} onValueChange={setView} />
        <LabeledSlider label="Fall from rest at" value={R} displayValue={`${fmt(R, 1)} M`} min={2.5} max={12} step={0.1} onValueChange={setR} />
        <LabeledSlider label="Proper time along the fall" value={frac} displayValue={`${fmt(tau, 2)} M of ${fmt(total, 2)} M`} min={0} max={0.999} step={0.001} onValueChange={setFrac} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(here.r, 3)} M`} label="radius" tone="teal" />
          <DemoStat value={inside ? 'inside' : 'outside'} label="the horizon" />
          <DemoStat value={`${fmt(total - tau, 3)} M`} label="proper time left" tone="amber" />
          <DemoStat value={`${fmt(total - tauHorizon, 3)} M`} label="horizon to singularity" />
        </div>
        <DemoCallout>
          {inside ? (
            <>
              Inside, both light rays from the marker end on the orange singularity. Every path a body can take lies between them, within 45° of straight up, so every path ends there too. The singularity
              is not a point ahead of you but a line across your whole future: a moment, not a place. This fall has {fmt(total - tau, 2)} M of proper time left.
            </>
          ) : (
            <>
              Outside, the solid amber ray aimed outwards still reaches far away. Move the marker along the fall: once it crosses the dashed horizon, that ray turns back to the singularity.
              {view === 'kruskal' ? ' Switch to the Penrose view to see the whole of spacetime at once.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>fall from rest</Key>
          <Key colour={INK.light}>outgoing light</Key>
          <Key colour={INK.light} dashed>
            ingoing light
          </Key>
          <Key colour={INK.captured}>singularity, r = 0</Key>
          <Key colour={INK.muted} dashed>
            r = 1, 3 and 6 M
          </Key>
        </Legend>
        <DemoNote>
          Kruskal coordinates U = T − X and V = T + X satisfy UV = (1 − r/2M) e<sup>r/2M</sup>, so radial light runs along lines of constant U or V. The fall uses the exact cycloid solution, written so it
          passes smoothly through U = 0. The Penrose view plots arctan V − arctan U across and arctan V + arctan U up. The faint parts are the rest of the eternal black hole’s extension, a white hole
          and a second exterior, which a black hole formed by collapse does not have.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
