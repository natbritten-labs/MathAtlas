'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { advance, cloneState, predictedExtinction, profile, range, thinnestNeck, type FlowStatus, type RicciState } from '@/lib/poincare/ricci';
import { perelmanLambda } from '@/lib/poincare/monotone';
import { INK, curvatureColour, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt, stateFromPolar } from '../RicciFlow/flowKit';
import { logTicks, plotTitle, silhouetteFrame, threeSphere, tickText } from './kit';

/**
 * A quantity that only goes up. Ricci flow runs on a rotationally symmetric 3-sphere (the tested solver
 * in lib/poincare/ricci.ts) and Perelman’s λ — the smallest eigenvalue of −4Δ + R, computed live by
 * lib/poincare/monotone.ts — is plotted against time beside the largest scalar curvature, which can
 * fall and then rise. The minimiser u is drawn along the meridian.
 */

type PresetId = 'bump' | 'egg' | 'lopsided' | 'peanut' | 'dumbbell';

/** A convex egg in polar form (as in the Ricci-flow lesson): an ellipse made lopsided by (1 + e cos θ). */
const lopsidedEgg = (theta: number) => (1 + 0.25 * Math.cos(theta)) / Math.sqrt(Math.sin(theta) ** 2 + Math.cos(theta) ** 2 / (1.5 * 1.5));

const PRESETS: { id: PresetId; label: string; make: () => RicciState | null }[] = [
  { id: 'bump', label: 'Sphere with a bump', make: () => threeSphere([1, 1, 1, 1.05, 1.35, 1.05, 1]) },
  { id: 'egg', label: 'Egg', make: () => threeSphere([1.3, 1.15, 0.95, 0.85, 0.8, 0.8, 0.85]) },
  { id: 'lopsided', label: 'Lopsided 3-sphere', make: () => stateFromPolar(2, lopsidedEgg, 72) },
  { id: 'peanut', label: 'Peanut', make: () => threeSphere([1.45, 1.2, 0.75, 0.55, 0.75, 1.2, 1.45]) },
  { id: 'dumbbell', label: 'Dumbbell', make: () => threeSphere([1.7, 1.35, 0.65, 0.3, 0.65, 1.35, 1.7]) },
];

const PROFILE_HEIGHT = 230;
/** The run stops when the shape is down to this fraction of its starting size (λ is about 40 times larger by then). */
const STOP_SIZE = 0.15;
const CHART_HEIGHT = 260;
const LAMBDA = INK.good;
const RMAX = INK.positive;

interface Sample {
  t: number;
  lambda: number;
  rMax: number;
}

