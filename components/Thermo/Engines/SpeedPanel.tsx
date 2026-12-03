'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { errorPoint, fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  ENGINE_DISCS,
  ENGINE_RADIUS,
  advanceRunner,
  carnotEfficiency,
  createParticleEngine,
  createRunner,
  measureCycles,
  planCycle,
  planPeriod,
  type Measured,
  type Runner,
} from '@/lib/thermo/cycles';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { useRedraw } from './shared';

/**
 * The particle engine run at several piston speeds, for the same simulated
 * time at each: efficiency and power against speed, measured as it goes.
 */

const SPEEDS = [0.04, 0.06, 0.09, 0.13, 0.18, 0.25, 0.35];
/** Simulated time spent at each speed, after one cycle thrown away. */
const TIME = 160;

interface Job {
  kind: 'carnot' | 'stirling';
  hot: number;
  runners: { speed: number; period: number; runner: Runner; target: number }[];
  at: number;
}

function newJob(kind: 'carnot' | 'stirling', hot: number): Job {
  return {
    kind,
    hot,
    at: 0,
    runners: SPEEDS.map((speed, i) => {
      const plan = planCycle(kind, { n: ENGINE_DISCS, radius: ENGINE_RADIUS, hot, cold: 1, speed });
      const engine = createParticleEngine({ hot, cold: 1, width: plan.width, temperature: plan.temperature, seed: 40 + i });
      const period = planPeriod(plan.strokes);
      return { speed, period, runner: createRunner(engine, plan.strokes), target: 1 + Math.max(3, Math.round(TIME / period)) };
    }),
  };
}

export function SpeedPanel() {
  const [kind, setKind] = useState<'carnot' | 'stirling'>('carnot');
  const [hot, setHot] = useState(2);
  const [running, setRunning] = useState(false);
  const [tick, redraw] = useRedraw();
  const job = useRef<Job | null>(null);

  useChunkedLoop(
    (budget) => {
      const j = job.current;
      if (!j) return false;
      const t0 = performance.now();
      while (j.at < j.runners.length && performance.now() - t0 < budget) {
        const item = j.runners[j.at];
        advanceRunner(item.runner, 0.1);
        if (item.runner.records.length >= item.target) j.at++;
      }
      redraw();
      return j.at < j.runners.length;
    },
    running,
    { budgetMs: 10, onDone: () => setRunning(false) },
  );

  const clear = () => {
    job.current = null;
    setRunning(false);
    redraw();
  };
  const start = () => {
    job.current = newJob(kind, hot);
    setRunning(true);
  };

  const plan = planCycle(kind, { n: ENGINE_DISCS, radius: ENGINE_RADIUS, hot, cold: 1, speed: 0.1 });
  const limit = plan.work / plan.heatHot;
  const j = job.current;
  const points: { speed: number; period: number; m: Measured }[] = j
    ? j.runners
        .map(({ speed, period, runner }) => ({ speed, period, m: measureCycles(runner.records.slice(1)) }))
        .filter((p) => p.m.cycles >= 2)
    : [];
  const progress = j ? j.runners.reduce((s, r) => s + Math.min(r.runner.records.length / r.target, 1), 0) / j.runners.length : 0;
  const n = ENGINE_DISCS;
  const power = (p: { period: number; m: Measured }) => p.m.work / n / p.period;
  const best = points.length > 0 ? points.reduce((a, b) => (power(b) > power(a) ? b : a)) : null;

  const etaRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(0.35, 1.2 * carnotEfficiency(hot, 1));
      const plot = makePlot(width, height, [0, 0.38], [-0.2, top], { left: 48, right: 12, top: 16, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.1, 0.2, 0.3], niceTicks(-0.2, top, 5), {
        xLabel: 'piston speed ÷ thermal speed',
        yLabel: 'efficiency',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[0, 0], [0.38, 0]], INK.axis, 1);
      drawCurve(ctx, plot, [[0, limit], [0.38, limit]], INK.exact, 1.75, [6, 4]);
      label(ctx, 'slow limit', plot.x(0.37), plot.y(limit) - 10, INK.exact, 'right');
      if (points.length === 0) label(ctx, 'press Measure', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
      for (const p of points) {
        const { efficiency: e, error } = p.m;
        errorPoint(ctx, plot, p.speed, p.m.heatIn > 0 ? e : NaN, e - error, e + error, INK.measured, 3.5);
      }
    },
    [tick, kind, hot],
  );
  const powerRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(0.04, ...points.map((p) => 1.25 * power(p)));
      const plot = makePlot(width, height, [0, 0.38], [-0.5 * top, top], { left: 62, right: 12, top: 16, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.1, 0.2, 0.3], niceTicks(-0.5 * top, top, 5), {
        xLabel: 'piston speed ÷ thermal speed',
        yLabel: 'power per disc',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 2),
      });
      drawCurve(ctx, plot, [[0, 0], [0.38, 0]], INK.axis, 1);
      for (const p of points) {
        const e = (p.m.error * p.m.heatIn) / n / p.period;
        errorPoint(ctx, plot, p.speed, power(p), power(p) - e, power(p) + e, INK.work, 3.5);
      }
    },
    [tick, kind, hot],
  );

  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={etaRef} className="h-[250px] w-full" role="img" aria-label="Measured efficiency of the particle engine against piston speed, with its slow limit" />
        <canvas ref={powerRef} className="h-[250px] w-full" role="img" aria-label="Measured power of the particle engine against piston speed" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={running ? () => setRunning(false) : j && progress < 1 ? () => setRunning(true) : start} primary>
            {running ? 'Pause' : j && progress < 1 ? 'Continue' : j ? 'Measure again' : 'Measure'}
          </ActionButton>
          <ActionButton onClick={clear} disabled={!j}>
            Clear
          </ActionButton>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{j ? `${Math.round(100 * progress)}% done` : ''}</span>
        </div>
        <OptionGroup
          options={[
            { value: 'carnot' as const, label: 'Carnot’s four strokes' },
            { value: 'stirling' as const, label: 'Stirling-like loop' },
          ]}
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            clear();
          }}
          aria-label="Which cycle"
        />
        <LabeledSlider
          label="Hot temperature (cold is 1)"
          value={hot}
          displayValue={fixed(hot, 2)}
          min={1.4}
          max={2.4}
          step={0.1}
          tone="rose"
          onValueChange={(v) => {
            setHot(v);
            clear();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fixed(limit, 3)} label="efficiency in the slow limit" tone="teal" />
          <DemoStat value={points.length > 0 ? fixed(points[0].m.efficiency, 2) : '—'} label={`measured at the slowest speed, ${fixed(SPEEDS[0], 2)}`} />
          <DemoStat
            value={best && power(best) > 0 ? fixed(best.speed, 2) : '—'}
            label="speed of greatest power so far"
            tone="amber"
          />
        </div>
        <DemoCallout>
          Going slowly is efficient but feeble: the work per cycle is nearly all there, and the cycle takes for ever. Going fast
          gives many poor cycles. Power is greatest somewhere between, at an efficiency well below the limit.
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            slow limit
          </Key>
          <Key colour={INK.measured}>measured efficiency</Key>
          <Key colour={INK.work}>measured power</Key>
        </Legend>
        <DemoNote>
          {ENGINE_DISCS} discs at each speed, for about {TIME} time units (a disc crosses the cylinder’s height in about one) or three
          cycles, whichever is longer, after one cycle thrown away. Bars are one standard error, from the scatter between cycles.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
