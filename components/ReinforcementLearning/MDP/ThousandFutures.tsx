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
import { buildGridMDP, cellXY, parseGrid, withCell } from '@/lib/rl/gridworld';
import { greedyPolicy, policyEvaluation, uniformPolicy, valueIteration, type Policy } from '@/lib/rl/mdp';
import { mulberry32 } from '@/lib/rl/random';
import {
  RunningStats,
  addToHistogram,
  createSwarm,
  makeHistogram,
  runSwarmFor,
  swarmTick,
  type FinishedFuture,
  type Histogram,
  type Swarm,
} from '@/lib/rl/returns';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useTrainingLoop } from '../shared/canvas';
import { GridworldCanvas } from '../shared/GridworldCanvas';
import { FUTURES_GRID, FUTURES_SETTINGS } from './worlds';

/**
 * A Thousand Futures: a value is an average over futures. Launch a swarm of
 * agents from one cell under a chosen policy; each finished future drops its
 * discounted return into a histogram, and the running mean closes in on the
 * exact Vπ(start) from policy evaluation, with an error band shrinking like
 * 1/√N.
 */

type PolicyKind = 'uniform' | 'optimal' | 'yours';
type ClickMode = 'start' | 'arrow';

const POLICY_OPTIONS: { value: PolicyKind; label: string }[] = [
  { value: 'uniform', label: 'Uniform random' },
  { value: 'optimal', label: 'Optimal' },
  { value: 'yours', label: 'Your policy' },
];

const CLICK_OPTIONS: { value: ClickMode; label: string }[] = [
  { value: 'start', label: 'Move the start' },
  { value: 'arrow', label: 'Turn an arrow' },
];

const GAMMA = FUTURES_SETTINGS.gamma;
const MAX_STEPS = 200;
const BINS = 50;
const H_LO = -1;
const H_HI = 1;
const FAST_BATCH = 10_000;
const GOAL = INK.reward;
const PIT = INK.penalty;
const TRUNC = 'rgba(148, 163, 184, 0.7)';
const ALL_FOUR = [0, 1, 2, 3];

interface Tally {
  goal: Histogram;
  pit: Histogram;
  trunc: Histogram;
  stats: RunningStats;
  /** (n, running mean, standard error) samples for the convergence chart. */
  history: [number, number, number][];
}

function freshTally(): Tally {
  return {
    goal: makeHistogram(H_LO, H_HI, BINS),
    pit: makeHistogram(H_LO, H_HI, BINS),
    trunc: makeHistogram(H_LO, H_HI, BINS),
    stats: new RunningStats(),
    history: [],
  };
}

function signed(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return '—';
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(digits);
}

