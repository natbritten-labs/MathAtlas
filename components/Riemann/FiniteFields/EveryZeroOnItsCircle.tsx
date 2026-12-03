'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { makeRng } from '@/lib/rh/numerics';
import {
  CurveSurvey,
  Poly,
  affinePoints,
  countPoints,
  familySize,
  finiteField,
  genusOfDegree,
  hasseWeilBound,
  isSquarefree,
  makeCurveSurvey,
  pointsAtInfinity,
  stepCurveSurvey,
  zeroInSPlane,
  zetaNumerator,
  zetaRoots,
} from '@/lib/rh/function-fields';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, disc, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { complexString, drawBars, drawMarker, numeratorString, panelTitle, polyString, primeOptions } from './shared';

/**
 * One curve y² = f(x) over F_p: its points, the numerator P(u) of its zeta
 * function, the roots of P against the circle |u| = 1/√p and the same zeros
 * in the s-plane; then every curve of the family against the Hasse–Weil bound.
 */

const ALL_PRIMES = [5, 7, 11, 13, 17, 23, 31, 47, 61, 97];
/** The largest p offered for each genus: the count over F_(p^g) has p^g values of x to try. */
const P_CAP: Record<number, number> = { 1: 97, 2: 47, 3: 23 };
/** How many curves "test every curve" visits at most; beyond this it samples at random. */
const SURVEY_LIMIT: Record<number, number> = { 1: 200_000, 2: 20_000, 3: 5_000 };
const DEGREES = [3, 4, 5, 6, 7];

interface Curve {
  p: number;
  f: Poly;
}

/** x^d + x + c for the least c that makes it squarefree modulo p. */
function defaultCurve(p: number, degree: number): Poly {
  const f = new Array<number>(degree + 1).fill(0);
  f[degree] = 1;
  f[1] = 1;
  for (let c = 1; c < p; c++) {
    f[0] = c;
    if (isSquarefree(f, p)) break;
  }
  return f;
}

const EPS = 1e-9;

