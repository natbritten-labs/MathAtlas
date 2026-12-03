'use client';

import React, { useMemo, useState } from 'react';
import { exactBinomial, superscript } from './expectation';
import { LabeledSlider } from '@/components/shared/DemoControls';

/**
 * The one line of logic, laid out.
 *
 * Every k-subset of the vertices is one candidate for disaster. Add up the
 * probabilities of the individual disasters; if the total is below 1, they
 * cannot cover the whole probability space, so some outcome escapes all of
 * them. That is the entire proof, and it never inspects a single colouring.
 */

const MAX_DOTS = 300;

export function UnionBound() {
  const [n, setN] = useState(9);
  const [k, setK] = useState(4);

  const pairs = (k * (k - 1)) / 2;
  const candidates = exactBinomial(n, k);
  /** 2^(1 − C(k,2)): red everywhere or blue everywhere, out of 2^C(k,2). */
  const denominator = Math.pow(2, pairs - 1);
  const each = 1 / denominator;
  const total = candidates * each;
  const safe = total < 1;

  const subsets = useMemo(() => {
    if (candidates > 120) return null;
    const out: number[][] = [];
    const build = (start: number, chosen: number[]) => {
      if (chosen.length === k) {
        out.push([...chosen]);
        return;
      }
      for (let v = start; v < n; v++) {
        chosen.push(v);
        build(v + 1, chosen);
        chosen.pop();
      }
    };
    build(0, []);
    return out;
  }, [n, k, candidates]);

  const dots = Math.min(candidates, MAX_DOTS);
  const barMax = Math.max(1.25, total * 1.1);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <LabeledSlider
          label="Vertices n"
          value={n}
          min={3}
          max={30}
          onValueChange={(v) => setN(Math.max(k, v))}
        />
        <LabeledSlider
          label="Clique size k"
          value={k}
          min={3}
          max={6}
          onValueChange={(v) => {
              const next = v;
              setK(next);
              setN((prev) => Math.max(prev, next));
            }}
        />
      </div>

      {/* Step one: the bag of things that could go wrong. */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          1 · Everything that could go wrong
        </h4>
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="flex flex-wrap gap-[3px]">
            {Array.from({ length: dots }, (_, i) => (
              <span
                key={i}
                title={
                  subsets
                    ? `vertices ${subsets[i].map((v) => v + 1).join(', ')}`
                    : undefined
                }
                className="w-2 h-2 rounded-[2px] bg-rose-400/80 dark:bg-rose-500/80"
              />
            ))}
          </div>
          <p className="text-xs text-foreground/80 mt-2">
            <strong className="font-mono text-module">
              {candidates.toLocaleString()}
            </strong>{' '}
            sets of {k} vertices
            {candidates > MAX_DOTS && (
              <span className="text-muted-foreground">
                {' '}
                ({MAX_DOTS} shown)
              </span>
            )}
            . Each one is a separate way for the colouring to fail, and no
            colouring has been looked at yet.
          </p>
        </div>
      </div>

      {/* Step two: how likely each one is. */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          2 · How likely each one is
        </h4>
        <div className="rounded-lg bg-muted/50 p-3 text-xs text-foreground/80 space-y-1">
          <p>
            A fixed set of {k} vertices spans{' '}
            <span className="font-mono text-foreground">{pairs}</span>{' '}
            edges. All {pairs} come up rose with probability 2
            {superscript(-pairs)}, all sky with the same, so the set is
            monochromatic with probability{' '}
            <span className="font-mono text-module">
              2{superscript(1 - pairs)} = 1 / {denominator.toLocaleString()}
            </span>
            .
          </p>
          <p>
            That number does not depend on n at all. Growing the graph does not
            make any individual clique more likely — it only creates more of
            them.
          </p>
        </div>
      </div>

      {/* Step three: add them up. */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          3 · Add them up
        </h4>
        <div className="rounded-lg bg-muted/50 p-3 space-y-3">
          <p className="text-xs font-mono text-foreground">
            {candidates.toLocaleString()} × 1/{denominator.toLocaleString()} ={' '}
            <span
              className={
                safe
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-module'
              }
            >
              {total < 0.001 ? total.toExponential(2) : total.toFixed(3)}
            </span>
          </p>

          <div className="relative h-7 rounded bg-muted overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                safe ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, (total / barMax) * 100)}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-[2px] bg-gray-900 dark:bg-white"
              style={{ left: `${(1 / barMax) * 100}%` }}
            />
            <span
              className="absolute top-[3px] text-[10px] font-medium text-foreground"
              style={{ left: `calc(${(1 / barMax) * 100}% + 5px)` }}
            >
              1
            </span>
          </div>
        </div>
      </div>

      <div
        className={`rounded-lg p-3 ${
          safe ? 'bg-emerald-50 dark:bg-emerald-900/25' : 'bg-primary/10'
        }`}
      >
        <p
          className={`text-sm font-medium ${
            safe
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-module'
          }`}
        >
          {safe
            ? `Below 1. A random colouring of K${n} has a positive chance of containing no monochromatic ${k}-clique — so at least one such colouring exists, and R(${k},${k}) > ${n}.`
            : `At or above 1. The union bound is silent: it does not say a good colouring of K${n} is impossible, only that this argument cannot produce one.`}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          The chance of <em>some</em> clique going monochromatic is at most the
          sum of the individual chances. When that sum is under 1, the chance of
          none is strictly positive — and anything with positive probability
          happens somewhere.
        </p>
      </div>
    </div>
  );
}
