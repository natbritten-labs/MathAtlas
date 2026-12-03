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
} from '@/components/shared/DemoControls';
import {
  TDControl,
  generateMaze,
  greedyPath,
  gridEnv,
  shortestPathLength,
  type GridEnv,
  type TraceKind,
} from '@/lib/rl/td';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useTrainingLoop } from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { useInView } from '../Bellman/helpers';
import { DEMO_MAZE_SEED, TRACE_DEFAULTS } from './settings';

/**
 * Eligibility Traces: SARSA(λ) in a maze with a single reward at the goal.
 * The trace is an orange glow behind the agent that fades by γλ per step; when
 * the agent finally reaches the goal, the TD error lands on every glowing cell
 * at once and the value map lights up the whole trail (with λ = 0, only the last
 * cell). Beside it, the same learner with λ = 0, 0.5 and 0.9 is run on the same
 * maze in the background to compare how many episodes each needs.
 */

const LAMBDAS = [0, 0.5, 0.9];
const LAMBDA_COLOURS = [SERIES[5], SERIES[1], SERIES[2]];
const RUNS = 10;
const EPISODES = 40;
const SPEED_MIN = 5;
const SPEED_MAX = 3000;
const BURST_FADE = 2.6;

const TRACE_OPTIONS: { value: TraceKind; label: string }[] = [
  { value: 'replacing', label: 'Replacing traces' },
  { value: 'accumulating', label: 'Accumulating traces' },
];

const speedFromSlider = (k: number) => Math.round(SPEED_MIN * (SPEED_MAX / SPEED_MIN) ** k);

interface Burst {
  amounts: Float64Array;
  cells: number;
  steps: number;
  /** Seconds of play since the update (frozen while paused). */
  age: number;
}

interface Comparison {
  /** lengths[λ index][run] = episode lengths. */
  lengths: number[][][];
  solvedAt: number[][];
  job: number;
  learner: TDControl | null;
}

function freshComparison(): Comparison {
  return {
    lengths: LAMBDAS.map(() => Array.from({ length: RUNS }, () => [])),
    solvedAt: LAMBDAS.map(() => new Array<number>(RUNS).fill(-1)),
    job: 0,
    learner: null,
  };
}

function median(xs: number[]): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function makeLearner(env: GridEnv, lambda: number, trace: TraceKind, seed: number) {
  return new TDControl(env, { ...TRACE_DEFAULTS, lambda, trace, seed });
}

