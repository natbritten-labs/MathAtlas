'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/langlands/arith';
import { getCurve } from '@/lib/langlands/elliptic';
import {
  RIEMANN_ZEROS,
  circleDeviation,
  countPointsBase,
  countPointsCubic,
  createQuadraticCounter,
  isGoodPrime,
  jacobianOrder,
  predictedCounts,
  rightHandSide,
  zerosInSPlane,
  zetaPolynomial,
  zetaRoots,
  type Complex,
} from '@/lib/langlands/function-fields';
import { discriminant, polyToString } from '@/lib/langlands/polymod';
import { FONT, INK, disc, drawAxes, drawCurve, label, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { COLUMN, formatBig, formatCount, formatFixed, panels, power, subPlot } from './shared';

/**
 * The Riemann hypothesis for a curve y² = f(x) over F_p, checked by brute
 * force: count the points over F_p and F_(p²), build the numerator P(T) of the
 * zeta function, solve it, and see where the roots land.
 */

const PRIMES = primesUpTo(101).filter((p) => p > 2);
const CUBIC_CHECK_LIMIT = 13;
const ON_CIRCLE = 1e-9;
const IM_RANGE = 6;
const BOLD = `700 ${FONT}`;
const COEFFICIENT_LIMIT = 9;

interface Preset {
  id: string;
  label: string;
  genus: 1 | 2;
  f: number[];
}

const PRESETS: Preset[] = [
  ...['11a', '37a', '32a', '36a'].map((id) => ({ id, label: id, genus: 1 as const, f: rightHandSide(getCurve(id).curve) })),
  { id: 'q1', label: 'y² = x⁵ − x + 1', genus: 2, f: [1, -1, 0, 0, 0, 1] },
  { id: 'q2', label: 'y² = x⁵ + x + 2', genus: 2, f: [2, 1, 0, 0, 0, 1] },
];

function sameCoefficients(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

function randomCurve(genus: 1 | 2): number[] {
  for (;;) {
    const f = Array.from({ length: 2 * genus + 1 }, () => Math.floor(Math.random() * 7) - 3);
    f.push(1);
    if (discriminant(f) !== BigInt(0)) return f;
  }
}

/** 1 − 3T + 7T², lowest power first. */
function ascending(P: readonly number[]): string {
  return P.map((c, i) => {
    if (c === 0 && i > 0) return '';
    const size = Math.abs(c);
    const body = i === 0 ? String(size) : `${size === 1 ? '' : formatCount(size)}${power('T', i)}`;
    return i === 0 ? body : ` ${c < 0 ? '−' : '+'} ${body}`;
  }).join('');
}

function cross(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 4);
  ctx.lineTo(x + 4, y + 4);
  ctx.moveTo(x - 4, y + 4);
  ctx.lineTo(x + 4, y - 4);
  ctx.stroke();
}

export function ZerosOnTheLine() {
  const [f, setF] = useState<number[]>(PRESETS[4].f);
  const [wantedP, setWantedP] = useState(7);
  const [touring, setTouring] = useState(false);
  const [, setVersion] = useState(0);
  const genus = ((f.length - 2) / 2) as 1 | 2;
  const key = f.join(',');

  const good = useMemo(() => PRIMES.filter((q) => isGoodPrime(f, q)), [f]);
  const singularEverywhere = good.length === 0;
  // The prime in use: the one asked for, or the next one where the curve is smooth.
  const p = good.includes(wantedP) ? wantedP : (good.find((q) => q > wantedP) ?? good[0] ?? 3);

  const job = useMemo(() => {
    if (singularEverywhere) return null;
    return {
      n1: countPointsBase(f, p),
      counter: createQuadraticCounter(f, p),
      n3: p <= CUBIC_CHECK_LIMIT ? countPointsCubic(f, p) : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, p, singularEverywhere]);

  const counting = job !== null && job.counter.xDone < job.counter.field.q;
  useChunkedLoop(
    (budgetMs) => {
      if (!job) return false;
      const more = job.counter.step(budgetMs);
      setVersion((v) => v + 1);
      return more;
    },
    counting,
    { budgetMs: 8, onDone: () => setVersion((v) => v + 1) },
  );

  const n2 = job && !counting ? job.counter.count : null;
  const n2Ready = n2 !== null;
  // Genus 1 needs only N₁; genus 2 has to wait for the count over F_(p²).
  const result = useMemo(() => {
    if (!job || (genus === 2 && n2 === null)) return null;
    const P = genus === 1 ? zetaPolynomial(p, job.n1) : zetaPolynomial(p, job.n1, n2 as number);
    if (!P.every(Number.isInteger)) return null;
    const roots = zetaRoots(P, p);
    return {
      P,
      roots,
      deviation: circleDeviation(roots, p),
      zeros: zerosInSPlane(roots, p, -IM_RANGE, IM_RANGE),
      predicted: predictedCounts(P, p, 4),
      order: jacobianOrder(P),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job, genus, p, n2Ready]);

  // Roots already found for this curve at other primes, in units of 1/√p.
  const trail = useRef<{ key: string; byPrime: Map<number, Complex[]> }>({ key, byPrime: new Map() });
  if (trail.current.key !== key) trail.current = { key, byPrime: new Map() };
  useEffect(() => {
    if (!result) return;
    const scale = Math.sqrt(p);
    trail.current.byPrime.set(p, result.roots.map((z) => ({ re: z.re * scale, im: z.im * scale })));
  }, [result, p]);

  // Touring: move to the next good prime about once a second.
  const clock = useRef(0);
  useAnimationLoop((dt) => {
    if (counting || good.length < 2) return;
    clock.current += dt;
    if (clock.current < 1.1) return;
    clock.current = 0;
    setWantedP(good[(good.indexOf(p) + 1) % good.length]);
  }, touring);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const [left, right] = panels(width, height, 2, 2);

      // --- the T-plane, drawn in units of 1/√p so the circle has radius 1 ---
      const cx = left.x + left.w / 2;
      const cy = left.y + left.h / 2 + 10;
      const R = Math.min(left.w / 2 - 30, left.h / 2 - 34) / 1.25;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 1.25 * R, cy);
      ctx.lineTo(cx + 1.25 * R, cy);
      ctx.moveTo(cx, cy - 1.25 * R);
      ctx.lineTo(cx, cy + 1.25 * R);
      ctx.stroke();
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'The roots of P(T)', left.x + 10, left.y + 13, COLUMN.curve, 'left', BOLD);
      label(ctx, `circle |T| = 1/√${p}`, cx + 0.74 * R, cy - 0.86 * R, INK.truth);
      for (const [prime, roots] of trail.current.byPrime) {
        if (prime === p) continue;
        for (const z of roots) disc(ctx, cx + R * z.re, cy - R * z.im, 2.5, 'rgba(52, 211, 153, 0.35)');
      }
      if (!singularEverywhere) {
        cross(ctx, cx + R / Math.sqrt(p), cy, INK.muted);
        label(ctx, 'pole 1/p', cx + R / Math.sqrt(p) + 7, cy + 11, INK.dim);
      }
      if (result) {
        const scale = Math.sqrt(p);
        for (const z of result.roots) {
          const x = cx + R * z.re * scale;
          const y = cy - R * z.im * scale;
          const on = Math.abs(Math.hypot(z.re, z.im) * scale - 1) < ON_CIRCLE;
          ctx.strokeStyle = on ? INK.matchSoft : INK.badSoft;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(x, y);
          ctx.stroke();
          disc(ctx, x, y, 6, on ? INK.match : INK.bad);
        }
      } else if (!singularEverywhere) {
        label(ctx, 'counting points…', cx, cy - 1.1 * R, INK.dim, 'center');
      }

      // --- the s-plane ---
      const plot = subPlot(width, height, right, [-0.3, 1.3], [-IM_RANGE, IM_RANGE]);
      drawAxes(ctx, plot, [0, 0.5, 1], [-6, -3, 0, 3, 6], {
        fmtX: (v) => (v === 0.5 ? '½' : String(v)),
        fmtY: (v) => formatFixed(v, 0),
      });
      drawCurve(ctx, plot, [[0.5, -IM_RANGE], [0.5, IM_RANGE]], INK.truth, 1.5, [6, 4]);
      label(ctx, 'The zeros, with T = p^(−s)', right.x + 10, right.y + 13, COLUMN.curve, 'left', BOLD);
      label(ctx, 'Re s = ½', plot.x(0.5) + 6, plot.top + 10, INK.truth);
      if (!singularEverywhere) {
        const period = (2 * Math.PI) / Math.log(p);
        for (let k = Math.ceil(-IM_RANGE / period); k * period <= IM_RANGE; k++) {
          cross(ctx, plot.x(0), plot.y(k * period), INK.muted);
          cross(ctx, plot.x(1), plot.y(k * period), INK.muted);
        }
        // One period, marked at the right-hand edge.
        const bx = plot.x(1.2);
        ctx.strokeStyle = COLUMN.curve;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - 4, plot.y(0));
        ctx.lineTo(bx, plot.y(0));
        ctx.lineTo(bx, plot.y(period));
        ctx.lineTo(bx - 4, plot.y(period));
        ctx.stroke();
        label(ctx, `repeats every 2π/ln ${p} = ${period.toFixed(2)}`, plot.left + plot.width - 6, plot.top + plot.height - 10, COLUMN.curve, 'right');
      }
      if (result) {
        for (const z of result.zeros) {
          disc(ctx, plot.x(z.re), plot.y(z.im), 4, Math.abs(z.re - 0.5) < ON_CIRCLE ? INK.match : INK.bad);
        }
      }
    },
    [result, p, singularEverywhere, key],
  );

  const riemannRef = useCanvas((ctx, width, height) => {
    const x = (t: number) => 16 + ((width - 32) * t) / 52;
    const y = height / 2 + 6;
    ctx.strokeStyle = INK.open;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x(0), y);
    ctx.lineTo(x(52), y);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let t = 0; t <= 50; t += 10) {
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(x(t), y - 4);
      ctx.lineTo(x(t), y + 4);
      ctx.stroke();
      label(ctx, String(t), x(t), y + 15, INK.dim, 'center');
    }
    for (const t of RIEMANN_ZEROS) {
      ctx.strokeStyle = COLUMN.number;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x(t), y, 4.5, 0, 2 * Math.PI);
      ctx.stroke();
    }
    label(
      ctx,
      width < 520 ? 'Riemann’s zeta: first ten zeros along Re s = ½' : 'Riemann’s zeta function: its first ten zeros along the line Re s = ½, by height',
      12,
      13,
      COLUMN.number,
    );
  }, []);

  const choose = (next: number[]) => {
    setF(next);
    clock.current = 0;
  };
  const step = (i: number, delta: number) =>
    choose(
      f.map((c, j) => {
        if (j !== i) return c;
        const next = Math.max(-COEFFICIENT_LIMIT, Math.min(COEFFICIENT_LIMIT, c + delta));
        return j === f.length - 1 && next < 1 ? 1 : next;
      }),
    );

  const preset = PRESETS.find((x) => sameCoefficients(x.f, f));
  const allOn = result !== null && result.deviation < ON_CIRCLE;
  const counted = (k: number): number | null => (job ? (k === 1 ? job.n1 : k === 2 ? n2 : k === 3 ? job.n3 : null) : null);
  const inputs = genus === 1 ? 1 : 2;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[640px] w-full sm:h-[350px]"
        aria-label={
          result
            ? `Left: the ${result.roots.length} roots of the zeta polynomial of y squared equals ${polyToString(f)} modulo ${p}, plotted with the circle of radius one over the square root of ${p}; ${allOn ? 'all of them lie on the circle' : 'not all lie on the circle'}. Right: the corresponding zeros in the s-plane, on the vertical line with real part one half.`
            : 'The roots of the zeta polynomial, once the points have been counted.'
        }
      />
      <div style={{ background: INK.background }} className="border-t border-white/10">
        <canvas
          ref={riemannRef}
          className="block w-full"
          style={{ height: 78 }}
          aria-label="For contrast, the first ten zeros of the Riemann zeta function, at heights between 14 and 50 on its critical line."
        />
        <p className="px-3 pb-2 text-[11px]" style={{ color: INK.dim }}>
          For Riemann’s zeta function the same statement was verified for the first ten trillion zeros or so long before
          it was proved for all of them, in November 2026.
        </p>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Genus 1</span>
          <OptionGroup
            aria-label="Elliptic curve presets"
            options={PRESETS.filter((x) => x.genus === 1).map((x) => ({ value: x.id, label: x.label }))}
            value={preset?.genus === 1 ? preset.id : ''}
            onValueChange={(id) => choose(PRESETS.find((x) => x.id === id)!.f)}
          />
          <ActionButton onClick={() => choose(randomCurve(1))}>Random cubic</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Genus 2</span>
          <OptionGroup
            aria-label="Genus 2 curve presets"
            options={PRESETS.filter((x) => x.genus === 2).map((x) => ({ value: x.id, label: x.label }))}
            value={preset?.genus === 2 ? preset.id : ''}
            onValueChange={(id) => choose(PRESETS.find((x) => x.id === id)!.f)}
          />
          <ActionButton onClick={() => choose(randomCurve(2))}>Random quintic</ActionButton>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            The curve y² = <span className="font-mono text-foreground">{polyToString(f)}</span>: step any coefficient
          </div>
          <div className="flex flex-wrap gap-2">
            {f.map((_, idx) => {
              const i = f.length - 1 - idx;
              const name = i === 0 ? 'constant term' : `coefficient of x to the power ${i}`;
              return (
                <div key={i} className="flex flex-col items-center rounded-md border px-1 py-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => step(i, -1)}
                      aria-label={`Decrease the ${name}`}
                      className="h-7 w-6 rounded text-sm hover:bg-muted"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-mono text-sm font-bold tabular-nums">
                      {f[i] < 0 ? `−${-f[i]}` : f[i]}
                    </span>
                    <button
                      type="button"
                      onClick={() => step(i, 1)}
                      aria-label={`Increase the ${name}`}
                      className="h-7 w-6 rounded text-sm hover:bg-muted"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{i === 0 ? '1' : power('x', i)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">The prime p (rose: the curve is singular there)</div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Prime">
            {PRIMES.map((q) => {
              const ok = good.includes(q);
              const active = ok && q === p;
              return (
                <button
                  key={q}
                  type="button"
                  disabled={!ok}
                  onClick={() => {
                    setWantedP(q);
                    setTouring(false);
                  }}
                  aria-pressed={active}
                  title={ok ? undefined : `The curve is singular modulo ${q}`}
                  className={`h-8 min-w-8 rounded-md border px-1.5 font-mono text-xs ${
                    active ? 'border-primary bg-primary text-primary-foreground' : ok ? 'hover:bg-muted' : ''
                  }`}
                  style={ok ? undefined : { color: INK.bad, borderColor: INK.badSoft }}
                >
                  {q}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <ActionButton primary onClick={() => setTouring((t) => !t)} disabled={good.length < 2}>
            {touring ? 'Pause' : 'Play through the primes'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              trail.current = { key, byPrime: new Map() };
              setTouring(false);
              setWantedP(good[0] ?? 3);
              setVersion((v) => v + 1);
            }}
          >
            Reset
          </ActionButton>
        </div>

        {singularEverywhere || !job ? (
          <DemoCallout tone="rose">
            This right-hand side is singular modulo every prime on the list: it has a repeated root already, or its
            discriminant is divisible by all of them. Change a coefficient.
          </DemoCallout>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={formatCount(job.n1)} label={`N_1: points with coordinates modulo ${p}, counted`} tone="amber" />
              <DemoStat
                value={n2 !== null ? formatCount(n2) : `${Math.floor((100 * job.counter.xDone) / job.counter.field.q)}%`}
                label={`N_2: points over the field with ${formatCount(p * p)} elements, counted`}
                tone="amber"
              />
              <DemoStat
                value={result ? (result.deviation < 1e-12 ? '0' : result.deviation.toExponential(1).replace('-', '−')) : '…'}
                label={`largest gap between √${p}·|T| and 1 over the ${2 * genus} roots`}
                tone="emerald"
                alarming={result !== null && !allOn}
              />
              <DemoStat
                value={result ? formatCount(result.order) : '…'}
                label={genus === 1 ? 'P(1): it equals N_1' : 'P(1): the size of the Jacobian of the curve'}
              />
            </div>

            {result && (
              <DemoCallout tone={allOn ? 'emerald' : 'rose'}>
                P(T) = <span className="font-mono">{ascending(result.P)}</span>, built from{' '}
                {genus === 1 ? 'the one count' : 'the two counts'} above. Its {2 * genus} roots have absolute values{' '}
                {result.roots.map((z) => Math.hypot(z.re, z.im).toFixed(6)).join(', ')}, and 1/√{p} ={' '}
                {(1 / Math.sqrt(p)).toFixed(6)}.{' '}
                {allOn
                  ? 'Every root is on the circle, so every zero is on the line Re s = ½.'
                  : 'A root is off the circle. That should be impossible for a smooth curve.'}
              </DemoCallout>
            )}

            {result && (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full border-collapse font-mono text-xs">
                  <thead>
                    <tr className="text-right text-muted-foreground">
                      <th className="px-2 py-1 text-left font-sans font-normal">field size</th>
                      <th className="px-2 py-1 font-sans font-normal">points predicted by P(T)</th>
                      <th className="px-2 py-1 font-sans font-normal">points counted</th>
                      <th className="px-2 py-1 text-left font-sans font-normal" />
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4].map((k) => {
                      const c = counted(k);
                      const agrees = c !== null && BigInt(c) === result.predicted[k];
                      return (
                        <tr key={k} className="border-t text-right">
                          <td className="whitespace-nowrap px-2 py-1 text-left">
                            {power(p, k)}
                            {k > 1 && ` = ${formatCount(p ** k)}`}
                          </td>
                          <td className="px-2 py-1" style={{ color: COLUMN.curve }}>
                            {formatBig(result.predicted[k])}
                          </td>
                          <td className="px-2 py-1" style={{ color: COLUMN.number }}>
                            {c !== null ? formatCount(c) : k === 2 ? 'counting…' : '—'}
                          </td>
                          <td
                            className="whitespace-nowrap px-2 py-1 text-left font-sans font-semibold"
                            style={{ color: c === null ? INK.muted : k <= inputs ? INK.dim : agrees ? INK.match : INK.bad }}
                          >
                            {c === null ? (k === 2 ? '' : 'too many to try') : k <= inputs ? 'used to build P(T)' : agrees ? 'agree' : 'differ'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <DemoNote>
          Amber numbers are counted by trying every x in the field and asking whether the right-hand side is a square;
          one point at infinity is added. Violet is everything deduced from those counts. Green dots are roots that lie
          on the dashed circle (to nine decimal places), rose would be roots that do not; faint dots are the roots
          already found at other primes, which all fit one circle because the left chart is drawn in units of 1/√p.
          Crosses mark the poles of the zeta function. Counts over the field with p³ elements are checked by brute
          force for p up to {CUBIC_CHECK_LIMIT}. Catalogue curves with a term in y on the left are shown after completing
          the square, which does not change the counts for odd p.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
