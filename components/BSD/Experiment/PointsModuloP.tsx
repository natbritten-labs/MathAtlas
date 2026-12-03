'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { torsionPoints } from '@/lib/bsd/torsion';
import { primesUpTo } from '@/lib/langlands/arith';
import {
  pointCount,
  reducedSubgroup,
  runningProduct,
  solutionsModP,
  surplusHistogram,
  type ProductRun,
  type SurplusHistogram,
} from '@/lib/bsd/experiment';
import { INK, MONO, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt, signed } from './shared';

/**
 * Points modulo p, for two curves side by side: the p × p grid with the solutions of each
 * equation modulo p, the rational points reduced onto them, the count against p + 1, and a strip
 * of the surplus N_p − (p + 1) for every prime so far. Below, the distribution of a_p/2√p.
 */

const CHOICES = ['11a3', '37a1', '389a1', '5077a1', '234446a1'] as const;
type Choice = (typeof CHOICES)[number];

const PRIMES = primesUpTo(199).filter((p) => p >= 5);
const STRIP_PRIMES = primesUpTo(199);
const HISTOGRAM_LIMIT = 10000;
const STEP_SECONDS = 0.45;
const BINS = 10;
const HIST_COLOURS = [INK.point, INK.sum];

export function PointsModuloP() {
  const [labels, setLabels] = useState<[Choice, Choice]>(['11a3', '5077a1']);
  const [index, setIndex] = useState(PRIMES.indexOf(97));
  const [running, setRunning] = useState(false);
  const [range, setRange] = useState<'p' | 'all'>('p');
  const clock = useRef(0);
  const indexRef = useRef(index);
  indexRef.current = index;
  const p = PRIMES[index];

  // Counts up to 10,000 for both curves (baby-step giant-step: a few milliseconds each).
  const runs = useMemo(() => labels.map((l) => runningProduct(getEntry(l).curve, HISTOGRAM_LIMIT)), [labels]);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (indexRef.current >= PRIMES.length - 1) setRunning(false);
    else setIndex(indexRef.current + 1);
  }, running);

  const histograms = runs.map((run) => surplusHistogram(run, range === 'p' ? p : HISTOGRAM_LIMIT, BINS));

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border lg:grid-cols-2">
        {labels.map((l, side) => (
          <CurvePanel
            key={side}
            side={side}
            id={l}
            p={p}
            run={runs[side]}
            onChoose={(next) => setLabels((cur) => (side === 0 ? [next, cur[1]] : [cur[0], next]))}
          />
        ))}
      </div>
      <DemoControls>
        <LabeledSlider
          label="The prime p"
          value={index}
          displayValue={`p = ${p}`}
          min={0}
          max={PRIMES.length - 1}
          onValueChange={(v) => {
            setRunning(false);
            setIndex(Math.round(v));
          }}
          tone="teal"
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && index >= PRIMES.length - 1) setIndex(0);
            setRunning(!running);
          }}
          onStep={() => setIndex((i) => Math.min(PRIMES.length - 1, i + 1))}
          onReset={() => {
            setRunning(false);
            setIndex(0);
          }}
          resetLabel="Back to p = 5"
        />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Distribution of a<sub>p</sub>/2√p (Hasse: always between −1 and 1)
            </span>
            <OptionGroup
              aria-label="Primes in the distribution"
              options={[
                { value: 'p', label: `primes up to ${p}` },
                { value: 'all', label: 'all primes up to 10,000' },
              ]}
              value={range}
              onValueChange={setRange}
            />
          </div>
          <HistogramCanvas histograms={histograms} labels={labels} />
          <Legend>
            {labels.map((l, i) => (
              <Key key={i} colour={HIST_COLOURS[i]}>
                {l}: mean surplus {fmt(histograms[i]?.meanSurplus, 3)} over {histograms[i]?.total ?? 0} primes
              </Key>
            ))}
          </Legend>
        </div>
        <DemoCallout tone="teal">
          {(() => {
            const [a, b] = histograms;
            if (!a || !b) return 'Not enough good primes yet.';
            const more = a.meanSurplus > b.meanSurplus ? 0 : 1;
            return `Up to ${range === 'p' ? p : '10,000'}, ${labels[more]} (rank ${getEntry(labels[more]).rank}) averages more points than p + 1: its mean surplus (N_p − p − 1)/√p is ${fmt((more ? b : a).meanSurplus, 3)}, against ${fmt((more ? a : b).meanSurplus, 3)} for ${labels[1 - more]} (rank ${getEntry(labels[1 - more]).rank}). The lean is small, prime by prime, and it adds up.`;
          })()}
        </DemoCallout>
        <DemoNote>
          Teal dots are the solutions of the equation modulo p; emerald rings mark the ones that rational points of the curve land on
          (generators, torsion and all their sums, reduced modulo p). In each strip a bar points up when N<sub>p</sub> is more than p + 1 and is
          scaled by 2√p, the most Hasse allows. At a bad prime (lime) the curve is singular modulo p: its count is shown but left out of
          the strip and the means. Counts above 500 use baby-step giant-step, checked against direct counting in the tests.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// One curve
