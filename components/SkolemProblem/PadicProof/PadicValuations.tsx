'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { exampleById } from '@/lib/skolem/data';
import { differenceValuations, usablePrimes, valuationSeries } from '@/lib/skolem/padic-proof';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { keepPrime, PresetPrimePicker } from './PresetPrimePicker';

/**
 * p-adic valuations along the sequence, one residue class mod T picked out, and the finite
 * differences on that class: the j-th is divisible by pʲ, which is what makes u(r + Tx) a p-adic
 * analytic function of x.
 */

const J = 14;
const V_CAP = 12;

export function PadicValuations() {
  const [preset, setPreset] = useState('berstel');
  const rec = useMemo(() => {
    const e = exampleById(preset);
    return makeRecurrence(e.coeffs, e.init);
  }, [preset]);
  const primes = useMemo(() => usablePrimes(rec), [rec]);
  const [pChoice, setP] = useState(3);
  const p = keepPrime(pChoice, primes);
  const T = primes.find((u) => u.p === p)?.T ?? 1;
  const [count, setCount] = useState(200);
  const [rChoice, setR] = useState(0);
  const r = Math.min(rChoice, T - 1);
  const vals = useMemo(() => valuationSeries(rec, p, count), [rec, p, count]);
  const diffs = useMemo(() => differenceValuations(rec, p, T, r, J), [rec, p, T, r]);
  const zeros = vals.map((v, n) => (v === Infinity ? n : -1)).filter((n) => n >= 0);
  const classZeros = zeros.filter((n) => n % T === r);
  const inClass = vals.filter((_, n) => n % T === r).length;
  const finite = vals.filter((v) => Number.isFinite(v));
  const top = Math.min(V_CAP, Math.max(3, ...finite)) + 1;
  const excess = Math.min(...diffs.map((v, j) => v - j));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-1, Math.max(count, 2)], [-0.5, top + 0.6], { left: 40, right: 12, top: 14, bottom: 38 });
      const yt = intTicks(0, top - 1, 6);
      drawAxes(ctx, plot, niceTicks(0, count, 5), yt, { xLabel: 'n', fmtY: (v) => String(v) });
      label(ctx, '∞', plot.left - 14, plot.y(top), INK.zero, 'center');
      vals.forEach((v, n) => {
        const mine = n % T === r;
        if (v === Infinity) {
          disc(ctx, plot.x(n), plot.y(top), 4.5, INK.zero);
          if (mine) {
            ctx.strokeStyle = INK.padic;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(plot.x(n), plot.y(top), 7, 0, 2 * Math.PI);
            ctx.stroke();
          }
          return;
        }
        const y = plot.y(Math.min(v, top - 1));
        if (!mine) disc(ctx, plot.x(n), y, 1.8, INK.muted);
      });
      vals.forEach((v, n) => {
        if (n % T !== r || v === Infinity) return;
        disc(ctx, plot.x(n), plot.y(Math.min(v, top - 1)), 3.6, INK.padic);
      });
    },
    [vals, T, r, count, top]
  );

  const refDiff = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.7, J + 0.7], [0, J + 2.2], { left: 40, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, intTicks(0, J, 8), intTicks(0, J + 1, 6), { xLabel: 'j, the order of the difference' });
      const w = Math.max(3, (plot.width / (J + 2)) * 0.6);
      diffs.forEach((v, j) => {
        const capped = v >= J + 1;
        ctx.fillStyle = capped ? 'rgba(45, 212, 191, 0.45)' : INK.padic;
        const y = plot.y(v);
        ctx.fillRect(plot.x(j) - w / 2, y, w, plot.y(0) - y);
        if (capped) label(ctx, '≥', plot.x(j), y - 8, INK.padic, 'center');
      });
      drawCurve(
        ctx,
        plot,
        [
          [-0.7, -0.7],
          [J + 0.7, J + 0.7],
        ],
        INK.proved,
        2,
        [6, 4]
      );
    },
    [diffs]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[240px] w-full rounded"
          role="img"
          aria-label="The p-adic valuation of each term against n, with one residue class modulo T highlighted and the zeros drawn at infinity"
        />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
          <canvas
            ref={refDiff}
            className="h-[200px] w-full rounded"
            role="img"
            aria-label="Bars giving the p-adic valuation of the j-th finite difference on the chosen class, above the line of slope one"
          />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={T} label={`period T: Mᵀ ≡ I (mod ${p})`} tone="teal" />
            <DemoStat value={inClass} label={`terms below ${count} with n ≡ ${r} (mod ${T})`} tone="teal" />
            <DemoStat value={classZeros.length ? classZeros.join(', ') : 'none'} label="zeros in this class" tone="rose" />
            <DemoStat value={`+${excess}`} label={`least v_p(Δʲ) − j, for j ≤ ${J}`} tone="emerald" />
          </div>
        </div>
      </div>
      <DemoControls>
        <PresetPrimePicker preset={preset} onPreset={setPreset} p={p} onPrime={setP} primes={primes} />
        <LabeledSlider label="residue class r (n ≡ r mod T)" min={0} max={T - 1} step={1} value={r} onValueChange={setR} tone="teal" />
        <LabeledSlider label="terms shown, n <" min={40} max={400} step={10} value={count} onValueChange={setCount} />
        <Legend>
          <Key colour={INK.padic}>
            <span>v<sub>p</sub>(u(n)) on the chosen class, and v<sub>p</sub>(Δʲ) there</span>
          </Key>
          <Key colour={INK.muted}>the other classes</Key>
          <Key colour={INK.zero}>zeros (infinite valuation)</Key>
          <Key colour={INK.proved} dashed>
            the line v = j
          </Key>
        </Legend>
        <ValuationCallout p={p} T={T} r={r} count={count} inClass={inClass} classZeros={classZeros} excess={excess} />
        <DemoNote>
          Exact BigInt terms. The differences are Δ⁰f = f(0), Δ¹f = f(1) − f(0), Δ²f = f(2) − 2f(1) + f(0) and so on, for f(x) = u(r + Tx), computed from the terms
          modulo p<sup>{J + 1}</sup>; a bar marked ≥ has valuation at least {J + 1}. With M the companion matrix, Δʲf(0) = e·Mʳ(Mᵀ − I)ʲv, and Mᵀ − I ≡ 0 (mod p).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ValuationCallout({
  p,
  T,
  r,
  count,
  inClass,
  classZeros,
  excess,
}: {
  p: number;
  T: number;
  r: number;
  count: number;
  inClass: number;
  classZeros: number[];
  excess: number;
}) {
  if (inClass < 3) {
    return (
      <DemoCallout>
        With T = {T}, only {inClass} of the first {count} terms fall in the class n ≡ {r}. Show more terms, or pick a prime with a shorter period, to see the
        class as a sequence of its own.
      </DemoCallout>
    );
  }
  if (classZeros.length) {
    return (
      <DemoCallout tone="rose">
        The class n ≡ {r} (mod {T}) contains the zero{classZeros.length > 1 ? 's' : ''} n = {classZeros.join(', ')}. Along the class the valuation jumps up at the terms
        whose index agrees with a zero modulo a high power of {p}, just as v<sub>p</sub>(f(x)) tracks v<sub>p</sub>(x − x₀) near a simple root of an analytic
        function. The class is the function f(x) = u({r} + {T}x), and its zeros in ℤ<sub>p</sub> are what Strassmann’s theorem counts.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      Every bar stands on or above the green line: the j-th difference of u({r} + {T}x) is divisible by {p}
      <sup>j</sup>, with {excess === 0 ? 'no room to spare at some j' : `at least ${excess} factor${excess > 1 ? 's' : ''} of ${p} to spare`}. That growth is what lets
      the Mahler series Σ Δʲf(0)·C(x, j) converge for every p-adic x, so the class becomes one analytic function on ℤ<sub>p</sub>. Try another class or another prime:
      the bars never dip below the line.
    </DemoCallout>
  );
}
