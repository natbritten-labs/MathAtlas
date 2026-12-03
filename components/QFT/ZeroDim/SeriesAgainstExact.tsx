'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  bestTruncation,
  exactObservable,
  leastSquaresSlope,
  partialSums,
  quarticIntegral,
  ratToString,
  seriesCoefficients,
  seriesNumbers,
  type Observable,
} from '@/lib/qft/zero-dimensional';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { fixed, niceTicks, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading, log10Floor, powerOfTen } from './shared';

/**
 * The perturbation series of Z, log Z and ⟨x²⟩ against the exact integral.
 * Partial sums hug the exact curve near λ = 0 and then leave it, sooner the
 * higher the order; at fixed λ the error falls, bottoms out near order
 * 3/(2λ) at about e^(−3/(2λ)), and then grows without limit. The last panel
 * is Dyson's reason: for negative λ the integral does not exist.
 */

type Shown = 'Z' | 'logZ' | 'x2';

const MAX_K = 30;
const LAMBDA_MAX = 6;
const MARGIN = { left: 52, right: 14, top: 26, bottom: 40 };
const INVERSE = Array.from({ length: 29 }, (_, i) => 0.5 + 0.5 * i);

const OBSERVABLES: Record<Shown, { name: string; range: [number, number]; text: string }> = {
  Z: { name: 'Z', range: [0.6, 1.15], text: 'Z' },
  logZ: { name: 'log Z', range: [-0.45, 0.12], text: 'log Z' },
  x2: { name: '⟨x²⟩', range: [0.35, 1.15], text: '⟨x²⟩' },
};

/** The first few terms of a series with exact coefficients, as markup. */
function SeriesFormula({ observable }: { observable: Observable }) {
  const coefficients = seriesCoefficients(observable, 5);
  const terms: React.ReactNode[] = [];
  coefficients.forEach((c, k) => {
    if (c.num === BigInt(0)) return;
    const negative = c.num < BigInt(0);
    const num = (negative ? -c.num : c.num).toString();
    const den = c.den.toString();
    terms.push(
      <React.Fragment key={k}>
        {terms.length === 0 ? (negative ? '−' : '') : negative ? ' − ' : ' + '}
        {k === 0 ? ratToString({ num: negative ? -c.num : c.num, den: c.den }) : num !== '1' ? num : ''}
        {k > 0 && <>λ{k > 1 && <sup>{k}</sup>}</>}
        {k > 0 && den !== '1' ? `/${den}` : ''}
      </React.Fragment>,
    );
  });
  return <>{terms} …</>;
}