export function EveryZeroOnItsCircle() {
  const [curve, setCurve] = useState<Curve>({ p: 13, f: defaultCurve(13, 5) });
  const [fake, setFake] = useState(0);
  const [surveyRun, setSurveyRun] = useState(0);
  const [surveying, setSurveying] = useState(true);
  const [, setTick] = useState(0);
  const rng = useRef(makeRng(20261123));

  const { p, f } = curve;
  const degree = f.length - 1;
  const genus = genusOfDegree(degree);
  const smooth = isSquarefree(f, p);
  const bound = hasseWeilBound(genus, p);
  const target = 1 / Math.sqrt(p);

  const change = (next: Curve) => {
    if (next.p !== p || next.f.length !== f.length) {
      setSurveyRun((r) => r + 1);
      setSurveying(true);
    }
    setFake(0);
    setCurve(next);
  };
  const randomCurve = () => {
    for (;;) {
      const next = Array.from({ length: degree + 1 }, () => rng.current.int(p));
      next[degree] = 1 + rng.current.int(p - 1);
      if (isSquarefree(next, p)) return change({ p, f: next });
    }
  };

  // --- The chosen curve ---------------------------------------------------------------
  const data = useMemo(() => {
    if (!smooth) return null;
    const counts = Array.from({ length: genus }, (_, k) => countPoints(f, finiteField(p, k + 1)));
    return { counts, points: affinePoints(f, p), infinity: pointsAtInfinity(f, finiteField(p, 1)) };
  }, [f, p, genus, smooth]);
  const shownCounts = data ? [data.counts[0] + fake, ...data.counts.slice(1)] : null;
  const P = shownCounts ? zetaNumerator(shownCounts, p) : null;
  const roots = P ? zetaRoots(P, p) : [];
  const zeros = roots.map((u) => zeroInSPlane(u, p));
  const onCircle = roots.map((u) => Math.abs(Math.hypot(u.re, u.im) - target) < EPS);
  const allOn = onCircle.every(Boolean);
  const trace = shownCounts ? p + 1 - shownCounts[0] : 0;
  const worst = zeros.reduce((m, z) => Math.max(m, z.re), 0.5);

  // --- Every curve ---------------------------------------------------------------------
  const survey = useMemo<CurveSurvey>(
    () => makeCurveSurvey({ p, degree, family: 'general', limit: SURVEY_LIMIT[genus], rng: makeRng(97 + surveyRun), angles: true }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p, degree, surveyRun],
  );
  useChunkedLoop(
    (budgetMs) => {
      stepCurveSurvey(survey, budgetMs);
      setTick((t) => t + 1);
      return !survey.done;
    },
    surveying && !survey.done,
    { budgetMs: 9 },
  );

  // --- Pictures -------------------------------------------------------------------------
  const gridRef = useCanvas(
    (ctx, width, height) => {
      panelTitle(ctx, data ? `points with x, y in F_${p}: ${data.points.length}, + ${data.infinity} at infinity` : 'not a smooth curve', 10, 13);
      const side = Math.min(width - 40, height - 52);
      const left = (width - side) / 2 + 8;
      const top = 28;
      const cell = side / p;
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(left, top, side, side);
      if (p <= 31) {
        for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) disc(ctx, left + (x + 0.5) * cell, top + side - (y + 0.5) * cell, 0.7, INK.grid);
      }
      if (data) {
        for (const [x, y] of data.points) {
          disc(ctx, left + (x + 0.5) * cell, top + side - (y + 0.5) * cell, Math.max(1.3, Math.min(5, cell * 0.36)), INK.prime);
        }
      }
      label(ctx, 'x', left + side / 2, top + side + 11, INK.dim, 'center');
      label(ctx, 'y', left - 10, top + side / 2, INK.dim, 'center');
      label(ctx, '0', left - 8, top + side - cell / 2, INK.dim, 'center');
      label(ctx, String(p - 1), left - 10, top + cell / 2, INK.dim, 'center');
    },
    [data, p],
  );

  const circleRef = useCanvas(
    (ctx, width, height) => {
      panelTitle(ctx, 'roots of P(u) in the u-plane', 10, 13);
      const cx = width / 2;
      const cy = 28 + (height - 40) / 2;
      const reach = Math.max(1.45 * target, 1.15 * Math.max(0, ...roots.map((u) => Math.hypot(u.re, u.im))));
      const scale = Math.min(width - 24, height - 52) / 2 / reach;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - reach * scale, cy);
      ctx.lineTo(cx + reach * scale, cy);
      ctx.moveTo(cx, cy - reach * scale);
      ctx.lineTo(cx, cy + reach * scale);
      ctx.stroke();
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, target * scale, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, '|u| = 1/√p', cx + target * scale * 0.72, cy - target * scale * 0.72 - 9, INK.line);
      roots.forEach((u, i) => {
        const x = cx + u.re * scale;
        const y = cy - u.im * scale;
        if (!onCircle[i]) {
          ctx.strokeStyle = INK.error;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, 2 * Math.PI);
          ctx.stroke();
        }
        disc(ctx, x, y, 4.5, onCircle[i] ? INK.zero : INK.error);
      });
      label(ctx, 'Re u', cx + reach * scale - 2, cy + 10, INK.dim, 'right');
    },
    [roots.map((u) => `${u.re},${u.im}`).join(' '), p],
  );

  const period = (2 * Math.PI) / Math.log(p);
  const stripRef = useCanvas(
    (ctx, width, height) => {
      panelTitle(ctx, 'the same zeros in the s-plane', 10, 13);
      const top = 28;
      const bottom = height - 24;
      const sigmaMin = Math.min(-0.45, ...zeros.map((z) => z.re - 0.2));
      const sigmaMax = Math.max(1.45, ...zeros.map((z) => z.re + 0.2));
      const sx = (sigma: number) => 34 + ((sigma - sigmaMin) / (sigmaMax - sigmaMin)) * (width - 46);
      const tMax = 1.75 * period;
      const ty = (t: number) => top + ((tMax - t) / (2 * tMax)) * (bottom - top);
      ctx.fillStyle = INK.strip;
      ctx.fillRect(sx(0), top, sx(1) - sx(0), bottom - top);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const sigma of [0, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx(sigma), top);
        ctx.lineTo(sx(sigma), bottom);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(0.5), top);
      ctx.lineTo(sx(0.5), bottom);
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top, width, bottom - top);
      ctx.clip();
      for (let k = -2; k <= 2; k++) {
        // The poles of the zeta function, at s = 0 and s = 1 and their repeats.
        for (const sigma of [0, 1]) {
          const x = sx(sigma);
          const y = ty(k * period);
          ctx.strokeStyle = INK.dim;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 4, y - 4);
          ctx.lineTo(x + 4, y + 4);
          ctx.moveTo(x - 4, y + 4);
          ctx.lineTo(x + 4, y - 4);
          ctx.stroke();
        }
        zeros.forEach((z, i) => disc(ctx, sx(z.re), ty(z.im + k * period), 4, onCircle[i] ? INK.zero : INK.error));
      }
      ctx.restore();
      for (const k of [-1, 0, 1]) label(ctx, k === 0 ? '0' : `${k < 0 ? '−' : ''}2π/ln p`, 30, ty(k * period), INK.dim, 'right', '10px ui-sans-serif, system-ui, sans-serif');
      for (const sigma of [0, 0.5, 1]) label(ctx, sigma === 0.5 ? '½' : String(sigma), sx(sigma), bottom + 11, sigma === 0.5 ? INK.line : INK.dim, 'center');
    },
    [zeros.map((z) => `${z.re},${z.im}`).join(' '), p],
  );

  const half = Math.max(p + 1, Math.ceil(bound)) + 1;
  const histogramRef = useCanvas(
    (ctx, width, height) => {
      const region = { left: 12, top: 30, width: width - 24, height: height - 62 };
      // One bar for each whole number a from −half to half; x(a) is the middle of its bar.
      const x = (a: number) => region.left + ((a + half + 0.5) / (2 * half + 1)) * region.width;
      panelTitle(ctx, `p + 1 − N_1 for ${survey.exhaustive ? 'every' : 'a random sample of'} y² = f(x) of degree ${degree} over F_${p}`, 12, 13);
      // Outside ±(p + 1) no curve of this shape can land; between that and the bound, the theorem forbids it.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.fillRect(region.left, region.top, Math.max(0, x(-p - 1.5) - region.left), region.height);
      ctx.fillRect(x(p + 1.5), region.top, Math.max(0, region.left + region.width - x(p + 1.5)), region.height);
      ctx.fillStyle = INK.errorSoft;
      const forbiddenLeft = Math.max(x(-p - 1.5), region.left);
      if (x(-bound) > forbiddenLeft) ctx.fillRect(forbiddenLeft, region.top, x(-bound) - forbiddenLeft, region.height);
      const forbiddenRight = Math.min(x(p + 1.5), region.left + region.width);
      if (forbiddenRight > x(bound)) ctx.fillRect(x(bound), region.top, forbiddenRight - x(bound), region.height);
      let max = 1;
      for (const count of survey.traceCounts) max = Math.max(max, count);
      const bars = new Float64Array(2 * half + 1);
      for (let a = -p - 1; a <= p + 1; a++) bars[a + half] = survey.traceCounts[a + p + 1] / max;
      drawBars(ctx, region, bars, INK.prime, p > 40 ? 0 : 1);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(region.left, region.top + region.height);
      ctx.lineTo(region.left + region.width, region.top + region.height);
      ctx.stroke();
      drawMarker(ctx, x(-bound), region.top, region.top + region.height, INK.proved, `−${2 * genus}√p`, 'left');
      drawMarker(ctx, x(bound), region.top, region.top + region.height, INK.proved, `${2 * genus}√p`, 'right');
      if (shownCounts) drawMarker(ctx, x(Math.max(-half, Math.min(half, trace))), region.top + 18, region.top + region.height, fake === 0 ? INK.accent : INK.error);
      for (const a of [-p - 1, 0, p + 1]) label(ctx, a === 0 ? '0' : `${a < 0 ? '−' : ''}(p + 1)`, x(a), region.top + region.height + 11, INK.dim, 'center');
      label(ctx, 'fewer points than p + 1 →', region.left + region.width, height - 8, INK.dim, 'right');
      label(ctx, '← more points', region.left, height - 8, INK.dim);
    },
    [survey, survey.visited, p, degree, trace, fake, Boolean(shownCounts)],
  );

  const setCoefficient = (i: number, value: number) => {
    const next = f.slice();
    next[i] = value;
    change({ p, f: next });
  };
  const allowedPrimes = ALL_PRIMES.filter((q) => q <= P_CAP[genus]);
  const total = familySize('general', p, degree);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <div className="grid sm:grid-cols-3">
          <canvas
            ref={gridRef}
            className="h-[270px] w-full"
            role="img"
            aria-label={data ? `The ${data.points.length} solutions of y² = ${polyString(f, 'x').replace(/\^/g, ' to the ')} modulo ${p}, drawn on a ${p} by ${p} grid.` : 'The chosen polynomial has a repeated root.'}
          />
          <canvas
            ref={circleRef}
            className="h-[270px] w-full"
            role="img"
            aria-label={`The ${roots.length} roots of the numerator of the curve’s zeta function in the complex plane, with the circle of radius one over the square root of ${p}. ${allOn ? 'Every root is on the circle.' : 'Some roots are off the circle.'}`}
          />
          <canvas
            ref={stripRef}
            className="h-[270px] w-full"
            role="img"
            aria-label={`The zeros of the curve’s zeta function in the s-plane, repeating with period ${fixed(period, 3)}. ${allOn ? 'Every zero has real part one half.' : 'Some zeros are off the critical line.'}`}
          />
        </div>
        <canvas
          ref={histogramRef}
          className="h-[220px] w-full"
          role="img"
          aria-label={`Histogram of p + 1 minus the number of points, over ${survey.curves} curves of degree ${degree} modulo ${p}, with the Hasse–Weil bound at plus and minus ${fixed(bound, 2)}. ${survey.violations} curves break the bound.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Degree of f</span>
            <OptionGroup
              aria-label="Degree of f"
              options={DEGREES.map((d) => ({ value: d, label: `${d} (genus ${genusOfDegree(d)})` }))}
              value={degree}
              onValueChange={(d) => {
                const q = Math.min(p, P_CAP[genusOfDegree(d)]);
                change({ p: q, f: defaultCurve(q, d) });
              }}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>p =</span>
            <OptionGroup aria-label="The prime p" options={primeOptions(allowedPrimes)} value={p} onValueChange={(q) => change({ p: q, f: defaultCurve(q, degree) })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {f.map((c, i) => (
            <LabeledSlider
              key={i}
              label={i === 0 ? 'constant term' : i === 1 ? 'coefficient of x' : `coefficient of x^${i}`}
              value={c}
              min={i === degree ? 1 : 0}
              max={p - 1}
              onValueChange={(value) => setCoefficient(i, value)}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={randomCurve}>
            Random curve
          </ActionButton>
          <span className="font-mono text-sm">
            y² = <MathText>{polyString(f, 'x')}</MathText> over F<sub>{p}</sub>
          </span>
        </div>
        {!data || !P || !shownCounts ? (
          <DemoCallout tone="rose">
            This f has a repeated root modulo {p} (it shares a factor with its derivative, so its discriminant is zero).
            The curve is singular there and is not a curve of genus {genus}: move a slider, or press “Random curve”,
            which skips these.
          </DemoCallout>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {shownCounts.map((N, k) => (
                <DemoStat
                  key={k}
                  value={grouped(N)}
                  label={k === 0 ? `N_1: points over F_${p}${fake !== 0 ? ` (really ${data.counts[0]})` : ''}; p + 1 = ${p + 1}` : `N_${k + 1}: points over the field with ${p}^${k + 1} = ${grouped(p ** (k + 1))} elements`}
                  tone="amber"
                  alarming={k === 0 && fake !== 0}
                />
              ))}
              <DemoStat value={fixed(target, 10)} label="1/√p, the radius every root should have" tone="emerald" />
            </div>
            <p className="overflow-x-auto whitespace-nowrap font-mono text-sm">
              P(u) = <MathText>{numeratorString(P)}</MathText>
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-3 font-normal">root u of P</th>
                    <th className="py-1 pr-3 font-normal">|u|</th>
                    <th className="py-1 pr-3 font-normal">|u| − 1/√p</th>
                    <th className="py-1 font-normal">Re s of the zero</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {roots.map((u, i) => (
                    <tr key={i} className="border-t" style={onCircle[i] ? undefined : { color: INK.error }}>
                      <td className="py-1 pr-3">{complexString(u, 6)}</td>
                      <td className="py-1 pr-3">{Math.hypot(u.re, u.im).toFixed(10)}</td>
                      <td className="py-1 pr-3">{fixed(Math.hypot(u.re, u.im) - target, 10)}</td>
                      <td className="py-1">{fixed(zeros[i].re, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DemoCallout tone={allOn ? undefined : 'rose'}>
              {genus === 1 ? (
                <>
                  The recipe for genus 1: a = p + 1 − N<sub>1</sub> = {trace}, and P(u) = 1 − au + pu². Its roots are complex
                  conjugates exactly when a² − 4p = {trace * trace - 4 * p} is at most zero, which is the same as |a| ≤ 2√p
                  = {fixed(2 * Math.sqrt(p), 3)}; and two conjugate roots whose product is 1/p each have absolute value
                  1/√p. For this genus, “the point count is within 2√p of p + 1” and “the zeros are on the line” are one
                  statement.{' '}
                </>
              ) : (
                <>
                  The recipe for genus {genus}: the counts{' '}
                  {genus === 2 ? (
                    <>
                      N<sub>1</sub> and N<sub>2</sub> give the coefficients of u and u²
                    </>
                  ) : (
                    <>
                      N<sub>1</sub>, N<sub>2</sub> and N<sub>3</sub> give the coefficients of u, u² and u³
                    </>
                  )}{' '}
                  (by Newton’s identities), and the symmetry of the zeta function gives the rest:
                  the coefficient of u<sup>{2 * genus} − k</sup> is p<sup>{genus} − k</sup> times that of u<sup>k</sup>.{' '}
                </>
              )}
              {allOn ? (
                <>
                  All {roots.length} roots have absolute value 1/√p to ten decimal places, so every zero of this curve’s
                  zeta function has real part ½.
                </>
              ) : (
                <>
                  No curve has this count. With N<sub>1</sub> = {shownCounts[0]} a root leaves the circle and a zero moves
                  to real part {fixed(worst, 3)}: the number of points over the field with p<sup>k</sup> elements would
                  then stray from p<sup>k</sup> + 1 by about p<sup>{fixed(worst, 2)}k</sup>, more than the square root
                  p<sup>k/2</sup> allows. That is what a failure of the hypothesis would look like in either world, and what the theorems
                  rule out in both: an error term bigger than a square root.
                </>
              )}
            </DemoCallout>
            <LabeledSlider
              label="Break it: pretend the curve had this many extra points over F_p"
              value={fake}
              displayValue={fake === 0 ? 'the true count' : `${fake > 0 ? '+' : '−'}${Math.abs(fake)} points`}
              min={-p}
              max={p}
              onValueChange={setFake}
              tone="rose"
            />
          </>
        )}
        {!survey.done && (
          <Progress fraction={survey.visited / survey.target} name="Testing curves">
            {grouped(survey.visited)} of {grouped(survey.target)} polynomials tried
          </Progress>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            onClick={() => {
              if (survey.done) setSurveyRun((r) => r + 1);
              setSurveying(survey.done ? true : !surveying);
            }}
          >
            {survey.done ? (survey.exhaustive ? 'Test every curve again' : 'Test another sample') : surveying ? 'Pause the test' : 'Resume the test'}
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            {survey.exhaustive
              ? `all ${grouped(total)} polynomials of degree ${degree} modulo ${p}`
              : `${grouped(survey.target)} drawn at random from the ${grouped(total)} polynomials of degree ${degree} modulo ${p}`}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(survey.curves)} label="curves tested" tone="amber" />
          <DemoStat value={grouped(survey.singular)} label="singular f skipped" />
          <DemoStat value={survey.violations} label={`curves with a root off the circle, or outside ±${2 * genus}√p`} alarming={survey.violations > 0} tone="emerald" />
          <DemoStat value={`${survey.maxTrace} ≤ ${fixed(bound, 2)}`} label={`largest |p + 1 − N_1| seen, against ${2 * genus}√p`} tone="teal" />
        </div>
        <Legend>
          <Key colour={INK.prime}>points of the curve; counts of curves</Key>
          <Key colour={INK.zero}>a zero</Key>
          <Key colour={INK.line}>the circle |u| = 1/√p, which is the line Re s = ½</Key>
          <Key colour={INK.proved}>the Hasse–Weil bound</Key>
          <Key colour={INK.error}>off the circle; forbidden by the theorem</Key>
        </Legend>
        <DemoNote>
          Points are counted by trying every x in the field and asking whether f(x) is a square, with one point at
          infinity when the degree is odd and two or none when it is even; the fields with p² and p³ elements are built
          explicitly. Since u = p<sup>−s</sup>, a circle in the u-plane is a vertical line in the s-plane and each zero
          repeats at spacing 2π/ln p; the crosses are the poles at s = 0 and s = 1. In the histogram the rose bands are
          counts the theorem forbids and the grey bands are counts no equation of this shape could have: for genus 2
          below p = 17, and for every genus-3 prime offered here, the bound on N<sub>1</sub> alone is weaker than the
          trivial one, and the test relies on the roots. p goes up to {P_CAP[1]} for genus 1, {P_CAP[2]} for genus 2 and{' '}
          {P_CAP[3]} for genus 3; the test visits at most {grouped(SURVEY_LIMIT[1])}, {grouped(SURVEY_LIMIT[2])} and{' '}
          {grouped(SURVEY_LIMIT[3])} polynomials. The roots are found in double precision.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
