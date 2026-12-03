'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPatterns,
  CELL_CLASSES,
  INTEGER_COLOURS,
  monochromaticPatterns,
  solveColouring,
  UNCOLOURED,
} from './patterns';
import { ActionButton, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Colour 1…n and try to keep x + y = z out of any single colour class.
 *
 * The largest n where this is possible is the Schur number S(k). The small
 * cases are settled here from scratch in milliseconds; S(4) is where this
 * page's search runs out of room, and measuring exactly where it gives out is
 * more instructive than quoting the answer. Proving that 1…45 cannot be
 * four-coloured takes about 221 million search steps with this algorithm.
 */

const SOLVER_BUDGET = 12_000_000;
const MAX_N = 60;

interface SchurFact {
  k: number;
  value: number;
  note: string;
  /** Can this page settle the value itself, within its step budget? */
  live: boolean;
}

const SCHUR_NUMBERS: SchurFact[] = [
  { k: 1, value: 1, note: 'One colour cannot survive 1 + 1 = 2.', live: true },
  { k: 2, value: 4, note: '{1, 4} and {2, 3}. At five it collapses.', live: true },
  { k: 3, value: 13, note: 'Settled here in a few hundred search steps.', live: true },
  { k: 4, value: 44, note: 'Baumert, 1965. This page can find the colouring but not prove 45 impossible.', live: false },
  { k: 5, value: 160, note: 'Heule, 2017 — a SAT solver, with a certificate measured in petabytes.', live: false },
];

export function SchurLab() {
  const [n, setN] = useState(5);
  const [colourCount, setColourCount] = useState(2);
  const [colours, setColours] = useState<Int8Array>(() => new Int8Array(6).fill(UNCOLOURED));
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const patternSet = useMemo(() => buildPatterns(n, 'sum'), [n]);

  const violations = useMemo(
    () => monochromaticPatterns(colours, patternSet),
    [colours, patternSet],
  );

  const badNumbers = useMemo(() => {
    const set = new Set<number>();
    for (const hit of violations) for (const m of hit.pattern.members) set.add(m);
    return set;
  }, [violations]);

  const uncoloured = useMemo(() => {
    let count = 0;
    for (let i = 1; i <= n; i++) if (colours[i] === UNCOLOURED) count++;
    return count;
  }, [colours, n]);

  const resize = (next: number, keep = true) => {
    setN(next);
    setColours((prev) => {
      const grown = new Int8Array(next + 1).fill(UNCOLOURED);
      if (keep) {
        for (let i = 1; i <= Math.min(next, prev.length - 1); i++) grown[i] = prev[i];
      }
      return grown;
    });
    setMessage(null);
  };

  const cycle = (value: number) => {
    setColours((prev) => {
      const next = new Int8Array(prev);
      const current = next[value];
      next[value] = current + 1 >= colourCount ? UNCOLOURED : current + 1;
      return next;
    });
    setMessage(null);
  };

  const autoSolve = () => {
    setBusy(true);
    setMessage(null);
    window.setTimeout(() => {
      const result = solveColouring(patternSet, colourCount, SOLVER_BUDGET);
      if (!alive.current) return;
      if (result.status === 'found' && result.colours) {
        setColours(result.colours);
        setMessage(
          `Found in ${result.steps.toLocaleString()} search steps. Every solution of x + y = z inside 1 to ${n} now has two colours in it.`,
        );
      } else if (result.status === 'impossible') {
        setMessage(
          `No colouring exists. The search exhausted every possibility in ${result.steps.toLocaleString()} steps, and each one leaves a monochromatic x + y = z — so ${n} is past S(${colourCount}).`,
        );
      } else {
        setMessage(
          `The search spent its budget of ${SOLVER_BUDGET.toLocaleString()} steps without settling this case. That is not a failure of the demo so much as the subject: ruling out every four-colouring of 1 to 45 takes around 221 million steps, and S(5) took a dedicated SAT solver.`,
        );
      }
      setBusy(false);
    }, 20);
  };

  const solved = uncoloured === 0 && violations.length === 0;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <LabeledSlider
          label="Colour 1 to n"
          value={n}
          min={2}
          max={MAX_N}
          onValueChange={resize}
        />
        <div>
          <span className="block text-xs text-muted-foreground mb-1">Colours</span>
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((count) => (
              <ToggleButton
                pressed={colourCount === count}
                onPressedChange={() => {
                  setColourCount(count);
                  setColours(new Int8Array(n + 1).fill(UNCOLOURED));
                  setMessage(null);
                }}
                key={count}
              >
                {count}
              </ToggleButton>
            ))}
          </div>
        </div>
      </div>

      {/* The number line itself. */}
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: n }, (_, i) => i + 1).map((value) => {
          const colour = colours[value];
          const isBad = badNumbers.has(value);
          return (
            <button
              key={value}
              onPointerDown={(event) => {
                event.preventDefault();
                cycle(value);
              }}
              aria-label={`Integer ${value}, ${
                colour === UNCOLOURED ? 'uncoloured' : INTEGER_COLOURS[colour].name
              }`}
              className={`w-9 h-9 rounded-lg border text-xs font-mono font-semibold transition-all touch-none ${
                colour === UNCOLOURED
                  ? 'bg-secondary text-muted-foreground border-border'
                  : CELL_CLASSES[colour]
              } ${isBad ? 'ring-2 ring-offset-1 ring-gray-900 dark:ring-white dark:ring-offset-gray-800' : ''}`}
            >
              {value}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton primary onClick={autoSolve} disabled={busy}>
          {busy ? 'Searching…' : 'Solve it for me'}
        </ActionButton>
        <ActionButton onClick={() => resize(n, false)}>
          Clear
        </ActionButton>
        <span className="text-[11px] text-muted-foreground">
          Tap a number to cycle its colour.
        </span>
      </div>

      {/* Live verdict. */}
      <div
        className={`rounded-lg p-3 ${
          violations.length > 0
            ? 'bg-primary/10'
            : solved
              ? 'bg-emerald-50 dark:bg-emerald-900/25'
              : 'bg-muted/50'
        }`}
      >
        {violations.length > 0 ? (
          <>
            <p className="text-sm font-medium text-module">
              {violations.length} monochromatic{' '}
              {violations.length === 1 ? 'solution' : 'solutions'} of x + y = z
            </p>
            <p className="text-xs font-mono text-muted-foreground mt-1">
              {violations
                .slice(0, 6)
                .map((hit) => `${hit.pattern.label} (all ${INTEGER_COLOURS[hit.colour].name})`)
                .join('  ·  ')}
              {violations.length > 6 && '  ·  …'}
            </p>
          </>
        ) : solved ? (
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Clean. Every solution of x + y = z inside 1 to {n} has at least two
            colours among its numbers.
          </p>
        ) : (
          <p className="text-sm text-foreground/80">
            No violations yet — {uncoloured} {uncoloured === 1 ? 'number' : 'numbers'}{' '}
            still uncoloured.
          </p>
        )}
      </div>

      {message && (
        <p className="text-xs text-foreground/80 bg-muted/50 rounded-lg p-3">
          {message}
        </p>
      )}

      {/* The record. */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Schur numbers
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {SCHUR_NUMBERS.map((fact) => {
            const reachable = fact.k <= 4;
            return (
              <button
                key={fact.k}
                disabled={!reachable}
                onClick={() => {
                  setColourCount(fact.k);
                  // One past the number when the search can prove impossibility,
                  // otherwise sit on the number itself, where it can still win.
                  resize(Math.min(MAX_N, fact.live ? fact.value + 1 : fact.value), false);
                }}
                className={`text-left rounded-lg p-2 border transition-colors ${
                  colourCount === fact.k && reachable
                    ? 'border-rose-400 bg-primary/10 dark:border-rose-500'
                    : 'border-border'
                } ${reachable ? 'hover:border-rose-300 dark:hover:border-rose-600' : 'opacity-70 cursor-default'}`}
              >
                <div className="text-sm font-mono font-bold text-module">
                  S({fact.k}) = {fact.value}
                </div>
                <div className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {fact.note}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        x and y are allowed to be equal, so 3 + 3 = 6 counts: no colour class may
        contain a number together with its double. Press S(2) or S(3) to jump one
        past that Schur number and watch the solver exhaust every possibility and
        report that nothing works. Press S(4) and it will find a four-colouring
        of 1 to 44 — but ruling out 45 is beyond what a browser should be asked
        to do in a click.
      </p>
    </div>
  );
}
