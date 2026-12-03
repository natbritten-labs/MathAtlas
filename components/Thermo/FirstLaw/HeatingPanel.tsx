'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { RUN_TIME, createHeatingRun, heatIn, heaterTemperature, measuredCapacity, stepHeatingRun, type HeatingRun } from '@/lib/thermo/first-law';
import { temperatureOf } from '@/lib/thermo/gas';
import { INK, disc, drawAxes, drawCurve, heatColour, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { inSlices, speedColour, useRedraw } from './shared';

/**
 * Two equal gases warmed in the same way, one with its piston locked and one
 * with the piston free to rise under a fixed weight. The second needs twice
 * the heat for the same warming, because it lifts the weight as well.
 */

const RATE = 2; // simulated time per second
const MORE = 5; // runs per press of the button
const TALLEST = 2; // gas height drawn

interface Pair {
  locked: HeatingRun;
  free: HeatingRun;
  /** Smoothed (temperature, heat per disc) for each gas. */
  traces: { locked: [number, number][]; free: [number, number][] };
  bin: { time: number; lT: number; lQ: number; fT: number; fQ: number };
  start: { width: number };
}

function newPair(seed: number): Pair {
  const locked = createHeatingRun(false, seed);
  const free = createHeatingRun(true, seed + 1000);
  return {
    locked,
    free,
    traces: { locked: [], free: [] },
    bin: { time: 0, lT: 0, lQ: 0, fT: 0, fQ: 0 },
    start: { width: free.gas.width },
  };
}

function stepPair(p: Pair, h: number): void {
  stepHeatingRun(p.locked, h);
  stepHeatingRun(p.free, h);
  const n = p.locked.gas.n;
  const b = p.bin;
  b.time += h;
  b.lT += temperatureOf(p.locked.gas) * h;
  b.lQ += (heatIn(p.locked.gas) / n) * h;
  b.fT += temperatureOf(p.free.gas) * h;
  b.fQ += (heatIn(p.free.gas) / n) * h;
  if (b.time >= 0.5) {
    p.traces.locked.push([b.lT / b.time, b.lQ / b.time]);
    p.traces.free.push([b.fT / b.time, b.fQ / b.time]);
    p.bin = { time: 0, lT: 0, lQ: 0, fT: 0, fQ: 0 };
  }
}

const spread = (xs: number[]) => {
  if (xs.length === 0) return { mean: NaN, sd: NaN };
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  return { mean, sd: xs.length > 1 ? Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1)) : NaN };
};

