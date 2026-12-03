'use client';

import React, { useMemo, useState } from 'react';
import { ERDOS_SZEKERES_BASE } from '@/lib/ramsey/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * Pascal's triangle, read as a table of Ramsey bounds.
 *
 * The induction R(s,t) ≤ R(s−1,t) + R(s,t−1) is Pascal's rule with different
 * labels, so unwinding it lands exactly on C(s+t−2, s−1). On the diagonal that
 * is the central binomial coefficient, which is comfortably below 4ᵏ — and that
 * single observation was the state of the art from 1935 until 2023.
 */

const MIN_K = 2;
const MAX_K = 9;
const CELL_W = 46;
const CELL_H = 26;

function binomial(n: number, j: number): number {
  let result = 1;
  for (let i = 0; i < j; i++) result = (result * (n - i)) / (i + 1);
  return Math.round(result);
}

/** log10 C(2k−2, k−1), safe for any k the slider or the table can reach. */
function log10CentralBinomial(k: number): number {
  let total = 0;
  for (let i = 1; i <= k - 1; i++) total += Math.log10((k - 1 + i) / i);
  return total;
}

function BigNumber({ log10 }: { log10: number }) {
  if (log10 < 15) {
    return <><MathText>{Math.round(10 ** log10).toLocaleString()}</MathText></>;
  }
  const exponent = Math.floor(log10);
  const mantissa = 10 ** (log10 - exponent);
  return (
    <>
      <MathText>{mantissa.toFixed(2)}</MathText> × 10<sup>{exponent}</sup>
    </>
  );
}

const EXTENDED_K = [10, 20, 50, 100];

