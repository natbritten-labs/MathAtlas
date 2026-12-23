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
import {
  BiasSampler,
  PrimeRace,
  advanceBiasSampler,
  advancePrimeRace,
  advanceRaceEnvelope,
  biasEstimate,
  extendLZeroSearch,
  lZeroSearchState,
  makeBiasSampler,
  makePrimeRace,
  makeRaceEnvelope,
  raceCharacters,
  racePrediction,
  raceScale,
  raceWaves,
} from '@/lib/rh/l-functions';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline } from '../Explicit/shared';

/**
 * Primes in one residue class raced against the primes in the class of 1:
 * the sieved race up to ten million, the explicit formula's prediction of it
 * from the zeros of the L-functions of the modulus, and the same prediction
 * carried far beyond the sieve.
 */

/** The sieve runs to here. */
const LIMIT = 1e7;
const PER_DECADE = 120;
const LOG_LIMIT = 7;
/** The prediction is drawn from here on: below it the formula's error, of relative size 1/ln x, is large. */
const PREDICT_FROM = 100;
/** The long-run share is sampled with the zeros up to this height, the rest treated as Gaussian noise. */
const SAMPLER_HEIGHT = 150;
/** Sampling stops after this much of u = ln x. */
const SAMPLER_SPAN = 20000;
/** The width in u = ln x of the long-range window, and its columns. */
const WINDOW = 12;
const LONG_COLUMNS = 600;
const LONG_MAX = 600;
const MARGIN = { left: 50, right: 14, top: 18, bottom: 36 };
const OTHER_RUNNERS = ['#fb923c', '#a78bfa', '#2dd4bf'];

interface RaceChoice {
  id: string;
  q: number;
  runners: number[];
  /** Zeros of each L-function are found up to this height. */
  height: number;
  name: string;
}

const RACES: RaceChoice[] = [
  { id: 'mod4', q: 4, runners: [3], height: 300, name: '4k + 3 against 4k + 1' },
  { id: 'mod3', q: 3, runners: [2], height: 300, name: '3k + 2 against 3k + 1' },
  { id: 'mod8', q: 8, runners: [3, 5, 7], height: 200, name: 'Modulo 8: 3, 5 and 7 against 1' },
  { id: 'mod5', q: 5, runners: [2, 3, 4], height: 200, name: 'Modulo 5: 2, 3 and 4 against 1' },
];

/** Rubinstein and Sarnak's logarithmic densities (1994), given the generalised hypothesis (proved for these characters in 2026) and linear independence (a conjecture). */
const PUBLISHED: Record<string, string> = { '4:3': '0.9959…', '3:2': '0.9990…' };

const races = new Map<number, PrimeRace>();
const samplers = new Map<string, BiasSampler>();

function zerosReached(q: number): number {
  return raceCharacters(q).reduce((m, chi) => Math.min(m, lZeroSearchState(chi).reached), Infinity);
}

const power = (log10: number): string => (Number.isInteger(log10) ? `10^${log10}` : `10^${log10.toFixed(1)}`);