export function OnlyGoesUp() {
  const [preset, setPreset] = useState<PresetId>('bump');
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);

  const initial = useMemo(() => PRESETS.find((p) => p.id === preset)!.make(), [preset]);
  const horizon = useMemo(() => (initial ? predictedExtinction(initial) : null), [initial]);

  // The flow, on a copy of the starting shape. Each frame advances by a slice of flow time or a number
  // of solver steps, whichever is reached first: time early on (so a fast pinch is still watchable),
  // steps near the end (where the solver's steps get short).
  const stateRef = useRef<RicciState | null>(null);
  const [status, setStatus] = useState<FlowStatus>('running');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    stateRef.current = initial ? cloneState(initial) : null;
    setStatus('running');
    setTick((k) => k + 1);
  }, [initial]);
  const flow = (frames: number) => {
    const st = stateRef.current;
    if (!st || status !== 'running' || !horizon) return;
    const slice = horizon / (fast ? 90 : 360);
    const next = advance(st, { untilTime: st.t + slice * frames, maxSteps: (fast ? 40 : 10) * frames, extinctRatio: STOP_SIZE });
    setTick((k) => (k + 1) % 1_000_000);
    if (next !== 'running') {
      setStatus(next);
      setRunning(false);
    }
  };
  useAnimationLoop(() => flow(1), running && status === 'running');
  const s = stateRef.current ?? initial;

  const view = useMemo(() => {
    if (!s) return null;
    const lam = perelmanLambda(s);
    const p = profile(s);
    const R = range(p.scalar);
    const neck = thinnestNeck(s);
    return { lam, p, rMax: R ? R.max * s.scale * s.scale : null, neck: neck ? neck.radius / s.scale : null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, tick]);

  // History of λ and the largest curvature against flow time.
  const history = useRef<Sample[]>([]);
  const [historyKey, setHistoryKey] = useState(0);
  useEffect(() => {
    history.current = [];
    setHistoryKey((k) => k + 1);
  }, [initial]);
  useEffect(() => {
    if (!s || !view?.lam || view.rMax === null) return;
    const h = history.current;
    const sample = { t: s.t, lambda: view.lam.lambda, rMax: view.rMax };
    if (s.t === 0 || !h.length) history.current = [sample];
    else if (s.t > h[h.length - 1].t) h.push(sample);
  }, [s, view]);

  const reset = () => {
    setRunning(false);
    history.current = [];
    setHistoryKey((k) => k + 1);
    stateRef.current = initial ? cloneState(initial) : null;
    setStatus('running');
    setTick((k) => k + 1);
  };

  // --- The meridian, with the minimiser u shading it and plotted above it. ---
  const profileCanvas = useCanvas(
    (ctx, w, h) => {
      if (!view || !s) return;
      const { p, lam } = view;
      const top = 18;
      const uBand = Math.round(h * 0.34);
      const frame = silhouetteFrame(p.s, p.psi, { x: 16, y: top + uBand + 8, w: w - 32, h: h - uBand - top - 22 });
      const N = p.s.length - 1;
      const kScale = Math.max(1e-9, ...Array.from(p.scalar, (v) => Math.abs(v)).filter(Number.isFinite)) * 0.6;
      // Slices shaded by u: brighter where the minimiser puts its weight.
      if (lam) {
        for (let i = 0; i < N; i++) {
          const x0 = frame.X(p.s[i]);
          const x1 = frame.X(p.s[i + 1]);
          const r = Math.max(p.psi[i], p.psi[i + 1]);
          const u = (lam.u[i] + lam.u[i + 1]) / 2;
          ctx.fillStyle = `rgba(52, 211, 153, ${(0.08 + 0.5 * u * u).toFixed(3)})`;
          ctx.fillRect(x0, frame.Y(r), x1 - x0 + 0.6, frame.Y(-r) - frame.Y(r));
        }
      }
      // Clip the shading to the silhouette by painting the outside back.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top + uBand, w, h - top - uBand);
      ctx.moveTo(frame.X(p.s[0]), frame.Y(0));
      for (let i = 0; i <= N; i++) ctx.lineTo(frame.X(p.s[i]), frame.Y(p.psi[i]));
      for (let i = N; i >= 0; i--) ctx.lineTo(frame.X(p.s[i]), frame.Y(-p.psi[i]));
      ctx.closePath();
      ctx.fillStyle = INK.background;
      ctx.fill('evenodd');
      ctx.restore();
      // Outline coloured by scalar curvature.
      ctx.lineWidth = 2.5;
      for (const sign of [1, -1])
        for (let i = 0; i < N; i++) {
          ctx.strokeStyle = curvatureColour((p.scalar[i] + p.scalar[i + 1]) / 2, kScale);
          ctx.beginPath();
          ctx.moveTo(frame.X(p.s[i]), frame.Y(sign * p.psi[i]));
          ctx.lineTo(frame.X(p.s[i + 1]), frame.Y(sign * p.psi[i + 1]));
          ctx.stroke();
        }
      // The minimiser u along the meridian, in the band above.
      if (lam) {
        const yU = (u: number) => top + uBand - 4 - u * (uBand - 14);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(frame.X(p.s[0]), yU(0));
        ctx.lineTo(frame.X(p.s[N]), yU(0));
        ctx.stroke();
        ctx.strokeStyle = LAMBDA;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) ctx.lineTo(frame.X(p.s[i]), yU(lam.u[i]));
        ctx.stroke();
        label(ctx, 'u, the minimiser (largest value 1)', 16, top - 2, LAMBDA);
      }
      const zoom = s.size0 > 0 ? (s.size0 * s.scale) / Math.max(...Array.from(p.psi)) : 1;
      label(ctx, `top pole`, frame.X(p.s[0]), h - 8, INK.muted, 'left');
      label(ctx, `bottom pole`, frame.X(p.s[N]), h - 8, INK.muted, 'right');
      if (zoom > 1.05) label(ctx, `magnified ×${zoom.toFixed(1)}`, w / 2, h - 8, INK.muted, 'center');
    },
    [view]
  );

  // --- λ and the largest curvature against time, on a log scale. ---
  const chartCanvas = useCanvas(
    (ctx, w, h) => {
      const hist = history.current;
      if (!hist.length) return;
      let lo = Infinity;
      let hi = 0;
      for (const q of hist) {
        lo = Math.min(lo, q.lambda, q.rMax);
        hi = Math.max(hi, q.lambda, q.rMax);
      }
      lo = Math.max(lo / 1.4, 1e-6);
      hi = Math.max(hi * 1.4, lo * 10);
      const T = Math.max(1e-6, 1.02 * Math.max(horizon ?? 0, hist[hist.length - 1].t));
      const plot = makePlot(w, h, [0, T], [Math.log10(lo), Math.log10(hi)], { left: 50, right: 14, top: 26, bottom: 36 });
      drawAxes(
        ctx,
        plot,
        [0, T / 2, T],
        logTicks(lo, hi).map(Math.log10),
        { xLabel: 'flow time t', fmtX: (v) => v.toFixed(3), fmtY: (v) => tickText(10 ** v) }
      );
      drawCurve(ctx, plot, hist.map((q) => [q.t, Math.log10(q.rMax)] as [number, number]), RMAX, 2, [6, 4]);
      drawCurve(ctx, plot, hist.map((q) => [q.t, Math.log10(q.lambda)] as [number, number]), LAMBDA, 3);
      plotTitle(ctx, plot, 'log scale; both measured in 1 / length²');
      const last = hist[hist.length - 1];
      ctx.fillStyle = LAMBDA;
      ctx.beginPath();
      ctx.arc(plot.x(last.t), plot.y(Math.log10(last.lambda)), 4, 0, 2 * Math.PI);
      ctx.fill();
    },
    [view, historyKey, horizon]
  );

  // Readouts. dλ/dt from the last two samples.
  const hist = history.current;
  const rate =
    hist.length >= 2 && hist[hist.length - 1].t > hist[hist.length - 2].t
      ? (hist[hist.length - 1].lambda - hist[hist.length - 2].lambda) / (hist[hist.length - 1].t - hist[hist.length - 2].t)
      : null;
  const lambda0 = hist.length ? hist[0].lambda : view?.lam?.lambda ?? null;
  // Did the largest curvature ever fall? (It can; λ cannot.)
  let rFell = false;
  for (let i = 1; i < hist.length; i++) if (hist[i].rMax < hist[i - 1].rMax * (1 - 1e-6)) rFell = true;

  const t = s?.t ?? 0;
  const message =
    status === 'neckPinch'
      ? `A neck pinched at t ≈ ${fmt(t, 4)}, and the flow stops there. All the way, λ only rose: from ${fmt(lambda0, 2)} to ${fmt(view?.lam?.lambda, 2)}.`
      : status === 'extinct'
        ? `By t ≈ ${fmt(t, 4)} the 3-sphere has shrunk to ${Math.round(STOP_SIZE * 100)}% of its size and is about to vanish; the run stops here. λ rose the whole time, from ${fmt(lambda0, 2)} to ${fmt(view?.lam?.lambda, 2)}.`
        : status === 'failed'
          ? 'The solver could not continue from this shape. Press Reset.'
          : t > 0
            ? rFell
              ? 'The orange curve dipped: the largest curvature fell as the shape smoothed out. The green λ never dips. A shape that came back to where it started would need λ to come back too, so no such loop (a breather) can exist.'
              : 'The green λ is rising. Keep watching the orange curve: on some shapes it falls before it rises, but λ never does.'
            : 'Pick a shape and press Play. The green curve is Perelman’s λ; the orange one is the largest curvature anywhere on the shape.';

  return (
    <DemoFrame>
      <canvas ref={profileCanvas} className="block w-full" style={{ height: PROFILE_HEIGHT }} aria-label="The meridian of the 3-sphere, shaded by the minimiser u, with u plotted above it" />
      <canvas ref={chartCanvas} className="block w-full border-t" style={{ height: CHART_HEIGHT }} aria-label="Perelman’s lambda and the largest curvature against flow time, on a log scale" />
      <DemoControls>
        <OptionGroup
          aria-label="Starting shape"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={preset}
          onValueChange={(v) => {
            setRunning(false);
            setPreset(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r && status === 'running')} onStep={() => flow(6)} onReset={reset} />
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fmt(t, 4)} label="flow time t" />
          <DemoStat value={fmt(view?.lam?.lambda, 3)} label="λ now" tone="emerald" />
          <DemoStat value={rate === null ? '—' : fmt(rate, 2)} label={rate === null ? 'dλ/dt (press Play)' : rate >= 0 ? 'dλ/dt: never negative' : 'dλ/dt'} tone="emerald" alarming={rate !== null && rate < -1e-6 * Math.abs(view?.lam?.lambda ?? 1)} />
          <DemoStat value={fmt(view?.rMax, 2)} label="largest scalar curvature R" tone="orange" />
          <DemoStat value={view?.neck === null ? 'no neck' : fmt(view?.neck, 3)} label="neck radius" />
        </div>
        <DemoCallout tone={status === 'running' ? undefined : 'emerald'}>{message}</DemoCallout>
        <Legend>
          <Key colour={LAMBDA}>Perelman’s λ</Key>
          <Key colour={RMAX} dashed>
            largest scalar curvature
          </Key>
          <Key colour={INK.positive}>outline: positive curvature</Key>
          <Key colour={INK.negative}>outline: negative curvature</Key>
        </Legend>
        <DemoNote>
          λ is the smallest eigenvalue of −4Δ + R (R the scalar curvature), found from the radial eigenvalue problem on the solver’s 72 slices; its minimiser u is drawn above
          the shape and shades it. The 3-sphere is drawn by its meridian: each vertical slice stands for a round 2-sphere. The picture is magnified as the shape shrinks.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
