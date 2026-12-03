'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  crossValidateStepwise,
  fitRegression,
  foldLabels,
  forwardStepwise,
  makeJunkWorld,
  predictionMse,
  type RegressionFit,
} from '@/lib/statistics/models';
import { variance } from '@/lib/statistics/describe';
import { mulberry32 } from '@/lib/statistics/random';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { clamp, fixed, line, pEquals, withAlpha } from './shared';

/**
 * Multiple regression fed with junk. In the first mode the reader adds
 * predictors by hand to a model of a response that truly depends on two of
 * them; in the second the computer searches thirty columns of pure noise for
 * "significant" predictors, and cross-validation then judges that search.
 */

const N = 40;
const REAL = ['hours of revision', 'hours of sleep'];
const JUNK = [
  'shoe size', 'day of the week', 'house number', 'star sign', 'sock colour', 'bus route', 'lucky number',
  'cat’s age', 'door colour', 'number of cousins', 'birthday month', 'surname length', 'cereal brand',
  'umbrellas owned', 'postcode digits', 'teaspoons owned', 'steps to the bus stop', 'pages in last book',
  'favourite planet', 'mug size', 'coins in pocket', 'keys on keyring', 'vowels in name', 'houseplants',
  'pencil length', 'windows at home', 'neighbour’s dog’s weight', 'phone number', 'middle initial',
  'lamp-post height', 'crisp flavour', 'ring size', 'hat size', 'moon phase at birth', 'licence plate',
  'locker number', 'wallpaper pattern',
];
const SEARCH_CANDIDATES = 30;
const CV_MAX_SIZE = 6;
const ALPHA = 0.05;
const CHART_HEIGHT = 330;
const ROW = 20;
const STEP_SECONDS = 0.9;
const Y_RANGE: [number, number] = [-0.5, 1];
const DEFAULT_HAND_SEED = 10;
const DEFAULT_SEARCH_SEED = 4;
const START_JUNK = 6;
const COLOUR = { rSquared: INK.data, adjusted: SERIES[2], cv: INK.estimate, fresh: INK.truth, aic: SERIES[0], bic: SERIES[3] };

type Mode = 'hand' | 'search';

function stars(p: number): string {
  return p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : '';
}

interface View {
  names: string[];
  /** True coefficient of each predictor in the model, in order. */
  truths: number[];
  real: boolean[];
  /** Fit, and R² on fresh data, of the model with the first k predictors, k = 0 … size. */
  fits: RegressionFit[];
  fresh: number[];
  xMax: number;
}