export function HeatingPanel() {
  const [running, setRunning] = useState(true);
  const [results, setResults] = useState<{ locked: number; free: number }[]>([]);
  const [more, setMore] = useState(0);
  const [tick, redraw] = useRedraw();
  const seed = useRef(1);
  const ref = useRef<Pair | null>(null);
  if (!ref.current) ref.current = newPair(1);
  const hidden = useRef<Pair | null>(null);
  const logged = useRef(false);
  const p = ref.current;

  const record = (pair: Pair) => setResults((r) => [...r, { locked: measuredCapacity(pair.locked), free: measuredCapacity(pair.free) }]);
  const advance = (dt: number) => {
    const pair = ref.current;
    if (!pair || pair.locked.done) return;
    inSlices(dt * RATE, (h) => stepPair(pair, h), 0.01);
    if (pair.locked.done && pair.free.done && !logged.current) {
      logged.current = true;
      record(pair);
    }
    redraw();
  };
  useAnimationLoop(advance, running);

  const again = () => {
    ref.current = newPair(++seed.current);
    logged.current = false;
    setRunning(true);
    redraw();
  };

  useChunkedLoop(
    (budgetMs) => {
      const stop = performance.now() + budgetMs;
      if (!hidden.current) hidden.current = newPair(++seed.current);
      while (performance.now() < stop && !hidden.current.free.done) {
        stepHeatingRun(hidden.current.locked, 0.04);
        stepHeatingRun(hidden.current.free, 0.04);
      }
      if (hidden.current.free.done) {
        record(hidden.current);
        hidden.current = null;
        setMore((m) => m - 1);
        return more > 1;
      }
      return true;
    },
    more > 0,
    { budgetMs: 8 },
  );

  const n = p.locked.gas.n;
  const T1 = temperatureOf(p.locked.gas);
  const T2 = temperatureOf(p.free.gas);
  const lift = -p.free.gas.piston.force * (p.free.gas.width - p.start.width);
  const a = spread(results.map((r) => r.locked));
  const b = spread(results.map((r) => r.free));

  const boxesRef = useCanvas(
    (ctx, width, height) => {
      const bottom = height - 30;
      const scale = Math.min((width - 60) / 2, (bottom - 34) / TALLEST);
      const gapX = (width - 2 * scale) / 3;
      const hot = heaterTemperature(p.locked.t);
      [p.locked, p.free].forEach((run, k) => {
        const g = run.gas;
        const left = gapX + k * (scale + gapX);
        const pistonY = bottom - Math.min(TALLEST + 0.1, g.width) * scale;
        ctx.save();
        ctx.fillStyle = heatColour((Math.sqrt(hot) * 1.25) / 3.1);
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 10;
        ctx.fillRect(left - 6, bottom, scale + 12, 6);
        ctx.fillRect(left - 6, 24, 6, bottom - 24);
        ctx.fillRect(left + scale, 24, 6, bottom - 24);
        ctx.restore();
        ctx.fillStyle = INK.background;
        ctx.fillRect(left, 24, scale, bottom - 24);
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, pistonY, scale, bottom - pistonY);
        // The gas is turned on end: its length runs upwards.
        for (let i = 0; i < g.n; i++) {
          disc(ctx, left + g.y[i] * scale, bottom - g.x[i] * scale, Math.max(1.5, g.r[i] * scale), speedColour(g.vx[i], g.vy[i]));
        }
        ctx.fillStyle = k === 0 ? INK.muted : INK.work;
        ctx.fillRect(left, pistonY - 7, scale, 7);
        if (k === 0) {
          ctx.fillRect(left - 2, pistonY - 13, 6, 6);
          ctx.fillRect(left + scale - 4, pistonY - 13, 6, 6);
          label(ctx, 'locked', left + scale / 2, pistonY - 17, INK.dim, 'center');
        } else {
          ctx.fillRect(left + scale * 0.32, pistonY - 24, scale * 0.36, 17);
          label(ctx, 'weight', left + scale / 2, pistonY - 15, INK.text, 'center');
        }
        label(ctx, k === 0 ? 'constant area' : 'constant pressure', left + scale / 2, 12, k === 0 ? INK.other : INK.work, 'center');
        label(ctx, `T = ${fixed(k === 0 ? T1 : T2, 2)}`, left + scale / 2, bottom + 18, INK.text, 'center');
      });
    },
    [tick],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.8, 2.8], [-0.25, 3.5], { left: 50, right: 14, top: 16, bottom: 38 });
      drawAxes(ctx, plot, [1, 1.5, 2, 2.5], [0, 1, 2, 3], {
        xLabel: 'temperature T',
        yLabel: 'heat per disc',
        fmtX: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[1, 0], [2.75, 1.75]], INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, [[1, 0], [2.75, 3.5]], INK.exact, 1.5, [6, 4]);
      label(ctx, 'slope 1', plot.x(2.6), plot.y(1.6) + 14, INK.exact, 'center');
      label(ctx, 'slope 2', plot.x(2.2), plot.y(2.4) - 14, INK.exact, 'right');
      drawCurve(ctx, plot, p.traces.locked, INK.other, 2);
      drawCurve(ctx, plot, p.traces.free, INK.work, 2);
      for (const [x, y] of p.traces.locked) disc(ctx, plot.x(x), plot.y(y), 2, INK.other);
      for (const [x, y] of p.traces.free) disc(ctx, plot.x(x), plot.y(y), 2, INK.work);
    },
    [tick],
  );

  return (
    <>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={boxesRef}
          className="h-[330px] w-full"
          role="img"
          aria-label={`Two gases of ${n} discs being warmed: one behind a locked piston, one lifting a weight`}
        />
        <canvas ref={chartRef} className="h-[280px] w-full md:h-[330px]" role="img" aria-label="Heat taken in per disc against temperature, for both gases" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(0.05)} onReset={again} resetLabel="Heat a fresh pair" />
          <ActionButton onClick={() => setMore(MORE)} disabled={more > 0}>
            {more > 0 ? `Running: ${more} to go` : `${MORE} more runs, out of sight`}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(heatIn(p.locked.gas) / n, 2)} label="heat per disc so far, constant area" tone="rose" />
          <DemoStat value={fixed(heatIn(p.free.gas) / n, 2)} label="heat per disc so far, constant pressure" tone="rose" />
          <DemoStat value={fixed((T2 * n - n) / n, 2)} label="of which, into warming the gas" tone="orange" />
          <DemoStat value={fixed(lift / n, 2)} label="of which, into lifting the weight" tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat
            value={Number.isFinite(a.mean) ? `${fixed(a.mean, 3)}${Number.isFinite(a.sd) ? ` ± ${fixed(a.sd, 3)}` : ''}` : '…'}
            label="heat capacity per disc at constant area, measured (predicted: 1)"
          />
          <DemoStat
            value={Number.isFinite(b.mean) ? `${fixed(b.mean, 3)}${Number.isFinite(b.sd) ? ` ± ${fixed(b.sd, 3)}` : ''}` : '…'}
            label="heat capacity per disc at constant pressure, measured (predicted: 2)"
          />
          <DemoStat value={`${results.length}`} label={`finished runs; this one is at ${fixed(Math.min(100, (100 * p.locked.t) / RUN_TIME), 0)} %`} />
        </div>
        <DemoCallout>
          Both gases end at the heater’s temperature, give or take their flickering. The locked one keeps all its heat as faster molecules. The other has to lift a weight to make room for itself, and that costs as much
          again: some of the heat leaves as work.
        </DemoCallout>
        <Legend>
          <Key colour={INK.other}>piston locked</Key>
          <Key colour={INK.work}>piston free, lifting a weight</Key>
          <Key colour={INK.exact} dashed>
            predicted
          </Key>
        </Legend>
        <DemoNote>
          150 discs each, k = 1. The floor and sides are heat baths raised from T = 1 to T = 2.4. A flat gas takes k per disc at constant area and 2k at constant pressure; in three
          dimensions a gas of single atoms takes 3/2 k and 5/2 k. At constant area the answer is exactly 1, because these discs have nowhere to put energy except motion; at constant
          pressure it scatters, because the piston jiggles (the ± is the spread from run to run). “Lifting” is the weight times the change of height at this moment, so it jiggles too; a little energy
          also goes to the piston’s own motion and friction.
        </DemoNote>
      </DemoControls>
    </>
  );
}
