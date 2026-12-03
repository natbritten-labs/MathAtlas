'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import type { Complex } from '@/lib/langlands/modular';
import { agreement, heegnerPoint, partialSums, pointAt, termsNeeded, unitFactor, type HeegnerPoint } from '@/lib/bsd/heegner';
import { formatQ, toNumber } from '@/lib/bsd/rational';
import { INK, SERIES, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useAfterMount } from '../LFunction/shared';
import { DISCRIMINANTS, E, ENTRY, LATTICE, W1, W2, coefficients37, complexText, fixed, num } from './shared';

/**
 * A point from complex multiplication. For a discriminant D satisfying the
 * Heegner hypothesis for 37, the h(D) Heegner forms [a, b, c] give points τ in
 * the upper half plane; the series z(τ) = Σ (a(n)/n) qⁿ at each is a complex
 * number, and their sum y_K, added head to tail in the plane of ℂ/Λ, lands on
 * the real curve. Adding terms makes its x-coordinate converge, until a
 * fraction of small denominator matches it; y follows exactly from the
 * equation, the point is checked on the curve with fractions, and its height
 * gives k with y_K = k·(0, 0), confirmed by computing k·(0, 0) exactly.
 */

const SECONDS = 6;

export function APointFromCM() {
  const [D, setD] = useState<number>(-47);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Discriminant D"
          options={DISCRIMINANTS.map((d) => ({ value: d, label: `D = ${String(d).replace('-', '−')}` }))}
          value={D}
          onValueChange={setD}
        />
        <div className="text-xs text-muted-foreground">
          Every D listed satisfies the Heegner hypothesis for 37: 37 splits in ℚ(√D), so D is a square modulo 4 × 37.
        </div>
      </DemoControls>
      <PointPanel key={D} D={D} />
    </DemoFrame>
  );
}

interface Trajectory {
  sums: Complex[];
  /** x(sum) for each cut-off, or null at the point at infinity. */
  xs: (number | null)[];
}

