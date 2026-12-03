'use client';

import React, { useState } from 'react';
import {
  kthRootGrowthShape,
  astraBoundBecomesMeaningfulAt,
  log10AstraExplicitBound,
} from '@/lib/ramsey/growth';
import { ERDOS_183_PRIZE, ASTRA_EXPLICIT_CONSTANT } from '@/lib/ramsey/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The question Erdős asked, and the answer that arrived in 2026.
 *
 * He wanted to know whether R_k(3)^(1/k) settles down to a constant, and put
 * $100 on the limit being finite. The 2026 result says it grows like
 * k^(1/3)/log k, so it does not settle down at all.
 */

const SAMPLES = [3, 10, 100, 1e3, 1e6, 1e12, 1e24, 1e48];

function formatK(k: number): string {
  if (k < 10000) return k.toLocaleString();
  return `10^${Math.round(Math.log10(k))}`;
}

export function Erdos183() {
  const [index, setIndex] = useState(4);
  const k = SAMPLES[index];
  const root = kthRootGrowthShape(k);
  const threshold = astraBoundBecomesMeaningfulAt();

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      {/* The question */}
      <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            Erdős Problem 183
          </span>
          <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
            ${ERDOS_183_PRIZE} prize
          </span>
        </div>
        <p className="text-sm text-foreground">
          Does <span className="font-mono">R<sub>k</sub>(3)<sup>1/k</sup></span> tend to a finite
          limit as the number of colours grows?
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Erdős offered the prize for a proof that it does. Every known lower
          bound was exponential, which would have made the limit a constant — so
          a finite answer was the natural guess.
        </p>
      </div>

      {/* The answer */}
      <div className="rounded-lg bg-primary/10 p-3">
        <span className="text-xs font-semibold text-module">
          Answered in 2026 — and the answer is no
        </span>
        <p className="text-sm text-foreground mt-1">
          <span className="font-mono">R<sub>k</sub>(3) = k<sup>Θ(k)</sup></span>, so the k-th root
          grows like <span className="font-mono">k<sup>1/3</sup> / log k</span> and runs
          away to infinity. There is no limiting constant to find.
        </p>
      </div>

      {/* Watch it diverge */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <label className="text-xs text-muted-foreground shrink-0">
            Colours
          </label>
          <RangeInput
            min={0}
            max={SAMPLES.length - 1}
            step={1}
            value={index}
            onChange={(e) => setIndex(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="text-xs font-mono text-muted-foreground w-16 text-right">
            k = <MathText>{formatK(k)}</MathText>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              <MathText>{root < 1000 ? root.toFixed(2) : root.toExponential(2)}</MathText>
            </div>
            <div className="text-[10px] text-muted-foreground">
              growth of R<sub>k</sub>(3)<sup>1/k</sup>
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-muted-foreground">
              {SAMPLES.slice(0, index + 1)
                .map((s) => kthRootGrowthShape(s))
                .every((v, i, arr) => i === 0 || v >= arr[i - 1])
                ? 'still rising'
                : '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              never levels off
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-2">
          Drag right. At a million colours the k-th root is still only about
          seven, which is why an exponential answer looked believable for so
          long — the divergence is real but desperately slow.
        </p>
      </div>

      {/* The honesty panel */}
      <div className="rounded-lg border border-border p-3">
        <span className="text-xs font-semibold text-foreground">
          What the explicit bound does and does not give you
        </span>
        <p className="text-xs text-muted-foreground mt-1 font-mono break-all">
          R<sub>k</sub>(3) ≥ ( (1/(6·e³⁸)) · k<sup>1/3</sup> / log k )<sup>k</sup>
        </p>
        <p className="text-xs text-muted-foreground mt-1.5">
          That constant is about{' '}
          <span className="font-mono"><MathText>{ASTRA_EXPLICIT_CONSTANT.toExponential(2)}</MathText></span>,
          so the bracket stays below 1 — and the whole bound below 1, which is
          true and useless — until k reaches roughly{' '}
          <span className="font-mono">10<sup>{Math.round(Math.log10(threshold))}</sup></span>.
          At k = 1000 the bound reads{' '}
          <span className="font-mono">
            10^<MathText>{Math.round(log10AstraExplicitBound(1000)).toLocaleString()}</MathText>
          </span>
          , a number far below 1. This is a theorem about a limit, not a number
          you can use.
        </p>
      </div>
    </div>
  );
}
