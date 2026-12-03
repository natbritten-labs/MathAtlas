'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { cellXY, moveFrom } from '@/lib/rl/gridworld';
import { CLIFF_SPEC, TDControl, cliffEnv, greedyPath, type ControlMethod, type GreedyPath } from '@/lib/rl/td';
import { ALGO_COLOURS, INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { useInView } from '../Bellman/helpers';
import { CLIFF_DEFAULTS } from './settings';

/**
 * Walking the Cliff (Sutton & Barto, Example 6.6). Q-learning, SARSA and
 * (optionally) Expected SARSA learn side by side on the same cliff, all
 * behaving ε-greedily. Each panel shows max-Q (or the Q triangles), the greedy
 * path in the learner's colour, the live agent and red bursts where it fell.
 * Beneath, the sum of rewards per episode: the online performance.
 */

interface Learner {
  method: ControlMethod;
  name: string;
  colour: string;
  tone: AccentColor;
}

const LEARNERS: Learner[] = [
  { method: 'qlearning', name: 'Q-learning', colour: ALGO_COLOURS.qLearning, tone: 'cyan' },
  { method: 'sarsa', name: 'SARSA', colour: ALGO_COLOURS.sarsa, tone: 'amber' },
  { method: 'expected-sarsa', name: 'Expected SARSA', colour: SERIES[5], tone: 'teal' },
];

const ENV = cliffEnv();
const SPEED_MIN = 5;
const SPEED_MAX = 5000;
const FALL_FADE = 700;
const WINDOW = 20;
const DECAY = 0.98;

interface Track {
  agent: TDControl;
  falls: number;
  fallsPerEpisode: number[];
  fallsThisEpisode: number;
  bursts: { cell: number; born: number }[];
}

function makeTracks(seed: number, alpha: number, epsilon: number): Track[] {
  return LEARNERS.map((l, i) => ({
    agent: new TDControl(ENV, { method: l.method, alpha, gamma: CLIFF_DEFAULTS.gamma, epsilon, seed: seed * 101 + i }),
    falls: 0,
    fallsPerEpisode: [],
    fallsThisEpisode: 0,
    bursts: [],
  }));
}

const speedFromSlider = (k: number) => Math.round(SPEED_MIN * (SPEED_MAX / SPEED_MIN) ** k);

function movingAverage(xs: readonly number[], w: number): [number, number][] {
  const out: [number, number][] = [];
  let sum = 0;
  for (let i = 0; i < xs.length; i++) {
    sum += Math.max(-100, xs[i]);
    if (i >= w) sum -= Math.max(-100, xs[i - w]);
    out.push([i + 1, sum / Math.min(i + 1, w)]);
  }
  return out;
}

const EDGE_LO = 2 * CLIFF_SPEC.width + 1;
const EDGE_HI = 2 * CLIFF_SPEC.width + CLIFF_SPEC.width - 2;

function describePath(p: GreedyPath): string {
  if (!p.reachedGoal) return p.fell ? 'its greedy path still walks off the cliff' : 'its greedy path does not reach the goal yet';
  const steps = p.states.length - 1;
  const edge = p.states.filter((s) => s >= EDGE_LO && s <= EDGE_HI).length;
  const top = Math.min(...p.states.map((s) => cellXY(CLIFF_SPEC, s)[1]));
  const where = edge >= 8 ? 'right along the cliff edge' : top === 0 ? 'along the top row, far from the edge' : 'a row or more above the edge';
  return `its greedy path runs ${where} (${steps} steps)`;
}

function avgLast(xs: readonly number[], n: number): number {
  if (!xs.length) return NaN;
  const tail = xs.slice(-n);
  return tail.reduce((a, b) => a + b, 0) / tail.length;
}

function fmt(v: number, d = 1): string {
  if (!Number.isFinite(v)) return '—';
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
}

export function CliffWalk() {
  const [alpha, setAlpha] = useState(CLIFF_DEFAULTS.alpha);
  const [epsilon, setEpsilon] = useState(CLIFF_DEFAULTS.epsilon);
  const [decay, setDecay] = useState(false);
  const [showExpected, setShowExpected] = useState(false);
  const [triangles, setTriangles] = useState(false);
  const [speedK, setSpeedK] = useState(0.57);
  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const tracksRef = useRef<Track[]>(makeTracks(1, CLIFF_DEFAULTS.alpha, CLIFF_DEFAULTS.epsilon));
  const accRef = useRef(0);
  const speed = speedFromSlider(speedK);

  const settingsRef = useRef({ alpha, epsilon, decay });
  settingsRef.current = { alpha, epsilon, decay };

  const reset = useCallback((s: number) => {
    const { alpha: a, epsilon: e } = settingsRef.current;
    tracksRef.current = makeTracks(s, a, e);
    accRef.current = 0;
    setTick((t) => t + 1);
  }, []);

  /** Every learner takes one step; returns nothing. */
  const stepAll = useCallback((animate: boolean) => {
    const { alpha: a, epsilon: e, decay: d } = settingsRef.current;
    const now = performance.now();
    for (const T of tracksRef.current) {
      const ag = T.agent;
      ag.opts.alpha = a;
      ag.opts.epsilon = d ? e * DECAY ** ag.episode : e;
      const t = ag.step();
      if (t.fell) {
        T.falls++;
        T.fallsThisEpisode++;
        if (animate) {
          T.bursts.push({ cell: moveFrom(CLIFF_SPEC, t.s, t.a), born: now });
          if (T.bursts.length > 30) T.bursts.shift();
        }
      }
      if (t.episodeEnded) {
        T.fallsPerEpisode.push(T.fallsThisEpisode);
        T.fallsThisEpisode = 0;
      }
    }
  }, []);

  useAnimationLoop(
    (dt) => {
      accRef.current += dt * speed;
      const n = Math.min(Math.floor(accRef.current), 400);
      accRef.current -= Math.floor(accRef.current);
      for (let i = 0; i < n; i++) stepAll(speed <= 400);
      const now = performance.now();
      for (const T of tracksRef.current) T.bursts = T.bursts.filter((b) => now - b.born < FALL_FADE);
      setTick((t) => t + 1);
    },
    running && inView
  );

  const addEpisodes = (k: number) => {
    setRunning(false);
    const tracks = tracksRef.current;
    const targets = tracks.map((T) => T.agent.episode + k);
    const t0 = performance.now();
    // Step all learners together until each has finished k more episodes (bounded for safety).
    while (tracks.some((T, i) => T.agent.episode < targets[i]) && performance.now() - t0 < 60) stepAll(false);
    for (const T of tracks) T.bursts = [];
    setTick((t) => t + 1);
  };

  const tracks = tracksRef.current;
  const shown = showExpected ? [0, 1, 2] : [0, 1];
  const paths = tracks.map((T) => greedyPath(ENV, T.agent.Q));

  // ---- reward-per-episode chart
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const maxEp = Math.max(50, ...shown.map((i) => tracks[i].agent.returns.length));
      const plot = makePlot(w, h, [0, maxEp], [-100, 0], { left: 52, right: 16, top: 14, bottom: 36 });
      const step = maxEp <= 100 ? 25 : maxEp <= 300 ? 50 : maxEp <= 1000 ? 200 : 500;
      const xt: number[] = [];
      for (let x = 0; x <= maxEp; x += step) xt.push(x);
      drawAxes(ctx, plot, xt, [-100, -75, -50, -25, 0], {
        xLabel: 'episodes',
        yLabel: 'sum of rewards per episode',
        fmtY: (v) => (v < 0 ? `−${-v}` : '0'),
      });
      drawCurve(ctx, plot, [[0, -13], [maxEp, -13]], INK.truth, 1, [5, 4]);
      drawCurve(ctx, plot, [[0, -17], [maxEp, -17]], INK.muted, 1, [2, 4]);
      label(ctx, '−13: the edge path, no falls', plot.left + plot.width - 4, plot.y(-13) - 8, INK.truth, 'right');
      label(ctx, '−17: the top path', plot.left + plot.width - 4, plot.y(-17) + 9, INK.dim, 'right');
      for (const i of shown) {
        drawCurve(ctx, plot, movingAverage(tracks[i].agent.returns, WINDOW), LEARNERS[i].colour, 2);
      }
      let y = plot.top + 12;
      for (const i of shown) {
        label(ctx, LEARNERS[i].name, plot.left + 8, y, LEARNERS[i].colour);
        y += 16;
      }
      if (!tracks[0].agent.returns.length) {
        label(ctx, 'Press Play: both agents start knowing nothing', plot.left + plot.width / 2, plot.y(-55), INK.dim, 'center');
      }
    },
    [tick, showExpected]
  );

  const overlayFor = (i: number) => (ctx: CanvasRenderingContext2D, L: GridLayout) => {
    const T = tracks[i];
    const p = paths[i];
    const colour = LEARNERS[i].colour;
    // greedy path
    if (p.states.length > 1) {
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(2.5, L.cell * 0.12);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.globalAlpha = p.reachedGoal ? 0.95 : 0.5;
      if (!p.reachedGoal) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      p.states.forEach((s, k) => {
        const [x, y] = L.center(s);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }
    // falls
    const now = performance.now();
    for (const b of T.bursts) {
      const age = (now - b.born) / FALL_FADE;
      if (age >= 1) continue;
      const [x, y] = L.center(b.cell);
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = INK.penalty;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, L.cell * (0.2 + 0.4 * age), 0, 2 * Math.PI);
      ctx.stroke();
      disc(ctx, x, y, L.cell * 0.12, INK.penalty);
      ctx.globalAlpha = 1;
    }
  };

  const qValues = (i: number) => tracks[i].agent.Q;
  const lead = paths.map(describePath);
  const recentQ = avgLast(tracks[0].agent.returns, 50);
  const recentS = avgLast(tracks[1].agent.returns, 50);

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        {shown.map((i) => {
          const T = tracks[i];
          const p = paths[i];
          return (
            <div key={LEARNERS[i].method} className="border-b border-white/5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-2 text-xs text-slate-300">
                <span className="font-semibold" style={{ color: LEARNERS[i].colour }}>
                  {LEARNERS[i].name}
                </span>
                <span>episode {T.agent.episode + 1}</span>
                <span>falls {T.falls}</span>
                <span>greedy path {p.reachedGoal ? `${p.states.length - 1} steps` : '—'}</span>
                <span>ε {T.agent.opts.epsilon.toFixed(3)}</span>
              </div>
              <GridworldCanvas
                spec={CLIFF_SPEC}
                height={150}
                values={triangles ? undefined : T.agent.stateValues()}
                qValues={triangles ? qValues(i) : undefined}
                valueScale={40}
                agent={T.agent.s}
                trail={speed <= 60 ? T.agent.trail.slice(-10) : undefined}
                overlay={overlayFor(i)}
                deps={[tick]}
              />
            </div>
          );
        })}
        <canvas ref={chartRef} className="block w-full" style={{ height: 220 }} role="img" aria-label="Sum of rewards per episode" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(recentQ)} label="Q-learning: mean reward, last 50 episodes" tone="cyan" />
          <DemoStat value={fmt(recentS)} label="SARSA: mean reward, last 50 episodes" tone="amber" />
          <DemoStat value={tracks[0].agent.totalSteps.toLocaleString('en-US')} label="steps taken by each agent" />
          <DemoStat value={`${speed.toLocaleString('en-US')}/s`} label="steps per second" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              stepAll(true);
              setTick((t) => t + 1);
            }}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => addEpisodes(100)}>+100 episodes</ActionButton>
          <ActionButton onClick={() => reset(seed)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              reset(seed + 1);
            }}
          >
            New seed
          </ActionButton>
          <ToggleButton pressed={showExpected} onPressedChange={setShowExpected} tone="teal">
            Expected SARSA
          </ToggleButton>
          <ToggleButton pressed={decay} onPressedChange={setDecay}>
            Decay ε (× 0.98 per episode)
          </ToggleButton>
          <ToggleButton pressed={triangles} onPressedChange={setTriangles}>
            Q triangles
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Exploration ε"
            value={epsilon}
            min={0}
            max={0.3}
            step={0.01}
            displayValue={epsilon.toFixed(2)}
            onValueChange={setEpsilon}
          />
          <LabeledSlider
            label="Step size α"
            value={alpha}
            min={0.1}
            max={1}
            step={0.05}
            displayValue={alpha.toFixed(2)}
            onValueChange={setAlpha}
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
          {tracks[0].agent.episode < 5 ? (
            <>
              Both agents begin knowing nothing and stumble off the cliff again and again. Press Play, or +100 episodes
              to skip ahead.
            </>
          ) : (
            <>
              Q-learning: {lead[0]}. SARSA: {lead[1]}.
              {showExpected ? ` Expected SARSA: ${lead[2]}.` : ''}{' '}
              {Number.isFinite(recentQ) && Number.isFinite(recentS) && (
                <>
                  Over the last 50 episodes SARSA averaged {fmt(recentS)} per episode and Q-learning {fmt(recentQ)}
                  {recentS > recentQ + 3
                    ? ' — Q-learning knows the better path but keeps falling off it while it explores.'
                    : recentQ > recentS + 3
                      ? ' — with little exploration left, the shorter edge path pays off.'
                      : '.'}
                </>
              )}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each step costs −1; stepping into the rose cliff costs −100 and sends the agent back to the start. Cells are
          coloured by the learned max<sub>a</sub> Q(s, a) (deeper rose = worse); the thick line is each learner’s greedy
          path, dashed while it does not yet reach the goal; red rings mark falls. Changes to ε and α apply at once; press
          Reset to start over with them. With ε = 0 both learners turn into the same greedy learner and both find the
          edge path.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