export function ThousandFutures() {
  const baseSpec = useMemo(() => parseGrid(FUTURES_GRID, FUTURES_SETTINGS), []);
  const [start, setStart] = useState(() => baseSpec.cells.indexOf('start'));
  const spec = useMemo(() => withCell(baseSpec, start, 'start'), [baseSpec, start]);
  const mdp = useMemo(() => buildGridMDP(spec), [spec]);

  const [kind, setKind] = useState<PolicyKind>('optimal');
  const [yours, setYours] = useState<number[]>(() => new Array(baseSpec.cells.length).fill(1));
  const [clickMode, setClickMode] = useState<ClickMode>('start');
  const [nAgents, setNAgents] = useState(1000);
  const [speed, setSpeed] = useState(8);
  const [showHeat, setShowHeat] = useState(false);
  const [running, setRunning] = useState(false);
  const [fastRunning, setFastRunning] = useState(false);
  const [, setFrame] = useState(0);

  const optimal = useMemo(() => {
    const vi = valueIteration(mdp, GAMMA);
    return greedyPolicy(mdp, vi.V, GAMMA);
  }, [mdp]);
  const policy: Policy = useMemo(
    () => (kind === 'uniform' ? uniformPolicy(mdp) : kind === 'optimal' ? optimal : yours),
    [kind, mdp, optimal, yours]
  );
  const exactV = useMemo(() => policyEvaluation(mdp, policy, GAMMA, { tol: 1e-10 }).V, [mdp, policy]);
  const exact = exactV[start];

  const tallyRef = useRef<Tally>(freshTally());
  const swarmRef = useRef<Swarm | null>(null);
  const fastRef = useRef<{ swarm: Swarm; processed: number } | null>(null);
  const jitterRef = useRef<Float32Array>(new Float32Array(0));
  const phaseRef = useRef(0);
  const seedRef = useRef(1);

  const record = useCallback(
    (done: readonly FinishedFuture[]) => {
      const T = tallyRef.current;
      for (const f of done) {
        const c = spec.cells[f.final];
        addToHistogram(!f.terminated ? T.trunc : c === 'goal' ? T.goal : T.pit, f.ret);
        T.stats.push(f.ret);
        const n = T.stats.n;
        const last = T.history.length ? T.history[T.history.length - 1][0] : 0;
        if (n >= 2 && (n < 60 || n >= last * 1.02)) T.history.push([n, T.stats.mean, T.stats.stderr]);
      }
    },
    [spec]
  );

  const reset = useCallback(() => {
    setRunning(false);
    setFastRunning(false);
    swarmRef.current = null;
    fastRef.current = null;
    tallyRef.current = freshTally();
    phaseRef.current = 0;
    seedRef.current = 1;
    setFrame((f) => f + 1);
  }, []);

  // Changing the start or the policy invalidates everything collected so far.
  useEffect(() => reset(), [policy, mdp, reset]);

  const launch = useCallback(() => {
    const seed = seedRef.current++;
    swarmRef.current = createSwarm(mdp, policy, GAMMA, nAgents, { seed: 7919 * seed, start, maxSteps: MAX_STEPS });
    const jr = mulberry32(31 * seed + 5);
    const j = new Float32Array(2 * nAgents);
    for (let i = 0; i < j.length; i++) j[i] = (jr() - 0.5) * 0.56;
    jitterRef.current = j;
    phaseRef.current = 0;
  }, [mdp, policy, nAgents, start]);

  const tickOnce = useCallback(() => {
    const sw = swarmRef.current;
    if (!sw) return;
    record(swarmTick(sw));
  }, [record]);

  useAnimationLoop((dt) => {
    let sw = swarmRef.current;
    if (!sw || (sw.nActive === 0 && phaseRef.current >= 1)) {
      launch();
      sw = swarmRef.current!;
      tickOnce();
    }
    phaseRef.current += dt * speed;
    while (phaseRef.current >= 1 && sw.nActive > 0) {
      phaseRef.current -= 1;
      tickOnce();
    }
    if (sw.nActive === 0 && phaseRef.current >= 1) {
      phaseRef.current = 1;
      setRunning(false);
    }
    setFrame((f) => f + 1);
  }, running);

  useTrainingLoop(
    (budget) => {
      if (!fastRef.current) {
        const seed = seedRef.current++;
        fastRef.current = {
          swarm: createSwarm(mdp, policy, GAMMA, FAST_BATCH, { seed: 7919 * seed, start, maxSteps: MAX_STEPS }),
          processed: 0,
        };
      }
      const F = fastRef.current;
      const more = runSwarmFor(F.swarm, budget);
      record(F.swarm.finished.slice(F.processed));
      F.processed = F.swarm.finished.length;
      setFrame((f) => f + 1);
      return more;
    },
    fastRunning,
    {
      budgetMs: 10,
      onDone: () => {
        fastRef.current = null;
        setFastRunning(false);
      },
    }
  );

  // Ghost positions, interpolated between the last two ticks.
  const sw = swarmRef.current;
  let ghosts: [number, number][] | undefined;
  if (sw) {
    const t = Math.min(1, Math.max(0, phaseRef.current));
    const e = t * t * (3 - 2 * t);
    const j = jitterRef.current;
    ghosts = [];
    for (let i = 0; i < sw.n; i++) {
      if (!sw.active[i] && !(sw.justDone[i] && t < 1)) continue;
      const [x0, y0] = cellXY(spec, sw.prev[i]);
      const [x1, y1] = cellXY(spec, sw.state[i]);
      ghosts.push([x0 + (x1 - x0) * e + j[2 * i], y0 + (y1 - y0) * e + j[2 * i + 1]]);
    }
  }

  const T = tallyRef.current;
  const n = T.stats.n;
  const mean = n ? T.stats.mean : NaN;
  const se = T.stats.stderr;

  // ---- histogram of returns
  const histRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [H_LO, H_HI], [0, 1], { left: 44, right: 14, top: 22, bottom: 34 });
      let peak = 1;
      for (let b = 0; b < BINS; b++) peak = Math.max(peak, T.goal.counts[b] + T.pit.counts[b] + T.trunc.counts[b]);
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], [0, 0.5, 1], {
        xLabel: 'discounted return G of one future',
        fmtX: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
        fmtY: (v) => (v === 0 ? '0' : String(Math.round(v * peak))),
      });
      const bw = plot.width / BINS;
      for (let b = 0; b < BINS; b++) {
        let y = 0;
        const x = plot.left + b * bw;
        for (const [hist, colour] of [
          [T.goal, GOAL],
          [T.pit, PIT],
          [T.trunc, TRUNC],
        ] as const) {
          const c = hist.counts[b];
          if (!c) continue;
          const y0 = plot.y(y / peak);
          const y1 = plot.y((y + c) / peak);
          ctx.fillStyle = colour;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(x + 0.5, y1, Math.max(1, bw - 1), y0 - y1);
          y += c;
        }
      }
      ctx.globalAlpha = 1;
      // exact value
      const xe = plot.x(exact);
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(xe, plot.top);
      ctx.lineTo(xe, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `exact Vπ = ${signed(exact)}`, xe + (exact > 0.4 ? -6 : 6), plot.top - 10, INK.truth, exact > 0.4 ? 'right' : 'left');
      // running mean ± 1.96 SE
      if (n > 0) {
        const xm = plot.x(mean);
        if (Number.isFinite(se)) {
          const a = plot.x(mean - 1.96 * se);
          const b = plot.x(mean + 1.96 * se);
          ctx.fillStyle = INK.agentSoft;
          ctx.fillRect(a, plot.top, Math.max(1, b - a), plot.height);
        }
        ctx.strokeStyle = INK.agent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xm, plot.top);
        ctx.lineTo(xm, plot.top + plot.height);
        ctx.stroke();
        label(ctx, `mean of ${n.toLocaleString('en-US')}`, xm + (mean > 0.4 ? -6 : 6), plot.top + 12, INK.agent, mean > 0.4 ? 'right' : 'left');
      } else {
        label(ctx, 'Press Play to launch the futures', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
      }
    },
    [n, exact, mean, se, T]
  );

  // ---- convergence of the running mean
  const convRef = useCanvas(
    (ctx, w, h) => {
      const maxN = Math.max(1000, n);
      const xMax = Math.ceil(Math.log10(maxN) * 2) / 2;
      const span = 0.5;
      const plot = makePlot(w, h, [0, xMax], [exact - span, exact + span], { left: 52, right: 14, top: 14, bottom: 34 });
      const ticks: number[] = [];
      for (let k = 0; k <= xMax; k++) ticks.push(k);
      drawAxes(ctx, plot, ticks, [exact - 0.4, exact - 0.2, exact, exact + 0.2, exact + 0.4], {
        xLabel: 'futures averaged, N (log scale)',
        fmtX: (v) => (10 ** v).toLocaleString('en-US'),
        fmtY: (v) => signed(v, 2),
      });
      // the 1/√N envelope implied by the spread of returns
      const sigma = T.stats.std;
      if (n > 10 && sigma > 0) {
        const up: [number, number][] = [];
        const dn: [number, number][] = [];
        for (let x = 0.3; x <= xMax + 1e-9; x += 0.05) {
          const half = (1.96 * sigma) / Math.sqrt(10 ** x);
          up.push([x, exact + half]);
          dn.push([x, exact - half]);
        }
        drawCurve(ctx, plot, up, INK.muted, 1, [2, 4]);
        drawCurve(ctx, plot, dn, INK.muted, 1, [2, 4]);
      }
      drawCurve(ctx, plot, [[0, exact], [xMax, exact]], INK.truth, 1.5, [6, 4]);
      const H = T.history;
      if (H.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.beginPath();
        H.forEach(([k, m, s], i) => {
          const px = plot.x(Math.log10(k));
          const py = plot.y(m + 1.96 * (Number.isFinite(s) ? s : 0));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        for (let i = H.length - 1; i >= 0; i--) {
          const [k, m, s] = H[i];
          ctx.lineTo(plot.x(Math.log10(k)), plot.y(m - 1.96 * (Number.isFinite(s) ? s : 0)));
        }
        ctx.closePath();
        ctx.fillStyle = INK.agentSoft;
        ctx.fill();
        ctx.restore();
        drawCurve(
          ctx,
          plot,
          H.map(([k, m]) => [Math.log10(k), m]),
          INK.agent,
          2
        );
      }
      label(ctx, 'running mean ± 1.96 SE', plot.left + 8, plot.top + 10, INK.agent);
      label(ctx, 'exact Vπ(start)', plot.left + plot.width - 6, plot.y(exact) - 10, INK.truth, 'right');
    },
    [n, exact, T]
  );

  const onCell = (s: number) => {
    const c = spec.cells[s];
    if (c !== 'floor' && c !== 'start') return;
    if (clickMode === 'start') {
      if (s !== start) setStart(s);
      return;
    }
    setYours((p) => {
      const next = [...p];
      next[s] = (next[s] + 1) % 4;
      return next;
    });
    if (kind !== 'yours') setKind('yours');
  };

  const drawnPolicy = kind === 'uniform' ? mdp.outcomes.map(() => ALL_FOUR) : (policy as number[]);
  const walking = sw ? sw.nActive : 0;
  const [sx, sy] = cellXY(spec, start);

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] md:grid-cols-2">
        <GridworldCanvas
          spec={spec}
          height={300}
          values={showHeat ? exactV : undefined}
          valueScale={1}
          showNumbers={showHeat}
          policy={drawnPolicy}
          ghosts={ghosts}
          deps={[phaseRef.current, walking]}
          onCellDown={onCell}
        />
        <canvas ref={histRef} className="block w-full" style={{ height: 300 }} role="img" aria-label="Histogram of discounted returns" />
        <canvas ref={convRef} className="block w-full md:col-span-2" style={{ height: 170 }} role="img" aria-label="Running mean converging to the exact value" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={n.toLocaleString('en-US')} label="futures finished" />
          <DemoStat value={walking.toLocaleString('en-US')} label="still walking" />
          <DemoStat value={signed(mean)} label="mean return" />
          <DemoStat value={signed(exact)} label={`exact Vπ at (${sx}, ${sy})`} />
          <DemoStat
            value={n ? `${signed(mean - exact)}` : '—'}
            label={n > 1 ? `error (± ${(1.96 * se).toFixed(3)} at 95%)` : 'error'}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={fastRunning}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              if (!swarmRef.current || swarmRef.current.nActive === 0) {
                launch();
              }
              tickOnce();
              phaseRef.current = 1;
              setFrame((f) => f + 1);
            }}
            disabled={fastRunning}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => setFastRunning(true)} disabled={fastRunning || running}>
            +10,000 futures (fast)
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
          <ToggleButton pressed={showHeat} onPressedChange={setShowHeat}>
            Exact Vπ heatmap
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Policy:</span>
          <OptionGroup options={POLICY_OPTIONS} value={kind} onValueChange={setKind} aria-label="Policy" />
          <span className="text-xs text-muted-foreground">Click a cell to:</span>
          <OptionGroup options={CLICK_OPTIONS} value={clickMode} onValueChange={setClickMode} aria-label="Click action" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Futures per launch, N"
            value={nAgents}
            min={100}
            max={2000}
            step={100}
            onValueChange={setNAgents}
          />
          <LabeledSlider
            label="Speed (steps per second)"
            value={speed}
            min={1}
            max={60}
            step={1}
            onValueChange={setSpeed}
          />
        </div>
        {n > 0 && (
          <DemoCallout>
            {(() => {
              const goals = T.goal.total;
              const pits = T.pit.total;
              const trunc = T.trunc.total;
              return (
                <>
                  Of {n.toLocaleString('en-US')} futures, {goals.toLocaleString('en-US')} reached the goal,{' '}
                  {pits.toLocaleString('en-US')} fell in a pit
                  {trunc ? ` and ${trunc.toLocaleString('en-US')} were still wandering after ${MAX_STEPS} steps` : ''}. No
                  single future earns the value {signed(exact)}; it is the average the swarm closes in on, and the 95%
                  band is ± {(1.96 * se).toFixed(3)} — quadruple the futures to halve it.
                </>
              );
            })()}
          </DemoCallout>
        )}
        <DemoNote>
          Each orange dot is one future (the agent at the start, replayed with different luck); the slip is 0.2, the
          goal pays +1, pits −1, other steps 0, and γ = 0.95, so reaching the goal in t steps is worth 0.95ᵗ. The
          histogram stacks goal futures (emerald), pit futures (rose) and futures cut off at {MAX_STEPS} steps (grey).
          The dashed line is Vπ(start) computed exactly by policy evaluation; the faint dotted curves in the lower chart
          are ± 1.96 σ/√N around it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
