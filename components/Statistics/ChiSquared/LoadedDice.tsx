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
import {
  chiSquaredRightTail,
  departurePerRoll,
  goodnessOfFitDraw,
  multinomial,
  pearsonContributions,
  rollFace,
  setProbability,
} from '@/lib/statistics/counts';
import { chiSquaredPdf, chiSquaredQuantile } from '@/lib/statistics/distributions';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  INK,
  curvePoints,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  shadeUnder,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { clamp, count, dashedLine, fixed, pText, percent, withAlpha } from './shared';

/**
 * A die whose loading the reader sets and the statistician cannot see. Top:
 * the counts against the n/6 a fair die predicts, each face's
 * (observed − expected)² / expected as a square, and the six of them stacked
 * into χ². Bottom: the same statistic for a fair die rolled n times, 10,000
 * times over, against the chi-squared curve on 5 degrees of freedom.
 */

const HEIGHT = 640;
const PAD = 14;
const FACES = 6;
const FAIR: readonly number[] = Array.from({ length: FACES }, () => 1 / FACES);
const DF = FACES - 1;
const CRITICAL = chiSquaredQuantile(0.95, DF);

const BARS = { top: 44, bottom: 206 };
const SQUARES = { top: 250, size: 50 };
const NULL_TOP = 372;
const X_MAX = 25;
const BIN_WIDTH = 0.5;
const BIN_COUNT = X_MAX / BIN_WIDTH;
const NULL_RUNS = 10000;
const SLOW_ROLLS = 10;

const SIZES = [30, 60, 120, 300, 600, 1200, 3000, 6000];

type Preset = 'fair' | 'slight' | 'bad' | 'custom';
const PRESETS: Record<Exclude<Preset, 'custom'>, readonly number[]> = {
  fair: FAIR,
  slight: setProbability(FAIR, 5, 0.2),
  bad: setProbability(FAIR, 5, 0.3),
};
const PRESET_OPTIONS = [
  { value: 'fair' as const, label: 'Fair' },
  { value: 'slight' as const, label: 'Slightly loaded towards six' },
  { value: 'bad' as const, label: 'Badly loaded' },
];