// ---------------------------------------------------------------------------

function CurvePanel({
  side,
  id,
  p,
  run,
  onChoose,
}: {
  side: number;
  id: Choice;
  p: number;
  run: ProductRun;
  onChoose: (c: Choice) => void;
}) {
  const entry = getEntry(id);
  const E = entry.curve;
  const torsion = useMemo(() => torsionPoints(E).map((t) => t.point), [E]);
  const bad = run.bad.includes(p);
  const view = useMemo(() => {
    const solutions = solutionsModP(E, p);
    const N = pointCount(E, p);
    const reduced = bad ? [] : reducedSubgroup(E, [...entry.generators, ...torsion], p);
    return { solutions, N, reduced };
  }, [E, p, bad, entry.generators, torsion]);
  const { N, reduced } = view;
  const a = p + 1 - N;
  const hist = surplusHistogram(run, p);

  return (
    <div className="space-y-3 bg-card p-4">
      <OptionGroup
        aria-label={side === 0 ? 'First curve' : 'Second curve'}
        options={CHOICES.map((c) => ({ value: c, label: `${c} (rank ${getEntry(c).rank})` }))}
        value={id}
        onValueChange={onChoose}
      />
      <div className="text-sm font-semibold text-foreground">{entry.equation}</div>
      <GridCanvas id={id} p={p} view={view} bad={bad} />
      <StripCanvas run={run} p={p} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={N} label="N_p: solutions + O" tone="teal" />
        <DemoStat value={p + 1} label="p + 1, the expected count" />
        <DemoStat value={signed(-a)} label={bad ? 'N_p − p − 1 (bad prime)' : 'surplus N_p − p − 1 = −a_p'} tone={a < 0 ? 'teal' : undefined} />
        <DemoStat value={fmt(hist?.meanSurplus, 3)} label={`mean of −a_p/√p, ${hist?.total ?? 0} good primes ≤ ${p}`} tone="teal" />
      </div>
      {!bad && (
        <p className="text-xs text-muted-foreground">
          The rational points reduce onto {reduced.length} of the {N} points modulo {p}
          {reduced.length === N ? ', all of them' : ''}.
        </p>
      )}
      {bad && (
        <p className="text-xs" style={{ color: INK.tamagawa }}>
          {p} divides the discriminant: the curve is singular modulo {p}, a bad prime, skipped in the product.
        </p>
      )}
    </div>
  );
}

function GridCanvas({
  id,
  p,
  view,
  bad,
}: {
  id: Choice;
  p: number;
  view: { solutions: { x: number; y: number }[]; N: number; reduced: ({ x: number; y: number } | null)[] };
  bad: boolean;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const gaugeH = 46;
      const side = Math.max(60, Math.min(width - 44, height - gaugeH - 22));
      const left = Math.max(30, (width - side) / 2 + 8);
      const top = 8;
      const cell = side / p;
      // Frame and, when cells are large enough, grid lines.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, side, side);
      if (cell >= 5) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        for (let i = 1; i < p; i++) {
          ctx.moveTo(left + i * cell, top);
          ctx.lineTo(left + i * cell, top + side);
          ctx.moveTo(left, top + i * cell);
          ctx.lineTo(left + side, top + i * cell);
        }
        ctx.stroke();
      }
      const cx = (x: number) => left + (x + 0.5) * cell;
      const cy = (y: number) => top + side - (y + 0.5) * cell;
      const r = Math.max(1.3, Math.min(5, cell * 0.38));
      ctx.fillStyle = bad ? INK.tamagawa : INK.modp;
      for (const s of view.solutions) {
        ctx.beginPath();
        ctx.arc(cx(s.x), cy(s.y), r, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.strokeStyle = INK.generator;
      ctx.lineWidth = 1.5;
      for (const s of view.reduced) {
        if (s === null) continue;
        ctx.beginPath();
        ctx.arc(cx(s.x), cy(s.y), r + 2.2, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, '0', left - 6, top + side - 4, INK.dim, 'right');
      label(ctx, String(p - 1), left - 6, top + 6, INK.dim, 'right');
      label(ctx, 'y', left - 14, top + side / 2, INK.dim, 'right');
      label(ctx, String(p - 1), left + side, top + side + 10, INK.dim, 'right');
      label(ctx, 'x mod p', left + side / 2, top + side + 10, INK.dim, 'center');
      // The count on a ruler: Hasse's interval p + 1 ± 2√p, with p + 1 and N_p marked.
      const g = top + side + 32;
      const lo = p + 1 - 2 * Math.sqrt(p);
      const hi = p + 1 + 2 * Math.sqrt(p);
      const gx = (v: number) => left + ((v - lo) / (hi - lo)) * side;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx(lo), g);
      ctx.lineTo(gx(hi), g);
      ctx.stroke();
      ctx.strokeStyle = INK.measured;
      ctx.beginPath();
      ctx.moveTo(gx(p + 1), g - 7);
      ctx.lineTo(gx(p + 1), g + 7);
      ctx.stroke();
      const nx = gx(Math.min(hi, Math.max(lo, view.N)));
      ctx.fillStyle = bad ? INK.tamagawa : INK.modp;
      ctx.beginPath();
      ctx.arc(nx, g, 5, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, `N_p = ${view.N}`, nx, g - 12, bad ? INK.tamagawa : INK.modp, 'center', MONO);
      label(ctx, 'p + 1', gx(p + 1), g + 13, INK.measured, 'center');
      label(ctx, '−2√p', gx(lo), g + 13, INK.dim, 'left');
      label(ctx, '+2√p', gx(hi), g + 13, INK.dim, 'right');
    },
    [id, p, view, bad],
  );
  return (
    <canvas
      ref={ref}
      className="h-[360px] w-full rounded-lg"
      aria-label={`The ${p} by ${p} grid of residues modulo ${p}, with the ${view.solutions.length} solutions of the equation of ${id} as dots, and the count ${view.N} placed in the Hasse interval around ${p + 1}.`}
    />
  );
}

