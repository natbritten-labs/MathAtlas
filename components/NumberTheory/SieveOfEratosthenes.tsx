'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type CellState = 'default' | 'prime' | 'current' | 'flashing' | 'crossed';

interface SieveStep {
  prime: number;
  composites: number[];
}

function computeSieveSteps(n: number): SieveStep[] {
  const isComposite = new Array(n + 1).fill(false);
  const steps: SieveStep[] = [];
  for (let p = 2; p * p <= n; p++) {
    if (!isComposite[p]) {
      const composites: number[] = [];
      for (let m = p * p; m <= n; m += p) {
        if (!isComposite[m]) composites.push(m);
      }
      steps.push({ prime: p, composites });
      for (const c of composites) isComposite[c] = true;
    }
  }
  return steps;
}

export function SieveOfEratosthenes() {
  const [gridSize, setGridSize] = useState(100);
  const [stepIndex, setStepIndex] = useState(-1);
  const [subStep, setSubStep] = useState<'highlight' | 'flash' | 'done'>('done');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const steps = useMemo(() => computeSieveSteps(gridSize), [gridSize]);

  const cellStates = useMemo(() => {
    const states: CellState[] = new Array(gridSize + 1).fill('default');
    for (let i = 0; i <= Math.min(stepIndex, steps.length - 1); i++) {
      const s = steps[i];
      states[s.prime] = 'prime';
      const isCurrent = i === stepIndex;
      if (isCurrent && subStep === 'flash') {
        for (const c of s.composites) states[c] = 'flashing';
      } else if (isCurrent && subStep === 'highlight') {
        // prime highlighted, composites not yet marked
      } else {
        for (const c of s.composites) states[c] = 'crossed';
      }
    }
    // Mark remaining primes after all steps done
    if (stepIndex >= steps.length - 1 && subStep === 'done') {
      for (let i = 2; i <= gridSize; i++) {
        if (states[i] === 'default') states[i] = 'prime';
      }
    }
    // Current prime being sieved
    if (stepIndex >= 0 && stepIndex < steps.length && subStep !== 'done') {
      states[steps[stepIndex].prime] = 'current';
    }
    return states;
  }, [gridSize, stepIndex, subStep, steps]);

  const primesFound = useMemo(() => {
    let count = 0;
    for (let i = 2; i <= gridSize; i++) {
      if (cellStates[i] === 'prime' || cellStates[i] === 'current') count++;
    }
    return count;
  }, [cellStates, gridSize]);

  const advanceStep = useCallback(() => {
    setStepIndex((prev) => {
      setSubStep('highlight');
      const next = prev + 1;
      if (next >= steps.length) {
        setPlaying(false);
        setSubStep('done');
        return steps.length - 1;
      }
      return next;
    });
  }, [steps]);

  // Sub-step transitions: highlight -> flash -> done -> next step
  useEffect(() => {
    if (stepIndex < 0 || stepIndex >= steps.length) return;
    if (subStep === 'done') return;

    const delay = subStep === 'highlight' ? speed : speed * 0.6;
    const timer = setTimeout(() => {
      if (subStep === 'highlight') {
        setSubStep('flash');
      } else if (subStep === 'flash') {
        setSubStep('done');
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [stepIndex, subStep, speed, steps.length]);

  // After sub-step done, auto-advance if playing
  useEffect(() => {
    if (subStep !== 'done' || !playingRef.current) return;
    if (stepIndex >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      if (playingRef.current) advanceStep();
    }, speed * 0.4);
    return () => clearTimeout(timer);
  }, [subStep, stepIndex, steps.length, speed, advanceStep]);

  const reset = useCallback(() => {
    setPlaying(false);
    setStepIndex(-1);
    setSubStep('done');
  }, []);

  const handleGridChange = useCallback((n: number) => {
    setPlaying(false);
    setStepIndex(-1);
    setSubStep('done');
    setGridSize(n);
  }, []);

  const togglePlay = useCallback(() => {
    setPlaying((p) => {
      if (!p && stepIndex >= steps.length - 1) {
        setStepIndex(-1);
        setSubStep('done');
        setTimeout(() => {
          setPlaying(true);
        }, 50);
        return false;
      }
      if (!p && subStep === 'done') {
        setTimeout(() => advanceStep(), 50);
      }
      return !p;
    });
  }, [stepIndex, steps.length, subStep, advanceStep]);

  const cols = Math.ceil(Math.sqrt(gridSize));

  const cellClass = (state: CellState) => {
    const base =
      'flex items-center justify-center rounded text-xs font-mono transition-all duration-200 select-none';
    const size = gridSize <= 50 ? 'w-10 h-10 text-sm' : gridSize <= 100 ? 'w-8 h-8' : 'w-6 h-6 text-[10px]';
    switch (state) {
      case 'current':
        return `${base} ${size} bg-amber-400 text-white font-bold ring-2 ring-amber-500 scale-110`;
      case 'prime':
        return `${base} ${size} bg-primary text-primary-foreground font-bold`;
      case 'flashing':
        return `${base} ${size} bg-red-400 text-white line-through opacity-80`;
      case 'crossed':
        return `${base} ${size} bg-muted text-muted-foreground line-through opacity-50`;
      default:
        return `${base} ${size} bg-gray-100 dark:bg-gray-600 text-foreground`;
    }
  };

  return (
    <div className="rounded-xl bg-card p-6 shadow-md space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-foreground/80">Grid size:</span>
        {[50, 100, 200].map((n) => (
          <ToggleButton
            pressed={gridSize === n}
            onPressedChange={() => handleGridChange(n)}
            size="default"
            key={n}
          >
            {n}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ActionButton
          primary
          tone="blue"
          size="default"
          onClick={() => { if (subStep === 'done') advanceStep(); }}
          disabled={playing || stepIndex >= steps.length - 1}
        >
          Step
        </ActionButton>
        <ActionButton primary tone="emerald" size="default" onClick={togglePlay}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed
          <RangeInput
            min={100}
            max={1200}
            step={50}
            value={1300 - speed}
            onChange={(e) => setSpeed(1300 - Number(e.target.value))}
            className="w-24"
          />
        </label>
        <span className="ml-auto text-sm font-medium text-module">
          Primes found: {primesFound}
        </span>
      </div>

      <div
        className="grid gap-1 mx-auto"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          maxWidth: cols * (gridSize <= 50 ? 44 : gridSize <= 100 ? 36 : 28) + 'px',
        }}
      >
        {Array.from({ length: gridSize - 1 }, (_, i) => {
          const num = i + 2;
          return (
            <div key={num} className={cellClass(cellStates[num])}>
              {num}
            </div>
          );
        })}
      </div>
    </div>
  );
}