export function BinomialBound() {
  const [k, setK] = useState(5);
  const [hover, setHover] = useState<{ n: number; j: number } | null>(null);

  const rows = 2 * k - 2;
  const targetJ = k - 1;

  const triangle = useMemo(() => {
    const out: number[][] = [];
    for (let n = 0; n <= rows; n++) {
      const row: number[] = [];
      for (let j = 0; j <= n; j++) row.push(binomial(n, j));
      out.push(row);
    }
    return out;
  }, [rows]);

  const width = (rows + 1) * CELL_W;
  const height = (rows + 1) * CELL_H + 8;

  const centre = binomial(rows, targetJ);
  const fourToTheK = ERDOS_SZEKERES_BASE ** k;
  // A stale hover can outlive a change in k, so fall back to the target cell.
  const shown = hover && hover.n <= rows ? hover : { n: rows, j: targetJ };
  const shownS = shown.j + 1;
  const shownT = shown.n - shown.j + 1;

  const cellX = (n: number, j: number) => ((rows - n) / 2 + j) * CELL_W + CELL_W / 2;
  const cellY = (n: number) => n * CELL_H + CELL_H / 2 + 4;

  const isAncestor = (n: number, j: number) =>
    n <= rows && j <= targetJ && targetJ - (rows - n) <= j;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground shrink-0">Clique size k</label>
        <RangeInput
          min={MIN_K}
          max={MAX_K}
          value={k}
          onChange={(e) => setK(parseInt(e.target.value, 10))}
          className="flex-1"
          aria-label="Clique size k"
        />
        <span className="text-xs font-mono text-muted-foreground w-8 text-right">
          {k}
        </span>
      </div>

      <div className="overflow-x-auto -mx-1 px-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[300px] touch-none select-none"
          role="img"
          aria-label="Pascal's triangle with the Ramsey recursion highlighted"
          onPointerLeave={() => setHover(null)}
        >
          {/* The two parent cells feeding the target, drawn as the recursion. */}
          {rows >= 1 && (
            <>
              <line
                x1={cellX(rows - 1, targetJ - 1)}
                y1={cellY(rows - 1) + 8}
                x2={cellX(rows, targetJ)}
                y2={cellY(rows) - 10}
                className="stroke-rose-500 dark:stroke-rose-400"
                strokeWidth="1.5"
              />
              <line
                x1={cellX(rows - 1, targetJ)}
                y1={cellY(rows - 1) + 8}
                x2={cellX(rows, targetJ)}
                y2={cellY(rows) - 10}
                className="stroke-sky-500 dark:stroke-sky-400"
                strokeWidth="1.5"
              />
            </>
          )}

          {triangle.map((row, n) =>
            row.map((value, j) => {
              const isTarget = n === rows && j === targetJ;
              const isParent =
                n === rows - 1 && (j === targetJ - 1 || j === targetJ);
              const inCone = isAncestor(n, j);
              const isHovered = hover?.n === n && hover?.j === j;

              return (
                <g
                  key={`${n}-${j}`}
                  onPointerEnter={() => setHover({ n, j })}
                  onPointerDown={() => setHover({ n, j })}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={cellX(n, j) - CELL_W / 2 + 2}
                    y={cellY(n) - CELL_H / 2 + 1}
                    width={CELL_W - 4}
                    height={CELL_H - 2}
                    rx="4"
                    strokeWidth={isHovered ? 1.5 : 0}
                    className={`${
                      isTarget
                        ? 'fill-rose-600 dark:fill-rose-500'
                        : isParent
                          ? 'fill-rose-200 dark:fill-rose-800/70'
                          : inCone
                            ? 'fill-rose-50 dark:fill-rose-900/25'
                            : 'fill-gray-50 dark:fill-gray-900/40'
                    } ${isHovered ? 'stroke-rose-500 dark:stroke-rose-300' : 'stroke-none'}`}
                  />
                  <text
                    x={cellX(n, j)}
                    y={cellY(n) + 4}
                    textAnchor="middle"
                    className={`text-[11px] font-mono ${
                      isTarget
                        ? 'fill-white font-semibold'
                        : inCone
                          ? 'fill-rose-800 dark:fill-rose-200'
                          : 'fill-gray-500 dark:fill-gray-400'
                    }`}
                  >
                    <SvgMathText>{value.toLocaleString()}</SvgMathText>
                  </text>
                </g>
              );
            }),
          )}
        </svg>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
            Cell under the pointer
          </div>
          <div className="font-mono text-xs text-foreground">
            C({shown.n},{shown.j}) = <MathText>{binomial(shown.n, shown.j).toLocaleString()}</MathText>
          </div>
          <div className="font-mono text-xs text-module mt-1">
            R({shownS},{shownT}) ≤ <MathText>{binomial(shown.n, shown.j).toLocaleString()}</MathText>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1.5">
            Every cell of the triangle is an Erdős–Szekeres bound. The second diagonal, all the
            1, 2, 3, 4 …, is the base case R(2,t) = t; Pascal&rsquo;s rule is the induction.
          </p>
        </div>

        <div className="rounded-lg bg-primary/10 p-3 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wide text-module">
            On the diagonal, k = {k}
          </div>
          <div className="flex justify-between font-mono text-xs text-foreground">
            <span>C({rows},{targetJ})</span>
            <span className="font-semibold"><MathText>{centre.toLocaleString()}</MathText></span>
          </div>
          <div className="flex justify-between font-mono text-xs text-foreground">
            <span>4<MathText>{superscript(k)}</MathText></span>
            <span><MathText>{fourToTheK.toLocaleString()}</MathText></span>
          </div>
          <div className="h-2 rounded-full bg-rose-200 dark:bg-rose-900/60 overflow-hidden">
            <div
              className="h-full bg-rose-600 dark:bg-rose-400"
              style={{ width: `${(centre / fourToTheK) * 100}%` }}
            />
          </div>
          <p className="text-[11px] text-foreground/80">
            The central binomial coefficient is about <MathText>{(fourToTheK / centre).toFixed(1)}</MathText>× smaller
            than 4<sup>{k}</sup> here, and the ratio grows like √k. So R(k,k) &lt; 4<sup>k</sup>{' '}
            is a genuine round-down — the shape of the bound, not the constant, is what mattered.
          </p>
        </div>
      </div>

      <div>
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">
          Beyond the triangle
        </div>
        <div className="grid grid-cols-3 gap-x-3 gap-y-1 text-[11px] font-mono">
          <span className="text-muted-foreground">k</span>
          <span className="text-muted-foreground">C(2k−2, k−1)</span>
          <span className="text-muted-foreground">4ᵏ</span>
          {EXTENDED_K.map((value) => (
            <React.Fragment key={value}>
              <span className="text-foreground/80">{value}</span>
              <span className="text-module">
                <BigNumber log10={log10CentralBinomial(value)} />
              </span>
              <span className="text-muted-foreground">
                <BigNumber log10={value * Math.log10(ERDOS_SZEKERES_BASE)} />
              </span>
            </React.Fragment>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground mt-2">
          By k = 100 the bound says R(100,100) is at most a 59-digit number. Nobody has ever
          computed a Ramsey number past the single digits of k, and the honest gap between what
          this bound permits and what is known is the whole subject.
        </p>
      </div>
    </div>
  );
}

/** Unicode superscript for a small integer, for use inside plain SVG or text. */
function superscript(value: number): string {
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(value)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}
