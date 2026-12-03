'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { makeRng } from '@/lib/rh/numerics';
import {
  CurveSurvey,
  Poly,
  countPoints,
  finiteField,
  frobeniusAngles,
  isSquarefree,
  ksDistance,
  makeCurveSurvey,
  sampleUspAngles,
  stepCurveSurvey,
  uspAngleCdf,
  uspAngleDensity,
  zetaNumerator,
} from '@/lib/rh/function-fields';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { drawMarker, panelTitle, polyString, primeOptions } from './shared';

/**
 * The eigenangles of Frobenius over a family of curves with p fixed, against
 * the eigenangles of random matrices in USp(2g); one curve's Frobenius class
 * made explicit; and the ingredients of the proof that were missing over the integers for a century.
 */

type Genus = 1 | 2;
/** The primes offered for each genus. Genus 2 needs a count over F_(p²) for every curve. */
const PRIMES: Record<Genus, number[]> = { 1: [5, 11, 31, 101, 307, 1009], 2: [5, 11, 31, 61, 101] };
/** At most this many curves for each p: all of them if the family is smaller, a random sample if not. */
const LIMIT: Record<Genus, number> = { 1: 100_000, 2: 4_000 };
const DEGREE: Record<Genus, number> = { 1: 3, 2: 5 };
const BINS = 36;
/** Random matrices drawn for the comparison histogram. */
const MATRICES = 20_000;
/** How long a finished histogram is shown before the next prime starts, when running through them all. */
const DWELL_MS = 700;

/** A random non-singular member of the family: y² = x³ + ax + b for genus 1, a monic quintic for genus 2. */
function exampleCurve(genus: Genus, p: number, seed: number): Poly {
  const rng = makeRng(7919 * seed + 31 * p + genus);
  for (;;) {
    const f = genus === 1 ? [rng.int(p), rng.int(p), 0, 1] : [rng.int(p), rng.int(p), rng.int(p), rng.int(p), rng.int(p), 1];
    if (isSquarefree(f, p)) return f;
  }
}

function histogram(angles: ArrayLike<number>, count: number): Float64Array {
  const out = new Float64Array(BINS);
  for (let i = 0; i < count; i++) out[Math.min(BINS - 1, Math.floor((angles[i] / Math.PI) * BINS))]++;
  // As a density on [0, π].
  if (count > 0) for (let b = 0; b < BINS; b++) out[b] /= (count * Math.PI) / BINS;
  return out;
}

function Matrix({ rows }: { rows: string[][] }) {
  return (
    <span
      className="mx-1 inline-grid gap-x-3 rounded-[4px] border-x border-foreground/60 px-2 py-0.5 align-middle font-mono text-xs tabular-nums"
      style={{ gridTemplateColumns: `repeat(${rows[0].length}, auto)` }}
    >
      {rows.flat().map((entry, i) => (
        <span key={i} className="text-right">
          {entry}
        </span>
      ))}
    </span>
  );
}

const LINK = 'text-primary underline underline-offset-2';

