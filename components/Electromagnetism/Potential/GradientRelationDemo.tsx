'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { contour, field, potential, type Charge, type Vec } from '@/lib/electromagnetism/charges';
import { DemoCallout, Grips, INK, Key, Legend, above, arrow, clamp, cssPoint, disc, drawAxes, drawCharge, drawCurve, fmt, line, paintGrid, panel, signed, tick, ticks, useCanvas, useOverlay } from '../shared/kit';

/** Draw any path across a field: the volts add up to the same total whichever way you go. */

const nC = 1e-9;
/** The sheet is 24 cm high. */
const TALL = 0.24;
type Preset = 'pair' | 'alike' | 'three';
const PRESETS: Record<Preset, Charge[]> = {
  pair: [{ x: -0.035, y: 0.03, q: nC }, { x: 0.035, y: -0.03, q: -nC }],
  alike: [{ x: -0.03, y: -0.02, q: nC }, { x: 0.035, y: 0.03, q: 0.6 * nC }],
  three: [{ x: 0, y: 0.055, q: nC }, { x: -0.04, y: -0.035, q: -nC }, { x: 0.045, y: -0.03, q: 0.8 * nC }],
};
/** An arc from a to b, bulging to one side. */
const bow = (a: Vec, b: Vec, bulge: number): Vec[] => Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const s = 4 * bulge * t * (1 - t);
  return [a[0] + t * (b[0] - a[0]) - s * (b[1] - a[1]), a[1] + t * (b[1] - a[1]) + s * (b[0] - a[0])];
});

interface Walk {
  /** Distance along the path, metres. */
  s: number[];
  /** −∫E·dl so far, volts. */
  v: number[];
  points: Vec[];
}
/** Add up −E·dl along a path in steps of half a millimetre or less. */
function walk(charges: readonly Charge[], path: readonly Vec[]): Walk {
  const out: Walk = { s: [0], v: [0], points: [path[0]] };
  let s = 0;
  let v = 0;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(l / 5e-4));
    for (let k = 0; k < n; k++) {
      // Simpson's rule on each short step.
      const at = (t: number) => {
        const [ex, ey] = field(charges, a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]));
        return ex * (b[0] - a[0]) + ey * (b[1] - a[1]);
      };
      v -= (at(k / n) + 4 * at((k + 0.5) / n) + at((k + 1) / n)) / (6 * n);
      s += l / n;
      out.s.push(s);
      out.v.push(v);
      out.points.push([a[0] + ((k + 1) / n) * (b[0] - a[0]), a[1] + ((k + 1) / n) * (b[1] - a[1])]);
    }
  }
  return out;
}

