'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import {
  continuedFractionPeriod,
  orderFindingReduction,
  powMod,
  sampleMeasurement,
  shorDistribution,
  type ShorDistribution,
} from '@/lib/crypto/quantum-threat';
import { INK, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark } from './shared';

/**
 * Step 2 of Shor's algorithm, simulated exactly at toy size. The period-finding register has
 * Q = 2ᵗ outcomes with N² ≤ Q < 2N²; after the quantum Fourier transform the probability piles up near
 * the multiples of Q/r. Measuring gives one y; the continued fraction of y/Q has k/r among its
 * convergents, which hands over r whenever gcd(k, r) = 1.
 */

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';
const HISTORY = 12;
const ZOOM_HALF = 12;

function Spikes({ dist, ys, zoom }: { dist: ShorDistribution; ys: number[]; zoom: boolean }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const { Q, r, probs } = dist;
      const last = ys.length ? ys[ys.length - 1] : 0;
      const lo = zoom ? last - ZOOM_HALF : 0;
      const hi = zoom ? last + ZOOM_HALF + 1 : Q;
      const plot = makePlot(w, h, [lo, hi], [0, 1], { left: 14, right: 14, top: 22, bottom: 30 });
      // Probability per bar (zoomed: one outcome per bar) or per pixel column (whole register).
      const columns = zoom ? hi - lo : Math.max(1, Math.floor(plot.width));
      const mass = new Float64Array(columns);
      if (zoom) {
        for (let i = 0; i < columns; i++) {
          const y = (((lo + i) % Q) + Q) % Q;
          mass[i] = probs[y];
        }
      } else {
        for (let y = 0; y < Q; y++) mass[Math.min(columns - 1, Math.floor((y / Q) * columns))] += probs[y];
      }
      let max = 0;
      for (let i = 0; i < columns; i++) max = Math.max(max, mass[i]);
      const scale = max > 0 ? 1 / max : 1;
      // Dashed guides at the multiples of Q/r.
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.35)';
      ctx.lineWidth = 1;
      for (let k = Math.ceil((lo * r) / Q); (zoom || r <= 64) && (k * Q) / r <= hi; k++) {
        const px = plot.x((k * Q) / r + (zoom ? 0.5 : 0));
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
      }
      ctx.restore();
      const bw = plot.width / columns;
      ctx.fillStyle = INK.quantum;
      for (let i = 0; i < columns; i++) {
        if (mass[i] <= 0) continue;
        const top = plot.y(mass[i] * scale);
        const height = plot.top + plot.height - top;
        if (height < 0.3) continue;
        ctx.fillRect(plot.left + i * bw + (zoom ? bw * 0.15 : 0), top, Math.max(1, zoom ? bw * 0.7 : bw), height);
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.top + plot.height);
      ctx.lineTo(plot.left + plot.width, plot.top + plot.height);
      ctx.stroke();
      // Measurements, as ticks under the axis; the latest is larger.
      ys.forEach((y, i) => {
        if (y < lo || y >= hi) return;
        const latest = i === ys.length - 1;
        const px = zoom ? plot.left + (y - lo + 0.5) * bw : plot.x(y);
        const base = plot.top + plot.height + 3;
        ctx.fillStyle = latest ? INK.changed : INK.measured;
        ctx.beginPath();
        ctx.moveTo(px, base);
        ctx.lineTo(px - (latest ? 6 : 4), base + (latest ? 10 : 7));
        ctx.lineTo(px + (latest ? 6 : 4), base + (latest ? 10 : 7));
        ctx.closePath();
        ctx.fill();
      });
      if (zoom) {
        label(ctx, `${lo < 0 ? lo + Q : lo}`, plot.left, plot.top + plot.height + 22, INK.dim, 'left', SMALL);
        label(ctx, `${(hi - 1) % Q}`, plot.left + plot.width, plot.top + plot.height + 22, INK.dim, 'right', SMALL);
        label(ctx, `y = ${last}`, plot.left + (last - lo + 0.5) * bw, plot.top + plot.height + 22, INK.changed, 'center', SMALL);
        label(ctx, `exact probability of each y near ${last}; tallest ${(max * 100).toFixed(1)}%`, plot.left, 10, INK.dim, 'left', SMALL);
      } else {
        label(ctx, '0', plot.left, plot.top + plot.height + 22, INK.dim, 'left', SMALL);
        label(ctx, `Q − 1 = ${Q - 1}`, plot.left + plot.width, plot.top + plot.height + 22, INK.dim, 'right', SMALL);
        label(ctx, `${r} peaks, ${(Q / r).toFixed(Q % r ? 1 : 0)} apart: probability of each y (whole register)`, plot.left, 10, INK.dim, 'left', SMALL);
      }
    },
    [dist, ys, zoom],
  );
  return (
    <canvas
      ref={ref}
      className="h-[220px] w-full rounded-md"
      aria-label="Measurement probabilities of the period-finding register, with peaks at multiples of Q over r"
    />
  );
}

