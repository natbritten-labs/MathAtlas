'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { mulberry32 } from '@/lib/rl/random';
import { BairdRun, DEFAULT_BAIRD, N_STATES, SOLID_STATE, verdict, type BairdConfig, type Transition } from '@/lib/rl/baird';
import { FONT, INK, SERIES, label, makePlot, prepareCanvas, useAnimationLoop, valueColor } from '../shared/canvas';
import { sci, symlog, useInView, withAlpha } from './helpers';

/**
 * Baird's counterexample with the three legs of the deadly triad as switches.
 * Left: the seven-state diagram, each state coloured by its current estimate
 * v̂(s), with sampled transitions animated. Right: every weight over time on a
 * symmetric log scale, so divergence to ±∞ reads as a straight climb.
 */

const H = 320;
const MAX_RECORDS = 3000;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (i: number) => String(i).split('').map((d) => SUB[Number(d)]).join('');

function weightColour(j: number, nW: number): string {
  if (j < 6) return withAlpha(SERIES[0], 0.5 + 0.08 * j);
  if (j === 6) return SERIES[2];
  return nW === 8 ? SERIES[1] : SERIES[2];
}

interface History {
  steps: number[];
  w: Float64Array[];
  norms: number[];
  stride: number;
  sinceRecord: number;
}

function newHistory(run: BairdRun): History {
  return { steps: [0], w: [Float64Array.from(run.w)], norms: [run.weightNorm()], stride: 1, sinceRecord: 0 };
}

function record(h: History, run: BairdRun) {
  h.sinceRecord++;
  if (h.sinceRecord < h.stride && !run.blownUp) return;
  h.sinceRecord = 0;
  h.steps.push(run.steps);
  h.w.push(Float64Array.from(run.w));
  h.norms.push(run.weightNorm());
  if (h.steps.length > MAX_RECORDS) {
    const keep = (_: unknown, i: number) => i % 2 === 0 || i === h.steps.length - 1;
    h.steps = h.steps.filter(keep);
    h.w = h.w.filter(keep);
    h.norms = h.norms.filter(keep);
    h.stride *= 2;
  }
}

// ---------------------------------------------------------------------------
// Diagram geometry
// ---------------------------------------------------------------------------

function nodeRadius(w: number): number {
  return Math.max(14, Math.min(24, w / 18));
}

function nodePos(s: number, w: number, h: number): [number, number] {
  if (s === SOLID_STATE) return [w / 2, h * 0.76];
  const margin = Math.min(60, w * 0.1);
  return [margin + ((w - 2 * margin) * s) / 5, h * 0.32];
}

function pathPoint(from: number, to: number, t: number, w: number, h: number): [number, number] {
  const [x0, y0] = nodePos(from, w, h);
  const [x1, y1] = nodePos(to, w, h);
  if (from === to && from === SOLID_STATE) {
    // around the self-loop drawn under state 7
    const R = nodeRadius(w);
    const a = -Math.PI / 2 + t * 2 * Math.PI;
    return [x0 + 13 * Math.cos(a), y0 + R + 12 + 13 * Math.sin(a)];
  }
  if (to === SOLID_STATE) return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  // dashed: curve, over the top row for top → top, or bowed for 7 → top
  let cx: number;
  let cy: number;
  if (from === SOLID_STATE) {
    cx = (x0 + x1) / 2 + (x1 < x0 ? -40 : 40);
    cy = (y0 + y1) / 2 + 10;
  } else {
    cx = (x0 + x1) / 2;
    cy = y0 - 70 - Math.abs(x1 - x0) * 0.15;
  }
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
}

function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, size = 7) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(ang - 0.4), y - size * Math.sin(ang - 0.4));
  ctx.lineTo(x - size * Math.cos(ang + 0.4), y - size * Math.sin(ang + 0.4));
  ctx.closePath();
  ctx.fill();
}

