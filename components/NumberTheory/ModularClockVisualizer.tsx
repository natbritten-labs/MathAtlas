'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { mod, modAdd, modMul } from '@/lib/number-theory/modular';
import { RangeInput } from '@/components/shared/DemoControls';

const CLOCK_CX = 150;
const CLOCK_CY = 150;
const CLOCK_R = 110;

export function ModularClockVisualizer() {
  const [modulus, setModulus] = useState(12);
  const [a, setA] = useState(3);
  const [b, setB] = useState(5);
  const [operation, setOperation] = useState<'add' | 'multiply'>('add');
  const [animProgress, setAnimProgress] = useState(1);
  const animRef = useRef<number | null>(null);

  const result = useMemo(
    () => (operation === 'add' ? modAdd(a, b, modulus) : modMul(a, b, modulus)),
    [a, b, modulus, operation]
  );

  const rawResult = useMemo(
    () => (operation === 'add' ? a + b : a * b),
    [a, b, operation]
  );

  const startAnimation = useCallback(() => {
    setAnimProgress(0);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const start = performance.now();
    const duration = 800;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setAnimProgress(t * t * (3 - 2 * t));
      if (t < 1) animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    startAnimation();
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [a, b, modulus, operation, startAnimation]);

  const posAngle = (i: number) => (Math.PI / 2) - (2 * Math.PI * i) / modulus;
  const posX = (i: number) => CLOCK_CX + CLOCK_R * Math.cos(posAngle(i));
  const posY = (i: number) => CLOCK_CY - CLOCK_R * Math.sin(posAngle(i));

  const arcPath = useMemo(() => {
    if (operation !== 'add' || b === 0) return '';
    const stepsTotal = b;
    const stepsToShow = Math.round(animProgress * stepsTotal);
    if (stepsToShow === 0) return '';
    const points: string[] = [];
    for (let s = 0; s <= stepsToShow; s++) {
      const pos = mod(a + s, modulus);
      const angle = posAngle(pos);
      const px = CLOCK_CX + (CLOCK_R - 20) * Math.cos(angle);
      const py = CLOCK_CY - (CLOCK_R - 20) * Math.sin(angle);
      points.push(px + ',' + py);
    }
    return 'M ' + points.join(' L ');
  }, [a, b, modulus, operation, animProgress, posAngle]);

  const highlightPos = useMemo(() => {
    if (animProgress >= 1) return result;
    if (operation === 'add') {
      const stepsToShow = Math.round(animProgress * b);
      return mod(a + stepsToShow, modulus);
    }
    return result;
  }, [animProgress, a, b, modulus, operation, result]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        Modular Clock Visualizer
      </h3>
      <label className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="w-28 font-medium">Modulus n = {modulus}</span>
        <RangeInput
          min={2}
          max={24}
          value={modulus}
          onChange={(e) => { const n = Number(e.target.value); setModulus(n); setA(mod(a, n)); setB(mod(b, n)); }}
          className="flex-1"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="text-muted-foreground">
          a =
          <select value={a} onChange={(e) => setA(Number(e.target.value))}
            className="ml-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100">
            {Array.from({ length: modulus }, (_, i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </label>
        <label className="text-muted-foreground">
          b =
          <select value={b} onChange={(e) => setB(Number(e.target.value))}
            className="ml-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100">
            {Array.from({ length: modulus }, (_, i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex gap-2">
        {(['add', 'multiply'] as const).map((op) => (
          <button key={op} onClick={() => setOperation(op)}
            className={'rounded px-3 py-1.5 text-sm font-medium transition ' + (
              operation === op
                ? 'bg-primary text-primary-foreground'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
            )}>
            {op === 'add' ? 'Add' : 'Multiply'}
          </button>
        ))}
      </div>
      <div className="rounded bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
        {a} {operation === 'add' ? '+' : '×'} {b} = {rawResult} ≡ {result} (mod {modulus})
      </div>
      <div className="flex justify-center">
        <svg width={300} height={300} viewBox="0 0 300 300" className="max-w-full">
          <circle cx={CLOCK_CX} cy={CLOCK_CY} r={CLOCK_R + 10} fill="none" stroke="#d1d5db" strokeWidth={2}
            className="dark:stroke-gray-600" />
          {Array.from({ length: modulus }, (_, i) => {
            const isA = i === a;
            const isResult = i === highlightPos;
            const angle = posAngle(i);
            const labelR = CLOCK_R + 24;
            const lx = CLOCK_CX + labelR * Math.cos(angle);
            const ly = CLOCK_CY - labelR * Math.sin(angle);
            return (
              <g key={i}>
                <line
                  x1={CLOCK_CX + (CLOCK_R + 4) * Math.cos(angle)}
                  y1={CLOCK_CY - (CLOCK_R + 4) * Math.sin(angle)}
                  x2={CLOCK_CX + (CLOCK_R + 14) * Math.cos(angle)}
                  y2={CLOCK_CY - (CLOCK_R + 14) * Math.sin(angle)}
                  stroke={isResult ? '#f59e0b' : '#9ca3af'}
                  strokeWidth={isResult ? 3 : 1.5} />
                <circle cx={posX(i)} cy={posY(i)} r={isA ? 8 : isResult ? 10 : 5}
                  fill={isResult ? '#f59e0b' : isA ? '#3b82f6' : '#e5e7eb'}
                  stroke={isResult ? '#d97706' : isA ? '#2563eb' : '#9ca3af'}
                  strokeWidth={1.5}
                  className={isResult || isA ? '' : 'dark:fill-gray-600 dark:stroke-gray-500'} />
                <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central"
                  className={'text-xs font-medium ' + (
                    isResult ? 'fill-amber-600 dark:fill-amber-400 font-bold' :
                    isA ? 'fill-blue-600 dark:fill-blue-400' :
                    'fill-gray-500 dark:fill-gray-400'
                  )}
                  style={{ fontSize: modulus > 16 ? 9 : 11 }}>
                  {i}
                </text>
              </g>
            );
          })}
          {operation === 'add' && arcPath && (
            <path d={arcPath} fill="none" stroke="#f59e0b" strokeWidth={2.5}
              strokeLinecap="round" strokeLinejoin="round" opacity={0.8}
              markerEnd="url(#arrowhead)" />
          )}
          <defs>
            <marker id="arrowhead" markerWidth={8} markerHeight={6} refX={7} refY={3} orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="#f59e0b" />
            </marker>
          </defs>
          <text x={CLOCK_CX} y={CLOCK_CY} textAnchor="middle" dominantBaseline="central"
            className="fill-gray-400 dark:fill-gray-500 text-xs font-mono">
            mod {modulus}
          </text>
        </svg>
      </div>
      <p className="text-xs text-muted-foreground">
        Positions 0 to {modulus - 1} around the clock. Blue = operand a, Gold = result.
        {operation === 'add' && ' The arc traces b steps clockwise from a.'}
      </p>
    </div>
  );
}
