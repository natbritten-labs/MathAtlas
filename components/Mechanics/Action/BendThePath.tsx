'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  type PathProblem,
  type Potential,
  actionGradient,
  descendAction,
  doubleWellPotential,
  exactPath,
  freePotential,
  gravityPotential,
  handleBumps,
  pathAction,
  springPotential,
  stationaryPath,
  wiggleChange,
  worstMismatch,
} from '@/lib/mechanics/action';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { makeRng } from '@/lib/mechanics/numerics';
import { INK, arrow, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, handle, line, plotCurve } from './shared';

/**
 * The reader bends a path x(t) between two pinned events and watches its
 * action. Descending the action by hand, or with the Relax button, lands on
 * the path that F = ma gives; for a spring over a long time that path turns
 * out to be a saddle.
 */

const N = 240;
const M = 1;
const HANDLES = [1, 2, 3, 4, 5];
const BUMPS = handleBumps(
  HANDLES.map((k) => k / 6),
  Array.from({ length: N + 1 }, (_, i) => i / N),
);
const SPRING_K = 4;
const OMEGA = Math.sqrt(SPRING_K / M);
const PAUSE = 0.7;

type Kind = 'gravity' | 'free' | 'spring' | 'well';

interface Scenario {
  name: string;
  potential: Potential;
  range: [number, number];
  ends: [number, number];
  a: number;
  b: number;
  T: number;
  Tmin: number;
  Tmax: number;
  /** Where the handles start, relative to the straight line. */
  shape: number[];
  /** Largest wiggle on the wiggle chart. */
  wiggle: number;
  /** Newtons drawn as 40 pixels. */
  force: number;
  yLabel: string;
}

const SCENARIOS: Record<Kind, Scenario> = {
  gravity: {
    name: 'Thrown ball (gravity)',
    potential: gravityPotential(M, G_EARTH),
    range: [-1, 10],
    ends: [0, 3],
    a: 0,
    b: 1,
    T: 2,
    Tmin: 0.8,
    Tmax: 2.2,
    shape: [1.6, 3.6, 1.7, 2.4, 1.8],
    wiggle: 1.5,
    force: 12,
    yLabel: 'height (m)',
  },
  free: {
    name: 'No force at all',
    potential: freePotential,
    range: [-1, 8],
    ends: [0, 6],
    a: 1,
    b: 5,
    T: 2,
    Tmin: 0.8,
    Tmax: 2.4,
    shape: [1.8, 0.4, 1.6, -0.9, 0.4],
    wiggle: 1.5,
    force: 12,
    yLabel: 'position (m)',
  },
  spring: {
    name: 'On a spring',
    potential: springPotential(SPRING_K),
    range: [-3, 3],
    ends: [-1, 1],
    a: 1,
    b: 0.5,
    T: 1,
    Tmin: 0.5,
    Tmax: 2.8,
    shape: [-0.5, 0.5, -0.6, 0.2, 0.5],
    wiggle: 0.8,
    force: 8,
    yLabel: 'position (m)',
  },
  well: {
    name: 'Double well',
    potential: doubleWellPotential(2, 1),
    range: [-1.6, 1.6],
    ends: [-1.2, 1.2],
    a: -1,
    b: 1,
    T: 1.5,
    Tmin: 0.8,
    Tmax: 2.4,
    shape: [0.5, -0.5, 0.35, 0.5, -0.3],
    wiggle: 0.4,
    force: 8,
    yLabel: 'position (m)',
  },
};

const KINDS: { value: Kind; label: string }[] = (['gravity', 'free', 'spring', 'well'] as Kind[]).map((value) => ({
  value,
  label: SCENARIOS[value].name,
}));

const HUMPS: { value: number; label: string }[] = [
  { value: 1, label: 'One hump' },
  { value: 2, label: 'Two humps' },
  { value: 3, label: 'Three humps' },
];
const HUMP_INK = ['#e2e8f0', '#f472b6', '#818cf8'];

const straight = (a: number, b: number) => exactPath('free', a, b, 1, N);

