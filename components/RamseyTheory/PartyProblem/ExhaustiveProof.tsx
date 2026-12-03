'use client';

import React, { useState, useEffect, useRef } from 'react';
import { scanAllTwoColourings, edgeCount, type ExhaustiveScan } from '@/lib/ramsey/colouring';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The whole proof that R(3,3) = 6, run in the browser.
 *
 * Every two-colouring of K5 and K6 is generated and tested. Twelve of the 1024
 * colourings of five vertices survive; none of the 32,768 colourings of six do.
 * Nothing here is quoted from a table — the numbers appear because the search
 * ran.
 */

interface Result extends ExhaustiveScan {
  elapsedMs: number;
}

export function ExhaustiveProof() {
  const [results, setResults] = useState<Record<number, Result>>({});
  const [running, setRunning] = useState<number | null>(null);
  const cancelled = useRef(false);

  useEffect(() => () => { cancelled.current = true; }, []);

  const run = (n: number) => {
    setRunning(n);
    // Yield a frame so the button state paints before the search blocks.
    window.setTimeout(() => {
      if (cancelled.current) return;
      const started = performance.now();
      const scan = scanAllTwoColourings(n);
      const elapsedMs = performance.now() - started;
      setResults((prev) => ({ ...prev, [n]: { ...scan, elapsedMs } }));
      setRunning(null);
    }, 30);
  };

  const rows = [5, 6];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="space-y-3">
        {rows.map((n) => {
          const result = results[n];
          const edges = edgeCount(n);
          return (
            <div
              key={n}
              className="rounded-lg border border-border p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-sm font-semibold text-foreground">
                  {n} people — {edges} edges, <MathText>{(2 ** edges).toLocaleString()}</MathText> colourings
                </span>
                <ActionButton primary onClick={() => run(n)} disabled={running !== null}>
                  {running === n ? 'Checking…' : result ? 'Run again' : 'Check every colouring'}
                </ActionButton>
              </div>

              {result && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-lg font-bold font-mono text-foreground">
                      <MathText>{result.total.toLocaleString()}</MathText>
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      colourings tested
                    </div>
                  </div>
                  <div>
                    <div
                      className={`text-lg font-bold font-mono ${
                        result.good > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-module'
                      }`}
                    >
                      {result.good}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      with no monochromatic triangle
                    </div>
                  </div>
                  <div>
                    <div className="text-lg font-bold font-mono text-muted-foreground">
                      <MathText>{result.elapsedMs < 1000
                        ? `${result.elapsedMs.toFixed(0)} ms`
                        : `${(result.elapsedMs / 1000).toFixed(1)} s`}</MathText>
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      time taken
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {results[6] && (
        <div className="rounded-lg bg-primary/10 p-3">
          <p className="text-sm text-module">
            Zero out of <MathText>{results[6].total.toLocaleString()}</MathText>. That is not
            evidence that six people always contain a monochromatic triangle —
            it is a proof, because there was nothing left to check.
          </p>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        This is the crudest possible argument and it works only because six
        vertices have fifteen edges. Add one person and the search grows to over
        two million colourings; reach the seventeen vertices needed for R(4,4)
        and it becomes 2¹³⁶, about 9 × 10⁴⁰. Checking a billion of those every
        second since the Big Bang would have covered roughly a hundred-trillionth
        of them. Brute force runs out almost immediately, which is why the rest
        of the subject exists.
      </p>
    </div>
  );
}
