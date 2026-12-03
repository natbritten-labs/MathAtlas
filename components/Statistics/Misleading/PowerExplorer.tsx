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
  OptionGroup,
} from '@/components/shared/DemoControls';
import { normalPdf } from '@/lib/statistics/distributions';
import {
  addToCurse,
  alphaForCritical,
  criticalZ,
  curseSummary,
  differenceSe,
  isSignificant,
  newCurseTally,
  noncentrality,
  powerTwoSample,
  requiredSampleSize,
  requiredSampleSizeT,
  significantTheory,
  simulateEstimate,
} from '@/lib/statistics/power';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  INK,
  curvePoints,
  disc,
  drawAxes,
  drawBars,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  shadeUnder,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { clamp, count, dashedLine, fixed, percent } from './shared';

/**
 * Power, three ways. Top: the test statistic under the null and under the
 * alternative, with a critical line the reader drags. Middle: power against
 * sample size, with the sample needed for 80%. Bottom: 5,000 simulated
 * studies, showing that the ones reaching significance overstate the effect.
 */

const CURVE_HEIGHT = 290;
const POWER_HEIGHT = 240;
const CURSE_HEIGHT = 260;
const STUDIES = 5000;
const PER_FRAME = 100;
const BINS = 60;
const N_MIN = 2;
const N_MAX = 1000;
const ALPHA_MIN = 0.001;
const ALPHA_MAX = 0.2;
const TARGET = 0.8;
const COHEN = [
  { d: 0.2, name: 'small' },
  { d: 0.5, name: 'medium' },
  { d: 0.8, name: 'large' },
];
const N_TICKS = [2, 5, 10, 20, 50, 100, 200, 500, 1000];

// the sample-size slider is logarithmic, so small studies get as much room as large ones
const nFromSlider = (t: number) => Math.round(N_MIN * Math.pow(N_MAX / N_MIN, t / 100));
const sliderFromN = (n: number) => (100 * Math.log(n / N_MIN)) / Math.log(N_MAX / N_MIN);

function curvePlot(width: number, delta: number) {
  return makePlot(width, CURVE_HEIGHT, [-4.2, Math.max(6, delta + 4)], [0, 0.44], {
    left: 14,
    right: 14,
    top: 44,
    bottom: 40,
  });
}

function powerPlot(width: number) {
  return makePlot(width, POWER_HEIGHT, [Math.log10(N_MIN), Math.log10(N_MAX)], [0, 1.04], {
    left: 46,
    right: 16,
    top: 14,
    bottom: 40,
  });
}

/** A round tick spacing giving about `target` ticks across a range. */
function niceStep(range: number, target = 6): number {
  const raw = range / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const unit = raw / pow;
  return (unit < 1.5 ? 1 : unit < 3.5 ? 2 : unit < 7.5 ? 5 : 10) * pow;
}

function ticksBetween(lo: number, hi: number, step: number): number[] {
  const ticks: number[] = [];
  for (let k = Math.ceil(lo / step); k * step <= hi + 1e-9; k++) ticks.push(k * step);
  return ticks;
}

interface Sim {
  rng: Rng;
  estimates: Float64Array;
  done: number;
}