function bend(path: number[], handleIndex: number, by: number): number[] {
  return path.map((x, i) => x + by * BUMPS[handleIndex][i]);
}

function firstGuess(kind: Kind): number[] {
  const s = SCENARIOS[kind];
  return s.shape.reduce((path, by, j) => bend(path, j, by), straight(s.a, s.b));
}

export function BendThePath() {
  const [kind, setKind] = useState<Kind>('gravity');
  const [T, setT] = useState(SCENARIOS.gravity.T);
  const [path, setPath] = useState<number[]>(() => firstGuess('gravity'));
  const [best, setBest] = useState(Infinity);
  const [showNewton, setShowNewton] = useState(false);
  const [relaxing, setRelaxing] = useState(false);
  const [ranAway, setRanAway] = useState(false);
  const [downhill, setDownhill] = useState(false);
  const [totals, setTotals] = useState(false);
  const [arrows, setArrows] = useState({ velocity: true, force: true, needed: true });
  const [humps, setHumps] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [clock, setClock] = useState(0);
  const dragging = useRef<number | null>(null);
  const shakes = useRef(0);

  const scenario = SCENARIOS[kind];
  const a = path[0];
  const b = path[N];
  const problem: PathProblem = useMemo(() => ({ m: M, dt: T / N, potential: SCENARIOS[kind].potential }), [kind, T]);
  const newton = useMemo(() => stationaryPath(straight(a, b), problem), [a, b, problem]);
  const target = useMemo(() => pathAction(newton.path, problem).action, [newton, problem]);
  const parts = useMemo(() => pathAction(path, problem), [path, problem]);
  const S = parts.action;
  const mismatch = useMemo(() => worstMismatch(path, problem), [path, problem]);
  const lowest = Math.min(best, S);
  const excess = S - target;
  const gaugeSpan = Math.max(4, Math.abs(target) * 1.1);
  const close = Math.abs(excess) < 0.004 * gaugeSpan;
  const saddle = newton.index > 0;
  // At a whole number of half periods the spring has no ordinary answer.
  const resonant = kind === 'spring' && Math.abs(Math.sin(OMEGA * T)) < 0.12;

  /** Change the path and keep the record of the lowest action reached. */
  const commit = (next: number[]) => {
    setBest((previous) => Math.min(previous, pathAction(next, problem).action));
    setPath(next);
  };

  const choose = (next: Kind) => {
    setKind(next);
    setT(SCENARIOS[next].T);
    setPath(firstGuess(next));
    setBest(Infinity);
    setShowNewton(false);
    setRelaxing(false);
    setRanAway(false);
    setClock(0);
  };

  const setTime = (value: number) => {
    setT(value);
    setBest(Infinity);
    setRelaxing(false);
    setRanAway(false);
  };

  const moveEnd = (end: 'a' | 'b', value: number) => {
    const by = value - (end === 'a' ? path[0] : path[N]);
    setPath(path.map((x, i) => x + by * (end === 'a' ? 1 - i / N : i / N)));
    setBest(Infinity);
    setRelaxing(false);
    setRanAway(false);
  };

  const shake = () => {
    const rng = makeRng(101 + shakes.current++);
    const size = (scenario.range[1] - scenario.range[0]) * 0.13;
    commit(HANDLES.reduce((p, _, j) => bend(p, j, size * rng.gaussian()), straight(a, b)));
    setRelaxing(false);
    setRanAway(false);
  };

  const relaxStep = (rate: number) => {
    const next = descendAction(path, problem, rate);
    const moved = next.reduce((max, x, i) => Math.max(max, Math.abs(x - path[i])), 0);
    commit(next);
    const centre = (scenario.range[0] + scenario.range[1]) / 2;
    const half = (scenario.range[1] - scenario.range[0]) / 2;
    if (next.some((x) => Math.abs(x - centre) > half * 1.02)) {
      setRelaxing(false);
      setRanAway(true);
    } else if (moved < 2e-6) {
      setRelaxing(false);
    }
  };
  useAnimationLoop((dt) => relaxStep(1 - Math.exp(-2.2 * dt)), relaxing);
  useAnimationLoop((dt) => setClock((c) => (c + dt * (slow ? 0.25 : 1)) % (T + PAUSE)), running);

  const now = Math.min(clock, T);
  const at = (now / T) * N;
  const i0 = Math.min(N - 1, Math.floor(at));
  const position = path[i0] + (at - i0) * (path[i0 + 1] - path[i0]);
  const velocity = (path[i0 + 1] - path[i0]) / problem.dt;
  const node = clamp(Math.round(at), 2, N - 2);
  const needed = (M * (path[node + 1] - 2 * path[node] + path[node - 1])) / problem.dt ** 2;
  const supplied = -scenario.potential.slope(position);

  const layout = (width: number, height: number) => {
    const plot = makePlot(width, height, [0, T], scenario.range, { left: 46, right: 74, top: 14, bottom: 40 });
    const yInv = (py: number) =>
      scenario.range[0] + ((plot.top + plot.height - py) / plot.height) * (scenario.range[1] - scenario.range[0]);
    return { plot, yInv };
  };

  const pathRef = useCanvas(
    (ctx, width, height) => {
      const { plot } = layout(width, height);
      drawAxes(ctx, plot, niceTicks(0, T, 4), niceTicks(scenario.range[0], scenario.range[1], 6), {
        xLabel: 'time (s)',
        yLabel: scenario.yLabel,
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, kind === 'well' ? 1 : 0),
      });
      if (kind === 'well') {
        for (const x of [-1, 1]) line(ctx, plot.left, plot.y(x), plot.left + plot.width, plot.y(x), INK.potential, 1, [2, 6]);
        label(ctx, 'bottom of a well', plot.left + plot.width * 0.3, plot.y(1) - 9, INK.potential, 'center');
      }
      if (kind === 'spring') line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.potential, 1, [2, 6]);
      if (kind === 'gravity') line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 2);
      const asPoints = (p: number[]) => p.map((x, i): [number, number] => [(i / N) * T, x]);
      plotCurve(ctx, plot, asPoints(path), INK.body, 3);
      if (showNewton && newton.converged) plotCurve(ctx, plot, asPoints(newton.path), INK.exact, 2.5, [7, 5]);
      line(ctx, plot.x(now), plot.top, plot.x(now), plot.top + plot.height, INK.muted, 1, [2, 4]);
      if (downhill) {
        const gradient = actionGradient(path, problem);
        HANDLES.forEach((k, j) => {
          const pull = -gradient.reduce((s, v, i) => s + v * BUMPS[j][i], 0);
          // Roughly how far the handle would have to go on its own, at the chart's scale.
          const size = ((pull * T) / (18 * M)) * (plot.height / (scenario.range[1] - scenario.range[0]));
          if (Math.abs(size) > 1) arrow(ctx, plot.x((k / 6) * T), plot.y(path[40 * k]), 0, -clamp(size, -54, 54), INK.text, 2);
        });
      }
      for (const k of HANDLES) handle(ctx, plot.x((k / 6) * T), clamp(plot.y(path[40 * k]), plot.top, plot.top + plot.height));
      handle(ctx, plot.x(0), plot.y(a), INK.muted, 6);
      handle(ctx, plot.x(T), plot.y(b), INK.muted, 6);
      label(ctx, 'A', plot.x(0) + 12, plot.y(a) + (kind === 'gravity' ? 12 : -12), INK.text);
      label(ctx, 'B', plot.x(T) - 12, plot.y(b) + (kind === 'gravity' ? 12 : -12), INK.text, 'right');
      disc(ctx, plot.x(now), plot.y(position), 4, INK.text);
      // The ball itself, moving as the path says, in the lane on the right.
      const lane = width - 37;
      line(ctx, lane, plot.top, lane, plot.top + plot.height, INK.grid, 2);
      const by = plot.y(position);
      const perNewton = 40 / scenario.force;
      if (arrows.force) arrow(ctx, lane - 13, by, 0, -clamp(supplied * perNewton, -90, 90), INK.force, 2.5);
      if (arrows.needed) arrow(ctx, lane + 13, by, 0, -clamp(needed * perNewton, -90, 90), INK.acceleration, 2.5);
      if (arrows.velocity) arrow(ctx, lane, by, 0, -clamp(velocity * (40 / (scenario.range[1] - scenario.range[0])) * 1.2, -90, 90), INK.velocity, 2);
      disc(ctx, lane, by, 8, INK.body);
      label(ctx, 'the motion', lane, height - 10, INK.dim, 'center');
    },
    [path, T, kind, showNewton, newton, clock, downhill, arrows],
  );

  const energyRef = useCanvas(
    (ctx, width, height) => {
      const kinetic: [number, number][] = [];
      const potential: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * T;
        const j = clamp(i, 1, N - 1);
        const v = (path[j + 1] - path[j - 1]) / (2 * problem.dt);
        kinetic.push([t, 0.5 * M * v * v]);
        potential.push([t, scenario.potential.V(path[i])]);
      }
      const floor = kind === 'gravity' ? 60 : kind === 'free' ? 8 : kind === 'spring' ? 6 : 5;
      const top = 1.05 * Math.max(floor, ...kinetic.map((p) => p[1]), ...potential.map((p) => p[1]));
      const low = Math.min(0, ...potential.map((p) => p[1]));
      const plot = makePlot(width, height, [0, T], [low, top], { left: 46, right: 74, top: 10, bottom: 26 });
      drawAxes(ctx, plot, niceTicks(0, T, 4), niceTicks(low, top, 3), {
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 0),
      });
      // Where kinetic is above, the strip between the curves adds to the action; where potential is above, it subtracts.
      for (let i = 0; i < N; i++) {
        const k = (kinetic[i][1] + kinetic[i + 1][1]) / 2;
        const u = (potential[i][1] + potential[i + 1][1]) / 2;
        const x0 = Math.round(plot.x(kinetic[i][0]));
        ctx.fillStyle = k > u ? 'rgba(251, 191, 36, 0.22)' : 'rgba(34, 211, 238, 0.2)';
        ctx.fillRect(x0, Math.min(plot.y(k), plot.y(u)), Math.round(plot.x(kinetic[i + 1][0])) - x0, Math.abs(plot.y(k) - plot.y(u)));
      }
      plotCurve(ctx, plot, kinetic, INK.kinetic, 2);
      plotCurve(ctx, plot, potential, INK.potential, 2);
      line(ctx, plot.x(now), plot.top, plot.x(now), plot.top + plot.height, INK.muted, 1, [2, 4]);
      label(ctx, 'kinetic, J', plot.left + plot.width + 8, plot.top + 10, INK.kinetic);
      label(ctx, 'potential, J', plot.left + plot.width + 8, plot.top + 28, INK.potential);
    },
    [path, T, kind, clock],
  );

  const gaugeRef = useCanvas(
    (ctx, width) => {
      const x0 = 14;
      const span = width - 28;
      const lo = target - 0.18 * gaugeSpan;
      const px = (value: number) => x0 + span * clamp((value - lo) / (1.18 * gaugeSpan), 0, 1);
      label(ctx, 'action', x0, 16, INK.dim);
      label(ctx, `S = ${fixed(S, 3)} J·s`, x0 + 46, 16, INK.accent, 'left', 'bold 20px ui-monospace, SFMono-Regular, Menlo, monospace');
      ctx.fillStyle = INK.grid;
      ctx.fillRect(x0, 44, span, 14);
      ctx.fillStyle = INK.accent;
      ctx.fillRect(x0, 44, Math.max(2, px(S) - x0), 14);
      line(ctx, px(lowest), 38, px(lowest), 64, INK.text, 2);
      label(ctx, 'best so far', clamp(px(lowest), x0 + 32, x0 + span - 32), 74, INK.text, 'center');
      if (showNewton && newton.converged) {
        line(ctx, px(target), 34, px(target), 64, INK.exact, 2, [4, 3]);
        label(ctx, `Newton’s path ${fixed(target, 3)}`, clamp(px(target), x0 + 64, x0 + span - 64), 90, INK.exact, 'center');
      }
      label(ctx, 'lower ←', x0, 32, INK.dim);
      label(ctx, '→ higher', x0 + span, 32, INK.dim, 'right');
    },
    [path, T, kind, showNewton, target, lowest],
  );

  const wiggleRef = useCanvas(
    (ctx, width, height) => {
      const E = scenario.wiggle;
      const curves = HUMPS.map(({ value }) =>
        Array.from({ length: 41 }, (_, i): [number, number] => {
          const epsilon = -E + (2 * E * i) / 40;
          return [epsilon, wiggleChange(path, problem, value, epsilon)];
        }),
      );
      const scale = 1.05 * Math.max(...curves[humps - 1].map((p) => Math.abs(p[1])), 1e-6);
      const plot = makePlot(width, height, [-E, E], [-scale, scale], { left: 60, right: 12, top: 12, bottom: 40 });
      drawAxes(ctx, plot, niceTicks(-E, E, 4), niceTicks(-scale, scale, 4), {
        xLabel: 'height of the wiggle (m)',
        yLabel: 'change of action (J·s)',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, scale < 2 ? 1 : 0),
      });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      line(ctx, plot.x(0), plot.top, plot.x(0), plot.top + plot.height, INK.axis, 1);
      curves.forEach((curve, i) => plotCurve(ctx, plot, curve, HUMP_INK[i], i === humps - 1 ? 2.5 : 1.25));
      disc(ctx, plot.x(0), plot.y(0), 4, INK.body);
      label(ctx, 'your path', plot.x(0) + 8, plot.y(0) + 12, INK.body);
      HUMPS.forEach(({ label: name }, i) => label(ctx, name, plot.left + 8, plot.top + 12 + 16 * i, HUMP_INK[i]));
    },
    [path, problem, humps],
  );

  const big = wiggleChange(path, problem, humps, scenario.wiggle / 50);
  const small = wiggleChange(path, problem, humps, scenario.wiggle / 100);

  const grab = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const { plot } = layout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let nearest: number | null = null;
    let distance = 46;
    for (let k = 0; k <= 6; k++) {
      const py = clamp(plot.y(path[40 * k]), plot.top, plot.top + plot.height);
      const d = Math.hypot(1.4 * (x - plot.x((k / 6) * T)), y - py);
      if (d < distance) {
        nearest = k;
        distance = d;
      }
    }
    return nearest;
  };

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const k = dragging.current;
    if (k === null) return;
    const [, y] = pointerPos(e);
    const { yInv } = layout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const value = yInv(y);
    if (k === 0 || k === 6) {
      moveEnd(k === 0 ? 'a' : 'b', Math.round(clamp(value, ...scenario.ends) * 20) / 20);
      return;
    }
    commit(bend(path, k - 1, clamp(value, ...scenario.range) - path[40 * k]));
  };

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={KINDS} value={kind} onValueChange={choose} aria-label="What the particle feels" />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pathRef}
          className="h-[320px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`Position against time: a path from A at ${fixed(a, 2)} metres to B at ${fixed(b, 2)} metres in ${fixed(T, 2)} seconds, with five handles to drag. Its action is ${fixed(S, 2)} joule seconds.`}
          onPointerDown={(e) => {
            const k = grab(e);
            if (k === null) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = k;
            setRelaxing(false);
            setRanAway(false);
          }}
          onPointerMove={drag}
          onPointerUp={() => {
            dragging.current = null;
          }}
          onPointerCancel={() => {
            dragging.current = null;
          }}
        />
        <canvas
          ref={energyRef}
          className="h-[150px] w-full"
          role="img"
          aria-label="Kinetic and potential energy along the path, against time"
        />
        <canvas ref={gaugeRef} className="h-[100px] w-full" role="img" aria-label="The action of the path on a scale, with the best so far" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              setRanAway(false);
              setRelaxing((r) => !r);
            }}
          >
            {relaxing ? 'Stop' : 'Relax: let it roll downhill'}
          </ActionButton>
          <ActionButton onClick={() => relaxStep(0.15)} disabled={relaxing}>
            One step down
          </ActionButton>
          <ToggleButton pressed={showNewton} onPressedChange={setShowNewton} tone="teal">
            Show Newton’s path
          </ToggleButton>
          <ActionButton
            onClick={() => {
              if (!newton.converged) return;
              setRelaxing(false);
              setRanAway(false);
              setShowNewton(true);
              commit(newton.path);
            }}
            disabled={!newton.converged || resonant}
          >
            Move my path onto it
          </ActionButton>
          <ActionButton onClick={shake}>Shake the path</ActionButton>
          <ActionButton onClick={() => choose(kind)}>Reset</ActionButton>
        </div>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => setClock((c) => (c + T / 40) % (T + PAUSE))} slow={slow} onSlow={setSlow} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Arrows</span>
          <ToggleButton pressed={arrows.velocity} onPressedChange={(velocity) => setArrows({ ...arrows, velocity })} tone="blue">
            Velocity
          </ToggleButton>
          <ToggleButton pressed={arrows.force} onPressedChange={(force) => setArrows({ ...arrows, force })} tone="rose">
            Force it feels
          </ToggleButton>
          <ToggleButton pressed={arrows.needed} onPressedChange={(next) => setArrows({ ...arrows, needed: next })} tone="purple">
            Force your path needs (ma)
          </ToggleButton>
          <ToggleButton pressed={downhill} onPressedChange={setDownhill}>
            Which way is downhill
          </ToggleButton>
          <ToggleButton pressed={totals} onPressedChange={setTotals}>
            Totals separately
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Start, A" value={a} displayValue={`${fixed(a, 2)} m`} min={scenario.ends[0]} max={scenario.ends[1]} step={0.05} onValueChange={(v) => moveEnd('a', v)} />
          <LabeledSlider label="Finish, B" value={b} displayValue={`${fixed(b, 2)} m`} min={scenario.ends[0]} max={scenario.ends[1]} step={0.05} onValueChange={(v) => moveEnd('b', v)} />
          <LabeledSlider label="Time allowed, T" value={T} displayValue={`${fixed(T, 2)} s`} min={scenario.Tmin} max={scenario.Tmax} step={0.05} onValueChange={setTime} />
        </div>
        {kind === 'spring' && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Half a period of this spring is {fixed(Math.PI / OMEGA, 2)} s. Try</span>
            <ActionButton onClick={() => setTime(1)}>1.0 s, a minimum</ActionButton>
            <ActionButton onClick={() => setTime(2.2)}>2.2 s, a saddle</ActionButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(S, 3)} J·s`} label="action of your path" tone="orange" />
          <DemoStat value={`${fixed(lowest, 3)} J·s`} label="lowest you have reached" />
          <DemoStat
            value={showNewton && newton.converged ? `${fixed(target, 3)} J·s` : 'hidden'}
            label="action of Newton’s path"
            tone="teal"
          />
          <DemoStat value={`${fixed(mismatch, mismatch < 1 ? 3 : 1)} N`} label="largest gap between ma and the force, along your path" tone="purple" />
          {totals && (
            <>
              <DemoStat value={`${fixed(parts.kinetic, 3)} J·s`} label="total of the kinetic energy" tone="amber" />
              <DemoStat value={`${fixed(parts.potential, 3)} J·s`} label="total of the potential energy" tone="cyan" />
              <DemoStat
                value={showNewton ? `${fixed(pathAction(newton.path, problem).kinetic, 3)} J·s` : 'hidden'}
                label="kinetic total on Newton’s path"
                tone="teal"
              />
              <DemoStat
                value={showNewton ? `${fixed(pathAction(newton.path, problem).potential, 3)} J·s` : 'hidden'}
                label="potential total on Newton’s path"
                tone="teal"
              />
            </>
          )}
        </div>
        {totals && kind === 'gravity' && (
          <p className="text-sm">
            Time spent high up makes the potential total large, and that is subtracted, so the path wants to climb. Getting
            there quickly makes the kinetic total large, and that is added. The parabola is the best bargain between the two.
          </p>
        )}
        <DemoCallout>
          {resonant ? (
            <>
              This time is almost exactly {T < 2 ? 'half a period' : 'a whole number of half periods'} of the spring. Every
              swing that leaves A is then focused back to nearly the same point, and only a huge one can reach a different B.
              Change T a little.
            </>
          ) : ranAway ? (
            <>
              The path ran off the chart, and its action was still falling. There is no least action here: the stationary
              path is a saddle.{' '}
              {saddle ? 'Press “Move my path onto it” and look at the wiggle chart.' : 'Reset and start closer.'}
            </>
          ) : saddle ? (
            <>
              With this much time, Newton’s path is <strong>not a minimum</strong>. Move your path onto it: one wiggle lowers
              the action and another raises it, yet every curve on the chart below is flat in the middle. The principle is
              honestly one of <em>stationary</em> action; “least” is the historical name.
            </>
          ) : mismatch < 0.02 ? (
            <>
              Your path obeys F = ma at every instant, and its action is stationary. These are two descriptions of one path:
              wherever the violet arrow differs from the rose one, some nearby path has a lower action.
            </>
          ) : close ? (
            <>
              Within {fixed(Math.max(0, excess), 3)} J·s of the bottom.{' '}
              {showNewton ? 'The last little bit changes the path more than it changes the action: that is what stationary means.' : 'Now press “Show Newton’s path”.'}
            </>
          ) : kind === 'free' ? (
            <>Drag the handles to make S as small as you can. With no force, what does the best path look like?</>
          ) : kind === 'well' ? (
            <>
              The particle must leave one valley and reach the other in exactly {fixed(T, 2)} s. Lower the action among nearby
              paths: it has to hurry over the barrier without wasting kinetic energy.
            </>
          ) : (
            <>
              Drag the five handles to make S as small as you can. Every path here gets from A to B in {fixed(T, 2)} s; only
              one of them is what the {kind === 'spring' ? 'spring' : 'ball'} would really do.
            </>
          )}
        </DemoCallout>
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Wiggle your path by</span>
            <OptionGroup options={HUMPS} value={humps} onValueChange={setHumps} aria-label="Shape of the wiggle" />
          </div>
          <div style={{ background: INK.background }} className="rounded-lg">
            <canvas
              ref={wiggleRef}
              className="h-[220px] w-full"
              role="img"
              aria-label="How the action changes when the path is wiggled by different amounts. The curve is flat in the middle when the path is stationary and sloping otherwise."
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={`${fixed(big * 1000, 3)} mJ·s`} label={`change of action for a ${fixed((scenario.wiggle / 50) * 100, 1)} cm wiggle`} />
            <DemoStat value={`${fixed(small * 1000, 3)} mJ·s`} label="change for a wiggle half as big" />
            <DemoStat
              value={Math.abs(small) > 1e-9 ? fixed(big / small, 2) : '—'}
              label="ratio: near 2 on an ordinary path, 4 on a stationary one"
              tone="orange"
            />
          </div>
        </div>
        <Legend>
          <Key colour={INK.body}>your path</Key>
          <Key colour={INK.exact} dashed>
            Newton’s path
          </Key>
          <Key colour={INK.kinetic}>kinetic energy</Key>
          <Key colour={INK.potential}>potential energy</Key>
          <Key colour={INK.force}>force available</Key>
          <Key colour={INK.acceleration}>mass × acceleration your path demands</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          A 1 kg particle moving in one dimension. Heights and positions in metres, time in seconds, energy in joules, action
          in joule seconds. The path is cut into {N} straight pieces: kinetic minus potential energy on each piece, times its
          duration, added up. Amber shading between the energy curves adds to the action and cyan shading subtracts. “Relax”
          is gradient descent on that sum, with nothing about F = ma put in; Newton’s path is found separately by Newton’s
          method and is known to lie on the analytic solution to better than a tenth of a millimetre for the first three
          choices. In the double well it is the least only among nearby paths: wild ones can go lower. There is no friction:
          this form of the principle needs every force to come from a potential energy, and friction does not.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
