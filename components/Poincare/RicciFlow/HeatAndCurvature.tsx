'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { embedProfile, heatRing, profile, range, volume, type RicciState } from '@/lib/poincare/ricci';

function normalisedCurvature(st: RicciState) {
  const p = profile(st);
  const norm = volume(st) / (4 * Math.PI);
  const k = Array.from(p.kRad, (v) => v * norm);
  return { x: Array.from(p.s, (v) => v / p.length), k, r: range(k) };
}
import { INK, curvatureColour, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { SURFACE_PRESETS, fmt, stateFromRadii, useRicciRun } from './flowKit';

/**
 * Heat and curvature, side by side. A temperature profile the reader draws on a ring smooths out under
 * the heat equation; beside it, the curvature along a surface's meridian smooths out under Ricci flow.
 * One Play button runs both. Both computations are the tested code in lib/poincare/ricci.ts.
 */

const HEIGHT = 280;
const M = 96;
const RING = 2 * Math.PI;
/** Heat-equation time per animation frame. */
const HEAT_PER_FRAME = 0.004;
/** Ricci-flow solver steps per animation frame. */
const RICCI_PER_FRAME = 20;
const MARGIN = { left: 44, right: 14, top: 30, bottom: 42 };
const BAND = 12;

type HeatPreset = 'spot' | 'two' | 'jagged';
const HEAT_PRESETS: { value: HeatPreset; label: string }[] = [
  { value: 'spot', label: 'One hot spot' },
  { value: 'two', label: 'Two spots' },
  { value: 'jagged', label: 'Jagged' },
];

function heatPreset(kind: HeatPreset): Float64Array {
  const u = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    const x = (RING * i) / M;
    const bump = (c: number, w: number) => {
      const d = ((x - c + Math.PI * 3) % RING) - Math.PI;
      return Math.exp(-(d * d) / (2 * w * w));
    };
    u[i] =
      kind === 'spot'
        ? 0.1 + 0.85 * bump(Math.PI, 0.35)
        : kind === 'two'
          ? 0.1 + 0.8 * bump(1.6, 0.3) + 0.55 * bump(4.4, 0.25)
          : 0.5 + 0.3 * Math.sin(3 * x) + 0.15 * Math.sign(Math.sin(7 * x));
  }
  return u;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function HeatAndCurvature() {
  const [running, setRunning] = useState(false);
  const [heatKind, setHeatKind] = useState<HeatPreset | null>('spot');
  const [shapeId, setShapeId] = useState('dumbbell');
  // The drawn (starting) temperatures, and the current ones.
  const [heat0, setHeat0] = useState<Float64Array>(() => heatPreset('spot'));
  const heatRef = useRef<{ u: Float64Array; t: number }>({ u: heat0, t: 0 });
  const [heatTick, setHeatTick] = useState(0);
  const drawing = useRef<{ pointer: number; last: number | null } | null>(null);

  const initial = useMemo(() => stateFromRadii(1, SURFACE_PRESETS.find((p) => p.id === shapeId)!.radii), [shapeId]);
  const run = useRicciRun(initial, { running, fixedVolume: true, stepsPerFrame: RICCI_PER_FRAME, onStop: () => setRunning(false) });
  const s = run.state;

  const stepHeat = useCallback((time: number) => {
    const next = heatRing(heatRef.current.u, RING, time);
    if (next) heatRef.current = { u: next, t: heatRef.current.t + time };
    setHeatTick((k) => (k + 1) % 1_000_000);
  }, []);

  useAnimationLoop(() => stepHeat(HEAT_PER_FRAME), running);

  const resetAll = () => {
    setRunning(false);
    heatRef.current = { u: heat0, t: 0 };
    setHeatTick((k) => k + 1);
    run.reset();
  };

  const u = heatRef.current.u;
  const heatRange = range(u);
  const heatMean = u.reduce((a, b) => a + b, 0) / M;

  // Curvature along the meridian, scaled so that the round sphere of the same area has K = 1.
  const curv = useMemo(() => {
    if (!s) return null;
    return { ...normalisedCurvature(s), e: embedProfile(s) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, run.tick]);

  // The curvature chart keeps the vertical range of the starting shape, so the curve is seen to flatten.
  const kRange = useMemo(() => (initial ? normalisedCurvature(initial).r : null), [initial]);

  // --- The heat panel ---
  const heatPlot = (w: number, h: number) => makePlot(w, h, [0, RING], [-0.05, 1.05], MARGIN);
  const heatCanvas = useCanvas(
    (ctx, w, h) => {
      const plot = heatPlot(w, h);
      drawAxes(ctx, plot, [0, Math.PI, RING], [0, 0.5, 1], {
        xLabel: 'position round the ring',
        fmtX: (v) => (v === 0 ? '0' : v === RING ? '2π' : 'π'),
        fmtY: (v) => String(v),
      });
      // The starting profile, faint, once it has moved.
      if (heatRef.current.t > 0) drawCurve(ctx, plot, Array.from(heat0, (v, i) => [(RING * i) / M, v] as [number, number]).concat([[RING, heat0[0]]]), INK.dim, 1, [4, 4]);
      const pts = Array.from(u, (v, i) => [(RING * i) / M, v] as [number, number]).concat([[RING, u[0]]]);
      drawCurve(ctx, plot, pts, INK.loop, 2.5);
      drawCurve(ctx, plot, [[0, heatMean], [RING, heatMean]], INK.flat, 1, [2, 4]);
      // A colour band: hotter than average orange, cooler cyan, the same map as curvature.
      const spread = Math.max(0.05, heatRange ? Math.max(heatRange.max - heatMean, heatMean - heatRange.min) : 0.05);
      const y0 = plot.top - 6;
      for (let i = 0; i < M; i++) {
        ctx.fillStyle = curvatureColour(u[i] - heatMean, Math.max(spread, 0.4));
        ctx.fillRect(plot.x((RING * i) / M), y0 - BAND, plot.width / M + 1, BAND);
      }
      label(ctx, `t = ${heatRef.current.t.toFixed(3)}`, plot.left + plot.width - 4, plot.top + 10, INK.muted, 'right');
    },
    [heatTick, heat0]
  );

  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const plot = heatPlot(el.clientWidth, el.clientHeight);
    const x = ((px - plot.left) / plot.width) * RING;
    const i = Math.round((x / RING) * M);
    if (i < 0 || i > M) return;
    const v = clamp01(1.05 - ((py - plot.top) / plot.height) * 1.1);
    const next = new Float64Array(heatRef.current.u);
    const last = drawing.current?.last ?? null;
    const from = last === null ? i : last;
    const lo = Math.min(from, i);
    const hi = Math.max(from, i);
    const vFrom = last === null ? v : next[((last % M) + M) % M];
    for (let k = lo; k <= hi; k++) {
      const frac = hi === lo ? 1 : (k - from) / (i - from);
      next[k % M] = vFrom + (v - vFrom) * frac;
    }
    if (drawing.current) drawing.current.last = i;
    heatRef.current = { u: next, t: 0 };
    setHeat0(next);
    setHeatKind(null);
    setHeatTick((k) => k + 1);
  };

  // --- The curvature panel ---
  const curvCanvas = useCanvas(
    (ctx, w, h) => {
      if (!curv) return;
      const lo = Math.min(-1, Math.floor(kRange?.min ?? 0));
      const hi = Math.max(2, Math.ceil(kRange?.max ?? 2));
      const plot = makePlot(w, h, [0, 1], [lo, hi], MARGIN);
      const ticks = lo < -6 ? [lo, 0, 1, hi] : [lo, 0, 1, hi].filter((v, i, a) => a.indexOf(v) === i);
      drawAxes(ctx, plot, [0, 0.5, 1], ticks, {
        xLabel: 'distance along the surface, pole to pole',
        fmtX: (v) => (v === 0 ? 'top' : v === 1 ? 'bottom' : '½'),
        fmtY: (v) => String(v).replace('-', '−'),
      });
      drawCurve(ctx, plot, [[0, 1], [1, 1]], INK.flat, 1, [2, 4]);
      drawCurve(ctx, plot, [[0, 0], [1, 0]], INK.axis, 1);
      drawCurve(ctx, plot, curv.x.map((x, i) => [x, curv.k[i]] as [number, number]), INK.flow, 2.5);
      const y0 = plot.top - 6;
      for (let i = 0; i < curv.k.length - 1; i++) {
        ctx.fillStyle = curvatureColour(curv.k[i] - 1, 1.5);
        ctx.fillRect(plot.x(curv.x[i]), y0 - BAND, plot.x(curv.x[i + 1]) - plot.x(curv.x[i]) + 1, BAND);
      }
      // A small silhouette of the surface itself, top right.
      const { r, z } = curv.e;
      const zr = range(z);
      const rr = range(r);
      if (zr && rr) {
        const size = 34 / Math.max(zr.max - zr.min, 2 * rr.max);
        const cx = plot.left + plot.width - 42;
        const cy = plot.top + 44;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < r.length; i++) ctx.lineTo(cx + r[i] * size, cy - (z[i] - (zr.max + zr.min) / 2) * size);
        for (let i = r.length - 1; i >= 0; i--) ctx.lineTo(cx - r[i] * size, cy - (z[i] - (zr.max + zr.min) / 2) * size);
        ctx.closePath();
        ctx.fillStyle = INK.surfaceSoft;
        ctx.strokeStyle = INK.surface;
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      label(ctx, `t = ${(s?.t ?? 0).toFixed(3)}`, plot.left + 6, plot.top + 10, INK.muted, 'left');
    },
    [curv, kRange]
  );

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <div className="relative border-b md:border-b-0 md:border-r">
          <div className="px-3 pt-2 text-xs font-medium text-slate-300">Heat on a ring: draw a temperature profile</div>
          <canvas
            ref={heatCanvas}
            className="block w-full touch-none"
            style={{ height: HEIGHT }}
            aria-label="Temperature round a ring; drag to draw a new profile"
            onPointerDown={(e) => {
              setRunning(false);
              drawing.current = { pointer: e.pointerId, last: null };
              e.currentTarget.setPointerCapture?.(e.pointerId);
              paint(e);
            }}
            onPointerMove={(e) => {
              if (drawing.current?.pointer === e.pointerId) paint(e);
            }}
            onPointerUp={() => {
              drawing.current = null;
            }}
            onPointerCancel={() => {
              drawing.current = null;
            }}
          />
        </div>
        <div className="relative">
          <div className="px-3 pt-2 text-xs font-medium text-slate-300">Curvature along a surface under Ricci flow</div>
          <canvas ref={curvCanvas} className="block w-full" style={{ height: HEIGHT }} aria-label="Curvature along the surface from pole to pole" />
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r && run.status === 'running')}
          onStep={() => {
            stepHeat(HEAT_PER_FRAME * 4);
            run.stepOnce();
          }}
          onReset={resetAll}
        />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Temperature profile"
            options={HEAT_PRESETS}
            value={heatKind ?? ('' as HeatPreset)}
            onValueChange={(k) => {
              const u0 = heatPreset(k);
              setHeatKind(k);
              setHeat0(u0);
              heatRef.current = { u: u0, t: 0 };
              setHeatTick((n) => n + 1);
              setRunning(false);
            }}
          />
          <OptionGroup
            aria-label="Surface"
            options={SURFACE_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            value={shapeId}
            onValueChange={(id) => {
              setShapeId(id);
              setRunning(false);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(heatRange?.max, 3)} label="hottest temperature" tone="amber" />
          <DemoStat value={fmt(heatRange?.min, 3)} label="coldest temperature" tone="amber" />
          <DemoStat value={fmt(curv?.r?.max, 2)} label="largest curvature (1 = round)" tone="violet" />
          <DemoStat value={fmt(curv?.r?.min, 2)} label="smallest curvature (1 = round)" tone="violet" />
        </div>
        <DemoCallout>
          {run.status === 'extinct'
            ? 'The surface has reached the round shape (and, unrescaled, a point). Its curvature is flat at 1, just as the temperature flattens to its average.'
            : 'Both curves flatten towards their averages: heat flows from hot to cold, and curvature drains from sharp places into flat ones. Curvature also has a reaction term that feeds positive curvature, which is why the flow can blow up in three dimensions.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.loop}>temperature</Key>
          <Key colour={INK.flow}>curvature K</Key>
          <Key colour={INK.flat} dashed>
            average
          </Key>
          <Key colour={INK.dim} dashed>
            starting temperatures
          </Key>
        </Legend>
        <DemoNote>
          The bands under the charts use one colour map for both: orange above the average, cyan below. Curvature is scaled so the round sphere of the same area has
          K = 1, and the surface is rescaled to keep its area, so the flow ends round rather than as a point. The heat equation runs on 96 points round the ring; Ricci
          flow on 80 slices of the surface.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

