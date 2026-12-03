'use client';

import React, { useMemo, useState } from 'react';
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
  advanceMassShiftRun,
  firstOrderMassSquared,
  latticeTadpole,
  loopDegree,
  loopGrowthExponent,
  loopIntegralClosed,
  loopIntegralNumeric,
  loopIntegrand,
  makeMassShiftRun,
  THERMALISATION_SWEEPS,
  measuredMassSquared,
  type LoopDimension,
  type LoopKind,
} from '@/lib/qft/renormalisation';
import { INK, SERIES, drawAxes, drawCurve, disc, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, plusMinus, pull, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading, UV_SOFT, fillUnder, integerTicks, log10, powerOfTen } from './shared';

/**
 * The simplest loop integral, cut off at momentum Λ, in one to four
 * dimensions: quadrature against the closed form, the contribution of each
 * decade of momentum, and the same divergence on a lattice, where a Monte
 * Carlo simulation measures the mass shift it causes.
 */

const LOG_MIN = -1;
const LOG_MAX = 5;
const BOX = 4;
const EXACT_SIZES = [8, 16, 32, 64, 128, 256];
const MC_SIZES = [8, 16, 32];
const MEASUREMENT_CAP = 60000;
const INITIAL_TARGET = 60000;
const MARGIN = { left: 54, right: 14, top: 26, bottom: 40 };
const DIMENSIONS: LoopDimension[] = [1, 2, 3, 4];
const DIM_COLOURS = [SERIES[0], SERIES[1], SERIES[2], SERIES[5]];

const GROWTH: Record<number, string> = {
  [-3]: 'converges',
  [-2]: 'converges',
  [-1]: 'converges',
  0: 'grows like ln Λ',
  1: 'grows like Λ',
  2: 'grows like Λ^2',
};

