'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  POPULATIONS,
  countCoverage,
  coverageRate,
  covers,
  drawSample,
  intervalFromSummary,
  rateBand,
  summarise,
  type MeanInterval,
  type MeanMethod,
  type PopulationName,
  type Summary,
} from '@/lib/statistics/intervals';
import { INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { clamp, count, dashedLine, fixed, percent } from './shared';

/**
 * The classic picture of a confidence interval, with the construction shown.
 * Top: the population and its true mean. Middle: one sample, its mean, and
 * the margin reaching out either side. Below: the last hundred intervals,
 * green where they caught μ and rose where they missed, and a running count.
 * The samples are kept, so changing the level or the method re-judges the
 * very same samples.
 */

const HEIGHT = 624;
const PAD = 16;
const X_LO = 4;
const X_HI = 16;
const CURVE = { top: 30, bottom: 108 };
const STRIP = { top: 118, bottom: 152 };
const BUILD_Y = 170;
const STACK_TOP = 196;
const ROW = 3.4;
const ROWS = 100;
const STACK_BOTTOM = STACK_TOP + ROWS * ROW;
const RATE_Y = 596;
const RATE_LO = 0.7;
const PREFILL = 100;
const MAX_SAMPLES = 100000;
const POPULATION_FILL = 'rgba(226, 232, 240, 0.13)';

type Shape = Exclude<PopulationName, 'uniform'>;

interface Shown {
  sample: Float64Array;
  summary: Summary;
}

interface Flight extends Shown {
  t: number;
  duration: number;
}

interface Sim {
  rng: Rng;
  means: Float64Array;
  sds: Float64Array;
  count: number;
  shown: Shown | null;
  flight: Flight | null;
  burst: number;
}

function takeSample(sim: Sim, shape: Shape, n: number): Shown {
  const sample = drawSample(sim.rng, POPULATIONS[shape], n);
  return { sample, summary: summarise(sample) };
}

function commit(sim: Sim, shown: Shown) {
  if (sim.count >= MAX_SAMPLES) return;
  sim.means[sim.count] = shown.summary.mean;
  sim.sds[sim.count] = shown.summary.sd;
  sim.count++;
  sim.shown = shown;
}

function startSim(seed: number, shape: Shape, n: number, prefill: number): Sim {
  const sim: Sim = {
    rng: mulberry32(seed),
    means: new Float64Array(MAX_SAMPLES),
    sds: new Float64Array(MAX_SAMPLES),
    count: 0,
    shown: null,
    flight: null,
    burst: 0,
  };
  for (let i = 0; i < prefill; i++) commit(sim, takeSample(sim, shape, n));
  return sim;
}

const METHOD_TEXT: Record<MeanMethod, { formula: string; multiplier: string }> = {
  'z-known': { formula: 'x̄ ± z*·σ/√n', multiplier: 'z*' },
  'z-plugin': { formula: 'x̄ ± z*·s/√n', multiplier: 'z*' },
  t: { formula: 'x̄ ± t*·s/√n', multiplier: 't*' },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeIn = (t: number) => t * t;

export function IntervalDance() {
  const [shape, setShape] = useState<Shape>('normal');
  const [n, setN] = useState(12);
  const [level, setLevel] = useState(0.95);
  const [method, setMethod] = useState<MeanMethod>('t');
  const [hidden, setHidden] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState({ epoch: 0, prefill: PREFILL });
  const [selected, setSelected] = useState<number | null>(null);
  const [, setFrame] = useState(0);

  const population = POPULATIONS[shape];
  const mu = population.mean;
  const sigma = population.sd;
  const sim = useMemo(() => startSim(1937 + run.epoch, shape, n, run.prefill), [shape, n, run]);

  useEffect(() => {
    setBusy(false);
    setSelected(null);
  }, [sim]);

  const full = sim.count + sim.burst >= MAX_SAMPLES;

  useAnimationLoop(
    (dt) => {
      if (sim.burst > 0) {
        const end = performance.now() + 8;
        let last: Shown | null = null;
        while (sim.burst > 0 && performance.now() < end) {
          for (let k = 0; k < 20 && sim.burst > 0; k++) {
            last = takeSample(sim, shape, n);
            commit(sim, last);
            sim.burst--;
          }
        }
        if (last) sim.shown = last;
      } else if (sim.flight) {
        sim.flight.t += dt / sim.flight.duration;
        if (sim.flight.t >= 1) {
          commit(sim, sim.flight);
          sim.flight = null;
        }
      }
      if (playing && !sim.flight && sim.burst === 0) {
        if (sim.count >= MAX_SAMPLES) setPlaying(false);
        else sim.flight = { ...takeSample(sim, shape, n), t: 0, duration: 0.8 };
      }
      if (!sim.flight && sim.burst === 0) setBusy(false);
      setFrame((f) => f + 1);
    },
    playing || busy,
  );

  const intervalOf = (summary: Summary): MeanInterval => intervalFromSummary(summary, n, level, method, sigma);
  const stored = (i: number): MeanInterval => intervalOf({ mean: sim.means[i], sd: sim.sds[i] });

  const total = sim.count;
  const tally = countCoverage(sim.means, sim.sds, total, n, level, method, mu, sigma);
  const rate = coverageRate(tally);
  const band = rateBand(tally.covered, Math.max(1, total));
  const picked = selected !== null && selected < total && selected >= total - ROWS ? selected : null;

  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    let top = 0;
    for (let i = 0; i <= 300; i++) {
      const x = X_LO + ((X_HI - X_LO) * i) / 300;
      const y = population.pdf(x);
      top = Math.max(top, y);
      pts.push([x, y]);
    }
    return { pts, top };
  }, [population]);

  const canvasRef = useCanvas(
    (ctx, width) => {
      const w = width - 2 * PAD;
      const xs = (v: number) => PAD + ((clamp(v, X_LO, X_HI) - X_LO) / (X_HI - X_LO)) * w;
      const yc = (d: number) => CURVE.bottom - (d / curve.top) * (CURVE.bottom - CURVE.top);
      const colourOf = (ci: MeanInterval) => (hidden ? INK.estimate : covers(ci, mu) ? INK.good : INK.bad);

      // ---- the population ------------------------------------------------------
      if (hidden) {
        label(ctx, 'The population is hidden: this is the statistician’s view', PAD, 13, INK.dim);
        label(ctx, 'μ = ?', width - PAD, 13, INK.dim, 'right');
      } else {
        label(ctx, 'The population', PAD, 13, INK.truth);
        label(ctx, `μ = ${fixed(mu, 0)}   σ = ${fixed(sigma, 0)}`, width - PAD, 13, INK.truth, 'right');
        ctx.beginPath();
        ctx.moveTo(xs(X_LO), CURVE.bottom);
        for (const [x, y] of curve.pts) ctx.lineTo(xs(x), yc(y));
        ctx.lineTo(xs(X_HI), CURVE.bottom);
        ctx.closePath();
        ctx.fillStyle = POPULATION_FILL;
        ctx.fill();
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        dashedLine(ctx, xs(mu), CURVE.top - 6, xs(mu), STACK_BOTTOM + 4, INK.truth);
      }

      // ---- axis under the stack ---------------------------------------------------
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, STRIP.bottom + 0.5);
      ctx.lineTo(width - PAD, STRIP.bottom + 0.5);
      ctx.moveTo(PAD, STACK_BOTTOM + 6.5);
      ctx.lineTo(width - PAD, STACK_BOTTOM + 6.5);
      ctx.stroke();
      for (let v = X_LO; v <= X_HI; v += 2) {
        const x = xs(v);
        ctx.beginPath();
        ctx.moveTo(x, STACK_BOTTOM + 6);
        ctx.lineTo(x, STACK_BOTTOM + 10);
        ctx.stroke();
        label(ctx, String(v), x, STACK_BOTTOM + 20, INK.dim, v === X_LO ? 'left' : v === X_HI ? 'right' : 'center');
      }

      // ---- the stack of intervals ------------------------------------------------
      const flight = sim.flight;
      const t = flight ? flight.t : 1;
      const dropping = flight ? easeIn(clamp((t - 0.78) / 0.22, 0, 1)) : 0;
      const shownRows = Math.min(ROWS, total);
      label(
        ctx,
        total > ROWS ? `The last ${ROWS} of ${count(total)} intervals, newest at the top` : `${count(total)} intervals, newest at the top`,
        PAD,
        STACK_TOP - 10,
        INK.dim,
      );
      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD, STACK_TOP - 2, w, STACK_BOTTOM - STACK_TOP + 4);
      ctx.clip();
      for (let row = 0; row < shownRows; row++) {
        const index = total - 1 - row;
        const ci = stored(index);
        const y = STACK_TOP + (row + dropping + 0.5) * ROW;
        const isPicked = index === picked;
        ctx.strokeStyle = colourOf(ci);
        ctx.globalAlpha = picked !== null && !isPicked ? 0.45 : 1;
        ctx.lineWidth = isPicked ? 4 : 2.2;
        ctx.beginPath();
        ctx.moveTo(xs(ci.lo), y);
        ctx.lineTo(xs(ci.hi), y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (isPicked) {
          disc(ctx, xs(ci.mean), y, 3.5, INK.truth);
          ctx.strokeStyle = INK.truth;
          ctx.lineWidth = 1;
          ctx.strokeRect(xs(ci.lo) - 3, y - 5, xs(ci.hi) - xs(ci.lo) + 6, 10);
        }
      }
      ctx.restore();

      // ---- the sample and the construction of its interval -----------------------
      const current: Shown | null = flight ?? sim.shown;
      label(ctx, `One sample of n = ${n}`, PAD, STRIP.top - 2, INK.data);
      if (current) {
        const fall = clamp(t / 0.35, 0, 1);
        const m = current.sample.length;
        const columns = new Map<number, number>();
        for (let i = 0; i < m; i++) {
          const v = current.sample[i];
          const px = xs(v);
          const column = Math.round(px / 5);
          const stack = columns.get(column) ?? 0;
          columns.set(column, stack + 1);
          const rest = STRIP.bottom - 4 - (stack % 6) * 5;
          const local = clamp((fall - 0.35 * (i / m)) / 0.65, 0, 1);
          if (local <= 0) continue;
          const from = hidden ? STRIP.top : yc(population.pdf(clamp(v, X_LO, X_HI)) * (((i * 0.618034) % 1) * 0.9 + 0.05));
          disc(ctx, px, lerp(from, rest, easeIn(local)), m > 60 ? 2 : 2.6, INK.data);
        }

        const ci = intervalOf(current.summary);
        const meanAlpha = clamp((t - 0.35) / 0.12, 0, 1);
        const reach = clamp((t - 0.5) / 0.22, 0, 1);
        const judged = t >= 0.76;
        if (meanAlpha > 0) {
          const y = lerp(BUILD_Y, STACK_TOP + 0.5 * ROW, dropping);
          const cx = xs(ci.mean);
          ctx.save();
          ctx.globalAlpha = meanAlpha * (1 - dropping);
          ctx.strokeStyle = INK.estimate;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, STRIP.top + 6);
          ctx.lineTo(cx, BUILD_Y + 6);
          ctx.stroke();
          ctx.restore();
          if (reach > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(PAD, 0, w, HEIGHT);
            ctx.clip();
            ctx.strokeStyle = judged ? colourOf(ci) : INK.estimate;
            ctx.lineWidth = lerp(4, 2.2, dropping);
            const lo = xs(lerp(ci.mean, ci.lo, reach));
            const hi = xs(lerp(ci.mean, ci.hi, reach));
            ctx.beginPath();
            ctx.moveTo(lo, y);
            ctx.lineTo(hi, y);
            if (dropping === 0) {
              ctx.moveTo(lo, y - 5);
              ctx.lineTo(lo, y + 5);
              ctx.moveTo(hi, y - 5);
              ctx.lineTo(hi, y + 5);
            }
            ctx.stroke();
            ctx.restore();
          }
          if (dropping === 0) {
            const right = cx > width / 2;
            const text =
              reach >= 1
                ? `${fixed(ci.lo)} to ${fixed(ci.hi)}`
                : reach > 0
                  ? `x̄ ± ${fixed(ci.critical, 2)} × ${fixed(ci.se, 2)}`
                  : `x̄ = ${fixed(ci.mean)}`;
            label(
              ctx,
              text,
              right ? xs(ci.lo) - 10 : xs(ci.hi) + 10,
              BUILD_Y,
              judged && reach >= 1 ? colourOf(ci) : INK.estimate,
              right ? 'right' : 'left',
            );
          }
        }
      }

      // ---- the running rate, with its own uncertainty ----------------------------
      const rx = (v: number) => PAD + ((clamp(v, RATE_LO, 1) - RATE_LO) / (1 - RATE_LO)) * w;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, RATE_Y + 0.5);
      ctx.lineTo(width - PAD, RATE_Y + 0.5);
      ctx.stroke();
      for (let v = 70; v <= 100; v += 5) {
        const x = rx(v / 100);
        ctx.beginPath();
        ctx.moveTo(x, RATE_Y - 3);
        ctx.lineTo(x, RATE_Y + 4);
        ctx.stroke();
        label(ctx, `${v}%`, x, RATE_Y + 14, INK.dim, v === 70 ? 'left' : v === 100 ? 'right' : 'center');
      }
      label(ctx, 'Share of intervals that caught μ so far', PAD, RATE_Y - 26, INK.dim);
      dashedLine(ctx, rx(level), RATE_Y - 16, rx(level), RATE_Y + 6, INK.truth, [4, 3]);
      label(ctx, `promised ${percent(level, 0)}`, rx(level) - 6, RATE_Y - 26, INK.truth, 'right');
      if (hidden) {
        label(ctx, '? (it cannot be counted without knowing μ)', rx(0.72), RATE_Y - 9, INK.estimate);
      } else if (total > 0) {
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx(band.lo), RATE_Y - 9);
        ctx.lineTo(rx(band.hi), RATE_Y - 9);
        ctx.moveTo(rx(band.lo), RATE_Y - 14);
        ctx.lineTo(rx(band.lo), RATE_Y - 4);
        ctx.moveTo(rx(band.hi), RATE_Y - 14);
        ctx.lineTo(rx(band.hi), RATE_Y - 4);
        ctx.stroke();
        disc(ctx, rx(rate), RATE_Y - 9, 4.5, INK.estimate);
      }
    },
    [sim, sim.count, sim.flight?.t, shape, n, level, method, hidden, picked, curve, rate, band.lo, band.hi],
  );

  const pickAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [, y] = pointerPos(e);
    if (y < STACK_TOP - 4 || y > STACK_BOTTOM + 4 || sim.flight || sim.burst > 0) return;
    const row = clamp(Math.floor((y - STACK_TOP) / ROW), 0, ROWS - 1);
    const index = total - 1 - row;
    if (index < 0) return;
    setPlaying(false);
    setSelected(index === picked ? null : index);
  };

  const findMiss = () => {
    setPlaying(false);
    const start = picked !== null ? picked - 1 : total - 1;
    for (let k = 0; k < ROWS; k++) {
      // search down the stack from the current pick, wrapping round to the top
      const span = Math.min(ROWS, total);
      const index = total - 1 - ((total - 1 - start + k) % span);
      if (index >= 0 && !covers(stored(index), mu)) {
        setSelected(index);
        return;
      }
    }
    setSelected(null);
  };

  const restart = (prefill: number) => {
    setPlaying(false);
    setRun((r) => ({ epoch: r.epoch + (prefill === 0 ? 1 : 0), prefill }));
  };

  const text = METHOD_TEXT[method];
  const latest = sim.shown ? intervalOf(sim.shown.summary) : null;
  const pickedInterval = picked !== null ? stored(picked) : null;
  const bandExcludes = total >= 400 && (level < band.lo || level > band.hi);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHT }}
        onPointerDown={pickAt}
        aria-label="A population curve with its true mean dashed; one sample as teal dots with its mean and margin of error; a stack of the last hundred confidence intervals, green where they contain the true mean and rose where they miss; and a scale showing the share of intervals that have covered so far"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Population</span>
          <OptionGroup<Shape>
            aria-label="Shape of the population"
            value={shape}
            onValueChange={(v) => {
              setShape(v);
              restart(PREFILL);
            }}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'skewed', label: 'Skewed' },
              { value: 'heavy', label: 'Heavy-tailed' },
            ]}
          />
          <span className="text-xs text-muted-foreground">Confidence level</span>
          <OptionGroup<number>
            aria-label="Confidence level"
            value={level}
            onValueChange={setLevel}
            options={[
              { value: 0.8, label: '80%' },
              { value: 0.9, label: '90%' },
              { value: 0.95, label: '95%' },
              { value: 0.99, label: '99%' },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Sample size n"
            value={n}
            min={2}
            max={100}
            onValueChange={(v) => {
              setN(v);
              restart(PREFILL);
            }}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Method</span>
            <OptionGroup<MeanMethod>
              aria-label="How the interval is built"
              value={method}
              onValueChange={setMethod}
              options={[
                { value: 'z-known', label: 'z, σ known' },
                { value: 'z-plugin', label: 'z, s plugged in' },
                { value: 't', label: 'Student’s t' },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={playing || busy || full}
            onClick={() => {
              setSelected(null);
              sim.flight = { ...takeSample(sim, shape, n), t: 0, duration: 4 };
              setBusy(true);
            }}
          >
            Step: one sample
          </ActionButton>
          <ActionButton
            disabled={full && !playing}
            onClick={() => {
              setSelected(null);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={full}
            onClick={() => {
              setSelected(null);
              sim.burst += Math.min(1000, MAX_SAMPLES - total - sim.burst);
              setBusy(true);
            }}
          >
            × 1,000
          </ActionButton>
          <ActionButton onClick={() => restart(0)}>Reset</ActionButton>
          <ActionButton tone="rose" disabled={hidden || busy || tally.covered === total} onClick={findMiss}>
            Find a miss
          </ActionButton>
          <ToggleButton
            pressed={hidden}
            onPressedChange={(v) => {
              setHidden(v);
              setSelected(null);
            }}
          >
            Hide the truth
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={count(total)} label="intervals so far" />
          <DemoStat tone="emerald" value={hidden ? '?' : count(tally.covered)} label="contain μ" />
          <DemoStat tone="rose" value={hidden ? '?' : count(total - tally.covered)} label="miss μ" />
          <DemoStat tone="amber" value={hidden || !total ? '?' : percent(rate)} label="share that contain μ" />
          <DemoStat
            tone="amber"
            value={hidden || !total ? '?' : `${fixed(100 * band.lo, 1)}–${percent(band.hi)}`}
            label="plausible long-run rate, given this many"
          />
          <DemoStat
            value={latest ? fixed(latest.critical, 3) : '—'}
            label={`${text.multiplier}, the multiplier in ${text.formula}`}
          />
        </div>
        <DemoCallout tone={hidden ? 'amber' : pickedInterval ? (covers(pickedInterval, mu) ? 'emerald' : 'rose') : 'teal'}>
          {hidden ? (
            <>
              This is what a statistician actually has: {pickedInterval ? 'one interval' : 'intervals'} and no dashed
              line.{' '}
              {pickedInterval && (
                <>
                  The interval you picked runs from <span className="font-mono">{fixed(pickedInterval.lo)}</span> to{' '}
                  <span className="font-mono">{fixed(pickedInterval.hi)}</span>.{' '}
                </>
              )}
              Nothing about a single bar says whether it is one of the hits or one of the misses. All that is known is
              how often the method that made it succeeds.
            </>
          ) : pickedInterval ? (
            <>
              This interval runs from <span className="font-mono">{fixed(pickedInterval.lo)}</span> to{' '}
              <span className="font-mono">{fixed(pickedInterval.hi)}</span>, and μ = {fixed(mu, 0)} is{' '}
              {covers(pickedInterval, mu) ? 'inside it' : 'outside it'}. There is no {percent(level, 0)} about it any
              more: the sample has been drawn, the numbers are fixed, and this interval{' '}
              {covers(pickedInterval, mu) ? 'contains μ' : 'does not contain μ'}. The {percent(level, 0)} belongs to the
              method that produced it, counted over all the bars.
            </>
          ) : total < 30 ? (
            <>
              Press Step to watch one interval being built: a sample falls, its mean x̄ is marked, and a margin reaches
              out on both sides. Then Play, or × 1,000, and watch the count.
            </>
          ) : (
            <>
              <span className="font-mono">{count(tally.covered)}</span> of{' '}
              <span className="font-mono">{count(total)}</span> intervals contain μ (
              <span className="font-mono">{percent(rate)}</span>). With this many, the long-run rate is plausibly
              anywhere from {percent(band.lo)} to {percent(band.hi)}
              {bandExcludes ? (
                <>
                  , which leaves out the promised {percent(level, 0)}.{' '}
                  {method === 'z-plugin'
                    ? 'Using s as if it were σ makes the bars too short when n is small. Switch to Student’s t, or raise n.'
                    : shape === 'normal'
                      ? 'For a normal population this method is exact, so a gap like this is chance and will close with more samples.'
                      : 'These methods assume a normal population. Away from one, the promise is only approximate, and it improves as n grows.'}
                </>
              ) : (
                <>, a range that includes the promised {percent(level, 0)}. Press × 1,000 to narrow it.</>
              )}{' '}
              {tally.missedLow + tally.missedHigh > 0 && (
                <>
                  Of the misses, {count(tally.missedLow)} fell entirely below μ and {count(tally.missedHigh)} entirely
                  above.
                </>
              )}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Slate-white: the population and its true mean μ (dashed), which the method never sees. Teal: one sample.
          Amber: the sample mean x̄ and the margin built around it. Each bar in the stack is one sample’s interval,
          emerald if it contains μ and rose if it does not; click a bar to inspect it. Changing the confidence level or
          the method re-judges the same samples, so you can watch the same bars stretch and change colour. Changing the
          population or n draws {PREFILL} new samples. The amber marker at the bottom is the share of hits so far, with
          a 95% Wilson band for the long-run rate.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