export function RandomMatricesProved() {
  const [genus, setGenus] = useState<Genus>(1);
  const [p, setP] = useState(PRIMES[1][0]);
  const [queue, setQueue] = useState<number[]>(PRIMES[1].slice(1));
  const [run, setRun] = useState(0);
  const [seed, setSeed] = useState(1);
  const [showMatrices, setShowMatrices] = useState(true);
  const [distance, setDistance] = useState(NaN);
  const [results, setResults] = useState<Record<string, { curves: number; distance: number; exhaustive: boolean }>>({});
  const [, setTick] = useState(0);
  const frames = useRef(0);
  const doneAt = useRef(0);

  const cdf = (theta: number) => uspAngleCdf(genus, theta);
  const survey = useMemo<CurveSurvey>(
    () => makeCurveSurvey({ p, degree: DEGREE[genus], family: genus === 1 ? 'weierstrass' : 'monic', limit: LIMIT[genus], rng: makeRng(11 + run), angles: true }),
    [p, genus, run],
  );

  useChunkedLoop(
    (budgetMs) => {
      if (!survey.done) {
        stepCurveSurvey(survey, budgetMs);
        frames.current++;
        if (survey.done || frames.current % 12 === 0) {
          const d = ksDistance(survey.angles ?? [], cdf, survey.angleCount);
          setDistance(d);
          if (survey.done) {
            doneAt.current = performance.now();
            setResults((prev) => ({ ...prev, [`${genus}:${p}`]: { curves: survey.curves, distance: d, exhaustive: survey.exhaustive } }));
          }
        }
        setTick((t) => t + 1);
        return true;
      }
      if (queue.length === 0) return false;
      if (performance.now() - doneAt.current > DWELL_MS) {
        setP(queue[0]);
        setQueue(queue.slice(1));
        setDistance(NaN);
      }
      return true;
    },
    !survey.done || queue.length > 0,
    { budgetMs: 10 },
  );

  const choose = (nextGenus: Genus, nextP: number, rest: number[]) => {
    setGenus(nextGenus);
    setP(nextP);
    setQueue(rest);
    setDistance(NaN);
    setRun((r) => r + 1);
  };

  // --- One curve --------------------------------------------------------------------------
  const example = useMemo(() => {
    const f = exampleCurve(genus, p, seed);
    const counts = [countPoints(f, finiteField(p, 1))];
    if (genus === 2) counts.push(countPoints(f, finiteField(p, 2)));
    const P = zetaNumerator(counts, p);
    return { f, counts, P, angles: frobeniusAngles(P, p) };
  }, [genus, p, seed]);
  const trace = p + 1 - example.counts[0];
  const theta = example.angles[0];

  const circleRef = useCanvas(
    (ctx, width, height) => {
      panelTitle(ctx, 'one curve: Frobenius, scaled by 1/√p', 10, 13);
      const cx = width / 2;
      const cy = 26 + (height - 36) / 2;
      const r = Math.min(width - 60, height - 70) / 2;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - r - 14, cy);
      ctx.lineTo(cx + r + 14, cy);
      ctx.moveTo(cx, cy - r - 10);
      ctx.lineTo(cx, cy + r + 10);
      ctx.stroke();
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.stroke();
      example.angles.forEach((angle, i) => {
        const x = cx + r * Math.cos(angle);
        const y = cy - r * Math.sin(angle);
        ctx.strokeStyle = INK.zeroSoft;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
        // The projection onto the real axis: cos θ.
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = INK.dim;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, 2 * cy - y);
        ctx.stroke();
        ctx.setLineDash([]);
        disc(ctx, x, y, 5, INK.zero);
        disc(ctx, x, 2 * cy - y, 5, INK.zero);
        const name = example.angles.length === 1 ? 'θ' : `θ_${i + 1}`;
        label(ctx, `e^(i${name})`, x + (Math.cos(angle) >= 0 ? 9 : -9), y - 9, INK.zero, Math.cos(angle) >= 0 ? 'left' : 'right');
      });
      if (genus === 1 && Number.isFinite(theta)) {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.22, -theta, 0);
        ctx.stroke();
        label(ctx, 'θ', cx + r * 0.3 * Math.cos(theta / 2), cy - r * 0.3 * Math.sin(theta / 2), INK.accent, 'center');
        label(ctx, 'cos θ = a/(2√p)', cx + r * Math.cos(theta), cy + r + 20, INK.dim, 'center');
      }
      label(ctx, '1', cx + r + 6, cy + 10, INK.dim);
    },
    [example, genus],
  );

  // --- Many curves ------------------------------------------------------------------------
  const matrixAngles = useMemo(() => {
    const rng = makeRng(2026 + genus);
    const out = new Float64Array(MATRICES * genus);
    for (let i = 0; i < MATRICES; i++) out.set(sampleUspAngles(genus, rng), i * genus);
    return out;
  }, [genus]);
  const matrixDistance = useMemo(() => ksDistance(matrixAngles, (t) => uspAngleCdf(genus, t)), [matrixAngles, genus]);

  const histogramRef = useCanvas(
    (ctx, width, height) => {
      let peak = 0;
      for (let i = 0; i <= 200; i++) peak = Math.max(peak, uspAngleDensity(genus, (Math.PI * i) / 200));
      const top = peak * 1.9;
      const plot = makePlot(width, height, [0, Math.PI], [0, top], { left: 40, right: 12, top: 28, bottom: 36 });
      drawAxes(ctx, plot, [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI], [0, peak / 2, peak, 1.5 * peak], {
        xLabel: 'eigenangle θ',
        fmtX: (v) => ['0', 'π/4', 'π/2', '3π/4', 'π'][Math.round((4 * v) / Math.PI)],
        fmtY: (v) => fixed(v, 2),
      });
      panelTitle(ctx, `${grouped(survey.curves)} curves of genus ${genus} over F_${p}: density of their eigenangles`, plot.left, 13);
      const bars = histogram(survey.angles ?? [], survey.angleCount);
      const w = plot.width / BINS;
      ctx.fillStyle = INK.prime;
      ctx.globalAlpha = 0.85;
      for (let b = 0; b < BINS; b++) {
        const h = (Math.min(bars[b], top) / top) * plot.height;
        ctx.fillRect(plot.left + b * w + 0.5, plot.top + plot.height - h, w - 1, h);
      }
      ctx.globalAlpha = 1;
      if (showMatrices) {
        const sampled = histogram(matrixAngles, matrixAngles.length);
        const steps: [number, number][] = [];
        for (let b = 0; b < BINS; b++) steps.push([(Math.PI * b) / BINS, sampled[b]], [(Math.PI * (b + 1)) / BINS, sampled[b]]);
        drawCurve(ctx, plot, steps, INK.computed, 1.5);
      }
      const curve: [number, number][] = [];
      for (let i = 0; i <= 200; i++) curve.push([(Math.PI * i) / 200, uspAngleDensity(genus, (Math.PI * i) / 200)]);
      drawCurve(ctx, plot, curve, INK.smooth, 2.5);
      for (const angle of example.angles) {
        if (Number.isFinite(angle)) drawMarker(ctx, plot.x(angle), plot.top + 14, plot.top + plot.height, INK.accent);
      }
    },
    [survey, survey.visited, genus, p, showMatrices, matrixAngles, example],
  );

  const settled = results[`${genus}:${p}`];
  const table = PRIMES[genus].map((q) => ({ q, result: results[`${genus}:${q}`] }));
  const thetaText = Number.isFinite(theta) ? `${fixed(theta, 4)} = ${fixed(theta / Math.PI, 4)}π` : '—';

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[2fr_3fr]" style={{ background: INK.background }}>
        <canvas
          ref={circleRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The unit circle with the eigenvalues of Frobenius for one curve of genus ${genus} modulo ${p}, divided by the square root of ${p}: ${example.angles.map((a) => `angle ${fixed(a, 3)}`).join(' and ')} and their conjugates.`}
        />
        <canvas
          ref={histogramRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Histogram of the eigenangles of ${survey.curves} curves of genus ${genus} modulo ${p}, against the density for random matrices in the compact symplectic group of size ${2 * genus}. The Kolmogorov–Smirnov distance is ${fixed(distance, 4)}.`}
        />
      </div>
      <DemoControls>
        {!survey.done && (
          <Progress fraction={survey.visited / survey.target} name="Counting points on curves">
            {grouped(survey.visited)} of {grouped(survey.target)} curves
          </Progress>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <OptionGroup
            aria-label="Genus of the curves"
            options={[
              { value: 1 as Genus, label: 'genus 1: y² = x³ + ax + b' },
              { value: 2 as Genus, label: 'genus 2: y² = a quintic' },
            ]}
            value={genus}
            onValueChange={(g) => choose(g, PRIMES[g][0], PRIMES[g].slice(1))}
          />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>p =</span>
            <OptionGroup aria-label="The prime p" options={primeOptions(PRIMES[genus])} value={p} onValueChange={(q) => choose(genus, q, [])} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => choose(genus, PRIMES[genus][0], PRIMES[genus].slice(1))}>
            Play: run through every p
          </ActionButton>
          <ActionButton onClick={() => choose(genus, p, [])}>{survey.exhaustive ? 'Run this p again' : 'Another random sample'}</ActionButton>
          <ActionButton onClick={() => setSeed((k) => k + 1)}>New single curve</ActionButton>
          <ToggleButton pressed={showMatrices} onPressedChange={setShowMatrices}>
            Show {grouped(MATRICES)} sampled random matrices
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(survey.curves)} label={survey.exhaustive ? `curves: every non-singular one over F_${p}` : `curves: a random sample over F_${p}`} tone="amber" />
          <DemoStat value={fixed(distance, 4)} label="distance between the curves’ angles and the USp prediction" tone="cyan" />
          <DemoStat value={fixed(matrixDistance, 4)} label={`the same distance for ${grouped(MATRICES)} sampled random matrices`} tone="emerald" />
          <DemoStat value={survey.violations} label="curves with an eigenvalue off the circle" alarming={survey.violations > 0} />
        </div>
        <DemoCallout>
          <span className="font-mono text-xs">
            y² = <MathText>{polyString(example.f, 'x')}</MathText> over F<sub>{p}</sub>
          </span>
          : N<sub>1</sub> = {example.counts[0]}
          {genus === 1 ? (
            <>
              , so the trace of Frobenius is a = p + 1 − N<sub>1</sub> = {trace}. Frobenius acts on a two-dimensional space
              with trace a and determinant p, as
              <Matrix rows={[['0', `−${p}`], ['1', String(trace).replace('-', '−')]]} />
              does. Its eigenvalues are √p · e<sup>±iθ</sup> with cos θ = a/(2√p) = {fixed(trace / (2 * Math.sqrt(p)), 4)}, so θ ={' '}
              {thetaText}; divided by √p it is conjugate to the rotation
              <Matrix
                rows={[
                  [fixed(Math.cos(theta), 3), fixed(-Math.sin(theta), 3)],
                  [fixed(Math.sin(theta), 3), fixed(Math.cos(theta), 3)],
                ]}
              />
              , an element of USp(2) = SU(2). The operator whose eigenvalues are the zeros is known here: it is this one.
            </>
          ) : (
            <>
              {' '}
              and N<sub>2</sub> = {grouped(example.counts[1])}. Frobenius acts on a four-dimensional space; divided by √p it
              is conjugate to a matrix in USp(4) with eigenvalues e<sup>±iθ</sup> for θ = {fixed(example.angles[0], 4)} and{' '}
              {fixed(example.angles[1], 4)}, marked on the histogram. The operator whose eigenvalues are the zeros is known
              here: it is this one.
            </>
          )}
        </DemoCallout>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <caption className="mb-1 text-left text-muted-foreground">
              Distance from the random-matrix prediction as p grows (genus {genus})
            </caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">p</th>
                <th className="py-1 pr-3 font-normal">curves</th>
                <th className="py-1 pr-3 font-normal">Kolmogorov–Smirnov distance</th>
                <th className="py-1 font-normal">about 1/√(number of angles), the floor for a sample</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {table.map(({ q, result }) => (
                <tr key={q} className="border-t" style={q === p ? { color: INK.prime } : undefined}>
                  <td className="py-1 pr-3">{q}</td>
                  <td className="py-1 pr-3">{result ? `${grouped(result.curves)}${result.exhaustive ? ' (all)' : ''}` : '…'}</td>
                  <td className="py-1 pr-3">{result ? fixed(result.distance, 4) : '…'}</td>
                  <td className="py-1">{result ? fixed(1 / Math.sqrt(result.curves * genus), 4) : '…'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {settled && (
          <DemoCallout tone="teal">
            Over F<sub>{p}</sub> the eigenangles of {grouped(settled.curves)} curves sit {fixed(settled.distance, 4)} from the
            distribution for random matrices in USp({2 * genus}). For small p only a few angles can occur at all, since the
            point counts are whole numbers in a short range, and the histogram is a comb; as p grows the comb fills in. That
            it converges is a theorem: {genus === 1 ? 'Birch proved it for this family in 1968, and ' : ''}Katz and Sarnak
            (1999) proved it for curves of every genus, as a consequence of Deligne’s theorem. For the zeros of ζ itself
            the agreement with random matrices is still an observation that nobody has explained.
          </DemoCallout>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <caption className="mb-1 text-left text-muted-foreground">
              What the proof uses, and what was missing for a century over the integers. The right-hand column is the
              picture as it stood until the hypothesis for ζ was proved in November 2026; how that proof supplies these
              ingredients has not yet been set out for human readers (See also:{' '}
              <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
                What Is Actually Known
              </Link>
              ).
            </caption>
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-3 font-normal">ingredient</th>
                <th className="py-1 pr-3 font-normal" style={{ color: INK.proved }}>
                  for a curve over F<sub>p</sub>
                </th>
                <th className="py-1 pr-3 font-normal" style={{ color: INK.open }}>
                  for the whole numbers, before 2026
                </th>
                <th className="py-1 font-normal">where this module met it</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t align-top">
                <td className="py-1.5 pr-3 text-muted-foreground">the curve</td>
                <td className="py-1.5 pr-3">
                  C over F<sub>p</sub>, whose points over larger and larger fields the zeta function counts
                </td>
                <td className="py-1.5 pr-3" style={{ color: INK.open }}>
                  the primes, as a “curve” called Spec Z; but a curve over what? The base would be a hypothetical “field
                  with one element”
                </td>
                <td className="py-1.5">
                  <Link href="/riemann-hypothesis/the-prime-staircase" className={LINK}>
                    The Prime Staircase
                  </Link>
                </td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1.5 pr-3 text-muted-foreground">the Frobenius map</td>
                <td className="py-1.5 pr-3">
                  x ↦ x<sup>p</sup>, whose fixed points are the points with coordinates in F<sub>p</sub>
                </td>
                <td className="py-1.5 pr-3" style={{ color: INK.open }}>
                  no known analogue
                </td>
                <td className="py-1.5">
                  <Link href="/riemann-hypothesis/a-spectrum-without-an-operator" className={LINK}>
                    A Spectrum Without an Operator
                  </Link>
                </td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1.5 pr-3 text-muted-foreground">the space it acts on</td>
                <td className="py-1.5 pr-3">the first cohomology of C, of dimension 2g; the zeros are the eigenvalues</td>
                <td className="py-1.5 pr-3" style={{ color: INK.open }}>
                  unknown; the programmes of Deninger and of Connes propose candidates
                </td>
                <td className="py-1.5">
                  <Link href="/riemann-hypothesis/primes-from-zeros" className={LINK}>
                    Primes from Zeros
                  </Link>
                </td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1.5 pr-3 text-muted-foreground">the positivity that forces |eigenvalue| = √p</td>
                <td className="py-1.5 pr-3">the Hodge index theorem (Castelnuovo’s inequality) on the surface C × C</td>
                <td className="py-1.5 pr-3" style={{ color: INK.open }}>
                  no surface to work on
                </td>
                <td className="py-1.5">
                  <Link href="/riemann-hypothesis/what-the-hypothesis-says" className={LINK}>
                    What the Hypothesis Says
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.prime}>eigenangles of curves, counted here</Key>
          <Key colour={INK.smooth}>the density for USp({2 * genus})</Key>
          <Key colour={INK.computed}>random matrices sampled here</Key>
          <Key colour={INK.accent}>the single curve</Key>
        </Legend>
        <DemoNote>
          Each curve contributes g angles θ, where its Frobenius eigenvalues are √p · e<sup>±iθ</sup>. Here p is fixed and
          the curve varies; the Sato–Tate law is the other way round, one curve and varying p. The sky curve is (2/π)
          sin²θ for genus 1 and (1/π) sin²θ (1 + 4 cos²θ) for genus 2, the density of an eigenangle of a random matrix in
          the compact symplectic group from Weyl’s integration formula. The distance is the largest gap between the two
          cumulative distributions. Genus 1 uses every curve y² = x³ + ax + b, or {grouped(LIMIT[1])} random ones when
          there are more; genus 2 uses monic quintics, {grouped(LIMIT[2])} random ones when there are more, and its largest prime takes
          several seconds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
