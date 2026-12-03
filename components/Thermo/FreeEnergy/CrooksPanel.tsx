'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, plusMinus, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { fitLine, meanWithError } from '@/lib/thermo/brownian';
import { PULLS, crooksPoints, meanPullWork, movePull, pullDeltaF, pullForce, pullOnce, pullStops, springWorkDensity, startPull, type PullKind } from '@/lib/thermo/free-energy';
import { errorDot, drawBars, line, stairs, useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { KINDS } from './pullKinds';

/** The same molecule pulled out and let back: two histograms that cross at ΔF. */

const OUT = INK.hot;
const BACK = INK.cold;
const FIRST_BATCH = 3000;
const BATCH = 10_000;
const MOST = 40_000;
const BINS = 60;

/** One trip out and back, as force against the place of the trap. */
function trip(kind: PullKind, duration: number, seed: number): { out: [number, number][]; back: [number, number][] } {
  const rng = makeRng(seed);
  const { from, to } = PULLS[kind];
  const stops = pullStops(kind, duration, rng);
  const go = (a: number, b: number) => {
    const r = startPull(kind, a, rng);
    const path: [number, number][] = [[a, pullForce(kind, r.x, a)]];
    for (const stop of stops) {
      // Two points at each stop, so that a jump of the molecule is drawn upright.
      path.push([a + (b - a) * stop, pullForce(kind, r.x, a + (b - a) * stop)]);
      movePull(r, a + (b - a) * stop, duration / (stops.length - 1), rng);
      path.push([r.at, pullForce(kind, r.x, r.at)]);
    }
    return path;
  };
  return { out: go(from, to), back: go(to, from) };
}

function make(kind: PullKind, duration: number, seed: number) {
  return { kind, duration, seed, rng: makeRng(seed), out: [] as number[], back: [] as number[], goal: FIRST_BATCH };
}

export function CrooksPanel() {
  const [kind, setKind] = useState<PullKind>('hairpin');
  const [logD, setLogD] = useState(1);
  const [shown, setShown] = useState(1);
  const [collecting, setCollecting] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const duration = 10 ** logD;
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make('hairpin', 10, 11);
  const s = sim.current;
  const { from, to } = PULLS[kind];
  const dF = pullDeltaF(kind);
  const restart = (k: PullKind, d: number) => {
    sim.current = make(k, d, s.seed + 1);
    setCollecting(true);
    redraw();
  };
  useChunkedLoop(
    (budget) => {
      const r = sim.current!;
      const end = performance.now() + budget;
      while (performance.now() < end && r.out.length < r.goal) {
        for (let i = 0; i < 10; i++) {
          r.out.push(pullOnce(r.kind, r.duration, r.rng));
          r.back.push(pullOnce(r.kind, r.duration, r.rng, true));
        }
      }
      redraw();
      return r.out.length < r.goal;
    },
    collecting && visible,
    { budgetMs: 8, onDone: () => setCollecting(false) },
  );

  const n = s.out.length;
  const wasteOut = useMemo(() => meanPullWork(kind, duration) - dF, [kind, duration, dF]);
  const wasteBack = useMemo(() => meanPullWork(kind, duration, true) + dF, [kind, duration, dF]);
  const width = Math.max(0.25, Math.min(1, 0.35 * Math.sqrt(2 * (wasteOut + wasteBack))));
  const analysis = useMemo(() => {
    const points = crooksPoints(s.out, s.back, width);
    const fit = points.length >= 3 ? fitLine(points) : { intercept: NaN, slope: NaN, error: NaN };
    return { points, fit, crossing: -fit.intercept / fit.slope, out: meanWithError(s.out), back: meanWithError(s.back) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, kind, duration, width]);
  const { points, fit, crossing } = analysis;

  const example = useMemo(() => trip(kind, duration, 100 + shown), [kind, duration, shown]);
  const tripRef = useCanvas(
    (ctx, w, h) => {
      const all = [...example.out, ...example.back].map((p) => p[1]);
      const lo = Math.min(...all, 0);
      const hi = Math.max(...all);
      const plot = makePlot(w, h, [from, to], [lo - 0.3, hi + 0.5], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, kind === 'spring' ? [0, 20, 40, 60] : [20, 25, 30, 35, 40], niceTicks(lo, hi, 5), { xLabel: 'where the trap is, nm', yLabel: 'force, pN' });
      drawCurve(ctx, plot, example.out, OUT, 1.75);
      drawCurve(ctx, plot, example.back, BACK, 1.75);
    },
    [example],
  );

  const range = useMemo((): [number, number] => {
    const reach = (waste: number) => waste + 3.2 * Math.sqrt(2 * waste + 0.3);
    return [dF - reach(wasteBack), dF + reach(wasteOut)];
  }, [dF, wasteOut, wasteBack]);
  const histRef = useCanvas(
    (ctx, w, h) => {
      const [lo, hi] = range;
      const bw = (hi - lo) / BINS;
      const count = (values: number[], sign: 1 | -1) => {
        const bins = new Float64Array(BINS);
        for (const v of values) {
          const b = Math.floor((sign * v - lo) / bw);
          if (b >= 0 && b < BINS) bins[b] += 1 / (values.length * bw);
        }
        return bins;
      };
      const f = count(s.out, 1);
      const r = count(s.back, -1);
      const top = Math.max(1e-6, ...f, ...r) * 1.2;
      const plot = makePlot(w, h, range, [0, top], { left: 16, right: 14, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(lo, hi, 6), [], { xLabel: 'work put in going out; work got back coming home, kT' });
      drawBars(ctx, plot, f, lo, hi, OUT, 0.45);
      drawBars(ctx, plot, r, lo, hi, BACK, 0.45);
      drawCurve(ctx, plot, stairs(f, lo, hi), OUT, 1.25);
      drawCurve(ctx, plot, stairs(r, lo, hi), BACK, 1.25);
      if (kind === 'spring') {
        const out = springWorkDensity(duration);
        const back = springWorkDensity(duration, true);
        const along = Array.from({ length: 141 }, (_, i) => lo + ((hi - lo) * i) / 140);
        drawCurve(ctx, plot, along.map((v) => [v, out(v)]), INK.exact, 1.75, [6, 4]);
        drawCurve(ctx, plot, along.map((v) => [v, back(-v)]), INK.exact, 1.75, [6, 4]);
      }
      line(ctx, plot.x(dF), plot.top, plot.x(dF), plot.top + plot.height, INK.free, 2.5);
      label(ctx, 'ΔF', plot.x(dF), 14, INK.free, 'center');
    },
    [tick, kind, logD, range],
  );

  const ratioRef = useCanvas(
    (ctx, w, h) => {
      const xs = points.map((p) => p.x);
      const half = Math.max(2, ...xs.map((x) => Math.abs(x - dF))) + 1;
      const plot = makePlot(w, h, [dF - half, dF + half], [-half, half], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(dF - half, dF + half, 5), niceTicks(-half, half, 5), { xLabel: 'work, kT', yLabel: 'ln (out / back)' });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      line(ctx, plot.x(dF), plot.top, plot.x(dF), plot.top + plot.height, INK.free, 2);
      drawCurve(ctx, plot, [[dF - half, -half], [dF + half, half]], INK.exact, 2, [6, 4]);
      for (const p of points) errorDot(ctx, plot, p.x, p.y, p.error, INK.measured, 4);
      if (points.length < 3) label(ctx, n > 0 ? 'the two histograms hardly meet: not enough runs in common' : 'pulling…', plot.left + plot.width / 2, plot.top + 14, INK.dim, 'center');
    },
    [tick, kind, logD],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={histRef} className="h-[250px] w-full md:col-span-2" role="img" aria-label="Histograms of the work put in going out and got back coming home. They cross at the free energy difference." />
        <canvas ref={tripRef} className="h-[230px] w-full" role="img" aria-label="Force against the place of the trap on one trip out and back." />
        <canvas ref={ratioRef} className="h-[250px] w-full md:h-[230px]" role="img" aria-label="Logarithm of the ratio of the two histograms against work, with the line of slope one through the free energy difference." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={KINDS} value={kind} onValueChange={(k) => (setKind(k), restart(k, duration))} aria-label="What to pull" />
          <ActionButton
            primary
            disabled={collecting || n >= MOST}
            onClick={() => {
              s.goal = Math.min(MOST, n + BATCH);
              setCollecting(true);
            }}
          >
            {collecting ? 'Pulling' : `${BATCH.toLocaleString('en-US')} more trips`}
          </ActionButton>
          <ActionButton onClick={() => setShown((v) => v + 1)}>Show another trip</ActionButton>
        </div>
        <LabeledSlider
          label="Time each way takes"
          value={logD}
          displayValue={`${sig(duration, 2)} ${kind === 'spring' ? 'relaxation times' : 'hop times'}`}
          min={-1}
          max={2}
          step={0.1}
          onValueChange={(v) => {
            setLogD(v);
            restart(kind, 10 ** v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${plusMinus(analysis.out[0], analysis.out[1], 2)} kT`} label={`average put in going out, ${n.toLocaleString('en-US')} trips`} tone="rose" />
          <DemoStat value={`${plusMinus(-analysis.back[0], analysis.back[1], 2)} kT`} label="average got back coming home" tone="cyan" />
          <DemoStat value={Number.isFinite(crossing) ? `${fixed(crossing, 2)} kT` : '—'} label={`where the two cross; ΔF = ${fixed(dF, 2)}`} tone="emerald" />
          <DemoStat value={Number.isFinite(fit.slope) ? plusMinus(fit.slope, fit.error, 2) : '—'} label="slope of the log ratio; Crooks says 1" tone="teal" />
        </div>
        <DemoCallout>
          {points.length < 3
            ? 'So fast that what goes in and what comes back no longer overlap. Crooks’ law still holds, about trips too rare to have happened yet. Slow down, or take more trips.'
            : wasteOut + wasteBack < 0.8
              ? 'Slow enough, and you get back nearly what you put in: the two histograms all but coincide, at ΔF.'
              : `You put in ${fixed(wasteOut, 1)} kT too much going out, and get back ${fixed(wasteBack, 1)} kT too little coming home. Yet the histograms cross at ΔF, and their ratio is e to the (W − ΔF)/kT all along: time’s arrow, with a number on it.`}
        </DemoCallout>
        <Legend>
          <Key colour={OUT}>going out</Key>
          <Key colour={BACK}>coming home</Key>
          <Key colour={INK.free}>ΔF</Key>
          <Key colour={INK.measured}>log of the ratio, where both have runs</Key>
          <Key colour={INK.exact} dashed>
            Crooks, slope 1{kind === 'spring' ? '; exact Gaussians' : ''}
          </Key>
        </Legend>
        <DemoNote>
          The same two molecules as in the other tabs, in kT at 25 °C. Each trip out starts at equilibrium at the start, each trip home at equilibrium at the finish. Ratios are taken in bins {fixed(width, 2)} kT wide with at least eight runs of each kind, the
          error bars come from those counts, and the slope is a weighted fit. The trip drawn is one of many.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
