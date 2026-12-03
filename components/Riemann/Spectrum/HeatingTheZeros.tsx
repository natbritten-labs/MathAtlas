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
  HEAT_QUADRATURE_POINTS,
  flowZeros,
  gapRoughness,
  heatHScaled,
  heatZeros,
  makeZeroFlow,
  stepZeroFlow,
  toyHeat,
  toyHeatZeros,
  type FlowZero,
  type ZeroFlow,
} from '@/lib/rh/spectrum';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, Progress, useZeros } from '../Explicit/shared';

/**
 * The de Bruijn–Newman family H_t. The upper chart is H_t(x) at the chosen t
 * with its real zeros; the lower one traces every real zero across t, found
 * by root-finding, with the paths predicted by the equation of motion of the
 * zeros drawn over them. A second view is a two-term toy whose threshold can
 * be seen.
 */

type View = 'zeta' | 'toy';
const VIEWS: { value: View; label: string }[] = [
  { value: 'zeta', label: 'The zeros of zeta, heated and cooled' },
  { value: 'toy', label: 'A toy whose threshold you can see' },
];

const T_MIN = -2.5;
const T_MAX = 12;
/** The chart shows x/2 from 0 to 65, so that at t = 0 the zeros sit at the heights of the zeros of zeta. */
const X_MAX = 130;
const X_STEP = 0.2;
/** Zeros of zeta carried by the equation of motion (those beyond are a smooth density). */
const TRACKED = 100;
/** The known bounds 0 ≤ Λ ≤ 0.2. */
const LAMBDA_UPPER = 0.2;
const MARGIN = { left: 44, right: 12, top: 14, bottom: 36 };

/** The values of t at which the real zeros are found: every 0.05 below zero, every 0.2 above. */
const ROWS: number[] = [];
for (let i = 0; i <= 50; i++) ROWS.push(-0.05 * i);
for (let i = 1; i <= 60; i++) ROWS.push(0.2 * i);

interface Traced {
  rows: { t: number; zeros: number[] }[];
  forward: ZeroFlow | null;
  backward: ZeroFlow | null;
  predicted: { t: number; zeros: FlowZero[] }[];
}

const TOY_T_MIN = -1.5;
const TOY_T_MAX = 2.5;

