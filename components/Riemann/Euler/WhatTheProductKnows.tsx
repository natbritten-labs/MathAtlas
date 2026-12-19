'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { integrate, makeRng, type Rng } from '@/lib/rh/numerics';
import { EULER_GAMMA, li, mobius } from '@/lib/rh/primes';
import { zetaReal } from '@/lib/rh/zeta';
import {
  MEISSEL_MERTENS,
  advancePrimeScan,
  coprimeFraction,
  coprimePairCount,
  eulerFactorProduct,
  gcd,
  independenceDensity,
  makePrimeScan,
  powerFreeCount,
  sampleCoprimeTuples,
  type MertensSample,
} from '@/lib/rh/dirichlet';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, Progress, grouped } from './shared';

/**
 * Three things the Euler product implies, each computed here: the sum of the
 * reciprocals of the primes diverges, but only like ln ln x (Mertens); k random
 * whole numbers share no factor with probability 1/ζ(k); and the picture of
 * each prime as an independent coin, which gives that density correctly and
 * the density of the primes themselves wrongly, by the factor 2e^(−γ).
 */

type Tab = 'rare' | 'coprime' | 'coins';

const TABS: { value: Tab; label: string }[] = [
  { value: 'rare', label: 'Primes are not rare' },
  { value: 'coprime', label: 'Sharing no factor' },
  { value: 'coins', label: 'Independent coins?' },
];

const SCAN_LIMIT = 10_000_000;
const SAMPLE_RANGE = 1_000_000;
const SAMPLE_CAP = 2_000_000;
const SAMPLE_FIRST = 10_000;
const POWER_FREE_LIMIT = 1_000_000;
const MU_LIMIT = 100_000;
const TWO_E_MINUS_GAMMA = 2 * Math.exp(-EULER_GAMMA);
/** Windows of this many samples (a quarter of a decade) for counting primes near x. */
const WINDOW = 3;

interface DensityPoint {
  x: number;
  from: number;
  actual: number;
  theorem: number;
  heuristic: number;
}

function freshSample(k: number, seed: number): { rng: Rng; hits: number; total: number } {
  const rng = makeRng(1000 * seed + k);
  return { rng, hits: sampleCoprimeTuples(rng, k, SAMPLE_RANGE, SAMPLE_FIRST), total: SAMPLE_FIRST };
}

