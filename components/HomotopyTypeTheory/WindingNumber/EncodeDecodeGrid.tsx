'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * The encode-decode method applied to the natural numbers.
 *
 * A code family defined by double recursion:
 *   code(0, 0)             :≡ 1        (Unit — "equal")
 *   code(succ m, 0)        :≡ 0        (Empty)
 *   code(0, succ n)        :≡ 0        (Empty)
 *   code(succ m, succ n)   :≡ code(m, n)
 *
 * Clicking a cell walks the recursion down the diagonal until it lands on an
 * axis, which is where the Peano facts come from: zero is never a successor,
 * and successor is injective.
 */

const N = 8;
const CELL = 40;
const PAD_L = 46;
const PAD_T = 40;

interface Step {
  m: number;
  n: number;
  /** narration for this step */
  text: string;
  /** true once the recursion has bottomed out */
  terminal: boolean;
}

/** Unfold the double recursion from (m, n) down to an axis. */
function unfold(m: number, n: number): Step[] {
  const steps: Step[] = [];
  let i = m;
  let j = n;

  steps.push({
    m: i,
    n: j,
    text: `Start: code(${i}, ${j}).`,
    terminal: false,
  });

  while (i > 0 && j > 0) {
    const ni = i - 1;
    const nj = j - 1;
    steps.push({
      m: ni,
      n: nj,
      text: `Both are successors, so code(${i}, ${j}) ≡ code(${ni}, ${nj}) — peel one successor off each side.`,
      terminal: false,
    });
    i = ni;
    j = nj;
  }

  if (i === 0 && j === 0) {
    steps.push({
      m: 0,
      n: 0,
      text: 'Bottom: code(0, 0) ≡ 1, the unit type. Inhabited — the two numbers are equal.',
      terminal: true,
    });
  } else {
    const which = i === 0 ? `code(0, ${j})` : `code(${i}, 0)`;
    steps.push({
      m: i,
      n: j,
      text: `Bottom: ${which} ≡ 0, the empty type. Uninhabited — no path can exist between these numbers.`,
      terminal: true,
    });
  }

  return steps;
}

