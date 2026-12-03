'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { ABLATION_DEFAULTS, ABLATION_VARIANTS, DQNAgent, type AblationVariant, type DQNOptions } from '@/lib/rl/dqn';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useCanvas, useTrainingLoop, type Plot } from '../shared/canvas';
import { observeVisibility, withAlpha } from '../PolicyGradient/helpers';

/**
 * The ablation: four DQN variants (with and without replay, with and without
 * a target network), several seeds each, trained side by side in interleaved
 * slices. Plots catch rate and the network’s mean max-Q prediction against
 * the true optimal value.
 */

type Task = 'endless' | 'single';
type VariantId = AblationVariant['id'];

const COLOURS: Record<VariantId, string> = { full: SERIES[0], noReplay: SERIES[1], noTarget: SERIES[2], neither: SERIES[3] };
const TONES: Record<VariantId, AccentColor> = { full: 'cyan', noReplay: 'violet', noTarget: 'amber', neither: 'fuchsia' };
const RECORD_EVERY = 500;
const CHUNK = 50;
const H_PLOT = 250;
const SYNCS = [20, 200, 2000] as const;
const BUFFERS = [500, 5000, 20000] as const;
const SEED_COUNTS = [1, 3, 5] as const;

interface Run {
  variant: VariantId;
  agent: DQNAgent;
  catchRate: number[];
  maxQ: number[];
}

interface Settings {
  task: Task;
  targetSync: number;
  bufferSize: number;
  seeds: number;
}

function taskOptions(task: Task): DQNOptions {
  return task === 'endless' ? ABLATION_DEFAULTS.agent : { continuing: false, gamma: 0.95 };
}

function buildRuns(s: Settings): Run[] {
  const runs: Run[] = [];
  for (let seed = 1; seed <= s.seeds; seed++) {
    for (const v of ABLATION_VARIANTS) {
      runs.push({
        variant: v.id,
        agent: new DQNAgent({ ...taskOptions(s.task), targetSync: s.targetSync, bufferSize: s.bufferSize, ...v.options, seed }),
        catchRate: [],
        maxQ: [],
      });
    }
  }
  return runs;
}

/** Mean, min and max across runs of a variant at each recorded point. */
function bands(runs: Run[], pick: (r: Run) => number[]): { mean: number[]; lo: number[]; hi: number[] } {
  const len = Math.min(...runs.map((r) => pick(r).length));
  const mean: number[] = [];
  const lo: number[] = [];
  const hi: number[] = [];
  for (let i = 0; i < len; i++) {
    const vals = runs.map((r) => pick(r)[i]);
    mean.push(vals.reduce((a, b) => a + b, 0) / vals.length);
    lo.push(Math.min(...vals));
    hi.push(Math.max(...vals));
  }
  return { mean, lo, hi };
}

