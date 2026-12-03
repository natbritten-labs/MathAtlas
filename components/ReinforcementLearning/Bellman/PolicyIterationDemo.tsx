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
import { GRID_PRESETS, type GridSpec, buildGridMDP, cellIndex, parseGrid } from '@/lib/rl/gridworld';
import { mulberry32, randInt } from '@/lib/rl/random';
import { OPEN_ROOM, PolicyIterationRun, policyIterationCurve, solveOptimal, valueIterationCurve, type WorkCurve } from '@/lib/rl/dp';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { useInView } from './helpers';

/**
 * Howard’s policy iteration, animated. Evaluate: sweep Vπ ← Tπ Vπ until it
 * settles for the current fixed policy. Improve: every state switches to its
 * greedy action (only if strictly better); the arrows that change flash. Repeat
 * until nothing changes. A chart compares ‖V − V*‖∞ against total sweeps of
 * work for value, policy and modified policy iteration from the same start.
 */

type World = 'room' | 'classic' | 'bridge' | 'maze';
type Init = 'left' | 'random';

const WORLDS: { value: World; label: string; gamma: number; spec: () => GridSpec }[] = [
  {
    value: 'room',
    label: 'Open room',
    gamma: 0.95,
    spec: () => {
      const s = parseGrid(OPEN_ROOM, { slip: 0.2, stepReward: -0.04 });
      return { ...s, cellRewards: { [cellIndex(s, 1, 4)]: 0.5 } };
    },
  },
  { value: 'classic', label: 'Classic 4×3', gamma: 0.95, spec: () => parseGrid(GRID_PRESETS.classic, { slip: 0.2, stepReward: -0.04 }) },
  { value: 'bridge', label: 'Bridge', gamma: 0.95, spec: () => parseGrid(GRID_PRESETS.bridge, { slip: 0.1, stepReward: -0.02 }) },
  { value: 'maze', label: 'Maze', gamma: 0.9, spec: () => parseGrid(GRID_PRESETS.maze, { slip: 0, stepReward: -0.04 }) },
];

const EVAL_TOL = 1e-4;
const MPI_M = 3;
const HOLD_BEFORE = 0.6; // seconds paused when evaluation settles
const FLASH = 1.3; // seconds the changed arrows flash
const COLOURS = { vi: SERIES[0], pi: SERIES[1], mpi: SERIES[2] };

function makeInitial(spec: GridSpec, init: Init, seed: number): number[] {
  const rng = mulberry32(seed);
  return spec.cells.map(() => (init === 'left' ? 3 : randInt(rng, 4)));
}

