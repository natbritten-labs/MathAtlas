'use client';

import React, { useMemo, useState } from 'react';
import {
  MULTICOLOUR_TRIANGLE,
  classicalMulticolourUpperBound,
} from '@/lib/ramsey/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * What was known about R_k(3) before 2026, drawn to scale.
 *
 * Below: blow-ups of the two classical witnesses. Sixteen vertices on three
 * colours and five on two can be combined in any proportion, and one spare
 * colour still doubles the vertex count, so the best product bound at k colours
 * is the largest 16^a · 5^b · 2^c with 3a + 2b + c ≤ k. Each of those three
 * factors is verified triangle-free elsewhere in this module.
 *
 * Above: ⌊e·k!⌋ + 1.
 *
 * One is exponential, the other factorial, and nothing in between was ever
 * ruled out.
 */

const K_MAX = 30;
const WIDTH = 660;
const HEIGHT = 132;
const PAD_LEFT = 40;
const PAD_RIGHT = 20;

const LOG16 = Math.log10(16);
const LOG5 = Math.log10(5);
const LOG2 = Math.log10(2);

interface ProductBound {
  log10: number;
  gf16: number;
  pentagons: number;
  pairs: number;
}

/** The best blow-up available with k colours, in log space. */
function productBound(k: number): ProductBound {
  let best: ProductBound = { log10: 0, gf16: 0, pentagons: 0, pairs: 0 };
  for (let gf16 = 0; 3 * gf16 <= k; gf16++) {
    for (let pentagons = 0; 3 * gf16 + 2 * pentagons <= k; pentagons++) {
      const pairs = k - 3 * gf16 - 2 * pentagons;
      const log10 = gf16 * LOG16 + pentagons * LOG5 + pairs * LOG2;
      if (log10 > best.log10) best = { log10, gf16, pentagons, pairs };
    }
  }
  return best;
}

/** log10 of ⌊e·k!⌋ + 1, exact while a double can hold the factorial exactly. */
function logCeiling(k: number): number {
  if (k <= 14) return Math.log10(classicalMulticolourUpperBound(k));
  let total = Math.log10(Math.E);
  for (let i = 2; i <= k; i++) total += Math.log10(i);
  return total;
}

function PowerOfTen({ log10 }: { log10: number }) {
  if (log10 < 12) return <><MathText>{Math.round(10 ** log10).toLocaleString()}</MathText></>;
  const exponent = Math.floor(log10);
  return (
    <>
      <MathText>{(10 ** (log10 - exponent)).toFixed(2)}</MathText> × 10<sup>{exponent}</sup>
    </>
  );
}

