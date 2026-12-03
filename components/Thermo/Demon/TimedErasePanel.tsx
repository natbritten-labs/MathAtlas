'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, plusMinus } from '@/components/QFT/Vacuum/plot';
import { createSwarm, eraseExactly, eraseProtocol, partialErasureBound, stepSwarm, swarmSummary, type Swarm } from '@/lib/thermo/demon';
import { drawBars, errorDot, line, useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { drawWell, wellPlot } from './wellPicture';

/** Erasure to a timetable: work from run to run, and its average against the time taken. */

const BEADS = 300;
const TAUS = Array.from({ length: 23 }, (_, i) => 10 ** (-0.3 + (2.6 * i) / 22));
const STEP = 0.002;
const BINS = 28;

interface Measured {
  log: number;
  tilt: number;
  mean: number;
  error: number;
}

export function TimedErasePanel() {
  const [logTau, setLogTau] = useState(1);
  const [tilt, setTilt] = useState(6);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const [measured, setMeasured] = useState<Measured[]>([]);
  const [running, setRunning] = useState(true);
  const seed = useRef(12);
  const fresh = () => {
    const swarm: Swarm = createSwarm(BEADS, seed.current++);
    return { swarm, started: Array.from(swarm.x, (x) => x > 0), done: 0 };
  };
  const ref = useRef<ReturnType<typeof fresh> | null>(null);
  ref.current ??= fresh();
  const sim = ref.current;
  const tau = 10 ** logTau;
  const exact = useMemo(() => eraseExactly(tau, tilt), [tau, tilt]);

  // The curve of mean work against time, worked out a point or two per frame.
  const curve = useRef<{ tilt: number; points: { tau: number; work: number; right: number }[] }>({ tilt: NaN, points: [] });
  if (curve.current.tilt !== tilt) curve.current = { tilt, points: [] };
  useChunkedLoop(
    () => {
      const c = curve.current;
      if (c.points.length >= TAUS.length) return;
      c.points.push({ tau: TAUS[c.points.length], ...eraseExactly(TAUS[c.points.length], c.tilt) });
      redraw();
    },
    visible && curve.current.points.length < TAUS.length,
  );

  // The beads, in slices. A run on screen takes at least about two seconds.
  const last = useRef(0);
  useChunkedLoop(
    (budget) => {
      const end = performance.now() + budget;
      const s = ref.current!;
      const steps = Math.round(tau / STEP);
      const limit = Math.ceil(steps / 120);
      for (let k = 0; k < limit && s.done < steps && performance.now() < end; k++) {
        s.done++;
        const p = eraseProtocol(s.done / steps, tilt);
        stepSwarm(s.swarm, p.barrier, p.tilt, STEP);
      }
      const now = performance.now();
      if (now - last.current > 15) {
        last.current = now;
        redraw();
      }
      return s.done < steps;
    },
    running && visible,
    {
      budgetMs: 7,
      onDone: () => {
        const { mean, error } = swarmSummary(ref.current!.swarm);
        setMeasured((list) => [...list.slice(-14), { log: logTau, tilt, mean, error }]);
        setRunning(false);
      },
    },
  );

  const begin = () => {
    ref.current = fresh();
    setRunning(true);
    redraw();
  };
  const change = (over: { logTau?: number; tilt?: number }) => {
    if (over.logTau !== undefined) setLogTau(over.logTau);
    if (over.tilt !== undefined) setTilt(over.tilt);
    ref.current = fresh();
    setRunning(true);
  };

  const { mean, error, right } = swarmSummary(sim.swarm);
  const finished = !running;
  const bound = partialErasureBound(exact.right);
  // The trend 1/τ, with its size read off the exact answer at a duration of 50.
  const slow = useMemo(() => {
    const e = eraseExactly(50, tilt);
    const floor = partialErasureBound(e.right);
    return { floor, size: Math.max(0, (e.work - floor) * 50) };
  }, [tilt]);
  const below = finished ? Array.from(sim.swarm.work).filter((w) => w < Math.LN2).length : 0;

  const wellRef = useCanvas(
    (ctx, w, h) => {
      const plot = wellPlot(w, h);
      drawWell(ctx, plot, sim.swarm.barrier, sim.swarm.tilt, sim.swarm.x, sim.started, 160);
      label(ctx, 'bit = 0', plot.x(-1), plot.top + plot.height + 16, INK.text, 'center');
      label(ctx, 'bit = 1', plot.x(1), plot.top + plot.height + 16, INK.text, 'center');
    },
    [tick, tilt, logTau],
  );

  const histRef = useCanvas(
    (ctx, w, h) => {
      const works = Array.from(sim.swarm.work);
      const centre = exact.work;
      const reach = Math.max(2.5, 4 * Math.sqrt(2 * Math.max(0.2, centre)));
      const lo = Math.floor(centre - reach);
      const hi = Math.ceil(centre + reach);
      const counts = new Array<number>(BINS).fill(0);
      for (const v of works) counts[clamp(Math.floor(((v - lo) / (hi - lo)) * BINS), 0, BINS - 1)]++;
      const density = counts.map((c) => c / BEADS);
      const top = Math.max(0.15, ...density.filter((d) => d < 0.999)) * 1.15;
      const plot = makePlot(w, h, [lo, hi], [0, top], { left: 44, right: 12, top: 14, bottom: 38 });
      const tickStep = hi - lo > 16 ? 4 : hi - lo > 8 ? 2 : 1;
      const ticks: number[] = [];
      for (let v = Math.ceil(lo / tickStep) * tickStep; v <= hi; v += tickStep) ticks.push(v);
      drawAxes(ctx, plot, ticks, [0, 0.1, 0.2, 0.3].filter((v) => v < top), { xLabel: 'work on one bit, kT', yLabel: 'share of runs', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 1) });
      drawBars(ctx, plot, density, lo, hi, INK.measured);
      line(ctx, plot.x(Math.LN2), plot.top, plot.x(Math.LN2), plot.top + plot.height, INK.exact, 1.5, [6, 4]);
      label(ctx, 'ln 2', plot.x(Math.LN2) - 5, plot.top + 10, INK.exact, 'right');
      if (finished) line(ctx, plot.x(mean), plot.top, plot.x(mean), plot.top + plot.height, INK.work, 2.5);
    },
    [tick, tilt, logTau],
  );

  const curveRef = useCanvas(
    (ctx, w, h) => {
      const top = 5;
      const plot = makePlot(w, h, [-0.3, 2.3], [0, top], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2], [0, 1, 2, 3, 4, 5], { xLabel: 'time taken (a tenfold step per mark)', yLabel: 'average work, kT', fmtX: (v) => String(10 ** v), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(Math.LN2), plot.left + plot.width, plot.y(Math.LN2), INK.muted, 1.25, [2, 4]);
      label(ctx, 'ln 2', plot.left + plot.width - 6, plot.y(Math.LN2) + 11, INK.dim, 'right');
      const points = curve.current.points;
      const trend = Array.from({ length: 80 }, (_, i): [number, number] => {
        const l = -0.3 + (2.6 * i) / 79;
        return [l, slow.floor + slow.size / 10 ** l];
      });
      drawCurve(ctx, plot, trend, INK.text, 1.5, [2, 3]);
      drawCurve(ctx, plot, points.map((p) => [Math.log10(p.tau), p.work]), INK.exact, 2, [6, 4]);
      for (const m of measured) if (m.tilt === tilt && m.mean < top) errorDot(ctx, plot, m.log, m.mean, m.error, INK.measured, 4);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plot.x(logTau), clamp(plot.y(exact.work), plot.top, plot.top + plot.height), 8, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [tick, tilt, logTau, measured],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={wellRef} className="h-[240px] w-full" role="img" aria-label="Beads being driven into one well" />
        <canvas ref={histRef} className="h-[240px] w-full" role="img" aria-label={`Histogram of work over ${BEADS} runs, beside ln 2`} />
      </div>
      <div style={{ background: INK.background }}>
        <canvas ref={curveRef} className="h-[250px] w-full" role="img" aria-label="Average work of erasure against the time taken, falling towards ln 2 as one over the time" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={begin} disabled={running}>
            {running ? 'Erasing' : `Erase ${BEADS} bits`}
          </ActionButton>
          <ActionButton onClick={() => setMeasured([])} disabled={measured.length === 0}>
            Clear the dots
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Time taken" value={logTau} displayValue={fixed(tau, tau < 10 ? 1 : 0)} min={-0.3} max={2} step={0.1} onValueChange={(v) => change({ logTau: v })} />
          <LabeledSlider label="Greatest tilt" value={tilt} displayValue={`${fixed(tilt, 1)} kT`} min={0} max={10} step={0.5} tone="amber" onValueChange={(v) => change({ tilt: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={finished ? `${plusMinus(mean, error, 2)} kT` : 'running'} label={`measured work per bit, ${BEADS} runs`} tone="amber" />
          <DemoStat value={`${fixed(exact.work, 2)} kT`} label="average for the whole distribution, on a grid" tone="teal" />
          <DemoStat value={finished ? `${fixed(100 * right, 1)}%` : 'running'} label={`of bits erased to 1 (grid: ${fixed(100 * exact.right, 1)}%)`} />
          <DemoStat value={`${fixed(bound, 3)} kT`} label="least average work for that success rate, ln 2 − H" tone="teal" />
        </div>
        <DemoCallout>
          {tilt < 0.25
            ? 'With no tilt, lowering and raising the barrier erases nothing, and done slowly it costs almost nothing. The bits come out random, as they went in.'
            : exact.right < 0.9
              ? `A weak tilt only leans on the bits: ${fixed(100 * exact.right, 0)}% end as 1. Half an erasure may cost less than ln 2, down to ${fixed(bound, 2)} kT.`
              : finished && below > 0
                ? `${below} of ${BEADS} runs took less than ln 2. That is allowed: one bead in one run may be lucky. The average may not be, and it comes down towards ln 2 only as one over the time taken.`
                : 'The average comes down towards ln 2 as one over the time taken. Rush, and the excess is heat from dragging the beads through the liquid.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>simulated runs</Key>
          <Key colour={INK.exact} dashed>
            exact on a grid, and ln 2
          </Key>
          <Key colour={INK.text} dashed>
            least work + constant/time
          </Key>
          <Key colour={INK.work}>average of these runs</Key>
        </Legend>
        <DemoNote>
          The same well and beads as under “By hand”. Four equal stages: barrier down, tilt, barrier up, level. The grid is a Markov chain over 100 places that moves the whole probability at
          once. The constant is fitted at a time of 50. The beads are moved in steps of {STEP} by the Euler–Maruyama rule.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
