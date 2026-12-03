'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { extendedEuclidean } from '@/lib/number-theory/divisibility';
import type { BezoutResult } from '@/lib/number-theory/types';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface BackSubStep {
  label: string;
  x: number;
  y: number;
}

function computeBackSubSteps(result: BezoutResult): BackSubStep[] {
  const { steps } = result;
  if (steps.length === 0) return [];

  // Find last step with non-zero remainder
  let lastNonZero = steps.length - 1;
  while (lastNonZero >= 0 && steps[lastNonZero].remainder === 0) lastNonZero--;
  if (lastNonZero < 0) return [];

  const backSteps: BackSubStep[] = [];
  const g = steps[lastNonZero].remainder;

  // Start: gcd = a - q * b  (from the last non-zero step)
  let x = 1;
  let y = -steps[lastNonZero].quotient;
  backSteps.push({
    label: `${g} = ${steps[lastNonZero].a} \u2212 ${steps[lastNonZero].quotient} \u00d7 ${steps[lastNonZero].b}`,
    x,
    y,
  });

  // Walk backward, substituting each remainder
  for (let i = lastNonZero - 1; i >= 0; i--) {
    const { a, b, quotient } = steps[i];
    // gcd = x * steps[i+1].a + y * steps[i+1].b
    // steps[i+1].a = b (of step i), steps[i+1].b = remainder of step i = a - q*b
    // => gcd = y * a + (x - q * y) * b
    const newX = y;
    const newY = x - quotient * y;
    x = newX;
    y = newY;
    backSteps.push({
      label: `${g} = (${x}) \u00d7 ${a} + (${y}) \u00d7 ${b}`,
      x,
      y,
    });
  }

  return backSteps;
}

export function BezoutIdentityFinder() {
  const [a, setA] = useState(240);
  const [b, setB] = useState(46);
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(900);

  const result = useMemo(() => extendedEuclidean(a, b), [a, b]);
  const backSteps = useMemo(() => computeBackSubSteps(result), [result]);
  const forwardSteps = result.steps;

  const totalSteps = forwardSteps.length + backSteps.length;
  const isForward = stepIndex < forwardSteps.length;
  const finished = stepIndex >= totalSteps - 1 && totalSteps > 0;

  const reset = useCallback(() => {
    setStepIndex(-1);
    setPlaying(false);
  }, []);

  const advance = useCallback(() => {
    setStepIndex((prev) => {
      const next = prev + 1;
      if (next >= totalSteps) {
        setPlaying(false);
        return prev;
      }
      return next;
    });
  }, [totalSteps]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(advance, speed);
    return () => clearInterval(id);
  }, [playing, speed, advance]);

  useEffect(() => {
    reset();
  }, [a, b, reset]);

  const clamp = (v: number) => Math.max(1, Math.min(1000, Math.floor(v || 1)));
  const backIdx = stepIndex - forwardSteps.length;

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-foreground">
        B&eacute;zout Identity Finder
      </h3>

      {/* Inputs */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="text-sm text-muted-foreground">
          a&nbsp;=
          <input
            type="number"
            min={1}
            max={1000}
            value={a}
            onChange={(e) => setA(clamp(Number(e.target.value)))}
            className="ml-1 w-20 rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          />
        </label>
        <label className="text-sm text-muted-foreground">
          b&nbsp;=
          <input
            type="number"
            min={1}
            max={1000}
            value={b}
            onChange={(e) => setB(clamp(Number(e.target.value)))}
            className="ml-1 w-20 rounded border border-gray-300 px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          />
        </label>
      </div>

      {/* Controls */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          tone="blue"
          size="default"
          onClick={() => (finished ? reset() : advance())}
          disabled={playing}
        >
          Step
        </ActionButton>
        <ActionButton
          primary
          tone="emerald"
          size="default"
          onClick={() => {
            if (finished) {
              reset();
              setTimeout(() => setPlaying(true), 50);
            } else {
              setPlaying((p) => !p);
            }
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed
          <RangeInput
            min={200}
            max={1600}
            step={100}
            value={1800 - speed}
            onChange={(e) => setSpeed(1800 - Number(e.target.value))}
            className="w-24"
          />
        </label>
        <span className="ml-auto rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-400">
          {isForward || stepIndex < 0 ? 'Forward pass' : 'Back-substitution'}
        </span>
      </div>

      {/* Forward steps table */}
      <div className="mb-3">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Euclidean Algorithm
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs font-semibold uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th className="px-2 py-1">Step</th>
              <th className="px-2 py-1">Equation</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {forwardSteps.map((s, i) => {
              const visible = i <= stepIndex;
              const current = i === stepIndex && isForward;
              const cls = current
                ? 'bg-amber-100 font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                : visible
                  ? 'text-foreground/80'
                  : 'text-gray-300 dark:text-gray-600';
              return (
                <tr key={i} className={`${cls} transition-colors`}>
                  <td className="px-2 py-1">{i + 1}</td>
                  <td className="px-2 py-1">
                    {s.a} = {s.quotient} &times; {s.b} + {s.remainder}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Back-substitution steps */}
      {backSteps.length > 0 && stepIndex >= forwardSteps.length - 1 && (
        <div className="mb-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-purple-600 dark:text-purple-400">
            Back-Substitution
          </p>
          <div className="space-y-1 font-mono text-sm">
            {backSteps.map((bs, i) => {
              const visible = i <= backIdx;
              const current = i === backIdx;
              const cls = current
                ? 'bg-purple-100 font-bold text-purple-800 dark:bg-purple-900/40 dark:text-purple-300'
                : visible
                  ? 'text-foreground/80'
                  : 'text-gray-300 dark:text-gray-600';
              return (
                <div key={i} className={`rounded px-2 py-1 ${cls} transition-colors`}>
                  {bs.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Final result */}
      {finished && (
        <div className="rounded-lg bg-green-50 p-4 text-center dark:bg-green-900/30">
          <p className="text-lg font-bold text-green-800 dark:text-green-300">
            ({result.x}) &times; {a} + ({result.y}) &times; {b} = {result.gcd}
          </p>
          <p className="mt-1 text-sm text-green-600 dark:text-green-400">
            gcd({a}, {b}) = {result.gcd}
          </p>
        </div>
      )}
    </div>
  );
}
