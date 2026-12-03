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
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { chernoffBoundLog10, countMajorityErrors, majorityErrorLog10, runsForError } from '@/lib/pnp/randomized';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Derandomise } from './Derandomise';
import { fromLog10, grouped, probability } from './shared';

/**
 * Part 1, amplification: the error of a majority vote over k runs of a
 * randomised algorithm, exactly, by simulation, and against the Chernoff
 * bound. Part 2 (Derandomise) replaces the coins by the outputs of a small
 * generator and tries every seed.
 */

const VOTES = 10_000;
const TARGET = -30;
const FLOOR = -32;
/** Simulated points are drawn where about 20 or more wrong votes are expected. */
const VISIBLE = -2.7;

const odd = (value: number) => (Math.round(value) % 2 === 0 ? Math.round(value) + 1 : Math.round(value));

function marksFor(p: number): number[] {
  const last = Math.max(1, runsForError(p, VISIBLE) - 2);
  const marks = new Set<number>([1]);
  for (let i = 1; i <= 7; i++) marks.add(Math.min(last, odd(last ** (i / 7))));
  return [...marks].sort((a, b) => a - b);
}

interface Simulation {
  p: number;
  marks: number[];
  at: number;
  done: number[];
  wrong: number[];
  rng: () => number;
}

function newSimulation(p: number, seed: number): Simulation {
  const marks = marksFor(p);
  return { p, marks, at: 0, done: marks.map(() => 0), wrong: marks.map(() => 0), rng: mulberry32(seed) };
}

const viewOf = (sim: Simulation) => ({ marks: sim.marks, done: [...sim.done], wrong: [...sim.wrong], finished: sim.at >= sim.marks.length });

