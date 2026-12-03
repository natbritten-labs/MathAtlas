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
 * Van der Waerden's theorem, made tactile.
 *
 * Colour 1…n and try to keep every arithmetic progression of the chosen length
 * from being one colour. Van der Waerden proved in 1927 that for any number of
 * colours and any target length you eventually fail; W(k, r) is the n at which
 * failure becomes compulsory.
 *
 * The three values this page settles itself — W(2,3), W(3,3), W(2,4) — are the
 * ones a browser can exhaust. W(2,5) = 178 already needs about 280 million
 * search steps with this algorithm, which is why the table below distinguishes
 * between what is verified here and what is quoted.
 */

const SOLVER_BUDGET = 12_000_000;
const MAX_N = 120;

interface WaerdenFact {
  colours: number;
  length: number;
  value: number;
  who: string;
  live: boolean;
}

const WAERDEN_NUMBERS: WaerdenFact[] = [
  { colours: 2, length: 3, value: 9, who: 'Classical', live: true },
  { colours: 3, length: 3, value: 27, who: 'Chvátal, 1970', live: true },
  { colours: 2, length: 4, value: 35, who: 'Chvátal, 1970', live: true },
  { colours: 4, length: 3, value: 76, who: 'Beeler and O’Neil, 1979', live: false },
  { colours: 2, length: 5, value: 178, who: 'Stevens and Shantaram, 1978', live: false },
  { colours: 2, length: 6, value: 1132, who: 'Kouril and Paul, 2008', live: false },
];

export function VanDerWaerdenLab() {
  const [n, setN] = useState(8);
  const [colourCount, setColourCount] = useState(2);
  const [length, setLength] = useState(3);
  const [colours, setColours] = useState<Int8Array>(() => new Int8Array(9).fill(UNCOLOURED));
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const patternSet = useMemo(() => buildPatterns(n, 'ap', length), [n, length]);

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

  const reset = (nextN: number, keep = true) => {
    setN(nextN);
    setColours((prev) => {
      const grown = new Int8Array(nextN + 1).fill(UNCOLOURED);
      if (keep) {
        for (let i = 1; i <= Math.min(nextN, prev.length - 1); i++) grown[i] = prev[i];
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
          `Found in ${result.steps.toLocaleString()} search steps. Every ${length}-term progression inside 1 to ${n} now carries at least two colours.`,
        );
      } else if (result.status === 'impossible') {
        setMessage(
          `Exhausted in ${result.steps.toLocaleString()} steps: no ${colourCount}-colouring of 1 to ${n} avoids a monochromatic progression of length ${length}. So W(${colourCount},${length}) is at most ${n}.`,
        );
      } else {
        setMessage(
          `The search spent its ${SOLVER_BUDGET.toLocaleString()}-step budget without settling this case. W(2,5) = 178 takes roughly 280 million steps by this method, and W(2,6) = 1132 took a purpose-built parallel search.`,
        );
      }
      setBusy(false);
    }, 20);
  };

  const solved = uncoloured === 0 && violations.length === 0;
  const cellSize = n > 60 ? 'w-7 h-7 text-[10px]' : n > 30 ? 'w-8 h-8 text-[11px]' : 'w-9 h-9 text-xs';

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="grid sm:grid-cols-3 gap-4">
        <LabeledSlider
          label="Colour 1 to n"
          value={n}
          min={3}
          max={MAX_N}
          onValueChange={reset}
          className="sm:col-span-1"
        />
        <div>
          <span className="block text-xs text-muted-foreground mb-1">Colours</span>
          <div className="flex gap-2">
            {[2, 3, 4].map((count) => (
              <ToggleButton
                pressed={colourCount === count}
                onPressedChange={() => {
                  setColourCount(count);
                  reset(n, false);
                }}
                key={count}
              >
                {count}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div>
          <span className="block text-xs text-muted-foreground mb-1">
            Progression length
          </span>
          <div className="flex gap-2">
            {[3, 4, 5].map((value) => (
              <ToggleButton
                pressed={length === value}
                onPressedChange={() => {
                  setLength(value);
                  reset(n, false);
                }}
                tone="blue"
                key={value}
              >
                {value}
              </ToggleButton>
            ))}
          </div>
        </div>
      </div>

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
              className={`${cellSize} rounded-lg border font-mono font-semibold transition-all touch-none ${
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
        <ActionButton onClick={() => reset(n, false)}>
          Clear
        </ActionButton>
        <span className="text-[11px] text-muted-foreground">
          Tap a number to cycle its colour.
        </span>
      </div>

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
              {violations.length === 1 ? 'progression' : 'progressions'} of length {length}
            </p>
            <p className="text-xs font-mono text-muted-foreground mt-1">
              {violations
                .slice(0, 5)
                .map(
                  (hit) =>
                    `${hit.pattern.label} (step ${
                      hit.pattern.members[1] - hit.pattern.members[0]
                    }, all ${INTEGER_COLOURS[hit.colour].name})`,
                )
                .join('  ·  ')}
              {violations.length > 5 && '  ·  …'}
            </p>
          </>
        ) : solved ? (
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Clean. Every arithmetic progression of length {length} inside 1 to {n}{' '}
            carries at least two colours.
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

      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Van der Waerden numbers
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {WAERDEN_NUMBERS.map((fact) => {
            const reachable = fact.value <= MAX_N && fact.length <= 5 && fact.colours <= 4;
            const selected =
              colourCount === fact.colours && length === fact.length;
            return (
              <button
                key={`${fact.colours}-${fact.length}`}
                disabled={!reachable}
                onClick={() => {
                  setColourCount(fact.colours);
                  setLength(fact.length);
                  reset(Math.min(MAX_N, fact.value), false);
                }}
                className={`text-left rounded-lg p-2 border transition-colors ${
                  selected
                    ? 'border-rose-400 bg-primary/10 dark:border-rose-500'
                    : 'border-border'
                } ${reachable ? 'hover:border-rose-300 dark:hover:border-rose-600' : 'opacity-70 cursor-default'}`}
              >
                <div className="text-sm font-mono font-bold text-module">
                  W({fact.colours},{fact.length}) = {fact.value}
                </div>
                <div className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {fact.who}
                  {fact.live ? ' · settled on this page' : ' · quoted, not re-derived here'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        W(k, r) is the first n at which every k-colouring of 1 to n contains a
        monochromatic progression of length r, so the escapable range is
        1 to W − 1. Fewer than ten of these numbers have ever been determined,
        and the largest, W(2,6) = 1132, took a specialised parallel search. Van
        der Waerden&rsquo;s proof gives no usable bound at all — the function it
        produces grows faster than any tower of exponentials, and it took until
        1988 for Shelah to bring it down to something merely astronomical.
      </p>
    </div>
  );
}
