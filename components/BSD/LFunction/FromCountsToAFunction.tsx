'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { lDataOf } from '@/lib/bsd/formula';
import { eulerFactor, eulerProductPartial } from '@/lib/bsd/l-series';
import { traceOfFrobenius } from '@/lib/langlands/elliptic';
import { primesUpTo } from '@/lib/langlands/arith';
import { lValue } from '@/lib/langlands/lfunction';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fixed, num, useAfterMount } from './shared';

/**
 * From counts to a function: the a_p of a catalogue curve, counted prime by prime up to 10⁴,
 * assembled into Euler factors, and the truncated Euler product ∏_{p ≤ X} L_p(E, s) drawn against
 * the analytic L(E, s) from the modular integral, for real s from 0.5 to 3. The product settles
 * onto the true function where it converges absolutely (s > 3/2) and goes astray near s = 1.
 */

const CURVES = ['11a1', '37b1', '37a1', '389a1', '571a1'] as const;
type CurveId = (typeof CURVES)[number];

const X_MAX = 10000;
const PRIMES = primesUpTo(X_MAX);
const S_MIN = 0.5;
const S_MAX = 3;
const SAMPLES = 126;
const S_GRID = Array.from({ length: SAMPLES }, (_, i) => S_MIN + ((S_MAX - S_MIN) * i) / (SAMPLES - 1));
/** The strip of a_p shows the primes below this. */
const STRIP_LIMIT = 100;

interface Counts {
  /** The curve being counted. */
  curve: string;
  /** a(p) for the primes counted so far, indexed by p. */
  ap: Float64Array;
  /** How many primes (from the start of PRIMES) have been counted. */
  n: number;
}