export function EligibilityTraces() {
  const [mazeSeed, setMazeSeed] = useState(DEMO_MAZE_SEED);
  const [lambda, setLambda] = useState(TRACE_DEFAULTS.lambda ?? 0.9);
  const [trace, setTrace] = useState<TraceKind>('replacing');
  const [speedK, setSpeedK] = useState(0.37);
  const [running, setRunning] = useState(false);
  const [learnerSeed, setLearnerSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();
  const speed = speedFromSlider(speedK);

  const spec = useMemo(() => generateMaze(mazeSeed), [mazeSeed]);
  const env = useMemo(() => gridEnv(spec), [spec]);
  const shortest = useMemo(() => shortestPathLength(spec), [spec]);

  const learnerRef = useRef<TDControl>(makeLearner(env, lambda, trace, learnerSeed));
  const burstRef = useRef<Burst | null>(null);
  const solvedRef = useRef(-1);
  const accRef = useRef(0);
  const prevQ = useRef<Float64Array>(new Float64Array(0));

  // A new maze, λ, trace type or seed starts the live learner from scratch.
  useEffect(() => {
    learnerRef.current = makeLearner(env, lambda, trace, learnerSeed);
    burstRef.current = null;
    solvedRef.current = -1;
    accRef.current = 0;
    setTick((t) => t + 1);
  }, [env, lambda, trace, learnerSeed]);

  const stepOnce = useCallback(() => {
    const L = learnerRef.current;
    const nS = L.env.nStates;
    const nA = L.env.nActions;
    if (prevQ.current.length !== nS * nA) prevQ.current = new Float64Array(nS * nA);
    const P = prevQ.current;
    for (let s = 0; s < nS; s++) P.set(L.Q[s], s * nA);
    const steps = L.episodeSteps + 1;
    const t = L.step();
    if (t.done) {
      const amounts = new Float64Array(nS);
      let peak = 0;
      let cells = 0;
      for (let s = 0; s < nS; s++) {
        let m = 0;
        for (let a = 0; a < nA; a++) m = Math.max(m, Math.abs(L.Q[s][a] - P[s * nA + a]));
        amounts[s] = m;
        if (m > peak) peak = m;
        if (m > 1e-6) cells++;
      }
      if (peak > 0) for (let s = 0; s < nS; s++) amounts[s] /= peak;
      burstRef.current = { amounts, cells, steps, age: 0 };
    }
    if (t.episodeEnded && solvedRef.current < 0 && greedyPath(L.env, L.Q, 500).reachedGoal) solvedRef.current = L.episode;
    return t;
  }, []);

  useAnimationLoop(
    (dt) => {
      accRef.current += dt * speed;
      const n = Math.min(Math.floor(accRef.current), 300);
      accRef.current -= Math.floor(accRef.current);
      for (let i = 0; i < n; i++) stepOnce();
      if (burstRef.current) burstRef.current.age += dt;
      setTick((t) => t + 1);
    },
    running && inView
  );

  const finishEpisode = () => {
    setRunning(false);
    const L = learnerRef.current;
    const ep = L.episode;
    const t0 = performance.now();
    while (L.episode === ep && performance.now() - t0 < 50) stepOnce();
    setTick((t) => t + 1);
  };

  // ---- background comparison of λ = 0, 0.5, 0.9 on the same maze
  const compRef = useRef<Comparison>(freshComparison());
  const [compDone, setCompDone] = useState(false);
  useEffect(() => {
    compRef.current = freshComparison();
    setCompDone(false);
  }, [env, trace]);

  useTrainingLoop(
    (budget) => {
      const C = compRef.current;
      const t0 = performance.now();
      while (performance.now() - t0 < budget) {
        if (C.job >= LAMBDAS.length * RUNS) return false;
        const li = Math.floor(C.job / RUNS);
        const run = C.job % RUNS;
        if (!C.learner) C.learner = makeLearner(env, LAMBDAS[li], trace, run + 1);
        const L = C.learner;
        for (let k = 0; k < 200; k++) {
          const t = L.step();
          if (!t.episodeEnded) continue;
          C.lengths[li][run].push(L.lengths[L.lengths.length - 1]);
          if (C.solvedAt[li][run] < 0 && greedyPath(env, L.Q, 500).reachedGoal) C.solvedAt[li][run] = L.episode;
          if (L.episode >= EPISODES) {
            C.learner = null;
            C.job++;
            break;
          }
        }
      }
      setTick((t) => t + 1);
      return true;
    },
    !compDone && inView,
    { budgetMs: 8, onDone: () => setCompDone(true) }
  );

  const L = learnerRef.current;
  const C = compRef.current;
  const medians = LAMBDAS.map((_, li) => median(C.solvedAt[li].filter((k) => k > 0)));
  const runsDone = Math.min(C.job, LAMBDAS.length * RUNS);

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const yMax = Math.log10(TRACE_DEFAULTS.maxEpisodeSteps);
      const plot = makePlot(w, h, [1, EPISODES], [1, yMax], { left: 52, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 10, 20, 30, 40], [1, 2, 3], {
        xLabel: 'episode',
        yLabel: 'steps to reach the goal (log)',
        fmtY: (v) => (10 ** v).toLocaleString('en-US'),
      });
      if (shortest > 0) {
        drawCurve(ctx, plot, [[1, Math.log10(shortest)], [EPISODES, Math.log10(shortest)]], INK.truth, 1, [5, 4]);
        label(ctx, `shortest path: ${shortest}`, plot.left + plot.width - 4, plot.y(Math.log10(shortest)) + 10, INK.truth, 'right');
      }
      LAMBDAS.forEach((lam, li) => {
        const runs = C.lengths[li].filter((r) => r.length);
        if (!runs.length) return;
        const pts: [number, number][] = [];
        for (let e = 0; e < EPISODES; e++) {
          const vals = runs.filter((r) => r.length > e).map((r) => Math.log10(r[e]));
          if (!vals.length) break;
          pts.push([e + 1, vals.reduce((a, b) => a + b, 0) / vals.length]);
        }
        drawCurve(ctx, plot, pts, LAMBDA_COLOURS[li], 2.2);
        const m = medians[li];
        if (Number.isFinite(m)) {
          const x = plot.x(m);
          ctx.fillStyle = LAMBDA_COLOURS[li];
          ctx.beginPath();
          ctx.moveTo(x, plot.top + plot.height - 2);
          ctx.lineTo(x - 5, plot.top + plot.height + 7);
          ctx.lineTo(x + 5, plot.top + plot.height + 7);
          ctx.closePath();
          ctx.fill();
        }
        label(ctx, `λ = ${lam}${Number.isFinite(m) ? `: solved by episode ${m}` : ''}`, plot.left + 8, plot.top + 12 + li * 16, LAMBDA_COLOURS[li]);
      });
      // the live run
      const live = L.lengths.slice(0, EPISODES).map((v, i) => [i + 1, Math.log10(Math.max(1, v))] as [number, number]);
      drawCurve(ctx, plot, live, INK.agent, 1.5, [2, 3]);
      label(ctx, `dotted orange: the live agent (λ = ${lambda})`, plot.left + 8, plot.top + 12 + 3 * 16, INK.agent);
      if (!compDone) label(ctx, `running ${runsDone} / ${LAMBDAS.length * RUNS} background runs…`, plot.left + 8, plot.top + 12 + 4 * 16, INK.dim);
    },
    [tick, compDone, shortest, lambda]
  );

  const burst = burstRef.current;
  const burstAlpha = burst ? Math.max(0, 1 - burst.age / BURST_FADE) : 0;
  const path = greedyPath(env, L.Q, 500);
  const values = L.stateValues();
  const policy = values.map((v, s) => (v > 1e-4 ? L.Q[s].indexOf(v) : -1));
  const traces = L.stateTraces();

  const overlay = (ctx: CanvasRenderingContext2D, G: GridLayout) => {
    if (burst && burstAlpha > 0) {
      for (let s = 0; s < burst.amounts.length; s++) {
        const a = burst.amounts[s];
        if (a < 0.002) continue;
        const [cx, cy] = G.center(s);
        ctx.globalAlpha = burstAlpha * (0.35 + 0.65 * Math.sqrt(a));
        ctx.strokeStyle = INK.reward;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(cx - G.cell / 2 + 2, cy - G.cell / 2 + 2, G.cell - 4, G.cell - 4);
      }
      ctx.globalAlpha = 1;
    }
    if (path.reachedGoal) {
      ctx.save();
      ctx.strokeStyle = INK.reward;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = Math.max(2, G.cell * 0.1);
      ctx.lineJoin = 'round';
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      path.states.forEach((s, k) => {
        const [x, y] = G.center(s);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }
  };

  const decay = TRACE_DEFAULTS.gamma * lambda;
  const traceMass = traces.reduce((a, b) => a + b, 0);

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid bg-[#0a0a1a] md:grid-cols-2">
        <GridworldCanvas
          spec={spec}
          height={320}
          values={values}
          valueScale={0.4}
          policy={policy}
          glow={{ amounts: traces, color: INK.agent }}
          agent={L.s}
          overlay={overlay}
          deps={[tick, burstAlpha]}
        />
        <canvas ref={chartRef} className="block w-full" style={{ height: 320 }} role="img" aria-label="Steps per episode for three values of lambda" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={L.episode + 1} label="episode" />
          <DemoStat value={L.episodeSteps.toLocaleString('en-US')} label="steps so far this episode" />
          <DemoStat value={L.lengths.length ? L.lengths[L.lengths.length - 1].toLocaleString('en-US') : '—'} label="last episode’s length" />
          <DemoStat value={solvedRef.current > 0 ? `episode ${solvedRef.current}` : '—'} label="greedy path first reached the goal" tone="emerald" />
          <DemoStat value={traceMass.toFixed(2)} label={`total trace (fades × ${decay.toFixed(3)} per step)`} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              stepOnce();
              setTick((t) => t + 1);
            }}
          >
            Step
          </ActionButton>
          <ActionButton onClick={finishEpisode}>Finish episode</ActionButton>
          <ActionButton onClick={() => setLearnerSeed((s) => s + 1)}>Reset agent</ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setMazeSeed((s) => s + 1);
            }}
          >
            New maze
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={TRACE_OPTIONS} value={trace} onValueChange={setTrace} aria-label="Trace type" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Trace decay λ"
            value={lambda}
            min={0}
            max={1}
            step={0.05}
            displayValue={lambda.toFixed(2)}
            onValueChange={setLambda}
          />
          <LabeledSlider
            label="Speed"
            value={speedK}
            min={0}
            max={1}
            step={0.01}
            displayValue={`${speed.toLocaleString('en-US')} steps/s`}
            onValueChange={setSpeedK}
          />
        </div>
        <DemoCallout>
          {burst && burstAlpha > 0 ? (
            <>
              Goal reached after {burst.steps.toLocaleString('en-US')} steps. The TD error δ landed on{' '}
              {burst.cells === 1 ? 'a single cell — the one just before the goal' : `${burst.cells} cells at once, weighted by their traces`}
              {lambda === 0 ? '. With λ = 0 there is no trail to share it with.' : ': the whole glowing trail lit up in one update.'}
            </>
          ) : L.lengths.length === 0 && solvedRef.current < 0 ? (
            <>
              No reward yet, so every value is still zero and the agent wanders at random. The orange glow is its
              eligibility trace: the cells it just left glow brightest, fading by γλ = {decay.toFixed(3)} per step. Press
              Play and wait for it to stumble into the goal.
            </>
          ) : (
            <>
              {solvedRef.current > 0
                ? `The greedy path (dashed emerald) has reached the goal since episode ${solvedRef.current}.`
                : 'The values are spreading back from the goal, but the greedy path does not reach it yet.'}{' '}
              Try λ = 0 to watch credit creep back one cell per visit instead.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          SARSA(λ) with α = {TRACE_DEFAULTS.alpha}, γ = {TRACE_DEFAULTS.gamma}, ε = {TRACE_DEFAULTS.epsilon}; the only
          reward is +1 at the goal. Cells are coloured by max<sub>a</sub> Q(s, a), arrows show the greedy action where it
          has learned something, orange glow is the trace and emerald outlines show where the last goal’s update landed.
          The chart averages {RUNS} background runs per λ on this maze (geometric mean of episode lengths, capped at{' '}
          {TRACE_DEFAULTS.maxEpisodeSteps.toLocaleString('en-US')} steps); triangles mark the median episode at which the
          greedy path first reached the goal. Changing λ or the trace type restarts the agent.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