/** Pip positions on a unit die face, for each number of pips. */
const PIPS: readonly (readonly [number, number])[][] = [
  [[0.5, 0.5]],
  [[0.27, 0.27], [0.73, 0.73]],
  [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
  [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
  [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
  [[0.27, 0.25], [0.73, 0.25], [0.27, 0.5], [0.73, 0.5], [0.27, 0.75], [0.73, 0.75]],
];

function drawDie(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, face: number, colour: string) {
  const x = cx - size / 2;
  const y = cy - size / 2;
  ctx.save();
  ctx.fillStyle = withAlpha('#0f172a', 0.9);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, size * 0.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colour;
  for (const [px, py] of PIPS[face]) {
    ctx.beginPath();
    ctx.arc(x + px * size, y + py * size, size * 0.085, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

interface Sample {
  rng: Rng;
  counts: number[];
  rolled: number;
  /** The face that came up last, while the first rolls are shown one at a time. */
  last: number | null;
}

interface NullSim {
  rng: Rng;
  stats: Float32Array;
  bins: Uint32Array;
  runs: number;
}

export function LoadedDice() {
  const [preset, setPreset] = useState<Preset>('slight');
  const [probs, setProbs] = useState<readonly number[]>(PRESETS.slight);
  const [sizeIndex, setSizeIndex] = useState(4);
  const [seed, setSeed] = useState(1);
  /** The seed whose rolls are being shown one by one; any other sample appears complete. */
  const [animatedSeed, setAnimatedSeed] = useState(0);
  const [nullSeed, setNullSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const clock = useRef(0);
  const n = SIZES[sizeIndex];

  const sample = useMemo<Sample>(() => {
    const rng = mulberry32(seed * 7919 + n * 13 + Math.round(probs[5] * 1000) * 31 + Math.round(probs[0] * 1000));
    if (animatedSeed === seed) return { rng, counts: new Array<number>(FACES).fill(0), rolled: 0, last: null };
    return { rng, counts: multinomial(rng, n, probs), rolled: n, last: null };
  }, [probs, n, seed, animatedSeed]);

  const nullSim = useMemo<NullSim>(
    () => ({
      rng: mulberry32(nullSeed * 104729 + n),
      stats: new Float32Array(NULL_RUNS),
      bins: new Uint32Array(BIN_COUNT),
      runs: 0,
    }),
    [n, nullSeed],
  );

  // The reader's die, rolled: the first few one at a time, then in handfuls.
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (sample.rolled < Math.min(SLOW_ROLLS, n)) {
      if (clock.current < 0.16) return;
      clock.current = 0;
      const face = rollFace(sample.rng, probs);
      sample.counts[face]++;
      sample.rolled++;
      sample.last = face;
    } else {
      const batch = Math.min(n - sample.rolled, Math.max(1, Math.ceil(n / 80)));
      const more = multinomial(sample.rng, batch, probs);
      for (let i = 0; i < FACES; i++) sample.counts[i] += more[i];
      sample.rolled += batch;
      sample.last = null;
    }
    setTick((t) => t + 1);
  }, sample.rolled < n);

  // A fair die rolled n times, over and over: the null distribution of χ².
  useChunkedLoop(
    (budgetMs) => {
      const end = performance.now() + budgetMs;
      while (nullSim.runs < NULL_RUNS && performance.now() < end) {
        for (let k = 0; k < 20 && nullSim.runs < NULL_RUNS; k++) {
          const s = goodnessOfFitDraw(nullSim.rng, n, FAIR);
          nullSim.stats[nullSim.runs++] = s;
          nullSim.bins[clamp(Math.floor(s / BIN_WIDTH), 0, BIN_COUNT - 1)]++;
        }
      }
      setTick((t) => t + 1);
      return nullSim.runs < NULL_RUNS;
    },
    nullSim.runs < NULL_RUNS,
    { budgetMs: 8 },
  );

  const rolling = sample.rolled < n;
  const expected = sample.rolled / FACES;
  const contributions = sample.rolled > 0 ? pearsonContributions(sample.counts, sample.counts.map(() => expected)) : [];
  const chi = contributions.reduce((a, b) => a + b, 0);
  const pTheory = chiSquaredRightTail(chi, DF);
  let beyond = 0;
  for (let i = 0; i < nullSim.runs; i++) if (nullSim.stats[i] >= chi - 1e-9) beyond++;
  const pSim = nullSim.runs > 0 ? beyond / nullSim.runs : NaN;
  const isFair = departurePerRoll(probs, FAIR) < 1e-9;
  const significant = pTheory < 0.05;
  const expectedExcess = n * departurePerRoll(probs, FAIR);

  const canvasRef = useCanvas(
    (ctx, width) => {
      // ---- counts against expectation ------------------------------------------
      const stackWidth = 78;
      const left = PAD + 30;
      const right = width - PAD - stackWidth - 8;
      const cell = (right - left) / FACES;
      const barWidth = Math.min(44, cell * 0.62);
      const top = Math.max(...sample.counts, expected * 1.25, ...probs.map((p) => p * sample.rolled), 1) * 1.14;
      const by = (v: number) => BARS.bottom - (v / top) * (BARS.bottom - BARS.top);
      label(
        ctx,
        rolling ? `Rolling: ${count(sample.rolled)} of ${count(n)}` : `${count(n)} rolls of the die`,
        PAD,
        14,
        INK.text,
      );
      if (sample.last !== null) drawDie(ctx, right - 14, 18, 26, sample.last, INK.data);

      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, BARS.bottom + 0.5);
      ctx.lineTo(right, BARS.bottom + 0.5);
      ctx.stroke();
      for (let f = 0; f < FACES; f++) {
        const cx = left + (f + 0.5) * cell;
        const y = by(sample.counts[f]);
        ctx.fillStyle = withAlpha(INK.data, 0.8);
        ctx.fillRect(cx - barWidth / 2, y, barWidth, BARS.bottom - y);
        label(ctx, count(sample.counts[f]), cx, y - 9, INK.data, 'center');
        // the truth, which the statistician does not see
        const ty = by(probs[f] * sample.rolled);
        dashedLine(ctx, cx - barWidth / 2 - 4, ty, cx + barWidth / 2 + 4, ty, INK.truth, 1.5, [3, 3]);
        drawDie(ctx, cx, BARS.bottom + 17, 20, f, INK.dim);
      }
      dashedLine(ctx, left, by(expected), right, by(expected), INK.null, 1.5, [6, 4]);
      label(ctx, `fair: ${fixed(expected, expected % 1 === 0 ? 0 : 1)} each`, left + 2, by(expected) - 9, INK.null);

      // ---- one square per face: (O − E)² / E ----------------------------------
      label(ctx, '(observed − expected)² / expected, drawn as areas', PAD, SQUARES.top - 12, INK.dim);
      const biggest = Math.max(...contributions, 1.5);
      const maxSide = Math.min(SQUARES.size, cell - 6);
      for (let f = 0; f < contributions.length; f++) {
        const cx = left + (f + 0.5) * cell;
        const side = maxSide * Math.sqrt(contributions[f] / biggest);
        const cy = SQUARES.top + SQUARES.size / 2 + 2;
        ctx.fillStyle = withAlpha(INK.estimate, 0.3 + 0.1 * (f % 2));
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 1.2;
        ctx.fillRect(cx - side / 2, cy - side / 2, side, side);
        ctx.strokeRect(cx - side / 2, cy - side / 2, side, side);
        label(ctx, fixed(contributions[f], contributions[f] >= 100 ? 0 : 2), cx, SQUARES.top + SQUARES.size + 14, INK.estimate, 'center');
      }

      // ---- the six contributions stacked into χ² ------------------------------
      const sx = width - PAD - stackWidth + 14;
      const sw = 34;
      const stackTop = BARS.top + 8;
      const stackBottom = SQUARES.top + SQUARES.size + 2;
      const stackMax = Math.max(chi * 1.08, CRITICAL * 1.3);
      const sy = (v: number) => stackBottom - (v / stackMax) * (stackBottom - stackTop);
      label(ctx, `χ² = ${fixed(chi, chi >= 100 ? 0 : 2)}`, sx + sw / 2, 22, INK.estimate, 'center');
      let acc = 0;
      for (let f = 0; f < contributions.length; f++) {
        const y1 = sy(acc + contributions[f]);
        const y0 = sy(acc);
        ctx.fillStyle = withAlpha(INK.estimate, 0.3 + 0.1 * (f % 2));
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 1;
        ctx.fillRect(sx, y1, sw, y0 - y1);
        ctx.strokeRect(sx, y1, sw, y0 - y1);
        if (y0 - y1 > 12) label(ctx, String(f + 1), sx + sw / 2, (y0 + y1) / 2, INK.text, 'center');
        acc += contributions[f];
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(sx - 6, stackBottom + 0.5);
      ctx.lineTo(sx + sw + 6, stackBottom + 0.5);
      ctx.stroke();
      dashedLine(ctx, sx - 8, sy(CRITICAL), sx + sw + 8, sy(CRITICAL), INK.bad, 1.5);
      label(ctx, '5% line', sx + sw / 2, sy(CRITICAL) - 9, INK.bad, 'center');
      label(ctx, 'the stack', sx + sw / 2, stackBottom + 14, INK.dim, 'center');

      // ---- what a fair die does: the null distribution ------------------------
      label(
        ctx,
        `Fair dice, ${count(n)} rolls each: χ² of ${count(nullSim.runs)} repetitions`,
        PAD,
        NULL_TOP - 18,
        INK.text,
      );
      let tallest = 0;
      for (let b = 0; b < BIN_COUNT - 1; b++) tallest = Math.max(tallest, nullSim.bins[b]);
      const density = (c: number) => (nullSim.runs > 0 ? c / (nullSim.runs * BIN_WIDTH) : 0);
      const yMax = clamp(density(tallest) * 1.12, 0.18, 0.6);
      const plot = makePlot(width, HEIGHT, [0, X_MAX], [0, yMax], { left: 44, right: PAD, top: NULL_TOP, bottom: 40 });
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25], [0, 0.05, 0.1, 0.15].filter((v) => v <= yMax), {
        xLabel: 'χ²',
        fmtY: (v) => (v === 0 ? '0' : v.toFixed(2)),
      });
      const mark = Math.min(chi, X_MAX);
      for (let b = 0; b < BIN_COUNT; b++) {
        if (!nullSim.bins[b]) continue;
        const x0 = plot.x(b * BIN_WIDTH);
        const x1 = plot.x((b + 1) * BIN_WIDTH);
        const y = plot.y(Math.min(yMax, density(nullSim.bins[b])));
        ctx.fillStyle = b * BIN_WIDTH >= chi ? withAlpha(INK.bad, 0.75) : withAlpha(INK.null, 0.5);
        ctx.fillRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), plot.y(0) - y);
      }
      const pdf = (x: number) => chiSquaredPdf(x, DF);
      if (chi < X_MAX) shadeUnder(ctx, plot, pdf, chi, X_MAX, INK.badSoft);
      drawCurve(ctx, plot, curvePoints(pdf, 0, X_MAX, 200), INK.truth, 2, [6, 4]);
      label(ctx, 'chi-squared, 5 degrees of freedom', plot.x(X_MAX) - 4, NULL_TOP + 12, INK.truth, 'right');
      if (sample.rolled > 0) {
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(plot.x(mark), NULL_TOP + 26);
        ctx.lineTo(plot.x(mark), plot.y(0));
        ctx.stroke();
        const off = chi > X_MAX;
        const text = off ? `this die: χ² = ${fixed(chi, 0)}, off the scale →` : `this die: χ² = ${fixed(chi)}`;
        const flip = plot.x(mark) > width * 0.58;
        label(ctx, text, plot.x(mark) + (flip ? -6 : 6), NULL_TOP + 34, INK.estimate, flip ? 'right' : 'left');
        if (!rolling) {
          label(ctx, `tail beyond it: p = ${pText(pTheory)}`, plot.x(mark) + (flip ? -6 : 6), NULL_TOP + 51, INK.bad, flip ? 'right' : 'left');
        }
      }
    },
    [sample, nullSim, tick, probs, n],
  );

  const choosePreset = (next: Preset) => {
    if (next === 'custom') return;
    setPreset(next);
    setProbs(PRESETS[next]);
    setAnimatedSeed(0);
  };

  let tone: 'emerald' | 'rose' | 'amber' = 'emerald';
  let verdict: React.ReactNode;
  if (rolling) {
    tone = 'amber';
    verdict = <>Rolling. The squares grow and shrink as the counts come in; the test is read once all {count(n)} rolls are in.</>;
  } else if (isFair && significant) {
    tone = 'rose';
    verdict = (
      <>
        A false alarm. This die is fair, yet χ² = {fixed(chi)} lies beyond the 5% line, as it will for about one fair die
        in twenty. Press Roll again and it will most likely go away.
      </>
    );
  } else if (isFair) {
    verdict = (
      <>
        The die is fair and the test finds nothing: χ² = {fixed(chi)} is an ordinary value for a fair die, and p ={' '}
        {pText(pTheory)}. Notice that the counts are still not equal. Chance alone spreads them about this much.
      </>
    );
  } else if (significant) {
    verdict = (
      <>
        Caught. χ² = {fixed(chi, chi >= 100 ? 0 : 2)} is far out in the tail of what fair dice do (p = {pText(pTheory)}), so
        the statistician rejects “fair”. The largest squares show which faces gave it away.
      </>
    );
  } else {
    tone = 'amber';
    verdict = (
      <>
        Missed. The die really is loaded (the dashed white marks differ from the sky line), but with {count(n)} rolls χ² ={' '}
        {fixed(chi)} looks like a fair die: p = {pText(pTheory)}. Not significant does not mean fair. On average the
        loading adds only {fixed(expectedExcess, 1)} to χ² at this sample size; raise the number of rolls and it grows in
        proportion.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Bar chart of the six face counts after ${count(sample.rolled)} rolls (${sample.counts.join(', ')}) against the ${fixed(expected, 1)} expected of a fair die, the six contributions stacked into a chi-squared statistic of ${fixed(chi)}, and a histogram of the same statistic for ${count(nullSim.runs)} simulated fair dice with the chi-squared density on 5 degrees of freedom.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              clock.current = 0;
              setSeed(seed + 1);
              setAnimatedSeed(seed + 1);
            }}
          >
            Roll again
          </ActionButton>
          <ActionButton onClick={() => setNullSeed((s) => s + 1)}>Re-run the fair dice</ActionButton>
          <OptionGroup aria-label="How the die is loaded" options={PRESET_OPTIONS} value={preset} onValueChange={choosePreset} />
        </div>

        <LabeledSlider
          label="Number of rolls, n"
          value={sizeIndex}
          displayValue={count(n)}
          min={0}
          max={SIZES.length - 1}
          onValueChange={(v) => {
            setSizeIndex(v);
            setAnimatedSeed(0);
          }}
        />

        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            The die’s true probabilities (hidden from the statistician). Moving one rescales the other five so that they
            still sum to 1.
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {probs.map((p, f) => (
              <LabeledSlider
                key={f}
                label={`Face ${f + 1}`}
                value={Math.round(p * 1000) / 10}
                displayValue={percent(p)}
                min={0}
                max={60}
                step={0.1}
                tone="violet"
                onValueChange={(v) => {
                  setPreset('custom');
                  setProbs(setProbability(probs, f, v / 100));
                  setAnimatedSeed(0);
                }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fixed(chi, chi >= 100 ? 0 : 2)} label="χ², the six contributions added up" tone="amber" />
          <DemoStat value={String(DF)} label="degrees of freedom: 6 faces − 1" />
          <DemoStat
            value={rolling ? '…' : pText(pTheory)}
            label="p-value from the chi-squared curve"
            tone="rose"
          />
          <DemoStat
            value={rolling || nullSim.runs === 0 ? '…' : beyond === 0 ? `< ${pText(1 / nullSim.runs)}` : pText(pSim)}
            label={`p-value by simulation: ${count(beyond)} of ${count(nullSim.runs)} fair dice did as badly`}
            tone="cyan"
          />
          <DemoStat
            value={fixed(n / FACES, n % FACES === 0 ? 0 : 1)}
            label="expected count per face (the curve is trusted from about 5 up)"
            alarming={n / FACES < 5}
          />
        </div>

        <DemoCallout tone={tone}>{verdict}</DemoCallout>

        <DemoNote>
          Teal bars are the counts in hand; the sky dashed line is what the null hypothesis of a fair die expects, n/6 for
          every face; the short white dashed marks are the truth you set. Each amber square has area (observed − expected)²
          / expected, and the stack on the right adds the six into χ². Below, sky bars are χ² for {count(NULL_RUNS)} fair
          dice, the white dashed curve is the chi-squared density on 5 degrees of freedom, and the rose region beyond the
          amber line is the p-value: the probability, if the die were fair, of a χ² at least this large. With 30 or 60
          rolls only certain values of χ² can occur, so the bars are lumpy and the smooth curve is only an approximation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