function drawDiagram(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  run: BairdRun,
  anim: { tr: Transition | null; t: number },
  cfg: BairdConfig
) {
  const R = nodeRadius(w);
  const vals = run.values();
  const maxAbs = Math.max(12, ...vals.map(Math.abs));
  const scale = symlog(maxAbs);

  // solid edges: every state → 7
  ctx.lineWidth = 1.4;
  for (let s = 0; s < 6; s++) {
    const [x0, y0] = nodePos(s, w, h);
    const [x1, y1] = nodePos(SOLID_STATE, w, h);
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const active = anim.tr && anim.tr.s === s && anim.tr.next === SOLID_STATE;
    ctx.strokeStyle = active ? INK.policy : 'rgba(226, 232, 240, 0.35)';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.moveTo(x0 + R * Math.cos(ang), y0 + R * Math.sin(ang));
    ctx.lineTo(x1 - R * Math.cos(ang), y1 - R * Math.sin(ang));
    ctx.stroke();
    arrowHead(ctx, x1 - R * Math.cos(ang), y1 - R * Math.sin(ang), ang);
  }
  // 7 self-loop (solid)
  {
    const [x, y] = nodePos(SOLID_STATE, w, h);
    ctx.strokeStyle = anim.tr && anim.tr.s === SOLID_STATE && anim.tr.next === SOLID_STATE ? INK.policy : 'rgba(226, 232, 240, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y + R + 12, 13, -Math.PI * 0.15, Math.PI * 1.15);
    ctx.stroke();
  }
  // dashed edges: 7 → each of 1–6, and the top row's arc
  ctx.setLineDash([5, 4]);
  for (let s = 0; s < 6; s++) {
    const active = anim.tr && anim.tr.s === SOLID_STATE && anim.tr.next === s;
    ctx.strokeStyle = active ? INK.policy : 'rgba(148, 163, 184, 0.3)';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const [px, py] = pathPoint(SOLID_STATE, s, 0.12 + (0.76 * i) / 24, w, h);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  {
    const [xa, ya] = nodePos(0, w, h);
    const [xb] = nodePos(5, w, h);
    const activeTop = anim.tr && anim.tr.s !== SOLID_STATE && anim.tr.next !== SOLID_STATE;
    ctx.strokeStyle = activeTop ? INK.policy : 'rgba(148, 163, 184, 0.3)';
    ctx.beginPath();
    ctx.moveTo(xa, ya - R - 4);
    ctx.bezierCurveTo(xa + 30, ya - R - 48, xb - 30, ya - R - 48, xb, ya - R - 4);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  label(ctx, 'dashed: to one of 1–6 at random', w / 2, h * 0.32 - R - 46, INK.dim, 'center');

  // nodes
  for (let s = 0; s < N_STATES; s++) {
    const [x, y] = nodePos(s, w, h);
    const v = vals[s];
    ctx.fillStyle = valueColor(symlog(v), scale);
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.fill();
    const here = run.state === s && cfg.updates === 'sampled';
    ctx.strokeStyle = here ? INK.agent : 'rgba(226, 232, 240, 0.6)';
    ctx.lineWidth = here ? 3 : 1.2;
    ctx.stroke();
    label(ctx, sci(v, 1), x, y, INK.text, 'center', '11px ui-monospace, SFMono-Regular, Menlo, monospace');
    const formula = cfg.approximation ? (s < 6 ? `2w${sub(s + 1)}+w₈` : 'w₇+2w₈') : `w${sub(s + 1)}`;
    label(ctx, `${s + 1}`, x - R - 2, y - R + 2, INK.dim, 'right');
    label(ctx, formula, x, s === SOLID_STATE ? y - R - 10 : y + R + 12, INK.muted, 'center');
  }

  // moving token
  if (anim.tr && anim.t < 1) {
    const [px, py] = pathPoint(anim.tr.s, anim.tr.next, anim.t, w, h);
    ctx.fillStyle = INK.agent;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    if (cfg.offPolicy && cfg.bootstrap) {
      label(ctx, `ρ = ${anim.tr.rho === 0 ? '0' : anim.tr.rho.toFixed(0)}`, px + 9, py - 9, anim.tr.rho === 0 ? INK.muted : INK.agent);
    }
  }

  ctx.font = FONT;
  const legend = cfg.offPolicy
    ? 'behaviour b: dashed 6/7, solid 1/7 · target π: always solid'
    : 'on-policy: learning about b itself (dashed 6/7, solid 1/7)';
  label(ctx, legend, 8, h - 12, INK.dim);
  label(ctx, 'solid → 7', 8, 14, INK.dim);
}

function drawWeights(ctx: CanvasRenderingContext2D, w: number, h: number, hist: History, nW: number) {
  const lastStep = Math.max(50, hist.steps[hist.steps.length - 1] ?? 0);
  let maxS = 1.5;
  for (const ws of hist.w) for (let j = 0; j < ws.length; j++) maxS = Math.max(maxS, Math.abs(symlog(ws[j])));
  maxS = Math.ceil(maxS);
  const plot = makePlot(w, h, [0, lastStep], [-maxS, maxS], { left: 58, right: 44, top: 16, bottom: 36 });
  // y ticks at powers of ten (symlog)
  ctx.save();
  ctx.font = FONT;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const stepTick = maxS > 12 ? 5 : maxS > 6 ? 2 : 1;
  for (let k = -maxS; k <= maxS; k++) {
    if (k % stepTick !== 0) continue;
    const y = plot.y(k);
    ctx.strokeStyle = k === 0 ? INK.axis : INK.grid;
    ctx.beginPath();
    ctx.moveTo(plot.left, y);
    ctx.lineTo(plot.left + plot.width, y);
    ctx.stroke();
    ctx.fillStyle = INK.dim;
    const lbl = k === 0 ? '0' : `${k < 0 ? '−' : ''}10${superscriptStr(Math.abs(k))}`;
    ctx.fillText(lbl, plot.left - 6, y);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i <= 4; i++) {
    const s = (lastStep * i) / 4;
    ctx.fillText(s >= 10000 ? `${(s / 1000).toFixed(0)}k` : String(Math.round(s)), plot.x(s), plot.top + plot.height + 6);
  }
  ctx.fillStyle = INK.text;
  ctx.textBaseline = 'bottom';
  ctx.fillText('updates', plot.left + plot.width / 2, plot.top + plot.height + 34);
  ctx.strokeStyle = INK.axis;
  ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
  ctx.restore();

  // weight lines
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  for (let j = nW - 1; j >= 0; j--) {
    ctx.strokeStyle = weightColour(j, nW);
    ctx.lineWidth = j >= 6 ? 2.2 : 1.4;
    ctx.beginPath();
    for (let i = 0; i < hist.steps.length; i++) {
      const x = plot.x(hist.steps[i]);
      const y = plot.y(symlog(hist.w[i][j]));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // end labels: w₇, w₈, then one label for w₁…w₆ where it does not collide
  const lastW = hist.w[hist.w.length - 1];
  const clampY = (y: number) => Math.max(plot.top + 6, Math.min(plot.top + plot.height - 6, y));
  const placed: number[] = [];
  const named: [string, number, number][] = [];
  for (let j = 6; j < nW; j++) named.push([`w${sub(j + 1)}`, symlog(lastW[j]), j]);
  let mean = 0;
  for (let j = 0; j < 6; j++) mean += symlog(lastW[j]) / 6;
  named.push(['w₁…₆', mean, 0]);
  for (const [name, val, j] of named) {
    const y = clampY(plot.y(val));
    if (placed.some((p) => Math.abs(p - y) < 12)) continue;
    placed.push(y);
    label(ctx, name, plot.left + plot.width + 4, y, weightColour(j === 0 ? 5 : j, nW));
  }
  label(ctx, 'weights (symmetric log scale)', plot.left + 6, plot.top + 10, INK.text);
}

function superscriptStr(i: number): string {
  const S = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(i).split('').map((d) => S[Number(d)]).join('');
}

// ---------------------------------------------------------------------------

export function DeadlyTriad() {
  const [approximation, setApproximation] = useState(true);
  const [bootstrap, setBootstrap] = useState(true);
  const [offPolicy, setOffPolicy] = useState(true);
  const [updates, setUpdates] = useState<BairdConfig['updates']>('sampled');
  const [learner, setLearner] = useState<BairdConfig['learner']>('semi-gradient');
  const [alpha, setAlpha] = useState(DEFAULT_BAIRD.alpha);
  const [speed, setSpeed] = useState(300);
  const [playing, setPlaying] = useState(false);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const cfg: BairdConfig = { ...DEFAULT_BAIRD, approximation, bootstrap, offPolicy, updates, learner, alpha };
  const cfgKey = JSON.stringify(cfg);

  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialRun] = useState(() => new BairdRun(cfg, mulberry32(seed)));
  const runRef = useRef<BairdRun>(initialRun);
  const histRef = useRef<History>(newHistory(runRef.current));
  const accRef = useRef(0);
  const animRef = useRef<{ tr: Transition | null; start: number }>({ tr: null, start: 0 });
  const lastTickRef = useRef(0);
  const diagramRef = useRef<HTMLCanvasElement>(null);
  const weightsRef = useRef<HTMLCanvasElement>(null);

  const bump = useCallback(() => setTick((t) => t + 1), []);

  // A fresh run whenever the configuration or seed changes; keep playing if it was.
  useEffect(() => {
    runRef.current = new BairdRun(JSON.parse(cfgKey) as BairdConfig, mulberry32(seed));
    histRef.current = newHistory(runRef.current);
    animRef.current = { tr: null, start: 0 };
    accRef.current = 0;
    bump();
  }, [cfgKey, seed, bump]);

  const draw = useCallback(() => {
    const run = runRef.current;
    const d = diagramRef.current && prepareCanvas(diagramRef.current);
    if (d) {
      d.ctx.fillStyle = INK.background;
      d.ctx.fillRect(0, 0, d.width, d.height);
      const dur = Math.min(0.35, 1.5 / Math.max(1, speed));
      const t = animRef.current.tr ? (performance.now() - animRef.current.start) / 1000 / dur : 1;
      drawDiagram(d.ctx, d.width, d.height, run, { tr: animRef.current.tr, t }, run.cfg);
    }
    const g = weightsRef.current && prepareCanvas(weightsRef.current);
    if (g) {
      g.ctx.fillStyle = INK.background;
      g.ctx.fillRect(0, 0, g.width, g.height);
      drawWeights(g.ctx, g.width, g.height, histRef.current, run.w.length);
    }
  }, [speed]);

  const advance = useCallback(
    (n: number) => {
      const run = runRef.current;
      const hist = histRef.current;
      const start = performance.now();
      for (let i = 0; i < n; i++) {
        const ok = run.step();
        record(hist, run);
        if (!ok) {
          setPlaying(false);
          break;
        }
        if ((i & 63) === 63 && performance.now() - start > 9) break;
      }
      if (run.last) animRef.current = { tr: run.last, start: performance.now() };
    },
    []
  );

  useAnimationLoop((dt) => {
    if (playing) {
      accRef.current += dt * speed;
      const n = Math.floor(accRef.current);
      if (n > 0) {
        accRef.current -= n;
        advance(n);
      }
    }
    draw();
    const now = performance.now();
    if (now - lastTickRef.current > 150) {
      lastTickRef.current = now;
      bump();
    }
  }, inView);

  useEffect(() => {
    draw();
  });

  const run = runRef.current;
  const hist = histRef.current;
  const norm = run.weightNorm();
  const initialNorm = hist.norms[0];
  const v = verdict(hist.norms, initialNorm, run.blownUp);
  const allOn = approximation && bootstrap && offPolicy;
  const legsOff = [!approximation && 'function approximation', !bootstrap && 'bootstrapping', !offPolicy && 'off-policy training'].filter(
    Boolean
  ) as string[];

  let callout: string;
  if (run.steps === 0) {
    callout = allOn
      ? learner === 'tdc'
        ? 'TDC with all three legs on. Press Play: it follows the gradient of the projected Bellman error, so the weights should settle instead of exploding.'
        : 'All three legs of the triad are on. Every true value is 0, and w = 0 would represent that exactly. Press Play and watch what semi-gradient TD does instead.'
      : `With ${legsOff.join(' and ')} switched off, press Play and see whether the weights stay put.`;
  } else if (run.blownUp) {
    callout = `The weights overflowed past 10³⁰ after ${run.steps.toLocaleString('en-GB')} updates. Nothing was random about that: the expected update itself points away from the solution.`;
  } else if (v === 'diverging') {
    callout = allOn
      ? `‖w‖ = ${sci(norm)} and climbing, although every reward is 0. Each solid transition (ρ = 7) pulls v̂ of a top state toward γ v̂(7); raising w₈ to do that raises v̂(7) twice as fast, so the target runs away. Switch off any one leg of the triad.`
      : `‖w‖ = ${sci(norm)} and climbing.`;
  } else if (v === 'stable') {
    callout =
      learner === 'tdc' && allOn
        ? `Stable: ‖w‖ = ${sci(norm)}. The Bellman error is falling even with all three legs on, though TDC is slow — the value error shrinks far more slowly.`
        : `Stable: ‖w‖ = ${sci(norm)}. ${allOn ? '' : `Without ${legsOff.join(' and ')}, the triad is broken and the weights stay bounded.`}`;
  } else {
    callout = `‖w‖ = ${sci(norm)}. Give it a moment to decide which way it is going.`;
  }

  const nW = run.w.length;

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid gap-0 md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={diagramRef} className="block w-full" style={{ height: H }} aria-label="Baird’s seven-state diagram" />
        <canvas ref={weightsRef} className="block w-full" style={{ height: H }} aria-label="Weights over time" />
      </div>
      <DemoControls>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">The deadly triad — the weights diverge only with all three on</div>
          <div className="flex flex-wrap gap-2">
            <ToggleButton pressed={approximation} onPressedChange={setApproximation} tone={approximation ? 'rose' : undefined}>
              Function approximation {approximation ? '(8 linear features)' : '(off: tabular)'}
            </ToggleButton>
            <ToggleButton pressed={bootstrap} onPressedChange={setBootstrap} tone={bootstrap ? 'rose' : undefined}>
              Bootstrapping {bootstrap ? '(TD target)' : '(off: Monte Carlo)'}
            </ToggleButton>
            <ToggleButton pressed={offPolicy} onPressedChange={setOffPolicy} tone={offPolicy ? 'rose' : undefined}>
              Off-policy {offPolicy ? '(π ≠ b)' : '(off: π = b)'}
            </ToggleButton>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={run.blownUp}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              advance(1);
              bump();
            }}
            disabled={run.blownUp}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setSeed((s) => s + 1);
            }}
          >
            Reset (new seed)
          </ActionButton>
          <OptionGroup
            aria-label="Learner"
            options={[
              { value: 'semi-gradient', label: 'Semi-gradient TD' },
              { value: 'tdc', label: 'TDC (gradient TD)', disabled: !bootstrap },
            ]}
            value={learner}
            onValueChange={setLearner}
          />
          <OptionGroup
            aria-label="Updates"
            options={[
              { value: 'sampled', label: 'Sampled transitions' },
              { value: 'expected', label: 'Expected (DP) sweeps' },
            ]}
            value={updates}
            onValueChange={setUpdates}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={run.steps.toLocaleString('en-GB')} label="updates" />
          <DemoStat value={run.blownUp ? '> 10³⁰' : sci(norm)} label="‖w‖" alarming={v === 'diverging'} />
          <DemoStat value={sci(run.valueError())} label="value error √Σμ v̂²" />
          <DemoStat value={sci(run.bellmanError())} label="(projected) Bellman error" />
          <DemoStat
            value={v === 'diverging' ? 'diverging' : v === 'stable' ? 'stable' : '…'}
            label="verdict"
            alarming={v === 'diverging'}
            tone={v === 'stable' ? 'emerald' : undefined}
          />
        </div>
        <DemoCallout tone={v === 'diverging' ? 'rose' : v === 'stable' && run.steps > 0 ? 'emerald' : undefined}>{callout}</DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Step size α"
            value={alpha}
            min={0.001}
            max={0.05}
            step={0.001}
            onValueChange={setAlpha}
            displayValue={alpha.toFixed(3)}
          />
          <LabeledSlider
            label="Speed (updates per second)"
            value={speed}
            min={5}
            max={5000}
            step={5}
            onValueChange={setSpeed}
          />
        </div>
        <DemoNote>
          Circles show v̂(s) (emerald positive, rose negative, colour on a log scale); the formula under each is its linear
          feature combination. The chart plots all {nW} weights on a symmetric log scale: sky blue w₁…w₆, amber w₇
          {nW === 8 ? ', violet w₈' : ''}. γ = 0.99 and all rewards are 0, so every true value is 0. Monte Carlo mode regresses on
          the return, which is exactly 0 here; on-policy mode learns the value of b from b’s own transitions. TDC uses β = 0.05.
          Changing any setting starts a fresh run.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