export function PowerExplorer() {
  const [d, setD] = useState(0.5);
  const [n, setN] = useState(20);
  const [alpha, setAlpha] = useState(0.05);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const draggingLine = useRef(false);
  const draggingN = useRef(false);

  const delta = noncentrality(d, n);
  const c = criticalZ(alpha);
  const se = differenceSe(n);
  const power = powerTwoSample(d, n, alpha);
  const needed = requiredSampleSize(d, alpha, TARGET);
  const neededT = requiredSampleSizeT(d, alpha, TARGET);
  const theory = significantTheory(d, n, alpha);

  // --- panel 1: the two curves ---
  const curveRef = useCanvas(
    (ctx, width) => {
      const plot = curvePlot(width, delta);
      const xMin = -4.2;
      const xMax = Math.max(6, delta + 4);
      const nullPdf = (z: number) => normalPdf(z);
      const altPdf = (z: number) => normalPdf(z, delta);
      drawAxes(ctx, plot, ticksBetween(-4, xMax, xMax > 16 ? 5 : xMax > 9 ? 2 : 1), [], {
        xLabel: 'test statistic z (difference in means ÷ its standard error)',
      });

      // under the alternative: power beyond the lines, a miss between them
      shadeUnder(ctx, plot, altPdf, c, xMax, INK.goodSoft);
      shadeUnder(ctx, plot, altPdf, xMin, -c, INK.goodSoft);
      shadeUnder(ctx, plot, altPdf, -c, c, INK.altSoft);
      // under the null: a false alarm beyond the lines
      shadeUnder(ctx, plot, nullPdf, c, xMax, INK.badSoft);
      shadeUnder(ctx, plot, nullPdf, xMin, -c, INK.badSoft);

      drawCurve(ctx, plot, curvePoints(altPdf, xMin, xMax, 240), INK.alt, 2);
      drawCurve(ctx, plot, curvePoints(nullPdf, xMin, xMax, 240), INK.null, 2);

      // the critical lines; the right-hand one carries a handle
      for (const side of [-1, 1]) {
        const px = plot.x(side * c);
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = side === 1 ? 2 : 1.25;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
      }
      const handleX = plot.x(c);
      disc(ctx, handleX, plot.top + 14, 7, INK.bad);
      disc(ctx, handleX, plot.top + 14, 3, INK.background);
      const roomOnRight = handleX < plot.left + plot.width - 96;
      label(
        ctx,
        `reject beyond ±${fixed(c, 2)}`,
        handleX + (roomOnRight ? 12 : -12),
        plot.top + 14,
        INK.bad,
        roomOnRight ? 'left' : 'right',
      );

      // names above the peaks, on separate rows so they never collide
      const nameX = (z: number, halfWidth: number) =>
        clamp(plot.x(z), plot.left + halfWidth, plot.left + plot.width - halfWidth);
      label(ctx, `if the true effect is d = ${fixed(d, 2)}`, nameX(delta, 70), 12, INK.alt, 'center');
      label(ctx, 'if there is no effect (null)', nameX(0, 72), 30, INK.null, 'center');
    },
    [delta, c, d],
  );

  const dragLine = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const z = Math.abs(curvePlot(e.currentTarget.clientWidth, delta).xInv(px));
    setAlpha(clamp(alphaForCritical(z), ALPHA_MIN, ALPHA_MAX));
  };

  // --- panel 2: power against sample size ---
  const powerRef = useCanvas(
    (ctx, width) => {
      const plot = powerPlot(width);
      const narrow = width < 480;
      drawAxes(
        ctx,
        plot,
        (narrow ? N_TICKS.filter((_, i) => i % 2 === 0) : N_TICKS).map(Math.log10),
        [0, 0.2, 0.4, 0.6, 0.8, 1],
        {
          xLabel: 'participants in each group, n (log scale)',
          fmtX: (v) => count(Math.pow(10, v)),
          fmtY: (v) => `${Math.round(100 * v)}%`,
        },
      );
      const curve = (effect: number) =>
        curvePoints((x) => powerTwoSample(effect, Math.pow(10, x), alpha), Math.log10(N_MIN), Math.log10(N_MAX), 200);

      // Cohen's small, medium and large effects for reference
      for (const ref of COHEN) {
        if (Math.abs(ref.d - d) < 0.03) continue;
        drawCurve(ctx, plot, curve(ref.d), INK.muted, 1);
        const half = 2 * (c / ref.d) ** 2; // roughly where this curve passes 50%
        if (half < N_MAX * 0.8) {
          label(ctx, `${ref.name} ${ref.d}`, plot.x(Math.log10(half)) + 6, plot.y(0.46), INK.dim);
        }
      }

      dashedLine(ctx, plot.left, plot.y(TARGET), plot.left + plot.width, plot.y(TARGET), INK.muted, 1);
      label(ctx, '80% power', plot.left + 6, plot.y(TARGET) - 9, INK.dim);

      if (d > 0) drawCurve(ctx, plot, curve(d), INK.good, 2.5);

      // the sample size that reaches 80%
      if (needed <= N_MAX) {
        const px = plot.x(Math.log10(needed));
        dashedLine(ctx, px, plot.y(TARGET), px, plot.top + plot.height, INK.good, 1.25);
        disc(ctx, px, plot.y(TARGET), 4, INK.good);
        const onRight = px < plot.left + plot.width - 120;
        label(
          ctx,
          `n = ${count(needed)} reaches 80%`,
          px + (onRight ? 8 : -8),
          plot.top + plot.height - 12,
          INK.good,
          onRight ? 'left' : 'right',
        );
      } else {
        label(
          ctx,
          Number.isFinite(needed) ? `80% needs n = ${count(needed)}, off the chart` : 'no effect: power stays at α',
          plot.left + plot.width - 6,
          plot.top + plot.height - 12,
          INK.good,
          'right',
        );
      }

      // the study as set on the sliders
      const sx = plot.x(Math.log10(n));
      const sy = plot.y(power);
      dashedLine(ctx, sx, sy, sx, plot.top + plot.height, INK.data, 1.25, [2, 3]);
      disc(ctx, sx, sy, 6, INK.data);
      disc(ctx, sx, sy, 2.5, INK.background);
      const above = power < 0.86;
      const onLeft = sx > plot.left + plot.width - 110;
      label(
        ctx,
        `n = ${count(n)}: power ${percent(power, 0)}`,
        sx + (onLeft ? -10 : 10),
        sy + (above ? -14 : 16),
        INK.data,
        onLeft ? 'right' : 'left',
      );
    },
    [d, n, alpha, power, needed, c],
  );

  const dragN = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const logN = powerPlot(e.currentTarget.clientWidth).xInv(px);
    setN(clamp(Math.round(Math.pow(10, logN)), N_MIN, N_MAX));
  };

  // --- panel 3: simulated studies; restarts when the study design changes ---
  const sim = useMemo<Sim>(
    () => ({
      rng: mulberry32(seed * 7919 + n * 31 + Math.round(d * 100)),
      estimates: new Float64Array(STUDIES),
      done: 0,
    }),
    [d, n, seed],
  );

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const stopAt = Math.min(STUDIES, sim.done + PER_FRAME);
      while (sim.done < stopAt && performance.now() - start < budgetMs) {
        sim.estimates[sim.done++] = simulateEstimate(sim.rng, d, n);
      }
      setTick((t) => t + 1);
      return sim.done < STUDIES;
    },
    sim.done < STUDIES,
    { budgetMs: 8 },
  );

  // significance depends on α, so the stored estimates are re-judged whenever the line moves
  const tally = newCurseTally();
  for (let i = 0; i < sim.done; i++) {
    addToCurse(tally, sim.estimates[i], isSignificant(sim.estimates[i], n, alpha), d);
  }
  const simulated = curseSummary(tally, d);
  const hasSignificant = tally.significant > 0;

  const curseRef = useCanvas(
    (ctx, width) => {
      let lo = d - 4.2 * se;
      const hi = d + 4.2 * se;
      // keep zero and the negative boundary in view while they are close enough to matter
      if (delta < 6) lo = Math.min(lo, -(c + 0.7) * se);
      const binWidth = (hi - lo) / BINS;
      const top = (1.25 * binWidth) / (se * Math.sqrt(2 * Math.PI));
      const plot = makePlot(width, CURSE_HEIGHT, [lo, hi], [0, top], { left: 14, right: 14, top: 44, bottom: 40 });
      const step = niceStep(hi - lo, width < 480 ? 4 : 7);
      const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
      drawAxes(ctx, plot, ticksBetween(lo, hi, step), [], {
        xLabel: 'estimated effect in each simulated study (standard deviations)',
        fmtX: (v) => fixed(v, digits),
      });

      const all = new Array<number>(BINS).fill(0);
      const significant = new Array<number>(BINS).fill(0);
      const bar = c * se;
      for (let i = 0; i < sim.done; i++) {
        const e = sim.estimates[i];
        const bin = Math.floor((e - lo) / binWidth);
        if (bin < 0 || bin >= BINS) continue;
        all[bin]++;
        if (Math.abs(e) > bar) significant[bin]++;
      }
      const edges = Array.from({ length: BINS + 1 }, (_, i) => lo + i * binWidth);
      const scale = sim.done ? 1 / sim.done : 0;
      drawBars(ctx, plot, edges, all.map((v) => v * scale), INK.estimateSoft);
      drawBars(ctx, plot, edges, significant.map((v) => v * scale), INK.estimate);

      // where significance begins, on each side
      for (const side of [-1, 1]) {
        const x = side * bar;
        if (x <= lo || x >= hi) continue;
        dashedLine(ctx, plot.x(x), plot.top, plot.x(x), plot.top + plot.height, INK.bad, 1.25, [3, 3]);
        label(
          ctx,
          side === 1 ? 'significant →' : '← significant',
          plot.x(x) + side * 6,
          plot.top + 10,
          INK.bad,
          side === 1 ? 'left' : 'right',
        );
      }

      // the truth
      const tx = plot.x(d);
      dashedLine(ctx, tx, 20, tx, plot.top + plot.height, INK.truth);
      label(ctx, `true effect ${fixed(d, 2)}`, clamp(tx, plot.left + 44, plot.left + plot.width - 44), 12, INK.truth, 'center');

      // the average of the significant estimates
      if (hasSignificant && d > 0) {
        const mx = plot.x(clamp(simulated.meanSignificant, lo, hi));
        const base = plot.top + plot.height;
        ctx.fillStyle = INK.estimate;
        ctx.beginPath();
        ctx.moveTo(mx, base);
        ctx.lineTo(mx - 7, base + 12);
        ctx.lineTo(mx + 7, base + 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx, base + 2);
        ctx.lineTo(mx, base + 2);
        ctx.stroke();
        label(
          ctx,
          `average significant estimate ${fixed(simulated.meanSignificant, 2)}`,
          clamp(mx, plot.left + 96, plot.left + plot.width - 96),
          30,
          INK.estimate,
          'center',
        );
      }
    },
    // the simulation fills in place; every render follows a tick or a control
    [sim, sim.done, d, n, alpha, simulated.meanSignificant],
  );

  const lowPower = power < 0.5;

  return (
    <DemoFrame>
      <canvas
        ref={curveRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: CURVE_HEIGHT }}
        role="img"
        aria-label={`Distribution of the test statistic with no effect and with a true effect of ${fixed(d, 2)} standard deviations at ${n} per group. Results beyond ${fixed(c, 2)} are significant; power is ${percent(power, 0)}.`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingLine.current = true;
          dragLine(e);
        }}
        onPointerMove={(e) => {
          if (draggingLine.current) dragLine(e);
        }}
        onPointerUp={() => {
          draggingLine.current = false;
        }}
        onPointerCancel={() => {
          draggingLine.current = false;
        }}
      />
      <canvas
        ref={powerRef}
        className="block w-full cursor-ew-resize touch-none border-t"
        style={{ height: POWER_HEIGHT }}
        role="img"
        aria-label={`Power against sample size for an effect of ${fixed(d, 2)} standard deviations. With ${n} per group the power is ${percent(power, 0)}.`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingN.current = true;
          dragN(e);
        }}
        onPointerMove={(e) => {
          if (draggingN.current) dragN(e);
        }}
        onPointerUp={() => {
          draggingN.current = false;
        }}
        onPointerCancel={() => {
          draggingN.current = false;
        }}
      />
      <canvas
        ref={curseRef}
        className="block w-full border-t"
        style={{ height: CURSE_HEIGHT }}
        role="img"
        aria-label={`Histogram of the estimated effect in ${count(sim.done)} simulated studies, with the significant ones highlighted.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="True effect size, d (in standard deviations)"
            value={d}
            displayValue={fixed(d, 2)}
            min={0}
            max={1.5}
            step={0.05}
            onValueChange={setD}
            tone="violet"
          />
          <LabeledSlider
            label="Sample size in each group, n"
            value={sliderFromN(n)}
            displayValue={count(n)}
            min={0}
            max={100}
            step={0.5}
            onValueChange={(t) => setN(nFromSlider(t))}
          />
          <LabeledSlider
            label="Significance level, α"
            value={alpha}
            displayValue={alpha < 0.01 ? fixed(alpha, 3) : fixed(alpha, 2)}
            min={ALPHA_MIN}
            max={ALPHA_MAX}
            step={0.001}
            onValueChange={setAlpha}
            tone="rose"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Cohen’s conventional effect sizes:</span>
          <OptionGroup
            aria-label="Cohen’s conventional effect sizes"
            value={d}
            onValueChange={setD}
            options={COHEN.map((ref) => ({ value: ref.d, label: `${ref.name} ${ref.d}`, tone: 'violet' as const }))}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(power)} label="power, 1 − β: chance a study like this detects the effect" tone="emerald" />
          <DemoStat value={percent(1 - power)} label="β: chance of a miss when the effect is real" tone="violet" />
          <DemoStat value={percent(alpha, alpha < 0.01 ? 1 : 0)} label="α: chance of a false alarm when there is no effect" tone="rose" />
          <DemoStat
            value={Number.isFinite(needed) ? count(needed) : '—'}
            label={
              Number.isFinite(needed)
                ? `per group for 80% power (${count(neededT)} for a t test, which must estimate the spread)`
                : 'per group for 80% power: no sample is large enough to detect nothing'
            }
            tone="emerald"
          />
          <DemoStat
            value={`${count(sim.done)} / ${count(STUDIES)}`}
            label="studies simulated at these settings"
            tone="amber"
          />
          <DemoStat
            value={sim.done ? percent(simulated.power) : '—'}
            label="of the simulated studies were significant"
            tone="amber"
          />
          <DemoStat
            value={hasSignificant && d > 0 ? `${fixed(simulated.exaggeration, 2)}×` : '—'}
            label={
              d > 0
                ? `average significant estimate ÷ true effect (exact value ${fixed(theory.exaggeration, 2)}×)`
                : 'average significant estimate ÷ true effect: undefined when the truth is zero'
            }
            tone="amber"
            alarming={hasSignificant && d > 0 && simulated.exaggeration > 1.25}
          />
          <DemoStat
            value={hasSignificant && d > 0 ? percent(simulated.typeS) : '—'}
            label={`of significant results point the wrong way (exact value ${d > 0 ? percent(theory.typeS) : '—'})`}
            tone="amber"
            alarming={hasSignificant && d > 0 && simulated.typeS > 0.01}
          />
        </div>

        <DemoCallout tone={d === 0 ? 'rose' : lowPower ? 'amber' : 'emerald'}>
          {d === 0 ? (
            <>
              With a true effect of exactly zero the two curves coincide. Every significant result is a false alarm,
              and they turn up in {percent(alpha, alpha < 0.01 ? 1 : 0)} of studies whatever the sample size.
            </>
          ) : lowPower ? (
            <>
              With {count(n)} in each group, a real effect of {fixed(d, 2)} is detected only {percent(power, 0)} of the
              time. To clear the bar at all, an estimate has to be at least {fixed(c * se, 2)}, which is{' '}
              {c * se > d ? 'larger than' : 'close to'} the truth, so the studies that reach significance report an
              effect {fixed(theory.exaggeration, 1)} times too big on average. A miss here says very little: it is the
              likeliest outcome even though the effect is real.
            </>
          ) : (
            <>
              With {count(n)} in each group, a real effect of {fixed(d, 2)} is detected {percent(power, 0)} of the
              time, and the significant estimates average {fixed(theory.exaggeration, 2)} times the truth.{' '}
              {power >= TARGET
                ? 'Nearly every study clears the bar, so selecting the significant ones hardly distorts the picture.'
                : 'Lower the sample size and watch the highlighted bars retreat to the right of the dashed line.'}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Top: the sky curve is where the test statistic falls if there is no effect, the violet curve where it falls
          if the effect is d. Drag the rose line: rose is the false-alarm area α, violet the misses β, emerald the
          power. Middle: power against sample size for this d (emerald), with Cohen’s small, medium and large effects
          in grey; drag the teal marker to change n. Bottom: each bar counts simulated studies by their estimated
          effect; solid amber ones were significant, the dashed white line is the truth and the amber triangle is the
          average of the significant estimates. The test is a two-sided z test with the standard deviation known, so
          the curves are exact.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