export function FromCountsToAFunction() {
  const [id, setId] = useState<CurveId>('11a1');
  const entry = getEntry(id);
  const N = entry.conductor;
  const [logX, setLogX] = useState(2); // X = 100
  const [s, setS] = useState(2);
  const [, setTick] = useState(0);

  // Counting a_p for every prime up to 10⁴ is O(Σp): spread it over frames.
  const counts = useMemo<Counts>(() => ({ curve: id, ap: new Float64Array(X_MAX + 1), n: 0 }), [id]);
  const counting = counts.n < PRIMES.length;
  useChunkedLoop(
    (budget) => {
      const start = performance.now();
      while (counts.n < PRIMES.length && performance.now() - start < budget) {
        const p = PRIMES[counts.n];
        counts.ap[p] = traceOfFrobenius(entry.curve, p);
        counts.n++;
      }
      setTick((t) => (t + 1) % 1_000_000);
      return counts.n < PRIMES.length;
    },
    counting,
    { budgetMs: 8 },
  );

  const X = Math.round(Math.pow(10, logX));
  const countedTo = counts.n === 0 ? 1 : PRIMES[counts.n - 1];
  const xUsed = Math.min(X, counts.n === PRIMES.length ? X_MAX : countedTo);
  let primesUsed = 0;
  while (primesUsed < counts.n && PRIMES[primesUsed] <= xUsed) primesUsed++;
  const primes = useMemo(() => PRIMES.slice(0, primesUsed), [primesUsed]);

  const product = useMemo(
    () => S_GRID.map((v) => eulerProductPartial(counts.ap, primes, v, N)),
    [counts, primes, N],
  );
  const productAtS = eulerProductPartial(counts.ap, primes, s, N);

  // The analytic L(E, s) from the modular integral (after mount: see shared.ts).
  const analytic = useAfterMount(() => {
    const data = lDataOf(entry);
    return { data, values: S_GRID.map((v) => lValue(data, v)) };
  }, id);
  const lAtS = analytic ? lValue(analytic.data, s) : NaN;
  const ratio = analytic && Math.abs(lAtS) > 1e-9 ? productAtS / lAtS : NaN;

  const regime = s > 1.5 ? 'absolute' : s > 1 ? 'strip' : 'centre';

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Curve"
          options={CURVES.map((c) => ({ value: c, label: `${c} (rank ${getEntry(c).rank})` }))}
          value={id}
          onValueChange={setId}
        />
        <div className="text-xs text-muted-foreground">
          {entry.equation}, conductor {N}.{' '}
          {counting ? (
            `Counting points modulo primes: ${counts.n} of ${PRIMES.length} primes so far…`
          ) : (
            <>
              a<sub>p</sub> counted for all {PRIMES.length.toLocaleString('en-GB')} primes up to 10,000.
            </>
          )}
        </div>
      </DemoControls>
      <div className="space-y-3 p-4">
        <ApStrip counts={counts} n={counts.n} N={N} />
        <LPlot
          id={id}
          s={s}
          onS={setS}
          product={product}
          analytic={analytic?.values ?? null}
          xUsed={xUsed}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Truncate the product at X"
            value={logX}
            displayValue={`X = ${X.toLocaleString('en-GB')}${xUsed < X ? ` (counted to ${xUsed.toLocaleString('en-GB')})` : ''}`}
            min={0.31}
            max={4}
            step={0.01}
            onValueChange={setLogX}
            tone="teal"
          />
          <LabeledSlider
            label="Marker at s (or drag on the plot)"
            value={s}
            displayValue={`s = ${s.toFixed(2)}`}
            min={S_MIN}
            max={S_MAX}
            step={0.01}
            onValueChange={setS}
            tone="fuchsia"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(productAtS, 8)} label={`product over the ${primesUsed} primes p ≤ ${xUsed.toLocaleString('en-GB')}`} tone="teal" />
          <DemoStat value={analytic ? num(lAtS, 8) : 'computing…'} label={`L(E, ${s.toFixed(2)}) from the modular integral`} tone="fuchsia" />
          <DemoStat
            value={analytic ? (Number.isFinite(ratio) ? fixed(ratio, 6) : '—') : '…'}
            label={Number.isFinite(ratio) || !analytic ? 'ratio: product ÷ L(E, s)' : 'ratio undefined: L(E, s) is 0 here'}
          />
          <DemoStat value={primesUsed} label="Euler factors multiplied" />
        </div>
        <FactorTable counts={counts} n={counts.n} N={N} s={s} />
        <DemoCallout tone={regime === 'absolute' ? 'teal' : 'fuchsia'}>
          {regime === 'absolute'
            ? `At s = ${s.toFixed(2)} the product converges absolutely, because |a_p| ≤ 2√p. Raise X and the ratio closes in on 1.`
            : regime === 'strip'
              ? `Between s = 1 and s = 3/2 nothing guarantees the product converges. Here it creeps towards L(E, s) slowly, if at all.`
              : s === 1 || Math.abs(s - 1) < 0.005
                ? `At s = 1 the product does not settle on L(E, 1)${entry.rank > 0 ? ', which is 0 for this curve' : ''}. The value there has to come from somewhere else: the function itself, continued past the region where the product makes sense.`
                : `Below s = 1 the product runs away: its factors no longer shrink fast enough. The analytic function carries on smoothly.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.modp}>a<sub>p</sub> and the product truncated at X</Key>
          <Key colour={INK.analytic}>L(E, s), continued by modularity</Key>
          <Key colour={INK.tamagawa}>bad primes</Key>
        </Legend>
        <DemoNote>
          a<sub>p</sub> = p + 1 − #E(𝔽<sub>p</sub>), counted live. The shaded band is s &gt; 3/2, where the product converges absolutely. L(E, s) comes from the integral of the
          theta series that modularity provides, not from the product; values off the plot are clipped.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** Bars of a_p for the small primes, with the Hasse bound ±2√p as ticks. */
function ApStrip({ counts, n, N }: { counts: Counts; n: number; N: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const small = PRIMES.filter((p) => p < STRIP_LIMIT);
      const yLim = 2 * Math.sqrt(STRIP_LIMIT);
      const plot = makePlot(width, height, [0, small.length], [-yLim, yLim], { left: 40, right: 10, top: 18, bottom: 22 });
      drawAxes(ctx, plot, [], [-20, -10, 0, 10, 20], {});
      const slot = plot.width / small.length;
      ctx.save();
      small.forEach((p, i) => {
        const cx = plot.left + (i + 0.5) * slot;
        const bound = 2 * Math.sqrt(p);
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(cx - slot * 0.4, plot.y(bound));
        ctx.lineTo(cx + slot * 0.4, plot.y(bound));
        ctx.moveTo(cx - slot * 0.4, plot.y(-bound));
        ctx.lineTo(cx + slot * 0.4, plot.y(-bound));
        ctx.stroke();
        ctx.setLineDash([]);
        if (i >= n) return;
        const a = counts.ap[p];
        ctx.fillStyle = N % p === 0 ? INK.tamagawa : INK.modp;
        const y0 = plot.y(0);
        const y1 = plot.y(a);
        ctx.fillRect(cx - slot * 0.3, Math.min(y0, y1), slot * 0.6, Math.max(1.5, Math.abs(y1 - y0)));
        if (slot > 13 || i % 3 === 0) {
          ctx.fillStyle = INK.dim;
          ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(p), cx, plot.top + plot.height + 13);
        }
      });
      ctx.restore();
      label(ctx, 'a_p for p < 100 (dashes: ±2√p)', plot.left + 6, 10, INK.dim);
    },
    [counts, n, N],
  );
  return <canvas ref={ref} className="h-[130px] w-full rounded-lg" aria-label="Bars of a sub p for the primes below 100, inside the Hasse bound of plus or minus two root p." />;
}

function LPlot({
  id,
  s,
  onS,
  product,
  analytic,
  xUsed,
}: {
  id: string;
  s: number;
  onS: (s: number) => void;
  product: number[];
  analytic: number[] | null;
  xUsed: number;
}) {
  const range = useMemo(() => {
    if (!analytic) return { lo: -0.5, hi: 1.5 };
    const max = Math.max(...analytic);
    const min = Math.min(...analytic);
    return { lo: Math.min(-0.25, Math.floor(min * 2.4) / 2), hi: Math.max(1, Math.ceil(max * 2.6) / 2) };
  }, [analytic]);
  const plotRef = useRef<ReturnType<typeof makePlot> | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [S_MIN, S_MAX], [range.lo, range.hi], { left: 44, right: 12, top: 16, bottom: 38 });
      plotRef.current = plot;
      // Where the product converges absolutely.
      ctx.fillStyle = 'rgba(45, 212, 191, 0.07)';
      ctx.fillRect(plot.x(1.5), plot.top, plot.x(S_MAX) - plot.x(1.5), plot.height);
      const step = range.hi - range.lo > 3 ? 1 : 0.5;
      const yTicks: number[] = [];
      for (let t = Math.ceil(range.lo / step) * step; t <= range.hi + 1e-9; t += step) yTicks.push(Number(t.toFixed(2)));
      drawAxes(ctx, plot, [0.5, 1, 1.5, 2, 2.5, 3], yTicks, { xLabel: 's (real)', fmtX: (v) => String(v), fmtY: (v) => fixed(v, 1) });
      label(ctx, 'product converges (s > 3/2)', plot.x(1.55), plot.top + 12, INK.modp);
      // s = 1, the centre.
      ctx.save();
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(1), plot.top);
      ctx.lineTo(plot.x(1), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      const clamp = (v: number) => Math.max(range.lo - 1, Math.min(range.hi + 1, v));
      if (analytic) drawCurve(ctx, plot, S_GRID.map((v, i) => [v, analytic[i]] as [number, number]), INK.analytic, 2.6);
      drawCurve(ctx, plot, S_GRID.map((v, i) => [v, clamp(product[i])] as [number, number]), INK.modp, 2);
      // The marker.
      const mx = plot.x(s);
      ctx.save();
      ctx.strokeStyle = INK.handle;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, plot.top);
      ctx.lineTo(mx, plot.top + plot.height);
      ctx.stroke();
      ctx.fillStyle = INK.handle;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, plot.top + plot.height, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      label(ctx, `${id}: product to X = ${xUsed.toLocaleString('en-GB')}`, plot.left + 6, plot.top + plot.height - 10, INK.modp);
      label(ctx, 's = 1', plot.x(1) + 4, plot.top + 28, INK.dim);
      if (!analytic) label(ctx, 'computing L(E, s)…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.analytic, 'center');
    },
    [id, s, product, analytic, xUsed, range],
  );

  const dragging = useRef(false);
  const move = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const plot = plotRef.current;
      if (!plot) return;
      const [px] = pointerPos(e);
      const v = Math.max(S_MIN, Math.min(S_MAX, plot.xInv(px)));
      onS(Math.round(v * 100) / 100);
    },
    [onS],
  );

  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full touch-none rounded-lg"
      aria-label="L of E at s for real s from 0.5 to 3, with the truncated Euler product drawn over it and a draggable marker."
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => dragging.current && move(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    />
  );
}

/** The first Euler factors at the marker, multiplied one by one. */
function FactorTable({ counts, n, N, s }: { counts: Counts; n: number; N: number; s: number }) {
  const rows: { p: number; ap: number; bad: boolean; factor: number; running: number }[] = [];
  let running = 1;
  for (let i = 0; i < Math.min(7, n); i++) {
    const p = PRIMES[i];
    const factor = eulerFactor(counts.ap[p], p, s, N);
    running *= factor;
    rows.push({ p, ap: counts.ap[p], bad: N % p === 0, factor, running });
  }
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[440px] text-xs tabular-nums">
        <caption className="mb-1 text-left text-xs text-muted-foreground">
          Euler factors at s = {s.toFixed(2)}: good p gives (1 − a<sub>p</sub>p<sup>−s</sup> + p<sup>1−2s</sup>)<sup>−1</sup>, bad p gives (1 − a
          <sub>p</sub>p<sup>−s</sup>)<sup>−1</sup>
        </caption>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="px-2 py-1 font-normal">p</th>
            <th className="px-2 py-1 font-normal">
              a<sub>p</sub>
            </th>
            <th className="px-2 py-1 font-normal">reduction</th>
            <th className="px-2 py-1 text-right font-normal">
              L<sub>p</sub>(E, s)
            </th>
            <th className="px-2 py-1 text-right font-normal">running product</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((r) => (
            <tr key={r.p}>
              <td className="px-2 py-0.5">{r.p}</td>
              <td className="px-2 py-0.5" style={{ color: r.bad ? INK.tamagawa : INK.modp }}>
                {String(r.ap).replace('-', '−')}
              </td>
              <td className="px-2 py-0.5 font-sans text-muted-foreground">{r.bad ? 'bad (p divides N)' : 'good'}</td>
              <td className="px-2 py-0.5 text-right">{fixed(r.factor, 6)}</td>
              <td className="px-2 py-0.5 text-right" style={{ color: INK.modp }}>
                {num(r.running, 7)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