function fillBand(ctx: CanvasRenderingContext2D, plot: Plot, lo: number[], hi: number[], colour: string, clip: [number, number]) {
  if (lo.length < 2) return;
  const c = (v: number) => Math.max(clip[0], Math.min(clip[1], v));
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.fillStyle = withAlpha(colour, 0.16);
  ctx.beginPath();
  lo.forEach((v, i) => {
    const x = plot.x((i + 1) * RECORD_EVERY);
    if (i === 0) ctx.moveTo(x, plot.y(c(v)));
    else ctx.lineTo(x, plot.y(c(v)));
  });
  for (let i = hi.length - 1; i >= 0; i--) ctx.lineTo(plot.x((i + 1) * RECORD_EVERY), plot.y(c(hi[i])));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function StabilityTricks() {
  const [settings, setSettings] = useState<Settings>({
    task: 'endless',
    targetSync: ABLATION_DEFAULTS.agent.targetSync,
    bufferSize: ABLATION_DEFAULTS.agent.bufferSize,
    seeds: ABLATION_DEFAULTS.seeds,
  });
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState<Record<VariantId, boolean>>({ full: true, noReplay: true, noTarget: true, neither: true });
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const runsRef = useRef<Run[]>(null as unknown as Run[]);
  if (!runsRef.current) runsRef.current = buildRuns(settings);
  const cursor = useRef(0);
  const lastPush = useRef(0);
  const steps = ABLATION_DEFAULTS.steps;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const rebuild = useCallback((s: Settings) => {
    runsRef.current = buildRuns(s);
    cursor.current = 0;
    setTick((t) => t + 1);
  }, []);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    rebuild(next);
  };

  // Round-robin: every run advances by CHUNK steps in turn, so all curves grow together.
  useTrainingLoop(
    (budget) => {
      const runs = runsRef.current;
      const t0 = performance.now();
      let unfinished = runs.some((r) => r.agent.steps < steps);
      while (unfinished && performance.now() - t0 < budget) {
        const r = runs[cursor.current % runs.length];
        cursor.current++;
        if (r.agent.steps >= steps) {
          unfinished = runs.some((x) => x.agent.steps < steps);
          continue;
        }
        for (let i = 0; i < CHUNK; i++) r.agent.step();
        if (r.agent.steps % RECORD_EVERY === 0) {
          r.catchRate.push(r.agent.recentCatchRate(100));
          r.maxQ.push(r.agent.meanMaxQ());
        }
      }
      const now = performance.now();
      if (now - lastPush.current > 200 || !unfinished) {
        lastPush.current = now;
        setTick((t) => t + 1);
      }
      return unfinished;
    },
    running && visible,
    { onDone: () => setRunning(false) }
  );

  const runs = runsRef.current;
  const truth = runs[0].agent.trueMeanMaxQ();
  const gamma = runs[0].agent.opts.gamma;
  const ceiling = settings.task === 'endless' ? 1 / (1 - Math.pow(gamma, 9)) : 1;
  const progress = runs.reduce((s, r) => s + r.agent.steps, 0) / (runs.length * steps);
  const byVariant = (id: VariantId) => runs.filter((r) => r.variant === id);

  const xTicks = [0, 5000, 10000, 15000, 20000];
  const fmtX = (v: number) => (v ? `${v / 1000}k` : '0');

  const catchRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, steps], [0, 1], { left: 46, right: 12, top: 26, bottom: 36 });
      drawAxes(ctx, plot, xTicks, [0, 0.25, 0.5, 0.75, 1], { xLabel: 'environment steps', yLabel: 'catch rate', fmtX, fmtY: (v) => `${Math.round(v * 100)}%` });
      label(ctx, 'catch rate (last 100 balls)', plot.left, 12, INK.dim);
      for (const v of ABLATION_VARIANTS) {
        if (!shown[v.id]) continue;
        const b = bands(byVariant(v.id), (r) => r.catchRate);
        fillBand(ctx, plot, b.lo, b.hi, COLOURS[v.id], [0, 1]);
        drawCurve(ctx, plot, b.mean.map((m, i) => [(i + 1) * RECORD_EVERY, m] as [number, number]), COLOURS[v.id], 2.2);
      }
      if (progress === 0) label(ctx, 'Press Run', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center', '14px ui-sans-serif, system-ui, sans-serif');
    },
    [tick, shown]
  );

  const qRef = useCanvas(
    (ctx, width, height) => {
      let top = ceiling * 1.3;
      for (const r of runs) for (const q of r.maxQ) if (shown[r.variant]) top = Math.max(top, q * 1.08);
      top = Math.min(top, ceiling * 5);
      const bottom = settings.task === 'endless' ? -0.2 * ceiling : -1.1;
      const plot = makePlot(width, height, [0, steps], [bottom, top], { left: 46, right: 12, top: 26, bottom: 36 });
      const yt: number[] = [];
      const stepY = top > 40 ? 10 : top > 16 ? 5 : top > 6 ? 2 : 0.5;
      for (let v = Math.ceil(bottom / stepY) * stepY; v <= top; v += stepY) yt.push(Number(v.toFixed(3)));
      drawAxes(ctx, plot, xTicks, yt, { xLabel: 'environment steps', yLabel: 'mean max-Q', fmtX, fmtY: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)) });
      label(ctx, 'network’s mean maxₐ Q(s, a) on 64 fixed frames', plot.left, 12, INK.dim);
      // Impossible region: above the most any state can be worth.
      ctx.fillStyle = 'rgba(251, 113, 133, 0.07)';
      ctx.fillRect(plot.left, plot.top, plot.width, Math.max(0, plot.y(ceiling) - plot.top));
      drawCurve(ctx, plot, [[0, ceiling], [steps, ceiling]], INK.penalty, 1.2, [3, 3]);
      label(ctx, `no state is worth more than ${ceiling.toFixed(ceiling > 2 ? 1 : 0)}`, plot.left + plot.width - 4, plot.y(ceiling) - 9, INK.penalty, 'right');
      drawCurve(ctx, plot, [[0, truth], [steps, truth]], INK.truth, 1.4, [6, 4]);
      label(ctx, `true value ${truth.toFixed(2)}`, plot.left + plot.width - 4, plot.y(truth) + 11, INK.truth, 'right');
      for (const v of ABLATION_VARIANTS) {
        if (!shown[v.id]) continue;
        const b = bands(byVariant(v.id), (r) => r.maxQ);
        fillBand(ctx, plot, b.lo, b.hi, COLOURS[v.id], [bottom, top]);
        drawCurve(ctx, plot, b.mean.map((m, i) => [(i + 1) * RECORD_EVERY, m] as [number, number]), COLOURS[v.id], 2.2);
      }
    },
    [tick, shown, truth, ceiling]
  );

  const summary = ABLATION_VARIANTS.map((v) => {
    const rs = byVariant(v.id);
    const last = (xs: number[]) => (xs.length ? xs[xs.length - 1] : NaN);
    const meanOf = (f: (r: Run) => number) => rs.reduce((s, r) => s + f(r), 0) / rs.length;
    const catchNow = meanOf((r) => last(r.catchRate));
    const qNow = meanOf((r) => last(r.maxQ));
    const qPeak = Math.max(...rs.map((r) => (r.maxQ.length ? Math.max(...r.maxQ) : -Infinity)));
    // Catch rate averaged over the whole run so far: a measure of learning speed and stability.
    const catchAvg = meanOf((r) => (r.catchRate.length ? r.catchRate.reduce((a, b) => a + b, 0) / r.catchRate.length : NaN));
    return { v, catchNow, qNow, qPeak, catchAvg };
  });
  const done = progress >= 1;
  const s = (id: VariantId) => summary.find((x) => x.v.id === id)!;

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid lg:grid-cols-2">
        <canvas ref={catchRef} className="block w-full" style={{ height: H_PLOT }} aria-label="Catch rate against training steps for the four DQN variants, mean and range over seeds" />
        <canvas
          ref={qRef}
          className="block w-full border-t lg:border-l lg:border-t-0"
          style={{ height: H_PLOT }}
          aria-label="The network's mean max-Q prediction against training steps for the four variants, with the true value and the largest possible value marked"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={done}>
            {running ? 'Pause' : progress > 0 ? (done ? 'Finished' : 'Resume') : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              rebuild(settings);
              setRunning(true);
            }}
          >
            Rerun
          </ActionButton>
          <span className="text-xs text-muted-foreground">{Math.round(progress * 100)}% of {(runs.length * steps).toLocaleString('en-US')} steps</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ABLATION_VARIANTS.map((v) => (
            <ToggleButton key={v.id} pressed={shown[v.id]} onPressedChange={(p) => setShown((sh) => ({ ...sh, [v.id]: p }))} tone={TONES[v.id]}>
              {v.name}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Task:</span>
            <OptionGroup<Task>
              aria-label="Task"
              value={settings.task}
              onValueChange={(task) => update({ task })}
              options={[
                { value: 'endless', label: 'Endless balls, γ = 0.99' },
                { value: 'single', label: 'One ball, γ = 0.95' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Target sync every:</span>
            <OptionGroup<number>
              aria-label="Target network sync period (updates)"
              value={settings.targetSync}
              onValueChange={(targetSync) => update({ targetSync })}
              options={SYNCS.map((v) => ({ value: v, label: v.toLocaleString('en-US') }))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Buffer:</span>
            <OptionGroup<number>
              aria-label="Replay buffer size"
              value={settings.bufferSize}
              onValueChange={(bufferSize) => update({ bufferSize })}
              options={BUFFERS.map((v) => ({ value: v, label: v.toLocaleString('en-US') }))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Seeds:</span>
            <OptionGroup<number>
              aria-label="Seeds per variant"
              value={settings.seeds}
              onValueChange={(seeds) => update({ seeds })}
              options={SEED_COUNTS.map((v) => ({ value: v, label: String(v) }))}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map(({ v, catchAvg, qNow }) => (
            <DemoStat
              key={v.id}
              tone={TONES[v.id]}
              alarming={Number.isFinite(qNow) && qNow > ceiling}
              value={Number.isFinite(catchAvg) ? `${Math.round(catchAvg * 100)}% · ${qNow.toFixed(1)}` : '—'}
              label={`${v.name}: average catch rate so far · max-Q now`}
            />
          ))}
        </div>
        <DemoCallout>
          {progress === 0 ? (
            <>
              Press Run to train {runs.length} networks at once — each of the four variants from {settings.seeds} different
              seed{settings.seeds > 1 ? 's' : ''}. Lines are the mean over seeds; shaded bands span the best and worst seed.
            </>
          ) : settings.task === 'single' ? (
            <>
              With one ball per episode, every value is built from at most nine steps of the network’s own predictions, and
              the target network makes little difference here: both variants with replay learn quickly. Without replay,
              learning is slower and lurches as the network chases whatever the last few balls did. Switch to Endless
              balls to see the target network earn its keep.
            </>
          ) : (
            <>
              {done ? 'Finished. ' : ''}Without replay (purple, pink) the catch rate climbs slowly and lurches: consecutive
              frames are nearly identical, so each update overfits the current ball. Without a target network (amber), the
              catch rate is fine but the value estimates
              {Number.isFinite(s('noTarget').qPeak) ? ` peaked at ${s('noTarget').qPeak.toFixed(1)}` : ' run away'} —
              above the {ceiling.toFixed(1)} that perfect play could ever be worth — because every update raises the very
              targets it is chasing. Full DQN (blue) climbs towards the true value from below.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each network is the Learning to Catch DQN (100 → 64 → 3) trained for {steps.toLocaleString('en-US')} steps. In
          Endless balls, a new ball appears as soon as one lands and the agent bootstraps across balls with γ = 0.99, so a
          state is worth up to 1/(1 − γ⁹) ≈ 11.6 rather than 1. “No replay” learns from each transition once, as it happens;
          “no target network” computes r + γ maxₐ′ Q(s′, a′) with the network being trained. The true value line is the exact
          optimum on the same 64 frames, by value iteration. Blue full DQN, purple no replay, amber no target network, pink
          neither.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
