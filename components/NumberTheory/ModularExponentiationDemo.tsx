'use client';

import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { modPowSteps } from '@/lib/number-theory/modular';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function ModularExponentiationDemo() {
  const [base, setBase] = useState(3);
  const [exponent, setExponent] = useState(13);
  const [modulus, setModulus] = useState(17);
  const [currentStep, setCurrentStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { bits, steps } = useMemo(
    () => modPowSteps(base, exponent, modulus),
    [base, exponent, modulus]
  );

  const binaryStr = useMemo(
    () => [...bits].reverse().map((b) => b).join(''),
    [bits]
  );

  const finalResult = steps.length > 0 ? steps[steps.length - 1].result : 0;

  const clearTimer = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  }, []);

  const stepForward = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  }, [steps.length]);

  const reset = useCallback(() => {
    clearTimer();
    setPlaying(false);
    setCurrentStep(-1);
  }, [clearTimer]);

  useEffect(() => {
    reset();
  }, [base, exponent, modulus, reset]);

  useEffect(() => {
    if (!playing) { clearTimer(); return; }
    if (currentStep >= steps.length - 1) { setPlaying(false); return; }
    timerRef.current = setTimeout(() => {
      setCurrentStep((prev) => {
        const next = prev + 1;
        if (next >= steps.length - 1) setPlaying(false);
        return Math.min(next, steps.length - 1);
      });
    }, speed);
    return clearTimer;
  }, [playing, currentStep, steps.length, speed, clearTimer]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Modular Exponentiation (Repeated Squaring)
      </h3>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="text-muted-foreground">
          Base
          <input type="number" min={1} max={50} value={base}
            onChange={(e) => setBase(Math.max(1, Math.min(50, Number(e.target.value))))}
            className="ml-2 w-16 rounded border border-gray-300 px-2 py-1 text-center font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100" />
        </label>
        <label className="text-muted-foreground">
          Exponent
          <input type="number" min={1} max={100} value={exponent}
            onChange={(e) => setExponent(Math.max(1, Math.min(100, Number(e.target.value))))}
            className="ml-2 w-16 rounded border border-gray-300 px-2 py-1 text-center font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100" />
        </label>
        <label className="text-muted-foreground">
          Modulus
          <input type="number" min={2} max={100} value={modulus}
            onChange={(e) => setModulus(Math.max(2, Math.min(100, Number(e.target.value))))}
            className="ml-2 w-16 rounded border border-gray-300 px-2 py-1 text-center font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100" />
        </label>
      </div>

      <div className="rounded bg-gray-50 px-3 py-2 text-sm dark:bg-gray-700">
        <span className="text-muted-foreground">Binary expansion of {exponent}: </span>
        <span className="font-mono font-semibold text-foreground">
          {binaryStr}<sub>2</sub>
        </span>
        <span className="ml-2 text-xs text-muted-foreground">
          ({bits.length} bits)
        </span>
      </div>

      <div className="flex items-center gap-2">
        <ActionButton
          onClick={() => { if (currentStep < 0) setCurrentStep(0); else stepForward(); }}
          size="default"
          disabled={currentStep >= steps.length - 1}
        >
          Step
        </ActionButton>
        <button onClick={() => { if (currentStep < 0) setCurrentStep(0); setPlaying((p) => !p); }}
          className={'rounded px-3 py-1.5 text-sm font-medium transition ' +
            (playing
              ? 'bg-red-500 text-white'
              : 'bg-primary text-primary-foreground hover:bg-primary/90')}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <label className="ml-3 flex items-center gap-2 text-xs text-muted-foreground">
          Speed
          <RangeInput
            min={200}
            max={2000}
            step={100}
            value={2200 - speed}
            onChange={(e) => setSpeed(2200 - Number(e.target.value))}
            className="w-20"
          />
        </label>
      </div>

      <div className="space-y-1 max-h-64 overflow-y-auto rounded border border-gray-200 p-2 dark:border-gray-700">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep;
          const isCurrent = idx === currentStep;

          return (
            <div key={idx}
              className={'flex items-center gap-2 rounded px-2 py-1 font-mono text-xs transition-colors ' +
                (isCurrent
                  ? 'bg-amber-100 text-amber-900 font-semibold ring-1 ring-amber-400 dark:bg-amber-900/30 dark:text-amber-300 dark:ring-amber-600'
                  : isCompleted
                    ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300'
                    : 'text-muted-foreground')
              }>
              <span className="w-12 shrink-0">bit[{step.bitIndex}]={step.bitValue}</span>
              <span className="w-24 shrink-0">base={step.squaredBase}</span>
              <span className="w-28 shrink-0">
                {step.multiplied ? `result*=${step.squaredBase}` : 'skip multiply'}
              </span>
              <span className="w-20 shrink-0">r={step.result}</span>
              <span className="text-muted-foreground">
                next base={step.afterSquare}
              </span>
            </div>
          );
        })}
      </div>

      <div className="rounded bg-amber-50 px-4 py-3 text-center dark:bg-amber-900/20">
        <span className="text-sm text-muted-foreground">
          {base}<sup>{exponent}</sup> mod {modulus} =
        </span>{' '}
        <span className="text-2xl font-bold text-module">
          {currentStep >= steps.length - 1 ? finalResult : '?'}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Repeated squaring computes b<sup>e</sup> mod m in O(log e) multiplications by
        scanning the binary digits of the exponent from least to most significant.
      </p>
    </div>
  );
}