export function PolicyIterationDemo() {
  const [world, setWorld] = useState<World>('room');
  const [init, setInit] = useState<Init>('left');
  const [seed, setSeed] = useState(1);
  const [edits, setEdits] = useState<Record<number, number>>({});
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(40);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const cfg = WORLDS.find((w) => w.value === world)!;
  const spec = useMemo(() => cfg.spec(), [cfg]);
  const gamma = cfg.gamma;
  const mdp = useMemo(() => buildGridMDP(spec), [spec]);
  const Vstar = useMemo(() => solveOptimal(mdp, gamma), [mdp, gamma]);
  const initialPolicy = useMemo(() => {
    const p = makeInitial(spec, init, seed);
    for (const [s, a] of Object.entries(edits)) p[Number(s)] = a;
    return p;
  }, [spec, init, seed, edits]);
  const scale = useMemo(() => Math.max(1, ...Array.from(Vstar, Math.abs)), [Vstar]);

  const curves = useMemo(() => {
    const vi = valueIterationCurve(mdp, gamma, Vstar);
    const pi = policyIterationCurve(mdp, gamma, Vstar, initialPolicy, { evalTol: EVAL_TOL });
    const mpi = policyIterationCurve(mdp, gamma, Vstar, initialPolicy, { evalSweeps: MPI_M });
    return { vi, pi, mpi };
  }, [mdp, gamma, Vstar, initialPolicy]);

  const runRef = useRef<PolicyIterationRun>(new PolicyIterationRun(mdp, gamma, initialPolicy, { evalTol: EVAL_TOL }));
  const accRef = useRef(0);
  const holdRef = useRef(0);
  const flashRef = useRef(0);

  const reset = useCallback(() => {
    runRef.current = new PolicyIterationRun(mdp, gamma, initialPolicy, { evalTol: EVAL_TOL });
    accRef.current = 0;
    holdRef.current = 0;
    flashRef.current = 0;
    setTick((t) => t + 1);
  }, [mdp, gamma, initialPolicy]);

  useEffect(() => {
    reset();
  }, [reset]);

  /** Advance one unit: an evaluation sweep, or the improvement. */
  const advance = useCallback(() => {
    const run = runRef.current;
    const what = run.step();
    if (what === 'improved' || what === 'stable') {
      flashRef.current = what === 'improved' ? FLASH : 0;
      holdRef.current = what === 'improved' ? FLASH * 0.6 : 0;
    } else if (run.phase === 'improve') {
      holdRef.current = HOLD_BEFORE;
    }
    if (what === 'stable') setPlaying(false);
    return what;
  }, []);

  useAnimationLoop((dt) => {
    if (flashRef.current > 0) flashRef.current = Math.max(0, flashRef.current - dt);
    if (holdRef.current > 0) {
      holdRef.current = Math.max(0, holdRef.current - dt);
      setTick((t) => t + 1);
      return;
    }
    accRef.current += dt * speed;
    let n = 0;
    while (accRef.current >= 1 && n < 50) {
      accRef.current -= 1;
      n++;
      const what = advance();
      if (what !== 'evaluated' || runRef.current.phase === 'improve') {
        accRef.current = 0;
        break;
      }
    }
    setTick((t) => t + 1);
  }, playing && inView);

  // keep the flash fading while paused, too
  useAnimationLoop(
    (dt) => {
      flashRef.current = Math.max(0, flashRef.current - dt);
      setTick((t) => t + 1);
    },
    !playing && flashRef.current > 0
  );

  const run = runRef.current;
  const stable = run.phase === 'stable';
  const flashing = flashRef.current > 0;
  const flashAmount = flashing ? 0.5 + 0.5 * Math.cos((FLASH - flashRef.current) * 9) : 0;

  const glow = useMemo(() => {
    const amounts = new Float64Array(mdp.nStates);
    if (flashing) for (const s of run.changed) amounts[s] = flashAmount * Math.min(1, flashRef.current / 0.4);
    return { amounts, color: INK.agent };
  }, [mdp, flashing, flashAmount, run.changed]);

  const overlay = useCallback(
    (ctx: CanvasRenderingContext2D, L: GridLayout) => {
      const text = stable
        ? 'Policy stable: optimal'
        : run.phase === 'improve'
          ? `Round ${run.round}: evaluation settled — improving`
          : flashing
            ? `${run.changed.length} arrow${run.changed.length === 1 ? '' : 's'} changed`
            : `Round ${run.round}: evaluating, sweep ${run.evalSweeps}`;
      label(ctx, text, L.ox + 4, Math.max(10, L.oy - 0) + 10, stable ? INK.reward : run.phase === 'improve' || flashing ? INK.agent : INK.text);
    },
    [stable, run.phase, run.round, run.evalSweeps, run.changed.length, flashing]
  );

  // ---------------------------------------------------------------------------
  // Error against work chart
  // ---------------------------------------------------------------------------
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const all: WorkCurve[] = [curves.vi, curves.pi, curves.mpi];
      const maxWork = Math.max(...all.map((c) => c.points.at(-1)![0]), run.work);
      const floor = -6;
      const top = Math.ceil(Math.log10(Math.max(...all.map((c) => c.points[0][1]), 1e-3)) + 0.2);
      const plot = makePlot(w, h, [0, maxWork * 1.04], [floor, top], { left: 50, right: 12, top: 26, bottom: 40 });
      const yTicks: number[] = [];
      for (let t = floor; t <= top; t += 2) yTicks.push(t);
      const step = maxWork > 200 ? 50 : maxWork > 80 ? 20 : 10;
      const xTicks: number[] = [];
      for (let t = 0; t <= maxWork; t += step) xTicks.push(t);
      drawAxes(ctx, plot, xTicks, yTicks, {
        xLabel: 'total sweeps of work',
        yLabel: '‖V − V*‖∞',
        fmtY: (v) => `10${superscript(v)}`,
      });
      const lg = (e: number) => Math.log10(Math.max(e, 1e-12));
      const entries: [keyof typeof curves, string][] = [
        ['vi', 'value iteration'],
        ['mpi', `modified PI (m = ${MPI_M})`],
        ['pi', 'policy iteration'],
      ];
      for (const [key] of entries) {
        const c = curves[key];
        drawCurve(ctx, plot, c.points.map(([x, e]) => [x, lg(e)]), COLOURS[key], key === 'pi' ? 2.5 : 2);
      }
      // where each method's policy first becomes optimal
      for (const [key] of entries) {
        const c = curves[key];
        if (c.optimalAt === null) continue;
        const pt = c.points.find(([x]) => x >= c.optimalAt!);
        if (!pt) continue;
        ctx.strokeStyle = COLOURS[key];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(pt[0]), plot.y(Math.max(floor, lg(pt[1]))), 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      // live run marker on the policy iteration curve
      const live = curves.pi.points.find(([x]) => x >= run.work) ?? curves.pi.points.at(-1)!;
      if (run.work > 0) {
        const px = plot.x(live[0]);
        ctx.strokeStyle = INK.agentSoft;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
        disc(ctx, px, plot.y(Math.max(floor, lg(live[1]))), 5, INK.agent);
      }
      // legend
      let lx = plot.left + 4;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      for (const [key, name] of entries) {
        disc(ctx, lx + 4, 11, 4, COLOURS[key]);
        label(ctx, name, lx + 12, 11, INK.text, 'left', '11px ui-sans-serif, system-ui, sans-serif');
        lx += ctx.measureText(name).width + 28;
      }
    },
    [curves, run.work]
  );

  const lastRound = run.history.at(-1);

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <GridworldCanvas
          spec={spec}
          values={run.V}
          valueScale={scale}
          policy={run.policy}
          showNumbers
          glow={glow}
          highlight={flashing ? { cells: run.changed, color: INK.agent } : undefined}
          height={320}
          onCellDown={(s) => {
            const c = spec.cells[s];
            if (c !== 'floor' && c !== 'start') return;
            setEdits((e) => ({ ...e, [s]: ((e[s] ?? initialPolicy[s]) + 1) % 4 }));
            setPlaying(false);
          }}
          overlay={overlay}
        />
        <canvas ref={chartRef} className="block w-full border-t md:border-l md:border-t-0" style={{ height: 320 }} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={stable}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              holdRef.current = 0;
              advance();
              setTick((t) => t + 1);
            }}
            disabled={stable}
          >
            {run.phase === 'improve' ? 'Improve' : 'Step one sweep'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              holdRef.current = 0;
              while (runRef.current.phase === 'evaluate') advance();
              setTick((t) => t + 1);
            }}
            disabled={run.phase !== 'evaluate'}
          >
            Finish evaluation
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={run.round} label="round" />
          <DemoStat value={run.phase === 'evaluate' ? run.evalSweeps : (lastRound?.evalSweeps ?? 0)} label="evaluation sweeps this round" />
          <DemoStat value={lastRound ? lastRound.changed : '—'} label="arrows changed by the last improvement" />
          <DemoStat value={run.work} label="total sweeps of work" />
        </div>
        <DemoCallout tone={stable ? 'emerald' : undefined}>
          {stable
            ? `Policy stable after ${run.history.length} rounds and ${run.work} sweeps: no state can do better by switching, so this policy is optimal. Value iteration reached an optimal greedy policy after ${curves.vi.optimalAt ?? '—'} sweeps; modified policy iteration after ${curves.mpi.optimalAt ?? '—'}.`
            : run.phase === 'improve'
              ? 'The values have settled for this fixed policy. Now every state looks one step ahead and switches to its best action.'
              : run.round === 1 && run.evalSweeps === 0
                ? 'Press Play. First the values of the starting policy settle — sweep after sweep with the arrows held fixed — then every arrow is improved at once.'
                : `Evaluating round ${run.round}: the arrows are frozen while their values settle (residual ${run.residual.toExponential(1)}, stopping below 10⁻⁴).`}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">World</div>
            <OptionGroup
              aria-label="World"
              options={WORLDS.map(({ value, label: l }) => ({ value, label: l }))}
              value={world}
              onValueChange={(w) => {
                setWorld(w);
                setEdits({});
                setPlaying(false);
              }}
            />
            <div className="text-xs text-muted-foreground">Starting policy (click a cell to turn its arrow)</div>
            <div className="flex flex-wrap items-center gap-2">
              <OptionGroup
                aria-label="Starting policy"
                options={[
                  { value: 'left', label: 'All left' },
                  { value: 'random', label: 'Random' },
                ]}
                value={init}
                onValueChange={(v) => {
                  setInit(v);
                  setEdits({});
                  setPlaying(false);
                }}
              />
              <ActionButton
                onClick={() => {
                  setInit('random');
                  setSeed((s) => s + 1);
                  setEdits({});
                  setPlaying(false);
                }}
              >
                New random policy
              </ActionButton>
            </div>
          </div>
          <div className="space-y-3">
            <LabeledSlider label="Speed (sweeps per second)" value={speed} min={5} max={150} step={5} onValueChange={setSpeed} />
            <div className="text-xs text-muted-foreground">
              γ = {gamma} · slip {spec.slip} · step reward {spec.stepReward} · evaluation stops when a sweep changes no value by more than 10⁻⁴
            </div>
          </div>
        </div>
        <DemoNote>
          Cells show Vπ for the current policy (emerald positive, rose negative); arrows are the policy. Changed arrows flash orange.
          On the chart, each curve is the error against V* as work accumulates — one unit per sweep, and one per improvement, which
          computes every action value — and a ring marks where that method’s policy first becomes optimal. The orange dot is this run.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
