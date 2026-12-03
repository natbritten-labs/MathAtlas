'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type Complex, cabs, carg, cdiv, complex } from '@/lib/qft/complex';
import {
  freeParticlePropagator,
  linearPotentialPropagator,
  makeSlicedPropagator,
  oscillatorPropagator,
} from '@/lib/qft/path-integral';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, niceTicks, sig, verticalMarker } from '../Vacuum/plot';
import { END, POTENTIALS, START, TOTAL_TIME, type PotentialKind } from './shared';

/**
 * The time-sliced path integral evaluated exactly on a grid of positions and
 * drawn against the closed-form propagator, as modulus and phase against the
 * end position. The reader chooses the number of slices and the size of the
 * convergence factor, the small imaginary part of time that makes the
 * integrals converge.
 */

const SLICES = [1, 2, 4, 8, 16, 32].map((value) => ({ value, label: String(value) }));
const ETAS = [0.2, 0.1, 0.05].map((value) => ({ value, label: `η = ${value}` }));
const SHOWN = 2.5;

function closedForm(kind: PotentialKind, xb: number, eta: number): Complex {
  if (kind === 'harmonic') return oscillatorPropagator(START, xb, TOTAL_TIME, 1, eta);
  if (kind === 'slope') return linearPotentialPropagator(START, xb, TOTAL_TIME, 1, eta);
  return freeParticlePropagator(START, xb, TOTAL_TIME, eta);
}

/** Break a wrapped phase curve where it jumps from π to −π. */
function wrapped(points: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  points.forEach((p, i) => {
    if (i > 0 && Math.abs(p[1] - points[i - 1][1]) > Math.PI) out.push([NaN, NaN]);
    out.push(p);
  });
  return out;
}

const PI_TICKS = [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI];
const PI_LABELS = ['−π', '−π/2', '0', 'π/2', 'π'];