export function JunkPredictors() {
  const [mode, setMode] = useState<Mode>('hand');
  const [revealed, setRevealed] = useState(false);

  // --- by hand: two real predictors and 37 junk ones ------------------------
  const [handSeed, setHandSeed] = useState(DEFAULT_HAND_SEED);
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: 2 + START_JUNK }, (_, i) => i));
  const hand = useMemo(() => makeJunkWorld(mulberry32(handSeed), { n: N, junk: JUNK.length }), [handSeed]);

  // --- the computer's search: 30 columns, none of them real ------------------
  const [searchSeed, setSearchSeed] = useState(DEFAULT_SEARCH_SEED);
  const [stage, setStage] = useState<'idle' | 'searching' | 'done'>('idle');
  const [shown, setShown] = useState(0);
  const [cvShown, setCvShown] = useState(false);
  const clock = useRef(0);
  const search = useMemo(
    () => makeJunkWorld(mulberry32(searchSeed + 9000), { n: N, effects: [], junk: SEARCH_CANDIDATES }),
    [searchSeed],
  );
  const selected = useMemo(() => forwardStepwise(search.columns, search.y, ALPHA), [search]);
  const cv = useMemo(
    () =>
      crossValidateStepwise(search.columns, search.y, foldLabels(N, 5, mulberry32(searchSeed + 101)), CV_MAX_SIZE),
    [search, searchSeed],
  );

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (shown >= selected.length) setStage('done');
    else setShown(shown + 1);
  }, stage === 'searching');

  const view: View = useMemo(() => {
    const world = mode === 'hand' ? hand : search;
    const chosen = mode === 'hand' ? order : selected.slice(0, shown).map((s) => s.column);
    const baseline = variance(world.freshY, true);
    const fits: RegressionFit[] = [];
    const fresh: number[] = [];
    for (let k = 0; k <= chosen.length; k++) {
      const columns = chosen.slice(0, k);
      const fit = fitRegression(columns.map((j) => world.columns[j]), world.y);
      fits.push(fit);
      fresh.push(1 - predictionMse(fit, columns.map((j) => world.freshColumns[j]), world.freshY) / baseline);
    }
    const realCount = mode === 'hand' ? REAL.length : 0;
    return {
      names: chosen.map((j) => (j < realCount ? REAL[j] : JUNK[j - realCount])),
      truths: chosen.map((j) => world.truth[j]),
      real: chosen.map((j) => j < realCount),
      fits,
      fresh,
      xMax: mode === 'hand' ? REAL.length + JUNK.length : Math.max(CV_MAX_SIZE, selected.length),
    };
  }, [mode, hand, search, order, selected, shown]);

  const size = view.names.length;
  const fit = view.fits[size];
  const previous = size > 0 ? view.fits[size - 1] : null;
  const junkSignificant = view.names.filter((_, i) => !view.real[i] && fit.p[i + 1] < ALPHA);
  const usable = view.fits.map((f, k) => (f.df > 0 ? k : -1)).filter((k) => k >= 0);
  const best = (key: 'aic' | 'bic') => usable.reduce((a, k) => (view.fits[k][key] < view.fits[a][key] ? k : a), 0);
  const aicBest = best('aic');
  const bicBest = best('bic');
  const cvCurve = cv.mse.map((m) => 1 - m / cv.mse[0]);

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const narrow = w < 480;
      const plot = makePlot(w, h, [-0.5, view.xMax + 0.5], Y_RANGE, { left: 44, right: narrow ? 74 : 92, top: 44, bottom: 40 });
      const bottom = plot.top + plot.height;
      const xTicks =
        view.xMax > 12 ? [0, 5, 10, 15, 20, 25, 30, 35, 39] : Array.from({ length: view.xMax + 1 }, (_, i) => i);
      drawAxes(ctx, plot, xTicks, [-0.5, 0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'predictors in the model',
        yLabel: 'share of variation explained',
        fmtY: (v) => fixed(v, 2),
      });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);

      const draw = (values: number[], colour: string, width = 2, shift = 0) => {
        const pts = values.map((v, k) => [k, v] as [number, number]).filter((pt) => Number.isFinite(pt[1]));
        drawCurve(ctx, plot, pts, colour, width);
        for (const [k, v] of pts) {
          if (v >= Y_RANGE[0]) disc(ctx, plot.x(k), plot.y(v), k === size ? 4 : 2.5, colour);
          else label(ctx, '↓', plot.x(k) + shift, bottom - 8, colour, 'center');
        }
      };
      if (revealed) draw(view.fresh, COLOUR.fresh, 2);
      draw(view.fits.map((f) => f.adjustedRSquared), COLOUR.adjusted, 2, 5);
      if (mode === 'search' && cvShown) {
        draw(cvCurve, COLOUR.cv, 2, -5);
        const px = plot.x(cv.bestSize);
        ctx.fillStyle = COLOUR.cv;
        ctx.beginPath();
        ctx.moveTo(px, bottom - 1);
        ctx.lineTo(px - 6, bottom + 9);
        ctx.lineTo(px + 6, bottom + 9);
        ctx.closePath();
        ctx.fill();
      }
      draw(view.fits.map((f) => f.rSquared), COLOUR.rSquared, 2.6);
      if (mode === 'hand' && size > 0) {
        for (const [k, text, colour, dy] of [[aicBest, 'AIC', COLOUR.aic, 12], [bicBest, 'BIC', COLOUR.bic, 26]] as const) {
          line(ctx, plot.x(k), plot.top, plot.x(k), plot.top + dy - 6, colour, 1.5);
          label(ctx, `lowest ${text}`, plot.x(k) + (k > view.xMax / 2 ? -4 : 4), plot.top + dy, colour, k > view.xMax / 2 ? 'right' : 'left');
        }
      }

      // legend
      let ly = bottom - 12;
      const legend = (text: string, colour: string) => {
        label(ctx, text, plot.left + 8, ly, colour);
        ly -= 16;
      };
      if (revealed) legend('R² on 2,000 fresh cases: the judge', COLOUR.fresh);
      if (mode === 'search' && cvShown) legend('▲ cross-validated: search redone in every fold', COLOUR.cv);
      legend('adjusted R²', COLOUR.adjusted);
      legend('R² on the sample', COLOUR.rSquared);

      // the ratchet: R² as a gauge that only clicks upwards
      const gx = plot.left + plot.width + (narrow ? 24 : 34);
      const gw = 24;
      const g0 = plot.y(0);
      const g1 = plot.y(1);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(gx, g1, gw, g0 - g1);
      ctx.fillStyle = withAlpha(COLOUR.rSquared, 0.75);
      ctx.fillRect(gx, plot.y(fit.rSquared), gw, g0 - plot.y(fit.rSquared));
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, g1, gw, g0 - g1);
      // one tooth for every model so far: the pawl has never slipped back
      for (let k = 0; k <= size; k++) {
        const py = plot.y(view.fits[k].rSquared);
        ctx.fillStyle = k === size ? INK.truth : 'rgba(226, 232, 240, 0.55)';
        ctx.beginPath();
        ctx.moveTo(gx, py);
        ctx.lineTo(gx - 7, py);
        ctx.lineTo(gx, py + 5);
        ctx.closePath();
        ctx.fill();
      }
      label(ctx, 'R²', gx + gw / 2, g1 - 22, INK.text, 'center');
      label(ctx, fixed(fit.rSquared, 3), gx + gw / 2, g1 - 8, COLOUR.rSquared, 'center');
      if (previous) {
        label(ctx, `+${fixed(fit.rSquared - previous.rSquared, 3)}`, gx + gw / 2, g0 + 12, COLOUR.rSquared, 'center');
        label(ctx, 'last step', gx + gw / 2, g0 + 26, INK.dim, 'center');
      }
    },
    [view, fit, previous, size, mode, revealed, cvShown, cvCurve, cv, aicBest, bicBest],
  );

  const forestHeight = 64 + Math.max(1, size) * ROW;
  const forestRef = useCanvas(
    (ctx, w, h) => {
      const narrow = w < 480;
      const plot = makePlot(w, h, [-2.5, 2.5], [0, 1], { left: narrow ? 136 : 196, right: narrow ? 34 : 44, top: 12, bottom: 40 });
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2], [], {
        xLabel: 'coefficient and its 95% interval',
        fmtX: (v) => fixed(v, 0),
      });
      line(ctx, plot.x(0), plot.top, plot.x(0), plot.top + plot.height, INK.axis, 1.5);
      if (size === 0) {
        label(ctx, 'No predictors yet: the model is just the average.', plot.left + plot.width / 2, plot.top + 16, INK.dim, 'center');
        return;
      }
      if (fit.df <= 0) {
        label(ctx, 'No degrees of freedom left:', plot.left + plot.width / 2, plot.top + 16, INK.bad, 'center');
        label(ctx, 'every interval is infinitely wide.', plot.left + plot.width / 2, plot.top + 34, INK.bad, 'center');
      }
      const lo = plot.left;
      const hi = plot.left + plot.width;
      for (let i = 0; i < size; i++) {
        const py = plot.top + 12 + i * ROW;
        const p = fit.p[i + 1];
        const significant = p < ALPHA;
        const colour = view.real[i] ? INK.data : significant ? INK.bad : 'rgba(148, 163, 184, 0.75)';
        const name = narrow && view.names[i].length > 19 ? `${view.names[i].slice(0, 18)}…` : view.names[i];
        label(ctx, name, plot.left - 8, py, view.real[i] ? INK.data : significant ? INK.bad : INK.dim, 'right');
        if (fit.df > 0) {
          const [a, b] = fit.intervals[i + 1];
          line(ctx, clamp(plot.x(a), lo, hi), py, clamp(plot.x(b), lo, hi), py, colour, 2);
          const c = fit.coefficients[i + 1];
          if (c > -2.5 && c < 2.5) disc(ctx, plot.x(c), py, 4, colour);
          if (significant) label(ctx, stars(p), hi + 5, py + 2, colour);
        }
        if (view.real[i]) line(ctx, plot.x(view.truths[i]), py - 8, plot.x(view.truths[i]), py + 8, INK.truth, 1.5, [3, 2]);
      }
    },
    [view, fit, size],
  );

  // --- actions ----------------------------------------------------------------

  const total = REAL.length + JUNK.length;
  const toggle = (j: number) => setOrder(order.includes(j) ? order.filter((v) => v !== j) : [...order, j]);
  const addJunk = (howMany: number) => {
    const waiting = Array.from({ length: total }, (_, j) => j).filter((j) => j >= REAL.length && !order.includes(j));
    const missingReal = howMany >= total ? REAL.map((_, j) => j).filter((j) => !order.includes(j)) : [];
    setOrder([...order, ...missingReal, ...waiting.slice(0, howMany)]);
  };
  const resetSearch = () => {
    setStage('idle');
    setShown(0);
    setCvShown(false);
  };
  const runSearch = () => {
    clock.current = 0;
    setShown(0);
    setCvShown(false);
    setStage('searching');
  };

  const halfWidth = (f: RegressionFit, index: number) => (f.intervals[index][1] - f.intervals[index][0]) / 2;
  const cleanFit = useMemo(() => fitRegression([hand.columns[0], hand.columns[1]], hand.y), [hand]);
  const revisionAt = order.indexOf(0);
  const starred = view.names.filter((_, i) => fit.p[i + 1] < ALPHA).length;

  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        <span className="text-xs text-muted-foreground">World</span>
        <OptionGroup<Mode>
          aria-label="Which simulated world"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'hand', label: 'Two real predictors among junk: you build the model' },
            { value: 'search', label: 'Nothing is real: let the computer choose' },
          ]}
        />
      </div>
      <canvas
        ref={chartRef}
        className="block w-full"
        style={{ height: CHART_HEIGHT }}
        aria-label="R squared, adjusted R squared and out-of-sample R squared against the number of predictors in the model, with a gauge showing that R squared on the sample only ever rises"
      />
      <canvas
        ref={forestRef}
        className="block w-full border-t border-white/5"
        style={{ height: forestHeight }}
        aria-label="Each coefficient in the model with its 95 percent confidence interval"
      />
      <DemoControls>
        {mode === 'hand' ? (
          <>
            <div>
              <div className="mb-2 text-xs text-muted-foreground">
                The tray: tap a predictor to add it to the model of exam marks, and tap again to take it out
              </div>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
                {[...REAL, ...JUNK].map((name, j) => (
                  <ToggleButton
                    key={name}
                    pressed={order.includes(j)}
                    onPressedChange={() => toggle(j)}
                    tone={j < REAL.length ? undefined : 'indigo'}
                  >
                    {name}
                  </ToggleButton>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={() => addJunk(1)} disabled={size >= total}>
                Add one more junk predictor
              </ActionButton>
              <ActionButton onClick={() => addJunk(5)} disabled={size >= total}>
                Add five
              </ActionButton>
              <ActionButton onClick={() => addJunk(total)} disabled={size >= total}>
                Add everything
              </ActionButton>
              <ActionButton onClick={() => setOrder([0, 1])}>Start again with the two real ones</ActionButton>
              <ActionButton onClick={() => setHandSeed(handSeed + 1)}>New data</ActionButton>
              <ToggleButton pressed={revealed} onPressedChange={setRevealed}>
                Reveal the judge: fresh data
              </ToggleButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <DemoStat value={`${size} of ${N - 1}`} label="predictors in the model" />
              <DemoStat value={fixed(fit.rSquared, 3)} label="R² on the 40 students" />
              <DemoStat value={fixed(fit.adjustedRSquared, 3)} label="adjusted R²" tone="violet" />
              <DemoStat value={fixed(fit.aic, 1)} label={`AIC (lowest so far at ${aicBest} predictors)`} tone="blue" />
              <DemoStat value={fixed(fit.bic, 1)} label={`BIC (lowest so far at ${bicBest} predictors)`} tone="fuchsia" />
              <DemoStat
                value={revealed ? fixed(view.fresh[size], 3) : 'hidden'}
                label="R² on 2,000 fresh students"
                alarming={revealed && view.fresh[size] < 0}
              />
            </div>
            <DemoCallout tone={fit.df <= 0 ? 'rose' : junkSignificant.length ? 'amber' : undefined}>
              {fit.df <= 0 ? (
                <>
                  Thirty-nine predictors plus an intercept make forty knobs for forty students, so the model reproduces
                  every mark exactly: R² = 1. It has memorised the noise.{' '}
                  {revealed
                    ? `On fresh students its R² is ${fixed(view.fresh[size], 2)}: worse than ignoring every predictor and guessing the average each time.`
                    : 'Reveal the judge to see what it is worth.'}
                </>
              ) : (
                <>
                  R² is {fixed(fit.rSquared, 3)} with {size} predictor{size === 1 ? '' : 's'}, and it has not fallen at
                  any step.{' '}
                  {junkSignificant.length > 0
                    ? `${junkSignificant.length} junk predictor${junkSignificant.length === 1 ? ' is' : 's are'} “significant” at the 5% level right now (${junkSignificant.join(', ')}): every junk column has a 1 in 20 chance of that, and there are many of them. `
                    : 'No junk predictor looks significant at the moment. '}
                  {revisionAt >= 0 && size > 2 && (
                    <>
                      The interval for hours of revision is ±{fixed(halfWidth(fit, revisionAt + 1), 2)}; with only the
                      two real predictors it would be ±{fixed(halfWidth(cleanFit, 1), 2)}.{' '}
                    </>
                  )}
                  {revealed &&
                    `On fresh students the model explains ${fixed(view.fresh[size], 3)} of the variation, against ${fixed(fit.rSquared, 3)} on the students it was fitted to. `}
                  {aicBest > 10 &&
                    `AIC is now lowest at ${aicBest} predictors: it is a large-sample approximation, and it fails too once the knobs are a sizeable fraction of the 40 observations.`}
                </>
              )}
            </DemoCallout>
          </>
        ) : (
          <>
            <div>
              <div className="mb-2 text-xs text-muted-foreground">
                Thirty candidate predictors of exam marks. None has any effect: the marks are pure noise.
              </div>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
                {JUNK.slice(0, SEARCH_CANDIDATES).map((name, j) => {
                  const at = selected.slice(0, shown).findIndex((s) => s.column === j);
                  return (
                    <span
                      key={name}
                      className={
                        at >= 0
                          ? 'rounded-md border border-rose-400/70 bg-rose-400/15 px-2 py-1 text-xs text-rose-200'
                          : 'rounded-md border border-white/10 px-2 py-1 text-xs text-muted-foreground'
                      }
                    >
                      {name}
                      {at >= 0 ? ` ${stars(fit.p[at + 1])}` : ''}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={runSearch} disabled={stage === 'searching'}>
                Let the computer choose
              </ActionButton>
              <ActionButton onClick={() => setCvShown(true)} disabled={stage !== 'done' || cvShown}>
                Judge the search by cross-validation
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setSearchSeed(searchSeed + 1);
                  resetSearch();
                }}
              >
                New data
              </ActionButton>
              <ToggleButton pressed={revealed} onPressedChange={setRevealed}>
                Reveal the judge: fresh data
              </ToggleButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <DemoStat value={stage === 'idle' ? '—' : size} label="predictors the search kept (entry p < 0.05)" alarming={size > 0} />
              <DemoStat value={stage === 'idle' ? '—' : fixed(fit.rSquared, 3)} label="R² of its model" />
              <DemoStat value={stage === 'idle' ? '—' : starred} label="coefficients with stars" alarming={starred > 0} />
              <DemoStat value={cvShown ? cv.bestSize : '—'} label="predictors cross-validation keeps" tone="amber" />
              <DemoStat
                value={revealed && stage !== 'idle' ? fixed(view.fresh[size], 3) : 'hidden'}
                label="R² on 2,000 fresh students"
                alarming={revealed && stage !== 'idle' && view.fresh[size] < 0}
              />
            </div>
            <DemoCallout tone={stage === 'done' && size > 0 && !cvShown ? 'rose' : cvShown ? 'emerald' : undefined}>
              {stage === 'idle' && (
                <>
                  Forward stepwise selection starts with no predictors, adds whichever candidate has the smallest
                  p-value, and repeats for as long as the newcomer has p &lt; 0.05. Press the button and watch it work
                  on thirty columns of noise.
                </>
              )}
              {stage === 'searching' && (
                <>
                  Step {shown}: scanning the {SEARCH_CANDIDATES - shown} candidates still in the tray for the smallest
                  p-value…
                </>
              )}
              {stage === 'done' && size === 0 && (
                <>
                  This time no candidate reached p &lt; 0.05, so the search kept nothing. That is the right answer, and
                  it happens in about one dataset in five. Press New data to see the other four.
                </>
              )}
              {stage === 'done' && size > 0 && !cvShown && (
                <>
                  The search kept {size} predictor{size === 1 ? '' : 's'} ({view.names.join(', ')}), with R² ={' '}
                  {fixed(fit.rSquared, 3)} and {starred} starred coefficient{starred === 1 ? '' : 's'}; the last to
                  enter had {pEquals(selected[size - 1].p)}. Printed as a regression table it would look like a
                  finding. Every one of these columns is noise: the p-values are the smallest of thirty, and the
                  table does not know that.
                </>
              )}
              {cvShown && (
                <>
                  Cross-validation repeats the whole search inside each of five folds, using only the other four, and
                  scores the result on the fold left out.{' '}
                  {cv.bestSize === 0
                    ? 'Its verdict: no predictors at all. Every model the search builds predicts held-out students worse than the plain average does.'
                    : `Here it is fooled too, and keeps ${cv.bestSize}: cross-validation is itself an estimate, and it errs like this in roughly one dataset in five.`}
                </>
              )}
            </DemoCallout>
          </>
        )}
        <DemoNote>
          Everything here is simulated, and the names are jokes: each column is a set of 40 random numbers, and in the
          first world the exam mark is 1.0 × hours of revision + 0.6 × hours of sleep + noise, all in standardised
          units. Teal: R² on the sample, with one tooth on the gauge for every model so far. Violet: adjusted R². White:
          R² measured on 2,000 fresh cases from the same world, which falls below zero when the model predicts worse
          than the average would. In the lower chart teal intervals are the real predictors, with a dashed white tick
          at the true value; grey intervals are junk; rose intervals are junk that excludes zero, starred * for p &lt;
          0.05, ** for p &lt; 0.01 and *** for p &lt; 0.001.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