function PointPanel({ D }: { D: number }) {
  const a = coefficients37();
  const full = useMemo(() => heegnerPoint(ENTRY, D, a), [D, a]);
  const maxTerms = useMemo(() => (full ? Math.max(...full.forms.forms.map((f) => termsNeeded(f.tau.im))) : 1), [full]);
  const [terms, setTerms] = useState(maxTerms);
  const [running, setRunning] = useState(false);
  const mounted = useAfterMount(() => true, 'mounted') !== null;

  const trajectory: Trajectory = useMemo(() => {
    if (!full) return { sums: [], xs: [] };
    const sums = partialSums(a, full.forms.forms.map((f) => f.tau), maxTerms);
    const xs = sums.map((z) => {
      const P = pointAt(E, LATTICE, z);
      return P ? P.x.re : null;
    });
    return { sums, xs };
  }, [full, a, maxTerms]);

  const current = useMemo(() => heegnerPoint(ENTRY, D, a, Math.max(1, Math.round(terms))), [D, a, terms]);

  useAnimationLoop((dt) => {
    const next = Math.min(maxTerms, terms + Math.max(0.6, (dt * maxTerms) / SECONDS));
    setTerms(next);
    if (next >= maxTerms) setRunning(false);
  }, running);

  if (!full || !current) return <div className="p-4 text-sm text-muted-foreground">This D does not satisfy the Heegner hypothesis for 37.</div>;

  const N = Math.max(1, Math.round(terms));
  const exactX = full.recognised ? toNumber(full.recognised.point!.x) : null;
  const xNow = current.coordinates ? current.coordinates.x.re : null;
  const digitsNow = exactX !== null && xNow !== null ? agreement(xNow, exactX) : null;
  const h = full.forms.classNumber;

  return (
    <>
      <div className="grid gap-3 p-4 lg:grid-cols-2">
        <div>
          <div className="mb-1 text-xs text-muted-foreground">The Heegner points τ in the upper half plane (vertical scale stretched)</div>
          <TauCanvas point={full} />
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">The values z(τ) added head to tail in ℂ, over the lattice Λ</div>
          <SumCanvas point={current} />
        </div>
        <div className="lg:col-span-2">
          <div className="mb-1 text-xs text-muted-foreground">
            {full.isZero ? 'How close the sum comes to a lattice point (the point O) as terms are added' : 'Digits of x that are right, as terms are added'}
          </div>
          <DigitsCanvas trajectory={trajectory} terms={N} exactX={exactX} />
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (terms >= maxTerms) setTerms(1);
            setRunning((r) => !r);
          }}
          onStep={() => setTerms((t) => Math.min(maxTerms, Math.round(t) + Math.max(1, Math.round(maxTerms / 30))))}
          onReset={() => {
            setRunning(false);
            setTerms(1);
          }}
        />
        <LabeledSlider
          label="Terms of each series summed"
          value={N}
          min={1}
          max={maxTerms}
          onValueChange={(v) => {
            setRunning(false);
            setTerms(v);
          }}
          displayValue={`${N} of ${maxTerms}`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(h)} label="h(D): classes of forms, so points τ" tone="amber" />
          <DemoStat value={String(full.forms.beta)} label="β, with β² ≡ D (mod 148)" />
          <DemoStat value={xNow === null ? 'O' : mounted ? fixed(xNow, Math.abs(xNow) < 1e4 ? 12 : 4) : '…'} label={`x of the sum after ${N} terms`} tone="cyan" />
          <DemoStat
            value={full.isZero ? '—' : digitsNow !== null && mounted ? fixed(digitsNow, 1) : '…'}
            label={full.isZero ? 'no x: the trace is O' : 'digits agreeing with the fraction'}
          />
          <DemoStat value={current.recognised ? formatQ(current.recognised.point!.x) : full.isZero ? 'O' : '—'} label="x recognised as a fraction" tone="cyan" />
          <DemoStat value={current.recognised ? formatQ(current.recognised.point!.y) : full.isZero ? 'O' : '—'} label="y, exact from the equation" tone="cyan" />
          <DemoStat value={current.k !== null ? String(current.k).replace('-', '−') : '—'} label="k with y_K = k·(0, 0)" tone="emerald" />
          <DemoStat value={mounted ? num(current.conjugateGap, 2) : '…'} label="distance from y_K − conj(y_K) to Λ, over |ω_1|" />
        </div>
        <ResultCallout point={current} full={full} D={D} />
        <FormTable point={current} />
        <Legend>
          <Key colour={SERIES[0]}>one colour per Heegner point τ and its z(τ)</Key>
          <Key colour={INK.curve}>the real curve: Im z a multiple of ω₂/2</Key>
          <Key colour={INK.chord} dashed>
            the lattice Λ
          </Key>
          <Key colour={INK.point}>
            the sum y<sub>K</sub>, moved into the base rectangle
          </Key>
        </Legend>
        <DemoNote>
          Each series is summed only as far as it needs for 16 digits, so the slider stops sooner for τ high in the half plane. The fraction is the continued-fraction
          convergent of x with denominator at most 100,000, accepted only when it agrees to 8 digits and gives a rational y; the point is then checked on y² + y =
          x³ − x with exact arithmetic, and k comes from ĥ(y<sub>K</sub>) = k²ĥ((0, 0)) and is confirmed by adding (0, 0) to itself k times. The sign of k depends on
          the choice of β (−β gives −k). u = {unitFactor(D)} for this D.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ResultCallout({ point, full, D }: { point: HeegnerPoint; full: HeegnerPoint; D: number }) {
  if (full.isZero) {
    return (
      <DemoCallout tone="rose">
        For D = {String(D).replace('-', '−')} the sum lands on a lattice point: y<sub>K</sub> is O, the point at infinity, and gives no new point. This is not a failure of
        the computation. The third demo shows why: for this D the twisted L-function L(E<sub>D</sub>, s) vanishes at s = 1, and Gross–Zagier ties the height of y
        <sub>K</sub> to that value.
      </DemoCallout>
    );
  }
  if (!point.recognised || point.k === null) {
    return (
      <DemoCallout tone="amber">
        Not recognised yet: with {point.terms.map((t) => t.value.terms).join(', ')} terms the x-coordinate matches no fraction of small denominator to 8 digits. Add
        terms, or press Play.
      </DemoCallout>
    );
  }
  const k = point.k;
  return (
    <DemoCallout tone="emerald">
      The sum of {full.forms.classNumber} complex number{full.forms.classNumber > 1 ? 's' : ''} is fixed by complex conjugation (up to a period), so it is a rational
      point: x = {formatQ(point.recognised.point!.x)}, y = {formatQ(point.recognised.point!.y)}, checked on the curve with exact fractions. Its height is {k * k} times
      that of (0, 0), and adding (0, 0) to itself {Math.abs(k)} time{Math.abs(k) > 1 ? 's' : ''}
      {k < 0 ? ' and reflecting' : ''} gives exactly this point: y<sub>K</sub> = {String(k).replace('-', '−')}·(0, 0). The trace down to ℚ, y<sub>K</sub> plus its
      conjugate, is twice that.
    </DemoCallout>
  );
}

