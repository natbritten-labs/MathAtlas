'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  MAXBIAS_DEFAULTS,
  MaxBiasExperiment,
  OPTIMAL_LEFT_FRACTION,
  drawEstimators,
  expectedMaxStdNormal,
  normalPdf,
  type EstimatorDraw,
} from '@/lib/rl/maximization-bias';
import { mulberry32 } from '@/lib/rl/random';
import {
  ALGO_COLOURS,
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useTrainingLoop,
} from '../shared/canvas';
import { arrow, observeVisibility, withAlpha } from '../PolicyGradient/helpers';

/**
 * Two views of maximisation bias. Panel A samples noisy estimates of N
 * equally good actions and histograms the single estimator (max) against the
 * double estimator. Panel B runs Sutton and Barto’s maximisation-bias MDP for
 * thousands of runs of Q-learning and Double Q-learning, in slices.
 */

const SINGLE = ALGO_COLOURS.qLearning;
const DOUBLE = ALGO_COLOURS.doubleQ;
const X_RANGE = 4;
const BIN = 0.1;
const N_BINS = Math.round((2 * X_RANGE) / BIN);
const MAX_DRAWS = 20000;
const H_A = 330;
const H_DIAGRAM = 110;
const H_B = 240;
const RUN_TARGET = 2000;

type BView = 'left' | 'q';

