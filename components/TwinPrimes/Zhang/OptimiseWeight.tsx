'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { bestOneDimensionalM, evalWeight, optimiseOneDimensional } from '@/lib/twin-primes/gpy';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The GPY sieve weight is a function f of x = t₁ + … + t_k on [0, 1]. Its quality is a ratio
 * M = k·J(f)/I(f) of two integrals, and two primes follow from level θ when M > 2/θ. Here f is a
 * polynomial of the chosen degree, optimised exactly; as the degree grows M climbs to the Bessel
 * limit 4k(k − 1)/j²_{k−2}, which is always below 4.
 */

const LEVELS = [
  { value: 'bv', label: 'θ = ½ (Bombieri–Vinogradov)', theta: 0.5 },
  { value: 'zhang', label: 'θ = ½ + 1/584 (Zhang)', theta: 0.5 + 1 / 584 },
  { value: 'eh', label: 'θ = 1 (Elliott–Halberstam)', theta: 1 },
] as const;
type Level = (typeof LEVELS)[number]['value'];

const MAX_LOG_K = Math.log10(5000);

export function OptimiseWeight() {
  const [logK, setLogK] = useState(Math.log10(6));
  const [degree, setDegree] = useState(2);
  const [level, setLevel] = useState<Level>('eh');
  const k = Math.max(2, Math.min(5000, Math.round(10 ** logK)));
  const theta = LEVELS.find((l) => l.value === level)!.theta;
  const need = 2 / theta;

  const fits = useMemo(() => Array.from({ length: 11 }, (_, d) => optimiseOneDimensional(k, d)), [k]);
  const limit = useMemo(() => bestOneDimensionalM(k), [k]);
  const fit = fits[degree];
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      pts.push([x, evalWeight(fit.coeffs, x)]);
    }
    return pts;
  }, [fit]);

  const weightRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 1], [-0.2, 1.1], { left: 40, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { xLabel: 'x = t₁ + … + t_k', yLabel: 'f(x)', fmtX: (v) => String(v), fmtY: (v) => String(v) });
      drawCurve(ctx, plot, [[0, 0], [1, 0]], INK.axis, 1);
      drawCurve(ctx, plot, curve, INK.twin, 2.5);
    },
    [curve]
  );

  const ladderRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(4.1, need + 0.2);
      const plot = makePlot(width, height, [-0.5, 10.5], [1, top], { left: 40, right: 12, top: 14, bottom: 38 });
      const yt = [1, 2, 3, 4].filter((v) => v <= top);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], yt, { xLabel: 'degree of f', yLabel: 'M', fmtX: (v) => String(v), fmtY: (v) => String(v) });
      drawCurve(ctx, plot, [[-0.5, limit], [10.5, limit]], INK.prediction, 1.5, [3, 3]);
      drawCurve(ctx, plot, [[-0.5, need], [10.5, need]], INK.proved, 1.5, [6, 4]);
      label(ctx, `needed: 2/θ = ${need.toFixed(3)}`, plot.left + plot.width - 4, plot.y(need) - 9, INK.proved, 'right');
      fits.forEach((f, d) => {
        ctx.fillStyle = d === degree ? INK.twin : 'rgba(192,132,252,0.45)';
        ctx.beginPath();
        ctx.arc(plot.x(d), plot.y(Math.max(1, f.M)), d === degree ? 5.5 : 3.5, 0, 2 * Math.PI);
        ctx.fill();
      });
    },
    [fits, limit, need, degree]
  );

  const wins = fit.M > need;
  const limitWins = limit > need;

  return (
    <DemoFrame>
      <div className="grid gap-0 sm:grid-cols-2">
        <canvas ref={weightRef} className="h-[240px] w-full" role="img" aria-label="The optimised sieve weight f(x)" />
        <canvas ref={ladderRef} className="h-[240px] w-full" role="img" aria-label="The ratio M for each polynomial degree, against what is needed" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fit.M.toFixed(4)} label={`M with degree ${degree}`} />
          <DemoStat value={limit.toFixed(4)} label="Bessel limit 4k(k − 1)/j²" tone="amber" />
          <DemoStat value={need.toFixed(4)} label="needed, 2/θ" tone="teal" />
          <DemoStat value={wins ? 'two primes' : 'not enough'} label={`for every admissible ${grouped(k)}-tuple`} alarming={!wins} tone="teal" />
        </div>
        <LabeledSlider label="k, the size of the tuple (log scale)" min={Math.log10(2)} max={MAX_LOG_K} step={0.001} value={logK} displayValue={grouped(k)} onValueChange={setLogK} />
        <LabeledSlider label="degree of the polynomial f" min={0} max={10} step={1} value={degree} displayValue={String(degree)} onValueChange={(v) => setDegree(Math.round(v))} />
        <OptionGroup aria-label="level of distribution" options={LEVELS} value={level} onValueChange={setLevel} />
        <Legend>
          <Key colour={INK.twin}>optimised f and its M</Key>
          <Key colour={INK.prediction} dashed>
            Bessel limit
          </Key>
          <Key colour={INK.proved} dashed>
            needed
          </Key>
        </Legend>
        <DemoCallout tone={wins ? 'teal' : 'rose'}>
          {`For k = ${grouped(k)}, the best polynomial of degree ${degree} gives M = ${fit.M.toFixed(4)}; no one-dimensional weight can beat ${limit.toFixed(4)}, and higher degrees close in on it fast. Two primes in every admissible ${grouped(k)}-tuple need M > 2/θ = ${need.toFixed(4)}. ${
            level === 'bv'
              ? 'At θ = ½ that means M > 4, and the Bessel limit is below 4 for every k. However big the tuple and however clever the polynomial, this weight cannot prove bounded gaps from Bombieri–Vinogradov alone.'
              : level === 'zhang'
                ? `Zhang’s extra 1/584 lowers the bar just below 4. ${limitWins ? `At this k the Bessel limit clears it${wins ? ', and so does this polynomial' : '; raise the degree'}.` : 'The Bessel limit crosses it only for k in the tens of thousands (34,429, by Polymath’s count); Zhang, with a cruder weight, used 3.5 million.'}`
                : `Under the Elliott–Halberstam conjecture the bar is 2, ${limitWins ? `which the Bessel limit clears at this k${wins ? '' : '; raise the degree'}` : 'which the Bessel limit clears from k = 6'}: GPY’s conditional bounded gaps.`
          }`}
        </DemoCallout>
        <DemoNote>
          f is a polynomial in (1 − x), scaled so f(0) = 1. Both integrals are exact Beta integrals, and M is k times the top eigenvalue of a small matrix
          pencil. The Bessel formula is the infinite-degree optimum (Farkas, Pintz and Révész; Polymath8a, Theorem 2.12).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
