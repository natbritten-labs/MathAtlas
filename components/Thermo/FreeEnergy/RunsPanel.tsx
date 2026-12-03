'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, plusMinus, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { meanWithError } from '@/lib/thermo/brownian';
import { PULLS, beadPlace, groupedJarzynski, jarzynski, meanPullWork, movePull, pullDeltaF, pullOnce, pullSteps, pullStops, springWorkDensity, startPull, type PullKind, type PullRun } from '@/lib/thermo/free-energy';
import { drawBars, errorDot, line, useVisible } from '../Gas/shared';
import { useDrag, useRedraw } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { KINDS } from './pullKinds';

/** Thousands of pulls at one speed: the scatter of the work, its average, and Jarzynski's other average. */

const LANES = 16;
const FILM = 2.6; // s
const FIRST_BATCH = 1500;
const BATCH = 4000;
const MOST = 40_000;
const BINS = 64;

function make(kind: PullKind, duration: number, seed: number) {
  const rng = makeRng(seed);
  return {
    kind,
    duration,
    seed,
    rng,
    works: [] as number[],
    goal: FIRST_BATCH,
    lanes: Array.from({ length: LANES }, () => startPull(kind, PULLS[kind].from, rng)) as PullRun[],
    stops: pullStops(kind, duration, rng),
    step: 0,
    filmed: 0,
  };
}