export function GradientRelationDemo() {
  const [preset, setPreset] = useState<Preset>('pair');
  const [A0, B0]: Vec[] = [[-0.06, -0.06], [0.06, 0.06]];
  const [paths, setPaths] = useState<Vec[][]>([bow(A0, B0, -0.52), bow(A0, B0, 0.13)]);
  const [along, setAlong] = useState(0.45);
  const [box, w, h] = useOverlay();
  const charges = PRESETS[preset];
  const stacked = w < 640;
  const map = stacked ? { w, h: h * 0.58 } : { w: w * 0.56, h };
  const s = map.h / TALL;
  const X = (x: number) => map.w / 2 + x * s;
  const Y = (y: number) => map.h / 2 - y * s;
  const inv = (x: number, y: number): Vec => [(clamp(x, 4, map.w - 4) - map.w / 2) / s, (map.h / 2 - clamp(y, 4, map.h - 4)) / s];
  const walks = useMemo(() => paths.map((p) => walk(charges, p)), [paths, charges]);
  const now = walks[walks.length - 1];
  const old = walks.length > 1 ? walks[0] : null;
  const total = now.v[now.v.length - 1];
  const k = Math.round(along * (now.s.length - 1));
  const here = now.points[k];
  const grid = useMemo(() => {
    const nx = 120;
    const ny = Math.max(20, Math.round((nx * map.h) / Math.max(1, map.w)));
    const V = new Float64Array(nx * ny);
    for (let i = 0; i < V.length; i++) V[i] = potential(charges, (((i % nx) / (nx - 1) - 0.5) * map.w) / s, ((0.5 - Math.floor(i / nx) / (ny - 1)) * map.h) / s);
    return { nx, ny, V };
  }, [charges, map.w, map.h, s]);
  const lo = Math.min(0, ...walks.flatMap((q) => q.v.filter((_, i) => i % 8 === 0)), total);
  const hi = Math.max(0, ...walks.flatMap((q) => q.v.filter((_, i) => i % 8 === 0)), total);
  const span = Math.max(20, hi - lo);
  const far = Math.max(...walks.map((q) => q.s[q.s.length - 1]), 0.02) * 100;
  const chart = panel(w, h, stacked ? { x: 0, y: h * 0.58, w, h: h * 0.42 } : { x: w * 0.56, y: 0, w: w * 0.44, h }, [0, far * 1.02], [lo - 0.12 * span, hi + 0.12 * span], { left: 54, right: 14, top: 32, bottom: 42 });

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, map.w, map.h);
      ctx.clip();
      paintGrid(ctx, grid.nx, grid.ny, { x: 0, y: 0, w: map.w, h: map.h }, (i, c) => signed(grid.V[i] / (Math.abs(grid.V[i]) + 260), c, 0.7));
      ctx.lineWidth = 1;
      for (let l = -12; l <= 12; l++) {
        ctx.strokeStyle = l === 0 ? 'rgba(226, 232, 240, 0.6)' : 'rgba(226, 232, 240, 0.24)';
        ctx.beginPath();
        for (const [a, b, c, d] of contour(grid.V, grid.nx, grid.ny, l * 40)) {
          ctx.moveTo((a / (grid.nx - 1)) * map.w, (b / (grid.ny - 1)) * map.h);
          ctx.lineTo((c / (grid.nx - 1)) * map.w, (d / (grid.ny - 1)) * map.h);
        }
        ctx.stroke();
      }
      charges.forEach((c) => drawCharge(ctx, X(c.x), Y(c.y), 11, c.q));
      const trace = (q: Walk, colour: string, width: number, dash: number[]) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        q.points.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      if (old) trace(old, INK.power, 2.5, [3, 6]);
      trace(now, INK.measured, 3.5, []);
      const [ex, ey] = field(charges, ...here);
      const e = Math.hypot(ex, ey);
      if (e > 0) {
        const l = clamp(24 * Math.log10(1 + e / 200), 14, 66);
        arrow(ctx, X(here[0]), Y(here[1]), X(here[0]) + (ex / e) * l, Y(here[1]) - (ey / e) * l, INK.E, 3);
      }
      ctx.restore();
      drawAxes(ctx, chart, ticks(0, far, stacked ? 5 : 4), ticks(lo - 0.12 * span, hi + 0.12 * span, 5), { xLabel: 'distance along the path (cm)', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'volts gained since the start');
      if (old) drawCurve(ctx, chart, old.s.map((x, i) => [x * 100, old.v[i]] as [number, number]), INK.power, 2, [3, 5]);
      drawCurve(ctx, chart, now.s.map((x, i) => [x * 100, now.v[i]] as [number, number]), INK.measured, 2.8);
      line(ctx, chart.left, chart.y(total), chart.left + chart.width, chart.y(total), INK.exact, 1.2, [6, 5]);
      disc(ctx, chart.x(now.s[k] * 100), chart.y(now.v[k]), 5.5, INK.E);
      disc(ctx, chart.x(now.s[now.s.length - 1] * 100), chart.y(total), 5, INK.measured);
      if (old) disc(ctx, chart.x(old.s[old.s.length - 1] * 100), chart.y(old.v[old.v.length - 1]), 5, INK.power);
    },
    [grid, walks, along, w, h],
  );

  const drag = useSinglePointerDrag<{ path: Vec[] }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      if (x > map.w || y > map.h) return null;
      // A new way between the same two ends: it starts from A wherever the finger lands.
      const from = paths[paths.length - 1][0];
      const p = inv(x, y);
      return { path: Math.hypot(p[0] - from[0], p[1] - from[1]) < 0.02 ? [from] : [from, p] };
    },
    onMove: (e, st) => {
      const p = inv(...cssPoint(e));
      const last = st.path[st.path.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.0015 || st.path.length > 700) return;
      st.path = [...st.path, p];
      const cur = paths[paths.length - 1];
      const end = cur[cur.length - 1];
      setPaths([st.path.length === 2 ? cur : paths[0], [...st.path.slice(0), ...(st.path.length > 1 ? [end] : [])]]);
    },
  });
  const [a, b] = [now.points[0], now.points[now.points.length - 1]];
  const dV = potential(charges, ...b) - potential(charges, ...a);
  const moveEnd = (i: number, p: Vec) =>
    setPaths(
      paths.map((path) => {
        // Drag the whole path along, more at the end that is held.
        const from = i === 0 ? path[0] : path[path.length - 1];
        const [dx, dy] = [p[0] - from[0], p[1] - from[1]];
        return path.map(([x, y], j) => {
          const t = i === 0 ? 1 - j / (path.length - 1) : j / (path.length - 1);
          return [x + t * dx, y + t * dy] as Vec;
        });
      }),
    );
  const loop = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.006;

  return (
    <DemoFrame>
      <div ref={box} className="relative h-[680px] w-full sm:h-[460px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-crosshair" style={{ touchAction: 'pinch-zoom' }} role="img" aria-label={`A path across a field. The volts along it add up to ${fmt(total, 1)}.`} {...drag} />
        {w > 0 && (
          <>
            <Grips
              grips={[
                { x: X(a[0]), y: Y(a[1]), name: 'Start A', colour: INK.force },
                { x: X(b[0]), y: Y(b[1]), name: 'End B', colour: INK.force },
              ]}
              onMove={(i, x, y) => moveEnd(i, inv(x, y))}
            />
            {[a, b].map((p, i) => (
              <span key={i} aria-hidden className="pointer-events-none absolute text-sm font-bold text-white" style={{ left: clamp(X(p[0]) + 12, 0, map.w - 18), top: clamp(Y(p[1]) - 26, 2, map.h - 22), textShadow: '0 0 4px #0a0a1a, 0 0 4px #0a0a1a' }}>
                {'AB'[i]}
              </span>
            ))}
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Charges" options={[{ value: 'pair', label: 'Opposite pair' }, { value: 'alike', label: 'Two alike' }, { value: 'three', label: 'Three' }]} value={preset} onValueChange={setPreset} />
        <LabeledSlider label="Walk along the newest path" value={along} displayValue={`${fmt(now.s[k] * 100, 1)} cm`} min={0} max={1} step={0.005} onValueChange={setAlong} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(total, 1)} V`} label="added up along the newest path" />
          <DemoStat value={old ? `${fmt(old.v[old.v.length - 1], 1)} V` : '—'} label="along the path before it" />
          <DemoStat value={`${fmt(dV, 1)} V`} label="V at B minus V at A, from kq/r" />
          <DemoStat value={`${fmt(now.v[k], 1)} V`} label="so far, where you are" />
        </div>
        <DemoCallout>
          {loop ? (
            <>The path comes back to where it began, and the volts add up to {Math.abs(total) < 0.05 * span ? 'nothing' : `${fmt(total, 1)}`}. If they did not, you could go round and round and gather energy for ever.</>
          ) : (
            <>
              {Math.abs(total) < 1 ? 'A and B are at the same potential.' : `B is ${fmt(Math.abs(total), 1)} V ${total > 0 ? 'above' : 'below'} A.`} The two paths climb and fall differently on the way, and end at the same height. Draw a wilder one.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>the newest path</Key>
          <Key colour={INK.power} dashed>the path before it</Key>
          <Key colour={INK.E}>field where you are, always square to the pale contours</Key>
        </Legend>
        <DemoNote>Drag on the map to draw a new way from A to B, or move A and B. Along a path the volts change by −E · dl at each step, and the sum is worked out from the field alone. Pale lines are equipotentials 40 V apart, crowded where the field is strong. The map is 24 cm high.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
