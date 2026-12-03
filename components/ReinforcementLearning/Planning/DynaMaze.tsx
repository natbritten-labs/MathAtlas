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
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import {
  CHANGING_DEFAULTS,
  DYNA_DEFAULTS,
  DynaQ,
  WORLDS,
  greedyPathLength,
  greedyPathStates,
  worldSpecAt,
  type WorldKind,
} from '@/lib/rl/dyna';
import { ALGO_COLOURS, INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { useInView } from '../Bellman/helpers';

/**
 * Dyna-Q and the shortcut (Sutton & Barto, Examples 8.1–8.3).
 *
 * Static maze: Q-learning (n = 0) and Dyna-Q with n = 5 and n planning steps
 * (slider, default 50) learn side by side, in lockstep, one real step each.
 * Each panel shows max-Q as a heatmap, the real agent, and orange sparks on the
 * cells whose values were updated by imagined (planned) transitions this
 * frame. A chart of steps per episode (log scale) compares them.
 *
 * Changing worlds: Dyna-Q and Dyna-Q+ share a maze whose wall moves after a
 * fixed number of steps; the chart is cumulative reward with the change marked.
 */

interface AgentSlot {
  name: string;
  colour: string;
  tone: AccentColor;
}

const STATIC_SLOTS: AgentSlot[] = [
  { name: 'Q-learning (n = 0)', colour: ALGO_COLOURS.qLearning, tone: 'cyan' },
  { name: 'Dyna-Q, n = 5', colour: '#c4b5fd', tone: 'violet' },
  { name: 'Dyna-Q, n = 50', colour: ALGO_COLOURS.dyna, tone: 'purple' },
];
const CHANGING_SLOTS: AgentSlot[] = [
  { name: 'Dyna-Q', colour: ALGO_COLOURS.dyna, tone: 'purple' },
  { name: 'Dyna-Q+', colour: SERIES[5], tone: 'teal' },
];

const WORLD_OPTIONS: { value: WorldKind; label: string }[] = [
  { value: 'static', label: 'Dyna maze' },
  { value: 'blocking', label: 'Blocking maze' },
  { value: 'shortcut', label: 'Shortcut maze' },
];

const SPEED_MIN = 2;
const SPEED_MAX = 5000;
const speedFromSlider = (k: number) => Math.round(SPEED_MIN * (SPEED_MAX / SPEED_MIN) ** k);
/** Slider position giving 200 steps per second. */
const DEFAULT_SPEED_K = Math.log(200 / SPEED_MIN) / Math.log(SPEED_MAX / SPEED_MIN);
const KAPPA_MIN = 1e-4;
const KAPPA_MAX = 1e-2;
const kappaFromSlider = (k: number) => KAPPA_MIN * (KAPPA_MAX / KAPPA_MIN) ** k;
const DEFAULT_KAPPA_K = Math.log(CHANGING_DEFAULTS.kappa / KAPPA_MIN) / Math.log(KAPPA_MAX / KAPPA_MIN);

interface Track {
  agent: DynaQ;
  /** Spark brightness per cell, 0..1, fading each frame. */
  sparks: Float32Array;
}

function makeTracks(world: WorldKind, seed: number, n: number, kappa: number): Track[] {
  const spec = WORLDS[world].before;
  const mk = (opts: ConstructorParameters<typeof DynaQ>[1]): Track => ({
    agent: new DynaQ(spec, opts, world === 'static' ? 10 : 5),
    sparks: new Float32Array(spec.width * spec.height),
  });
  if (world === 'static') {
    return [0, 5, n].map((planning, i) => mk({ ...DYNA_DEFAULTS, n: planning, kappa: 0, seed: seed * 31 + i }));
  }
  const { alpha, gamma, epsilon } = CHANGING_DEFAULTS;
  return [0, kappa].map((k, i) => mk({ alpha, gamma, epsilon, n, kappa: k, seed: seed * 31 + i }));
}

/** Tiny deterministic hash for spark jitter. */
function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function DynaMaze() {
  const [world, setWorld] = useState<WorldKind>('static');
  const [planN, setPlanN] = useState(50);
  const [changingN, setChangingN] = useState(CHANGING_DEFAULTS.n);
  const [kappaK, setKappaK] = useState(DEFAULT_KAPPA_K);
  const [speedK, setSpeedK] = useState(DEFAULT_SPEED_K);
  const [showPolicy, setShowPolicy] = useState(false);
  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const kappa = kappaFromSlider(kappaK);
  const speed = speedFromSlider(speedK);
  const W = WORLDS[world];
  const slots = world === 'static' ? STATIC_SLOTS : CHANGING_SLOTS;

  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialTracks] = useState(() => makeTracks('static', 1, 50, CHANGING_DEFAULTS.kappa));
  const tracksRef = useRef<Track[]>(initialTracks);
  const accRef = useRef(0);
  const frameNo = useRef(0);
  const settingsRef = useRef({ world, planN, changingN, kappa });
  settingsRef.current = { world, planN, changingN, kappa };

  const reset = useCallback((w: WorldKind, s: number) => {
    const { planN: n1, changingN: n2, kappa: k } = settingsRef.current;
    tracksRef.current = makeTracks(w, s, w === 'static' ? n1 : n2, k);
    accRef.current = 0;
    setTick((t) => t + 1);
  }, []);

  // Live parameter changes apply to the running agents.
  useEffect(() => {
    const tracks = tracksRef.current;
    if (world === 'static') {
      if (tracks[2]) tracks[2].agent.opts.n = planN;
    } else {
      for (const T of tracks) T.agent.opts.n = changingN;
      if (tracks[1]) tracks[1].agent.opts.kappa = kappa;
    }
  }, [world, planN, changingN, kappa]);

  const time = tracksRef.current[0].agent.time;
  const finished = time >= W.horizon;

  const stepAll = useCallback(() => {
    const w = WORLDS[settingsRef.current.world];
    const tracks = tracksRef.current;
    const t = tracks[0].agent.time;
    if (t >= w.horizon) return false;
    if (t === w.changeAt) for (const T of tracks) T.agent.setSpec(w.after);
    for (const T of tracks) T.agent.step();
    return true;
  }, []);

  const fadeSparks = useCallback((dt: number) => {
    const fade = Math.exp(-dt * 5);
    for (const T of tracksRef.current) {
      const heat = T.agent.planHeat;
      let total = 0;
      for (let i = 0; i < heat.length; i++) total += heat[i];
      const scale = total > 0 ? Math.min(1, 6 / Math.sqrt(total)) : 0;
      for (let i = 0; i < heat.length; i++) {
        T.sparks[i] = Math.min(1, T.sparks[i] * fade + Math.sqrt(heat[i]) * scale * 0.6);
        heat[i] = 0;
      }
    }
  }, []);

  useAnimationLoop(
    (dt) => {
      accRef.current += dt * speed;
      const want = Math.min(Math.floor(accRef.current), 3000);
      accRef.current -= Math.floor(accRef.current);
      const t0 = performance.now();
      let ran = 0;
      for (; ran < want; ran++) {
        if (!stepAll()) {
          setRunning(false);
          break;
        }
        if ((ran & 31) === 31 && performance.now() - t0 > 12) break;
      }
      fadeSparks(dt);
      frameNo.current++;
      setTick((x) => x + 1);
    },
    running && inView
  );

  // Let sparks fade out after pausing.
  useAnimationLoop(
    (dt) => {
      fadeSparks(dt);
      frameNo.current++;
      setTick((x) => x + 1);
    },
    !running && inView && tracksRef.current.some((T) => T.sparks.some((v) => v > 0.02))
  );

  const tracks = tracksRef.current;
  const spec = worldSpecAt(W, time);

  const overlayFor = (i: number) => (ctx: CanvasRenderingContext2D, L: GridLayout) => {
    const T = tracks[i];
    const colour = slots[i].colour;
    // planning sparks
    const f = frameNo.current;
    for (let s = 0; s < T.sparks.length; s++) {
      const a = T.sparks[s];
      if (a < 0.03) continue;
      const [cx, cy] = L.center(s);
      ctx.globalAlpha = a * 0.22;
      ctx.fillStyle = INK.agent;
      ctx.fillRect(cx - L.cell / 2 + 1, cy - L.cell / 2 + 1, L.cell - 2, L.cell - 2);
      ctx.globalAlpha = Math.min(1, a * 1.2);
      for (let k = 0; k < 3; k++) {
        const jx = (hash(s * 3 + k, f >> 1) - 0.5) * L.cell * 0.75;
        const jy = (hash(s * 3 + k + 101, f >> 1) - 0.5) * L.cell * 0.75;
        disc(ctx, cx + jx, cy + jy, Math.max(1, L.cell * 0.045), '#fed7aa');
      }
      ctx.globalAlpha = 1;
    }
    // greedy path, once it reaches the goal
    const path = greedyPathStates(T.agent.Q, spec);
    const reaches = spec.cells[path[path.length - 1]] === 'goal';
    if (reaches && path.length > 1) {
      ctx.save();
      ctx.strokeStyle = colour;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(2, L.cell * 0.1);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      path.forEach((s, k) => {
        const [x, y] = L.center(s);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }
    // the cells that changed when the world changed
    if (W.changeAt !== Infinity && time >= W.changeAt && time < W.changeAt + 400) {
      ctx.save();
      ctx.strokeStyle = INK.reward;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 2;
      for (let s = 0; s < spec.cells.length; s++) {
        if (W.before.cells[s] === W.after.cells[s]) continue;
        const [cx, cy] = L.center(s);
        ctx.strokeRect(cx - L.cell / 2 + 2, cy - L.cell / 2 + 2, L.cell - 4, L.cell - 4);
      }
      ctx.restore();
    }
  };

  // ---- chart
  const chartRef = useCanvas(
    (ctx, w, h) => {
      if (world === 'static') {
        const maxEp = Math.max(30, ...tracks.map((T) => T.agent.lengths.length));
        const lo = Math.log10(10);
        const hi = Math.log10(3000);
        const plot = makePlot(w, h, [1, maxEp], [lo, hi], { left: 52, right: 16, top: 14, bottom: 36 });
        const stepX = maxEp <= 50 ? 10 : maxEp <= 200 ? 50 : 200;
        const xt = [1];
        for (let x = stepX; x <= maxEp; x += stepX) xt.push(x);
        const yt = [10, 14, 30, 100, 300, 1000, 3000];
        drawAxes(ctx, plot, xt, yt.map(Math.log10), {
          xLabel: 'episode',
          yLabel: 'steps per episode',
          fmtY: (v) => String(Math.round(10 ** v)),
        });
        drawCurve(ctx, plot, [[1, Math.log10(14)], [maxEp, Math.log10(14)]], INK.truth, 1, [5, 4]);
        label(ctx, '14: the shortest path', plot.left + plot.width - 4, plot.y(Math.log10(14)) - 9, INK.truth, 'right');
        tracks.forEach((T, i) => {
          const pts: [number, number][] = T.agent.lengths.map((l, k) => [k + 1, Math.log10(Math.max(10, Math.min(3000, l)))]);
          drawCurve(ctx, plot, pts, slots[i].colour, 2);
          for (const [x, y] of pts.length < 80 ? pts : []) disc(ctx, plot.x(x), plot.y(y), 2.2, slots[i].colour);
        });
        let y = plot.top + 12;
        tracks.forEach((T, i) => {
          label(ctx, i === 2 ? `Dyna-Q, n = ${T.agent.opts.n}` : slots[i].name, plot.left + plot.width - 8, y, slots[i].colour, 'right');
          y += 16;
        });
        if (!tracks[0].agent.time) {
          label(ctx, 'Press Play: all three start knowing nothing', plot.left + plot.width / 2, plot.y(2.2), INK.dim, 'center');
        }
      } else {
        const maxR = Math.max(20, ...tracks.map((T) => T.agent.cumulativeReward)) * 1.1;
        const plot = makePlot(w, h, [0, W.horizon], [0, maxR], { left: 52, right: 16, top: 14, bottom: 36 });
        const xt: number[] = [];
        for (let x = 0; x <= W.horizon; x += 1000) xt.push(x);
        const yStep = maxR > 300 ? 100 : maxR > 120 ? 50 : maxR > 50 ? 20 : 5;
        const yt: number[] = [];
        for (let v = 0; v <= maxR; v += yStep) yt.push(v);
        drawAxes(ctx, plot, xt, yt, { xLabel: 'real time steps', yLabel: 'cumulative reward', fmtX: (v) => v.toLocaleString('en-US') });
        const cx = plot.x(W.changeAt);
        ctx.save();
        ctx.strokeStyle = INK.reward;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, plot.top);
        ctx.lineTo(cx, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        label(ctx, world === 'blocking' ? 'the gap moves' : 'the shortcut opens', cx + 6, plot.top + 12, INK.reward);
        tracks.forEach((T, i) => {
          const every = T.agent.rewardEvery;
          drawCurve(ctx, plot, T.agent.rewardTrace.map((r, k) => [k * every, r] as [number, number]), slots[i].colour, 2);
        });
        let y = plot.top + 30;
        tracks.forEach((_, i) => {
          label(ctx, slots[i].name, plot.left + 8, y, slots[i].colour);
          y += 16;
        });
      }
    },
    [tick, world]
  );

  const pathLens = tracks.map((T) => greedyPathLength(T.agent.Q, spec));
  const shortest = world === 'static' ? 14 : time >= W.changeAt ? (world === 'blocking' ? 16 : 10) : world === 'blocking' ? 10 : 16;

  let callout: React.ReactNode;
  if (world === 'static') {
    const done = tracks.map((T, i) => (pathLens[i] > 0 && pathLens[i] <= 16 ? T.agent.episode : -1));
    if (!time) {
      callout = (
        <>
          All three agents take one real step at a time. The Dyna agents also replay remembered steps in their heads
          after each one — the orange sparks. Press Play.
        </>
      );
    } else if (done[2] < 0 && tracks[2].agent.episode === 0) {
      callout = (
        <>
          First episode: nobody knows where the goal is, so every agent wanders at random. Planning cannot help until
          something rewarding has been seen.
        </>
      );
    } else {
      const parts = tracks.map((T, i) =>
        done[i] >= 0
          ? `${i === 2 ? `n = ${T.agent.opts.n}` : i === 1 ? 'n = 5' : 'Q-learning'} has a short greedy path after ${T.agent.episode} episode${T.agent.episode === 1 ? '' : 's'}`
          : `${i === 2 ? `n = ${T.agent.opts.n}` : i === 1 ? 'n = 5' : 'Q-learning'} is still searching (episode ${T.agent.episode + 1})`
      );
      callout = (
        <>
          {parts.join('; ')}. One success is enough for Dyna: planning replays the path to the goal over and over, so the
          value spreads back to the start in a single episode, while Q-learning moves it back one cell per visit.
        </>
      );
    }
  } else {
    const before = time < W.changeAt;
    const [q, plus] = pathLens;
    if (!time) {
      callout = (
        <>
          Both agents use n = {changingN} planning steps. Dyna-Q+ also adds a small bonus κ√τ to imagined rewards for
          moves it has not tried for τ steps, so it keeps checking stale parts of its model. Press Play.
        </>
      );
    } else if (before) {
      callout = (
        <>
          Step {time.toLocaleString('en-US')} of {W.horizon.toLocaleString('en-US')}. The world changes at step{' '}
          {W.changeAt.toLocaleString('en-US')}.{' '}
          {world === 'shortcut'
            ? 'Both agents should learn the long way round the left end of the wall.'
            : 'Both agents should learn the short way round the right end of the wall.'}{' '}
          The bonus costs Dyna-Q+ a little reward now: it spends steps re-checking moves.
        </>
      );
    } else if (world === 'shortcut') {
      callout = (
        <>
          The shortcut is open (the shortest path is now 10 steps).{' '}
          {plus === 10 ? 'Dyna-Q+ has found it and its reward climbs faster. ' : 'Dyna-Q+ has not found it yet. '}
          {q === 10
            ? 'Dyna-Q found it too, by luck in exploration.'
            : 'Dyna-Q’s model still says the right end is a wall, so it never plans a route through it, and ε-greedy exploration almost never wanders that far.'}
          {finished ? ' Run over: press Reset or New seed for another run.' : ''}
        </>
      );
    } else {
      callout = (
        <>
          The old route is blocked. Each agent runs into the new wall, its model is corrected for real, and planning
          spreads the bad news. Dyna-Q+ recovers sooner because its bonus has kept it checking the left end.
          {finished ? ' Run over: press Reset or New seed for another run.' : ''}
        </>
      );
    }
  }

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <div className={`grid grid-cols-1 ${world === 'static' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-px bg-white/5`}>
          {tracks.map((T, i) => (
            <div key={`${world}-${i}`} className="bg-[#0a0a1a]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 pt-2 text-xs text-slate-300">
                <span className="font-semibold" style={{ color: slots[i].colour }}>
                  {world === 'static' && i === 2 ? `Dyna-Q, n = ${T.agent.opts.n}` : slots[i].name}
                </span>
                <span>episode {T.agent.episode + 1}</span>
                <span>greedy path {pathLens[i] > 0 ? pathLens[i] : '—'}</span>
              </div>
              <GridworldCanvas
                spec={spec}
                height={world === 'static' ? 170 : 200}
                values={T.agent.stateValues()}
                valueScale={0.8}
                policy={showPolicy ? T.agent.greedyActions() : undefined}
                agent={T.agent.s}
                trail={speed <= 50 ? T.agent.trail.slice(-12) : undefined}
                overlay={overlayFor(i)}
                deps={[tick]}
              />
            </div>
          ))}
        </div>
        <canvas
          ref={chartRef}
          className="block w-full border-t border-white/5"
          style={{ height: 220 }}
          role="img"
          aria-label={world === 'static' ? 'Steps per episode for each agent' : 'Cumulative reward over time'}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="World"
          options={WORLD_OPTIONS}
          value={world}
          onValueChange={(w) => {
            setRunning(false);
            setWorld(w);
            reset(w, seed);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {world === 'static' ? (
            <>
              <DemoStat value={tracks[0].agent.episode} label="Q-learning: episodes finished" tone="cyan" />
              <DemoStat value={tracks[2].agent.episode} label={`Dyna-Q (n = ${tracks[2].agent.opts.n}): episodes finished`} tone="purple" />
            </>
          ) : (
            <>
              <DemoStat value={tracks[0].agent.cumulativeReward} label="Dyna-Q: goals reached" tone="purple" />
              <DemoStat value={tracks[1].agent.cumulativeReward} label="Dyna-Q+: goals reached" tone="teal" />
            </>
          )}
          <DemoStat
            value={W.horizon === Infinity ? time.toLocaleString('en-US') : `${time.toLocaleString('en-US')} / ${W.horizon.toLocaleString('en-US')}`}
            label={`real steps each (shortest path now ${shortest})`}
          />
          <DemoStat
            value={tracks[tracks.length - 1].agent.planningUpdates.toLocaleString('en-US')}
            label="imagined updates by the busiest planner"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={finished}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              stepAll();
              fadeSparks(0.05);
              setTick((t) => t + 1);
            }}
            disabled={finished}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => reset(world, seed)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              reset(world, seed + 1);
            }}
          >
            New seed
          </ActionButton>
          <ToggleButton pressed={showPolicy} onPressedChange={setShowPolicy}>
            Greedy arrows
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {world === 'static' ? (
            <LabeledSlider
              label="Planning steps n (third agent)"
              value={planN}
              min={0}
              max={100}
              step={1}
              tone="purple"
              onValueChange={setPlanN}
            />
          ) : (
            <>
              <LabeledSlider
                label="Planning steps n (both agents)"
                value={changingN}
                min={0}
                max={50}
                step={1}
                tone="purple"
                onValueChange={setChangingN}
              />
              <LabeledSlider
                label="Dyna-Q+ bonus κ"
                value={kappaK}
                min={0}
                max={1}
                step={0.01}
                tone="teal"
                displayValue={kappa < 0.001 ? kappa.toFixed(5) : kappa.toFixed(4)}
                onValueChange={setKappaK}
              />
            </>
          )}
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
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Reward 1 for reaching the green goal, 0 otherwise; γ = 0.95, ε = 0.1.{' '}
          {world === 'static'
            ? 'α = 0.1, as in Sutton and Barto’s Example 8.1.'
            : 'α = 1 (the maze is deterministic), so the model and the values can change quickly after the wall moves.'}{' '}
          Cells are coloured by the learned max<sub>a</sub> Q(s, a); orange sparks mark cells updated by imagined
          transitions in the last moment; the thick line is the greedy path once it reaches the goal. Each agent takes one
          real step per tick, so the panels compare learning per unit of real experience, not per second of computing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