function FormTable({ point }: { point: HeegnerPoint }) {
  return (
    <div className="relative overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <th className="px-2 py-1 font-medium">form [a, b, c]</th>
            <th className="px-2 py-1 font-medium">τ = (−b + √D)/(2a)</th>
            <th className="px-2 py-1 font-medium">|q|</th>
            <th className="px-2 py-1 font-medium">terms summed</th>
            <th className="px-2 py-1 font-medium">z(τ)</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {point.terms.map((t, i) => (
            <tr key={i} className="border-t">
              <td className="whitespace-nowrap px-2 py-1" style={{ color: SERIES[i % SERIES.length] }}>
                [{t.form.a}, {String(t.form.b).replace('-', '−')}, {t.form.c}]
              </td>
              <td className="whitespace-nowrap px-2 py-1">{complexText(t.form.tau, 5)}</td>
              <td className="whitespace-nowrap px-2 py-1">{fixed(t.value.qSize, 4)}</td>
              <td className="whitespace-nowrap px-2 py-1">
                {t.value.terms} of {termsNeeded(t.form.tau.im)}
              </td>
              <td className="whitespace-nowrap px-2 py-1">{complexText(t.value.z, 6)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TauCanvas({ point }: { point: HeegnerPoint }) {
  const forms = point.forms.forms;
  const ref = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(...forms.map((f) => f.tau.im)) * 1.35;
      const plot = makePlot(width, height, [-0.5, 0.5], [0, top], { left: 46, right: 14, top: 14, bottom: 32 });
      drawAxes(ctx, plot, [-0.5, -0.25, 0, 0.25, 0.5], [0, top / 2, top], {
        xLabel: 'Re τ',
        fmtX: (v) => fixed(v, 2),
        fmtY: (v) => (v === 0 ? '0' : fixed(v, 3)),
      });
      forms.forEach((f, i) => {
        const x = plot.x(f.tau.re);
        const y = plot.y(f.tau.im);
        const colour = SERIES[i % SERIES.length];
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(x, plot.y(0));
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, 2 * Math.PI);
        ctx.fill();
        const right = x < plot.left + plot.width * 0.7;
        label(ctx, `[${f.a}, ${String(f.b).replace('-', '−')}, ${f.c}]`, x + (right ? 8 : -8), y - 10, colour, right ? 'left' : 'right');
      });
      label(ctx, 'Im τ', plot.left + 4, plot.top + 6, INK.dim);
    },
    [point],
  );
  return <canvas ref={ref} className="h-[260px] w-full rounded-lg" aria-label="The Heegner points tau, one per class of quadratic forms" />;
}

function SumCanvas({ point }: { point: HeegnerPoint }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      // the chain of partial sums
      const chain: Vec[] = [vec(0, 0)];
      let re = 0;
      let im = 0;
      for (const t of point.terms) {
        re += t.value.z.re;
        im += t.value.z.im;
        chain.push(vec(re, im));
      }
      const xs = [0, W1, ...chain.map((p) => p.x)];
      const ys = [0, W2, ...chain.map((p) => p.y)];
      const pad = 0.35;
      const view = { xMin: Math.min(...xs) - pad, xMax: Math.max(...xs) + pad, yMin: Math.min(...ys) - pad, yMax: Math.max(...ys) + pad };
      const b = makeBoard(ctx, width, height, view);
      const v = b.visible;
      // the lattice and the real curve inside each cell
      for (let m = Math.floor(v.xMin / W1); m <= Math.ceil(v.xMax / W1); m++) b.segment(vec(m * W1, v.yMin), vec(m * W1, v.yMax), { colour: INK.chord, width: 1, dash: [4, 4] });
      for (let n = Math.floor((2 * v.yMin) / W2); n <= Math.ceil((2 * v.yMax) / W2); n++) {
        const y = (n * W2) / 2;
        if (n % 2 === 0) b.segment(vec(v.xMin, y), vec(v.xMax, y), { colour: INK.chord, width: 1, dash: [4, 4] });
        ctx.save();
        ctx.globalAlpha = 0.45;
        b.segment(vec(v.xMin, y), vec(v.xMax, y), { colour: INK.curve, width: 1.5 });
        ctx.restore();
      }
      b.polygon([vec(0, 0), vec(W1, 0), vec(W1, W2), vec(0, W2)], { colour: INK.chord, width: 1.5, fill: 'rgba(148, 163, 184, 0.06)' });
      b.text(vec(0, 0), '0', { colour: INK.text, dx: -10, dy: 10 });
      for (let i = 1; i < chain.length; i++) b.arrow(chain[i - 1], chain[i], SERIES[(i - 1) % SERIES.length], 2);
      const end = chain[chain.length - 1];
      b.point(end, INK.text, 4);
      b.text(end, 'sum', { colour: INK.text, dx: 8, dy: -10 });
      const s = point.sum;
      if (Math.hypot(end.x - s.re, end.y - s.im) > 1e-6) b.segment(end, vec(s.re, s.im), { colour: INK.point, width: 1, dash: [2, 4] });
      if (point.isZero) {
        b.text(vec(s.re, s.im), 'y_K = O (a lattice point)', { colour: INK.sum, dx: 8, dy: 14 });
      } else {
        b.point(vec(s.re, s.im), INK.point, 6);
        b.text(vec(s.re, s.im), 'y_K', { colour: INK.point, dx: 8, dy: 14 });
      }
    },
    [point],
  );
  return <canvas ref={ref} className="h-[260px] w-full rounded-lg" aria-label="The complex numbers z(tau) added head to tail over the period lattice" />;
}

function DigitsCanvas({ trajectory, terms, exactX }: { trajectory: Trajectory; terms: number; exactX: number | null }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const n = trajectory.sums.length - 1;
      if (n < 1) return;
      const plot = makePlot(width, height, [0, n], [0, 16], { left: 46, right: 14, top: 12, bottom: 32 });
      const ticks = [0, Math.round(n / 4), Math.round(n / 2), Math.round((3 * n) / 4), n];
      drawAxes(ctx, plot, ticks, [0, 4, 8, 12, 16], { xLabel: 'terms summed', fmtY: (v) => String(v) });
      const value = (i: number): number => {
        if (exactX !== null) {
          const x = trajectory.xs[i];
          return x === null ? 0 : agreement(x, exactX);
        }
        // the trace is O: digits of closeness to the lattice, from how large x has become (x ≈ 1/z²)
        const x = trajectory.xs[i];
        return x === null ? 16 : Math.max(0, Math.min(16, 0.5 * Math.log10(Math.max(1, Math.abs(x)))));
      };
      ctx.strokeStyle = INK.point;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 1; i <= n; i++) {
        const px = plot.x(i);
        const py = plot.y(value(i));
        if (i === 1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // the 8-digit threshold for accepting a fraction
      if (exactX !== null) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = INK.generator;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(8));
        ctx.lineTo(plot.left + plot.width, plot.y(8));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'a fraction is accepted above 8 digits', plot.left + plot.width - 4, plot.y(8) - 9, INK.generator, 'right');
      }
      const i = Math.min(n, Math.max(1, terms));
      ctx.fillStyle = INK.handle;
      ctx.beginPath();
      ctx.arc(plot.x(i), plot.y(value(i)), 5, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, exactX !== null ? 'digits' : 'digits of nearness to O', plot.left + 4, plot.top + 6, INK.dim);
    },
    [trajectory, terms, exactX],
  );
  return <canvas ref={ref} className="h-[180px] w-full rounded-lg" aria-label="Correct digits of x against the number of terms summed" />;
}