export function Overestimation() {
  /* ---------------- Panel A ---------------- */
  const [n, setN] = useState(8);
  const [sigma, setSigma] = useState(1);
  const [k, setK] = useState(1);
  const [sampling, setSampling] = useState(false);
  const [tickA, setTickA] = useState(0);
  const [visible, setVisible] = useState(true);
  const frameRef = useRef<HTMLDivElement>(null);
  const rngA = useRef<() => number>(null as unknown as () => number);
  if (!rngA.current) rngA.current = mulberry32(5);
  const hist = useRef({ single: new Float64Array(N_BINS), double: new Float64Array(N_BINS), draws: 0, sumS: 0, sumD: 0 });
  const current = useRef<EstimatorDraw | null>(null);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const resetHist = () => {
    hist.current = { single: new Float64Array(N_BINS), double: new Float64Array(N_BINS), draws: 0, sumS: 0, sumD: 0 };
    current.current = null;
    setTickA((t) => t + 1);
  };

  useEffect(() => {
    hist.current = { single: new Float64Array(N_BINS), double: new Float64Array(N_BINS), draws: 0, sumS: 0, sumD: 0 };
    current.current = null;
    setTickA((t) => t + 1);
  }, [n, sigma, k]);

  const sample = (count: number) => {
    const H = hist.current;
    for (let i = 0; i < count && H.draws < MAX_DRAWS; i++) {
      const d = drawEstimators(n, sigma, k, rngA.current);
      current.current = d;
      H.draws++;
      H.sumS += d.single;
      H.sumD += d.double;
      const bs = Math.floor((d.single + X_RANGE) / BIN);
      const bd = Math.floor((d.double + X_RANGE) / BIN);
      if (bs >= 0 && bs < N_BINS) H.single[bs]++;
      if (bd >= 0 && bd < N_BINS) H.double[bd]++;
    }
    setTickA((t) => t + 1);
  };

  const sampleAcc = useRef(0);
  useAnimationLoop((dt) => {
    // Speed up as the histogram fills: a few draws a second at first, then hundreds.
    const H = hist.current;
    if (H.draws >= MAX_DRAWS) {
      setSampling(false);
      return;
    }
    const rate = H.draws < 20 ? 6 : H.draws < 200 ? 60 : 900;
    sampleAcc.current += rate * dt;
    const m = Math.floor(sampleAcc.current);
    if (m > 0) {
      sampleAcc.current -= m;
      sample(m);
    }
  }, sampling && visible);

  const sd = sigma / Math.sqrt(k);
  const theory = sd * expectedMaxStdNormal(n);
  const H = hist.current;
  const meanS = H.draws ? H.sumS / H.draws : NaN;
  const meanD = H.draws ? H.sumD / H.draws : NaN;

  const canvasA = useCanvas(
    (ctx, width, height) => {
      const top = 20;
      const stripH = 118;
      const plotX = makePlot(width, height, [-X_RANGE, X_RANGE], [0, 1], { left: 40, right: 16, top, bottom: 36 });
      const X = plotX.x;
      // The sampling distribution of every estimate: N(0, σ²/k).
      label(ctx, `one draw: ${n} estimates, each the mean of ${k} sample${k > 1 ? 's' : ''} (true value of every action = 0)`, plotX.left, 10, INK.dim);
      const densTop = top + 8;
      const densH = 46;
      const peak = normalPdf(0) / sd;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(X(-X_RANGE), densTop + densH);
      for (let i = 0; i <= 200; i++) {
        const x = -X_RANGE + (2 * X_RANGE * i) / 200;
        const y = normalPdf(x / sd) / sd;
        ctx.lineTo(X(x), densTop + densH - (y / Math.max(peak, 0.4)) * densH);
      }
      ctx.lineTo(X(X_RANGE), densTop + densH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fill();
      ctx.restore();
      const rowA = densTop + densH + 18;
      const rowB = rowA + 34;
      label(ctx, 'set 1', plotX.left - 6, rowA, INK.muted, 'right');
      label(ctx, 'set 2', plotX.left - 6, rowB, INK.muted, 'right');
      for (const y of [rowA, rowB]) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(plotX.left, y);
        ctx.lineTo(plotX.left + plotX.width, y);
        ctx.stroke();
      }
      ctx.strokeStyle = withAlpha('#e2e8f0', 0.6);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(X(0), densTop);
      ctx.lineTo(X(0), top + stripH + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      const d = current.current;
      if (d) {
        d.a.forEach((v, i) => disc(ctx, X(Math.max(-X_RANGE, Math.min(X_RANGE, v))), rowA, i === d.chosen ? 6 : 4, i === d.chosen ? SINGLE : withAlpha('#94a3b8', 0.7)));
        d.b.forEach((v, i) => disc(ctx, X(Math.max(-X_RANGE, Math.min(X_RANGE, v))), rowB, i === d.chosen ? 6 : 3, i === d.chosen ? DOUBLE : withAlpha('#94a3b8', 0.35)));
        arrow(ctx, X(d.single), rowA + 7, X(d.double), rowB - 7, withAlpha('#e2e8f0', 0.7), 1.5, 7);
        const side = (v: number): [number, CanvasTextAlign] => (X(v) > width * 0.6 ? [X(v) - 10, 'right'] : [X(v) + 10, 'left']);
        const [sx, sa] = side(d.single);
        const [dx, da] = side(d.double);
        label(ctx, `max = ${d.single >= 0 ? '+' : '−'}${Math.abs(d.single).toFixed(2)}`, sx, rowA - 11, SINGLE, sa);
        label(ctx, `set 2, same action = ${d.double >= 0 ? '+' : '−'}${Math.abs(d.double).toFixed(2)}`, dx, rowB + 13, DOUBLE, da);
      } else {
        label(ctx, 'Press Sample', plotX.left + plotX.width / 2, rowA + 17, INK.dim, 'center', '14px ui-sans-serif, system-ui, sans-serif');
      }

      // Histograms of the two estimators.
      const hTop = top + stripH + 22;
      let maxCount = 1;
      for (let b = 0; b < N_BINS; b++) maxCount = Math.max(maxCount, H.single[b], H.double[b]);
      const plot = makePlot(width, height, [-X_RANGE, X_RANGE], [0, maxCount * 1.1], { left: 40, right: 16, top: hTop, bottom: 36 });
      drawAxes(ctx, plot, [-4, -3, -2, -1, 0, 1, 2, 3, 4], [], { xLabel: 'estimate of the best action’s value' });
      const bw = (plot.width / N_BINS) * 0.98;
      for (let b = 0; b < N_BINS; b++) {
        const x0 = plot.x(-X_RANGE + b * BIN);
        if (H.double[b]) {
          ctx.fillStyle = withAlpha(DOUBLE, 0.45);
          ctx.fillRect(x0, plot.y(H.double[b]), bw, plot.y(0) - plot.y(H.double[b]));
        }
        if (H.single[b]) {
          ctx.fillStyle = withAlpha(SINGLE, 0.45);
          ctx.fillRect(x0, plot.y(H.single[b]), bw, plot.y(0) - plot.y(H.single[b]));
        }
      }
      const yTop = plot.top;
      const yBot = plot.top + plot.height;
      drawCurve(ctx, plot, [[0, 0], [0, maxCount * 1.1]], INK.truth, 1.5, [4, 3]);
      label(ctx, 'truth 0', plot.x(0) + 4, yTop + 8, INK.truth);
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = SINGLE;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(plot.x(theory), yTop);
      ctx.lineTo(plot.x(theory), yBot);
      ctx.stroke();
      ctx.restore();
      if (H.draws) {
        ctx.fillStyle = SINGLE;
        ctx.fillRect(plot.x(meanS) - 1.5, yTop, 3, plot.height);
        ctx.fillStyle = DOUBLE;
        ctx.fillRect(plot.x(meanD) - 1.5, yTop, 3, plot.height);
        label(ctx, `mean of max ${meanS >= 0 ? '+' : '−'}${Math.abs(meanS).toFixed(2)}`, plot.x(meanS) + 6, yTop + 24, SINGLE);
        label(ctx, `double ${meanD >= 0 ? '+' : '−'}${Math.abs(meanD).toFixed(2)}`, plot.x(meanD) - 6, yTop + 40, DOUBLE, 'right');
      }
    },
    [tickA, n, sigma, k]
  );

  /* ---------------- Panel B ---------------- */
  const [actionsAtB, setActionsAtB] = useState(MAXBIAS_DEFAULTS.actionsAtB);
  const [bView, setBView] = useState<BView>('left');
  const [running, setRunning] = useState(true);
  const [bSeed, setBSeed] = useState(1);
  const [tickB, setTickB] = useState(0);
  const exp = useRef<MaxBiasExperiment | null>(null);
  const lastPushB = useRef(0);

  useEffect(() => {
    exp.current = new MaxBiasExperiment({ seed: bSeed, actionsAtB });
    setRunning(true);
    setTickB((t) => t + 1);
  }, [actionsAtB, bSeed]);

  useTrainingLoop(
    (budget) => {
      const E = exp.current;
      if (!E) return false;
      const t0 = performance.now();
      while (performance.now() - t0 < budget && E.runs < RUN_TARGET) E.advance(5);
      const now = performance.now();
      if (now - lastPushB.current > 120 || E.runs >= RUN_TARGET) {
        lastPushB.current = now;
        setTickB((t) => t + 1);
      }
      return E.runs < RUN_TARGET;
    },
    running && visible,
    { onDone: () => setRunning(false) }
  );

  const E = exp.current;
  const runs = E?.runs ?? 0;
  const early = E && runs ? { q: E.meanLeft('q', 5, 50), d: E.meanLeft('double', 5, 50) } : null;

  const diagramRef = useCanvas(
    (ctx, width, height) => {
      const cy = height / 2 + 4;
      const r = Math.min(22, height * 0.22);
      const xA = width * 0.62;
      const xB = width * 0.34;
      const xTL = width * 0.08;
      const xTR = width * 0.92;
      const box = (x: number, text: string, colour: string, fill: string) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, cy, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        label(ctx, text, x, cy, INK.text, 'center', 'bold 14px ui-sans-serif, system-ui, sans-serif');
      };
      const term = (x: number) => {
        ctx.fillStyle = INK.wall;
        ctx.fillRect(x - r * 0.7, cy - r * 0.7, r * 1.4, r * 1.4);
      };
      term(xTL);
      term(xTR);
      arrow(ctx, xA + r + 2, cy, xTR - r * 0.7 - 4, cy, INK.policy, 2, 9);
      label(ctx, 'right: reward 0', (xA + xTR) / 2, cy - 14, INK.dim, 'center');
      arrow(ctx, xA - r - 2, cy, xB + r + 4, cy, INK.policy, 2, 9);
      label(ctx, 'left: reward 0', (xA + xB) / 2, cy - 14, INK.dim, 'center');
      const fan = Math.min(actionsAtB, 9);
      for (let i = 0; i < fan; i++) {
        const t = fan === 1 ? 0 : i / (fan - 1) - 0.5;
        ctx.strokeStyle = withAlpha('#fb7185', 0.55);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xB - r, cy + t * r * 1.2);
        ctx.lineTo(xTL + r * 0.7 + 2, cy + t * r * 1.0);
        ctx.stroke();
      }
      label(ctx, `${actionsAtB} action${actionsAtB > 1 ? 's' : ''}, each: reward ~ N(−0.1, 1)`, (xB + xTL) / 2, cy - r - 12, INK.penalty, 'center');
      box(xA, 'A', INK.agent, withAlpha('#fb923c', 0.18));
      box(xB, 'B', INK.axis, INK.floor);
      label(ctx, 'start', xA, cy + r + 12, INK.muted, 'center');
      label(ctx, 'true values: right 0, left −0.1', xA, cy + r + 28, INK.muted, 'center');
    },
    [actionsAtB]
  );

  const curveB = useCanvas(
    (ctx, width, height) => {
      if (!E) return;
      const episodes = E.episodes;
      if (bView === 'left') {
        const plot = makePlot(width, height, [0, episodes], [0, 1], { left: 46, right: 14, top: 14, bottom: 36 });
        drawAxes(ctx, plot, [0, 50, 100, 150, 200, 250, 300], [0, 0.25, 0.5, 0.75, 1], {
          xLabel: 'episode',
          yLabel: '% left from A',
          fmtY: (v) => `${Math.round(v * 100)}%`,
        });
        drawCurve(ctx, plot, [[0, OPTIMAL_LEFT_FRACTION], [episodes, OPTIMAL_LEFT_FRACTION]], INK.truth, 1.3, [5, 4]);
        label(ctx, 'optimal with ε = 0.1: 5%', plot.left + plot.width - 4, plot.y(OPTIMAL_LEFT_FRACTION) - 9, INK.truth, 'right');
        if (runs) {
          drawCurve(ctx, plot, E.leftFraction('q').map((v, i) => [i + 1, v] as [number, number]), SINGLE, 2.2);
          drawCurve(ctx, plot, E.leftFraction('double').map((v, i) => [i + 1, v] as [number, number]), DOUBLE, 2.2);
        }
      } else {
        const plot = makePlot(width, height, [0, episodes], [-0.2, 0.2], { left: 52, right: 14, top: 14, bottom: 36 });
        drawAxes(ctx, plot, [0, 50, 100, 150, 200, 250, 300], [-0.2, -0.1, 0, 0.1, 0.2], {
          xLabel: 'episode',
          yLabel: 'estimate of Q(A, left)',
          fmtY: (v) => (v > 0 ? `+${v.toFixed(1)}` : v < 0 ? `−${Math.abs(v).toFixed(1)}` : '0'),
        });
        drawCurve(ctx, plot, [[0, -0.1], [episodes, -0.1]], INK.truth, 1.3, [5, 4]);
        label(ctx, 'true value −0.1', plot.left + plot.width - 4, plot.y(-0.1) + 10, INK.truth, 'right');
        if (runs) {
          drawCurve(ctx, plot, E.meanQLeft('q').map((v, i) => [i + 1, v] as [number, number]), SINGLE, 2.2);
          drawCurve(ctx, plot, E.meanQLeft('double').map((v, i) => [i + 1, v] as [number, number]), DOUBLE, 2.2);
        }
      }
      label(ctx, 'Q-learning', width - 110, 26, SINGLE);
      label(ctx, 'Double Q-learning', width - 110, 42, DOUBLE);
      if (runs < RUN_TARGET) label(ctx, `averaging… ${runs} / ${RUN_TARGET} runs`, 60, 26, INK.dim);
    },
    [tickB, bView]
  );

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasA}
          className="block w-full"
          style={{ height: H_A }}
          aria-label="Noisy estimates of equally good actions; histograms of the maximum estimate and of the double estimator"
        />
        <DemoControls>
          <div className="flex flex-wrap items-center gap-3">
            <ActionButton primary onClick={() => setSampling((s) => !s)}>
              {sampling ? 'Pause' : H.draws ? 'Keep sampling' : 'Sample continuously'}
            </ActionButton>
            <ActionButton onClick={() => sample(1)}>Sample once</ActionButton>
            <ActionButton onClick={resetHist}>Clear</ActionButton>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <LabeledSlider label="Actions N" value={n} min={1} max={20} step={1} onValueChange={setN} />
            <LabeledSlider label="Noise σ" value={sigma} min={0.25} max={2} step={0.25} displayValue={sigma.toFixed(2)} onValueChange={setSigma} />
            <LabeledSlider label="Samples per estimate k" value={k} min={1} max={50} step={1} onValueChange={setK} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={H.draws.toLocaleString('en-US')} label="draws" />
            <DemoStat value={H.draws ? meanS.toFixed(3) : '—'} label="mean of max (single estimator)" tone="cyan" />
            <DemoStat value={`+${theory.toFixed(3)}`} label="theory: (σ/√k) · E[max of N standard normals]" tone="cyan" />
            <DemoStat value={H.draws ? meanD.toFixed(3) : '—'} label="mean of double estimator" tone="emerald" />
          </div>
          <DemoNote>
            Every action is truly worth 0, but each estimate is noisy (standard deviation σ/√k = {sd.toFixed(2)}). The blue
            histogram is the largest estimate in set 1; the green one takes the action set 1 picked and reads its value from
            an independent set 2. The dotted blue line is the exact expected maximum.
          </DemoNote>
        </DemoControls>

        <div className="border-t">
          <canvas
            ref={diagramRef}
            className="block w-full"
            style={{ height: H_DIAGRAM }}
            aria-label="The maximisation-bias MDP: from A, right ends with reward 0; left leads to B, whose actions all end with a noisy reward of mean −0.1"
          />
          <canvas
            ref={curveB}
            className="block w-full border-t"
            style={{ height: H_B }}
            aria-label="Fraction of runs going left from A at each episode, or the mean estimate of Q(A, left), for Q-learning and Double Q-learning"
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<BView>
            aria-label="What to plot"
            value={bView}
            onValueChange={setBView}
            options={[
              { value: 'left', label: '% left from A' },
              { value: 'q', label: 'Estimate of Q(A, left)' },
            ]}
          />
          <ActionButton onClick={() => setBSeed((s) => s + 1)}>Rerun</ActionButton>
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Actions at B"
            value={actionsAtB}
            min={1}
            max={20}
            step={1}
            onValueChange={setActionsAtB}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={runs.toLocaleString('en-US')} label="independent runs averaged" />
          <DemoStat value={early ? `${Math.round(early.q * 100)}%` : '—'} label="Q-learning: left, episodes 5–50" tone="cyan" />
          <DemoStat value={early ? `${Math.round(early.d * 100)}%` : '—'} label="Double Q: left, episodes 5–50" tone="emerald" />
        </div>
        <DemoCallout>
          {actionsAtB === 1 ? (
            <>
              With a single action at B there is nothing to maximise over, so there is no bias: both learners drift towards
              the 5% floor at the same pace. Add actions and watch Q-learning’s curve rise.
            </>
          ) : (
            <>
              B has {actionsAtB} actions, all equally bad. Q-learning’s target for going left is maxₐ Q(B, a): after a few
              visits some action at B has been lucky, so the max is positive and left looks better than right’s 0. Double
              Q-learning picks B’s best action with one table and values it with the other, so the luck does not carry over.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Sutton and Barto’s Example 6.7: ε-greedy with ε = 0.1, step size α = 0.1, γ = 1, all estimates starting at 0;
          each curve is the average of {RUN_TARGET.toLocaleString('en-US')} independent runs of 300 episodes. Blue is
          Q-learning, green is Double Q-learning, and the dashed line is the best an ε-greedy agent can do.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
