'use client';

import React, { useMemo } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bigToNumber, derangements, factorial, formatBig } from '@/lib/set-theory/counting';
import { countDerangementsBruteForce, factorialOverE, inclusionExclusionTerms, type InclusionExclusionTerm } from '@/lib/set-theory/bijective';
import { INK } from '../shared/canvas';
import { StepBar } from './StepBar';
import { useStepper } from './useStepper';

/**
 * Inclusion–exclusion for derangements as a stack of bars: start with all n! shuffles, subtract the
 * shuffles fixing each person, add back those fixing each pair, … Each term C(n, k)(n − k)! = n!/k!
 * is a bar of length 1/k! of the first, emerald when added and rose when subtracted, and the running
 * total swings in on !n, the nearest whole number to n!/e.
 */

const BRUTE_MAX = 8;

export function InclusionExclusionPanel({ n, setN }: { n: number; setN: (n: number) => void }) {
  const terms = useMemo(() => inclusionExclusionTerms(n), [n]);
  const stepper = useStepper(terms.length, 1.1, terms.length, true);
  const k = stepper.index;
  const nf = factorial(n);
  const nfNum = bigToNumber(nf);
  const brute = useMemo(() => (n <= BRUTE_MAX ? countDerangementsBruteForce(n) : null), [n]);
  const overE = factorialOverE(n);
  const current = terms[k];
  const done = k === terms.length - 1;
  const fraction = (x: bigint) => (nfNum > 0 ? bigToNumber(x) / nfNum : 0);

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div className="space-y-1.5 rounded-xl p-3" style={{ background: INK.background }} role="list" aria-label="The terms of the inclusion–exclusion sum so far">
          {terms.slice(0, k + 1).map((t) => (
            <TermRow key={t.k} t={t} n={n} frac={fraction(t.size)} active={t.k === k} />
          ))}
          <div className="pt-2" role="listitem">
            <div className="mb-1 flex justify-between font-mono text-xs" style={{ color: INK.result }}>
              <span>running total</span>
              <span>{formatBig(current.running)}</span>
            </div>
            <div className="relative h-5 w-full rounded" style={{ background: INK.panel }}>
              <div className="absolute inset-y-0 left-0 rounded transition-all duration-300" style={{ width: `${Math.max(0, Math.min(1, fraction(current.running))) * 100}%`, background: INK.result }} />
              {terms.slice(0, k).map((t) => (
                <div key={t.k} className="absolute inset-y-1 w-0.5" style={{ left: `${Math.min(1, fraction(t.running)) * 100}%`, background: INK.text, opacity: 0.45 }} />
              ))}
              <div className="absolute -inset-y-1 w-0" style={{ left: `${Math.exp(-1) * 100}%`, borderLeft: `2px dashed ${INK.diagonal}` }} title="n!/e" />
            </div>
            <div className="mt-1 flex justify-between text-[10px]" style={{ color: INK.dim }}>
              <span>0</span>
              <span style={{ color: INK.diagonal }}>n!/e ≈ {overE.text}</span>
              <span>n! = {formatBig(nf)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatBig(current.running)} label={`running total after ${k + 1} term${k === 0 ? '' : 's'}`} />
          <DemoStat value={formatBig(derangements(n))} label={`!${n}, the number of derangements`} tone="emerald" />
          <DemoStat value={brute === null ? '—' : formatBig(brute)} label={brute === null ? `brute force skipped: ${formatBig(nf)} shuffles` : `brute force over all ${formatBig(nf)} shuffles`} />
          <DemoStat value={`${overE.text} → ${formatBig(overE.rounded)}`} label="n!/e, rounded to the nearest whole number" />
        </div>
        <DemoCallout>{explain(current, n, done)}</DemoCallout>
      </div>
      <DemoControls>
        <LabeledSlider label="People n" value={n} min={1} max={12} onValueChange={setN} />
        <StepBar stepper={stepper} count={terms.length} noun="term" />
        <DemoNote>
          Each bar is one term, drawn as a share of all n! shuffles (term k is n!/k!, so the bars shrink fast): emerald bars are added, rose bars subtracted. The blue bar
          is the running total, the faint ticks its earlier values, and the dashed yellow line n!/e.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function TermRow({ t, n, frac, active }: { t: InclusionExclusionTerm; n: number; frac: number; active: boolean }) {
  const colour = t.sign > 0 ? INK.good : INK.bad;
  const formula = `${t.sign > 0 ? '+' : '−'} C(${n}, ${t.k})·${n - t.k}! = ${formatBig(t.choose)} × ${formatBig(t.rest)} = ${formatBig(t.size)}`;
  return (
    <div role="listitem" className="grid grid-cols-[minmax(0,1fr)] gap-0.5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:items-center sm:gap-3" style={{ opacity: active ? 1 : 0.7 }}>
      <span className="font-mono text-xs tabular-nums" style={{ color: colour }}>
        k = {t.k}: {formula}
      </span>
      <div className="h-3.5 w-full rounded" style={{ background: INK.panel }}>
        <div className="h-full rounded" style={{ width: `${Math.max(0.4, frac * 100)}%`, background: colour, boxShadow: active ? `0 0 0 1.5px ${INK.text}` : undefined }} />
      </div>
    </div>
  );
}

function explain(t: InclusionExclusionTerm, n: number, done: boolean): string {
  const tail = done
    ? ` That is every term: the total is !${n} = ${formatBig(t.running)}. A shuffle that gives exactly j ≥ 1 people their own hats has now been counted 1 − C(j, 1) + C(j, 2) − … = (1 − 1)^j = 0 times, and each derangement exactly once.`
    : '';
  if (t.k === 0) return `Start with every shuffle: ${n}! = ${formatBig(t.size)}. The ones where somebody gets their own hat have to go.${tail}`;
  if (t.k === 1)
    return `Subtract, for each of the ${n} people, the ${n - 1}! = ${formatBig(t.rest)} shuffles that give that person their own hat: ${formatBig(t.size)}. But a shuffle fixing two people was subtracted twice, once for each.${tail}`;
  const verb = t.sign > 0 ? 'Add back' : 'Subtract';
  const fix = t.k === n ? 'everybody' : `those ${t.k}`;
  return `${verb}, for each of the C(${n}, ${t.k}) = ${formatBig(t.choose)} groups of ${t.k} people, the ${n - t.k}! shuffles fixing ${fix}: ${formatBig(t.size)}. Running total ${formatBig(t.running)}.${
    done ? '' : ` Shuffles fixing ${t.k + 1} people are now counted ${t.sign > 0 ? 'once too often' : 'once too few times'}.`
  }${tail}`;
}