export function RunsPanel() {
  const [kind, setKind] = useState<PullKind>('spring');
  const [logD, setLogD] = useState(1);
  const [zeta, setZeta] = useState(1);
  const [collecting, setCollecting] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const duration = 10 ** logD;
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make('spring', 10, 6);
  const s = sim.current;
  const { from, to } = PULLS[kind];
  const dF = pullDeltaF(kind);
  const meanExact = useMemo(() => meanPullWork(kind, duration), [kind, duration]);

  const restart = (k: PullKind, d: number) => {
    sim.current = make(k, d, s.seed + 1);
    setCollecting(true);
    redraw();
  };

  useChunkedLoop(
    (budget) => {
      const r = sim.current!;
      const end = performance.now() + budget;
      while (performance.now() < end && r.works.length < r.goal) for (let i = 0; i < 20; i++) r.works.push(pullOnce(r.kind, r.duration, r.rng));
      redraw();
      return r.works.length < r.goal;
    },
    collecting && visible,
    { budgetMs: 8, onDone: () => setCollecting(false) },
  );
  // A few of the runs as a film, all starting together, over and over.
  useAnimationLoop((dt) => {
    const steps = s.stops.length;
    s.filmed += dt;
    const want = Math.min(steps, Math.floor((s.filmed / FILM) * steps));
    while (s.step < want) {
      const at = from + (to - from) * s.stops[s.step++];
      for (const r of s.lanes) movePull(r, at, s.duration / (steps - 1), s.rng);
    }
    if (s.step >= steps && s.filmed > FILM + 0.9) {
      for (const r of s.lanes) s.works.push(r.work);
      s.lanes = Array.from({ length: LANES }, () => startPull(s.kind, from, s.rng));
      s.stops = pullStops(s.kind, s.duration, s.rng);
      s.step = 0;
      s.filmed = 0;
    }
    if (s.step < steps) redraw();
  }, visible && !collecting && s.works.length < MOST);

  const n = s.works.length;
  const [mean, error] = meanWithError(s.works);
  const estimate = jarzynski(s.works);
  const luckyCount = s.works.reduce((c, w) => c + (w < dF ? 1 : 0), 0);
  const veryLucky = s.works.reduce((c, w) => c + (w < dF - zeta ? 1 : 0), 0);
  // How few runs carry half of Jarzynski's average.
  const carriers = useMemo(() => {
    if (n === 0) return NaN;
    const weights = s.works.map((w) => Math.exp(dF - w)).sort((a, b) => b - a);
    const total = weights.reduce((a, b) => a + b, 0);
    let sum = 0;
    let k = 0;
    while (k < weights.length && sum < total / 2) sum += weights[k++];
    return k;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, kind, duration]);

  const lanesRef = useCanvas(
    (ctx, w, h) => {
      const x0 = 16;
      const right = w - 88;
      const [lo, hi] = kind === 'spring' ? [-22, to + 8] : [-2, to + 2];
      const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * (right - x0);
      const gap = (h - 18) / LANES;
      const at = s.lanes[0].at;
      line(ctx, X(at), 6, X(at), h - 12, INK.work, 2);
      label(ctx, 'trap', X(at), h - 7, INK.work, 'center');
      label(ctx, 'work, kT', w - 10, h - 7, INK.dim, 'right');
      s.lanes.forEach((r, i) => {
        const y = 8 + (i + 0.5) * gap;
        line(ctx, X(0), y, X(beadPlace(kind, r.x)), y, 'rgba(167, 139, 250, 0.5)', 1.5);
        line(ctx, X(beadPlace(kind, r.x)), y, X(at), y, 'rgba(251, 191, 36, 0.25)', 1, [2, 3]);
        disc(ctx, X(beadPlace(kind, r.x)), y, Math.min(4, gap * 0.36), INK.energy);
        label(ctx, fixed(r.work, 1), w - 10, y, r.work < dF && s.step >= s.stops.length ? INK.other : INK.text, 'right', '10px ui-monospace, monospace');
      });
    },
    [tick, kind, logD],
  );

  const range = useMemo((): [number, number] => {
    const waste = meanExact - dF;
    const sd = Math.sqrt(2 * waste + 0.2);
    return [Math.min(dF - waste - 2.5 * sd, dF - 3), Math.max(meanExact + 4 * sd, dF + 5)];
  }, [meanExact, dF]);
  const histPlot = (w: number, h: number, top: number) => makePlot(w, h, range, [0, top], { left: 16, right: 14, top: 26, bottom: 38 });
  const histRef = useCanvas(
    (ctx, w, h) => {
      const [lo, hi] = range;
      const width = (hi - lo) / BINS;
      const plain = new Float64Array(BINS);
      const weighted = new Float64Array(BINS);
      let total = 0;
      for (const v of s.works) {
        const e = Math.exp(dF - v);
        total += e;
        const b = Math.floor((v - lo) / width);
        if (b < 0 || b >= BINS) continue;
        plain[b] += 1 / (n * width);
        weighted[b] += e;
      }
      for (let b = 0; b < BINS; b++) weighted[b] = total > 0 ? weighted[b] / (total * width) : 0;
      const top = Math.max(1e-6, ...plain) * 1.4;
      const plot = histPlot(w, h, top);
      const gap = hi - lo > 50 ? 10 : hi - lo > 24 ? 5 : 2;
      const ticks: number[] = [];
      for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) ticks.push(v);
      drawAxes(ctx, plot, ticks, [], { xLabel: 'work of a pull, kT' });
      if (n > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        drawBars(ctx, plot, weighted, lo, hi, INK.free, 0.55);
        drawBars(ctx, plot, plain, lo, hi, INK.measured, 0.6);
        ctx.restore();
      }
      if (kind === 'spring') {
        const f = springWorkDensity(duration);
        drawCurve(ctx, plot, Array.from({ length: 161 }, (_, i) => {
          const v = lo + ((hi - lo) * i) / 160;
          return [v, f(v)];
        }), INK.exact, 2, [6, 4]);
      }
      line(ctx, plot.x(dF), plot.top, plot.x(dF), plot.top + plot.height, INK.free, 2.5);
      label(ctx, 'ΔF', plot.x(dF), 14, INK.free, 'center');
      if (n > 0) {
        line(ctx, plot.x(mean), plot.top, plot.x(mean), plot.top + plot.height, INK.work, 2.5);
        label(ctx, 'average', Math.max(plot.x(mean), plot.x(dF) + 42), 14, INK.work, 'center');
      }
      const z = plot.x(dF - zeta);
      line(ctx, z, plot.top, z, plot.top + plot.height, INK.other, 1.5, [3, 3]);
      label(ctx, 'drag', z - 5, plot.top + 10, INK.other, 'right');
    },
    [tick, kind, logD, zeta, range],
  );
  const drag = useDrag((px) => {
    const el = histRef.current;
    if (el) setZeta(Math.round(clamp(dF - histPlot(el.clientWidth, el.clientHeight, 1).xInv(px), 0, 8) * 10) / 10);
  });

  const growthRef = useCanvas(
    (ctx, w, h) => {
      const sizes: number[] = [];
      for (let k = 1; k * 4 <= Math.max(4, n); k *= 4) sizes.push(k);
      const points = sizes.map((k) => ({ k, ...groupedJarzynski(s.works, k) }));
      const hi = Math.max(dF + 2, meanExact + Math.sqrt(2 * (meanExact - dF)) + 0.5);
      const lo = dF - Math.max(1.5, 0.35 * (hi - dF));
      const plot = makePlot(w, h, [-0.2, Math.log10(MOST)], [lo, hi], { left: 46, right: 14, top: 14, bottom: 38 });
      const gap = hi - lo > 20 ? 5 : hi - lo > 8 ? 2 : 1;
      const ticks: number[] = [];
      for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) ticks.push(v);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], ticks, { xLabel: 'number of runs averaged', yLabel: 'estimate, kT', fmtX: (v) => (10 ** v).toLocaleString('en-US') });
      line(ctx, plot.left, plot.y(dF), plot.left + plot.width, plot.y(dF), INK.free, 2, []);
      line(ctx, plot.left, plot.y(meanExact), plot.left + plot.width, plot.y(meanExact), INK.work, 1.5, [2, 3]);
      for (const p of points) errorDot(ctx, plot, Math.log10(p.k), p.mean, p.spread, INK.measured, 4);
      // The estimate as the runs came in.
      const path: [number, number][] = [];
      let sum = 0;
      for (let i = 0; i < n; i++) {
        sum += Math.exp(dF - s.works[i]);
        if (i < 20 || i % Math.ceil(i / 40) === 0) path.push([Math.log10(i + 1), dF - Math.log(sum / (i + 1))]);
      }
      drawCurve(ctx, plot, path, INK.accent, 1.75);
    },
    [tick, kind, logD],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={lanesRef} className="h-[280px] w-full md:row-span-2 md:h-full" role="img" aria-label="Sixteen molecules being pulled at once, with the work done on each." />
        <canvas ref={histRef} className="h-[250px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Histogram of work over all runs, and weighted by e to the minus W, with the free energy difference." {...drag} />
        <canvas ref={growthRef} className="h-[230px] w-full" role="img" aria-label="Jarzynski’s estimate of the free energy difference against the number of runs." />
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
            {collecting ? 'Pulling' : `${BATCH.toLocaleString('en-US')} more pulls`}
          </ActionButton>
          <ActionButton onClick={() => restart(kind, duration)}>Start again</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Time each pull takes"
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
          <LabeledSlider label="How lucky to look for: work below ΔF by" value={zeta} displayValue={`${fixed(zeta, 1)} kT`} min={0} max={8} step={0.1} onValueChange={setZeta} tone="emerald" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${plusMinus(mean, error, 2)} kT`} label={`average work of ${n.toLocaleString('en-US')} pulls; exact ${fixed(meanExact, 2)}`} tone="amber" />
          <DemoStat value={`${fixed(dF, 2)} kT`} label={`ΔF; the average wastes ${fixed(meanExact - dF, 2)}`} tone="emerald" />
          <DemoStat value={n > 0 ? `${fixed(estimate, 2)} kT` : '—'} label="Jarzynski: −ln of the average of e^{−W}" tone="rose" />
          <DemoStat value={n > 0 ? `${carriers.toLocaleString('en-US')} of ${n.toLocaleString('en-US')}` : '—'} label="runs that carry half of that average" />
          <DemoStat value={n > 0 ? `${fixed((100 * luckyCount) / n, 1)}%` : '—'} label="of pulls cost less than ΔF" />
          <DemoStat value={n > 0 ? `${fixed((100 * veryLucky) / n, 2)}%` : '—'} label={`cost less by ${fixed(zeta, 1)} kT or more; never above e^{−${fixed(zeta, 1)}} = ${fixed(100 * Math.exp(-zeta), zeta > 4 ? 2 : 1)}% in the long run`} />
        </div>
        <DemoCallout>
          {meanExact - dF > 5
            ? 'Far too fast. The runs that matter, under the green bars, are ones that almost never happen, so the estimate stays high and jumps down whenever one does. The equality still holds, and you would have to wait for the luck.'
            : meanExact - dF > 0.5
              ? 'The average costs more than ΔF, as the second law says. But weigh each run by e to the minus W, and the cheap ones count for more, by exactly enough: that average gives ΔF, at any speed.'
              : 'Slow. The scatter has shrunk, the waste with it, and every pull costs nearly ΔF. This is the only case the old thermodynamics could speak of.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>all runs; estimates from groups of runs, and their spread</Key>
          <Key colour={INK.free}>ΔF, and runs weighted by e to the −W</Key>
          <Key colour={INK.work}>average work</Key>
          <Key colour={INK.accent}>estimate as runs come in</Key>
          {kind === 'spring' && (
            <Key colour={INK.exact} dashed>
              exact Gaussian
            </Key>
          )}
        </Legend>
        <DemoNote>
          Works in kT. Each run starts at equilibrium and is cut into {pullSteps(kind, duration)} steps, with the trap moved and the molecule then followed exactly; Jarzynski’s equality holds exactly for such a run. A relaxation time of the springy molecule is about 0.13 ms for a bead of half a micrometre in water; the hairpin’s hop time varies widely from one molecule to another.
          The film of {LANES} runs goes into the count too.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
