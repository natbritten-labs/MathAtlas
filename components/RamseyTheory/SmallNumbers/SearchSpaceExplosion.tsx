'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { edgeCount, scanAllTwoColourings } from '@/lib/ramsey/colouring';
import { RAMSEY_VALUES } from '@/lib/ramsey/constants';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Why nobody is going to settle R(5,5) by checking.
 *
 * K_n has C(n,2) edges and therefore 2^C(n,2) two-colourings. That count passes
 * the number of atoms in the observable universe somewhere around n = 25, and
 * the graphs the open problems live on are four times that size. Everything
 * here is computed as a base-10 logarithm; the quantities themselves would
 * overflow a double before the slider left its first few notches.
 */

const LOG10_2 = Math.log10(2);
/** Atoms in the observable universe, as an exponent. */
const ATOMS_LOG10 = 80;
/** The largest n for which running the scan inline is reasonable. */
const SCAN_LIMIT = 7;

function digitsOfColourings(n: number): number {
  return ((n * (n - 1)) / 2) * LOG10_2;
}

function Magnitude({ log10 }: { log10: number }) {
  if (log10 < 6) return <><MathText>{Math.round(10 ** log10).toLocaleString()}</MathText></>;
  const exponent = Math.floor(log10);
  const mantissa = 10 ** (log10 - exponent);
  return (
    <>
      <MathText>{mantissa.toFixed(2)}</MathText> × 10<sup><MathText>{exponent.toLocaleString()}</MathText></sup>
    </>
  );
}

interface ScanResult {
  n: number;
  total: number;
  good: number;
  hasWitness: boolean;
}

