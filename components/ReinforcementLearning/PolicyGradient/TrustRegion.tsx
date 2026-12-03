'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import {
  ACTION_RANGE,
  DEFAULT_REWARD_POINTS,
  RewardCurve,
  clippedObjective,
  gaussStats,
  klGauss,
  naturalStep,
  ppoStep,
  vanillaStep,
  type GaussParams,
} from '@/lib/rl/policy-gradient';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  superscript,
  useAnimationLoop,
  useCanvas,
  valueColor,
} from '../shared/canvas';
import { observeVisibility, withAlpha } from './helpers';
import { MathText } from '@/components/shared/MathText';

/**
 * Why step size is subtle for policies. Panel A plots PPO’s clipped surrogate
 * against the probability ratio. Panel B trains a Gaussian policy N(μ, σ²) on
 * a one-dimensional reward curve with three update rules side by side —
 * vanilla gradient ascent, the natural gradient at a fixed KL per step, and
 * PPO’s clipped update — all computed exactly by quadrature.
 */

type Method = 'vanilla' | 'natural' | 'ppo';
const METHODS: Method[] = ['vanilla', 'natural', 'ppo'];
const STYLE: Record<Method, { name: string; colour: string; tone: AccentColor }> = {
  vanilla: { name: 'Vanilla gradient', colour: SERIES[3], tone: 'fuchsia' },
  natural: { name: 'Natural gradient', colour: SERIES[5], tone: 'teal' },
  ppo: { name: 'PPO (clipped)', colour: SERIES[2], tone: 'amber' },
};

const MAX_UPDATES = 150;
const MU_RANGE: [number, number] = [-4.5, 4.5];
const LS_RANGE: [number, number] = [Math.log(0.02), Math.log(4)];
const SIGMA_TICKS = [0.05, 0.1, 0.25, 0.5, 1, 2, 4];
const H_SURR = 200;
const H_REWARD = 210;
const H_LOWER = 260;
const START: GaussParams = { mu: 0.3, logSigma: 0 };
const KL_MIN = 1e-4;
const KL_MAX = 100;

interface Run {
  traj: GaussParams[];
  kls: number[];
}

function freshRuns(start: GaussParams): Record<Method, Run> {
  return {
    vanilla: { traj: [start], kls: [] },
    natural: { traj: [start], kls: [] },
    ppo: { traj: [start], kls: [] },
  };
}

function fmtKL(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (v >= 10) return v.toFixed(0);
  if (v >= 0.1) return v.toFixed(2);
  if (v >= 0.001) return v.toFixed(3);
  return v.toExponential(0);
}

/** Panel A: the clipped surrogate for a positive and a negative advantage. */
function SurrogatePanel({ epsilon }: { epsilon: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const half = width / 2;
      [1, -1].forEach((A, k) => {
        const plot = makePlot(width, height, [0, 2], A > 0 ? [-0.1, 2.1] : [-2.1, 0.1], {
          left: 46 + k * half,
          right: 12 + (1 - k) * half,
          top: 24,
          bottom: 34,
        });
        // shade where the clipped objective is flat (zero gradient in r)
        const [f0, f1] = A > 0 ? [1 + epsilon, 2] : [0, 1 - epsilon];
        ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.fillRect(plot.x(f0), plot.top, plot.x(f1) - plot.x(f0), plot.height);
        drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], A > 0 ? [0, 1, 2] : [-2, -1, 0], {
          xLabel: 'ratio r = π_new(a) / π_old(a)',
          fmtX: (v) => String(v),
        });
        label(ctx, 'no gradient', plot.x((f0 + f1) / 2), plot.top + 12, INK.dim, 'center');
        for (const v of [1 - epsilon, 1 + epsilon]) {
          drawCurve(ctx, plot, [[v, A > 0 ? -0.1 : -2.1], [v, A > 0 ? 2.1 : 0.1]], 'rgba(226,232,240,0.35)', 1, [3, 3]);
        }
        const xs: [number, number][] = [];
        const ys: [number, number][] = [];
        for (let i = 0; i <= 200; i++) {
          const r = (2 * i) / 200;
          xs.push([r, r * A]);
          ys.push([r, clippedObjective(r, A, epsilon)]);
        }
        drawCurve(ctx, plot, xs, INK.muted, 1.5, [6, 4]);
        drawCurve(ctx, plot, ys, STYLE.ppo.colour, 2.6);
        disc(ctx, plot.x(1), plot.y(A), 4, INK.truth);
        label(ctx, A > 0 ? 'advantage Â > 0 (a good action)' : 'advantage Â < 0 (a bad action)', plot.left + 4, 10, INK.text);
        label(ctx, `1 − ε`, plot.x(1 - epsilon), plot.top + plot.height - 10, INK.dim, 'center');
        label(ctx, `1 + ε`, plot.x(1 + epsilon), plot.top + plot.height - 10, INK.dim, 'center');
        label(ctx, 'r · Â', plot.x(1.85), plot.y(1.85 * A) + (A > 0 ? -12 : 12), INK.muted, 'center');
      });
    },
    [epsilon]
  );
  return (
    <canvas
      ref={ref}
      className="block w-full"
      style={{ height: H_SURR }}
      aria-label="PPO clipped surrogate objective against the probability ratio, for a positive and a negative advantage"
    />
  );
}