export function ALoopThatDiverges() {
  const [kind, setKind] = useState<LoopKind>('tadpole');
  const [d, setD] = useState<LoopDimension>(4);
  const [logCutoff, setLogCutoff] = useState(2);
  const [logAxis, setLogAxis] = useState(true);
  const [lambda, setLambda] = useState(1);
  const [seed, setSeed] = useState(1);
  const [target, setTarget] = useState(INITIAL_TARGET);
  const [, setTick] = useState(0);

  const cutoff = 10 ** logCutoff;
  const degree = loopDegree(kind, d);

  // --- Panel 1: the integral -------------------------------------------------
  const xs = useMemo(() => {
    const out: number[] = [];
    for (let x = LOG_MIN; x <= LOG_MAX + 1e-9; x += 0.05) out.push(x);
    return out;
  }, []);
  const curves = useMemo(
    () => DIMENSIONS.map((dim) => xs.map((x) => [x, loopIntegralClosed(kind, dim, 1, 10 ** x)] as [number, number])),
    [kind, xs],
  );
  const numericPoints = useMemo(() => {
    const pts: [number, number][] = [];
    for (let x = LOG_MIN; x <= LOG_MAX + 1e-9; x += 0.5) pts.push([x, loopIntegralNumeric(kind, d, 1, 10 ** x, 800)]);
    return pts;
  }, [kind, d]);
  const perDecade = useMemo(
    () => xs.map((x) => [x, 10 ** x * loopIntegrand(kind, d, 1, 10 ** x)] as [number, number]),
    [kind, d, xs],
  );
  const closedHere = loopIntegralClosed(kind, d, 1, cutoff);
  const numericHere = useMemo(() => loopIntegralNumeric(kind, d, 1, cutoff), [kind, d, cutoff]);
  const exponent = loopGrowthExponent(kind, d, 1, cutoff);

  const growthRef = useCanvas(
    (ctx, width, height) => {
      const selected = curves[d - 1];
      let yRange: [number, number];
      if (logAxis) {
        const hi = Math.max(...curves.map((c) => log10(c[c.length - 1][1]))) + 0.6;
        const lo = Math.max(Math.min(...curves.map((c) => log10(c[0][1]))) - 0.3, hi - 13);
        yRange = [lo, hi];
      } else {
        yRange = [0, 1.25 * closedHere];
      }
      const scale = logAxis ? log10 : (v: number) => v;
      const plot = makePlot(width, height, [LOG_MIN, LOG_MAX], yRange, MARGIN);
      drawAxes(
        ctx,
        plot,
        integerTicks(LOG_MIN, LOG_MAX),
        logAxis ? integerTicks(yRange[0], yRange[1], 3) : niceTicks(0, yRange[1], 4),
        {
          xLabel: 'cutoff Λ / m',
          yLabel: logAxis ? 'loop integral I(Λ), log scale' : 'loop integral I(Λ)',
          fmtX: powerOfTen,
          fmtY: logAxis ? powerOfTen : (v) => sig(v, 2),
        },
      );
      verticalMarker(ctx, plot, logCutoff, INK.uv);
      if (logAxis) {
        curves.forEach((c, i) => {
          if (i === d - 1) return;
          drawCurve(ctx, plot, c.map(([x, y]) => [x, scale(y)] as [number, number]), DIM_COLOURS[i], 1.25, [5, 4]);
          const end = c[c.length - 1];
          label(ctx, `d = ${i + 1}`, plot.left + plot.width - 4, plot.y(scale(end[1])) + (i === 0 ? 10 : -9), DIM_COLOURS[i], 'right');
        });
      }
      drawCurve(ctx, plot, selected.map(([x, y]) => [x, scale(y)] as [number, number]), INK.exact, 2.25);
      for (const [x, y] of numericPoints) {
        const py = plot.y(scale(y));
        if (py >= plot.top - 1 && py <= plot.top + plot.height + 1) disc(ctx, plot.x(x), py, 3, INK.sampled);
      }
      const py = plot.y(scale(closedHere));
      if (py >= plot.top) {
        ctx.strokeStyle = INK.uv;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(plot.x(logCutoff), py, 6.5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, `d = ${d}: closed form`, plot.left + 2, plot.top - 13, INK.exact);
      label(ctx, 'numerical integral', plot.left + plot.width - 4, plot.top - 13, INK.sampled, 'right');
    },
    [curves, numericPoints, d, logAxis, logCutoff, closedHere],
  );

  const decadeRef = useCanvas(
    (ctx, width, height) => {
      let top = 0;
      for (const [x, y] of perDecade) if (x <= Math.max(logCutoff, 0.6) + 1e-9) top = Math.max(top, y);
      const yRange: [number, number] = [0, 1.2 * top];
      const plot = makePlot(width, height, [LOG_MIN, LOG_MAX], yRange, MARGIN);
      drawAxes(ctx, plot, integerTicks(LOG_MIN, LOG_MAX), niceTicks(0, yRange[1], 4), {
        xLabel: 'loop momentum p / m',
        yLabel: 'contribution per e-fold of p',
        fmtX: powerOfTen,
        fmtY: (v) => sig(v, 2),
      });
      fillUnder(ctx, plot, perDecade.filter(([x]) => x <= logCutoff + 1e-9), UV_SOFT);
      drawCurve(ctx, plot, perDecade, INK.exact, 2);
      verticalMarker(ctx, plot, logCutoff, INK.uv);
      verticalMarker(ctx, plot, 0, INK.dim, [2, 4]);
      label(ctx, 'p = m', plot.x(0) + 5, plot.top + plot.height - 10, INK.dim);
      label(ctx, 'Λ', plot.x(logCutoff) + 5, plot.top + 10, INK.uv);
      label(ctx, 'shaded area = I(Λ)', plot.left + 2, plot.top - 13, INK.uv);
      label(ctx, 'short distances →', plot.left + plot.width - 4, plot.top - 13, INK.dim, 'right');
    },
    [perDecade, logCutoff],
  );

  // --- Panel 2: the lattice --------------------------------------------------
  const tadpoles = useMemo(() => EXACT_SIZES.map((N) => latticeTadpole(N, BOX)), []);
  const runs = useMemo(() => MC_SIZES.map((N, i) => makeMassShiftRun(N, BOX, lambda, 1000 * seed + i)), [lambda, seed]);
  const goal = Math.min(target, MEASUREMENT_CAP);
  const fewest = Math.min(...runs.map((r) => r.chi.length));
  const running = fewest < goal;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (performance.now() - start < budgetMs) {
        let next = runs[0];
        for (const r of runs) if (r.chi.length < next.chi.length) next = r;
        if (next.chi.length >= goal) break;
        advanceMassShiftRun(next, 40);
      }
      setTick((t) => t + 1);
    },
    running,
    { budgetMs: 7 },
  );

  const estimates = runs.map((r) => measuredMassSquared(r));
  const firstOrder = useMemo(() => tadpoles.map((g) => firstOrderMassSquared(lambda, g)), [tadpoles, lambda]);
  const lastGain = tadpoles[tadpoles.length - 1] - tadpoles[tadpoles.length - 2];
  const logGain = Math.LN2 / (2 * Math.PI);
  const finest = EXACT_SIZES[EXACT_SIZES.length - 1];
  const extrapolated = (halvings: number) => firstOrder[firstOrder.length - 1] + (lambda / 2) * logGain * halvings;

  const latticeRef = useCanvas(
    (ctx, width, height) => {
      let top = firstOrder[firstOrder.length - 1];
      for (const e of estimates) if (Number.isFinite(e.value)) top = Math.max(top, e.value + e.error);
      const yRange: [number, number] = [0.94, top + 0.06];
      const plot = makePlot(width, height, [2.6, 8.4], yRange, MARGIN);
      drawAxes(ctx, plot, [3, 4, 5, 6, 7, 8], niceTicks(1, yRange[1], 4), {
        xLabel: `sites per side N of a box of side ${BOX}/M  (spacing a = ${BOX}/N)`,
        yLabel: 'measured mass squared / M^2',
        fmtX: (v) => String(2 ** v),
        fmtY: (v) => fixed(v, 2),
      });
      drawCurve(ctx, plot, [[2.6, 1], [8.4, 1]], INK.dim, 1.25, [5, 4]);
      // Continuum logarithm: a straight line of slope (λ/2) ln 2/(2π) per halving through the finest point.
      const anchor = firstOrder[firstOrder.length - 1];
      drawCurve(
        ctx,
        plot,
        [2.6, 8.4].map((x) => [x, anchor + (lambda / 2) * logGain * (x - 8)] as [number, number]),
        INK.uv,
        1.25,
        [2, 4],
      );
      drawCurve(ctx, plot, firstOrder.map((v, i) => [Math.log2(EXACT_SIZES[i]), v] as [number, number]), INK.exact, 2);
      firstOrder.forEach((v, i) => disc(ctx, plot.x(Math.log2(EXACT_SIZES[i])), plot.y(v), 3.5, INK.exact));
      estimates.forEach((e, i) => {
        if (!Number.isFinite(e.value) || !Number.isFinite(e.error)) return;
        errorPoint(ctx, plot, Math.log2(MC_SIZES[i]), e.value, e.value - e.error, e.value + e.error, INK.sampled, 3.5);
      });
      label(ctx, 'first order: 1 + (λ/2) G(0), exact G(0)', plot.left + 2, plot.top - 13, INK.exact);
      label(ctx, 'Monte Carlo', plot.left + plot.width - 4, plot.top - 13, INK.sampled, 'right');
      label(ctx, 'dashed: the mass M in the action', plot.left + plot.width - 6, plot.y(1) - 10, INK.dim, 'right');
      label(ctx, 'dotted: a pure logarithm', plot.left + 8, plot.top + 12, INK.uv);
    },
    [firstOrder, estimates.map((e) => `${e.value}:${e.error}`).join(), lambda],
  );

  const restart = (next: { lambda?: number; seed?: number }) => {
    if (next.lambda !== undefined) setLambda(next.lambda);
    if (next.seed !== undefined) setSeed(next.seed);
    setTarget(INITIAL_TARGET);
  };

  const integralName = kind === 'tadpole' ? 'one propagator' : 'two propagators';

  return (
    <DemoFrame>
      <PanelHeading step="1" title="The integral, cut off at momentum Λ">
        Choose the number of spacetime dimensions and slide the cutoff. The left plot is the loop integral; the right
        plot shows how much each range of momentum adds to it.
      </PanelHeading>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={growthRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The one-loop integral with ${integralName} in ${d} dimensions against the cutoff: it ${GROWTH[degree].replace('^2', ' squared')}. At cutoff ${sig(cutoff, 3)} m it is ${sig(closedHere, 4)}.`}
        />
        <canvas
          ref={decadeRef}
          className="h-[300px] w-full"
          role="img"
          aria-label="The contribution to the loop integral from each range of momentum, on a logarithmic momentum axis, with the part below the cutoff shaded"
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Spacetime dimensions</span>
            <OptionGroup
              aria-label="Spacetime dimensions"
              options={DIMENSIONS.map((dim) => ({ value: dim, label: `d = ${dim}` }))}
              value={d}
              onValueChange={setD}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Loop</span>
            <OptionGroup
              aria-label="Which loop integral"
              options={[
                { value: 'tadpole' as LoopKind, label: 'Mass shift: 1/(p² + m²)' },
                { value: 'bubble' as LoopKind, label: 'Scattering: 1/(p² + m²)²' },
              ]}
              value={kind}
              onValueChange={setKind}
            />
          </div>
          <ToggleButton pressed={logAxis} onPressedChange={setLogAxis}>
            Logarithmic vertical axis
          </ToggleButton>
        </div>

        <LabeledSlider
          label="Cutoff Λ: the largest momentum kept in the loop"
          value={logCutoff}
          displayValue={`Λ = ${sig(cutoff, 3)} m`}
          min={LOG_MIN}
          max={LOG_MAX}
          step={0.05}
          onValueChange={setLogCutoff}
          tone="fuchsia"
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(numericHere, 6)} label="I(Λ) by numerical integration" />
          <DemoStat value={sig(closedHere, 6)} label="I(Λ) from the closed form" tone="emerald" />
          <DemoStat
            value={fixed(exponent, 3)}
            label="local growth exponent d ln I / d ln Λ"
            tone="fuchsia"
            alarming={degree > 0}
          />
          <DemoStat
            value={degree < 0 ? 'finite' : degree === 0 ? 'ln Λ' : degree === 1 ? 'Λ' : 'Λ^2'}
            label={`power counting: d − ${kind === 'tadpole' ? 2 : 4} = ${String(degree).replace('-', '−')}`}
            tone={degree < 0 ? 'emerald' : 'rose'}
          />
        </div>

        <DemoCallout tone={degree < 0 ? 'emerald' : 'rose'}>
          {degree < 0 ? (
            <>
              In d = {d} this integral converges: momenta far above m add almost nothing, so the cutoff can be sent to
              infinity and forgotten.{' '}
              {d === 1
                ? 'One dimension is quantum mechanics, which has no ultraviolet problem.'
                : 'Raise the dimension, or switch to the mass-shift loop, and that stops being true.'}
            </>
          ) : degree === 0 ? (
            <>
              In d = {d} every e-fold of momentum adds the same amount, so the integral grows like ln Λ and never
              stops: a logarithmic divergence. No momentum scale is special; the trouble comes equally from every
              scale above m.
            </>
          ) : (
            <>
              In d = {d} the integral grows like Λ{degree === 2 ? <sup>2</sup> : null}: the right-hand plot keeps climbing, and almost the whole
              answer comes from momenta just below the cutoff, which is to say from the shortest distances the
              calculation admits. Nothing physical should depend on those.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="The same divergence on a lattice, and what it does to the mass">
        A lattice of spacing a is a cutoff Λ ≈ π/a. The mass squared in the action is held at M<sup>2</sup> and the
        coupling at λ while the lattice is refined; the mass a measurement would find does not stay put.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={latticeRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Measured mass squared against lattice fineness for bare coupling ${lambda}: first-order values rise from ${fixed(firstOrder[0], 3)} at 8 sites per side to ${fixed(firstOrder[firstOrder.length - 1], 3)} at 256, with Monte Carlo measurements at 8, 16 and 32.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {running ? (
            <ActionButton primary onClick={() => setTarget(fewest)}>
              Pause
            </ActionButton>
          ) : (
            <ActionButton primary onClick={() => setTarget(MEASUREMENT_CAP)} disabled={fewest >= MEASUREMENT_CAP}>
              Run
            </ActionButton>
          )}
          <ActionButton onClick={() => restart({ seed: seed + 1 })}>New run</ActionButton>
          <span className="text-xs text-muted-foreground">
            {fewest.toLocaleString('en-US')} of at most {MEASUREMENT_CAP.toLocaleString('en-US')} measurements on each
            lattice, after {THERMALISATION_SWEEPS} thermalisation sweeps
          </span>
        </div>

        <LabeledSlider
          label="Bare coupling λ in the action, in units of M²"
          value={lambda}
          displayValue={`λ = ${lambda.toFixed(2)} M²`}
          min={0}
          max={3}
          step={0.25}
          onValueChange={(value) => restart({ lambda: value })}
          tone="rose"
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MC_SIZES.map((N, i) => (
            <DemoStat
              key={N}
              value={plusMinus(estimates[i].value, estimates[i].error, 3)}
              label={`measured mass² at N = ${N}; first order ${fixed(firstOrder[i], 3)} (${pull(estimates[i].value, estimates[i].error, firstOrder[i])} away)`}
            />
          ))}
          <DemoStat
            value={fixed(lastGain, 4)}
            label={`growth of G(0) from N = ${finest / 2} to ${finest}; ln 2/(2π) = ${fixed(logGain, 4)}`}
            tone="emerald"
          />
        </div>

        <DemoCallout tone="rose">
          {lambda === 0 ? (
            <>
              With λ = 0 the field is free and the measured mass is the M in the action at every spacing. Turn the
              coupling up to see the loop at work.
            </>
          ) : (
            <>
              With M and λ fixed, first-order perturbation theory gives a measured mass squared of{' '}
              {fixed(firstOrder[0], 3)} M<sup>2</sup> at a = {fixed(BOX / 8, 2)}/M and {fixed(firstOrder[5], 3)} M
              <sup>2</sup> at a = {fixed(BOX / finest, 4)}/M. Each halving of the spacing adds another{' '}
              {fixed((lambda / 2) * logGain, 4)} M<sup>2</sup>, for ever: at a = 10<sup>−20</sup>/M it would be{' '}
              {fixed(extrapolated(Math.log2(1e20 * (BOX / finest))), 2)} M<sup>2</sup>. A theory defined by fixed
              numbers in its action has no continuum limit. Something in the action has to change with the cutoff.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1; momenta in units of the mass m, and in panel 2 lengths in units of 1/M. Panel 1:
          emerald is the closed form, lime dots are Simpson’s-rule integrals, fuchsia marks the cutoff, and dashed
          curves are the other dimensions. The horizontal axis is logarithmic, so the right-hand plot shows p times
          the integrand: equal areas are then equal contributions. Panel 2 is two-dimensional φ<sup>4</sup> theory on
          a periodic N × N lattice. Emerald uses the exact free-field G(0) = ⟨φ<sup>2</sup>⟩ on the same lattice and
          is a first-order formula, so it drifts from the truth as λ grows. Lime points are Metropolis simulations
          (a sweep plus one whole-field shift per measurement) of the inverse zero-momentum two-point function, with
          jackknife errors from 20 bins; they stop at N = 32 because finer lattices take too long in a browser.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