export function HeatingTheZeros() {
  const [view, setView] = useState<View>('zeta');
  const [t, setT] = useState(0);
  const [direction, setDirection] = useState(0);
  const [showPrediction, setShowPrediction] = useState(true);
  const [a, setA] = useState(1.5);
  const [toyT, setToyT] = useState(1.2);
  const [toyPlaying, setToyPlaying] = useState(false);
  const [, setTick] = useState(0);
  const dragging = useRef(false);

  const { zeros: zetaZeros, found, ready } = useZeros(TRACKED);
  const traced = useMemo<Traced>(() => ({ rows: [], forward: null, backward: null, predicted: [] }), []);

  // Trace the zeros row by row, then run the equation of motion out from t = 0 both ways.
  const flowsDone = traced.forward !== null && traced.forward.t >= T_MAX - 1e-9 && traced.backward !== null && traced.backward.t <= T_MIN + 1e-9;
  const working = traced.rows.length < ROWS.length || !flowsDone;
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const spent = () => performance.now() - start;
      while (traced.rows.length < ROWS.length && spent() < budgetMs) {
        const row = ROWS[traced.rows.length];
        traced.rows.push({ t: row, zeros: heatZeros(row, X_MAX) });
      }
      if (ready && traced.rows.length === ROWS.length) {
        if (!traced.forward || !traced.backward) {
          const start0 = zetaZeros.slice(0, TRACKED).map((g) => 2 * g);
          traced.forward = makeZeroFlow(start0);
          traced.backward = makeZeroFlow(start0);
          traced.predicted.push({ t: 0, zeros: flowZeros(traced.forward, X_MAX) });
        }
        const { forward, backward } = traced;
        while (forward.t < T_MAX - 1e-9 && spent() < budgetMs) {
          stepZeroFlow(forward, 0.02);
          stepZeroFlow(forward, 0.02);
          traced.predicted.push({ t: forward.t, zeros: flowZeros(forward, X_MAX) });
        }
        while (forward.t >= T_MAX - 1e-9 && backward.t > T_MIN + 1e-9 && spent() < budgetMs) {
          stepZeroFlow(backward, -0.005);
          stepZeroFlow(backward, -0.005);
          traced.predicted.push({ t: backward.t, zeros: flowZeros(backward, X_MAX) });
        }
      }
      setTick((n) => n + 1);
      const done = traced.forward && traced.backward && traced.forward.t >= T_MAX - 1e-9 && traced.backward.t <= T_MIN + 1e-9;
      return !done;
    },
    view === 'zeta' && working,
    { budgetMs: 9 },
  );
  const workDone =
    traced.rows.length +
    (traced.forward ? Math.round((traced.forward.t / T_MAX) * 30) : 0) +
    (traced.backward ? Math.round((traced.backward.t / T_MIN) * 30) : 0);

  useAnimationLoop((dt) => {
    const next = Math.max(T_MIN, Math.min(T_MAX, t + direction * dt * (t < 0.5 ? 0.6 : 1.5)));
    setT(next);
    if (next === T_MIN || next === T_MAX) setDirection(0);
  }, view === 'zeta' && direction !== 0);

  useAnimationLoop((dt) => {
    const next = Math.max(TOY_T_MIN, toyT - 0.5 * dt);
    setToyT(next);
    if (next === TOY_T_MIN) setToyPlaying(false);
  }, view === 'toy' && toyPlaying);

  // ---- Zeta view ---------------------------------------------------------------------------------------------
  const nowZeros = useMemo(() => heatZeros(t, X_MAX), [t]);
  const curve = useMemo(() => {
    const n = Math.round(X_MAX / X_STEP);
    const raw = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) {
      const x = i * X_STEP;
      // Take out what is left of the decay, so that the wiggles are of comparable size.
      raw[i] = heatHScaled(t, x) * Math.exp(0.1 * x) * (1 + x) ** -1.75;
    }
    // Then scale each stretch to its own height: the largest value within 10 either side.
    const reach = Math.round(10 / X_STEP);
    const points: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      let envelope = 0;
      for (let j = Math.max(0, i - reach); j <= Math.min(n, i + reach); j++) envelope = Math.max(envelope, Math.abs(raw[j]));
      points.push([(i * X_STEP) / 2, envelope > 0 ? raw[i] / envelope : 0]);
    }
    return points;
  }, [t]);

  // What the equation of motion says at the chosen t.
  const predictedNow = useMemo(() => {
    let best: Traced['predicted'][number] | null = null;
    for (const record of traced.predicted) if (!best || Math.abs(record.t - t) < Math.abs(best.t - t)) best = record;
    return best && Math.abs(best.t - t) < 0.03 ? best.zeros : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, traced.predicted.length]);
  const complexNow = predictedNow ? predictedNow.filter((z) => z.im > 0) : [];
  let worstError = NaN;
  if (predictedNow) {
    const real = predictedNow.filter((z) => z.im === 0);
    if (real.length === nowZeros.length) {
      worstError = 0;
      real.forEach((z, k) => {
        worstError = Math.max(worstError, Math.abs(z.re - nowZeros[k]) / 2);
      });
    }
  }
  const roughness = gapRoughness(nowZeros);
  const roughnessAtZero = useMemo(() => gapRoughness(heatZeros(0, X_MAX)), []);

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, X_MAX / 2], [-1.25, 1.25], { ...MARGIN, bottom: 22 });
      drawAxes(ctx, plot, niceTicks(0, X_MAX / 2, width < 480 ? 5 : 10), [-1, 0, 1], { fmtY: (v) => String(v) });
      drawCurve(ctx, plot, [[0, 0], [X_MAX / 2, 0]], INK.axis, 1);
      drawCurve(ctx, plot, curve, INK.computed, 1.8);
      for (const z of complexNow) {
        disc(ctx, plot.x(z.re / 2), plot.y(0), 6, INK.errorSoft);
        label(ctx, 'pair gone', plot.x(z.re / 2), plot.y(0) + 16, INK.error, 'center');
      }
      for (const z of nowZeros) disc(ctx, plot.x(z / 2), plot.y(0), 3.5, INK.zero);
      label(ctx, `H_t(x) at t = ${fixed(t, 2)}, each stretch scaled to its own height`, plot.left + 6, plot.top + 9, INK.dim);
    },
    [curve, nowZeros, complexNow.length, t, view],
  );

  const diagramPlot = (width: number, height: number) => makePlot(width, height, [0, X_MAX / 2], [T_MIN, T_MAX], MARGIN);
  const diagramRef = useCanvas(
    (ctx, width, height) => {
      const plot = diagramPlot(width, height);
      drawAxes(ctx, plot, niceTicks(0, X_MAX / 2, width < 480 ? 5 : 10), [-2, 0, 2, 4, 6, 8, 10, 12], {
        xLabel: 'x/2  (at t = 0, the heights γ of the zeros of zeta)',
        yLabel: 't',
        fmtY: (v) => String(v),
      });
      // The bounds on Λ reached before the 2026 proof, which puts the threshold at the band's lower edge.
      ctx.fillStyle = INK.provedSoft;
      ctx.fillRect(plot.left, plot.y(LAMBDA_UPPER), plot.width, plot.y(0) - plot.y(LAMBDA_UPPER));
      drawCurve(ctx, plot, [[0, 0], [X_MAX / 2, 0]], INK.proved, 1.2);
      drawCurve(ctx, plot, [[0, LAMBDA_UPPER], [X_MAX / 2, LAMBDA_UPPER]], INK.proved, 1.2);
      label(ctx, '0 ≤ Λ ≤ 0.2 before 2026; now Λ = 0', plot.left + 6, plot.y(LAMBDA_UPPER) - 9, INK.proved);
      // Real zeros found by root-finding, row by row.
      ctx.fillStyle = INK.zero;
      for (const row of traced.rows) {
        const py = plot.y(row.t);
        for (const z of row.zeros) ctx.fillRect(plot.x(z / 2) - 1.6, py - 1.6, 3.2, 3.2);
      }
      // The equation of motion, run out from t = 0.
      if (showPrediction) {
        for (const record of traced.predicted) {
          const py = plot.y(record.t);
          for (const z of record.zeros) {
            ctx.fillStyle = z.im > 0 ? INK.error : INK.smooth;
            ctx.fillRect(plot.x(z.re / 2) - 0.6, py - 0.6, 1.2, 1.2);
          }
        }
      }
      drawCurve(ctx, plot, [[0, t], [X_MAX / 2, t]], INK.text, 1.2, [4, 3]);
      label(ctx, `t = ${fixed(t, 2)}`, plot.left + plot.width - 4, plot.y(t) - 9, INK.text, 'right');
    },
    [traced.rows.length, traced.predicted.length, showPrediction, t, view],
  );

  const pickT = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [, py] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = diagramPlot(canvas.clientWidth, canvas.clientHeight);
    const value = T_MIN + ((plot.top + plot.height - py) / plot.height) * (T_MAX - T_MIN);
    setDirection(0);
    setT(Math.max(T_MIN, Math.min(T_MAX, Math.round(value * 20) / 20)));
  };

  const lost = 14 - nowZeros.filter((z) => z <= 122).length;
  const zetaStory =
    Math.abs(t) < 0.025
      ? `At t = 0 the function is ξ(½ + ix/2)/8 and its zeros are the zeros of zeta: ${nowZeros.slice(0, 3).map((z) => fixed(z / 2, 2)).join(', ')}, … The Riemann hypothesis, proved in November 2026, says that every one of them, at every height, is real. Drag t up to heat them and down to cool them.`
      : t > 0
        ? `Heated to t = ${fixed(t, 2)}, every zero has moved left and the gaps have evened out: the unevenness of the spacing is ${fixed(roughness, 2)}, against ${fixed(roughnessAtZero, 2)} at t = 0. Zeros that were close have pushed apart, and none can collide: going forward in t, real zeros stay real. ${t <= LAMBDA_UPPER ? 'You are inside the band 0 ≤ Λ ≤ 0.2 that older methods had reached; since November 2026 the threshold is known to be exactly 0.' : 'For t ≥ ½ de Bruijn proved in 1950 that every zero is real; by 2021 that had been brought down to t ≥ 0.2.'}`
        : lost > 0
          ? `Cooled to t = ${fixed(t, 2)}, ${lost === 2 ? 'a pair of zeros has' : `${lost} zeros have`} collided and left the real axis${complexNow.length ? `: the equation of motion puts ${complexNow.map((z) => `one pair at x/2 = ${fixed(z.re / 2, 2)} ± ${fixed(z.im / 2, 2)}i`).join(' and ')}` : ''}. H_t now has zeros that are not real, so this t is below Λ. That much was certain already, since Λ ≥ 0: for every negative t some pair has collided somewhere. What the chart adds is where the first collisions among the low zeros happen.`
          : `Cooled to t = ${fixed(t, 2)}, the zeros have drifted right and close pairs have drawn closer, but all 14 in this window are still real. By the theorem of Rodgers and Tao, H_t already has non-real zeros for this t; the pairs that collided are far above this window. The first collision in the window comes near t = −1.28, at x/2 ≈ 60.5.`;

  // ---- Toy view ----------------------------------------------------------------------------------------------
  const threshold = Math.log(a);
  const toy = toyHeatZeros(a, toyT);
  const toyPlot = (width: number, height: number) =>
    makePlot(width, height, [0, 2 * Math.PI], [TOY_T_MIN, TOY_T_MAX], { ...MARGIN, top: height * 0.42 });
  const toyRef = useCanvas(
    (ctx, width, height) => {
      const piTicks = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 2 * Math.PI];
      const piLabels = ['0', 'π/2', 'π', '3π/2', '2π'];
      const fmtPi = (v: number) => piLabels[piTicks.findIndex((p) => Math.abs(p - v) < 1e-9)] ?? '';
      // Upper panel: the function itself, scaled by its largest value.
      const top = makePlot(width, height, [0, 2 * Math.PI], [-0.6, 1.1], { ...MARGIN, top: 14, bottom: height * 0.62 });
      drawAxes(ctx, top, piTicks, [0, 1], { fmtX: () => '', fmtY: (v) => String(v) });
      drawCurve(ctx, top, [[0, 0], [2 * Math.PI, 0]], INK.axis, 1);
      const scale = a + Math.exp(toyT);
      const points: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const x = (2 * Math.PI * i) / 300;
        points.push([x, toyHeat(a, toyT, x) / scale]);
      }
      drawCurve(ctx, top, points, INK.computed, 2);
      if (toy.real) {
        disc(ctx, top.x(Math.PI - toy.offset), top.y(0), 4, INK.zero);
        disc(ctx, top.x(Math.PI + toy.offset), top.y(0), 4, INK.zero);
      } else {
        disc(ctx, top.x(Math.PI), top.y(toyHeat(a, toyT, Math.PI) / scale), 4, INK.error);
        label(ctx, 'the curve no longer reaches zero', top.x(Math.PI), top.y(0) + 12, INK.error, 'center');
      }
      label(ctx, `a + e^t cos x at t = ${fixed(toyT, 2)}`, top.left + 6, top.top + 9, INK.dim);
      // Lower panel: where the two zeros are for every t.
      const plot = toyPlot(width, height);
      drawAxes(ctx, plot, piTicks, niceTicks(TOY_T_MIN, TOY_T_MAX, 5), { xLabel: 'x', yLabel: 't', fmtX: fmtPi, fmtY: (v) => String(v) });
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      const ghostLeft: [number, number][] = [];
      const ghostRight: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const s = TOY_T_MIN + ((TOY_T_MAX - TOY_T_MIN) * i) / 400;
        const z = toyHeatZeros(a, s);
        if (z.real) {
          left.push([Math.PI - z.offset, s]);
          right.push([Math.PI + z.offset, s]);
        } else {
          ghostLeft.push([Math.PI - z.offset, s]);
          ghostRight.push([Math.PI + z.offset, s]);
        }
      }
      if (threshold > TOY_T_MIN && threshold < TOY_T_MAX) {
        left.unshift([Math.PI, threshold]);
        right.unshift([Math.PI, threshold]);
        drawCurve(ctx, plot, [[0, threshold], [2 * Math.PI, threshold]], INK.proved, 1.2);
        label(ctx, `this toy’s Λ = ln a = ${fixed(threshold, 2)}`, plot.left + 6, plot.y(threshold) - 9, INK.proved);
        drawCurve(ctx, plot, [[Math.PI, TOY_T_MIN], [Math.PI, threshold]], INK.error, 2);
      }
      drawCurve(ctx, plot, ghostLeft, INK.error, 1.2, [3, 4]);
      drawCurve(ctx, plot, ghostRight, INK.error, 1.2, [3, 4]);
      drawCurve(ctx, plot, left, INK.zero, 2.2);
      drawCurve(ctx, plot, right, INK.zero, 2.2);
      drawCurve(ctx, plot, [[0, toyT], [2 * Math.PI, toyT]], INK.text, 1.2, [4, 3]);
      if (toy.real) {
        disc(ctx, plot.x(Math.PI - toy.offset), plot.y(toyT), 4, INK.zero);
        disc(ctx, plot.x(Math.PI + toy.offset), plot.y(toyT), 4, INK.zero);
      } else {
        disc(ctx, plot.x(Math.PI), plot.y(toyT), 4, INK.error);
      }
    },
    [a, toyT, toy.real, toy.offset, threshold, view],
  );

  const toyStory = toy.real
    ? `At t = ${fixed(toyT, 2)} the two zeros are real, at x = π ± ${fixed(toy.offset, 3)}. Run time backward and they close on one another; they meet at t = ln a = ${fixed(threshold, 3)}.${Math.abs(a - 1) < 1e-9 ? ' With a = 1 the threshold is exactly 0: at t = 0 the zeros are real, but only just, as a double zero at π. That is the position of zeta: Rodgers and Tao proved it cannot be any better, and the 2026 proof of the hypothesis that it is no worse.' : ''}`
    : `At t = ${fixed(toyT, 2)}, below ln a = ${fixed(threshold, 3)}, the curve has lifted off the axis and the zeros are the complex pair x = π ± ${fixed(toy.offset, 3)}i. The dashed rose curves show the imaginary part growing as t falls. Heat it again and the pair comes back to the real axis at t = ln a, and stays there.`;

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What the demo shows" />
      </div>

      {view === 'zeta' ? (
        <div style={{ background: INK.background }}>
          <canvas
            ref={curveRef}
            className="h-[170px] w-full"
            role="img"
            aria-label={`The function H sub t at t = ${fixed(t, 2)}, with ${nowZeros.length} real zeros between x/2 = 0 and 65`}
          />
          <canvas
            ref={diagramRef}
            className="h-[400px] w-full cursor-row-resize touch-pan-y"
            role="img"
            aria-label={`The paths of the real zeros of H sub t as t runs from ${T_MIN} to ${T_MAX}. Zeros drift left and spread out as t rises; below t = −1.28 pairs collide and disappear. The current t is ${fixed(t, 2)}`}
            onPointerDown={(e) => {
              dragging.current = true;
              pickT(e);
            }}
            onPointerMove={(e) => {
              if (dragging.current) pickT(e);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerLeave={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          />
        </div>
      ) : (
        <div style={{ background: INK.background }}>
          <canvas
            ref={toyRef}
            className="h-[420px] w-full"
            role="img"
            aria-label={`The toy function a plus e to the t times cos x with a = ${fixed(a, 2)} at t = ${fixed(toyT, 2)}, and the positions of its two zeros for every t: real above t = ${fixed(threshold, 2)}, a complex pair below`}
          />
        </div>
      )}

      {view === 'zeta' ? (
        <DemoControls>
          {working && (
            <Progress fraction={!ready && traced.rows.length === ROWS.length ? found / TRACKED : workDone / (ROWS.length + 60)} name="Zeros traced">
              {traced.rows.length < ROWS.length
                ? `tracing zeros: row ${traced.rows.length} of ${ROWS.length}`
                : !ready
                  ? `finding zeros of zeta: ${found} of ${TRACKED}`
                  : 'running the equation of motion'}
            </Progress>
          )}
          <LabeledSlider
            label="t: cool (left) or heat (right)"
            value={t}
            displayValue={`t = ${fixed(t, 2)}`}
            min={T_MIN}
            max={T_MAX}
            step={0.05}
            onValueChange={(value) => {
              setDirection(0);
              setT(value);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton primary onClick={() => setDirection(direction === 1 ? 0 : 1)}>
              {direction === 1 ? 'Pause' : 'Heat'}
            </ActionButton>
            <ActionButton onClick={() => setDirection(direction === -1 ? 0 : -1)}>{direction === -1 ? 'Pause' : 'Cool'}</ActionButton>
            <ActionButton
              onClick={() => {
                setDirection(0);
                setT(0);
              }}
            >
              Reset to t = 0
            </ActionButton>
            <ActionButton onClick={() => setShowPrediction(!showPrediction)}>
              {showPrediction ? 'Hide the predicted paths' : 'Show the predicted paths'}
            </ActionButton>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={nowZeros.length} label="real zeros with x/2 below 65" alarming={lost > 0} />
            <DemoStat value={Number.isFinite(roughness) ? fixed(roughness, 2) : '—'} label={`unevenness of the gaps (${fixed(roughnessAtZero, 2)} at t = 0)`} />
            <DemoStat
              value={Number.isFinite(worstError) ? worstError.toExponential(1) : '—'}
              label="largest gap between a traced zero and its predicted path, in x/2"
              tone="blue"
            />
            <DemoStat value="Λ = 0" label="a theorem since November 2026; the band is 0 ≤ Λ ≤ 0.2, what older methods had reached" tone="teal" />
          </div>
          <DemoCallout tone={lost > 0 ? 'rose' : undefined}>{zetaStory}</DemoCallout>
          <Legend>
            <Key colour={INK.zero}>real zeros of H<sub>t</sub>, found by root-finding</Key>
            <Key colour={INK.smooth}>paths predicted by the equation of motion</Key>
            <Key colour={INK.error}>a pair that has left the real axis (its real part)</Key>
            <Key colour={INK.proved}>the bounds on Λ proved before 2026 (now Λ = 0)</Key>
          </Legend>
          <DemoNote>
            H<sub>t</sub>(x) = ∫ e<sup>tu²</sup> Φ(u) cos(xu) du is computed by a {HEAT_QUADRATURE_POINTS}-point
            trapezoidal rule on a path shifted into the complex plane, which keeps full relative accuracy where the
            function is as small as 10<sup>−20</sup>; a test checks it against ξ. With Φ as usually written the zeros at
            t = 0 are at x = 2γ, so the charts show x/2. Tap or drag on the lower chart, or use the slider, to choose t. The
            fuchsia marks are sign changes of H<sub>t</sub> on a grid of 0.1 in x, refined; the blue paths come from
            integrating dx<sub>k</sub>/dt = 2 ∑ 1/(x<sub>k</sub> − x<sub>j</sub>) from the first {TRACKED} zeros of zeta
            at t = 0, with the zeros beyond them replaced by their smooth density. The range of t is limited by that
            approximation, not by the quadrature. These are double-precision computations; the bounds on Λ, and its
            value 0, are theorems proved by other means.
          </DemoNote>
        </DemoControls>
      ) : (
        <DemoControls>
          <LabeledSlider
            label="a: the weight at frequency 0"
            value={a}
            displayValue={`a = ${fixed(a, 2)}`}
            min={0.4}
            max={3}
            step={0.05}
            onValueChange={setA}
          />
          <LabeledSlider
            label="t"
            value={toyT}
            displayValue={`t = ${fixed(toyT, 2)}`}
            min={TOY_T_MIN}
            max={TOY_T_MAX}
            step={0.01}
            onValueChange={(value) => {
              setToyPlaying(false);
              setToyT(value);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              primary
              onClick={() => {
                if (!toyPlaying && toyT <= TOY_T_MIN + 1e-9) setToyT(TOY_T_MAX);
                setToyPlaying(!toyPlaying);
              }}
            >
              {toyPlaying ? 'Pause' : 'Run time backward'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setToyPlaying(false);
                setToyT(1.2);
                setA(1.5);
              }}
            >
              Reset
            </ActionButton>
            <ActionButton
              onClick={() => {
                setToyPlaying(false);
                setA(1);
                setToyT(0);
              }}
            >
              Barely true: a = 1, t = 0
            </ActionButton>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={fixed(threshold, 3)} label="this toy’s threshold, ln a" tone="teal" />
            <DemoStat value={toy.real ? 'real' : 'complex'} label="its zeros at this t" alarming={!toy.real} />
            <DemoStat
              value={toy.real ? `π ± ${fixed(toy.offset, 3)}` : `π ± ${fixed(toy.offset, 3)}i`}
              label="the pair of zeros nearest π"
              alarming={!toy.real}
            />
          </div>
          <DemoCallout tone={toy.real ? undefined : 'rose'}>{toyStory}</DemoCallout>
          <Legend>
            <Key colour={INK.computed}>the function at the chosen t</Key>
            <Key colour={INK.zero}>its real zeros, for every t</Key>
            <Key colour={INK.error} dashed>
              after the collision: π ± the imaginary part
            </Key>
            <Key colour={INK.proved}>the threshold</Key>
          </Legend>
          <DemoNote>
            Replace Φ by two point masses, weight a at u = 0 and weight 1 at u = 1, and the same integral gives
            H<sub>t</sub>(x) = a + e<sup>t</sup> cos x. Its zeros solve cos x = −a e<sup>−t</sup>, so they are all real
            exactly when t ≥ ln a: the toy has a de Bruijn–Newman constant, and it can be read off. For zeta the
            constant is the number Λ, and the Riemann hypothesis is the statement Λ ≤ 0. With Rodgers and Tao’s Λ ≥ 0,
            the proof of the hypothesis in 2026 gives Λ = 0.
          </DemoNote>
        </DemoControls>
      )}
    </DemoFrame>
  );
}
