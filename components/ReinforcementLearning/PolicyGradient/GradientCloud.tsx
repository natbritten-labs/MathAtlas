'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { mulberry32, type Rng } from '@/lib/rl/random';
import {
  estimatorCovTrace,
  exactGradient,
  expectedReturn,
  optimalBaseline,
  reinforceBatch,
  softmaxPolicy,
  type Vec2,
} from '@/lib/rl/policy-gradient';
import { INK, SERIES, disc, label, pointerPos, useAnimationLoop, useCanvas, valueColor } from '../shared/canvas';
import { arrow, contourSegments, covEllipse, observeVisibility, stats2, withAlpha } from './helpers';

/**
 * The REINFORCE estimator on a policy small enough to see whole: a softmax
 * over three actions with logits (θ₁, θ₂, 0). The exact expected return J(θ)
 * is the heatmap, the exact gradient the white arrow, and every batch of
 * sampled episodes adds one estimate to a cloud — with and without a
 * baseline, from the same samples. "Climb" runs stochastic gradient ascent.
 */

const RANGE = 5;
const GRID = 60;
const IMG = 120;
const MAX_CLOUD = 400;
const CLIMB_STEPS = 200;
const NONE = SERIES[0];
const BASE = SERIES[1];
const ACTION_NAMES = ['A', 'B', 'C'];
const H_MAIN = 400;

type BaselineMode = 'running' | 'optimal';
type Mode = 'cloud' | 'climb';

interface Geometry {
  size: number;
  ox: number;
  oy: number;
  tx: (t: number) => number;
  ty: (t: number) => number;
  inv: (px: number, py: number) => Vec2;
}

function geometry(width: number, height: number): Geometry {
  const pad = 30;
  const size = Math.max(40, Math.min(width, height) - 2 * pad);
  const ox = (width - size) / 2;
  const oy = (height - size) / 2;
  const tx = (t: number) => ox + ((t + RANGE) / (2 * RANGE)) * size;
  const ty = (t: number) => oy + size - ((t + RANGE) / (2 * RANGE)) * size;
  const inv = (px: number, py: number): Vec2 => [
    ((px - ox) / size) * 2 * RANGE - RANGE,
    ((oy + size - py) / size) * 2 * RANGE - RANGE,
  ];
  return { size, ox, oy, tx, ty, inv };
}

const clampT = (v: number) => Math.max(-RANGE, Math.min(RANGE, v));