export function WhatTheProductKnows() {
  const [tab, setTab] = useState<Tab>('rare');

  // ---- One sieve to 10⁷, in slices, shared by the first and third tabs ----
  const [scan] = useState(() => makePrimeScan(SCAN_LIMIT));
  const [scanning, setScanning] = useState(true);
  const [scanTick, setScanTick] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const started = useRef<number | null>(null);
  useChunkedLoop(
    (budgetMs) => {
      if (started.current === null) started.current = performance.now();
      const more = advancePrimeScan(scan, budgetMs);
      setScanTick((t) => t + 1);
      if (!more) setElapsed(performance.now() - started.current);
      return more;
    },
    scanning,
    { budgetMs: 8, onDone: () => setScanning(false) }
  );
  const samples: MertensSample[] = scan.samples;
  const count = samples.length;
  const [pick, setPick] = useState<number | null>(null);
  const picked = count ? samples[Math.min(pick ?? count - 1, count - 1)] : null;

  const sumRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 7], [0.8, 3.2], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [1, 1.5, 2, 2.5, 3], { xLabel: 'x', fmtX: (v) => `10^${v}` });
      const smooth: [number, number][] = [];
      for (let e = 1; e <= 7.001; e += 0.05) smooth.push([e, Math.log(e * Math.LN10) + MEISSEL_MERTENS]);
      drawCurve(ctx, plot, smooth, INK.smooth, 4);
      drawCurve(ctx, plot, samples.filter((p) => p.x >= 10).map((p) => [Math.log10(p.x), p.reciprocalSum]), INK.prime, 1.5);
      if (picked && picked.x >= 10) disc(ctx, plot.x(Math.log10(picked.x)), plot.y(picked.reciprocalSum), 4, INK.prime);
      label(ctx, 'sum of 1/p over primes p ≤ x', plot.left, 12, INK.text);
    },
    [scanTick, picked, tab]
  );

  const productRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 7], [0, 0.26], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [0, 0.05, 0.1, 0.15, 0.2, 0.25], { xLabel: 'x', fmtX: (v) => `10^${v}` });
      const smooth: [number, number][] = [];
      for (let e = 1; e <= 7.001; e += 0.05) smooth.push([e, Math.exp(-EULER_GAMMA) / (e * Math.LN10)]);
      drawCurve(ctx, plot, smooth, INK.smooth, 4);
      drawCurve(ctx, plot, samples.filter((p) => p.x >= 10).map((p) => [Math.log10(p.x), p.product]), INK.prime, 1.5);
      if (picked && picked.x >= 10) disc(ctx, plot.x(Math.log10(picked.x)), plot.y(picked.product), 4, INK.prime);
      label(ctx, 'product of (1 − 1/p) over primes p ≤ x', plot.left, 12, INK.text);
    },
    [scanTick, picked, tab]
  );

  // ---- Sharing no factor ------------------------------------------------
  const mu = useMemo(() => mobius(MU_LIMIT), []);
  const [box, setBox] = useState(60);
  const [k, setK] = useState(2);
  const [point, setPoint] = useState<[number, number]>([42, 28]);
  const [seed, setSeed] = useState(1);
  const sampleRef = useRef<{ key: string; rng: Rng; hits: number; total: number } | null>(null);
  const [sample, setSample] = useState(() => {
    const first = freshSample(2, 1);
    return { key: '2/1', hits: first.hits, total: first.total };
  });
  const [sampling, setSampling] = useState(false);

  const restartSample = (nextK: number, nextSeed: number) => {
    const first = freshSample(nextK, nextSeed);
    sampleRef.current = { key: `${nextK}/${nextSeed}`, ...first };
    setSample({ key: `${nextK}/${nextSeed}`, hits: first.hits, total: first.total });
    setSampling(false);
  };

  useChunkedLoop(
    () => {
      let state = sampleRef.current;
      if (!state || state.key !== `${k}/${seed}`) {
        state = { key: `${k}/${seed}`, ...freshSample(k, seed) };
        sampleRef.current = state;
      }
      const batch = Math.min(5000, SAMPLE_CAP - state.total);
      state.hits += sampleCoprimeTuples(state.rng, k, SAMPLE_RANGE, batch);
      state.total += batch;
      setSample({ key: state.key, hits: state.hits, total: state.total });
      return state.total < SAMPLE_CAP;
    },
    sampling && tab === 'coprime',
    { budgetMs: 8, onDone: () => setSampling(false) }
  );

  const limit = 1 / zetaReal(k);
  const estimate = sample.hits / sample.total;
  const standardError = Math.sqrt((limit * (1 - limit)) / sample.total);
  const exactInBox = useMemo(() => coprimeFraction(box, k, mu), [box, k, mu]);
  const pairsInBox = useMemo(() => coprimePairCount(box, mu), [box, mu]);
  const powerFree = useMemo(() => powerFreeCount(POWER_FREE_LIMIT, k, mu), [k, mu]);
  const [pa, pb] = [Math.min(point[0], box), Math.min(point[1], box)];
  const g = gcd(pa, pb);

  const geometry = (width: number, height: number) => {
    const side = Math.min(width, height) - 24;
    const cell = side / (box + 0.5);
    return { left: (width - side) / 2, bottom: (height + side) / 2, cell };
  };

  const latticeRef = useCanvas(
    (ctx, width, height) => {
      const { left, bottom, cell } = geometry(width, height);
      const r = Math.max(0.6, Math.min(4, cell * 0.36));
      for (let a = 1; a <= box; a++) {
        for (let b = 1; b <= box; b++) {
          const visible = gcd(a, b) === 1;
          ctx.fillStyle = visible ? INK.prime : 'rgba(148, 163, 184, 0.22)';
          if (cell < 3) ctx.fillRect(left + a * cell - r, bottom - b * cell - r, 2 * r, 2 * r);
          else {
            ctx.beginPath();
            ctx.arc(left + a * cell, bottom - b * cell, visible ? r : r * 0.7, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }
      // The line of sight from the origin to the chosen point.
      const px = left + pa * cell;
      const py = bottom - pb * cell;
      ctx.strokeStyle = g === 1 ? INK.computed : INK.error;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(left, bottom);
      ctx.lineTo(px, py);
      ctx.stroke();
      disc(ctx, left, bottom, 4, INK.text);
      if (g > 1) disc(ctx, left + (pa / g) * cell, bottom - (pb / g) * cell, Math.max(4, r + 2), INK.computed);
      disc(ctx, px, py, Math.max(4, r + 2), g === 1 ? INK.computed : INK.error);
      label(ctx, `(${pa}, ${pb})`, px + (px > width - 90 ? -10 : 10), py - 10, INK.text, px > width - 90 ? 'right' : 'left');
      label(ctx, 'origin', left + 8, bottom + 8, INK.dim);
    },
    [box, pa, pb, tab]
  );

  const choosePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [x, y] = pointerPos(e);
    const { left, bottom, cell } = geometry(canvas.clientWidth, canvas.clientHeight);
    const clamp = (v: number) => Math.max(1, Math.min(box, Math.round(v)));
    setPoint([clamp((x - left) / cell), clamp((bottom - y) / cell)]);
  };

  // ---- Independent coins ------------------------------------------------
  const done = !scanning && count > 0;
  const density = useMemo<DensityPoint[]>(() => {
    const out: DensityPoint[] = [];
    if (!done) return out;
    for (let i = WINDOW; i < count; i++) {
      const a = samples[i - WINDOW];
      const b = samples[i];
      if (a.x < 100) continue;
      out.push({
        x: b.x,
        from: a.x,
        actual: b.primeCount - a.primeCount,
        theorem: li(b.x) - li(a.x),
        heuristic: integrate((x) => independenceDensity(x, scan.basePrimes), a.x, b.x, 96),
      });
    }
    return out;
  }, [count, done, samples, scan]);
  const [densityPick, setDensityPick] = useState<number | null>(null);
  const near = density.length ? density[Math.min(densityPick ?? density.length - 1, density.length - 1)] : null;
  const coinProduct = useMemo(() => eulerFactorProduct(2, scan.basePrimes), [scan]);

  const coinsRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, 7], [0.85, 1.3], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7], niceTicks(0.9, 1.3, 4), { xLabel: 'x', fmtX: (v) => `10^${v}`, fmtY: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, [[2, 1], [7, 1]], INK.prime, 1.5);
      drawCurve(ctx, plot, [[2, TWO_E_MINUS_GAMMA], [7, TWO_E_MINUS_GAMMA]], INK.open, 1.5, [5, 4]);
      drawCurve(ctx, plot, density.map((p) => [Math.log10(p.x), p.theorem / p.actual]), INK.smooth, 2);
      drawCurve(ctx, plot, density.map((p) => [Math.log10(p.x), p.heuristic / p.actual]), INK.error, 2);
      if (near) {
        const x = plot.x(Math.log10(near.x));
        disc(ctx, x, plot.y(near.theorem / near.actual), 4, INK.smooth);
        disc(ctx, x, plot.y(near.heuristic / near.actual), 4, INK.error);
      }
      label(ctx, 'predicted number of primes near x ÷ the number counted', plot.left, 12, INK.text);
      label(ctx, `2e^(−γ) = ${fixed(TWO_E_MINUS_GAMMA, 4)}`, plot.left + plot.width - 6, plot.y(TWO_E_MINUS_GAMMA) - 10, INK.open, 'right');
      label(ctx, 'exactly right', plot.left + plot.width - 6, plot.y(1) + 11, INK.prime, 'right');
    },
    [density, near, tab]
  );

  const extrapolate = (exponent: number) => Math.log(exponent * Math.LN10) + MEISSEL_MERTENS;

  return (
    <DemoFrame>
      <div className="border-b p-4">
        <OptionGroup options={TABS} value={tab} onValueChange={setTab} aria-label="Which consequence of the Euler product" />
      </div>

      {tab === 'rare' && (
        <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
          <canvas
            ref={sumRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="The sum of the reciprocals of the primes up to x, climbing very slowly along the curve ln ln x plus the Meissel–Mertens constant"
          />
          <canvas
            ref={productRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="The product of one minus one over p for primes up to x, falling along the curve e to the minus gamma over ln x"
          />
        </div>
      )}

      {tab === 'coprime' && (
        <div style={{ background: INK.background }}>
          <canvas
            ref={latticeRef}
            onPointerDown={choosePoint}
            onPointerMove={choosePoint}
            className="h-[340px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
            role="img"
            aria-label={`Lattice points up to ${box} by ${box}. The ${grouped(pairsInBox)} points whose coordinates share no factor are bright: they are the ones visible from the origin.`}
          />
        </div>
      )}

      {tab === 'coins' && (
        <div style={{ background: INK.background }}>
          <canvas
            ref={coinsRef}
            className="h-[280px] w-full"
            role="img"
            aria-label="Two predictions for the number of primes near x, each divided by the true count: the prime number theorem stays at 1, the independent-coins heuristic stays near 1.12"
          />
        </div>
      )}

      <DemoControls>
        {tab !== 'coprime' && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>
              {scanning
                ? `Sieving: ${grouped(scan.reached)} of ${grouped(SCAN_LIMIT)}`
                : `Sieved every number to ${grouped(SCAN_LIMIT)} in ${fixed(elapsed / 1000, 2)} s: ${grouped(scan.primeCount)} primes`}
            </span>
            {scanning && <Progress fraction={scan.reached / SCAN_LIMIT} name="Sieve progress" />}
          </div>
        )}

        {tab === 'rare' && (
          <>
            <LabeledSlider
              label="Read the totals at x"
              value={Math.max(0, Math.min(pick ?? count - 1, count - 1))}
              displayValue={picked ? `x = ${grouped(picked.x)}` : '—'}
              min={0}
              max={Math.max(1, count - 1)}
              onValueChange={setPick}
              disabled={count < 2}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={picked ? fixed(picked.reciprocalSum, 6) : '—'} label="∑ 1/p over primes p ≤ x, added up here" tone="amber" />
              <DemoStat value={picked ? fixed(Math.log(Math.log(picked.x)) + MEISSEL_MERTENS, 6) : '—'} label="ln ln x + M, with M = 0.2614972128…" tone="cyan" />
              <DemoStat
                value={picked ? sig(picked.reciprocalSum - Math.log(Math.log(picked.x)) - MEISSEL_MERTENS, 2) : '—'}
                label="difference (Mertens’ second theorem says it tends to 0)"
              />
              <DemoStat
                value={picked ? fixed((picked.product * Math.log(picked.x)) / Math.exp(-EULER_GAMMA), 5) : '—'}
                label="∏(1 − 1/p) ÷ (e^(−γ)/ln x): the third theorem says it tends to 1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={picked ? grouped(picked.primeCount) : '—'} label="primes up to x" tone="amber" />
              <DemoStat
                value={picked ? fixed(picked.logSum - Math.log(picked.x), 4) : '—'}
                label="∑ (ln p)/p − ln x: the first theorem says it stays bounded"
              />
              <DemoStat value={fixed(extrapolate(18), 2)} label="ln ln x + M at x = 10^18" tone="cyan" />
              <DemoStat value={fixed(extrapolate(100), 2)} label="ln ln x + M at x = 10^100" tone="cyan" />
            </div>
            <Legend>
              <Key colour={INK.prime}>counted from the sieve</Key>
              <Key colour={INK.smooth}>Mertens’ formulas</Key>
            </Legend>
            <DemoCallout>
              The sum over all whole numbers 1 + ½ + ⅓ + … diverges, so the product over primes cannot have finitely
              many factors: there are infinitely many primes. Taking logarithms shows more, that ∑ 1/p itself grows
              without limit. But look how slowly. {grouped(scan.primeCount)} primes have brought it to{' '}
              {fixed(scan.reciprocalSum, 3)}, and by Mertens’ formula the primes below 10<sup>18</sup> would bring it
              only to about {fixed(extrapolate(18), 2)}. A sum that diverges like ln ln x is infinite in principle
              and never large in practice.
            </DemoCallout>
          </>
        )}

        {tab === 'coprime' && (
          <>
            <LabeledSlider
              label="Size of the box, N"
              value={box}
              displayValue={`${box} × ${box}`}
              min={10}
              max={240}
              step={2}
              onValueChange={setBox}
            />
            <LabeledSlider
              label="How many numbers at once, k (the picture shows pairs)"
              value={k}
              displayValue={`k = ${k}`}
              min={2}
              max={6}
              onValueChange={(v) => {
                setK(v);
                restartSample(v, seed);
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={() => setSampling((v) => !v)} disabled={sample.total >= SAMPLE_CAP}>
                {sampling ? 'Pause sampling' : 'Keep sampling'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setSeed(seed + 1);
                  restartSample(k, seed + 1);
                }}
              >
                New sample
              </ActionButton>
              <Legend>
                <Key colour={INK.prime}>no common factor: visible from the origin</Key>
                <Key colour="rgba(148, 163, 184, 0.5)">hidden behind a nearer point</Key>
              </Legend>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat
                value={fixed(exactInBox, 5)}
                label={
                  k === 2
                    ? `exact: ${grouped(pairsInBox)} of the ${grouped(box * box)} pairs in the box`
                    : `exact: share of the ${k}-tuples from 1 … ${box} with no common factor`
                }
                tone="amber"
              />
              <DemoStat
                value={`${fixed(estimate, 4)} ± ${fixed(standardError, 4)}`}
                label={`sample: ${grouped(sample.total)} random ${k}-tuples up to ${grouped(SAMPLE_RANGE)} (seed ${seed})`}
                tone="emerald"
              />
              <DemoStat value={fixed(limit, 5)} label={k === 2 ? '1/ζ(2) = 6/π²' : `1/ζ(${k})`} tone="cyan" />
              <DemoStat
                value={fixed(powerFree / POWER_FREE_LIMIT, 5)}
                label={
                  k === 2
                    ? `squarefree numbers up to ${grouped(POWER_FREE_LIMIT)}: ${grouped(powerFree)}`
                    : `share of numbers up to ${grouped(POWER_FREE_LIMIT)} divisible by no ${k}th power above 1`
                }
                tone="amber"
              />
            </div>
            <DemoCallout tone={g === 1 ? 'emerald' : 'rose'}>
              {g === 1 ? (
                <>
                  ({pa}, {pb}) share no factor, so nothing stands between that point and the origin.
                </>
              ) : (
                <>
                  ({pa}, {pb}) share the factor {g}, so the point ({pa / g}, {pb / g}) lies on the same line of sight
                  and hides it.
                </>
              )}{' '}
              A prime p divides all of k random numbers with probability p<sup>−k</sup>. Multiply the chances of
              escaping each prime and the Euler product appears: ∏(1 − p<sup>−k</sup>) = 1/ζ(k).
            </DemoCallout>
          </>
        )}

        {tab === 'coins' && (
          <>
            <LabeledSlider
              label="Read the counts near x"
              value={Math.min(densityPick ?? density.length - 1, Math.max(0, density.length - 1))}
              displayValue={near ? `${grouped(near.from)} < n ≤ ${grouped(near.x)}` : '—'}
              min={0}
              max={Math.max(1, density.length - 1)}
              onValueChange={setDensityPick}
              disabled={density.length < 2}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={near ? grouped(near.actual) : '—'} label="primes in that range, counted" tone="amber" />
              <DemoStat value={near ? grouped(near.theorem) : '—'} label="predicted by density 1/ln n" tone="cyan" />
              <DemoStat value={near ? grouped(near.heuristic) : '—'} label="predicted by independent coins up to √n" alarming />
              <DemoStat
                value={near ? fixed(near.heuristic / near.actual, 4) : '—'}
                label={`coins ÷ counted; 2e^(−γ) = ${fixed(TWO_E_MINUS_GAMMA, 4)}`}
                alarming
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={fixed(coinProduct, 6)} label={`coins for coprime pairs: ∏(1 − 1/p²) over the ${scan.basePrimes.length} primes up to ${grouped(scan.basePrimes[scan.basePrimes.length - 1])}`} tone="emerald" />
              <DemoStat value={fixed(6 / (Math.PI * Math.PI), 6)} label="the true density of coprime pairs, 6/π²" tone="cyan" />
            </div>
            <Legend>
              <Key colour={INK.error}>independent coins</Key>
              <Key colour={INK.smooth}>prime number theorem</Key>
              <Key colour={INK.open} dashed>
                2e<sup>−γ</sup>
              </Key>
            </Legend>
            <DemoCallout tone="rose">
              Pretend that a number is divisible by p with probability 1/p, independently for each prime. For
              coprime pairs the pretence gives the true answer. For primes it does not: a number near x is prime when
              no prime up to √x divides it, the coins give that a chance of ∏(1 − 1/p) ≈ 2e<sup>−γ</sup>/ln x by
              Mertens’ third theorem, and the truth is 1/ln x. The coins overcount by about 12 per cent at every
              scale, so divisibility by different primes is not quite independent.
            </DemoCallout>
          </>
        )}

        <DemoNote>
          Amber is counted exactly from primes the browser sieved; sky blue is a formula; lime is a seeded random
          sample or a point you chose. The sieve stops at 10<sup>7</sup>, the sample at {grouped(SAMPLE_CAP)} tuples,
          and the ± is one standard error. The exact counts use Möbius inversion over the common factor, ∑ μ(d)⌊N/d⌋
          <sup>k</sup>. In the third view the primes are counted in ranges a quarter of a factor of ten wide, the
          prime number theorem’s prediction is the integral of 1/ln n over the range, and the coins’ prediction is
          the integral of ∏(1 − 1/p) over primes p ≤ √n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
