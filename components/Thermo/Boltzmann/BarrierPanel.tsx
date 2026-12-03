'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ZERO_C } from '@/lib/thermo/constants';
import { JOSTLE_STEP, type Jostled, arrheniusFactor, barrierFor, createJostled, crossingTime, jostle, kramersRate, wellEnergy } from '@/lib/thermo/partition';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped, power } from './shared';

/** Particles jostled in a double well: how the rate of climbing the barrier depends on temperature, and what that means for cooking. */

const WALKERS = 200;
const SPEED = 3;
/** Barrier heights over kT visited by the scan, and how long each is run. */
const SCAN = [1.5, 2, 3, 4, 5, 6];
const SCAN_STEPS = 30_000;
const CHUNK = 40;
const T_LO = 0.3;
const T_HI = 2;

interface Measured {
  hops: number;
  time: number;
}

export function BarrierPanel() {
  const [barrier, setBarrier] = useState(2);
  const [T, setT] = useState(0.7);
  const [running, setRunning] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [kJ, setKJ] = useState(53);
  const [celsius, setCelsius] = useState(25);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(7);
  const sim = useRef<Jostled | null>(null);
  sim.current ??= createJostled(WALKERS, seed.current);
  const s = sim.current;
  const results = useRef(new Map<number, Measured>());
  const scan = useRef<{ i: number; steps: number; sim: Jostled } | null>(null);
  const owed = useRef(0);

  const book = (at: number, hops: number, time: number) => {
    const key = Math.round(at * 1000) / 1000;
    const had = results.current.get(key) ?? { hops: 0, time: 0 };
    results.current.set(key, { hops: had.hops + hops, time: had.time + time });
  };
  const advance = (steps: number) => {
    const hops = s.hops;
    const time = s.time;
    jostle(s, barrier, T, steps);
    book(T, s.hops - hops, s.time - time);
    redraw();
  };
  useAnimationLoop((dt) => {
    owed.current += (dt * SPEED) / JOSTLE_STEP;
    const steps = Math.floor(owed.current);
    owed.current -= steps;
    if (steps > 0) advance(steps);
  }, running && visible && !scanning);

  useChunkedLoop(
    (budget) => {
      const job = scan.current;
      if (!job) return false;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const at = barrier / SCAN[job.i];
        const { hops, time } = job.sim;
        jostle(job.sim, barrier, at, CHUNK);
        book(at, job.sim.hops - hops, job.sim.time - time);
        job.steps += CHUNK;
        if (job.steps < SCAN_STEPS) continue;
        job.i++;
        job.steps = 0;
        if (job.i >= SCAN.length) {
          scan.current = null;
          redraw();
          return false;
        }
        seed.current++;
        job.sim = createJostled(WALKERS, seed.current);
      }
      redraw();
      return true;
    },
    scanning,
    { budgetMs: 10, onDone: () => setScanning(false) },
  );

  const clear = () => {
    scan.current = null;
    setScanning(false);
    results.current.clear();
    seed.current++;
    sim.current = createJostled(WALKERS, seed.current);
    redraw();
  };
  const startScan = () => {
    seed.current++;
    scan.current = { i: 0, steps: 0, sim: createJostled(WALKERS, seed.current) };
    setScanning(true);
  };
  const setHeight = (b: number) => {
    setBarrier(b);
    clear();
  };

  const wellPlot = (w: number, h: number) => makePlot(w, h, [-1.9, 1.9], [0, 7], { left: 40, right: 10, top: 24, bottom: 34 });
  const wellRef = useCanvas(
    (ctx, w, h) => {
      const plot = wellPlot(w, h);
      drawAxes(ctx, plot, [-1, 0, 1], [0, 2, 4, 6], { xLabel: 'position', yLabel: 'energy', fmtX: (v) => fixed(v, 0) });
      label(ctx, 'drag the barrier', plot.left + 4, 11, INK.dim, 'left', SMALL);
      const pts = Array.from({ length: 161 }, (_, i): [number, number] => {
        const x = -1.9 + (3.8 * i) / 160;
        return [x, wellEnergy(x, barrier)];
      });
      drawCurve(ctx, plot, pts, INK.axis, 2);
      clipped(ctx, plot, () => {
        for (let i = 0; i < s.x.length; i++) {
          // Piled a little above the curve, so that a crowd can be seen.
          disc(ctx, plot.x(s.x[i]), plot.y(wellEnergy(s.x[i], barrier)) - 4 - (i % 7) * 3, 2.2, s.home[i] < 0 ? INK.cold : INK.work);
        }
      });
      line(ctx, plot.x(0.35), plot.y(0), plot.x(0.35), plot.y(T), INK.hot, 5);
      label(ctx, 'kT', plot.x(0.35) + 7, plot.y(T / 2), INK.hot, 'left', SMALL);
      disc(ctx, plot.x(0), plot.y(barrier), 8, INK.accent);
    },
    [barrier, T, tick],
  );
  const drag = useDrag((_x, y) => {
    const el = wellRef.current;
    if (!el) return;
    const inner = el.clientHeight - 58;
    setHeight(clamp(Math.round((7 * (1 - (y - 24) / inner)) * 10) / 10, 0.5, 4));
  });

  // Wide enough for every temperature on the slider and in the scan.
  const xMax = Math.max(3.5, 6.5 / barrier);
  const lines = useMemo(() => {
    const grid = Array.from({ length: 40 }, (_, i) => 0.35 + ((xMax - 0.35) * i) / 39);
    return {
      exact: grid.map((x): [number, number] => [x, -Math.log10(crossingTime(barrier, 1 / x))]),
      kramers: grid.map((x): [number, number] => [x, Math.log10(kramersRate(barrier, 1 / x))]),
    };
  }, [barrier, xMax]);
  const predicted = useMemo(() => 1 / crossingTime(barrier, T), [barrier, T]);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, xMax], [-6, 1], { left: 62, right: 12, top: 24, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, xMax, 4), [-6, -4, -2, 0], { xLabel: '1/kT (cold to the far end)', yLabel: 'hops per particle per unit time', fmtX: (v) => sig(v, 3), fmtY: power });
      label(ctx, 'a straight line is Arrhenius’s law', plot.left + 4, 11, INK.dim, 'left', SMALL);
      drawCurve(ctx, plot, lines.exact, INK.exact, 2.5, [7, 4]);
      drawCurve(ctx, plot, lines.kramers, INK.other, 1.25, [2, 3]);
      line(ctx, plot.x(1 / T), plot.top, plot.x(1 / T), plot.top + plot.height, INK.accentSoft, 2);
      clipped(ctx, plot, () => {
        for (const [t, m] of results.current) {
          if (m.hops < 3) continue;
          errorDot(ctx, plot, 1 / t, Math.log10(m.hops / m.time), Math.LOG10E / Math.sqrt(m.hops), INK.measured, 4);
        }
      });
    },
    [barrier, T, tick],
  );

  const here = results.current.get(Math.round(T * 1000) / 1000);
  const rate = here && here.hops > 0 ? here.hops / here.time : NaN;
  const scatter = here && here.hops > 0 ? rate / Math.sqrt(here.hops) : NaN;
  const T1 = celsius + ZERO_C;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={wellRef} className="h-[290px] w-full cursor-ns-resize touch-none" role="img" aria-label={`Particles jostling in two wells separated by a barrier of ${barrier}, at kT = ${T}.`} {...drag} />
        <canvas ref={chartRef} className="h-[290px] w-full" role="img" aria-label="Rate of crossing the barrier on a logarithmic scale against one over temperature: measured points and the exact line." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running && !scanning} onToggle={() => setRunning((v) => !v)} onStep={() => advance(10)} onReset={clear} />
          <ActionButton onClick={startScan} disabled={scanning} primary>
            {scanning ? `Measuring, ${(scan.current?.i ?? 0) + 1} of ${SCAN.length}…` : 'Measure at six temperatures'}
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Height of the barrier (or drag its top)" value={barrier} displayValue={fixed(barrier, 1)} min={0.5} max={4} step={0.1} onValueChange={setHeight} />
          <LabeledSlider label="Temperature, kT" value={T} displayValue={fixed(T, 2)} min={T_LO} max={T_HI} step={0.05} onValueChange={setT} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(barrier / T, 2)} label="barrier ÷ kT" />
          <DemoStat value={sig(Math.exp(-barrier / T), 3)} label="e^{−barrier/kT}" tone="teal" />
          <DemoStat value={Number.isFinite(rate) ? `${sig(rate, 3)} ± ${sig(scatter, 2)}` : 'no hops yet'} label={`hops per particle per unit time, from ${here?.hops ?? 0} hops`} />
          <DemoStat value={sig(predicted, 3)} label="predicted exactly, from the shape of the well" tone="teal" />
        </div>
        <div className="space-y-3 border-t pt-4">
          <p className="text-xs text-muted-foreground">The same factor for a real reaction</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Barrier per mole" value={kJ} displayValue={`${kJ} kJ/mol`} min={0} max={150} onValueChange={setKJ} tone="amber" />
            <LabeledSlider label="Temperature" value={celsius} displayValue={`${celsius} °C`} min={-20} max={100} onValueChange={setCelsius} tone="rose" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={`× ${sig(arrheniusFactor(kJ * 1000, T1, T1 + 10), 3)}`} label={`faster at ${celsius + 10} °C than at ${celsius} °C`} tone="rose" />
            <DemoStat value={`${fixed(barrierFor(2, T1, T1 + 10) / 1000, 1)} kJ/mol`} label="the barrier for which ten degrees would double the rate" tone="teal" />
            <DemoStat value={`× ${sig(arrheniusFactor(kJ * 1000, 4 + ZERO_C, 22 + ZERO_C), 3)}`} label="faster in a room at 22 °C than in a refrigerator at 4 °C" />
            <DemoStat value={`× ${sig(arrheniusFactor(kJ * 1000, 95 + ZERO_C, 121 + ZERO_C), 3)}`} label="faster in a pressure cooker at 121 °C than in a pan boiling at 95 °C" />
          </div>
        </div>
        <DemoCallout>
          {barrier / T > 6
            ? 'Hardly any particle ever borrows this much. Wait, or warm it: a small change in temperature makes a huge difference when the barrier is many kT.'
            : barrier / T < 1.5
              ? 'The barrier is hardly more than kT, and particles wander across. The exponential is no longer the whole story here, and the points leave the straight dotted line, though not the exact one.'
              : 'Every particle is kicked all the time, but only a run of lucky kicks gets one over. How often is set by the chance of having borrowed the barrier’s energy, times how often it tries.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cold}>last at the bottom of the first well</Key>
          <Key colour={INK.work}>last at the bottom of the second</Key>
          <Key colour={INK.measured}>measured rates, one standard error</Key>
          <Key colour={INK.exact} dashed>
            exact for this well
          </Key>
          <Key colour={INK.other} dashed>
            <span>
              Arrhenius form: attempts × e<sup>−barrier/kT</sup>
            </span>
          </Key>
        </Legend>
        <DemoNote>
          k = 1; {WALKERS} independent particles in a thick liquid with unit friction, stepped by {JOSTLE_STEP} (Euler’s method with random kicks of variance 2kT per unit time). A hop is counted on
          reaching the bottom of the other well, and the rate is hops ÷ (particles × time); changing the barrier clears the points. The dotted line is Kramers’s formula of 1940, good for high
          barriers. In the lower controls the rate is taken to go exactly as e<sup>−barrier/RT</sup>, with nothing else changing.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
