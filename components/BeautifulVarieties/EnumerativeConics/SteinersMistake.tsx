'use client';

import React, { useState, useMemo } from 'react';
import {
  sampleConic,
  STEINER_WRONG,
  TRUE_COUNT,
  type ConicCoeffs,
} from '@/lib/beautiful-varieties/conics';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const SIZE = 400;
const EXTENT = 2.4;

const STEPS = [
  'Conics form a five-dimensional space',
  "Steiner's count: six to the fifth",
  'The villain: double lines',
  "Chasles' fix: complete conics",
  'The kicker: all 3264 can be real',
];

function CurvePlot({
  conics,
  colors,
  extent = EXTENT,
  size = SIZE,
}: {
  conics: ConicCoeffs[];
  colors: string[];
  extent?: number;
  size?: number;
}) {
  const px = (x: number) => ((x + extent) / (2 * extent)) * size;
  const py = (y: number) => size - ((y + extent) / (2 * extent)) * size;
  const curves = useMemo(
    () => conics.map((k) => sampleConic(k, extent, 200)),
    [conics, extent]
  );

  return (
    <svg width={size} height={size}>
      <line x1={0} y1={py(0)} x2={size} y2={py(0)} stroke="#1f2937" strokeWidth={1} />
      <line x1={px(0)} y1={0} x2={px(0)} y2={size} stroke="#1f2937" strokeWidth={1} />
      {curves.map((segs, ci) => (
        <g key={ci}>
          {segs.map(([a, b], si) => (
            <line
              key={si}
              x1={px(a.x)}
              y1={py(a.y)}
              x2={px(b.x)}
              y2={py(b.y)}
              stroke={colors[ci % colors.length]}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

/**
 * The story of 3264: Steiner's wrong answer, why it was wrong, Chasles' fix,
 * and the modern surprise that every one of the 3264 can be made real.
 */
export function SteinersMistake({ className = '' }: { className?: string }) {
  const [step, setStep] = useState(0);
  // Step 1 lets the reader drive the six coefficients directly
  const [coeffs, setCoeffs] = useState<ConicCoeffs>([1, 0.2, 1, 0, 0, -1]);
  // Step 3 degenerates a conic toward a double line
  const [degenerate, setDegenerate] = useState(0);

  const COEFF_LABELS = ['x²', 'xy', 'y²', 'x', 'y', '1'];

  // A family running from an honest ellipse to a double line:
  // (y − 0.35x)² = r, which is two parallel lines for r > 0 and a double line at r = 0.
  const degenerateFamily = useMemo((): ConicCoeffs => {
    const r = 1 - degenerate; // 1 -> two clear lines, 0 -> a double line
    // (y − 0.35x)² − r = 0  ->  0.1225x² − 0.7xy + y² − r
    return [0.1225, -0.7, 1, 0, 0, -r];
  }, [degenerate]);

  // Step 5: a schematic cluster of tangent conics near one of Sottile's
  // near-degenerate configurations.
  const clusterConics = useMemo((): ConicCoeffs[] => {
    const out: ConicCoeffs[] = [];
    for (let i = 0; i < 9; i++) {
      const a = 1 + 0.14 * Math.cos((i * 2 * Math.PI) / 9);
      const c = 1 + 0.14 * Math.sin((i * 2 * Math.PI) / 9);
      const b = 0.22 * Math.sin((i * 2 * Math.PI) / 5);
      out.push([a, b, c, 0.04 * i - 0.16, -0.03 * i + 0.12, -1]);
    }
    return out;
  }, []);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Stepper header */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              aria-label={`Step ${i + 1}`}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                i === step
                  ? 'bg-fuchsia-600'
                  : i < step
                    ? 'bg-fuchsia-300 dark:bg-fuchsia-800'
                    : 'bg-gray-300 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>
        <span className="text-sm text-muted-foreground">
          Step {step + 1} of {STEPS.length}
        </span>
        <div className="flex gap-2 ml-auto">
          <ActionButton
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            size="default"
            disabled={step === 0}
          >
            Back
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            disabled={step === STEPS.length - 1}
          >
            Next
          </ActionButton>
        </div>
      </div>

      <h4 className="text-base font-semibold text-module">
        {STEPS[step]}
      </h4>

      <div className="flex flex-col lg:flex-row gap-5">
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto shrink-0">
          {step === 0 && <CurvePlot conics={[coeffs]} colors={['#e879f9']} />}
          {step === 1 && <CurvePlot conics={[coeffs]} colors={['#e879f9']} />}
          {step === 2 && <CurvePlot conics={[degenerateFamily]} colors={['#fbbf24']} />}
          {step === 3 && <CurvePlot conics={[degenerateFamily]} colors={['#fbbf24']} />}
          {step === 4 && (
            <CurvePlot conics={clusterConics} colors={['#e879f9', '#c084fc', '#f0abfc']} />
          )}
        </div>

        <div className="flex-1 space-y-3">
          {step === 0 && (
            <>
              <div className="bg-muted/50 rounded-md p-4">
                <p className="text-sm text-foreground/80 mb-3">
                  A conic is the zero set of a x&sup2; + b xy + c y&sup2; + d x + e y + f. That is{' '}
                  <strong>six coefficients</strong>, and multiplying all of them by the same
                  non-zero number gives the same curve — so conics form a{' '}
                  <strong>five-dimensional projective space</strong>, P&#8309;. Each conic is a
                  single point of it. Push the sliders and travel around that space.
                </p>
                <div className="grid grid-cols-3 gap-x-3 gap-y-1">
                  {coeffs.map((v, i) => (
                    <div key={i}>
                      <label className="block text-[11px] text-muted-foreground font-mono">
                        {COEFF_LABELS[i]}: {v.toFixed(2)}
                      </label>
                      <RangeInput
                        min={-2}
                        max={2}
                        step={0.02}
                        value={v}
                        onChange={(e) =>
                          setCoeffs(
                            coeffs.map((c, j) =>
                              j === i ? Number(e.target.value) : c
                            ) as ConicCoeffs
                          )
                        }
                        className="w-full"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Five dimensions, five conditions — which is exactly why five points pin down a
                unique conic, and why asking for tangency to five conics is a sensible question with
                a finite answer.
              </p>
            </>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-md p-4">
                <p className="text-sm text-foreground/80">
                  In 1848 Jakob Steiner asked: how many conics are tangent to five given conics? His
                  reasoning was natural. Being tangent to one fixed conic is a single condition on
                  P&#8309;, and it carves out a hypersurface of{' '}
                  <strong>degree 6</strong>. Five such conditions, five hypersurfaces — so by
                  B&eacute;zout, multiply the degrees.
                </p>
              </div>
              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-md p-4 text-center">
                <div className="font-mono text-sm text-foreground/80 mb-1">
                  6 × 6 × 6 × 6 × 6
                </div>
                <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                  {STEINER_WRONG.toLocaleString()}
                </div>
                <div className="text-xs text-red-700 dark:text-red-300 mt-1">
                  Steiner&rsquo;s answer — and it is wrong
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-md p-4">
                <p className="text-sm text-foreground/80 mb-3">
                  Here is what Steiner missed. P&#8309; contains more than honest conics — it also
                  contains degenerate ones. Slide toward the right and watch this conic collapse
                  into a pair of lines, and then onto a single{' '}
                  <strong>double line</strong>.
                </p>
                <label className="block text-sm font-medium text-foreground/80 mb-1">
                  collapse: {(degenerate * 100).toFixed(0)}%
                </label>
                <RangeInput
                  min={0}
                  max={1}
                  step={0.01}
                  value={degenerate}
                  onChange={(e) => setDegenerate(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-md p-4">
                <p className="text-sm text-foreground/80">
                  Now the problem. A double line meets <em>every</em> conic in two doubled points,
                  which the algebra cannot distinguish from genuine tangency. So{' '}
                  <strong>every double line satisfies all five tangency conditions</strong>, for
                  free, no matter what the five conics are. The double lines form a surface inside
                  P&#8309; — the Veronese surface — and it lies inside all five hypersurfaces at
                  once. B&eacute;zout&rsquo;s 7776 was counting that entire surface as if it were
                  made of solutions.
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-md p-4">
                <p className="text-sm text-foreground/80">
                  Michel Chasles found the fix in 1864. Instead of tracking only the curve, track{' '}
                  <strong>the curve together with its dual</strong> — the family of its tangent
                  lines. In this enlarged space of <strong>complete conics</strong>, a degenerating
                  conic keeps a well-defined limit of tangent lines rather than losing that
                  information, so double lines stop being able to fake tangency.
                </p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-md p-4 text-center">
                <div className="text-xs text-muted-foreground mb-1">
                  {STEINER_WRONG.toLocaleString()} minus the excess
                </div>
                <div className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">
                  {TRUE_COUNT.toLocaleString()}
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                  Chasles, 1864 — the true count
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Making this rigorous took another century: blowing up the Veronese surface to
                separate the fake solutions from the real ones is a model case of{' '}
                <strong>excess intersection theory</strong>, finished properly by Fulton and
                MacPherson in the 1970s.
              </p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-md p-4">
                <p className="text-sm text-foreground/80">
                  One question remained. The count 3264 is a count over the{' '}
                  <strong>complex</strong> numbers, and complex solutions usually outnumber real
                  ones badly. Could five real conics really have 3264 real tangent conics?
                </p>
              </div>
              <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
                <p className="text-sm text-foreground/80">
                  <strong className="text-module">Yes.</strong> Ronga,
                  Tognoli and Vust proved in 1997 that a real configuration exists with all 3264
                  tangent conics real, and Sottile later gave explicit ones. The trick is to take
                  five conics that are nearly degenerate — each close to a pair of lines — so the
                  solutions arrange themselves into tight clusters near the intersection points.
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                The picture on the left is a <strong>schematic</strong> of one such cluster — a
                handful of nearby conics standing in for the real thing, not a computed solution
                set. Rendering all 3264 honestly is a serious numerical undertaking; the
                Sottile&ndash;Hauenstein computations that do it are a landmark in numerical
                algebraic geometry.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
