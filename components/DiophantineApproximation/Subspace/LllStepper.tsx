'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { approximationLattice, lll, lllSnapshots, norm2, simultaneousRecords, vectorApproximation } from '@/lib/diophantine/subspace';
import { log10Big } from '@/lib/diophantine/approx';
import { short } from '../shared/NumberPicker';
import { superscript } from '../shared/canvas';
import { SETS } from './sets';

/**
 * Lattice reduction finds simultaneous approximations without searching. The rows
 * (1, Cα₁, …, Cαₙ), (0, C, 0, …), … span a lattice; a short vector (q, C(qα₁ − p₁), …) has q small
 * and every qαᵢ near a whole number. LLL (Lenstra, Lenstra and Lovász, 1982) reaches a short vector
 * by size reductions and swaps, shown one at a time here.
 */

const K_MIN = 2;
const K_MAX = 24;
const BRUTE_CAP = 100_000;

export function LllStepper() {
  const [setId, setSetId] = useState(SETS[0].id);
  const [k, setK] = useState(8);
  const [step, setStep] = useState(Number.MAX_SAFE_INTEGER);
  const set = SETS.find((s) => s.id === setId) ?? SETS[0];
  const alphas = useMemo(() => set.values(), [set]);

  const run = useMemo(() => {
    const lattice = approximationLattice(alphas, k);
    const { steps } = lll(lattice);
    return { steps, snaps: lllSnapshots(lattice, steps) };
  }, [alphas, k]);
  const i = Math.min(step, run.steps.length);
  const basis = run.snaps[i];
  const done = i === run.steps.length;
  const last = i > 0 ? run.steps[i - 1] : null;

  // The best vector of the current basis, by the approximation its first coordinate gives.
  const best = basis
    .map((v) => vectorApproximation(alphas, v))
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => a.dirichletRatio - b.dirichletRatio)[0];

  // Keyed on the bigint q, not the result object, so the search does not rerun on every render.
  const bestQ = best?.q ?? null;
  const brute = useMemo(() => {
    if (!done || bestQ === null || bestQ > BigInt(BRUTE_CAP)) return null;
    const recs = simultaneousRecords(alphas, Number(bestQ));
    return recs[recs.length - 1];
  }, [done, bestQ, alphas]);

  const changeK = (v: number) => {
    setK(Math.round(v));
    setStep(Number.MAX_SAFE_INTEGER);
  };
  const changeSet = (id: string) => {
    setSetId(id);
    setStep(Number.MAX_SAFE_INTEGER);
  };

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="overflow-x-auto rounded-lg border bg-muted/20 p-3">
          <table className="w-full font-mono text-xs">
            <tbody>
              {basis.map((v, r) => {
                const changed = last && last.k === r;
                const swapped = last?.kind === 'swap' && last.k - 1 === r;
                return (
                  <tr key={r} className={changed || swapped ? 'text-module' : 'text-foreground/85'}>
                    <td className="pr-2 text-muted-foreground">b{r + 1}</td>
                    {v.map((x, c) => (
                      <td key={c} className="px-2 py-0.5 text-right tabular-nums">
                        {short(x)}
                      </td>
                    ))}
                    <td className="pl-3 text-right text-muted-foreground">|b|² ≈ 10{superscript(Math.round(log10Big(norm2(v) || BigInt(1))))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${i} / ${run.steps.length}`} label="steps taken" />
          <DemoStat value={last ? (last.kind === 'swap' ? `swap b${last.k}, b${last.k + 1}` : `b${last.k + 1} − ${short(last.factor ?? BigInt(0))}·b${(last.j ?? 0) + 1}`) : 'start'} label="last step" />
          <DemoStat value={best ? short(best.q) : '—'} label="best q in the basis" tone="teal" />
          <DemoStat value={best ? best.dirichletRatio.toFixed(3) : '—'} label={`q^(1/${alphas.length})·max‖qαᵢ‖`} tone="teal" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="numbers" value={setId} onValueChange={changeSet} options={SETS.map((s) => ({ value: s.id, label: s.label }))} />
        <LabeledSlider label="weight C = 10^k" min={K_MIN} max={K_MAX} value={k} displayValue={`k = ${k}`} onValueChange={changeK} />
        <LabeledSlider label="step" min={0} max={Math.max(1, run.steps.length)} value={i} onValueChange={(v) => setStep(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setStep(0)}>Start</ActionButton>
          <ActionButton onClick={() => setStep(Math.max(0, i - 1))} disabled={i === 0}>
            Back
          </ActionButton>
          <ActionButton primary onClick={() => setStep(Math.min(run.steps.length, i + 1))} disabled={done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setStep(run.steps.length)} disabled={done}>
            Finish
          </ActionButton>
        </div>
        <DemoCallout tone={done ? 'teal' : undefined}>
          {i === 0 ? (
            <>
              The starting basis: the first row carries C·αᵢ rounded, the others are C on the diagonal. Every row is about C = 10{superscript(k)} long. Step
              through the reduction and watch the rows shrink.
            </>
          ) : !done ? (
            <>
              {last?.kind === 'swap'
                ? 'A swap: the shorter row moves forward, so later rows can be reduced against it.'
                : 'A size reduction: subtract a whole multiple of an earlier row to make this one shorter, like one step of Euclid’s algorithm.'}{' '}
              The best denominator in the basis so far is {best ? short(best.q) : 'none'}.
            </>
          ) : brute ? (
            <>
              Reduced in {run.steps.length} steps. LLL’s q = {short(best!.q)} scores {best!.dirichletRatio.toFixed(3)}; checking every q up to it one by one,
              the best is q = {short(brute.q)} with {brute.dirichletRatio.toFixed(3)}. {brute.q === best!.q ? 'LLL found the record itself.' : 'LLL found a good q, if not always the very best, without the search.'}
            </>
          ) : (
            <>
              Reduced in {run.steps.length} steps, to q = {best ? short(best.q) : '—'} with score {best ? best.dirichletRatio.toFixed(3) : '—'}. That is
              beyond the {BRUTE_CAP.toLocaleString('en-US')} values of q this demo will check one by one, and a search grows with q while LLL needed only{' '}
              {run.steps.length} operations on vectors.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          LLL with δ = 3/4 in exact rational arithmetic. Its guarantee is weak in theory (a vector within a factor 2<sup>(n−1)/2</sup> of the shortest), but in small
          dimensions it is nearly always much better. The same reduction cuts Baker’s enormous bounds down to a search a computer can finish; see Thue
          Equations and Linear Forms in Logarithms.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