export function ThePrimeRace() {
  const [raceId, setRaceId] = useState('mod4');
  const choice = RACES.find((r) => r.id === raceId) ?? RACES[0];
  const { q } = choice;
  const [runnerChoice, setRunner] = useState(3);
  const runner = choice.runners.includes(runnerChoice) ? runnerChoice : choice.runners[0];
  const [reveal, setReveal] = useState(LOG_LIMIT);
  const [playing, setPlaying] = useState(false);
  const [showPrediction, setShowPrediction] = useState(true);
  const [heightChoice, setHeight] = useState(300);
  const height = Math.min(heightChoice, choice.height);
  const [windowStart, setWindowStart] = useState(14);
  const [, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  let race = races.get(q);
  if (mounted && !race) {
    race = makePrimeRace(q, LIMIT, PER_DECADE);
    races.set(q, race);
  }
  const filled = race?.filled ?? 0;
  const reached = mounted ? zerosReached(q) : 0;
  const zerosReady = reached >= choice.height;

  const waves = useMemo(() => (zerosReady ? raceWaves(q, runner, 1, height) : null), [zerosReady, q, runner, height]);
  const envelope = useMemo(
    () => (waves ? makeRaceEnvelope(waves, windowStart, windowStart + WINDOW, LONG_COLUMNS) : null),
    [waves, windowStart],
  );
  const samplerKey = `${q}:${runner}`;
  const sampler = useMemo(() => {
    if (!zerosReady) return null;
    let found = samplers.get(samplerKey);
    if (!found) {
      found = makeBiasSampler(raceWaves(q, runner, 1, SAMPLER_HEIGHT));
      samplers.set(samplerKey, found);
    }
    return found;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zerosReady, samplerKey]);
  const estimate = sampler ? biasEstimate(sampler) : null;
  const sampling = Boolean(sampler && estimate && !(estimate.span >= SAMPLER_SPAN));

  const busy = mounted && (!race?.done || !zerosReady || Boolean(envelope && envelope.done < LONG_COLUMNS) || sampling);
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const left = () => budgetMs - (performance.now() - start);
      const r = races.get(q);
      if (r && !r.done) advancePrimeRace(r, budgetMs);
      while (left() > 0) {
        const behind = raceCharacters(q).find((chi) => lZeroSearchState(chi).reached < choice.height);
        if (!behind) break;
        extendLZeroSearch(behind, 10);
      }
      if (envelope && envelope.done < LONG_COLUMNS && left() > 0) advanceRaceEnvelope(envelope, left());
      if (sampler && biasEstimate(sampler).span < SAMPLER_SPAN && left() > 0) advanceBiasSampler(sampler, left());
      setTick((t) => t + 1);
    },
    busy,
    { budgetMs: 10 },
  );

  useAnimationLoop((dt) => {
    setReveal((v) => {
      const next = Math.min(LOG_LIMIT, v + 0.7 * dt);
      if (next >= LOG_LIMIT) setPlaying(false);
      return next;
    });
  }, playing);

  /** The column whose right-hand end is the last at or below 10^reveal. */
  const lastColumn = Math.min(filled, Math.floor(reveal * PER_DECADE + 1e-9)) - 1;

  // The prediction at the end of every column from PREDICT_FROM on.
  const firstPredicted = Math.ceil(Math.log10(PREDICT_FROM) * PER_DECADE) - 1;
  const prediction = useMemo(() => {
    if (!waves || !race) return null;
    const out = new Float64Array(race.columnEnd.length);
    for (let k = firstPredicted; k < out.length; k++) out[k] = racePrediction(waves, Math.log(race.columnEnd[k]));
    return out;
  }, [waves, race, firstPredicted]);

  const correlation = useMemo(() => {
    if (!prediction || !race || !race.done) return NaN;
    const from = 3 * PER_DECADE - 1;
    const n = race.filled - from;
    let meanA = 0;
    let meanP = 0;
    for (let k = from; k < race.filled; k++) {
      meanA += (race.lead[k * q + runner] * raceScale(race.columnEnd[k])) / n;
      meanP += prediction[k] / n;
    }
    let cross = 0;
    let varA = 0;
    let varP = 0;
    for (let k = from; k < race.filled; k++) {
      const a = race.lead[k * q + runner] * raceScale(race.columnEnd[k]) - meanA;
      const p = prediction[k] - meanP;
      cross += a * p;
      varA += a * a;
      varP += p * p;
    }
    return cross / Math.sqrt(varA * varP);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prediction, race, race?.done, q, runner]);

  const colourOf = (a: number): string => (a === runner ? INK.prime : OTHER_RUNNERS[choice.runners.filter((r) => r !== runner).indexOf(a) % 3]);

  const raceRef = useCanvas(
    (ctx, width, heightPx) => {
      let lo = -0.6;
      let hi = 2.2;
      if (race) {
        for (let k = PER_DECADE - 1; k <= lastColumn; k++) {
          const scale = raceScale(race.columnEnd[k]);
          for (const a of choice.runners) {
            lo = Math.min(lo, race.leadMin[k * q + a] * scale);
            hi = Math.max(hi, race.leadMax[k * q + a] * scale);
          }
        }
      }
      const plot = makePlot(width, heightPx, [1, LOG_LIMIT], [lo - 0.15, hi + 0.15], MARGIN);
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], niceTicks(lo, hi, 5), {
        xLabel: 'x, on a logarithmic scale',
        fmtX: (v) => power(v),
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[1, 0], [LOG_LIMIT, 0]], INK.axis, 1.2);
      if (!race) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      // The selected runner is drawn last, on top.
      const order = [...choice.runners.filter((a) => a !== runner), runner];
      for (const a of order) {
        const colour = colourOf(a);
        const pts: [number, number][] = [];
        ctx.strokeStyle = colour;
        ctx.globalAlpha = a === runner ? 0.45 : 0.25;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = PER_DECADE - 1; k <= lastColumn; k++) {
          const scale = raceScale(race.columnEnd[k]);
          const x = plot.x((k + 1) / PER_DECADE);
          // The range of the lead inside the column, so that a brief change of leader is not lost between samples.
          ctx.moveTo(x, plot.y(race.leadMin[k * q + a] * scale));
          ctx.lineTo(x, plot.y(race.leadMax[k * q + a] * scale));
          pts.push([(k + 1) / PER_DECADE, race.lead[k * q + a] * scale]);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        drawCurve(ctx, plot, pts, colour, a === runner ? 1.8 : 1.1);
      }
      if (showPrediction && prediction) {
        const pts: [number, number][] = [];
        for (let k = firstPredicted; k <= lastColumn; k++) pts.push([(k + 1) / PER_DECADE, prediction[k]]);
        drawCurve(ctx, plot, pts, INK.zero, 1.5);
      }
      // Every change of leader between the selected runner and the 1s.
      ctx.strokeStyle = INK.error;
      ctx.lineWidth = 1.5;
      for (const p of race.changes[runner]) {
        const lx = Math.log10(p);
        if (lx > reveal) break;
        const x = plot.x(lx);
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0) - 7);
        ctx.lineTo(x, plot.y(0) + 7);
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, `(π(x; ${q}, a) − π(x; ${q}, 1)) · ln x / √x`, plot.left + 4, plot.top + 10, INK.dim);
    },
    [race, filled, lastColumn, reveal, runner, raceId, prediction, showPrediction],
  );

  const envelopeDone = envelope?.done ?? 0;
  const longRef = useCanvas(
    (ctx, width, heightPx) => {
      let lo = -0.5;
      let hi = 2.2;
      if (envelope) {
        for (let c = 0; c < envelopeDone; c++) {
          lo = Math.min(lo, envelope.min[c]);
          hi = Math.max(hi, envelope.max[c]);
        }
      }
      const plot = makePlot(width, heightPx, [windowStart, windowStart + WINDOW], [lo - 0.15, hi + 0.15], MARGIN);
      const ticks: number[] = [];
      for (let k = Math.ceil(windowStart / Math.LN10); k * Math.LN10 <= windowStart + WINDOW; k++) ticks.push(k * Math.LN10);
      drawAxes(ctx, plot, ticks, niceTicks(lo, hi, 5), {
        xLabel: 'x, on a logarithmic scale',
        fmtX: (v) => power(Math.round(v / Math.LN10)),
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[windowStart, 0], [windowStart + WINDOW, 0]], INK.axis, 1.2);
      if (envelope) {
        const columnWidth = plot.width / LONG_COLUMNS;
        ctx.lineWidth = Math.max(1, columnWidth + 0.3);
        ctx.strokeStyle = INK.zero;
        ctx.beginPath();
        for (let c = 0; c < envelopeDone; c++) {
          const x = plot.left + (c + 0.5) * columnWidth;
          ctx.moveTo(x, plot.y(envelope.max[c]));
          ctx.lineTo(x, plot.y(envelope.min[c]) + 1);
        }
        ctx.stroke();
        // Where the prediction dips below zero the 1s are ahead.
        ctx.strokeStyle = INK.error;
        ctx.lineWidth = Math.max(2, columnWidth + 1);
        ctx.beginPath();
        for (let c = 0; c < envelopeDone; c++) {
          if (envelope.min[c] >= 0) continue;
          const x = plot.left + (c + 0.5) * columnWidth;
          ctx.moveTo(x, plot.y(0));
          ctx.lineTo(x, plot.y(envelope.min[c]));
          ctx.moveTo(x, plot.top + plot.height - 8);
          ctx.lineTo(x, plot.top + plot.height);
        }
        ctx.stroke();
      }
      if (race && Math.log(LIMIT) > windowStart) {
        const pts: [number, number][] = [];
        for (let k = PER_DECADE - 1; k < filled; k++) {
          const u = Math.log(race.columnEnd[k]);
          if (u >= windowStart) pts.push([u, race.lead[k * q + runner] * raceScale(race.columnEnd[k])]);
        }
        drawCurve(ctx, plot, pts, INK.prime, 1.6);
        hairline(ctx, plot, Math.log(LIMIT), INK.dim);
        if (plot.x(Math.log(LIMIT)) < plot.left + plot.width - 90) {
          label(ctx, 'the sieve stops here', plot.x(Math.log(LIMIT)) + 6, plot.top + plot.height - 20, INK.dim);
        }
      }
      label(ctx, 'the prediction from zeros, carried on beyond the sieve', plot.left + 4, plot.top + 10, INK.dim);
    },
    [envelope, envelopeDone, windowStart, race, filled, runner],
  );

  // --- Readouts ----------------------------------------------------------------------
  const column = Math.max(0, lastColumn);
  const xNow = race && lastColumn >= 0 ? race.columnEnd[column] : 10;
  const leadNow = race && lastColumn >= 0 ? race.lead[column * q + runner] : 0;
  const changes = race?.changes[runner] ?? [];
  const firstChange = changes[0];
  const total = race ? race.aheadLog[runner] + race.behindLog[runner] : 0;
  const tied = race ? Math.log(Math.max(2, race.lastPrime) / 2) - total : 0;
  const share = race && race.lastPrime > 2 ? race.aheadLog[runner] / (total + tied) : NaN;
  let dips = 0;
  if (envelope) for (let c = 0; c < envelopeDone; c++) if (envelope.min[c] < 0 && (c === 0 || envelope.min[c - 1] >= 0)) dips++;
  const bias = waves?.bias ?? NaN;
  const published = PUBLISHED[samplerKey];

  let story: React.ReactNode;
  if (raceId === 'mod4') {
    story = (
      <>
        Every prime after 2 is 1 or 3 more than a multiple of 4, and Dirichlet’s theorem says the two kinds are equally
        common. Yet the 3s lead almost all the way: the 1s first get in front at x = 26,861, for a single prime, and next
        near 616,841. The fuchsia curve never counts the primes in either class. It is built from{' '}
        {waves ? grouped(waves.gamma.length) : 'the'} zeros of L(s, χ) for the character modulo 4, riding on a term
        close to 1 that comes from the squares of primes. In the lower chart it dips below zero just past the end of the
        sieve, near 12.3 million, where the 1s are known to lead again (from 12,306,137).
      </>
    );
  } else if (raceId === 'mod3') {
    story = (
      <>
        Modulo 3 the 2s lead the 1s all the way to ten million and far beyond. The 1s first take the lead at
        x = 608,981,813,029, found by Carter Bays and Richard Hudson in 1978. That is sixty thousand times further than
        this sieve goes, so it cannot be checked here. The lead of the 1s there is a handful of primes, too fine a
        detail for a few hundred zeros to resolve.
      </>
    );
  } else if (raceId === 'mod8') {
    story = (
      <>
        Modulo 8 the square of every odd number is 1, so 1 is the only class that contains squares, and it trails all
        three of the others. Each of the three curves has bias 1 and its own mixture of waves, from the zeros of three
        different L-functions.
      </>
    );
  } else {
    story =
      runner === 4 ? (
        <>
          Modulo 5 the squares are 1 and 4. Racing 4 against 1 pits two classes of squares against each other: the bias
          is 0, the prediction wanders either side of zero, and the lead changes hands often.
        </>
      ) : (
        <>
          Modulo 5 the squares are 1 and 4, and each has two square roots among the four classes. A non-square such as{' '}
          {runner} leads 1 with bias ½, half the bias of the other races, so the 1s get in front more often: about one
          part in twenty of the time, on a logarithmic scale.
        </>
      );
  }

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={raceRef}
          className="h-[320px] w-full sm:h-[360px]"
          role="img"
          aria-label={`The lead of the primes congruent to ${runner} modulo ${q} over those congruent to 1, scaled by ln x over the square root of x, for x up to ${power(reveal)}, with the prediction from zeros`}
        />
        <canvas
          ref={longRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={`The predicted lead for x between e to the ${windowStart} and e to the ${windowStart + WINDOW}, with ${dips} dips below zero`}
        />
      </div>
      <DemoControls>
        {busy && (!race?.done || !zerosReady) && (
          <Progress
            fraction={0.5 * ((race?.position ?? 0) / LIMIT) + 0.5 * Math.min(1, reached / choice.height)}
            name="Sieving and finding zeros"
          >
            {race?.done ? `zeros up to height ${Math.min(reached, choice.height)}` : `sieved to ${grouped(race?.position ?? 0)}`}
          </Progress>
        )}
        <OptionGroup
          aria-label="Which race"
          options={RACES.map((r) => ({ value: r.id, label: r.name }))}
          value={raceId}
          onValueChange={(id) => {
            setRaceId(id);
            setPlaying(false);
            setReveal(LOG_LIMIT);
          }}
        />
        {choice.runners.length > 1 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Runner compared with the zeros</span>
            <OptionGroup
              aria-label="Runner compared with the zeros"
              options={choice.runners.map((a) => ({ value: a, label: `${q}k + ${a}` }))}
              value={runner}
              onValueChange={setRunner}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && reveal >= LOG_LIMIT) setReveal(1);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : reveal >= LOG_LIMIT ? 'Run the race again' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setReveal(1);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={showPrediction} onPressedChange={setShowPrediction}>
            Prediction from zeros
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Race run up to x"
            value={reveal}
            displayValue={`x = ${grouped(10 ** reveal)}`}
            min={1}
            max={LOG_LIMIT}
            step={0.01}
            onValueChange={(v) => {
              setPlaying(false);
              setReveal(v);
            }}
          />
          <LabeledSlider
            label={`Zeros used, up to height T (cap ${choice.height})`}
            value={height}
            displayValue={`T = ${height}${waves ? `: ${grouped(waves.gamma.length)} zeros` : ''}`}
            min={20}
            max={choice.height}
            step={10}
            onValueChange={setHeight}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${leadNow < 0 ? '−' : leadNow > 0 ? '+' : ''}${grouped(Math.abs(leadNow))}`}
            label={`lead of the ${runner}s over the 1s at x = ${grouped(xNow)}`}
            tone="amber"
            alarming={leadNow < 0}
          />
          <DemoStat
            value={firstChange ? grouped(firstChange) : race?.done ? 'none' : '…'}
            label={`first change of leader (sieve to ${power(LOG_LIMIT)})`}
            tone="rose"
          />
          <DemoStat value={race?.done ? grouped(race.changeCount[runner]) : '…'} label="changes of leader in all" tone="rose" />
          <DemoStat
            value={race?.done ? `${fixed(100 * share, 1)}%` : '…'}
            label={`of the sieved race, measured in ln x from x = 2, with the ${runner}s strictly ahead (early ties count against)`}
            tone="amber"
          />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <LabeledSlider
          label="Long-range window starts at ln x ="
          value={windowStart}
          displayValue={`x from ${power(windowStart / Math.LN10)} to ${power((windowStart + WINDOW) / Math.LN10)}`}
          min={4}
          max={LONG_MAX}
          step={2}
          onValueChange={setWindowStart}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(bias) ? fixed(bias, 1) : '…'} label="bias: the constant the waves ride on" />
          <DemoStat
            value={Number.isFinite(correlation) ? fixed(correlation, 3) : '…'}
            label={`correlation of prediction and sieve, ${power(3)} to ${power(LOG_LIMIT)}`}
          />
          <DemoStat
            value={estimate && Number.isFinite(estimate.error) ? `${fixed(estimate.fraction, 4)} ± ${estimate.error.toFixed(4)}` : '…'}
            label={`share of all time ahead, sampled here over ${estimate ? grouped(estimate.span) : 0} units of ln x`}
          />
          <DemoStat
            value={published ?? `${dips}`}
            label={published ? 'the same share, Rubinstein and Sarnak (1994)' : 'dips below zero in the long-range window'}
            tone="emerald"
          />
        </div>
        <Legend>
          <Key colour={INK.prime}>the sieved race</Key>
          {choice.runners
            .filter((a) => a !== runner)
            .map((a) => (
              <Key key={a} colour={colourOf(a)}>
                {q}k + {a}, sieved
              </Key>
            ))}
          <Key colour={INK.zero}>predicted from zeros</Key>
          <Key colour={INK.error}>the 1s in front</Key>
        </Legend>
        <DemoNote>
          Both charts show the lead divided by √x/ln x, the size the explicit formula says it should have. Amber is counted
          by a sieve up to ten million (the cap), with a faint band for its range between samples and a rose tick at each
          change of leader. Fuchsia is the formula: a constant for the squares of primes, plus one wave for each zero of
          each L-function of the modulus found on the critical line up to height T. In the lower chart the fuchsia band is
          the range of the prediction within each pixel, and rose marks where it dips below zero. The share of all time is
          sampled from the limiting formula with the zeros up to height {SAMPLER_HEIGHT}, the higher ones treated as
          Gaussian noise of the right size; like Rubinstein and Sarnak’s figure it assumes the generalised Riemann
          hypothesis and that the zeros’ heights are linearly independent. The first was proved for these L-functions in November 2026; the second is still a
          conjecture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
