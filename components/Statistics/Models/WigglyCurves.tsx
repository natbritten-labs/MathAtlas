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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  TRUTHS,
  addNoise,
  argMin,
  crossValidatePolynomial,
  cvByDegree,
  errorsByDegree,
  fitPolynomial,
  foldLabels,
  predictPolynomial,
  sampleCurve,
  type Domain,
  type Points,
  type TruthId,
} from '@/lib/statistics/models';
import { mulberry32 } from '@/lib/statistics/random';
import {
  INK,
  SERIES,
  curvePoints,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { clamp, fixed, line, niceTicks, ring, withAlpha } from './shared';

/**
 * A hidden curve plus noise, and polynomials of degree 0 to 15 fitted to it.
 * Left: the data, the truth and the fit. Right: training error, test error
 * and cross-validated error against the degree. Five-fold cross-validation
 * can be played fold by fold.
 */

const UNIT: Domain = [0, 1];
const Y_RANGE: [number, number] = [-2.4, 2.4];
const MAX_DEGREE = 15;
const FOLDS = 5;
const TEST_SIZE = 60;
const HEIGHT = 380;
const MAX_POINTS = 120;
const MAX_GHOSTS = 8;
const FOLD_SECONDS = 1.4;
const MAIN_MARGIN = { left: 40, right: 12, top: 14, bottom: 36 };
const ERROR_MARGIN = { left: 50, right: 12, top: 14, bottom: 36 };
const DEFAULTS = { truth: 'sine' as TruthId, noise: 0.3, n: 20, seed: 2, degree: 9 };

/** A mean squared error for a readout; wild high-degree fits run to many digits. */
function errorText(v: number): string {
  return v >= 1000 ? '> 1,000' : fixed(v, v >= 100 ? 0 : 3);
}

function mainPlot(width: number) {
  return makePlot(width, HEIGHT, [0, 1], Y_RANGE, MAIN_MARGIN);
}

function errorPlot(width: number, cap: number) {
  return makePlot(width, HEIGHT, [-0.6, MAX_DEGREE + 0.6], [0, cap], ERROR_MARGIN);
}

export function WigglyCurves() {
  const [truthId, setTruthId] = useState<TruthId>(DEFAULTS.truth);
  const [noise, setNoise] = useState(DEFAULTS.noise);
  const [n, setN] = useState(DEFAULTS.n);
  const [seed, setSeed] = useState(DEFAULTS.seed);
  const [round, setRound] = useState(0);
  const [degree, setDegree] = useState(DEFAULTS.degree);
  const [points, setPoints] = useState<Points>(() =>
    sampleCurve(mulberry32(DEFAULTS.seed), TRUTHS[DEFAULTS.truth].f, DEFAULTS.n, DEFAULTS.noise),
  );
  const [ghosts, setGhosts] = useState<Points[]>([]);
  const [showTruth, setShowTruth] = useState(true);
  const [showTest, setShowTest] = useState(true);
  const [foldSeed, setFoldSeed] = useState(1);
  /** null: folds hidden. 0 … 4: that fold is held out. 5: all five collected. */
  const [cvFold, setCvFold] = useState<number | null>(null);
  const clock = useRef(0);
  const drag = useRef<number | null>(null);

  const truth = TRUTHS[truthId].f;

  const rebuild = (t: TruthId, noiseLevel: number, count: number, newSeed: number) => {
    setPoints(sampleCurve(mulberry32(newSeed), TRUTHS[t].f, count, noiseLevel));
    setGhosts([]);
    setRound(0);
    setCvFold(null);
  };

  const test = useMemo(
    () => sampleCurve(mulberry32(seed + 50021), TRUTHS[truthId].f, TEST_SIZE, noise),
    [seed, truthId, noise],
  );
  const count = points.xs.length;
  const labels = useMemo(() => foldLabels(count, FOLDS, mulberry32(foldSeed)), [count, foldSeed]);
  const errors = useMemo(() => errorsByDegree(points, test, MAX_DEGREE, UNIT), [points, test]);
  const cv = useMemo(() => cvByDegree(points.xs, points.ys, MAX_DEGREE, labels, UNIT), [points, labels]);
  const fit = useMemo(() => fitPolynomial(points.xs, points.ys, degree, UNIT), [points, degree]);
  const cvDetail = useMemo(
    () => crossValidatePolynomial(points.xs, points.ys, degree, labels, UNIT),
    [points, degree, labels],
  );
  const ghostFits = useMemo(() => ghosts.map((g) => fitPolynomial(g.xs, g.ys, degree, UNIT)), [ghosts, degree]);

  const cvBest = argMin(cv);
  const testBest = argMin(errors.testing);
  const noiseVariance = noise * noise;
  const cap = Math.max(1.2 * Math.max(errors.training[0], cv[0], showTest ? errors.testing[0] : 0), 5 * noiseVariance);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < FOLD_SECONDS) return;
    clock.current = 0;
    setCvFold((f) => (f === null ? null : Math.min(FOLDS, f + 1)));
  }, cvFold !== null && cvFold < FOLDS);

  const heldOut = cvFold !== null && cvFold < FOLDS ? cvFold : null;

  const mainRef = useCanvas(
    (ctx, w) => {
      const plot = mainPlot(w);
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [-2, -1, 0, 1, 2], {
        xLabel: 'x',
        yLabel: 'y',
        fmtY: (v) => fixed(v, 0),
      });
      for (const g of ghostFits) {
        drawCurve(ctx, plot, curvePoints((x) => predictPolynomial(g, x), 0, 1, 240), withAlpha(INK.estimate, 0.3), 1.2);
      }
      if (showTruth) drawCurve(ctx, plot, curvePoints(truth, 0, 1, 240), INK.truth, 1.6, [6, 5]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      if (showTest) {
        for (let i = 0; i < test.xs.length; i++) {
          ring(ctx, plot.x(test.xs[i]), plot.y(test.ys[i]), 3, 'rgba(226, 232, 240, 0.5)', 1);
        }
      }
      const shown = heldOut === null ? fit : cvDetail.fits[heldOut];
      if (heldOut !== null) {
        for (let i = 0; i < count; i++) {
          if (labels[i] !== heldOut) continue;
          const px = plot.x(points.xs[i]);
          line(ctx, px, plot.y(points.ys[i]), px, plot.y(predictPolynomial(shown, points.xs[i])), INK.bad, 2);
        }
      }
      ctx.restore();
      drawCurve(ctx, plot, curvePoints((x) => predictPolynomial(shown, x), 0, 1, 320), INK.estimate, 2.6);
      for (let i = 0; i < count; i++) {
        const px = plot.x(points.xs[i]);
        const py = clamp(plot.y(points.ys[i]), plot.top, plot.top + plot.height);
        if (cvFold === null) {
          disc(ctx, px, py, 5, INK.data);
          ring(ctx, px, py, 5, INK.background, 1);
        } else if (labels[i] === heldOut) {
          disc(ctx, px, py, 5, 'rgba(148, 163, 184, 0.45)');
          ring(ctx, px, py, 5, SERIES[labels[i]], 2);
        } else {
          disc(ctx, px, py, 5, SERIES[labels[i]]);
          ring(ctx, px, py, 5, INK.background, 1);
        }
      }
      let ly = plot.top + 12;
      const legend = (text: string, colour: string) => {
        label(ctx, text, plot.left + 8, ly, colour);
        ly += 16;
      };
      if (heldOut !== null) {
        legend(`fold ${heldOut + 1} of ${FOLDS} held out (grey)`, SERIES[heldOut]);
        legend(`fitted to the other ${count - labels.filter((l) => l === heldOut).length} points`, INK.estimate);
        legend(`held-out error ${errorText(cvDetail.foldMse[heldOut])}`, INK.bad);
      } else {
        legend(`degree ${fit.degree} fit`, INK.estimate);
        if (showTruth) legend('the hidden truth', INK.truth);
        if (ghosts.length) legend(`fits to ${ghosts.length} earlier noise draw${ghosts.length === 1 ? '' : 's'}`, withAlpha(INK.estimate, 0.6));
        if (cvFold === FOLDS) legend('colours: the five folds', INK.dim);
      }
    },
    [points, test, fit, ghostFits, cvDetail, labels, cvFold, showTruth, showTest, truthId],
  );

  const errorRef = useCanvas(
    (ctx, w) => {
      const plot = errorPlot(w, cap);
      const bottom = plot.top + plot.height;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.fillRect(plot.x(degree - 0.5), plot.top, plot.x(degree + 0.5) - plot.x(degree - 0.5), plot.height);
      drawAxes(ctx, plot, [0, 3, 6, 9, 12, 15], niceTicks(0, cap, 4), {
        xLabel: 'degree of the polynomial',
        yLabel: 'mean squared error',
        fmtY: (v) => fixed(v, cap < 0.5 ? 2 : 1),
      });
      line(ctx, plot.left, plot.y(noiseVariance), plot.left + plot.width, plot.y(noiseVariance), INK.muted, 1, [3, 4]);
      label(ctx, 'noise variance', plot.left + plot.width - 4, plot.y(noiseVariance) + 9, INK.dim, 'right');

      const series: { values: number[]; colour: string; shift: number }[] = [
        { values: errors.training, colour: INK.data, shift: -4 },
        { values: cv, colour: INK.estimate, shift: 4 },
      ];
      if (showTest) series.splice(1, 0, { values: errors.testing, colour: INK.truth, shift: 0 });
      for (const s of series) {
        drawCurve(ctx, plot, s.values.map((v, d) => [d, v] as [number, number]), s.colour, 2);
        s.values.forEach((v, d) => {
          if (v <= cap) disc(ctx, plot.x(d), plot.y(v), 3, s.colour);
          else label(ctx, '↑', plot.x(d) + s.shift, plot.top + 8, s.colour, 'center');
        });
      }
      // the degree cross-validation would choose, and the one the test set says was best
      line(ctx, plot.x(cvBest), plot.top, plot.x(cvBest), bottom, withAlpha(INK.estimate, 0.7), 1.5, [5, 4]);
      ctx.fillStyle = INK.estimate;
      ctx.beginPath();
      ctx.moveTo(plot.x(cvBest), bottom - 1);
      ctx.lineTo(plot.x(cvBest) - 6, bottom + 9);
      ctx.lineTo(plot.x(cvBest) + 6, bottom + 9);
      ctx.closePath();
      ctx.fill();
      if (showTest && errors.testing[testBest] <= cap) {
        ring(ctx, plot.x(testBest), plot.y(errors.testing[testBest]), 7, INK.truth, 1.5);
      }
      // the five held-out errors that are averaged into the cross-validated point
      if (cvFold !== null) {
        for (let f = 0; f < FOLDS && f <= cvFold; f++) {
          const v = cvDetail.foldMse[f];
          const px = plot.x(degree + (f - 2) * 0.16);
          if (v <= cap) disc(ctx, px, plot.y(v), 4, SERIES[f]);
          else label(ctx, '↑', px, plot.top + 22, SERIES[f], 'center');
        }
      }
      // the middle of the top edge is the one place a U-shaped chart leaves empty
      const middle = plot.x(MAX_DEGREE / 2);
      let ly = plot.top + 12;
      const legend = (text: string, colour: string) => {
        label(ctx, text, middle, ly, colour, 'center');
        ly += 16;
      };
      legend('training error', INK.data);
      if (showTest) legend('test error', INK.truth);
      legend('5-fold cross-validation', INK.estimate);
      legend(`▲ cross-validation picks degree ${cvBest}`, INK.estimate);
    },
    [errors, cv, cvDetail, cvFold, cvBest, testBest, degree, cap, showTest, noiseVariance],
  );

  // --- pointer handling -----------------------------------------------------

  const toData = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = mainPlot(e.currentTarget.clientWidth);
    const x = clamp(plot.xInv(px), 0, 1);
    const y = clamp(
      Y_RANGE[0] + ((plot.top + plot.height - py) / plot.height) * (Y_RANGE[1] - Y_RANGE[0]),
      Y_RANGE[0],
      Y_RANGE[1],
    );
    return { px, py, plot, x, y };
  };

  const onMainDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { px, py, plot, x, y } = toData(e);
    let best = -1;
    let bestD = 16;
    for (let i = 0; i < count; i++) {
      const d = Math.hypot(plot.x(points.xs[i]) - px, plot.y(points.ys[i]) - py);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    }
    if (best < 0) {
      if (count >= MAX_POINTS || px < plot.left || px > plot.left + plot.width) return;
      best = count;
      setPoints({ xs: [...points.xs, x], ys: [...points.ys, y] });
    }
    drag.current = best;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMainMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const index = drag.current;
    if (index === null) return;
    const { x, y } = toData(e);
    setPoints((prev) => ({
      xs: prev.xs.map((v, i) => (i === index ? x : v)),
      ys: prev.ys.map((v, i) => (i === index ? y : v)),
    }));
  };

  const onErrorPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && !(e.buttons & 1) && e.pointerType === 'mouse') return;
    const [px] = pointerPos(e);
    const plot = errorPlot(e.currentTarget.clientWidth, cap);
    setDegree(clamp(Math.round(plot.xInv(px)), 0, MAX_DEGREE));
  };

  const newNoise = () => {
    setGhosts((g) => [...g, points].slice(-MAX_GHOSTS));
    setPoints({ xs: points.xs, ys: addNoise(mulberry32(seed * 7919 + round + 1), truth, points.xs, noise) });
    setRound(round + 1);
  };

  const playCv = () => {
    clock.current = 0;
    setCvFold(0);
  };

  const judge = showTest ? errors.testing : cv;
  const judgeBest = showTest ? testBest : cvBest;
  const verdict: 'stiff' | 'right' | 'wild' =
    judge[degree] <= 1.3 * judge[judgeBest] ? 'right' : degree < judgeBest ? 'stiff' : 'wild';
  const unseen = showTest ? 'the test points' : 'held-out points';

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-5">
        <canvas
          ref={mainRef}
          className="block w-full cursor-crosshair touch-none lg:col-span-3"
          style={{ height: HEIGHT }}
          aria-label="Training points scattered about a hidden curve, with a fitted polynomial of the chosen degree. Drag a point to move it or tap an empty spot to add one."
          onPointerDown={onMainDown}
          onPointerMove={onMainMove}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
        <canvas
          ref={errorRef}
          className="block w-full cursor-pointer touch-none border-t border-white/5 lg:col-span-2 lg:border-l lg:border-t-0"
          style={{ height: HEIGHT }}
          aria-label="Training error, test error and cross-validated error for each polynomial degree from 0 to 15. Tap a degree to select it."
          onPointerDown={onErrorPointer}
          onPointerMove={onErrorPointer}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Degree of the polynomial (number of knobs − 1)"
          value={degree}
          displayValue={fit.degree < degree ? `${degree} (capped at ${fit.degree})` : degree}
          min={0}
          max={MAX_DEGREE}
          onValueChange={setDegree}
          tone="amber"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Noise level (standard deviation)"
            value={noise}
            displayValue={fixed(noise, 2)}
            min={0.05}
            max={0.8}
            step={0.05}
            onValueChange={(v) => {
              setNoise(v);
              rebuild(truthId, v, n, seed);
            }}
          />
          <LabeledSlider
            label="Number of training points"
            value={n}
            displayValue={count}
            min={10}
            max={100}
            step={5}
            onValueChange={(v) => {
              setN(v);
              rebuild(truthId, noise, v, seed);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Hidden truth</span>
            <OptionGroup<TruthId>
              aria-label="The hidden curve"
              value={truthId}
              onValueChange={(t) => {
                setTruthId(t);
                rebuild(t, noise, n, seed);
              }}
              options={(Object.keys(TRUTHS) as TruthId[]).map((id) => ({ value: id, label: TRUTHS[id].label }))}
            />
          </div>
          <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
            Show the truth
          </ToggleButton>
          <ToggleButton pressed={showTest} onPressedChange={setShowTest}>
            Show the test set
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={newNoise}>
            New noise, same truth
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              rebuild(truthId, noise, n, seed + 1);
            }}
          >
            New sample
          </ActionButton>
          <ActionButton onClick={playCv}>{cvFold === null ? 'Play 5-fold cross-validation' : 'Replay the folds'}</ActionButton>
          {cvFold !== null && (
            <>
              <ActionButton
                onClick={() => {
                  setFoldSeed(foldSeed + 1);
                  playCv();
                }}
              >
                Deal new folds
              </ActionButton>
              <ActionButton onClick={() => setCvFold(null)}>Hide the folds</ActionButton>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={errorText(errors.training[degree])} label="training error at this degree" />
          <DemoStat
            value={showTest ? errorText(errors.testing[degree]) : 'hidden'}
            label={`test error (${TEST_SIZE} unseen points)`}
            alarming={showTest && errors.testing[degree] > 3 * errors.testing[testBest]}
          />
          <DemoStat value={errorText(cv[degree])} label="cross-validated error" tone="amber" />
          <DemoStat value={cvBest} label="degree cross-validation picks" tone="amber" />
          <DemoStat value={showTest ? testBest : 'hidden'} label="degree with the lowest test error" />
        </div>

        <DemoCallout tone={verdict === 'right' ? 'emerald' : verdict === 'stiff' ? 'cyan' : 'rose'}>
          {verdict === 'stiff' && (
            <>
              Too stiff. A polynomial of degree {fit.degree} cannot bend enough to follow the hidden curve, so it is
              wrong in much the same way whatever the noise does. Press New noise a few times: the amber curve barely
              moves, and it stays wrong. That steady error is bias.
            </>
          )}
          {verdict === 'right' && (
            <>
              About right. The curve follows the hidden shape and passes over most of the noise. Its error on{' '}
              {unseen}, {fixed(judge[degree], 3)}, is not far above the noise variance of {fixed(noiseVariance, 3)},
              which no model can beat on average.
            </>
          )}
          {verdict === 'wild' && (
            <>
              Too flexible. The training error is {fixed(errors.training[degree], 3)}
              {errors.training[degree] < noiseVariance ? ', below the noise variance, so the curve is fitting the noise' : ''}
              . On {unseen} the error is {errorText(judge[degree])}. Press New noise a few times and watch the curve
              thrash about: that is variance.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal discs: the training points. Drag one to move it, or tap an empty spot to add one. Hollow circles: test
          points from the same world, which the fit never sees. Dashed white: the hidden truth. Amber: the fitted
          polynomial, and in the chart the cross-validated error, which is computed from the training points alone.
          The white ring in the chart marks the lowest test error and the amber triangle the degree cross-validation
          picks. During cross-validation each colour is one fold; the greyed fold is held out and the rose bars are
          its errors. Faint amber curves are fits to earlier noise draws. Tap the chart to choose a degree.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
