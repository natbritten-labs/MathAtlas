'use client';

import React, { useMemo, useState } from 'react';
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
import {
  type IdentityId,
  FORM_IDENTITIES,
  convolutionTerms,
  dimCuspForms,
  dimModularForms,
  divisorIdentity,
  divisors,
  identitySides,
  monomialBasis,
  sigma,
} from '@/lib/langlands/modular';
import { bigMul, deltaSeries, eisenstein } from '@/lib/langlands/qseries';
import { INK, drawAxes, label, makePlot, pointerPos, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * Top: the dimension of the space of level 1 modular forms of each weight,
 * one block per monomial in E₄ and E₆. Bottom: an identity machine. Where the
 * space is one-dimensional, two forms built in different ways must agree, and
 * the two q-expansions are computed independently and compared term by term.
 */

const MAX_WEIGHT = 48;
const MAX_N = 200;
const CHART_HEIGHT = 230;
const MARGIN = { left: 44, right: 12, top: 16, bottom: 38 };
const X_RANGE: [number, number] = [-1.5, MAX_WEIGHT + 1.5];
const TABLE_ROWS = 7;
const SWEEP_PER_SECOND = 90;

const SKY = 'text-sky-400';
const AMBER = 'text-amber-400';
const EMERALD = 'text-emerald-400';

/** A whole number with thousands separators and a true minus sign. */
function formatBig(x: bigint): string {
  const negative = x < BigInt(0);
  const digits = (negative ? -x : x).toString();
  return (negative ? '−' : '') + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** "1³ + 2³ + 3³ + 6³", shortened in the middle when there are many divisors. */
function powerSum(divs: number[], power: number): string {
  const terms = divs.map((d) => `${d}${superscript(power)}`);
  if (terms.length <= 6) return terms.join(' + ');
  return `${terms.slice(0, 3).join(' + ')} + … + ${terms.slice(-2).join(' + ')}`;
}

function Monomial({ a, b }: { a: number; b: number }) {
  if (a === 0 && b === 0) return <>1</>;
  return (
    <>
      {a > 0 && (
        <>
          E₄{a > 1 && <sup>{a}</sup>}
        </>
      )}
      {b > 0 && (
        <>
          E₆{b > 1 && <sup>{b}</sup>}
        </>
      )}
    </>
  );
}

const IDENTITY_LABELS: Record<IdentityId, string> = {
  w8: 'E₄² = E₈',
  w10: 'E₄E₆ = E₁₀',
  w12: 'E₄³ − E₆² = 1728 Δ',
  w14: 'E₄²E₆ = E₁₄',
};

function Sub({ children }: { children: React.ReactNode }) {
  return <sub>{children}</sub>;
}

/** The convolution Σ σ_j(m) σ_k(n − m), written out with its first few terms. */
function ConvolutionLine({ j, k, n, total }: { j: number; k: number; n: number; total: bigint }) {
  const terms = convolutionTerms(j, k, n);
  const shown = terms.length <= 4 ? terms.map((_, i) => i + 1) : [1, 2, 3];
  return (
    <p>
      The sum over the ways of splitting n = m + (n − m):{' '}
      {terms.length === 0 ? (
        <>there are none, so the sum is 0.</>
      ) : (
        <>
          {shown.map((m, i) => (
            <span key={m} className="whitespace-nowrap">
              {i > 0 && ' + '}σ<Sub>{j}</Sub>({m})σ<Sub>{k}</Sub>({n - m})
            </span>
          ))}
          {terms.length > shown.length && <> + … + σ<Sub>{j}</Sub>({n - 1})σ<Sub>{k}</Sub>(1)</>} ={' '}
          {shown.map((m, i) => (
            <span key={m} className="whitespace-nowrap">
              {i > 0 && ' + '}
              {formatBig(sigma(j, m))} × {formatBig(sigma(k, n - m))}
            </span>
          ))}
          {terms.length > shown.length && ' + …'} = <strong>{formatBig(total)}</strong>.
        </>
      )}
    </p>
  );
}

export function TooFewForms() {
  const [weight, setWeight] = useState(8);
  const [id, setId] = useState<IdentityId>('w8');
  const [n, setN] = useState(6);
  const [checked, setChecked] = useState(-1);
  const [sweeping, setSweeping] = useState(false);

  const identity = FORM_IDENTITIES.find((f) => f.id === id)!;
  const sides = useMemo(() => identitySides(id, MAX_N), [id]);
  // the pieces of the weight 12 identity, shown separately
  const pieces = useMemo(() => {
    if (id !== 'w12') return null;
    const e4 = eisenstein(4, MAX_N);
    const e6 = eisenstein(6, MAX_N);
    return { cube: bigMul(bigMul(e4, e4, MAX_N), e4, MAX_N), square: bigMul(e6, e6, MAX_N), tau: deltaSeries(MAX_N) };
  }, [id]);

  useAnimationLoop((dt) => {
    const next = Math.min(MAX_N, checked + Math.max(1, Math.round(dt * SWEEP_PER_SECOND)));
    setChecked(next);
    if (next >= MAX_N) setSweeping(false);
  }, sweeping);

  const chooseIdentity = (next: IdentityId) => {
    setId(next);
    setWeight(FORM_IDENTITIES.find((f) => f.id === next)!.weight);
    setChecked(-1);
    setSweeping(false);
  };

  const dim = dimModularForms(weight);
  const cuspDim = dimCuspForms(weight);
  const basis = monomialBasis(weight);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, [0, 5.6], MARGIN);
      drawAxes(ctx, plot, [0, 12, 24, 36, 48], [0, 1, 2, 3, 4, 5], {
        xLabel: 'weight k',
        yLabel: 'dim M_k',
      });
      for (let k = 0; k <= MAX_WEIGHT; k += 2) {
        const d = dimModularForms(k);
        const cusp = dimCuspForms(k);
        const x0 = plot.x(k - 0.78);
        const x1 = plot.x(k + 0.78);
        const selected = k === weight;
        if (selected) {
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(plot.x(k - 1), plot.top, plot.x(k + 1) - plot.x(k - 1), plot.height);
        }
        for (let j = 0; j < d; j++) {
          const yTop = plot.y(j + 1) + 1.5;
          const yBottom = plot.y(j) - 1.5;
          // cusp forms below, the one form with a constant term on top
          ctx.fillStyle = j < cusp ? 'rgba(56, 189, 248, 0.42)' : INK.automorphic;
          ctx.fillRect(x0, yTop, x1 - x0, yBottom - yTop);
        }
        if (d === 0) label(ctx, '0', plot.x(k), plot.y(0) - 9, INK.dim, 'center');
        if (selected) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(plot.x(k - 1), plot.top, plot.x(k + 1) - plot.x(k - 1), plot.height);
          label(ctx, `k = ${k}`, Math.min(Math.max(plot.x(k), plot.left + 24), plot.left + plot.width - 24), plot.top - 7, INK.accent, 'center');
        }
      }
    },
    [weight],
  );

  const pickWeight = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const plot = makePlot(w, CHART_HEIGHT, X_RANGE, [0, 5.6], MARGIN);
    const k = 2 * Math.round(plot.xInv(px) / 2);
    setWeight(Math.max(0, Math.min(MAX_WEIGHT, k)));
  };

  // the window of the coefficient table around n
  const first = Math.max(0, Math.min(MAX_N - TABLE_ROWS + 1, n - 3));
  const rows = Array.from({ length: TABLE_ROWS }, (_, i) => first + i);
  const mismatches = sides.left.reduce((acc, v, i) => acc + (i <= checked && v !== sides.right[i] ? 1 : 0), 0);
  const equalAtN = sides.left[n] === sides.right[n];
  const divs = divisors(n);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: CHART_HEIGHT }}
        aria-label="Bar chart of the dimension of the space of level 1 modular forms of each even weight from 0 to 48"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pickWeight(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType !== 'mouse') pickWeight(e);
        }}
      />
      <DemoControls>
        <LabeledSlider
          label="Weight k"
          value={weight}
          min={0}
          max={MAX_WEIGHT}
          step={2}
          onValueChange={setWeight}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={dim} label={`dimension of M_${weight}: all level 1 forms of weight ${weight}`} tone="cyan" />
          <DemoStat value={cuspDim} label={`dimension of S_${weight}: the cusp forms among them`} tone="cyan" />
          <div className="col-span-2">
            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-lg font-bold text-module">
              {basis.length === 0 ? (
                <span>none</span>
              ) : (
                basis.map(({ a, b }) => (
                  <span key={`${a}-${b}`}>
                    <Monomial a={a} b={b} />
                  </span>
                ))
              )}
            </div>
            <div className="text-[10px] leading-tight text-muted-foreground">
              a basis: every product of copies of E₄ and E₆ with total weight {weight}
            </div>
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="mb-3 text-sm font-semibold">The identity machine</div>
          <OptionGroup<IdentityId>
            aria-label="Identity to check"
            value={id}
            onValueChange={chooseIdentity}
            options={FORM_IDENTITIES.map((f) => ({ value: f.id, label: `${IDENTITY_LABELS[f.id]} (weight ${f.weight})` }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <LabeledSlider label="Coefficient of qⁿ: n" value={n} min={1} max={MAX_N} onValueChange={setN} />
          <div className="flex flex-wrap gap-2">
            <ActionButton
              primary
              onClick={() => {
                setChecked(-1);
                setSweeping(true);
              }}
            >
              Check all n ≤ {MAX_N}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setSweeping(false);
                setChecked(-1);
              }}
              disabled={checked < 0}
            >
              Reset
            </ActionButton>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">n</th>
                <th className="px-3 py-1.5 font-medium">
                  coefficient of qⁿ in <span className={SKY}>{identity.left}</span>
                </th>
                <th className="px-3 py-1.5 font-medium">
                  in <span className={SKY}>{identity.right}</span>
                </th>
                <th className="px-3 py-1.5 text-center font-medium">equal?</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const same = sides.left[row] === sides.right[row];
                return (
                  <tr
                    key={row}
                    className={row === n ? 'bg-primary/15' : undefined}
                    onClick={() => row >= 1 && setN(row)}
                  >
                    <td className="px-3 py-1 text-left text-muted-foreground">{row}</td>
                    <td className={`px-3 py-1 ${same ? EMERALD : SKY}`}>{formatBig(sides.left[row])}</td>
                    <td className={`px-3 py-1 ${same ? EMERALD : SKY}`}>{formatBig(sides.right[row])}</td>
                    <td className={`px-3 py-1 text-center font-bold ${same ? EMERALD : 'text-rose-400'}`}>
                      {same ? '=' : '≠'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div>
          <div className="flex flex-wrap gap-[3px]" role="group" aria-label="One cell per coefficient; select a cell to inspect it">
            {sides.left.map((v, i) => {
              const known = i <= checked;
              const same = v === sides.right[i];
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`n = ${i}`}
                  title={`n = ${i}`}
                  onClick={() => i >= 1 && setN(i)}
                  className={`h-2.5 w-2.5 rounded-[2px] ${
                    known ? (same ? 'bg-emerald-400' : 'bg-rose-400') : 'bg-sky-400/25'
                  } ${i === n ? 'ring-2 ring-primary ring-offset-1 ring-offset-background' : ''}`}
                />
              );
            })}
          </div>
          <div className="mt-1.5 text-[10px] text-muted-foreground">
            One cell for each coefficient from n = 0 to {MAX_N}; a cell turns green when the two sides have been
            compared and agree.
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat
            value={checked < 0 ? '—' : `${checked + 1} / ${MAX_N + 1}`}
            label="coefficients compared in the sweep"
            tone={checked >= MAX_N && mismatches === 0 ? 'emerald' : undefined}
          />
          <DemoStat value={checked < 0 ? '—' : mismatches} label="disagreements found" alarming={mismatches > 0} tone="emerald" />
          <DemoStat
            value={dimModularForms(identity.weight)}
            label={`dimension of M_${identity.weight}, the space both sides live in`}
            tone="cyan"
          />
        </div>

        <DemoCallout tone={equalAtN ? 'emerald' : 'rose'}>
          <div className="space-y-2">
            <p>
              <span className={AMBER}>What this says about the whole number n = {n}.</span> Its divisors are{' '}
              {divs.join(', ')}.
            </p>
            {id === 'w8' &&
              (() => {
                const detail = divisorIdentity(8, n);
                return (
                  <>
                    <p>
                      σ<Sub>3</Sub>({n}) = {powerSum(divs, 3)} = <strong>{formatBig(sigma(3, n))}</strong>, and σ
                      <Sub>7</Sub>({n}) = {powerSum(divs, 7)} = <strong>{formatBig(sigma(7, n))}</strong>.
                    </p>
                    <ConvolutionLine j={3} k={3} n={n} total={detail.convolution} />
                    <p>
                      Comparing coefficients of qⁿ in E₄² = E₈ gives σ<Sub>7</Sub>(n) = σ<Sub>3</Sub>(n) + 120 × the
                      sum:{' '}
                      <span className={`font-mono ${detail.left === detail.right ? EMERALD : 'text-rose-400'}`}>
                        {formatBig(detail.left)} {detail.left === detail.right ? '=' : '≠'} {formatBig(sigma(3, n))} +
                        120 × {formatBig(detail.convolution)}
                      </span>
                      .
                    </p>
                  </>
                );
              })()}
            {id === 'w10' &&
              (() => {
                const detail = divisorIdentity(10, n);
                return (
                  <>
                    <p>
                      σ<Sub>3</Sub>({n}) = <strong>{formatBig(sigma(3, n))}</strong>, σ<Sub>5</Sub>({n}) ={' '}
                      {powerSum(divs, 5)} = <strong>{formatBig(sigma(5, n))}</strong>, and σ<Sub>9</Sub>({n}) ={' '}
                      {powerSum(divs, 9)} = <strong>{formatBig(sigma(9, n))}</strong>.
                    </p>
                    <ConvolutionLine j={3} k={5} n={n} total={detail.convolution} />
                    <p>
                      Comparing coefficients of qⁿ in E₄E₆ = E₁₀ gives 11 σ<Sub>9</Sub>(n) = 21 σ<Sub>5</Sub>(n) − 10 σ
                      <Sub>3</Sub>(n) + 5040 × the sum:{' '}
                      <span className={`font-mono ${detail.left === detail.right ? EMERALD : 'text-rose-400'}`}>
                        {formatBig(detail.left)} {detail.left === detail.right ? '=' : '≠'} 21 ×{' '}
                        {formatBig(sigma(5, n))} − 10 × {formatBig(sigma(3, n))} + 5040 ×{' '}
                        {formatBig(detail.convolution)}
                      </span>
                      .
                    </p>
                  </>
                );
              })()}
            {id === 'w12' && pieces && (
              <>
                <p>
                  The coefficient of qⁿ in E₄³ is <span className="font-mono">{formatBig(pieces.cube[n])}</span> and
                  in E₆² it is <span className="font-mono">{formatBig(pieces.square[n])}</span>. Both are built from
                  sums of cubes and fifth powers of divisors of the numbers up to {n}.
                </p>
                <p>
                  Multiplying out the product q ∏ (1 − q<sup>m</sup>)<sup>24</sup> gives the coefficient τ({n}) ={' '}
                  <strong>{formatBig(pieces.tau[n])}</strong>, with no divisors in sight. Yet the difference of the
                  first two is exactly 1728 times it:{' '}
                  <span className={`font-mono ${equalAtN ? EMERALD : 'text-rose-400'}`}>
                    {formatBig(pieces.cube[n])} − ({formatBig(pieces.square[n])}) {equalAtN ? '=' : '≠'} 1728 ×{' '}
                    {formatBig(pieces.tau[n])}
                  </span>
                  .
                </p>
              </>
            )}
            {id === 'w14' && (
              <>
                <p>
                  σ<Sub>13</Sub>({n}) = {powerSum(divs, 13)} = <strong>{formatBig(sigma(13, n))}</strong>.
                </p>
                <p>
                  Multiplying the three series E₄ · E₄ · E₆ mixes cubes and fifth powers of divisors of every number
                  up to {n}. The coefficient of qⁿ that comes out is −24 σ<Sub>13</Sub>(n):{' '}
                  <span className={`font-mono ${equalAtN ? EMERALD : 'text-rose-400'}`}>
                    {formatBig(sides.left[n])} {equalAtN ? '=' : '≠'} −24 × {formatBig(sigma(13, n))}
                  </span>
                  .
                </p>
              </>
            )}
          </div>
        </DemoCallout>
        <DemoNote>
          In the chart each block is one basis form: pale blocks are cusp forms, the bright block on top is the one
          form with a non-zero constant term. In the machine, the two sides are computed separately with exact whole
          numbers: the left by multiplying q-series, the right from divisor sums (or, for Δ, from the infinite
          product). {dimModularForms(identity.weight) === 1
            ? `M_${identity.weight} is one-dimensional and both sides start with 1, so they have no choice but to be equal.`
            : 'M_12 is two-dimensional, but E₄³ − E₆² has no constant term, and the cusp forms of weight 12 are one-dimensional: every one is a multiple of Δ.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
