'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { decimalExponents, largestSUnit, smoothNumbers, sUnitSolutions } from '@/lib/diophantine/subspace';
import { numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker } from '../shared/NumberPicker';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, superscript, useCanvas } from '../shared/canvas';

/**
 * Two consequences of the subspace theorem and its p-adic relatives, computed live.
 * S-unit equations: a + b = c in coprime numbers built only from the primes in S has finitely many
 * solutions (Mahler 1933 for three terms; the subspace theorem for longer sums), and the cumulative
 * count visibly stops. Ridout: fractions p/10ᵏ approximate an algebraic number to exponent 1 + ε only
 * finitely often.
 */

type Tab = 'sunit' | 'ridout';
const PRIMES = [2, 3, 5, 7, 11, 13] as const;
/** Pairs of smooth numbers are tried exhaustively; beyond this many the range is trimmed. */
const SMOOTH_CAP = 2500;

export function SubspaceUses() {
  const [tab, setTab] = useState<Tab>('sunit');
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="application"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'sunit', label: 'S-unit equations' },
            { value: 'ridout', label: 'Decimal approximations (Ridout)' },
          ]}
        />
      </DemoControls>
      {tab === 'sunit' ? <SUnitPanel /> : <RidoutPanel />}
    </DemoFrame>
  );
}

function factorOver(n: number, primes: readonly number[]): string {
  if (n === 1) return '1';
  const parts: string[] = [];
  for (const p of primes) {
    let e = 0;
    while (n % p === 0) {
      n /= p;
      e++;
    }
    if (e) parts.push(e > 1 ? `${p}${superscript(e)}` : String(p));
  }
  return parts.join('·');
}