export function SearchSpaceExplosion() {
  const [n, setN] = useState(17);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const milestones = useMemo(() => {
    const at = (s: number, t: number) => RAMSEY_VALUES.find((r) => r.s === s && r.t === t)!;
    const r55 = at(5, 5);
    const r66 = at(6, 6);
    return [
      {
        n: at(3, 3).lower,
        title: 'R(3,3) = 6',
        detail: 'The one case ever settled by looking at every colouring',
      },
      {
        n: at(4, 4).lower - 1,
        title: 'The Paley witness',
        detail: 'K₁₇ two-coloured with no monochromatic K₄ — found by arithmetic, not search',
      },
      {
        n: r55.lower,
        title: 'R(5,5) ≥ 43',
        detail: 'The smallest value R(5,5) could still take',
      },
      {
        n: r66.lower,
        title: 'R(6,6) ≥ 102',
        detail: 'A lower bound that has not moved since 1965',
      },
      {
        n: r66.upper,
        title: 'R(6,6) ≤ 165',
        detail: 'The other end of the interval',
      },
    ];
  }, []);

  const axisMax = Math.max(
    ...milestones.map((m) => digitsOfColourings(m.n)),
    digitsOfColourings(n),
  );

  const runScan = useCallback((size: number) => {
    setRunning(true);
    timer.current = window.setTimeout(() => {
      const result = scanAllTwoColourings(size);
      setScan({
        n: size,
        total: result.total,
        good: result.good,
        hasWitness: result.witness !== null,
      });
      setRunning(false);
      timer.current = null;
    }, 20);
  }, []);

  const edges = edgeCount(n);
  const currentDigits = digitsOfColourings(n);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground shrink-0">Vertices n</label>
        <RangeInput
          min={3}
          max={165}
          value={n}
          onChange={(e) => setN(parseInt(e.target.value, 10))}
          className="flex-1"
          aria-label="Number of vertices"
        />
        <span className="text-xs font-mono text-muted-foreground w-8 text-right">
          {n}
        </span>
      </div>

      <div className="rounded-lg bg-primary/10 p-3 font-mono text-xs space-y-1">
        <div className="text-foreground/80">
          K<sub>{n}</sub> has <MathText>{edges.toLocaleString()}</MathText> edges
        </div>
        <div className="text-sm text-module">
          2<sup><MathText>{edges.toLocaleString()}</MathText></sup> ≈ <Magnitude log10={currentDigits} /> two-colourings
        </div>
        <div className="text-muted-foreground text-[11px]">
          <MathText>{Math.round(currentDigits).toLocaleString()}</MathText> digits;{' '}
          <MathText>{currentDigits > ATOMS_LOG10
            ? `${(currentDigits / ATOMS_LOG10).toFixed(1)}× the digits in the atom count of the observable universe`
            : 'still smaller than the number of atoms in the observable universe'}</MathText>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Digits in the number of colourings
        </div>

        {milestones.map((milestone) => {
          const digits = digitsOfColourings(milestone.n);
          return (
            <button
              key={milestone.n}
              type="button"
              onClick={() => setN(milestone.n)}
              className="w-full text-left group"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`text-[11px] ${
                    n === milestone.n
                      ? 'text-module font-semibold'
                      : 'text-foreground/80'
                  }`}
                >
                  <MathText>{milestone.title}</MathText>
                </span>
                <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                  10<sup><MathText>{Math.round(digits).toLocaleString()}</MathText></sup>
                </span>
              </div>
              <div className="relative h-2.5 rounded bg-secondary overflow-hidden mt-0.5">
                <div
                  className={`h-full rounded transition-all ${
                    n === milestone.n
                      ? 'bg-rose-600 dark:bg-rose-400'
                      : 'bg-rose-400/70 dark:bg-rose-500/70 group-hover:bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(0.4, (digits / axisMax) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                <MathText>{milestone.detail}</MathText>
              </div>
            </button>
          );
        })}

        <div className="relative h-6 mt-1">
          <div
            className="absolute top-0 bottom-0 border-l border-dashed border-sky-500 dark:border-sky-400"
            style={{ left: `${(ATOMS_LOG10 / axisMax) * 100}%` }}
          />
          <span
            className="absolute top-1 text-[10px] text-sky-600 dark:text-sky-400 whitespace-nowrap pl-1"
            style={{ left: `${(ATOMS_LOG10 / axisMax) * 100}%` }}
          >
            10⁸⁰ — atoms in the observable universe
          </span>
        </div>
      </div>

      <div className="rounded-lg bg-muted/50 p-3 space-y-2">
        <div className="text-xs font-semibold text-foreground">
          Run the exhaustive scan
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[4, 5, 6, SCAN_LIMIT].map((size) => (
            <ActionButton onClick={() => runScan(size)} key={size} disabled={running}>
              K<sub>{size}</sub>
            </ActionButton>
          ))}
          {running && (
            <span className="text-[11px] text-muted-foreground">searching…</span>
          )}
        </div>

        {scan && !running && (
          <div className="font-mono text-[11px] text-foreground space-y-0.5">
            <div>
              <MathText>{scan.total.toLocaleString()}</MathText> colourings of K<sub>{scan.n}</sub> examined
            </div>
            <div className={scan.good > 0 ? 'text-sky-600 dark:text-sky-400' : 'text-module'}>
              <MathText>{scan.good.toLocaleString()}</MathText> avoid a monochromatic triangle
            </div>
            <div className="text-muted-foreground">
              <MathText>{scan.hasWitness
                ? `K${scan.n} can be two-coloured with no monochromatic triangle`
                : `No colouring of K${scan.n} avoids one — so R(3,3) ≤ ${scan.n}`}</MathText>
            </div>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          This is a real exhaustive search, not a lookup: it enumerates all 2 raised to the edge
          count of colourings and tests every triple in each. At K₆ that is 32,768 colourings and
          the answer arrives instantly; at K₇ it is 2,097,152 and you can feel it. The routine
          refuses to run past 24 edges, which is n = 7, because the next step up is already
          hopeless.
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        Brute force works on exactly one Ramsey number and then stops. Isomorphism reduction does
        not save it either: quotienting the colourings of K₄₃ by its 43! relabellings divides by
        roughly 10<sup>52</sup>, which removes 52 digits from a 272-digit number. Every value
        beyond R(4,4) has been
        approached with structure — algebraic constructions from below, clever counting from
        above — and the two ends have never met.
      </p>
    </div>
  );
}