export function TrustRegion() {
  const [points, setPoints] = useState<number[]>([...DEFAULT_REWARD_POINTS]);
  const [start, setStart] = useState<GaussParams>(START);
  const [alpha, setAlpha] = useState(1.5);
  const [delta, setDelta] = useState(0.02);
  const [epsilon, setEpsilon] = useState(0.2);
  const [rate, setRate] = useState(6);
  const [shown, setShown] = useState<Record<Method, boolean>>({ vanilla: true, natural: true, ppo: true });
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const runs = useRef<Record<Method, Run>>(freshRuns(START));
  const since = useRef(0);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const curve = useMemo(() => new RewardCurve(points), [points]);

  // Restart whenever the problem or a rule’s setting changes.
  useEffect(() => {
    runs.current = freshRuns(start);
    setTick((t) => t + 1);
  }, [curve, start, alpha, delta, epsilon]);

  const step = () => {
    const R = runs.current;
    if (R.vanilla.traj.length > MAX_UPDATES) return false;
    for (const m of METHODS) {
      const run = R[m];
      const p = run.traj[run.traj.length - 1];
      const q = m === 'vanilla' ? vanillaStep(curve, p, alpha) : m === 'natural' ? naturalStep(curve, p, delta) : ppoStep(curve, p, epsilon);
      run.kls.push(klGauss(p, q));
      run.traj.push(q);
    }
    return true;
  };

  useAnimationLoop(
    (dt) => {
      since.current += dt;
      if (since.current < 1 / rate) return;
      since.current = 0;
      if (!step()) setRunning(false);
      setTick((t) => t + 1);
    },
    running && visible
  );

  // J over (μ, log σ), recomputed only when the reward curve changes.
  const heat = useMemo(() => {
    const NX = 48;
    const NY = 30;
    const vals: number[] = [];
    let lo = Infinity;
    let hi = -Infinity;
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const mu = MU_RANGE[0] + ((i + 0.5) / NX) * (MU_RANGE[1] - MU_RANGE[0]);
        const ls = LS_RANGE[1] - ((j + 0.5) / NY) * (LS_RANGE[1] - LS_RANGE[0]);
        const J = gaussStats(curve, { mu, logSigma: ls }).J;
        vals.push(J);
        lo = Math.min(lo, J);
        hi = Math.max(hi, J);
      }
    }
    let canvas: HTMLCanvasElement | null = null;
    if (typeof document !== 'undefined') {
      canvas = document.createElement('canvas');
      canvas.width = NX;
      canvas.height = NY;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = ctx.createImageData(NX, NY);
        const mid = (lo + hi) / 2;
        const half = Math.max(1e-6, (hi - lo) / 2);
        vals.forEach((J, k) => {
          const c = valueColor(J - mid, half).match(/\d+/g)!.map(Number);
          img.data[4 * k] = c[0];
          img.data[4 * k + 1] = c[1];
          img.data[4 * k + 2] = c[2];
          img.data[4 * k + 3] = 255;
        });
        ctx.putImageData(img, 0, 0);
      }
    }
    return canvas;
  }, [curve]);

  /* ---------- reward curve with the three policies ---------- */
  const rewardPlot = (w: number) => makePlot(w, H_REWARD, MU_RANGE, [-0.15, 1.2], { left: 46, right: 14, top: 14, bottom: 32 });
  const rewardRef = useCanvas(
    (ctx, width) => {
      const plot = rewardPlot(width);
      drawAxes(ctx, plot, [-4, -2, 0, 2, 4], [0, 0.5, 1], { xLabel: 'action a', yLabel: 'reward r(a)' });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const a = MU_RANGE[0] + ((MU_RANGE[1] - MU_RANGE[0]) * i) / 300;
        pts.push([a, curve.at(a)]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(plot.x(MU_RANGE[0]), plot.y(0));
      for (const [a, r] of pts) ctx.lineTo(plot.x(a), plot.y(Math.max(-0.15, r)));
      ctx.lineTo(plot.x(MU_RANGE[1]), plot.y(0));
      ctx.closePath();
      ctx.fillStyle = INK.rewardSoft;
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, pts, INK.reward, 2);
      curve.xs.forEach((x, i) => {
        disc(ctx, plot.x(x), plot.y(points[i]), 5, INK.reward);
        disc(ctx, plot.x(x), plot.y(points[i]), 2, INK.background);
      });
      // policies as densities scaled to a common height
      const R = runs.current;
      for (const m of METHODS) {
        if (!shown[m]) continue;
        const p = R[m].traj[R[m].traj.length - 1];
        const sigma = Math.exp(p.logSigma);
        const dens: [number, number][] = [];
        for (let i = 0; i <= 400; i++) {
          const a = MU_RANGE[0] + ((MU_RANGE[1] - MU_RANGE[0]) * i) / 400;
          dens.push([a, 0.75 * Math.exp(-0.5 * ((a - p.mu) / sigma) ** 2)]);
        }
        drawCurve(ctx, plot, dens, STYLE[m].colour, 2);
        disc(ctx, plot.x(Math.max(MU_RANGE[0], Math.min(MU_RANGE[1], p.mu))), plot.y(0.75), 3.5, STYLE[m].colour);
      }
      label(ctx, 'drag the green points to reshape the reward', plot.left + plot.width - 4, plot.top + 8, INK.dim, 'right');
    },
    [tick, curve, shown]
  );
  const dragPoint = useRef<number | null>(null);
  const onReward = (e: React.PointerEvent<HTMLCanvasElement>, type: 'down' | 'move' | 'up') => {
    const [x, y] = pointerPos(e);
    const plot = rewardPlot(e.currentTarget.clientWidth);
    if (type === 'up') {
      dragPoint.current = null;
      return;
    }
    if (type === 'down') {
      const a = plot.xInv(x);
      let best = 0;
      curve.xs.forEach((xi, i) => {
        if (Math.abs(xi - a) < Math.abs(curve.xs[best] - a)) best = i;
      });
      dragPoint.current = best;
      e.currentTarget.setPointerCapture(e.pointerId);
      setRunning(false);
    }
    const i = dragPoint.current;
    if (i === null) return;
    // invert the y scale of the plot
    const v = -0.15 + ((plot.top + plot.height - y) / plot.height) * (1.2 + 0.15);
    const r = Math.round(Math.max(0, Math.min(1.1, v)) * 100) / 100;
    setPoints((ps) => (ps[i] === r ? ps : ps.map((p, k) => (k === i ? r : p))));
  };

  /* ---------- parameter plane ---------- */
  const planeGeom = (w: number, h: number) => {
    const left = 46;
    const right = 12;
    const top = 22;
    const bottom = 34;
    const pw = Math.max(10, w - left - right);
    const ph = Math.max(10, h - top - bottom);
    return {
      left,
      top,
      pw,
      ph,
      x: (mu: number) => left + ((mu - MU_RANGE[0]) / (MU_RANGE[1] - MU_RANGE[0])) * pw,
      y: (ls: number) => top + ph - ((ls - LS_RANGE[0]) / (LS_RANGE[1] - LS_RANGE[0])) * ph,
      inv: (px: number, py: number): GaussParams => ({
        mu: MU_RANGE[0] + ((px - left) / pw) * (MU_RANGE[1] - MU_RANGE[0]),
        logSigma: LS_RANGE[0] + ((top + ph - py) / ph) * (LS_RANGE[1] - LS_RANGE[0]),
      }),
    };
  };
  const planeRef = useCanvas(
    (ctx, width, height) => {
      const G = planeGeom(width, height);
      if (heat) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(heat, G.left, G.top, G.pw, G.ph);
      }
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(G.left, G.top, G.pw, G.ph);
      for (const mu of [-4, -2, 0, 2, 4]) label(ctx, String(mu), G.x(mu), G.top + G.ph + 10, INK.dim, 'center');
      for (const s of SIGMA_TICKS) label(ctx, String(s), G.left - 5, G.y(Math.log(s)), INK.dim, 'right');
      label(ctx, 'mean μ', G.left + G.pw / 2, G.top + G.ph + 25, INK.text, 'center');
      ctx.save();
      ctx.translate(12, G.top + G.ph / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'σ (log scale)', 0, 0, INK.text, 'center');
      ctx.restore();
      label(ctx, 'parameter space: J(μ, σ)', G.left + 4, 10, INK.text);
      ctx.save();
      ctx.beginPath();
      ctx.rect(G.left, G.top, G.pw, G.ph);
      ctx.clip();
      const R = runs.current;
      for (const m of METHODS) {
        if (!shown[m]) continue;
        const tr = R[m].traj;
        ctx.strokeStyle = STYLE[m].colour;
        ctx.lineWidth = 1.8;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        tr.forEach((p, i) => (i ? ctx.lineTo(G.x(p.mu), G.y(p.logSigma)) : ctx.moveTo(G.x(p.mu), G.y(p.logSigma))));
        ctx.stroke();
        for (const p of tr) disc(ctx, G.x(p.mu), G.y(p.logSigma), 1.6, STYLE[m].colour);
        const last = tr[tr.length - 1];
        disc(ctx, G.x(last.mu), G.y(last.logSigma), 4.5, STYLE[m].colour);
      }
      ctx.restore();
      disc(ctx, G.x(start.mu), G.y(start.logSigma), 6, INK.agent);
      label(ctx, 'start (drag)', G.x(start.mu) + 9, G.y(start.logSigma) - 9, INK.agent);
    },
    [tick, heat, shown, start]
  );
  const dragStart = useRef(false);
  const onPlane = (e: React.PointerEvent<HTMLCanvasElement>, type: 'down' | 'move' | 'up') => {
    if (type === 'up') {
      dragStart.current = false;
      return;
    }
    if (type === 'down') {
      dragStart.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setRunning(false);
    }
    if (!dragStart.current) return;
    const [x, y] = pointerPos(e);
    const G = planeGeom(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const p = G.inv(x, y);
    setStart({
      mu: Math.round(Math.max(-4, Math.min(4, p.mu)) * 20) / 20,
      logSigma: Math.max(Math.log(0.05), Math.min(LS_RANGE[1], p.logSigma)),
    });
  };

  /* ---------- KL per update and reward ---------- */
  const klRef = useCanvas(
    (ctx, width, height) => {
      const R = runs.current;
      const n = R.vanilla.kls.length;
      const win = 40;
      const first = Math.max(0, n - win);
      const lgMin = Math.log10(KL_MIN);
      const lgMax = Math.log10(KL_MAX);
      const topH = (height - 20) * 0.55;
      const klPlot = makePlot(width, topH, [first + 0.5, first + win + 0.5], [lgMin, lgMax], { left: 46, right: 12, top: 22, bottom: 8 });
      drawAxes(ctx, klPlot, [], [-4, -2, 0, 2], { fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`) });
      label(ctx, 'KL(π_old ‖ π_new) per update (log scale)', klPlot.left + 4, 10, INK.text);
      const yd = klPlot.y(Math.log10(delta));
      ctx.strokeStyle = withAlpha(STYLE.natural.colour, 0.6);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(klPlot.left, yd);
      ctx.lineTo(klPlot.left + klPlot.width, yd);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `δ = ${delta}`, klPlot.left + klPlot.width - 4, yd - 8, STYLE.natural.colour, 'right');
      const active = METHODS.filter((m) => shown[m]);
      const slot = klPlot.width / win;
      const bw = Math.max(1, (slot * 0.8) / Math.max(1, active.length));
      for (let k = first; k < n; k++) {
        active.forEach((m, mi) => {
          const v = Math.max(KL_MIN, Math.min(KL_MAX, R[m].kls[k]));
          const x = klPlot.x(k + 1) - (slot * 0.8) / 2 + mi * bw;
          const y = klPlot.y(Math.log10(v));
          ctx.fillStyle = STYLE[m].colour;
          ctx.fillRect(x, y, Math.max(1, bw - 0.5), klPlot.top + klPlot.height - y);
        });
      }
      const jPlot = makePlot(width, height, [first, first + win], [-0.05, 1.1], {
        left: 46,
        right: 12,
        top: topH + 30,
        bottom: 30,
      });
      const ticks: number[] = [];
      for (let v = Math.ceil(first / 10) * 10; v <= first + win; v += 10) ticks.push(v);
      drawAxes(ctx, jPlot, ticks, [0, 0.5, 1], { fmtX: (v) => String(v) });
      label(ctx, 'expected reward J', jPlot.left + 4, jPlot.top - 9, INK.text);
      label(ctx, 'update', jPlot.left + jPlot.width / 2, height - 6, INK.dim, 'center');
      for (const m of active) {
        const pts = R[m].traj.map((p, i) => [i, gaussStats(curve, p).J] as [number, number]).slice(first);
        drawCurve(ctx, jPlot, pts, STYLE[m].colour, 2);
      }
      if (!n) label(ctx, 'Press Play', klPlot.left + klPlot.width / 2, klPlot.top + klPlot.height / 2, INK.dim, 'center');
    },
    [tick, shown, curve, delta]
  );

  const R = runs.current;
  const updates = R.vanilla.kls.length;
  const finished = updates >= MAX_UPDATES;
  const statsFor = (m: Method) => {
    const tr = R[m].traj;
    const p = tr[tr.length - 1];
    const kls = R[m].kls;
    return {
      J: gaussStats(curve, p).J,
      sigma: Math.exp(p.logSigma),
      last: kls.length ? kls[kls.length - 1] : NaN,
      max: kls.length ? Math.max(...kls) : NaN,
    };
  };
  const S = { vanilla: statsFor('vanilla'), natural: statsFor('natural'), ppo: statsFor('ppo') };
  let peak = -Infinity;
  for (let i = 0; i <= 400; i++) peak = Math.max(peak, curve.at(ACTION_RANGE[0] + ((ACTION_RANGE[1] - ACTION_RANGE[0]) * i) / 400));

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <div className="border-b px-4 pt-3 text-xs font-medium text-muted-foreground">A · PPO’s clipped objective</div>
        <SurrogatePanel epsilon={epsilon} />
        <div className="border-y px-4 py-2 text-xs font-medium text-muted-foreground">
          B · A Gaussian policy N(μ, σ²) climbing a reward curve with three update rules
        </div>
        <canvas
          ref={rewardRef}
          className="block w-full cursor-ns-resize touch-none"
          style={{ height: H_REWARD }}
          aria-label="Reward curve over actions, with the three policies' Gaussian densities; drag points to reshape"
          onPointerDown={(e) => onReward(e, 'down')}
          onPointerMove={(e) => onReward(e, 'move')}
          onPointerUp={(e) => onReward(e, 'up')}
          onPointerCancel={(e) => onReward(e, 'up')}
        />
        <div className="grid border-t sm:grid-cols-2">
          <canvas
            ref={planeRef}
            className="block w-full cursor-crosshair touch-none"
            style={{ height: H_LOWER }}
            aria-label="Parameter space of the policy (mean and log standard deviation) with each method's trajectory"
            onPointerDown={(e) => onPlane(e, 'down')}
            onPointerMove={(e) => onPlane(e, 'move')}
            onPointerUp={(e) => onPlane(e, 'up')}
            onPointerCancel={(e) => onPlane(e, 'up')}
          />
          <canvas
            ref={klRef}
            className="block w-full border-t sm:border-l sm:border-t-0"
            style={{ height: H_LOWER }}
            aria-label="KL divergence of each update and expected reward over updates, for each method"
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={finished}>
            {finished ? 'Finished' : running ? 'Pause' : updates ? 'Resume' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              step();
              setTick((t) => t + 1);
            }}
            disabled={finished}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              runs.current = freshRuns(start);
              setRunning(false);
              setTick((t) => t + 1);
            }}
          >
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPoints([...DEFAULT_REWARD_POINTS]);
              setStart(START);
              setRunning(false);
            }}
          >
            Default curve and start
          </ActionButton>
          <span className="text-xs text-muted-foreground">Updates per second:</span>
          <OptionGroup<number>
            aria-label="Updates per second"
            value={rate}
            onValueChange={setRate}
            options={[2, 6, 20].map((v) => ({ value: v, label: String(v) }))}
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Methods shown">
          {METHODS.map((m) => (
            <ToggleButton key={m} pressed={shown[m]} onPressedChange={() => setShown((s) => ({ ...s, [m]: !s[m] }))} tone={STYLE[m].tone}>
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: STYLE[m].colour }} />
              <MathText>{STYLE[m].name}</MathText>
            </ToggleButton>
          ))}
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <LabeledSlider label="Vanilla step size α" value={alpha} min={0.1} max={3} step={0.1} displayValue={alpha.toFixed(1)} onValueChange={setAlpha} tone="fuchsia" />
          <LabeledSlider label="Natural gradient KL per step δ" value={delta} min={0.005} max={0.1} step={0.005} displayValue={delta.toFixed(3)} onValueChange={setDelta} tone="teal" />
          <LabeledSlider label="PPO clip ε (also panel A)" value={epsilon} min={0.05} max={0.5} step={0.05} displayValue={epsilon.toFixed(2)} onValueChange={setEpsilon} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          {METHODS.map((m) => (
            <React.Fragment key={m}>
              <DemoStat value={`${S[m].J.toFixed(2)} / ${peak.toFixed(2)}`} label={`${STYLE[m].name}: reward (σ = ${S[m].sigma.toFixed(2)})`} tone={STYLE[m].tone} />
              <DemoStat
                value={fmtKL(S[m].last)}
                label={`last KL (largest ${fmtKL(S[m].max)})`}
                tone={STYLE[m].tone}
                alarming={S[m].last > 1}
              />
            </React.Fragment>
          ))}
        </div>
        <DemoCallout>
          {!updates ? (
            <>
              All three start from the same policy (orange dot) and see the exact gradient. Press Play and watch the KL
              bars: they measure how much each update changed the policy’s behaviour, not its parameters.
            </>
          ) : S.vanilla.max > 1 ? (
            <>
              The vanilla rule just took an update with KL <MathText>{fmtKL(S.vanilla.max)}</MathText>: once σ is small, a parameter step that
              was harmless at σ = 1 throws the whole distribution off the peak, and it bounces about. The natural gradient
              moves exactly δ = {delta} per update however narrow σ gets, and PPO’s clipping keeps its updates small too.
            </>
          ) : (
            <>
              So far every rule is behaving. Vanilla gradient ascent moves the parameters by α · ∇J; as σ shrinks the same
              parameter step means a bigger change of behaviour. Raise α, or drag the start onto the slope of the tall
              peak, to see it overshoot.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The policy samples an action a ~ N(μ, σ²) and earns r(a). All three rules use exact expectations computed by
          quadrature (no sampling noise), with parameters (μ, log σ). Vanilla: θ ← θ + α ∇J. Natural: θ ← θ + η F⁻¹∇J,
          with F = diag(1/σ², 2) the Fisher information and η chosen so each step has KL ≈ δ. PPO: 10 Adam steps
          (step size 0.01) on the clipped surrogate with normalised advantages. In panel A, solid is the clipped objective
          and dashed the unclipped r · Â; grey bands are where the gradient vanishes. σ is floored at 0.02.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