function StripCanvas({ run, p }: { run: ProductRun; p: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 8;
      const right = width - 8;
      const mid = height / 2 + 4;
      const amp = height / 2 - 12;
      const n = STRIP_PRIMES.length;
      const step = (right - left) / n;
      const barW = Math.max(1, step * 0.7);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, mid);
      ctx.lineTo(right, mid);
      ctx.stroke();
      let j = 0;
      STRIP_PRIMES.forEach((q, i) => {
        if (q > p) return;
        const x = left + i * step + (step - barW) / 2;
        while (j < run.primes.length && run.primes[j] < q) j++;
        if (run.primes[j] !== q) {
          ctx.fillStyle = INK.tamagawa;
          ctx.fillRect(x, mid - 2, barW, 4);
          return;
        }
        const v = -run.traces[j] / (2 * Math.sqrt(q));
        ctx.fillStyle = q === p ? INK.accent : v >= 0 ? INK.modp : INK.muted;
        const h = v * amp;
        ctx.fillRect(x, h >= 0 ? mid - h : mid, barW, Math.max(1, Math.abs(h)));
      });
      label(ctx, 'more than p + 1', left, 8, INK.modp);
      label(ctx, 'fewer', left, height - 6, INK.muted);
      label(ctx, `primes 2 … ${p}`, right, 8, INK.dim, 'right');
    },
    [run, p],
  );
  return (
    <canvas
      ref={ref}
      className="h-[84px] w-full rounded-lg"
      aria-label={`Bars of the surplus of points for every prime up to ${p}: up means more points than p + 1.`}
    />
  );
}

function HistogramCanvas({ histograms, labels }: { histograms: (SurplusHistogram | null)[]; labels: readonly string[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 34;
      const right = width - 10;
      const top = 12;
      const bottom = height - 34;
      const w = right - left;
      const h = bottom - top;
      const peak = Math.max(1e-9, ...histograms.flatMap((hg) => (hg ? hg.counts.map((c) => c / hg.total) : [0])));
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, bottom);
      ctx.lineTo(right, bottom);
      ctx.moveTo(left + w / 2, top);
      ctx.lineTo(left + w / 2, bottom);
      ctx.stroke();
      const binW = w / BINS;
      histograms.forEach((hg, k) => {
        if (!hg) return;
        ctx.fillStyle = HIST_COLOURS[k];
        ctx.globalAlpha = 0.75;
        hg.counts.forEach((c, i) => {
          const bh = (c / hg.total / peak) * h;
          const x = left + i * binW + (k === 0 ? 2 : binW / 2);
          ctx.fillRect(x, bottom - bh, binW / 2 - 2, bh);
        });
        ctx.globalAlpha = 1;
        // The mean of a_p/2√p, marked on the axis.
        const mx = left + ((hg.meanNormalisedTrace + 1) / 2) * w;
        ctx.strokeStyle = HIST_COLOURS[k];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, top);
        ctx.lineTo(mx, bottom);
        ctx.stroke();
        label(ctx, `mean ${labels[k]}`, mx + (k === 0 ? -4 : 4), top + 4 + 14 * k, HIST_COLOURS[k], k === 0 ? 'right' : 'left');
      });
      label(ctx, '−1', left, bottom + 11, INK.dim, 'center');
      label(ctx, '0', left + w / 2, bottom + 11, INK.dim, 'center');
      label(ctx, '1', right, bottom + 11, INK.dim, 'center');
      label(ctx, 'a_p/2√p: left of 0 means more points than p + 1', left + w / 2, height - 7, INK.dim, 'center');
    },
    [histograms, labels],
  );
  return (
    <canvas
      ref={ref}
      className="h-[170px] w-full rounded-lg"
      aria-label="Two histograms of a sub p over 2 root p, one per curve, with their means marked."
    />
  );
}
