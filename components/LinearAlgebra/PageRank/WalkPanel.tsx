'use client';

import React, { useMemo, useState } from 'react';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons } from '@/components/LinearAlgebra/shared/ui';
import { ActionButton, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { sampleNext } from '@/lib/linear-algebra/markov';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { STATE_INK, STATES, drawDiagram } from './weather';

/** Length of one simulated run. */
const WALK_DAYS = 3000;
const FIRST_SEED = 1913;

type Speed = 'slow' | 'fast';
/** Days per second. */
const RATE: Record<Speed, number> = { slow: 1.6, fast: 60 };

/** The x-axis grows in steps as the walk goes on. */
function axisEnd(k: number): number {
  for (const end of [30, 100, 300, 1000, 3000]) if (k <= end) return end;
  return WALK_DAYS;
}

function ticks(end: number): number[] {
  const step = end / 5;
  return [0, 1, 2, 3, 4, 5].map((i) => i * step);
}

/**
 * One day at a time: a single run of the chain, the weather hopping between the states at random
 * (seeded, so the first walk is the same on every load). The tanks show the fraction of days spent in
 * each state so far, and the chart shows those fractions approaching the steady state π.
 */
export function WalkPanel({ m, start, pi, highlight }: { m: Matrix; start: number; pi: Vec | null; highlight: number }) {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<Speed>('slow');

  const { states, counts } = useMemo(() => {
    const rng = seededRng(seed);
    const s: number[] = [start];
    for (let d = 1; d <= WALK_DAYS; d++) s.push(sampleNext(m, s[d - 1], rng));
    // counts[d][i]: days in state i among days 0 … d.
    const c: number[][] = [];
    const run = [0, 0, 0];
    for (const x of s) {
      run[x]++;
      c.push(run.slice());
    }
    return { states: s, counts: c };
  }, [m, start, seed]);

  const k = Math.min(WALK_DAYS, Math.floor(t));
  const f = k >= WALK_DAYS ? 0 : t - k;
  const freq = counts[k].map((c) => c / (k + 1));

  useAnimationLoop((dt) => {
    const next = t + dt * RATE[speed];
    if (next >= WALK_DAYS) {
      setRunning(false);
      setT(WALK_DAYS);
    } else setT(next);
  }, running);

  const hopping = speed === 'slow' && running && k < WALK_DAYS;
  const walker = hopping && f > 0.35 ? { from: states[k], to: states[k + 1], t: (f - 0.35) / 0.65 } : { from: states[k], to: states[k], t: 1 };

  const diagramRef = useCanvas(
    (ctx, w, h) => {
      drawDiagram(ctx, w, h, m, freq, null, walker, highlight);
      label(ctx, `day ${k}: ${STATES[states[k]].toLowerCase()}`, 10, 14, STATE_INK[states[k]]);
      label(ctx, 'tanks: fraction of days so far', 10, 32, INK.dim);
    },
    [m, freq, walker.from, walker.to, walker.t, highlight, k, states],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const end = axisEnd(k);
      const plot = makePlot(w, h, [0, end], [0, 1], { left: 44, right: 14, top: 12, bottom: 34 });
      drawAxes(ctx, plot, ticks(end), [0, 0.25, 0.5, 0.75, 1], { xLabel: 'day', fmtY: (v) => fmt(v, 2) });
      const stride = Math.max(1, Math.floor(k / 600));
      for (let i = 0; i < 3; i++) {
        if (pi) drawCurve(ctx, plot, [[0, pi[i]], [end, pi[i]]], STATE_INK[i], 1, [5, 5]);
        const pts: [number, number][] = [];
        for (let d = 0; d <= k; d += stride) pts.push([d, counts[d][i] / (d + 1)]);
        if (pts[pts.length - 1][0] !== k) pts.push([k, freq[i]]);
        drawCurve(ctx, plot, pts, STATE_INK[i], 2);
      }
    },
    [k, counts, pi, freq],
  );

  const gap = pi ? Math.max(...freq.map((x, i) => Math.abs(x - pi[i]))) : NaN;

  return (
    <>
      <div className="grid gap-0 lg:grid-cols-2">
        <canvas
          ref={diagramRef}
          className="h-[380px] w-full bg-[#0a0a1a]"
          aria-label="State diagram with a white dot hopping between sunny, cloudy and rainy, one day at a time; each tank is filled to the fraction of days spent there."
        />
        <canvas
          ref={chartRef}
          className="h-[260px] w-full bg-[#0a0a1a] lg:h-[380px]"
          aria-label="Chart of the fraction of days spent in each kind of weather so far, approaching the dashed steady state."
        />
      </div>
      <div className="space-y-3 border-b border-border/50 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => {
              if (!running && t >= WALK_DAYS) setT(0);
              setRunning(!running);
            }}
            onStep={() => setT((old) => (Math.floor(old) >= WALK_DAYS ? 0 : Math.floor(old) + 1))}
            onReset={() => {
              setRunning(false);
              setT(0);
            }}
          >
            <span className="mr-1 font-mono text-sm tabular-nums text-slate-300">day {k}</span>
          </SimButtons>
          <OptionGroup<Speed>
            aria-label="Playback speed"
            options={[
              { value: 'slow', label: 'Watch each hop' },
              { value: 'fast', label: 'Fast: 60 days a second' },
            ]}
            value={speed}
            onValueChange={setSpeed}
          />
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              setT(0);
            }}
          >
            New random walk
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATES.map((s, i) => (
            <DemoStat key={s} label={`${s} days: ${counts[k][i]} of ${k + 1} (π = ${pi ? fmt(pi[i], 3) : '—'})`} value={fmt(freq[i], 3)} />
          ))}
          <DemoStat label="largest gap from π" value={pi ? fmt(gap, 3) : '—'} />
        </div>
        <Legend>
          {STATES.map((s, i) => (
            <Key key={s} colour={STATE_INK[i]}>
              fraction of days {s.toLowerCase()}
            </Key>
          ))}
          <Key colour={INK.muted} dashed>
            steady state π
          </Key>
        </Legend>
      </div>
    </>
  );
}
