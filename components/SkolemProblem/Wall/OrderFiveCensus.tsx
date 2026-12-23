'use client';

import React, { useRef, useState } from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { cn } from '@/lib/utils';
import { formatPoly } from '@/lib/skolem/poly';
import { charPoly } from '@/lib/skolem/recurrence';
import { type CensusCategory, CENSUS_CATEGORIES, Order5Census } from '@/lib/skolem/shapes';
import { INK, useChunkedLoop } from '../shared/canvas';
import { grouped, num } from '../shared/format';

/**
 * Every order-5 characteristic polynomial with coefficients in a box, sorted by the shape of its
 * dominant roots and by whether a known method decides it.
 */

const BOXES = [2, 3, 4, 5, 6];

const CATEGORY: Record<CensusCategory, { label: string; method: string; bar: string }> = {
  'single-real': { label: 'one real root largest', method: 'threshold', bar: 'bg-emerald-500/70' },
  'conjugate-pair': { label: 'one complex pair largest', method: 'Baker', bar: 'bg-emerald-500/70' },
  'three-on-circle': { label: 'three roots on the largest circle', method: 'Baker', bar: 'bg-emerald-500/70' },
  degenerate: { label: 'degenerate', method: 'split into subsequences', bar: 'bg-emerald-500/70' },
  repeated: { label: 'repeated roots', method: 'at most four distinct roots', bar: 'bg-emerald-500/70' },
  'five-on-circle': { label: 'all five on one circle', method: 'Lipton et al. (2022)', bar: 'bg-emerald-500/70' },
  'wall-padic': { label: 'two pairs on one circle, rescued at a prime', method: 'p-adic Baker', bar: 'bg-teal-500/70' },
  wall: { label: 'two pairs on one circle and a smaller root', method: 'no known method', bar: 'bg-violet-500/80' },
};

export function OrderFiveCensus() {
  const [box, setBox] = useState(4);
  const census = useRef(new Order5Census(4));
  // Starts on load, in small chunks, so the chart is never empty.
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const restart = (b: number) => {
    setBox(b);
    census.current = new Order5Census(b);
    setRunning(true);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const c = census.current;
      const t0 = performance.now();
      while (!c.finished && performance.now() - t0 < budget) c.advance(200);
      setTick((t) => (t + 1) % 1_000_000);
      if (c.finished) setRunning(false);
      return !c.finished;
    },
    running,
    { budgetMs: 14 }
  );

  const c = census.current;
  const max = Math.max(1, ...CENSUS_CATEGORIES.map((k) => c.counts[k]));
  const hard = c.counts.wall;
  const rescued = c.counts['wall-padic'];

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="space-y-1.5">
          {CENSUS_CATEGORIES.map((k) => {
            const n = c.counts[k];
            const meta = CATEGORY[k];
            return (
              <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]">
                <div className="min-w-0 text-xs">
                  <span className="text-foreground">{meta.label}</span> <span className="text-muted-foreground">· {meta.method}</span>
                </div>
                <div className="order-3 col-span-2 h-3 rounded bg-muted sm:order-none sm:col-span-1">
                  <div className={cn('h-3 rounded', meta.bar)} style={{ width: `${n === 0 ? 0 : Math.max(0.6, (100 * n) / max)}%` }} />
                </div>
                <div className="text-right font-mono text-xs tabular-nums">
                  {grouped(n)}
                  <span className="text-muted-foreground"> ({c.done ? num((100 * n) / c.done, 3) : '0'}%)</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(c.done)} label={`of ${grouped(c.total)} polynomials classified, coefficients in [−${box}, ${box}]`} tone="emerald" />
          <DemoStat value={grouped(c.done - hard)} label="decided by a known method" tone="emerald" />
          <DemoStat value={grouped(rescued)} label="wall shape, rescued at a prime" tone="teal" />
          <DemoStat value={grouped(hard)} label="outside every known method" tone="violet" />
        </div>
        {(c.examples.wall.length > 0 || c.examples['wall-padic'].length > 0) && (
          <div className="space-y-1 text-xs">
            {c.examples.wall.map((a) => (
              <p key={`w${a.join()}`} className="font-mono text-violet-700 dark:text-violet-300">
                {formatPoly(charPoly(a.map((x) => BigInt(x))))}
              </p>
            ))}
            {c.examples['wall-padic'].map((a) => (
              <p key={`p${a.join()}`} className="font-mono text-teal-700 dark:text-teal-300">
                {formatPoly(charPoly(a.map((x) => BigInt(x))))}
              </p>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Coefficients a₁ … a₅ from −B to B, B =</span>
          <OptionGroup aria-label="Box" options={BOXES.map((b) => ({ value: b, label: String(b) }))} value={box} onValueChange={restart} />
          <ActionButton primary onClick={() => (c.finished ? restart(box) : setRunning((r) => !r))}>
            {running ? 'Pause' : c.finished ? 'Run again' : c.done > 0 ? 'Resume' : 'Run the census'}
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.proved}>decided by a published method</Key>
          <Key colour={INK.padic}>the wall shape, but some prime has at most two dominant roots</Key>
          <Key colour={INK.open}>the wall: outside every published method</Key>
        </Legend>
        <CensusCallout done={c.done} total={c.total} hard={hard} rescued={rescued} box={box} />
        <DemoNote>
          Each polynomial x⁵ − a₁x⁴ − … − a₅ (a₅ ≠ 0) is classified by its roots, as the characteristic polynomial of a sequence with generic starting values. Equal
          moduli are detected to a relative 10⁻⁹ (the tests confirm the hard cases at 10⁻¹²), degeneracy is confirmed exactly by a gcd test, and the p-adic count
          comes from the Newton polygon at the primes dividing a₅. The categories follow the 2026 survey of Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and
          Worrell.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CensusCallout({ done, total, hard, rescued, box }: { done: number; total: number; hard: number; rescued: number; box: number }) {
  if (done === 0) {
    return <DemoCallout>Run the census to sort every order-5 characteristic polynomial in the box by the shape of its largest roots.</DemoCallout>;
  }
  if (done < total) return <DemoCallout>Classified {grouped(done)} of {grouped(total)} so far.</DemoCallout>;
  if (hard === 0) {
    return (
      <DemoCallout tone="emerald">
        With coefficients up to {box}, every one of the {grouped(total)} polynomials is decided by a published method{rescued ? `, ${rescued} of them only thanks to a prime` : ''}.
        Four roots of exactly equal modulus need a coincidence that small coefficients rarely allow. Try a larger box.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      {grouped(hard)} of the {grouped(total)} polynomials ({num((100 * hard) / total, 2)}%) have the wall shape with no prime to help: two conjugate pairs on one
      circle and a smaller real root. A tiny fraction, but for sequences built on these polynomials, with generic starting values, no published method applies. What is known: Lipton, Luca, Nieuwveld,
      Ouaknine, Purser and Worrell (LICS 2022) showed order 5 is decidable if the Skolem conjecture (an exponential local–global principle) holds, and decidable
      unconditionally for reversible sequences up to order 7. Individual sequences can often be settled by certificates, as in{' '}
      <ModuleLink href="/skolem-problem/skolem-meets-schanuel">
        Skolem Meets Schanuel
      </ModuleLink>
      . A Lean proof of December 2026, not yet refereed, covers all of them in principle, with a bound no search could reach.
    </DemoCallout>
  );
}