export function MeasurePanel({ N, a }: { N: number; a: number }) {
  const dist = useMemo(() => shorDistribution(N, a), [N, a]);
  // A first measurement from a fixed seed, so the panel shows the whole story before any click.
  const [ys, setYs] = useState<number[]>(() => (dist ? [sampleMeasurement(dist, seededRng(N * 1009 + a))] : []));
  const [zoom, setZoom] = useState(false);
  const red = useMemo(() => orderFindingReduction(N, a), [N, a]);

  const measure = (times: number) => {
    if (!dist) return;
    const rng = seededRng(freshSeed());
    const next: number[] = [];
    for (let i = 0; i < times; i++) next.push(sampleMeasurement(dist, rng));
    setYs((old) => [...old, ...next].slice(-HISTORY));
  };

  const last = ys.length ? ys[ys.length - 1] : null;
  const rec = useMemo(() => (dist && last !== null ? continuedFractionPeriod(last, dist.Q, N, a) : null), [dist, last, N, a]);
  const successes = useMemo(() => (dist ? ys.filter((y) => continuedFractionPeriod(y, dist.Q, N, a).period !== null).length : 0), [dist, ys, N, a]);

  if (!dist) {
    return (
      <DemoControls>
        <DemoCallout>{red.reason} The quantum step is only needed when a shares no factor with N.</DemoCallout>
      </DemoControls>
    );
  }

  const factorText =
    rec?.period != null ? (red.factors && red.failure === null ? `${red.factors[0]} × ${red.factors[1]}` : 'this a fails') : '—';

  return (
    <>
      <Dark>
        <Spikes dist={dist} ys={ys} zoom={zoom} />
        <Legend>
          <Key colour={INK.quantum}>probability of measuring y</Key>
          <Key colour={INK.quantum} dashed>
            multiples of Q/r
          </Key>
          <Key colour={INK.changed}>the latest measurement</Key>
          <Key colour={INK.measured}>earlier measurements</Key>
        </Legend>
        {rec && last !== null && (
          <div className="space-y-2 rounded-lg border border-slate-700 p-3 text-xs leading-relaxed text-slate-300">
            <div className="font-mono">
              y/Q = {last}/{dist.Q} = [{rec.terms.length ? `${rec.terms[0]}; ${rec.terms.slice(1).join(', ')}` : '—'}]
            </div>
            <div className="text-slate-400">Convergents k/d with d below N = {N}, and a<sup>d</sup> mod N for each:</div>
            <div className="relative flex flex-wrap gap-2 overflow-x-auto font-mono">
              {rec.convergents.length === 0 && <span className="text-slate-500">none</span>}
              {rec.convergents.map((c, i) => {
                const hit = rec.period === c.d;
                return (
                  <span
                    key={`${c.k}-${c.d}-${i}`}
                    className="rounded border px-1.5 py-0.5"
                    style={{ borderColor: hit ? INK.attack : 'rgba(148, 163, 184, 0.35)', color: hit ? INK.attack : undefined }}
                  >
                    {c.k}/{c.d}: {a}
                    <sup>{c.d}</sup> ≡ {powMod(a, c.d, N)}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => measure(1)}>
            Measure
          </ActionButton>
          <ActionButton onClick={() => measure(10)}>Measure 10 times</ActionButton>
          <ActionButton onClick={() => setYs([])} disabled={ys.length === 0}>
            Clear
          </ActionButton>
          <ToggleButton pressed={zoom} onPressedChange={setZoom} disabled={last === null}>
            Zoom in on the latest y
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`2^${dist.t} = ${dist.Q.toLocaleString('en-GB')}`} label={`Q, outcomes of a ${dist.t}-qubit register`} />
          <DemoStat value={last === null ? '—' : `${last}`} label="measured y" />
          <DemoStat value={rec?.period != null ? `${rec.period}` : '—'} label="period r from continued fractions" tone="rose" />
          <DemoStat value={factorText} label="factors of N" tone="rose" />
        </div>
        <DemoCallout>
          {last === null || !rec
            ? 'Press Measure: the register collapses to one y, drawn with exactly the probabilities shown.'
            : `${rec.reason}${rec.period != null && red.failure !== null ? ` But: ${red.reason}` : ''}${
                ys.length > 1 ? ` So far ${successes} of the last ${ys.length} measurements gave the period.` : ''
              }`}
        </DemoCallout>
        <DemoNote>
          The bars are the exact probabilities a perfect quantum computer would produce, computed here from r itself (found by stepping, as in the first tab), so
          this is a picture of the output, not a speed-up. A real machine would need the {dist.t}-qubit register plus about {Math.ceil(Math.log2(N))} more to hold a<sup>x</sup> mod N,
          all error-corrected; Fowler and colleagues’ 2012 estimate for a 2000-bit number used about 4,000 logical qubits. See also Quantum: the QFT and Shor’s algorithm for the circuit itself.
        </DemoNote>
      </DemoControls>
    </>
  );
}

