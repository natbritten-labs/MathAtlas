'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { curvatureRatio, embedProfile, equivalentRadius, minRicci, predictedExtinction, profile, range, volume } from '@/lib/poincare/ricci';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt, stateFromPolar, useRicciRun } from './flowKit';
import { RevolutionScene } from './RevolutionScene';

/**
 * The 3-sphere rounds out. A rotationally symmetric 3-sphere — every slice a round 2-sphere of radius ψ —
 * shaped like a lopsided egg with positive Ricci curvature. Ricci flow (n = 2 in lib/poincare/ricci.ts)
 * pulls the two sectional curvatures K_rad and K_tan together until the shape is round: Hamilton's 1982
 * theorem, watched on one example.
 */

const HEIGHT = 300;
const CHART_HEIGHT = 300;
const STEPS_PER_FRAME = 16;
const K_RAD = INK.positive;
const K_TAN = '#e879f9';

/** A convex egg in polar form: an ellipse with polar semi-axis `stretch` (equator 1), made lopsided by (1 + e cos θ). */
const egg = (stretch: number, e: number) => (theta: number) =>
  (1 + e * Math.cos(theta)) / Math.sqrt(Math.sin(theta) ** 2 + Math.cos(theta) ** 2 / (stretch * stretch));

export function ThreeSphereRounds() {
  const [running, setRunning] = useState(false);
  const [stretch, setStretch] = useState(1.5);
  const [lopsided, setLopsided] = useState(0.25);
  const [fixedVolume, setFixedVolume] = useState(true);

  const initial = useMemo(() => stateFromPolar(2, egg(stretch, lopsided), 72), [stretch, lopsided]);
  const run = useRicciRun(initial, { running, fixedVolume, stepsPerFrame: STEPS_PER_FRAME, onStop: () => setRunning(false) });
  const s = run.state;

  const view = useMemo(() => {
    if (!s) return null;
    const p = profile(s);
    const R = equivalentRadius(2, volume(s));
    const norm = R ? R * R : NaN;
    return {
      p,
      e: embedProfile(s),
      x: Array.from(p.s, (v) => v / p.length),
      kRad: Array.from(p.kRad, (v) => v * norm),
      kTan: Array.from(p.kTan, (v) => v * norm),
      ratio: curvatureRatio(s),
      ricci: minRicci(s) * norm,
      vanish: predictedExtinction(s),
      scalarScale: (2 * 6) / (R ? R * R : 1),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, run.tick]);

  // The curvature ratio over time, for the second chart.
  const history = useRef<[number, number][]>([]);
  const initialRatio = useMemo(() => (initial ? curvatureRatio(initial) : null), [initial]);
  const initialKMax = useMemo(() => {
    if (!initial) return 3;
    const p = profile(initial);
    const R = equivalentRadius(2, volume(initial)) ?? 1;
    return Math.max(range(p.kRad)?.max ?? 0, range(p.kTan)?.max ?? 0) * R * R;
  }, [initial]);
  const initialVanish = useMemo(() => (initial ? predictedExtinction(initial) : null), [initial]);
  useEffect(() => {
    history.current = [];
  }, [initial]);
  useEffect(() => {
    if (!s || !view?.ratio) return;
    const h = history.current;
    if (s.t === 0) history.current = [[0, view.ratio]];
    else if (!h.length || s.t > h[h.length - 1][0]) h.push([s.t, view.ratio]);
  }, [s, view]);

  const reset = () => {
    setRunning(false);
    history.current = [];
    run.reset();
  };

  // --- The profile: silhouette of the meridian, with a few slices drawn as edge-on 2-spheres. ---
  const profileCanvas = useCanvas(
    (ctx, w, h) => {
      if (!view) return;
      const { e } = view;
      const zr = range(e.z);
      const rr = range(e.r);
      if (!zr || !rr) return;
      const span = Math.max(zr.max - zr.min, 2 * rr.max, 1e-9);
      const size = (Math.min(w, h) - 70) / span;
      const cx = w / 2;
      const cy = h / 2 + 4;
      const zMid = (zr.max + zr.min) / 2;
      const X = (r: number) => cx + r * size;
      const Y = (z: number) => cy - (z - zMid) * size;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < e.r.length; i++) ctx.lineTo(X(e.r[i]), Y(e.z[i]));
      for (let i = e.r.length - 1; i >= 0; i--) ctx.lineTo(X(-e.r[i]), Y(e.z[i]));
      ctx.closePath();
      ctx.fillStyle = INK.surfaceSoft;
      ctx.fill();
      ctx.strokeStyle = INK.surface;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Slices: each is a round 2-sphere of radius ψ, drawn as a flattened circle.
      const N = e.r.length - 1;
      ctx.lineWidth = 1;
      for (let k = 1; k < 8; k++) {
        const i = Math.round((N * k) / 8);
        const r = e.r[i] * size;
        ctx.strokeStyle = k === 4 ? INK.accent : 'rgba(167, 139, 250, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx, Y(e.z[i]), Math.max(0.5, r), Math.max(0.5, r * 0.22), 0, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const mid = Math.round(N / 2);
      label(ctx, `slice: a round 2-sphere of radius ψ = ${(e.r[mid] / (s?.scale ?? 1)).toFixed(3)}`, cx, Y(e.z[mid]) - e.r[mid] * size * 0.22 - 10, INK.accent, 'center');
      label(ctx, 'top pole', cx, Y(e.z[0]) - 12, INK.muted, 'center');
      label(ctx, 'bottom pole', cx, Y(e.z[N]) + 14, INK.muted, 'center');
      ctx.restore();
    },
    [view]
  );

  // --- The charts: curvatures along the meridian, and the curvature ratio over time. ---
  const chartCanvas = useCanvas(
    (ctx, w, h) => {
      if (!view) return;
      const half = Math.floor(h * 0.55);
      const kTop = Math.max(2, Math.ceil(initialKMax));
      const top = makePlot(w, half, [0, 1], [0, kTop], { left: 44, right: 14, top: 14, bottom: 34 });
      drawAxes(ctx, top, [0, 0.5, 1], kTop <= 4 ? Array.from({ length: kTop + 1 }, (_, i) => i) : [0, 1, Math.round(kTop / 2), kTop], {
        fmtX: (v) => (v === 0 ? 'top pole' : v === 1 ? 'bottom pole' : '½ way'),
      });
      drawCurve(ctx, top, [[0, 1], [1, 1]], INK.flat, 1, [2, 4]);
      drawCurve(ctx, top, view.x.map((x, i) => [x, view.kTan[i]] as [number, number]), K_TAN, 2.5, [6, 4]);
      drawCurve(ctx, top, view.x.map((x, i) => [x, view.kRad[i]] as [number, number]), K_RAD, 2.5);
      label(ctx, 'curvature × R² (1 = round)', top.left + 6, top.top + 10, INK.muted);

      ctx.save();
      ctx.translate(0, half);
      const r0 = Math.max(1.5, initialRatio ?? 2);
      const T = Math.max(1e-6, 1.02 * Math.max(initialVanish ?? 0, s?.t ?? 0));
      const bottom = makePlot(w, h - half, [0, T], [1, r0], { left: 44, right: 14, top: 12, bottom: 34 });
      drawAxes(ctx, bottom, [0, T / 2, T], [1, Math.round(((1 + r0) / 2) * 10) / 10, Math.round(r0 * 10) / 10], {
        xLabel: 'flow time t',
        fmtX: (v) => v.toFixed(3),
      });
      drawCurve(ctx, bottom, history.current, INK.flow, 2.5);
      label(ctx, 'largest ÷ smallest curvature', bottom.left + 6, bottom.top + 10, INK.muted);
      ctx.restore();
    },
    [view, initialRatio, initialVanish, initialKMax]
  );

  const status = run.status;
  const positive = (view?.ricci ?? 0) > 0;
  const message =
    status === 'extinct'
      ? `The 3-sphere vanished at t ≈ ${fmt(s?.t, 4)}, perfectly round at the end: the two curvatures met at the same value everywhere.`
      : status === 'failed'
        ? 'The solver could not continue from this shape. Press Reset or change the shape.'
        : (s?.t ?? 0) > 0
          ? 'The orange and pink curves are closing in on each other and on the dashed line at 1: every slice and every direction is becoming equally curved.'
          : 'Change the shape with the sliders, then press Play and watch the two curvatures come together.';

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <div className="relative border-b md:border-b-0 md:border-r">
          <canvas ref={profileCanvas} className="block w-full" style={{ height: HEIGHT }} aria-label="The meridian of the 3-sphere with some of its 2-sphere slices" />
          <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">Profile and slices</div>
        </div>
        <div className="relative">
          <RevolutionScene state={s} colourBy="scalar" colourScale={view?.scalarScale ?? 12} height={HEIGHT} frame={1.4} />
          <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">Schematic, coloured by curvature</div>
        </div>
      </div>
      <canvas ref={chartCanvas} className="block w-full border-t" style={{ height: CHART_HEIGHT }} aria-label="The two curvatures along the meridian, and how far from round the shape is over time" />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Stretch (pole-to-pole ÷ width)" value={stretch} displayValue={stretch.toFixed(2)} min={0.8} max={1.7} step={0.05} onValueChange={(v) => { setStretch(v); setRunning(false); }} />
          <LabeledSlider label="Lopsidedness" value={lopsided} displayValue={lopsided.toFixed(2)} min={0} max={0.3} step={0.01} onValueChange={(v) => { setLopsided(v); setRunning(false); }} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r && status === 'running')} onStep={run.stepOnce} onReset={reset} />
          <ToggleButton pressed={fixedVolume} onPressedChange={setFixedVolume}>
            Rescale to keep the volume fixed
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(s?.t, 4)} label="flow time t" />
          <DemoStat value={view?.ratio ? fmt(view.ratio, 3) : '—'} label="largest ÷ smallest curvature (1 is round)" tone="violet" />
          <DemoStat value={fmt(view?.ricci, 2)} label={positive ? 'smallest Ricci curvature × R²: positive' : 'smallest Ricci curvature × R²'} tone={positive ? 'emerald' : 'rose'} />
          <DemoStat value={fmt(view?.vanish, 4)} label={status === 'extinct' ? 'vanished at about t =' : 'vanishes at about t ='} />
        </div>
        <DemoCallout tone={status === 'extinct' ? 'emerald' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={K_RAD}>
            K<sub>rad</sub>: planes along the meridian
          </Key>
          <Key colour={K_TAN} dashed>
            K<sub>tan</sub>: planes inside a slice
          </Key>
          <Key colour={INK.flat} dashed>
            round value
          </Key>
          <Key colour={INK.flow}>largest ÷ smallest, over time</Key>
        </Legend>
        <DemoNote>
          R is the radius of the round 3-sphere with the same volume, so a round shape reads 1 everywhere. A 3-sphere cannot be drawn in ordinary space, so the pictures
          show its meridian: each horizontal slice stands for a whole round 2-sphere. The vanishing time is the round-sphere estimate t + R²/4, which becomes exact as the
          shape rounds out. Computed live on 72 slices.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