export function SlicedSum({ kind }: { kind: PotentialKind }) {
  const [slices, setSlices] = useState(8);
  const [eta, setEta] = useState(0.1);
  const [, setTick] = useState(0);

  const sim = useMemo(
    () => makeSlicedPropagator(POTENTIALS[kind].V, START, TOTAL_TIME, slices, eta, SHOWN),
    [kind, slices, eta],
  );
  const done = sim.stepsDone >= sim.slices;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let more = true;
      while (more && performance.now() - start < budgetMs) more = sim.advance(48);
      setTick((t) => t + 1);
      return more;
    },
    !done,
    { budgetMs: 9 },
  );

  // Closed forms on a fine set of end positions: with the convergence factor, and without.
  const curves = useMemo(() => {
    const xs = Array.from({ length: 201 }, (_, i) => -SHOWN + (2 * SHOWN * i) / 200);
    const regulated = xs.map((x) => closedForm(kind, x, eta));
    const real = xs.map((x) => closedForm(kind, x, 0));
    return { xs, regulated, real };
  }, [kind, eta]);

  // The grid result inside the window shown, and its worst disagreement with the closed form.
  const result = useMemo(() => {
    if (!done) return null;
    const points: { x: number; modulus: number; phase: number }[] = [];
    let worstModulus = 0;
    let worstPhase = 0;
    let atB: Complex = complex(NaN, NaN);
    let nearest = Infinity;
    for (let i = 0; i < sim.x.length; i++) {
      const x = sim.x[i];
      if (Math.abs(x) > SHOWN) continue;
      const K = complex(sim.re[i], sim.im[i]);
      const ratio = cdiv(K, closedForm(kind, x, eta));
      worstModulus = Math.max(worstModulus, Math.abs(cabs(ratio) - 1));
      worstPhase = Math.max(worstPhase, Math.abs(carg(ratio)));
      points.push({ x, modulus: cabs(K), phase: carg(K) });
      if (Math.abs(x - END) < nearest) {
        nearest = Math.abs(x - END);
        atB = K;
      }
    }
    const every = Math.max(1, Math.round(points.length / 72));
    return { dots: points.filter((_, i) => i % every === 0), worstModulus, worstPhase, atB };
  }, [sim, done, kind, eta]);

  const exactAtB = closedForm(kind, END, eta);
  const margin = { left: 52, right: 14, top: 26, bottom: 40 };
  const xTicks = [-2, -1, 0, 1, 2];
  const fmtX = (v: number) => (v < 0 ? `−${-v}` : String(v));

  const modulusRef = useCanvas(
    (ctx, width, height) => {
      const top = 1.25 * Math.max(...curves.real.map(cabs), ...curves.regulated.map(cabs));
      const plot = makePlot(width, height, [-SHOWN, SHOWN], [0, top], margin);
      drawAxes(ctx, plot, xTicks, niceTicks(0, top, 4), { xLabel: 'end position x', yLabel: '|K| (modulus)', fmtX });
      verticalMarker(ctx, plot, END, INK.accent);
      label(ctx, 'B', plot.x(END) + 5, plot.top + 10, INK.accent);
      drawCurve(ctx, plot, curves.xs.map((x, i) => [x, cabs(curves.real[i])] as [number, number]), INK.exact, 1.25, [5, 4]);
      drawCurve(ctx, plot, curves.xs.map((x, i) => [x, cabs(curves.regulated[i])] as [number, number]), INK.exact, 2);
      if (result) for (const d of result.dots) disc(ctx, plot.x(d.x), plot.y(d.modulus), 2.4, INK.sampled);
      else label(ctx, `summing… ${Math.round(100 * sim.progress())}%`, plot.left + plot.width / 2, plot.top + plot.height / 2, INK.sampled, 'center');
      label(ctx, 'closed form', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, `sliced sum, ${slices} slice${slices === 1 ? '' : 's'}`, plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'dashed: closed form at η = 0', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
    },
    [curves, result, slices, sim.stepsDone, done],
  );

  const phaseRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-SHOWN, SHOWN], [-3.5, 3.5], margin);
      drawAxes(ctx, plot, xTicks, PI_TICKS, {
        xLabel: 'end position x',
        yLabel: 'arg K (phase)',
        fmtX,
        fmtY: (v) => PI_LABELS[PI_TICKS.indexOf(v)] ?? '',
      });
      verticalMarker(ctx, plot, END, INK.accent);
      drawCurve(ctx, plot, wrapped(curves.xs.map((x, i) => [x, carg(curves.real[i])] as [number, number])), INK.exact, 1.25, [5, 4]);
      drawCurve(ctx, plot, wrapped(curves.xs.map((x, i) => [x, carg(curves.regulated[i])] as [number, number])), INK.exact, 2);
      if (result) for (const d of result.dots) disc(ctx, plot.x(d.x), plot.y(d.phase), 2.4, INK.sampled);
      label(ctx, 'closed form', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'sliced sum', plot.left + 2, plot.top - 13, INK.sampled);
    },
    [curves, result],
  );

  const exactForFree = kind === 'free';

  return (
    <>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={modulusRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`Modulus of the propagator against the end position: the sliced sum with ${slices} slices against the closed form.`}
        />
        <canvas
          ref={phaseRef}
          className="h-[260px] w-full"
          role="img"
          aria-label="Phase of the propagator against the end position: the sliced sum against the closed form."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Time slices</span>
            <OptionGroup options={SLICES} value={slices} onValueChange={setSlices} aria-label="Number of time slices" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Convergence factor</span>
            <OptionGroup options={ETAS} value={eta} onValueChange={setEta} aria-label="Convergence factor" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={result ? `${fixed(cabs(result.atB), 4)} ∠ ${fixed(carg(result.atB), 3)}` : `${Math.round(100 * sim.progress())}%`}
            label="K(B, A) from the sliced sum: modulus ∠ phase in radians"
          />
          <DemoStat
            value={`${fixed(cabs(exactAtB), 4)} ∠ ${fixed(carg(exactAtB), 3)}`}
            label="K(B, A) from the closed form"
            tone="emerald"
          />
          <DemoStat
            value={result ? `${sig(result.worstModulus, 2)}, ${sig(result.worstPhase, 2)}` : '—'}
            label="worst disagreement over the plot: relative modulus, phase in radians"
          />
          <DemoStat
            value={`${sim.x.length.toLocaleString('en-US')} × ${Math.max(0, slices - 1)}`}
            label="grid points × integrals over an intermediate position"
          />
        </div>
        <DemoCallout tone="violet">
          {exactForFree
            ? 'For a free particle the short-time kernel is exact, so any number of slices gives the closed form to the accuracy of the grid: joining two kernels gives a kernel for the total time.'
            : slices <= 2
              ? 'With so few slices the short-time kernel, which treats the potential as constant over a slice, is a poor approximation, and the lime points sit off the curve. Add slices.'
              : `The error of the short-time kernel falls as the square of the slice length: each doubling of the slices cuts the disagreement by four. At ${slices} slices it is ${result ? sig(result.worstPhase, 2) : '…'} radians at worst.`}{' '}
          Each slice lasts ε(1 − iη) rather than ε. Without that small imaginary part the integrals over intermediate
          positions oscillate for ever and have no value on a finite grid; with it, long jumps are damped. The solid
          emerald curve is the closed form at the same complex time, and the dashed one is real time, η = 0, where a
          particle that started at a point is equally likely to be found anywhere. Smaller η costs a wider, finer grid.
        </DemoCallout>
      </DemoControls>
    </>
  );
}
