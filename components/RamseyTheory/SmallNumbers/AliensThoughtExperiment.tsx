'use client';

import React, { useMemo, useState } from 'react';
import { edgeCount } from '@/lib/ramsey/colouring';
import { RAMSEY_VALUES } from '@/lib/ramsey/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Erdős's advice about the aliens, turned into two search problems side by side.
 *
 * The remark is funny because the two demands sound equally reasonable and are
 * separated by more than a thousand orders of magnitude. Comparing them
 * honestly means comparing logarithms.
 */

const LOG10_2 = Math.log10(2);

/** Operations a budget can buy, as an exponent of ten. */
const MIN_BUDGET = 15;
const MAX_BUDGET = 40;

const BUDGET_NOTES: Array<{ at: number; text: string }> = [
  { at: 18, text: 'an exascale machine for one second' },
  { at: 26, text: 'an exascale machine for a year' },
  { at: 31, text: 'every machine on Earth for a century' },
  { at: 38, text: 'every machine on Earth since the Big Bang' },
];

function describeBudget(exponent: number): string {
  let best = BUDGET_NOTES[0];
  for (const note of BUDGET_NOTES) {
    if (Math.abs(note.at - exponent) < Math.abs(best.at - exponent)) best = note;
  }
  return `roughly ${best.text}`;
}

interface Target {
  k: number;
  lower: number;
  upper: number;
  candidates: number;
  edges: number;
  logSpace: number;
  note?: string;
}

export function AliensThoughtExperiment() {
  const [focus, setFocus] = useState(5);
  const [budget, setBudget] = useState(30);

  const targets: Target[] = useMemo(
    () =>
      [5, 6].map((k) => {
        const record = RAMSEY_VALUES.find((r) => r.s === k && r.t === k)!;
        const edges = edgeCount(record.lower);
        return {
          k,
          lower: record.lower,
          upper: record.upper,
          candidates: record.upper - record.lower + 1,
          edges,
          logSpace: edges * LOG10_2,
          note: record.note,
        };
      }),
    [],
  );

  const [five, six] = targets;
  const separation = six.logSpace - five.logSpace;
  const active = targets.find((t) => t.k === focus)!;
  const remaining = active.logSpace - budget;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <p className="text-sm text-foreground/80">
        Erdős liked to imagine an alien fleet arriving with a demand. Give us R(5,5) within a
        year, they say, or we destroy the planet. His answer was that we should drop everything —
        every computer, every combinatorialist — and we would probably get it. If instead they
        asked for R(6,6), he said, we should give up on the mathematics and attack the fleet.
      </p>

      <div className="grid sm:grid-cols-2 gap-3">
        {targets.map((target) => {
          const isActive = target.k === focus;
          return (
            <button
              key={target.k}
              type="button"
              onClick={() => setFocus(target.k)}
              className={`text-left rounded-lg p-3 border transition-colors ${
                isActive
                  ? 'bg-primary/10 border-rose-400 dark:border-rose-500'
                  : 'bg-muted/50 border-border hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  R({target.k},{target.k})
                </span>
                <span className="font-mono text-xs text-module">
                  {target.lower} – {target.upper}
                </span>
              </div>
              <dl className="mt-2 space-y-1 text-[11px]">
                <Line term="Values still possible" value={`${target.candidates}`} />
                <Line term="Smallest graph in play" value={`K${subscript(target.lower)}`} />
                <Line term="Edges to colour" value={target.edges.toLocaleString()} />
                <Line
                  term="Colourings of it"
                  value={`10^${Math.round(target.logSpace).toLocaleString()}`}
                  emphasis
                />
              </dl>
              <div className="mt-2 h-2 rounded bg-muted overflow-hidden">
                <div
                  className={`h-full ${
                    isActive ? 'bg-rose-600 dark:bg-rose-400' : 'bg-rose-400/60 dark:bg-rose-500/60'
                  }`}
                  style={{ width: `${(target.logSpace / six.logSpace) * 100}%` }}
                />
              </div>
              {target.note && (
                <p className="mt-1.5 text-[10px] text-muted-foreground leading-snug">
                  <MathText>{target.note}</MathText>
                </p>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-sky-50 dark:bg-sky-900/20 p-3">
        <p className="text-xs text-foreground">
          The second problem is not twice the first, or a thousand times it. Its search space is
          larger by a factor of{' '}
          <span className="font-mono text-sky-700 dark:text-sky-300">
            10<sup><MathText>{Math.round(separation).toLocaleString()}</MathText></sup>
          </span>{' '}
          — a number with more digits than the first search space has digits. The two demands
          sound equally reasonable and are not remotely comparable.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <label className="text-xs text-muted-foreground shrink-0">
            Compute thrown at it
          </label>
          <RangeInput
            min={MIN_BUDGET}
            max={MAX_BUDGET}
            value={budget}
            onChange={(e) => setBudget(parseInt(e.target.value, 10))}
            className="flex-1"
            aria-label="Operations available, as a power of ten"
          />
          <span className="text-xs font-mono text-muted-foreground w-16 text-right">
            10<sup>{budget}</sup>
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground text-right">
          <MathText>{describeBudget(budget)}</MathText>
        </p>
      </div>

      <div className="rounded-lg bg-primary/10 p-3 space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-foreground">
            Enumerating K<MathText>{subscript(active.lower)}</MathText> for R({active.k},{active.k})
          </span>
          <span className="font-mono text-xs text-module">
            10<sup><MathText>{Math.round(remaining).toLocaleString()}</MathText></sup> short
          </span>
        </div>
        <div className="relative h-3 rounded bg-muted overflow-hidden">
          <div
            className="h-full bg-rose-600 dark:bg-rose-400"
            style={{ width: `${Math.min(100, (budget / active.logSpace) * 100)}%` }}
          />
        </div>
        <p className="text-[11px] text-foreground/80">
          That budget covers <MathText>{((budget / active.logSpace) * 100).toFixed(2)}</MathText>% of the exponent, not
          of the work — the bar would have to reach the far end before a single percent of the
          colourings had been touched.
        </p>
        <p className="text-xs text-foreground">
          {active.k === 5 ? (
            <>
              <strong className="text-module">Comply.</strong> Not by
              enumeration — that is hopeless in both columns — but because R(5,5) has only{' '}
              {five.candidates} candidate values left, and the tools that narrowed it to{' '}
              {five.lower}–{five.upper} are the kind that finish problems. Serious opinion has
              long held that the answer is 43. Erdős&rsquo;s point was that a year of the whole
              field&rsquo;s attention might well be enough.
            </>
          ) : (
            <>
              <strong className="text-module">Fight.</strong> R(6,6) has{' '}
              {six.candidates} candidate values, its lower bound has not moved since 1965, and
              every method that narrowed R(5,5) scales far worse than the problem grows. Erdős
              was not making a claim about aliens. He was saying that the difficulty of these
              numbers does not increase gently — it steps.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Line({
  term,
  value,
  emphasis,
}: {
  term: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-muted-foreground"><MathText>{term}</MathText></dt>
      <dd
        className={`font-mono ${
          emphasis
            ? 'text-module font-semibold'
            : 'text-foreground'
        }`}
      >
        <MathText>{value}</MathText>
      </dd>
    </div>
  );
}

function subscript(value: number): string {
  const digits = '₀₁₂₃₄₅₆₇₈₉';
  return String(value)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}
