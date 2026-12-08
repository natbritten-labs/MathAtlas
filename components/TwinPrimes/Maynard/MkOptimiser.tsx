'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { MAX_K, POLYMATH_MK, evaluateF, exactM2, maxDegree, mkUpperBound, optimiseMk, type MkResult } from '@/lib/twin-primes/maynard';
import { narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Maynard's variational problem, solved live: the best symmetric polynomial F on the simplex of a
 * given degree, its ratio k J(F) / I(F), and how that compares with the thresholds 2 (Elliott–
 * Halberstam) and 4 (Bombieri–Vinogradov).
 */

const HEAT = 64;

export function MkOptimiser() {
  return (
    <ClientOnly minHeight={620}>
      <MkOptimiserInner />
    </ClientOnly>
  );
}

function MkOptimiserInner() {
  const [k, setK] = useState(3);
  const [degreeRaw, setDegree] = useState(4);
  const degree = Math.min(degreeRaw, maxDegree(k));
  const [result, setResult] = useState<MkResult | null>(null);

  useEffect(() => {
    // Let the slider repaint first; the largest case takes about a tenth of a second.
    const id = window.setTimeout(() => setResult(optimiseMk(k, degree)), 0);
    return () => window.clearTimeout(id);
  }, [k, degree]);

  const r = result;
  const published = POLYMATH_MK.find((row) => row.k === k)?.lower;
  const upper = mkUpperBound(k);

  const heat = useMemo(() => {
    if (!r) return null;
    const vals = new Float64Array(HEAT * HEAT);
    let max = 0;
    for (let i = 0; i < HEAT; i++) {
      for (let j = 0; j < HEAT; j++) {
        const t1 = (i + 0.5) / HEAT;
        const t2 = (j + 0.5) / HEAT;
        if (t1 + t2 > 1) {
          vals[j * HEAT + i] = Number.NaN;
          continue;
        }
        const t = new Array(r.k).fill(0);
        t[0] = t1;
        t[1] = t2;
        const v = Math.abs(evaluateF(r, t));
        vals[j * HEAT + i] = v;
        if (v > max) max = v;
      }
    }
    return { vals, max };
  }, [r]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = width >= 560 ? width * 0.5 : width;
      // Bar chart of M_k against the thresholds.
      const plot = makePlot(left, height, [0, 4], [0, 4.6], { left: 40, right: 16, top: 16, bottom: 36 });
      drawAxes(ctx, plot, [], [0, 1, 2, 3, 4], { yLabel: 'M_k' });
      const bars: { label: string; value: number; colour: string }[] = [
        { label: 'found here', value: r?.value ?? 0, colour: INK.twin },
        { label: 'Polymath8b', value: published ?? Number.NaN, colour: INK.data },
        { label: 'upper bound', value: upper, colour: INK.muted },
      ];
      bars.forEach((b, i) => {
        if (!Number.isFinite(b.value)) return;
        const x0 = plot.x(0.4 + i * 1.2);
        const w = plot.x(1.2) - plot.x(0.4);
        ctx.fillStyle = b.colour;
        ctx.fillRect(x0, plot.y(b.value), w, plot.y(0) - plot.y(b.value));
        label(ctx, b.label, x0 + w / 2, plot.y(0) + 12, INK.dim, 'center');
      });
      for (const [v, name, colour] of [
        [2, 'needed with Elliott–Halberstam', INK.proved],
        [4, 'needed with Bombieri–Vinogradov', INK.prediction],
      ] as const) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(v));
        ctx.lineTo(plot.left + plot.width, plot.y(v));
        ctx.stroke();
        ctx.restore();
        label(ctx, name, plot.left + 6, plot.y(v) - 9, colour);
      }
      // Heat map of the optimal F on the slice t₃ = … = t_k = 0.
      if (width >= 560 && heat) {
        const size = Math.min(width - left - 30, height - 50);
        const ox = left + 20;
        const oy = 16;
        const cell = size / HEAT;
        for (let i = 0; i < HEAT; i++) {
          for (let j = 0; j < HEAT; j++) {
            const v = heat.vals[j * HEAT + i];
            if (!Number.isFinite(v)) continue;
            const a = heat.max > 0 ? v / heat.max : 0;
            ctx.fillStyle = `rgba(192, 132, 252, ${0.08 + 0.92 * a})`;
            ctx.fillRect(ox + i * cell, oy + size - (j + 1) * cell, cell + 0.5, cell + 0.5);
          }
        }
        ctx.strokeStyle = INK.axis;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox, oy + size);
        ctx.lineTo(ox + size, oy + size);
        ctx.closePath();
        ctx.stroke();
        label(ctx, 't₁ →', ox + size - 30, oy + size + 14, INK.dim);
        label(ctx, 't₂', ox - 4, oy + 8, INK.dim, 'right');
        label(ctx, k === 2 ? 'the best F on the triangle' : 'the best F, slice t₃ = … = 0', ox + size / 2, oy + size + 30, INK.text, 'center');
      }
    },
    [r, published, upper, heat, k]
  );

  const value = r?.value ?? 0;
  const H = narrowestWidth(k);
  let callout: string;
  if (!r) callout = 'Optimising…';
  else if (value > 2)
    callout = `M_${k} ≥ ${value.toFixed(5)} > 2. If the primes had level of distribution close to 1 (the Elliott–Halberstam conjecture), every admissible ${k}-tuple would have infinitely many translates with two primes, and the narrowest admissible ${k}-tuple has width ${H}: gaps of at most ${H} infinitely often. Maynard found M₅ > 2, which is his conditional bound of 12.`;
  else
    callout = `M_${k} ≥ ${value.toFixed(5)}: below 2, so even Elliott–Halberstam would not give two primes in a ${k}-tuple this way. ${k <= 4 ? 'Try k = 5.' : ''}`;
  if (r && published && Math.abs(value - published) < 5e-5) callout += ` This matches Polymath8b’s ${published.toFixed(5)} to five places.`;
  if (r && k === 2) callout += ` For k = 2 the exact answer is known: 1/(1 − W(1/e)) = ${exactM2().toFixed(6)}.`;
  if (r) callout += ' Unconditionally, with Bombieri–Vinogradov, one needs M_k > 4. The upper bound shows that fails for every k ≤ 50, and Polymath8b proved M₅₄ > 4.002; they reached k = 50 only by letting F live on a slightly larger region than the simplex.';

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[320px] w-full sm:h-[360px]" role="img" aria-label={`Lower bound for M sub ${k} against the thresholds 2 and 4`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={r ? r.value.toFixed(6) : '…'} label={<>lower bound for M<sub>{k}</sub></>} />
          <DemoStat value={published ? published.toFixed(5) : '—'} label="Polymath8b’s lower bound" tone="orange" />
          <DemoStat value={upper.toFixed(5)} label="upper bound k/(k−1)·log k" tone="cyan" />
          <DemoStat value={r ? r.size : '…'} label="basis polynomials used" tone="cyan" />
        </div>
        <LabeledSlider label="k, the number of shifts in the tuple" min={2} max={MAX_K} step={1} value={k} onValueChange={setK} />
        <LabeledSlider label="degree of the polynomial F" min={0} max={maxDegree(k)} step={1} value={degree} onValueChange={setDegree} />
        <Legend>
          <Key colour={INK.twin}>best F found here</Key>
          <Key colour={INK.data}>published</Key>
          <Key colour={INK.proved} dashed>
            threshold 2
          </Key>
          <Key colour={INK.prediction} dashed>
            threshold 4
          </Key>
        </Legend>
        <DemoCallout tone={value > 2 ? 'teal' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          F runs over combinations of (1 − t₁ − … − t<sub>k</sub>)<sup>c</sup> times symmetric monomials. Both integrals are exact; the best F is the top eigenvector of a
          generalised eigenproblem. Every value found is a lower bound, since a better F can only raise the ratio.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
