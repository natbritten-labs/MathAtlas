'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  bhargavaShankarBounds,
  moments,
  rankBoundFromAverage,
  sampleSelmerDimension,
  seededRandom,
  selmerDistribution,
  MATRIX_SIZE,
} from '@/lib/bsd/rank-statistics';
import { INK, MONO, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt, grouped } from '../Experiment/shared';

/**
 * The Poonen–Rains distribution of dim Sel_p, with a live simulation of random alternating matrices
 * over 𝔽_p whose kernels follow the same law; and the averages Bhargava and Shankar proved, with the
 * bound on the average rank that each gives by convexity.
 */

type Tab = 'model' | 'proved';
const PRIMES = [2, 3, 5] as const;
type Prime = (typeof PRIMES)[number];
const MAX_DIM = 6;
const SAMPLES_PER_FRAME = 60;
const SAMPLE_LIMIT = 20_000;

export function SelmerStatistics() {
  const [tab, setTab] = useState<Tab>('model');
  return (
    <DemoFrame>
      <div className="flex flex-wrap gap-2 border-b p-3">
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'model', label: 'The random model' },
            { value: 'proved', label: 'What is proved' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'model' ? <ModelPanel /> : <ProvedPanel />}
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

interface Simulation {
  p: Prime;
  random: () => number;
  counts: number[];
  samples: number;
  sizeSum: number;
  /** Running mean of p^dim after each block of samples, for the second chart. */
  history: number[];
}

const newSimulation = (p: Prime): Simulation => ({
  p,
  random: seededRandom(1000 + p),
  counts: new Array<number>(MAX_DIM + 2).fill(0),
  samples: 0,
  sizeSum: 0,
  history: [],
});

function ModelPanel() {
  const [p, setP] = useState<Prime>(2);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const sim = useRef<Simulation>(newSimulation(2));
  if (sim.current.p !== p) sim.current = newSimulation(p);
  const s = sim.current;
  const prediction = selmerDistribution(p, MAX_DIM);
  const full = moments(p, selmerDistribution(p, 40));

  const sample = (count: number) => {
    for (let i = 0; i < count && s.samples < SAMPLE_LIMIT; i++) {
      const dim = sampleSelmerDimension(p, s.random);
      s.counts[Math.min(MAX_DIM + 1, dim)]++;
      s.samples++;
      s.sizeSum += Math.pow(p, dim);
    }
    s.history.push(s.sizeSum / s.samples);
    if (s.history.length > 400) s.history = s.history.filter((_, i) => i % 2 === 0);
    return s.samples < SAMPLE_LIMIT;
  };

  useChunkedLoop(
    () => {
      const more = sample(SAMPLES_PER_FRAME);
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const simMean = s.samples ? s.sizeSum / s.samples : NaN;
  const simZero = s.samples ? s.counts[0] / s.samples : NaN;

  return (
    <>
      <ModelCanvas p={p} prediction={prediction} counts={s.counts} samples={s.samples} history={s.history} />
      <DemoControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OptionGroup
            aria-label="Prime p"
            options={PRIMES.map((q) => ({ value: q, label: `p = ${q}` }))}
            value={p}
            onValueChange={(q) => {
              setP(q);
              setRunning(false);
            }}
          />
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => {
              setRunning(false);
              sample(1);
              setTick((t) => (t + 1) % 1_000_000);
            }}
            onReset={() => {
              sim.current = newSimulation(p);
              setRunning(false);
              setTick((t) => (t + 1) % 1_000_000);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${p + 1}`} label={`predicted average size of Sel_${p} (computed: ${fmt(full.meanSize, 9)})`} tone="amber" />
          <DemoStat value={fmt(simMean, 3)} label={`simulated average size, ${grouped(s.samples)} matrices`} tone="cyan" />
          <DemoStat value={`${fmt(100 * prediction[0], 2)}%`} label="predicted share with dimension 0" tone="amber" />
          <DemoStat value={Number.isFinite(simZero) ? `${fmt(100 * simZero, 2)}%` : '—'} label="simulated share with dimension 0" tone="cyan" />
        </div>
        <DemoCallout tone="amber">
          The bars are the Poonen–Rains formula, Prob(dim = n) = ∏<sub>j≥0</sub>(1 + p<sup>−j</sup>)<sup>−1</sup> · ∏<sub>j≤n</sub>{' '}
          p/(p<sup>j</sup> − 1). Its probabilities add up to {fmt(full.total, 12)} and its mean dimension is {fmt(full.meanDim, 4)}, yet the mean{' '}
          <em>size</em> p<sup>dim</sup> is exactly p + 1 = {p + 1}: the rare large Selmer groups pull the average up.
        </DemoCallout>
        <Legend>
          <Key colour={INK.accent}>Poonen–Rains prediction</Key>
          <Key colour={INK.point}>kernels of random alternating matrices (simulated)</Key>
          <Key colour={INK.accent} dashed>
            mean size p + 1
          </Key>
        </Legend>
        <DemoNote>
          Each sample is a random alternating matrix over 𝔽<sub>p</sub> of size {MATRIX_SIZE} or {MATRIX_SIZE + 1} (a coin decides, so the dimension is even or odd
          equally often); its kernel dimension is found by Gaussian elimination. The simulation is seeded, so Reset repeats it. The model describes
          Selmer groups of curves in general; no curve is involved here.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ModelCanvas({
  p,
  prediction,
  counts,
  samples,
  history,
}: {
  p: number;
  prediction: number[];
  counts: number[];
  samples: number;
  history: number[];
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const top = makePlot(width, height, [-0.5, MAX_DIM + 0.5], [0, 0.65], { left: 44, right: 16, top: 26, bottom: height - 230 });
      label(ctx, `share of curves with dim Sel_${p} = n`, top.left, 12, INK.dim);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const v of [0, 0.2, 0.4, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(top.left, top.y(v));
        ctx.lineTo(top.left + top.width, top.y(v));
        ctx.stroke();
        label(ctx, `${Math.round(v * 100)}%`, top.left - 6, top.y(v), INK.dim, 'right', MONO);
      }
      const slot = top.width / (MAX_DIM + 1);
      for (let n = 0; n <= MAX_DIM; n++) {
        const cx = top.x(n);
        const bw = slot * 0.34;
        ctx.fillStyle = INK.accentSoft;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        const h = top.y(0) - top.y(prediction[n]);
        ctx.fillRect(cx - bw, top.y(prediction[n]), bw, h);
        ctx.strokeRect(cx - bw, top.y(prediction[n]), bw, h);
        if (samples > 0) {
          const share = counts[n] / samples;
          ctx.fillStyle = INK.point;
          ctx.globalAlpha = 0.8;
          ctx.fillRect(cx + 1, top.y(share), bw, top.y(0) - top.y(share));
          ctx.globalAlpha = 1;
        }
        label(ctx, String(n), cx, top.y(0) + 12, INK.text, 'center', MONO);
        if (prediction[n] > 0.004) label(ctx, `${(prediction[n] * 100).toFixed(1)}%`, cx - bw / 2, top.y(prediction[n]) - 9, INK.accent, 'center', MONO);
      }
      label(ctx, 'n', top.left + top.width - 4, top.y(0) + 12, INK.dim, 'right');

      // The running average size p^dim against the prediction p + 1.
      const yMax = (p + 1) * 2;
      const bottom = makePlot(width, height, [0, Math.max(1, history.length - 1)], [0, yMax], { left: 44, right: 16, top: 262, bottom: 26 });
      label(ctx, `running average of the size ${p}^dim`, bottom.left, bottom.top - 12, INK.dim);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(bottom.left, bottom.top, bottom.width, bottom.height);
      for (const v of [0, p + 1, yMax]) label(ctx, String(v), bottom.left - 6, bottom.y(v), INK.dim, 'right', MONO);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = INK.accent;
      ctx.beginPath();
      ctx.moveTo(bottom.left, bottom.y(p + 1));
      ctx.lineTo(bottom.left + bottom.width, bottom.y(p + 1));
      ctx.stroke();
      ctx.setLineDash([]);
      if (history.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bottom.left, bottom.top, bottom.width, bottom.height);
        ctx.clip();
        ctx.strokeStyle = INK.point;
        ctx.lineWidth = 2;
        ctx.beginPath();
        history.forEach((v, i) => {
          const px = bottom.x(i);
          const py = bottom.y(Math.min(yMax, v));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      } else if (samples === 0) {
        label(ctx, 'press Play to sample random matrices', bottom.left + bottom.width / 2, bottom.top + bottom.height / 2, INK.dim, 'center');
      }
      label(ctx, `p + 1 = ${p + 1}`, bottom.left + bottom.width - 4, bottom.y(p + 1) - 9, INK.accent, 'right', MONO);
    },
    [p, prediction, counts, samples, history.length],
  );
  return (
    <canvas
      ref={ref}
      className="h-[380px] w-full"
      aria-label="Bars of the Poonen–Rains probabilities for each Selmer dimension beside the simulated shares, and the running average size against p + 1"
    />
  );
}

// ---------------------------------------------------------------------------
// What is proved
// ---------------------------------------------------------------------------

const PUBLISHED = bhargavaShankarBounds();

function ProvedPanel() {
  const [n, setN] = useState(5);
  const row = PUBLISHED.selmer.find((s) => s.n === n) ?? PUBLISHED.selmer[0];
  const bound = rankBoundFromAverage(n, row.average);
  const bounds = PUBLISHED.selmer.map((s) => ({ n: s.n, bound: rankBoundFromAverage(s.n, s.average) }));

  return (
    <>
      <ProvedCanvas n={n} average={row.average} chordK={bound?.k ?? 0} bound={bound?.bound ?? NaN} />
      <DemoControls>
        <OptionGroup
          aria-label="Selmer group"
          options={PUBLISHED.selmer.map((s) => ({ value: s.n, label: `n = ${s.n}` }))}
          value={n}
          onValueChange={setN}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(row.average)} label={`average size of Sel_${n} (${row.who}); σ(${n}) = ${row.sigma}`} tone="cyan" />
          <DemoStat value={bound ? fmt(bound.bound, 3) : '—'} label={`average rank at most this, from Sel_${n} by the chord alone`} tone="emerald" />
          <DemoStat value={`≤ ${PUBLISHED.averageRankBound}`} label="average rank, published (from Sel_5, with a sharper argument)" tone="emerald" />
          <DemoStat value={`≥ ${fmt(100 * PUBLISHED.rankPartProportion, 2)}%`} label={`curves satisfying the rank part of the conjecture (${PUBLISHED.rankPartWho})`} tone="amber" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-4 font-normal">n</th>
                <th className="py-1 pr-4 font-normal">average size of Sel<sub>n</sub> (proved)</th>
                <th className="py-1 pr-4 font-normal">σ(n)</th>
                <th className="py-1 font-normal">chord bound on the average rank</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {PUBLISHED.selmer.map((s, i) => (
                <tr key={s.n} style={{ color: s.n === n ? INK.accent : undefined }}>
                  <td className="py-1 pr-4">{s.n}</td>
                  <td className="py-1 pr-4">{s.average}</td>
                  <td className="py-1 pr-4">{s.sigma}</td>
                  <td className="py-1">{bounds[i].bound ? fmt(bounds[i].bound!.bound, 3) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.point}>
            possible ranks: Sel<sub>n</sub> has at least n<sup>rank</sup> elements
          </Key>
          <Key colour={INK.generator}>the chord, and the bound it gives</Key>
          <Key colour={INK.accent} dashed>
            the proved average
          </Key>
        </Legend>
        <DemoNote>
          A curve of rank r has at least n<sup>r</sup> elements in Sel<sub>n</sub>, so the points (n<sup>r</sup>, r) mark the most rank a given size allows. They lie on a
          curve that bends down, so the chord through two neighbours lies above all of them, and averaging the chord bounds the average rank.
          The published bound uses more than this picture.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ProvedCanvas({ n, average, chordK, bound }: { n: number; average: number; chordK: number; bound: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      // Upper strip: the four proved averages against σ(n).
      const strip = makePlot(width, height, [1.5, 5.5], [0, 8], { left: 44, right: 16, top: 26, bottom: height - 150 });
      label(ctx, 'proved average size of Sel_n, and σ(n) (sum of the divisors of n)', strip.left, 12, INK.dim);
      ctx.strokeStyle = INK.grid;
      for (const v of [0, 4, 8]) {
        ctx.beginPath();
        ctx.moveTo(strip.left, strip.y(v));
        ctx.lineTo(strip.left + strip.width, strip.y(v));
        ctx.stroke();
        label(ctx, String(v), strip.left - 6, strip.y(v), INK.dim, 'right', MONO);
      }
      for (const s of PUBLISHED.selmer) {
        const cx = strip.x(s.n);
        const bw = Math.min(40, strip.width / 10);
        ctx.fillStyle = s.n === n ? INK.point : INK.pointSoft;
        ctx.fillRect(cx - bw / 2, strip.y(s.average), bw, strip.y(0) - strip.y(s.average));
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - bw / 2 - 5, strip.y(s.sigma));
        ctx.lineTo(cx + bw / 2 + 5, strip.y(s.sigma));
        ctx.stroke();
        label(ctx, `n = ${s.n}: ${s.average}`, cx, strip.y(0) + 12, s.n === n ? INK.text : INK.dim, 'center', MONO);
      }

      // Lower plot: (n^r, r) and the chord.
      const xMax = Math.max(average, n * n) * 1.15;
      const plot = makePlot(width, height, [0, xMax], [0, 3], { left: 44, right: 16, top: 170, bottom: 34 });
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      for (const r of [0, 1, 2, 3]) label(ctx, String(r), plot.left - 6, plot.y(r), INK.dim, 'right', MONO);
      label(ctx, 'rank', plot.left + 4, plot.top + 10, INK.dim);
      label(ctx, `size of Sel_${n}`, plot.left + plot.width - 4, plot.top + plot.height + 20, INK.dim, 'right');
      // The concave curve x ↦ log_n x, on which the points lie.
      ctx.strokeStyle = INK.pointSoft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const x = 1 + ((xMax - 1) * i) / 200;
        const y = Math.log(x) / Math.log(n);
        if (i === 0) ctx.moveTo(plot.x(x), plot.y(y));
        else ctx.lineTo(plot.x(x), plot.y(Math.min(3, y)));
      }
      ctx.stroke();
      // The chord through (n^k, k) and (n^(k+1), k + 1), extended across.
      const x0 = Math.pow(n, chordK);
      const x1 = Math.pow(n, chordK + 1);
      const a = 1 / (x1 - x0);
      const b = chordK - a * x0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.strokeStyle = INK.generator;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.y(b));
      ctx.lineTo(plot.x(xMax), plot.y(a * xMax + b));
      ctx.stroke();
      ctx.restore();
      for (let r = 0; r <= 3; r++) {
        const x = Math.pow(n, r);
        if (x > xMax) break;
        ctx.fillStyle = INK.point;
        ctx.beginPath();
        ctx.arc(plot.x(x), plot.y(r), 4.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, `${n}${['⁰', '¹', '²', '³'][r]}`, plot.x(x) + 6, plot.y(r) + 10, INK.point, 'left', MONO);
      }
      // The average and the bound read off the chord.
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(average), plot.y(0));
      ctx.lineTo(plot.x(average), plot.y(Number.isFinite(bound) ? bound : 0));
      ctx.stroke();
      if (Number.isFinite(bound)) {
        ctx.strokeStyle = INK.generator;
        ctx.beginPath();
        ctx.moveTo(plot.x(average), plot.y(bound));
        ctx.lineTo(plot.left, plot.y(bound));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      label(ctx, `average ${average}`, plot.x(average) + 4, plot.y(0) - 10, INK.accent, 'left', MONO);
      if (Number.isFinite(bound)) label(ctx, `average rank ≤ ${bound.toFixed(3)}`, plot.left + 8, plot.y(bound) - 10, INK.generator, 'left', MONO);
    },
    [n, average, chordK, bound],
  );
  return (
    <canvas
      ref={ref}
      className="h-[400px] w-full"
      aria-label="Bars of the proved average Selmer sizes for n from 2 to 5 against the sum of divisors of n, and the chord argument that turns an average size into a bound on the average rank"
    />
  );
}