export function GradientCloud() {
  const [rewards, setRewards] = useState<number[]>([0.2, 1.0, 0.5]);
  const [offset, setOffset] = useState(0);
  const [theta, setTheta] = useState<Vec2>([0.5, -1]);
  const [batch, setBatch] = useState(10);
  const [baselineMode, setBaselineMode] = useState<BaselineMode>('running');
  const [showNone, setShowNone] = useState(true);
  const [showBase, setShowBase] = useState(true);
  const [mode, setMode] = useState<Mode>('cloud');
  const [alpha, setAlpha] = useState(2);
  const [seed, setSeed] = useState(1);
  const [auto, setAuto] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);

  const rng = useRef<Rng>(mulberry32(1));
  const cloudNone = useRef<Vec2[]>([]);
  const cloudBase = useRef<Vec2[]>([]);
  const runningMean = useRef(0);
  const paths = useRef<{ none: Vec2[]; base: Vec2[]; meanBase: number }>({ none: [], base: [], meanBase: 0 });
  const sinceLast = useRef(0);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const shifted = useMemo(() => rewards.map((r) => r + offset), [rewards, offset]);

  // Start a fresh cloud whenever anything that changes the estimator changes.
  const resetCloud = useCallback(() => {
    cloudNone.current = [];
    cloudBase.current = [];
    // Warm the running mean of returns up with one unshown batch.
    runningMean.current = reinforceBatch(theta, shifted, 20, 0, rng.current).meanReturn;
    setTick((t) => t + 1);
  }, [theta, shifted]);

  const resetClimb = useCallback(() => {
    const warm = reinforceBatch(theta, shifted, 20, 0, rng.current).meanReturn;
    paths.current = { none: [theta], base: [theta], meanBase: warm };
    setTick((t) => t + 1);
  }, [theta, shifted]);

  useEffect(() => {
    rng.current = mulberry32(seed * 7919 + 13);
  }, [seed]);

  useEffect(() => {
    resetCloud();
    resetClimb();
    setAuto(false);
  }, [resetCloud, resetClimb, batch, baselineMode, seed]);

  const baselineAt = (th: Vec2, running: number) =>
    baselineMode === 'optimal' ? optimalBaseline(th, shifted) : running;

  const sample = (count: number) => {
    for (let k = 0; k < count; k++) {
      const b = baselineAt(theta, runningMean.current);
      const s = reinforceBatch(theta, shifted, batch, b, rng.current);
      cloudNone.current.push(s.gNoBaseline);
      cloudBase.current.push(s.g);
      runningMean.current += 0.1 * (s.meanReturn - runningMean.current);
    }
    if (cloudNone.current.length > MAX_CLOUD) {
      cloudNone.current = cloudNone.current.slice(-MAX_CLOUD);
      cloudBase.current = cloudBase.current.slice(-MAX_CLOUD);
    }
    setTick((t) => t + 1);
  };

  const climbStep = () => {
    const P = paths.current;
    if (P.none.length > CLIMB_STEPS) return false;
    const tn = P.none[P.none.length - 1];
    const tb = P.base[P.base.length - 1];
    const sn = reinforceBatch(tn, shifted, batch, 0, rng.current);
    const sb = reinforceBatch(tb, shifted, batch, baselineAt(tb, P.meanBase), rng.current);
    P.meanBase += 0.1 * (sb.meanReturn - P.meanBase);
    P.none.push([clampT(tn[0] + alpha * sn.gNoBaseline[0]), clampT(tn[1] + alpha * sn.gNoBaseline[1])]);
    P.base.push([clampT(tb[0] + alpha * sb.g[0]), clampT(tb[1] + alpha * sb.g[1])]);
    return true;
  };

  useAnimationLoop(
    (dt) => {
      sinceLast.current += dt;
      if (sinceLast.current < (mode === 'cloud' ? 0.08 : 0.05)) return;
      sinceLast.current = 0;
      if (mode === 'cloud') sample(1);
      else if (!climbStep()) setAuto(false);
      else setTick((t) => t + 1);
    },
    auto && visible
  );

  // The landscape image and contours depend only on the rewards.
  const landscape = useMemo(() => {
    const lo = Math.min(...rewards);
    const hi = Math.max(...rewards);
    const mid = (lo + hi) / 2;
    const half = Math.max(1e-6, (hi - lo) / 2);
    let canvas: HTMLCanvasElement | null = null;
    if (typeof document !== 'undefined') {
      canvas = document.createElement('canvas');
      canvas.width = IMG;
      canvas.height = IMG;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = ctx.createImageData(IMG, IMG);
        for (let j = 0; j < IMG; j++) {
          for (let i = 0; i < IMG; i++) {
            const t1 = -RANGE + ((i + 0.5) / IMG) * 2 * RANGE;
            const t2 = RANGE - ((j + 0.5) / IMG) * 2 * RANGE;
            const J = expectedReturn([t1, t2], rewards);
            const m = valueColor(J - mid, half).match(/\d+/g)!.map(Number);
            const k = (j * IMG + i) * 4;
            img.data[k] = m[0];
            img.data[k + 1] = m[1];
            img.data[k + 2] = m[2];
            img.data[k + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      }
    }
    const field: number[][] = [];
    for (let j = 0; j <= GRID; j++) {
      const row: number[] = [];
      for (let i = 0; i <= GRID; i++) {
        row.push(expectedReturn([-RANGE + (i / GRID) * 2 * RANGE, -RANGE + (j / GRID) * 2 * RANGE], rewards));
      }
      field.push(row);
    }
    const levels: number[] = [];
    for (let k = 1; k < 10; k++) levels.push(lo + ((hi - lo) * k) / 10);
    const contours = levels.map((l) => contourSegments(field, l));
    return { canvas, contours };
  }, [rewards]);

  const g = exactGradient(theta, shifted);
  const gNorm = Math.hypot(g[0], g[1]);
  const scale = Math.max(3, Math.min(40, 2.2 / Math.max(gNorm, 1e-6)));

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const G = geometry(width, height);
      const { size, ox, oy, tx, ty } = G;
      if (landscape.canvas) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(landscape.canvas, ox, oy, size, size);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, size, size);
      ctx.clip();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
      ctx.lineWidth = 1;
      for (const segs of landscape.contours) {
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segs) {
          ctx.moveTo(ox + (x0 / GRID) * size, oy + size - (y0 / GRID) * size);
          ctx.lineTo(ox + (x1 / GRID) * size, oy + size - (y1 / GRID) * size);
        }
        ctx.stroke();
      }

      const px = tx(theta[0]);
      const py = ty(theta[1]);
      const unit = size / (2 * RANGE); // pixels per θ unit
      if (mode === 'cloud') {
        const draw = (cloud: Vec2[], colour: string) => {
          const a = Math.max(0.12, Math.min(0.5, 12 / Math.max(1, cloud.length)));
          for (const e of cloud) {
            const ex = px + e[0] * scale * unit;
            const ey = py - e[1] * scale * unit;
            ctx.strokeStyle = withAlpha(colour, a * 0.7);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            disc(ctx, ex, ey, 2.2, withAlpha(colour, Math.min(1, a * 2)));
          }
          if (cloud.length >= 3) {
            const st = stats2(cloud);
            const mx = px + st.mean[0] * scale * unit;
            const my = py - st.mean[1] * scale * unit;
            covEllipse(ctx, mx, my, st.cov, scale * unit, colour);
            ctx.strokeStyle = colour;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(mx, my, 5, 0, 2 * Math.PI);
            ctx.stroke();
          }
        };
        if (showNone) draw(cloudNone.current, NONE);
        if (showBase) draw(cloudBase.current, BASE);
        arrow(ctx, px, py, px + g[0] * scale * unit, py - g[1] * scale * unit, INK.truth, 3, 12);
      } else {
        const drawPath = (path: Vec2[], colour: string) => {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.8;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          path.forEach((t, i) => (i ? ctx.lineTo(tx(t[0]), ty(t[1])) : ctx.moveTo(tx(t[0]), ty(t[1]))));
          ctx.stroke();
          const last = path[path.length - 1];
          disc(ctx, tx(last[0]), ty(last[1]), 5, colour);
        };
        if (showNone) drawPath(paths.current.none, NONE);
        if (showBase) drawPath(paths.current.base, BASE);
      }
      ctx.restore();

      // start / current θ marker
      disc(ctx, px, py, 7, INK.agent);
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, 2 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, size, size);
      for (const t of [-4, -2, 0, 2, 4]) {
        label(ctx, String(t), tx(t), oy + size + 10, INK.dim, 'center');
        label(ctx, String(t), ox - 6, ty(t), INK.dim, 'right');
      }
      label(ctx, 'θ₁ (logit of A)', ox + size, oy + size + 22, INK.text, 'right');
      ctx.save();
      ctx.translate(ox - 22, oy);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'θ₂ (logit of B)', 0, 0, INK.text, 'right');
      ctx.restore();
      label(ctx, mode === 'cloud' ? `arrows drawn × ${scale.toFixed(0)}` : `step α = ${alpha}`, ox + 6, oy + 12, INK.text);
      if (mode === 'cloud' && cloudNone.current.length === 0) {
        label(ctx, 'Press Sample to draw a batch of episodes', ox + size / 2, oy + size - 16, INK.text, 'center');
      }
    },
    [tick, theta, landscape, mode, showNone, showBase, scale, alpha, shifted]
  );

  const dragging = useRef(false);
  const onLandscape = (e: React.PointerEvent<HTMLCanvasElement>, type: 'down' | 'move' | 'up') => {
    if (type === 'down') {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (type === 'up') {
      dragging.current = false;
      return;
    }
    if (!dragging.current) return;
    const [x, y] = pointerPos(e);
    const G = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const t = G.inv(x, y);
    setTheta([Math.round(clampT(t[0]) * 20) / 20, Math.round(clampT(t[1]) * 20) / 20]);
  };

  // Reward bars with the policy's probabilities beside them.
  const pi = softmaxPolicy(theta);
  const barsGeom = (w: number, h: number) => {
    const top = 34;
    const bottom = h - 34;
    const colW = w / 3;
    return { top, bottom, colW, y: (r: number) => bottom - r * (bottom - top), inv: (py: number) => (bottom - py) / (bottom - top) };
  };
  const barsRef = useCanvas(
    (ctx, w, h) => {
      const B = barsGeom(w, h);
      label(ctx, 'reward r(a) — drag', w / 2, 12, INK.text, 'center');
      for (let a = 0; a < 3; a++) {
        const cx = B.colW * (a + 0.5);
        const bw = Math.min(34, B.colW * 0.42);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.fillRect(cx - bw, B.top, bw, B.bottom - B.top);
        ctx.fillStyle = INK.reward;
        ctx.fillRect(cx - bw, B.y(rewards[a]), bw, B.bottom - B.y(rewards[a]));
        ctx.fillStyle = INK.agent;
        ctx.fillRect(cx + 3, B.y(pi[a]), bw * 0.45, B.bottom - B.y(pi[a]));
        label(ctx, (rewards[a] + offset).toFixed(2), cx - bw / 2, B.y(rewards[a]) - 9, INK.reward, 'center');
        label(ctx, `${Math.round(pi[a] * 100)}%`, cx + 3 + bw * 0.22, B.y(pi[a]) - 9, INK.agent, 'center');
        label(ctx, ACTION_NAMES[a], cx, B.bottom + 14, INK.text, 'center');
      }
      label(ctx, 'green: reward   orange: π(a | θ)', w / 2, h - 6, INK.dim, 'center');
    },
    [rewards, pi[0], pi[1], offset]
  );
  const barDrag = useRef<number | null>(null);
  const onBars = (e: React.PointerEvent<HTMLCanvasElement>, type: 'down' | 'move' | 'up') => {
    const [x, y] = pointerPos(e);
    const B = barsGeom(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    if (type === 'down') {
      barDrag.current = Math.max(0, Math.min(2, Math.floor(x / B.colW)));
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (type === 'up') {
      barDrag.current = null;
      return;
    }
    const a = barDrag.current;
    if (a === null) return;
    const r = Math.round(Math.max(0, Math.min(1, B.inv(y))) * 20) / 20;
    setRewards((rs) => (rs[a] === r ? rs : rs.map((v, i) => (i === a ? r : v))));
  };

  // Readouts
  const stNone = stats2(cloudNone.current);
  const stBase = stats2(cloudBase.current);
  const n = cloudNone.current.length;
  const J = expectedReturn(theta, shifted);
  const bNow = baselineMode === 'optimal' ? optimalBaseline(theta, shifted) : J;
  const exactNone = estimatorCovTrace(theta, shifted, 0) / batch;
  const exactBase = estimatorCovTrace(theta, shifted, bNow) / batch;
  const P = paths.current;
  const climbJ = (path: Vec2[]) => expectedReturn(path[path.length - 1] ?? theta, shifted);
  const fmtV = (v: Vec2) => `(${v[0].toFixed(3)}, ${v[1].toFixed(3)})`;
  const fmtTr = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toFixed(4));

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid sm:grid-cols-[minmax(0,1fr)_200px]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: H_MAIN }}
          aria-label="Expected return over the two policy parameters, with the true gradient and a cloud of REINFORCE estimates"
          onPointerDown={(e) => onLandscape(e, 'down')}
          onPointerMove={(e) => onLandscape(e, 'move')}
          onPointerUp={(e) => onLandscape(e, 'up')}
          onPointerCancel={(e) => onLandscape(e, 'up')}
        />
        <canvas
          ref={barsRef}
          className="block h-[170px] w-full cursor-ns-resize touch-none border-t sm:h-[400px] sm:border-l sm:border-t-0"
          aria-label="Rewards of the three actions (drag to change) and the policy's probabilities"
          onPointerDown={(e) => onBars(e, 'down')}
          onPointerMove={(e) => onBars(e, 'move')}
          onPointerUp={(e) => onBars(e, 'up')}
          onPointerCancel={(e) => onBars(e, 'up')}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Mode>
            aria-label="View"
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setAuto(false);
            }}
            options={[
              { value: 'cloud', label: 'Gradient cloud' },
              { value: 'climb', label: 'Climb' },
            ]}
          />
          {mode === 'cloud' ? (
            <>
              <ActionButton primary onClick={() => sample(1)}>
                Sample a batch
              </ActionButton>
              <ActionButton onClick={() => sample(100)}>Sample × 100</ActionButton>
              <ToggleButton pressed={auto} onPressedChange={setAuto}>
                Keep sampling
              </ToggleButton>
              <ActionButton onClick={resetCloud}>Clear</ActionButton>
            </>
          ) : (
            <>
              <ActionButton primary onClick={() => setAuto((a) => !a)} disabled={P.none.length > CLIMB_STEPS}>
                {auto ? 'Pause' : P.none.length > 1 ? 'Resume' : 'Climb'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  climbStep();
                  setTick((t) => t + 1);
                }}
              >
                Step
              </ActionButton>
              <ActionButton
                onClick={() => {
                  resetClimb();
                  setAuto(false);
                }}
              >
                Reset
              </ActionButton>
            </>
          )}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showNone} onPressedChange={setShowNone} tone="cyan">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: NONE }} />
            No baseline
          </ToggleButton>
          <ToggleButton pressed={showBase} onPressedChange={setShowBase} tone="violet">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: BASE }} />
            With baseline
          </ToggleButton>
          <span className="ml-2 text-xs text-muted-foreground">Baseline b:</span>
          <OptionGroup<BaselineMode>
            aria-label="Baseline"
            value={baselineMode}
            onValueChange={setBaselineMode}
            options={[
              { value: 'running', label: 'running mean of returns' },
              { value: 'optimal', label: 'optimal constant b*' },
            ]}
          />
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <LabeledSlider label="Episodes per batch N" value={batch} min={1} max={100} step={1} onValueChange={setBatch} />
          <LabeledSlider
            label="Reward offset (added to every reward)"
            value={offset}
            min={-5}
            max={10}
            step={0.5}
            displayValue={offset > 0 ? `+${offset}` : String(offset)}
            onValueChange={setOffset}
          />
          <LabeledSlider
            label="Climb step size α"
            value={alpha}
            min={0.25}
            max={8}
            step={0.25}
            onValueChange={setAlpha}
            disabled={mode !== 'climb'}
          />
        </div>
        {mode === 'cloud' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={fmtV(g)} label="true gradient ∇J(θ)" />
            <DemoStat value={n ? fmtV(stNone.mean) : '—'} label={`mean of ${n} estimates, no baseline`} tone="cyan" />
            <DemoStat value={n ? fmtV(stBase.mean) : '—'} label={`mean of ${n} estimates, with baseline`} tone="violet" />
            <DemoStat value={`${(exactNone / Math.max(exactBase, 1e-12)).toFixed(exactNone / exactBase > 100 ? 0 : 1)}×`} label="variance cut by the baseline (exact)" />
            <DemoStat value={n > 2 ? fmtTr(stNone.trace) : '—'} label={`spread (trace of covariance), no baseline; exact ${fmtTr(exactNone)}`} tone="cyan" alarming={exactNone > 1} />
            <DemoStat value={n > 2 ? fmtTr(stBase.trace) : '—'} label={`spread with baseline; exact ${fmtTr(exactBase)}`} tone="violet" />
            <DemoStat value={J.toFixed(3)} label="expected return J(θ)" />
            <DemoStat value={bNow.toFixed(3)} label={baselineMode === 'optimal' ? 'optimal constant b*' : 'baseline ≈ mean return (J)'} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={`${P.none.length - 1} / ${CLIMB_STEPS}`} label="ascent steps" />
            <DemoStat value={climbJ(P.none).toFixed(3)} label="J at the end of the no-baseline path" tone="cyan" />
            <DemoStat value={climbJ(P.base).toFixed(3)} label="J at the end of the baseline path" tone="violet" />
            <DemoStat value={(Math.max(...shifted)).toFixed(3)} label="best possible J" />
          </div>
        )}
        <DemoCallout>
          {mode === 'climb' ? (
            offset >= 5 ? (
              <>
                With +{offset} on every reward the optimum has not moved, but each no-baseline step is now dominated by
                noise of size ~{offset}: the blue path lurches across the landscape while the purple one walks uphill.
              </>
            ) : (
              <>
                Both paths follow the same noisy rule θ ← θ + α ĝ from the orange start (drag it anywhere). They head for
                the corner where the best action’s probability approaches one. Raise the reward offset and run again.
              </>
            )
          ) : n < 5 ? (
            <>
              Each estimate is (1/N) Σ G · ∇log π(a | θ): push up the log-probability of every action taken, in
              proportion to the return it got. One batch is a noisy guess; sample many and look at where they centre.
            </>
          ) : offset >= 5 ? (
            <>
              Adding {offset} to every reward leaves J’s shape and the true gradient untouched, yet the blue cloud has
              blown up — its spread is about {(exactNone / Math.max(exactBase, 1e-12)).toFixed(0)} times the purple
              one’s. Without a baseline every sampled action is pushed up hard, and only the averaging over many samples
              cancels it out.
            </>
          ) : (
            <>
              Both clouds centre on the white arrow — the estimator is unbiased with or without a baseline — but the
              purple cloud is tighter. Subtracting b from every return removes a term whose average is exactly zero,
              because E[∇log π] = 0, and that term was pure noise.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The policy picks action A, B or C with probabilities softmax(θ₁, θ₂, 0), and each episode is one choice with
          a fixed reward. The heatmap is the exact J(θ) (green high, rose low) with contours; the white arrow is the exact
          gradient. Thin lines are batch estimates, the rings their means and the dashed ellipses one standard deviation.
          Blue uses no baseline and purple subtracts b, computed from the same samples. Drag on the landscape to move θ,
          and drag the green bars to change the rewards.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