export function TheGap() {
  const [k, setK] = useState(4);

  const maxLog = logCeiling(K_MAX);
  const lower = useMemo(() => productBound(k), [k]);
  const upper = logCeiling(k);
  const known = MULTICOLOUR_TRIANGLE.find((record) => record.colours === k);

  const toX = (log10: number) =>
    PAD_LEFT + (log10 / maxLog) * (WIDTH - PAD_LEFT - PAD_RIGHT);

  const perColour = 10 ** (lower.log10 / k);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground shrink-0">colours k</label>
        <RangeInput
          min={2}
          max={K_MAX}
          value={k}
          onChange={(e) => setK(parseInt(e.target.value, 10))}
          className="flex-1"
          aria-label="Number of colours"
        />
        <span className="text-xs font-mono text-muted-foreground w-8 text-right">
          {k}
        </span>
      </div>

      <div className="overflow-x-auto -mx-1 px-1">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto min-w-[340px] select-none"
          role="img"
          aria-label="The range between the classical lower and upper bounds for the k-colour triangle Ramsey number"
        >
          <rect x="0" y="0" width={WIDTH} height={HEIGHT} rx="10" className="fill-[#12070c]" />

          {[0, 5, 10, 15, 20, 25, 30].map((decade) => (
            <g key={decade}>
              <line
                x1={toX(decade)}
                y1={22}
                x2={toX(decade)}
                y2={HEIGHT - 26}
                stroke="#ffffff"
                strokeOpacity="0.08"
              />
              <text
                x={toX(decade)}
                y={HEIGHT - 10}
                textAnchor="middle"
                className="text-[9px] font-mono"
                fill="#94a3b8"
              >
                10<tspan dy="-3" fontSize="7">{decade}</tspan>
              </text>
            </g>
          ))}

          {/* Everything the classical bounds permit. */}
          <text x={PAD_LEFT} y={16} className="text-[10px] font-mono" fill="#fda4af">
            left edge: product bound
          </text>
          <text
            x={WIDTH - PAD_RIGHT}
            y={16}
            textAnchor="end"
            className="text-[10px] font-mono"
            fill="#fbbf24"
          >
            right edge: ⌊e·k!⌋ + 1
          </text>
          <rect
            x={toX(lower.log10)}
            y={44}
            width={Math.max(2, toX(upper) - toX(lower.log10))}
            height={30}
            rx="5"
            fill="#f43f5e"
            fillOpacity="0.28"
            stroke="#f43f5e"
            strokeOpacity="0.8"
          />

          {/* What is actually known, when anything is. */}
          {known && (
            <>
              <rect
                x={toX(Math.log10(known.lower))}
                y={80}
                width={Math.max(3, toX(Math.log10(known.upper)) - toX(Math.log10(known.lower)))}
                height={16}
                rx="4"
                fill="#38bdf8"
                fillOpacity="0.75"
              />
              <text
                x={toX(Math.log10(known.upper)) + 8}
                y={92}
                className="text-[10px] font-mono"
                fill="#7dd3fc"
              >
                known: <SvgMathText>{known.lower.toLocaleString()}</SvgMathText>–<SvgMathText>{known.upper.toLocaleString()}</SvgMathText>
              </text>
            </>
          )}
          {!known && (
            <text x={PAD_LEFT} y={92} className="text-[10px]" fill="#64748b">
              nothing at all is known at this many colours
            </text>
          )}
        </svg>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="rounded-lg bg-muted/50 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            From below
          </div>
          <div className="font-mono text-sm text-module">
            &gt; <PowerOfTen log10={lower.log10} />
          </div>
          <p className="text-[11px] text-muted-foreground">
            <MathText>{[
              lower.gf16 > 0 && `${lower.gf16} × GF(16)`,
              lower.pentagons > 0 && `${lower.pentagons} × pentagon`,
              lower.pairs > 0 && `${lower.pairs} × doubling`,
            ]
              .filter(Boolean)
              .join(' + ')}</MathText>{' '}
            — about <MathText>{perColour.toFixed(3)}</MathText> per colour, so the growth is
            exponential and nothing more.
          </p>
        </div>

        <div className="rounded-lg bg-muted/50 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            From above
          </div>
          <div className="font-mono text-sm text-amber-600 dark:text-amber-400">
            ≤ <PowerOfTen log10={upper} />
          </div>
          <p className="text-[11px] text-muted-foreground">
            One greedy neighbourhood argument, unchanged since the 1950s and
            still the best general ceiling anybody has.
          </p>
        </div>

        <div className="rounded-lg bg-primary/10 p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wide text-module">
            The gap
          </div>
          <div className="font-mono text-sm text-foreground">
            <PowerOfTen log10={upper - lower.log10} />×
          </div>
          <p className="text-[11px] text-foreground/80">
            The true value could sit anywhere across that factor, and until 2026
            no argument existed that ruled out either end.
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-muted/50 p-3">
        <p className="text-xs text-foreground/80">
          {known ? (
            <>
              At {k} colours the value is{' '}
              {known.known ? (
                <>known exactly: R<sub>{k}</sub>(3) = {known.lower}.</>
              ) : (
                <>
                  known to lie between <MathText>{known.lower.toLocaleString()}</MathText> and{' '}
                  <MathText>{known.upper.toLocaleString()}</MathText> — a much tighter window than the
                  general bounds allow, because dedicated constructions and
                  computer searches beat both of them at this size. The general
                  argument only places it above{' '}
                  <MathText>{Math.round(10 ** lower.log10).toLocaleString()}</MathText> and at most{' '}
                  <MathText>{Math.round(10 ** upper).toLocaleString()}</MathText>.
                </>
              )}
            </>
          ) : (
            <>
              Past six colours there is no table to consult. Every statement
              about R<sub>{k}</sub>(3) is one of these two bounds, and they are a
              factor of <PowerOfTen log10={upper - lower.log10} /> apart.
            </>
          )}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        Both bars are logarithmic. Drag k upward and watch the rose bar stretch:
        the lower end climbs by a constant factor per colour while the upper end
        climbs by a factor of k, so the range widens without limit. Deciding
        which end is the truth is Erdős Problem 183.
      </p>
    </div>
  );
}