export function EncodeDecodeGrid({ className = '' }: { className?: string }) {
  const [selected, setSelected] = useState<{ m: number; n: number } | null>({ m: 5, n: 5 });
  const [step, setStep] = useState(0);

  const steps = useMemo(
    () => (selected ? unfold(selected.m, selected.n) : []),
    [selected]
  );
  const current = steps[Math.min(step, steps.length - 1)];

  const select = (m: number, n: number) => {
    setSelected({ m, n });
    setStep(0);
  };

  const width = PAD_L + (N + 1) * CELL + 16;
  const height = PAD_T + (N + 1) * CELL + 16;

  /** cells already visited by the walk, for the trail */
  const trail = steps.slice(0, step + 1);

  return (
    <div className={`w-full ${className}`}>
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* The grid */}
          <div className="flex-shrink-0 overflow-x-auto">
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              className="max-w-full h-auto"
              role="img"
              aria-label="Grid of code(m, n) for natural numbers m and n"
            >
              {/* axis labels */}
              <text
                x={PAD_L - 30}
                y={PAD_T - 14}
                className="fill-gray-500 dark:fill-gray-400"
                fontSize="12"
                fontFamily="monospace"
              >
                m ↓ n →
              </text>
              {Array.from({ length: N + 1 }, (_, n) => (
                <text
                  key={`cn-${n}`}
                  x={PAD_L + n * CELL + CELL / 2}
                  y={PAD_T - 10}
                  textAnchor="middle"
                  className="fill-gray-500 dark:fill-gray-400"
                  fontSize="12"
                  fontFamily="monospace"
                >
                  {n}
                </text>
              ))}
              {Array.from({ length: N + 1 }, (_, m) => (
                <text
                  key={`rm-${m}`}
                  x={PAD_L - 12}
                  y={PAD_T + m * CELL + CELL / 2 + 4}
                  textAnchor="end"
                  className="fill-gray-500 dark:fill-gray-400"
                  fontSize="12"
                  fontFamily="monospace"
                >
                  {m}
                </text>
              ))}

              {/* cells */}
              {Array.from({ length: N + 1 }, (_, m) =>
                Array.from({ length: N + 1 }, (_, n) => {
                  const equal = m === n;
                  const isSelected = selected?.m === m && selected?.n === n;
                  const trailIndex = trail.findIndex((s) => s.m === m && s.n === n);
                  const onTrail = trailIndex >= 0;
                  const isCurrent = current && current.m === m && current.n === n;

                  return (
                    <g key={`${m}-${n}`}>
                      <rect
                        x={PAD_L + n * CELL}
                        y={PAD_T + m * CELL}
                        width={CELL - 3}
                        height={CELL - 3}
                        rx="4"
                        className={
                          equal
                            ? 'fill-violet-500/80 dark:fill-violet-500/70'
                            : 'fill-gray-200 dark:fill-gray-900'
                        }
                        stroke={onTrail ? '#f0abfc' : 'transparent'}
                        strokeWidth={isCurrent ? 3 : onTrail ? 2 : 0}
                        style={{ cursor: 'pointer', transition: 'stroke 150ms' }}
                        onClick={() => select(m, n)}
                      />
                      <text
                        x={PAD_L + n * CELL + (CELL - 3) / 2}
                        y={PAD_T + m * CELL + (CELL - 3) / 2 + 4}
                        textAnchor="middle"
                        fontSize="12"
                        fontFamily="monospace"
                        pointerEvents="none"
                        className={
                          equal
                            ? 'fill-white'
                            : 'fill-gray-400 dark:fill-gray-600'
                        }
                      >
                        {equal ? '1' : '0'}
                      </text>
                      {isSelected && (
                        <rect
                          x={PAD_L + n * CELL - 2}
                          y={PAD_T + m * CELL - 2}
                          width={CELL + 1}
                          height={CELL + 1}
                          rx="5"
                          fill="none"
                          stroke="#a78bfa"
                          strokeWidth="2"
                          strokeDasharray="3 2"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })
              )}
            </svg>
          </div>

          {/* Side panel */}
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-module mb-2">
              The recursion, one step at a time
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              Click any cell to unfold code(m, n). Lit cells are the unit type — the two numbers
              are equal. Dark cells are the empty type — nothing can connect them.
            </p>

            {current && (
              <div className="rounded-md bg-muted/50 border border-border p-3 mb-3">
                <div className="font-mono text-sm text-module mb-1">
                  code({current.m}, {current.n})
                </div>
                <p className="text-xs text-foreground/80 leading-relaxed">
                  {current.text}
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 mb-4">
              <ActionButton
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
              >
                Back
              </ActionButton>
              <ActionButton
                primary
                onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
                disabled={step >= steps.length - 1}
              >
                Step down the diagonal
              </ActionButton>
              <span className="text-xs text-muted-foreground font-mono">
                {Math.min(step + 1, steps.length)} / {steps.length}
              </span>
            </div>

            <div className="space-y-2">
              <div className="rounded-md border border-border p-3">
                <div className="text-xs font-semibold text-foreground mb-1">
                  Zero is not a successor
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Pick any cell in row 0 or column 0 other than the corner. The recursion stops
                  immediately at code(succ m, 0) ≡ 0. The code is the empty type, so there is no
                  path — and that is the Peano axiom, derived rather than assumed.
                </p>
              </div>
              <div className="rounded-md border border-border p-3">
                <div className="text-xs font-semibold text-foreground mb-1">
                  Successor is injective
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Every diagonal step throws away one successor from each side and leaves the code
                  unchanged. So code(succ m, succ n) and code(m, n) are the same type: the numbers
                  agree after the peel exactly when they agreed before it.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground border-t border-border pt-3">
          This is the same trick as the winding number. Build a family of codes over the type you
          care about, then transport a starting token along a path and see where it lands. Here
          the token lands in the unit type or the empty type; over the circle it lands on an
          integer.
        </p>
      </div>
    </div>
  );
}