export function SeriesAgainstExact() {
  const [shown, setShown] = useState<Shown>('Z');
  const [K, setK] = useState(6);
  const [lambda, setLambda] = useState(0.3);
  const [dyson, setDyson] = useState(-0.3);

  const info = OBSERVABLES[shown];
  const coefficients = useMemo(() => seriesNumbers(shown), [shown]);

  // Panel 1: curves against λ.
  const grid = useMemo(() => Array.from({ length: 301 }, (_, i) => (LAMBDA_MAX * i) / 300), []);
  const exactCurve = useMemo(() => grid.map((l) => [l, exactObservable(shown, l)] as [number, number]), [grid, shown]);
  const sumCurves = useMemo(() => {
    const curves: [number, number][][] = Array.from({ length: MAX_K + 1 }, () => []);
    const [lo, hi] = OBSERVABLES[shown].range;
    const span = hi - lo;
    for (const l of grid) {
      partialSums(coefficients.slice(0, MAX_K + 1), l).forEach((s, k) => {
        curves[k].push([l, Math.max(lo - 3 * span, Math.min(hi + 3 * span, s))]);
      });
    }
    return curves;
  }, [grid, coefficients, shown]);

  // Panel 2: error against order at the chosen λ.
  const exact = useMemo(() => exactObservable(shown, lambda), [shown, lambda]);
  const sums = useMemo(() => partialSums(coefficients, lambda), [coefficients, lambda]);
  const errors = sums.map((s) => Math.abs(s - exact));
  const best = useMemo(() => bestTruncation(shown, lambda), [shown, lambda]);
  const floor = Math.exp(-3 / (2 * lambda));

  // Panel 3: the best error against 1/λ.
  const bestErrors = useMemo(() => INVERSE.map((u) => bestTruncation(shown, 1 / u).error), [shown]);
  const slope = useMemo(() => {
    const keep = INVERSE.map((u, i) => [u, Math.log(bestErrors[i])]).filter(([u]) => u >= 4);
    return leastSquaresSlope(
      keep.map((p) => p[0]),
      keep.map((p) => p[1]),
    );
  }, [bestErrors]);

  const curvesRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, LAMBDA_MAX], info.range, MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], niceTicks(info.range[0], info.range[1], 5), {
        xLabel: 'coupling λ',
        yLabel: info.name,
        fmtY: (v) => fixed(v, 1),
      });
      for (let k = 0; k <= K; k++) {
        ctx.globalAlpha = k === K ? 1 : 0.45;
        drawCurve(ctx, plot, sumCurves[k], SERIES[k % SERIES.length], k === K ? 2.5 : 1);
      }
      ctx.globalAlpha = 1;
      drawCurve(ctx, plot, exactCurve, INK.exact, 2.5);
      verticalMarker(ctx, plot, lambda, INK.accent);
      label(ctx, `λ = ${lambda.toFixed(2)} — drag`, plot.x(lambda) + 6, plot.top + plot.height - 12, INK.accent);
      label(ctx, `series up to order ${K}`, plot.left + 2, plot.top - 13, SERIES[K % SERIES.length]);
      label(ctx, 'exact integral', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
    },
    [info, sumCurves, exactCurve, K, lambda],
  );

  const errorRef = useCanvas(
    (ctx, width, height) => {
      const lows = errors.slice(0, MAX_K + 1).map((e) => log10Floor(e, -16));
      const lo = Math.max(-16, Math.floor(Math.min(...lows, Math.log10(floor))) - 1);
      const hi = Math.min(8, Math.max(1, Math.ceil(Math.max(...lows))));
      const plot = makePlot(width, height, [-0.8, MAX_K + 0.8], [lo, hi], MARGIN);
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25, 30], niceTicks(lo, hi, 5).filter(Number.isInteger), {
        xLabel: 'highest order kept',
        yLabel: '|series − exact|, log scale',
        fmtY: powerOfTen,
      });
      // The floor e^(−3/(2λ)) and the order 3/(2λ) where it is reached.
      drawCurve(ctx, plot, [[-1, Math.log10(floor)], [MAX_K + 1, Math.log10(floor)]], INK.exact, 1.5, [6, 4]);
      verticalMarker(ctx, plot, 3 / (2 * lambda), INK.dim, [2, 4]);
      // Size of the first term left out: the error tracks it.
      drawCurve(
        ctx,
        plot,
        Array.from({ length: MAX_K + 1 }, (_, k) => [k, log10Floor(coefficients[k + 1] * lambda ** (k + 1), -30)] as [number, number]),
        INK.dim,
        1.25,
        [4, 3],
      );
      drawCurve(ctx, plot, lows.map((v, k) => [k, v] as [number, number]), INK.muted, 1);
      lows.forEach((v, k) => {
        if (v > hi) return;
        disc(ctx, plot.x(k), plot.y(v), k === K ? 4.5 : 3, k === K ? SERIES[K % SERIES.length] : INK.text);
      });
      if (best.order <= MAX_K) {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(best.order), plot.y(log10Floor(best.error, -16)), 8, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, `best: order ${best.order}`, plot.x(best.order) + 12, plot.y(log10Floor(best.error, -16)) + 12, INK.accent);
      }
      label(ctx, `error at λ = ${lambda.toFixed(2)}`, plot.left + 2, plot.top - 13, INK.text);
      label(ctx, 'dashed green: e^(−3/(2λ))', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'grey dashes: first term left out', plot.left + 8, plot.top + 12, INK.dim);
    },
    [errors, floor, lambda, coefficients, K, best],
  );

  const floorRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 15], [-12, 1], MARGIN);
      drawAxes(ctx, plot, [0, 3, 6, 9, 12, 15], [-12, -9, -6, -3, 0], {
        xLabel: '1/λ',
        yLabel: 'best possible error, log scale',
        fmtY: powerOfTen,
      });
      drawCurve(ctx, plot, [[0, 0], [15, (-1.5 * 15) / Math.LN10]], INK.exact, 2, [6, 4]);
      INVERSE.forEach((u, i) => disc(ctx, plot.x(u), plot.y(Math.log10(bestErrors[i])), 3, INK.text));
      if (1 / lambda <= 15) {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(1 / lambda), plot.y(log10Floor(best.error, -16)), 8, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, 'best error of any order', plot.left + 2, plot.top - 13, INK.text);
      label(ctx, 'dashed: e^(−3/(2λ))', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
    },
    [bestErrors, lambda, best],
  );

  const dysonRef = useCanvas(
    (ctx, width, height) => {
      const X = 14;
      const top = 0.8;
      const plot = makePlot(width, height, [-X, X], [0, top], MARGIN);
      drawAxes(ctx, plot, [-12, -8, -4, 0, 4, 8, 12], [0, 0.2, 0.4, 0.6, 0.8], {
        xLabel: 'the field x',
        yLabel: 'weight e^(−S)/√(2π)',
        fmtX: (v) => String(v).replace('-', '−'),
      });
      const points: [number, number][] = [];
      for (let i = 0; i <= 560; i++) {
        const x = -X + (2 * X * i) / 560;
        const exponent = -0.5 * x * x - (dyson * x ** 4) / 24;
        points.push([x, Math.min(2 * top, Math.exp(Math.min(exponent, 5)) / Math.sqrt(2 * Math.PI))]);
      }
      const colour = dyson < 0 ? INK.vertex : INK.particle;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.fillStyle = dyson < 0 ? INK.vertexSoft : INK.particleSoft;
      ctx.beginPath();
      ctx.moveTo(plot.x(-X), plot.y(0));
      for (const [x, y] of points) ctx.lineTo(plot.x(x), plot.y(y));
      ctx.lineTo(plot.x(X), plot.y(0));
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, points, colour, 2);
      if (dyson < 0) {
        const turn = Math.sqrt(6 / -dyson);
        verticalMarker(ctx, plot, turn, INK.dim);
        verticalMarker(ctx, plot, -turn, INK.dim);
        label(
          ctx,
          turn < X ? 'beyond the dashed lines the weight grows for ever' : `the weight turns up beyond x = ±${turn.toFixed(1)}, off this frame`,
          plot.left + plot.width / 2,
          plot.top + 14,
          INK.vertex,
          'center',
        );
      }
      label(ctx, `λ = ${fixed(dyson, 2)}`, plot.left + 2, plot.top - 13, colour);
      label(
        ctx,
        dyson < 0 ? 'the area is infinite' : `area Z = ${quarticIntegral(dyson).toFixed(4)}`,
        plot.left + plot.width - 4,
        plot.top - 13,
        dyson < 0 ? INK.vertex : INK.exact,
        'right',
      );
    },
    [dyson],
  );

  const dragLambda = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const [px] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(box.width, box.height, [0, LAMBDA_MAX], info.range, MARGIN);
    setLambda(Math.max(0.06, Math.min(3, Math.round(plot.xInv(px) * 100) / 100)));
  };

  const errorAtK = errors[K];

  return (
    <DemoFrame>
      <PanelHeading step="1" title="More orders, shorter reach">
        Raise the order K. Each new curve follows the exact answer a little more closely near λ = 0, and leaves it a
        little sooner.
      </PanelHeading>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={curvesRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          onPointerDown={dragLambda}
          onPointerMove={dragLambda}
          role="img"
          aria-label={`${info.text} against the coupling: the exact integral and the partial sums of its perturbation series up to order ${K}, which leave the exact curve at smaller couplings the higher the order.`}
        />
        <canvas
          ref={errorRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Error of the partial sum against the order at coupling ${lambda.toFixed(2)}, on a logarithmic axis. It is smallest, ${sig(best.error, 2)}, at order ${best.order}, and grows after that.`}
        />
      </div>
      <PanelHeading step="2" title="The floor no order can get under, and why">
        Left: the best error any order achieves, against 1/λ. Right: slide λ through zero and watch what happens to the
        thing being integrated.
      </PanelHeading>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={floorRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`The smallest error of any partial sum against one over the coupling, on a logarithmic axis: close to a straight line of slope minus three halves. Fitted slope ${fixed(slope, 2)}.`}
        />
        <canvas
          ref={dysonRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={
            dyson < 0
              ? `The integrand at negative coupling ${fixed(dyson, 2)}: it grows without limit at large x, so the integral diverges.`
              : `The integrand at coupling ${fixed(dyson, 2)}: a bump with finite area.`
          }
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Quantity</span>
          <OptionGroup
            aria-label="Quantity to expand"
            value={shown}
            onValueChange={setShown}
            options={[
              { value: 'Z', label: 'Z' },
              { value: 'logZ', label: 'log Z (connected diagrams)' },
              { value: 'x2', label: '⟨x²⟩ (the propagator)' },
            ]}
          />
        </div>
        <p className="overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground">
          {info.text} = <SeriesFormula observable={shown} />
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Highest order K kept" value={K} displayValue={`K = ${K}`} min={0} max={MAX_K} step={1} onValueChange={setK} />
          <LabeledSlider
            label="Coupling λ for the error plot"
            value={lambda}
            displayValue={`λ = ${lambda.toFixed(2)}`}
            min={0.06}
            max={3}
            step={0.01}
            onValueChange={setLambda}
          />
          <LabeledSlider
            label="Coupling in the last panel (through zero)"
            value={dyson}
            displayValue={`λ = ${fixed(dyson, 2)}`}
            min={-1}
            max={1}
            step={0.02}
            onValueChange={setDyson}
            tone={dyson < 0 ? 'rose' : 'amber'}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={exact.toFixed(8)} label={`exact ${info.text} at λ = ${lambda.toFixed(2)}, by quadrature`} tone="emerald" />
          <DemoStat
            value={Math.abs(sums[K]) < 1e4 ? sums[K].toFixed(8).replace('-', '−') : sig(sums[K], 3)}
            label={`series to order ${K}; off by ${sig(errorAtK, 2)}`}
            alarming={errorAtK > 0.1}
          />
          <DemoStat
            value={sig(best.error, 2)}
            label={`smallest error of any order, reached at order ${best.order}; 3/(2λ) = ${(3 / (2 * lambda)).toFixed(1)}`}
          />
          <DemoStat value={fixed(slope, 2)} label="fitted slope of ln(best error) against 1/λ; the action of the barrier gives −3/2" />
        </div>

        <DemoCallout tone="violet">
          At λ = {lambda.toFixed(2)} the terms of the series shrink until about order {(3 / (2 * lambda)).toFixed(0)}{' '}
          and grow from then on, factorially. The best any partial sum does is {sig(best.error, 2)}, at order{' '}
          {best.order}; e<sup>−3/(2λ)</sup> is {sig(floor, 2)}.{' '}
          {K > best.order
            ? `Order ${K} is past the turning point: the extra terms have made the answer worse, and it is now off by ${sig(errorAtK, 2)}.`
            : K === best.order
              ? `Order ${K} is as good as it gets.`
              : `Order ${K} has not got there yet; keep adding terms and watch the error turn round.`}{' '}
          What is left over is not a missing power of λ. A function like e<sup>−3/(2λ)</sup> has every derivative zero
          at λ = 0, so no term of the series can contain it.
        </DemoCallout>

        <DemoNote>
          Emerald is the exact integral, by numerical quadrature good to about fourteen digits; coloured curves are
          partial sums, with coefficients computed as exact fractions. The second chart shows orders 0 to 30 and
          clips errors above 10<sup>8</sup>. In the last panel the weight is e<sup>−S</sup> with S = x<sup>2</sup>/2
          + λx<sup>4</sup>/24: amber where its area is finite, rose where it is not. The hill it has to climb before
          turning up, at x<sup>2</sup> = 6/|λ|, has height 3/(2|λ|), the same number that sets the floor.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
