'use client';

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { SumMonoid, fold, foldRight } from '@/lib/algorithms/algebraic/monoid';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function FoldAlgebraStepper() {
  const [values] = useState([3, 1, 4, 1, 5, 9, 2, 6]);
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  const [mode, setMode] = useState<'left' | 'right' | 'parallel'>('left');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const monoid = SumMonoid;

  // Generate steps based on mode
  const steps = useMemo(() => {
    if (mode === 'left') {
      // Left fold: ((((a op b) op c) op d) ...)
      const result: Array<{ bracket: string; intermediate: number[] }> = [];
      let acc = monoid.identity;

      result.push({
        bracket: values.join(' ⊕ '),
        intermediate: [acc],
      });

      for (let i = 0; i < values.length; i++) {
        acc = monoid.combine(acc, values[i]);
        const done = values.slice(0, i + 1);
        const todo = values.slice(i + 1);

        let bracket = '';
        if (done.length === 1) {
          bracket = `${acc}`;
        } else {
          bracket = `(${done.slice(0, -1).join(' ⊕ ')}) ⊕ ${values[i]} = ${acc}`;
        }

        if (todo.length > 0) {
          bracket += ` ⊕ ${todo.join(' ⊕ ')}`;
        }

        result.push({
          bracket,
          intermediate: [acc, ...todo],
        });
      }

      return result;
    } else if (mode === 'right') {
      // Right fold: (a op (b op (c op (d op ...))))
      const result: Array<{ bracket: string; intermediate: number[] }> = [];

      result.push({
        bracket: values.join(' ⊕ '),
        intermediate: values,
      });

      let acc = monoid.identity;
      for (let i = values.length - 1; i >= 0; i--) {
        acc = monoid.combine(values[i], acc);
        const done = values.slice(i);
        const todo = values.slice(0, i);

        let bracket = '';
        if (todo.length > 0) {
          bracket = `${todo.join(' ⊕ ')} ⊕ `;
        }

        if (done.length === 1) {
          bracket += `${acc}`;
        } else {
          bracket += `${values[i]} ⊕ (${done.slice(1).join(' ⊕ ')}) = ${acc}`;
        }

        result.push({
          bracket,
          intermediate: [...todo, acc],
        });
      }

      return result;
    } else {
      // Parallel fold (balanced tree)
      const result: Array<{ bracket: string; intermediate: number[]; level: number }> = [];

      result.push({
        bracket: values.join(' ⊕ '),
        intermediate: values,
        level: 0,
      });

      let current = [...values];
      let level = 1;

      while (current.length > 1) {
        const next: number[] = [];
        const pairs: string[] = [];

        for (let i = 0; i < current.length; i += 2) {
          if (i + 1 < current.length) {
            const combined = monoid.combine(current[i], current[i + 1]);
            next.push(combined);
            pairs.push(`(${current[i]} ⊕ ${current[i + 1]})`);
          } else {
            next.push(current[i]);
            pairs.push(`${current[i]}`);
          }
        }

        result.push({
          bracket: pairs.join(' ⊕ '),
          intermediate: next,
          level,
        });

        current = next;
        level++;
      }

      return result;
    }
  }, [values, mode, monoid]);

  const maxSteps = steps.length - 1;

  // Animation control
  const advance = useCallback(() => {
    setStepIndex((prev) => {
      if (prev >= maxSteps) {
        setPlaying(false);
        return prev;
      }
      return prev + 1;
    });
  }, [maxSteps]);

  useEffect(() => {
    if (!playing) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(advance, speed);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [playing, speed, advance]);

  const reset = () => {
    setPlaying(false);
    setStepIndex(-1);
  };

  const currentStep = stepIndex >= 0 ? steps[stepIndex] : steps[0];

  // Final results
  const leftResult = fold(monoid, values);
  const rightResult = foldRight(monoid, values);

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Mode Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Fold Direction
        </label>
        <div className="flex gap-2">
          {(['left', 'right', 'parallel'] as const).map((m) => (
            <ToggleButton
              pressed={m === mode}
              onPressedChange={() => {
                setMode(m);
                reset();
              }}
              size="default"
              key={m}
            >
              {m === 'left' && 'Left Fold →'}
              {m === 'right' && '← Right Fold'}
              {m === 'parallel' && '⟨ Parallel ⟩'}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {mode === 'left' && 'Process elements from left to right: ((a ⊕ b) ⊕ c) ⊕ d'}
          {mode === 'right' && 'Process elements from right to left: a ⊕ (b ⊕ (c ⊕ d))'}
          {mode === 'parallel' && 'Combine pairs in parallel: (a ⊕ b) ⊕ (c ⊕ d) - possible because of associativity!'}
        </p>
      </div>

      {/* Array Display */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-foreground/80 mb-2">
          Array: [<MathText>{values.join(', ')}</MathText>]
        </h4>
        <div className="flex gap-2 flex-wrap">
          {values.map((v, idx) => (
            <div
              key={idx}
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-primary/10 border border-primary/30 text-indigo-800 dark:text-indigo-200 font-mono text-sm"
            >
              {v}
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <ActionButton
          onClick={() => setStepIndex(Math.max(-1, stepIndex - 1))}
          size="default"
          disabled={stepIndex <= -1}
        >
          ← Prev
        </ActionButton>
        <ActionButton
          primary
          tone={playing ? 'rose' : undefined}
          size="default"
          onClick={() => setPlaying(!playing)}
        >
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={advance} size="default" disabled={stepIndex >= maxSteps}>
          Next →
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <div className="flex items-center gap-2 ml-4">
          <label className="text-xs text-muted-foreground">Speed:</label>
          <RangeInput
            min={200}
            max={1500}
            step={100}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-xs text-muted-foreground w-12">
            {speed}ms
          </span>
        </div>
      </div>

      {/* Step Visualization */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg min-h-[100px]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground">
            Step {stepIndex + 1} of {maxSteps + 1}
          </span>
          {mode === 'parallel' && 'level' in currentStep && (
            <span className="text-xs text-module">
              Level {(currentStep as { level: number }).level}
            </span>
          )}
        </div>
        <div className="text-lg font-mono text-foreground break-all">
          <MathText>{currentStep.bracket}</MathText>
        </div>
        <div className="flex gap-2 mt-4 flex-wrap">
          {currentStep.intermediate.map((v, idx) => (
            <div
              key={idx}
              className={`w-10 h-10 flex items-center justify-center rounded-lg font-mono text-sm ${
                currentStep.intermediate.length === 1
                  ? 'bg-green-500 text-white'
                  : 'bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
              }`}
            >
              {v}
            </div>
          ))}
        </div>
      </div>

      {/* Results Comparison */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-3 bg-primary/10 rounded-lg">
          <h4 className="text-xs font-medium text-module mb-1">
            Left Fold Result
          </h4>
          <div className="text-xl font-mono font-bold text-indigo-800 dark:text-indigo-200">
            {leftResult}
          </div>
        </div>
        <div className="p-3 bg-primary/10 rounded-lg">
          <h4 className="text-xs font-medium text-module mb-1">
            Right Fold Result
          </h4>
          <div className="text-xl font-mono font-bold text-indigo-800 dark:text-indigo-200">
            {rightResult}
          </div>
        </div>
      </div>

      {/* Key Insight */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
          Why Associativity Matters
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Because addition is <strong>associative</strong>, (a + b) + c = a + (b + c), all three
          fold directions give the same result. This is why we can parallelize! The parallel
          version can combine pairs simultaneously, reducing depth from O(n) to O(log n).
        </p>
      </div>
    </div>
  );
}