function SUnitPanel() {
  const [on, setOn] = useState<Record<number, boolean>>({ 2: true, 3: true, 5: true, 7: false, 11: false, 13: false });
  const [logN, setLogN] = useState(9);
  const primes = PRIMES.filter((p) => on[p]);
  const requested = 10 ** logN;

  const data = useMemo(() => {
    if (!primes.length) return { sols: [] as [number, number, number][], N: requested, trimmed: false };
    const smooth = smoothNumbers(primes, requested);
    const trimmed = smooth.length > SMOOTH_CAP;
    const N = trimmed ? smooth[SMOOTH_CAP - 1] : requested;
    return { sols: sUnitSolutions(primes, N), N, trimmed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primes.join(','), requested]);
  const { sols, N, trimmed } = data;
  const top = largestSUnit(sols);
  const sorted = [...sols].sort((a, b) => a[2] - b[2]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.max(1, Math.log10(N));
      const yMax = Math.max(4, Math.ceil(sorted.length * 1.15));
      const plot = makePlot(width, height, [0, xMax], [0, yMax], { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, xMax, 5).filter((t) => Number.isInteger(t)), niceTicks(0, yMax, 4), {
        xLabel: 'c',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => String(Math.round(v)),
      });
      const pts: [number, number][] = [[0, 0]];
      sorted.forEach((s, i) => {
        const x = Math.log10(s[2]);
        pts.push([x, i], [x, i + 1]);
      });
      pts.push([xMax, sorted.length]);
      drawCurve(ctx, plot, pts, INK.convergent, 2);
      sorted.forEach((s, i) => disc(ctx, plot.x(Math.log10(s[2])), plot.y(i + 1), 2.5, INK.convergent));
      if (top) label(ctx, `${top[0]} + ${top[1]} = ${top[2]}`, plot.x(Math.log10(top[2])), plot.y(sorted.length) - 12, INK.target, 'right');
    },
    [sorted, N, top]
  );

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,250px)]">
        <canvas ref={ref} className="h-[270px] w-full rounded" role="img" aria-label="Cumulative count of S-unit solutions" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={sols.length} label={`solutions with c ≤ ${Number(N).toExponential(1)}`} tone="teal" />
            <DemoStat value={top ? top[2].toLocaleString('en-US') : '—'} label="largest c found" />
          </div>
          <ul className="space-y-0.5 font-mono text-xs text-foreground/85">
            {sorted.slice(-5).reverse().map(([a, b, c]) => (
              <li key={`${a}+${b}=${c}`}>
                {factorOver(a, primes)} + {factorOver(b, primes)} = {factorOver(c, primes)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRIMES.map((p) => (
            <ToggleButton key={p} pressed={!!on[p]} onPressedChange={(v) => setOn((prev) => ({ ...prev, [p]: v }))}>
              {p}
            </ToggleButton>
          ))}
        </div>
        <LabeledSlider label="search up to c = 10^k" min={1} max={12} step={0.5} value={logN} displayValue={`k = ${logN}`} onValueChange={setLogN} />
        <Legend>
          <Key colour={INK.convergent}>number of solutions with c up to the axis value</Key>
        </Legend>
        <DemoCallout tone={sols.length ? 'teal' : undefined}>
          {!primes.length
            ? 'Switch on at least one prime.'
            : sols.length === 0
              ? 'With these primes, no a + b = c in coprime S-units fits under the limit. Add the prime 2: one of a, b, c must be even.'
              : `${sols.length} solutions in numbers built from ${primes.join(', ')}, the largest ${top![0]} + ${top![1]} = ${top![2]}. Raise the limit and the staircase stops climbing: there are only finitely many, whatever the limit.${primes.join(',') === '2,3,5,7' && sols.length === 63 ? ' These are the 63 that de Weger proved, in 1987, are all there are.' : ''}`}
          {trimmed ? ` The search was trimmed to c ≤ ${Number(N).toExponential(1)} to stay responsive.` : ''}
        </DemoCallout>
        <DemoNote>
          An S-unit here is a positive whole number whose prime factors all lie in S. Every pair of S-units up to the limit is tried. For a + b = c this
          finiteness goes back to Mahler (1933), with explicit bounds later from Baker’s method; for sums of more terms it needs the subspace theorem, and then no bound on
          the size of the solutions is known. The abc conjecture would say more: see the abc Conjecture module.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const RIDOUT_OPTIONS: readonly NumberId[] = ['sqrt2', 'cbrt2', 'plastic', 'root4of2', 'pi'];
const DIGITS = 400;

function RidoutPanel() {
  const [id, setId] = useState<NumberId>('cbrt2');
  const [base, setBase] = useState(10);
  const [eps, setEps] = useState(0.2);
  const steps = useMemo(() => decimalExponents(numberValue(id, DIGITS), base, 300), [id, base]);
  const beat = steps.filter((s) => s.exponent > 1 + eps);
  const lastBeat = beat[beat.length - 1];
  const K = steps.length ? steps[steps.length - 1].k : 1;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, K], [1, 2.2], { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, K, 5), [1, 1.4, 1.8, 2.2], { xLabel: `k, for the fraction p/${base}ᵏ`, fmtY: (v) => v.toFixed(1) });
      drawCurve(ctx, plot, [[0, 1 + eps], [K, 1 + eps]], INK.bound, 1.5, [5, 4]);
      label(ctx, `1 + ε = ${(1 + eps).toFixed(2)}`, plot.left + plot.width - 4, plot.y(1 + eps) - 10, INK.bound, 'right');
      for (const s of steps) {
        const y = Math.min(2.18, s.exponent);
        disc(ctx, plot.x(s.k), plot.y(y), s.exponent > 1 + eps ? 3.5 : 2, s.exponent > 1 + eps ? INK.target : INK.convergent);
      }
    },
    [steps, eps, K, base]
  );

  const algebraic = id !== 'pi';
  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[270px] w-full rounded" role="img" aria-label="Exponent achieved by each decimal approximation" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={steps.length} label={`fractions p/${base}ᵏ checked`} />
          <DemoStat value={beat.length} label={`beat exponent ${(1 + eps).toFixed(2)}`} tone="teal" />
          <DemoStat value={lastBeat ? `k = ${lastBeat.k}` : '—'} label="the last one" />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={RIDOUT_OPTIONS} />
        <OptionGroup
          aria-label="base"
          value={base}
          onValueChange={setBase}
          options={[
            { value: 10, label: 'decimals, 10ᵏ' },
            { value: 2, label: 'binary, 2ᵏ' },
            { value: 6, label: '6ᵏ' },
          ]}
        />
        <LabeledSlider label="ε" min={0.02} max={1} step={0.01} value={eps} displayValue={eps.toFixed(2)} onValueChange={setEps} tone="rose" />
        <Legend>
          <Key colour={INK.convergent}>exponent of the best p/{base}ᵏ</Key>
          <Key colour={INK.target}>beats 1 + ε</Key>
          <Key colour={INK.bound} dashed>
            1 + ε
          </Key>
        </Legend>
        <DemoCallout tone={algebraic ? 'teal' : undefined}>
          {beat.length === 0
            ? `No fraction p/${base}ᵏ beats exponent ${(1 + eps).toFixed(2)} at all for k up to ${K}.`
            : `${beat.length} of the ${steps.length} fractions beat exponent ${(1 + eps).toFixed(2)}, the last at k = ${lastBeat.k}; the rest crowd down towards 1. `}
          {algebraic
            ? beat.length
              ? 'Ridout’s theorem says the bright points stop for good, for any ε, because the number is algebraic. It does not say where: that is the ineffective part.'
              : 'Lower ε and the early fractions start to qualify; Ridout’s theorem says only finitely many ever will.'
            : 'π is not algebraic, so Ridout’s theorem says nothing here, though the picture looks just the same.'}
        </DemoCallout>
        <DemoNote>
          For each k the nearest fraction p/{base}ᵏ is found exactly from {DIGITS} digits, and its exponent is −log|α − p/{base}ᵏ| / log {base}ᵏ. Any α has
          exponent at least 1 here, since the nearest p/{base}ᵏ is within half of 1/{base}ᵏ. Ridout (1957) proved that for algebraic α, fractions whose
          denominators use only a fixed set of primes beat 1 + ε only finitely often: Roth’s theorem with p-adic distances.
        </DemoNote>
      </DemoControls>
    </>
  );
}