export function FakeCoins() {
  const [percent, setPercent] = useState(60);
  const [k, setK] = useState(101);
  const [seed, setSeed] = useState(31);
  const p = percent / 100;

  const simRef = useRef<Simulation | null>(null);
  if (simRef.current === null) simRef.current = newSimulation(p, seed);
  const [view, setView] = useState(() => viewOf(newSimulation(p, seed)));
  const [running, setRunning] = useState(true);

  const simulate = (nextP: number, nextSeed: number) => {
    const sim = newSimulation(nextP, nextSeed);
    simRef.current = sim;
    setView(viewOf(sim));
    setRunning(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const sim = simRef.current;
      if (!sim) return false;
      const start = performance.now();
      while (sim.at < sim.marks.length && performance.now() - start < budgetMs) {
        const runs = sim.marks[sim.at];
        const batch = Math.min(VOTES - sim.done[sim.at], Math.max(1, Math.floor(3000 / runs)));
        sim.wrong[sim.at] += countMajorityErrors(sim.p, runs, batch, sim.rng);
        sim.done[sim.at] += batch;
        if (sim.done[sim.at] >= VOTES) sim.at++;
      }
      setView(viewOf(sim));
      return sim.at < sim.marks.length;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const needed = useMemo(() => runsForError(p, TARGET), [p]);
  const xMax = odd(needed * 1.12);
  const runs = Math.min(k, xMax);
  const curves = useMemo(() => {
    const exact: [number, number][] = [];
    const chernoff: [number, number][] = [];
    const samples = 120;
    for (let i = 0; i <= samples; i++) {
      const at = odd(1 + ((xMax - 1) * i) / samples);
      exact.push([at, majorityErrorLog10(p, at)]);
      chernoff.push([at, chernoffBoundLog10(p, at)]);
    }
    return { exact, chernoff };
  }, [p, xMax]);
  const exactNow = majorityErrorLog10(p, runs);
  const chernoffNow = chernoffBoundLog10(p, runs);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, xMax], [FLOOR, 1.5], { left: 52, right: 14, top: 12, bottom: 40 });
      const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find((s) => xMax / s <= (width < 500 ? 5 : 8)) ?? 20000;
      const xTicks: number[] = [];
      for (let v = 0; v <= xMax; v += step) xTicks.push(v);
      drawAxes(ctx, plot, xTicks, [0, -10, -20, -30], {
        fmtX: (v) => grouped(v),
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
        xLabel: 'runs in the vote, k',
        yLabel: 'chance the majority is wrong',
      });
      for (const [level, text] of [
        [Math.log10(1 / 3), 'error 1/3'],
        [TARGET, 'error 10^−30'],
      ] as const) {
        ctx.strokeStyle = INK.open;
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(level));
        ctx.lineTo(plot.left + plot.width, plot.y(level));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, text, plot.left + plot.width - 4, plot.y(level) - 9, INK.dim, 'right');
      }
      drawCurve(ctx, plot, curves.chernoff, INK.open, 1.5, [6, 4]);
      drawCurve(ctx, plot, curves.exact, INK.easy, 2.5);
      view.marks.forEach((mark, i) => {
        if (view.wrong[i] === 0 || view.done[i] === 0) return;
        disc(ctx, plot.x(mark), plot.y(Math.log10(view.wrong[i] / view.done[i])), 4, INK.coin);
      });
      const x = plot.x(runs);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      disc(ctx, x, plot.y(Math.max(FLOOR, exactNow)), 5, INK.accent);
      const right = x < plot.left + plot.width - 110;
      label(ctx, `k = ${grouped(runs)}`, x + (right ? 8 : -8), plot.top + 10, INK.text, right ? 'left' : 'right');
    },
    [curves, view, runs, xMax, exactNow],
  );

  const measured = view.marks
    .map((mark, i) => ({ mark, done: view.done[i], wrong: view.wrong[i] }))
    .filter((point) => point.done >= VOTES)
    .pop();

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: 300 }}
          role="img"
          aria-label={`The chance that a majority vote over k runs is wrong, on a log scale, when one run is right with probability ${percent} percent. With k = ${runs} it is ${fromLog10(
            exactNow,
          )}. It reaches 10 to the minus 30 at k = ${grouped(needed)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="One run is right with probability"
            value={percent}
            displayValue={`${percent}%`}
            min={55}
            max={95}
            onValueChange={(value) => {
              setPercent(value);
              simulate(value / 100, seed);
            }}
          />
          <LabeledSlider label="Runs in the majority vote, k" value={runs} displayValue={grouped(runs)} min={1} max={xMax} step={2} onValueChange={setK} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              simulate(p, seed + 1);
            }}
          >
            Simulate again with new coins
          </ActionButton>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {view.finished ? `${grouped(VOTES)} votes simulated at each lime point.` : 'Simulating…'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={probability(1 - p)} label="chance that a single run is wrong" tone="rose" />
          <DemoStat value={fromLog10(exactNow)} label={`chance that the majority of ${grouped(runs)} runs is wrong (exact)`} tone="cyan" />
          <DemoStat value={fromLog10(chernoffNow)} label="the Chernoff bound on that chance" tone="indigo" />
          <DemoStat value={grouped(needed)} label="runs that bring the error below 10^−30" tone="cyan" />
        </div>
        <DemoCallout tone="indigo">
          Each run is wrong {probability(1 - p)} of the time, which sounds useless. But the error of the vote falls in a
          straight line on this log scale, that is, exponentially in k: {grouped(needed)} runs push it below 10
          <sup>−30</sup>. Repeating a fast algorithm a fixed number of times leaves it fast, which is why the 1/3 in
          the definition of BPP could be any constant below 1/2.
          {measured && (
            <>
              {' '}
              Simulation agrees where it can see: with k = {grouped(measured.mark)}, {grouped(measured.wrong)} of{' '}
              {grouped(measured.done)} votes were wrong.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Sky: the exact chance, a binomial tail (a tie counts as wrong, so only odd k are used). Dashed: the
          Chernoff–Hoeffding bound exp(−2k(p − ½)²), which is always above the truth. Lime: {grouped(VOTES)} simulated
          votes at each of a few values of k, shown only where errors are common enough to be seen in that many votes.
          The runs must be independent: fresh coins each time.
        </DemoNote>
      </DemoControls>

      <Derandomise />
    </DemoFrame>
  );
}
