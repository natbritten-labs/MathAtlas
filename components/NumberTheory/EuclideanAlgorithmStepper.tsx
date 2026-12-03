'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { euclideanSteps } from '@/lib/number-theory/divisibility';
import type { EuclideanStep } from '@/lib/number-theory/types';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function EuclideanAlgorithmStepper() {
  const [a, setA] = useState(252);
  const [b, setB] = useState(105);
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);

  const steps: EuclideanStep[] = useMemo(() => euclideanSteps(a, b), [a, b]);
  const finished = stepIndex >= steps.length - 1 && steps.length > 0;

  const reset = useCallback(() => {
    setStepIndex(-1);
    setPlaying(false);
  }, []);

  const advance = useCallback(() => {
    setStepIndex((prev) => {
      if (prev >= steps.length - 1) {
        setPlaying(false);
        return prev;
      }
      return prev + 1;
    });
  }, [steps.length]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(advance, speed);
    return () => clearInterval(id);
  }, [playing, speed, advance]);

  useEffect(() => {
    reset();
  }, [a, b, reset]);

  const clamp = (v: number) => Math.max(1, Math.min(1000, Math.floor(v || 1)));

  /* Geometric visualization: tile the rectangle a*b with squares */
  const geoRects = useMemo(() => {
    const rects: Array<{ x: number; y: number; w: number; h: number; stepIdx: number }> = [];
    let cx = 0;
    let cy = 0;
    let horizontal = a >= b;
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      const side = s.b;
      for (let q = 0; q < s.quotient; q++) {
        if (horizontal) {
          rects.push({ x: cx + q * side, y: cy, w: side, h: side, stepIdx: i });
        } else {
          rects.push({ x: cx, y: cy + q * side, w: side, h: side, stepIdx: i });
        }
      }
      if (horizontal) {
        cx += s.quotient * side;
      } else {
        cy += s.quotient * side;
      }
      horizontal = !horizontal;
    }
    return rects;
  }, [steps, a, b]);

  const svgW = Math.max(a, b);
  const svgH = Math.min(a, b);
  const vb = `0 0 ${svgW} ${svgH}`;
  const palette = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-foreground">
        Euclidean Algorithm Stepper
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
            min={100}
            max={1500}
            step={50}
            value={1600 - speed}
            onChange={(e) => setSpeed(1600 - Number(e.target.value))}
            className="w-24"
          />
        </label>
      </div>

      {/* Step table */}
      <div className="mb-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs font-semibold uppercase text-gray-500 dark:border-gray-700 dark:text-gray-400">
              <th className="px-2 py-1">Step</th>
              <th className="px-2 py-1">a</th>
              <th className="px-2 py-1">=</th>
              <th className="px-2 py-1">q &times; b</th>
              <th className="px-2 py-1">+</th>
              <th className="px-2 py-1">r</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {steps.map((s, i) => {
              const isCurrent = i === stepIndex;
              const visible = i <= stepIndex;
              const rowCls = isCurrent
                ? 'bg-amber-100 font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                : visible
                  ? 'text-foreground/80'
                  : 'text-gray-300 dark:text-gray-600';
              return (
                <tr key={i} className={`${rowCls} transition-colors`}>
                  <td className="px-2 py-1">{i + 1}</td>
                  <td className="px-2 py-1">{s.a}</td>
                  <td className="px-2 py-1">=</td>
                  <td className="px-2 py-1">
                    {s.quotient} &times; {s.b}
                  </td>
                  <td className="px-2 py-1">+</td>
                  <td className="px-2 py-1">{s.remainder}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Result */}
      {finished && (
        <div className="mb-4 rounded bg-green-50 p-3 text-center text-sm font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-300">
          gcd({a}, {b}) = {steps[steps.length - 1].b}
        </div>
      )}

      {/* Geometric visualization */}
      <div className="rounded border border-gray-200 bg-gray-50 p-2 dark:border-gray-700 dark:bg-gray-900">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Rectangle Tiling
        </p>
        <svg viewBox={vb} className="w-full" style={{ maxHeight: 260 }}>
          {/* Outer rectangle */}
          <rect
            x={0}
            y={0}
            width={svgW}
            height={svgH}
            fill="none"
            stroke="#9ca3af"
            strokeWidth={svgW * 0.004}
          />
          {geoRects.map((r, i) => {
            const visible = r.stepIdx <= stepIndex;
            const isCurrent = r.stepIdx === stepIndex;
            return (
              <rect
                key={i}
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                fill={visible ? palette[r.stepIdx % palette.length] : 'transparent'}
                fillOpacity={visible ? (isCurrent ? 0.7 : 0.35) : 0}
                stroke={visible ? palette[r.stepIdx % palette.length] : '#d1d5db'}
                strokeWidth={svgW * 0.003}
                rx={svgW * 0.005}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
