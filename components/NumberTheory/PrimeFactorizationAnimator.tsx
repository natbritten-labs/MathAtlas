'use client';

import { useState, useEffect, useCallback } from 'react';
import { factorizationSteps, primeFactorization } from '@/lib/number-theory/primes';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function PrimeFactorizationAnimator() {
  const [input, setInput] = useState('60');
  const [n, setN] = useState(60);
  const [steps, setSteps] = useState<Array<{ divisor: number; quotient: number }>>([]);
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);

  const reset = useCallback((value: number) => {
    setN(value);
    setSteps(factorizationSteps(value));
    setStepIndex(-1);
    setPlaying(false);
  }, []);

  const handleSubmit = () => {
    const parsed = Math.max(2, Math.min(10000, Math.floor(Number(input) || 2)));
    setInput(String(parsed));
    reset(parsed);
  };

  const advance = useCallback(() => {
    setStepIndex((prev) => {
      if (prev >= steps.length - 1) { setPlaying(false); return prev; }
      return prev + 1;
    });
  }, [steps.length]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(advance, speed);
    return () => clearInterval(id);
  }, [playing, speed, advance]);

  useEffect(() => { reset(60); }, [reset]);

  const finished = stepIndex >= steps.length - 1 && steps.length > 0;

  const formatResult = () => {
    const { factors } = primeFactorization(n);
    return factors
      .map(({ prime, exponent }) => (exponent === 1 ? `${prime}` : `${prime}^${exponent}`))
      .join(' × ');
  };

  const remainder = (idx: number) => (idx < 0 ? n : steps[idx].quotient);

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-foreground">
        Prime Factorization Animator
      </h3>

      {/* Input */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="number" min={2} max={10000} value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          className="w-28 rounded border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
        />
        <ActionButton primary tone="blue" size="default" onClick={handleSubmit}>
          Set
        </ActionButton>
      </div>

      {/* Controls */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ActionButton onClick={() => (finished ? reset(n) : setPlaying((p) => !p))} size="default">
          {finished ? 'Reset' : playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={advance} size="default" disabled={finished}>
          Step
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed
          <RangeInput
            min={100}
            max={2000}
            step={100}
            value={2100 - speed}
            onChange={(e) => setSpeed(2100 - Number(e.target.value))}
            className="w-24"
          />
        </label>
      </div>

      {/* Steps list */}
      <div className="mb-4 space-y-1 font-mono text-sm">
        {steps.length === 0 && (
          <p className="text-muted-foreground">Press Set to begin.</p>
        )}
        {steps.map((step, i) => {
          const done = i < stepIndex;
          const current = i === stepIndex;
          const color = current
            ? 'text-module font-bold'
            : done ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground';
          return (
            <div key={i} className={`${color} ${i > stepIndex ? 'opacity-40' : ''} flex items-center gap-2`}>
              <span className="w-5 text-right">{i + 1}.</span>
              <span>{remainder(i - 1)} &divide; {step.divisor} = {step.quotient}</span>
              {current && <span className="ml-1 animate-pulse">&larr;</span>}
            </div>
          );
        })}
      </div>

      {/* Factor tree (text-based) */}
      {stepIndex >= 0 && (
        <div className="mb-4 rounded bg-gray-50 p-3 font-mono text-sm dark:bg-gray-900">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Factor Tree
          </p>
          {steps.slice(0, stepIndex + 1).map((step, i) => {
            const pad = '  '.repeat(i);
            return (
              <div key={i} className="text-foreground/80">
                <div><MathText>{pad}</MathText>{remainder(i - 1)}</div>
                <div><MathText>{pad}</MathText> ├─ {step.divisor} (prime)</div>
                {i === stepIndex && step.quotient > 1 && (
                  <div><MathText>{pad}</MathText> └─ {step.quotient}</div>
                )}
              </div>
            );
          })}
          {finished && (
            <div className="text-foreground/80">
              <MathText>{'  '.repeat(steps.length - 1)}</MathText> └─ 1
            </div>
          )}
        </div>
      )}

      {/* Final result */}
      {finished && (
        <div className="rounded bg-green-50 p-3 text-center text-sm font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-300">
          {n} = <MathText>{formatResult()}</MathText>
        </div>
      )}
    </div>
  );
}
