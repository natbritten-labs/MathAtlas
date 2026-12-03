'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { eulerProductSteps, zetaReal } from '@/lib/number-theory/zeta';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function EulerProductExplorer() {
  const [s, setS] = useState(2);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);

  const steps = useMemo(() => eulerProductSteps(s, 30), [s]);
  const exactValue = useMemo(() => zetaReal(s, 10000), [s]);

  const reset = useCallback(() => { setStepIndex(0); setPlaying(false); }, []);

  useEffect(() => { reset(); }, [s, reset]);

  const advance = useCallback(() => {
    setStepIndex(prev => {
      if (prev >= steps.length) { setPlaying(false); return prev; }
      return prev + 1;
    });
  }, [steps.length]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(advance, speed);
    return () => clearInterval(id);
  }, [playing, speed, advance]);

  const currentProduct = stepIndex > 0 ? steps[stepIndex - 1].partialProduct : 1;
  const error = Math.abs(currentProduct - exactValue);

  // SVG convergence plot
  const svgW = 500;
  const svgH = 200;
  const pad = { top: 20, right: 20, bottom: 25, left: 50 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const yMin = Math.min(1, ...steps.map(s => s.partialProduct)) * 0.95;
  const yMax = Math.max(exactValue * 1.1, ...steps.map(s => s.partialProduct));

  const scaleX = (i: number) => pad.left + (i / steps.length) * plotW;
  const scaleY = (v: number) => pad.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-end">
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">s = {s.toFixed(1)}</span>
          <RangeInput min={1.1} max={5} step={0.1} value={s} onChange={(e) => setS(Number(e.target.value))} className="block w-40" />
        </label>
        <div className="flex gap-2">
          <ActionButton
            primary
            size="default"
            onClick={() => stepIndex >= steps.length ? reset() : setPlaying(!playing)}
          >
            {playing ? 'Pause' : stepIndex >= steps.length ? 'Reset' : 'Play'}
          </ActionButton>
          <ActionButton onClick={advance} size="default" disabled={stepIndex >= steps.length}>
            Step
          </ActionButton>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed
          <RangeInput min={100} max={1500} value={1600 - speed} onChange={(e) => setSpeed(1600 - Number(e.target.value))} className="w-20" />
        </label>
      </div>

      {/* Current status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center">
          <div className="text-xs text-muted-foreground">Primes included</div>
          <div className="text-lg font-bold text-module">{stepIndex}</div>
          {stepIndex > 0 && (
            <div className="text-xs text-gray-400">last: p = {steps[stepIndex - 1].prime}</div>
          )}
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center">
          <div className="text-xs text-muted-foreground">Partial product</div>
          <div className="text-lg font-bold text-blue-600 dark:text-blue-400">{currentProduct.toFixed(6)}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center">
          <div className="text-xs text-muted-foreground">ζ({s.toFixed(1)}) ≈</div>
          <div className="text-lg font-bold text-green-600 dark:text-green-400">{exactValue.toFixed(6)}</div>
          <div className="text-xs text-gray-400">error: {error.toExponential(2)}</div>
        </div>
      </div>

      {/* Convergence plot */}
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full">
        <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

        {/* Target value line */}
        <line x1={pad.left} y1={scaleY(exactValue)} x2={svgW - pad.right} y2={scaleY(exactValue)} stroke="#22c55e" strokeWidth={1} strokeDasharray="4 2" opacity={0.6} />

        {/* Partial products */}
        {steps.slice(0, stepIndex).map((step, i) => (
          <circle
            key={i}
            cx={scaleX(i + 1)}
            cy={scaleY(step.partialProduct)}
            r={3}
            className={i === stepIndex - 1 ? 'fill-amber-500' : 'fill-blue-500'}
            opacity={i === stepIndex - 1 ? 1 : 0.6}
          />
        ))}

        <text x={svgW - pad.right - 5} y={scaleY(exactValue) - 5} textAnchor="end" className="fill-green-500 text-[9px]">ζ({s.toFixed(1)})</text>
      </svg>

      <p className="text-xs text-muted-foreground text-center font-mono">
        ζ(s) = ∏<sub>p prime</sub> 1/(1 - p<sup>-s</sup>)
      </p>
    </div>
  );
}
