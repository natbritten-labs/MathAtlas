'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5] as const;
const TOTAL_TERMS = 15;

// Compute v_p(n!) = sum of floor(n/p^k) for k=1,2,...
function padicValuation(n: number, p: number): number {
  if (n <= 0) return 0;
  let val = 0;
  let pk = p;
  while (pk <= n) {
    val += Math.floor(n / pk);
    pk *= p;
  }
  return val;
}

// Factorial (safe up to ~18)
function factorial(n: number): number {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

export function PartialSumsRace() {
  const [prime, setPrime] = useState<number>(2);
  const [currentTerm, setCurrentTerm] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1); // 0.5 to 3
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Precompute all data
  const data = React.useMemo(() => {
    const terms: {
      n: number;
      nFactorial: number;
      realPartialSum: number;
      vp: number;
      padicAbsValue: number;
      logPadicAbs: number;
    }[] = [];
    let realSum = 0;
    for (let n = 0; n < TOTAL_TERMS; n++) {
      const nFact = factorial(n);
      realSum += nFact;
      const vp = padicValuation(n, prime);
      const padicAbs = n === 0 ? 1 : Math.pow(prime, -vp);
      terms.push({
        n,
        nFactorial: nFact,
        realPartialSum: realSum,
        vp,
        padicAbsValue: padicAbs,
        logPadicAbs: n === 0 ? 0 : -vp,
      });
    }
    return terms;
  }, [prime]);

  // Animation
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentTerm((prev) => {
          if (prev >= TOTAL_TERMS - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1000 / speed);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, speed]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setCurrentTerm(0);
    setPrime(2);
    setSpeed(1);
  }, []);

  const handlePrimeChange = useCallback((p: number) => {
    setPrime(p);
    setCurrentTerm(0);
    setIsPlaying(false);
  }, []);

  const visibleData = data.slice(0, currentTerm + 1);
  const maxRealSum = data[Math.min(currentTerm, TOTAL_TERMS - 1)]?.realPartialSum ?? 1;
  const logMaxReal = Math.log10(Math.max(maxRealSum, 1));

  // SVG dimensions
  const svgWidth = 340;
  const svgHeight = 200;
  const marginLeft = 40;
  const marginBottom = 30;
  const marginTop = 25;
  const marginRight = 10;
  const plotWidth = svgWidth - marginLeft - marginRight;
  const plotHeight = svgHeight - marginTop - marginBottom;

  const barWidth = Math.max((plotWidth / TOTAL_TERMS) - 3, 8);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Partial Sums Race
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        The sum of factorials 0! + 1! + 2! + 3! + ... diverges in R (factorials grow fast!)
        but converges in Q<sub>p</sub> because v<sub>p</sub>(n!) grows, making |n!|<sub>p</sub> shrink toward 0.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Prime p
          </label>
          <div className="flex gap-1.5">
            {PRIMES.map((p) => (
              <button
                key={p}
                onClick={() => handlePrimeChange(p)}
                className={`w-10 h-10 rounded-lg text-sm font-semibold transition-all ${
                  prime === p
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <ActionButton
          primary
          size="default"
          onClick={() => {
            if (currentTerm >= TOTAL_TERMS - 1) {
              setCurrentTerm(0);
            }
            setIsPlaying(!isPlaying);
          }}
          className="font-semibold"
        >
          {isPlaying ? 'Pause' : currentTerm >= TOTAL_TERMS - 1 ? 'Replay' : 'Play'}
        </ActionButton>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Speed: {speed.toFixed(1)}x
          </label>
          <RangeInput
            min={0.5}
            max={3}
            step={0.5}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-24"
          />
        </div>
      </div>

      {/* Current term info */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg grid grid-cols-2 gap-2 text-sm font-mono">
        <div className="text-foreground/80">
          <span className="text-muted-foreground">Term: </span>
          {currentTerm}! = {factorial(currentTerm).toLocaleString()}
        </div>
        <div className="text-foreground/80">
          <span className="text-muted-foreground">v<sub>{prime}</sub>({currentTerm}!) = </span>
          {padicValuation(currentTerm, prime)}
        </div>
        <div className="text-foreground/80">
          <span className="text-muted-foreground">Real sum: </span>
          {data[currentTerm]?.realPartialSum.toLocaleString()}
        </div>
        <div className="text-foreground/80">
          <span className="text-muted-foreground">|{currentTerm}!|<sub>{prime}</sub> = </span>
          <MathText>{currentTerm === 0 ? '1' : `${prime}^(-${padicValuation(currentTerm, prime)})`}</MathText>
        </div>
      </div>

      {/* Side by side bar charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Real partial sums (log scale) */}
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2 text-center">
            Real: Partial Sums (log scale)
          </h4>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full bg-gray-50 dark:bg-gray-700/30 rounded-lg">
            {/* Y axis */}
            <line x1={marginLeft} y1={marginTop} x2={marginLeft} y2={svgHeight - marginBottom} stroke="currentColor" strokeWidth={1} className="text-gray-300 dark:text-gray-600" />
            {/* X axis */}
            <line x1={marginLeft} y1={svgHeight - marginBottom} x2={svgWidth - marginRight} y2={svgHeight - marginBottom} stroke="currentColor" strokeWidth={1} className="text-gray-300 dark:text-gray-600" />

            <text x={svgWidth / 2} y={14} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#dc2626">
              DIVERGING
            </text>

            {/* Bars */}
            {visibleData.map((d, i) => {
              const logVal = Math.log10(Math.max(d.realPartialSum, 1));
              const maxLog = Math.max(logMaxReal, 1);
              const barH = Math.max((logVal / maxLog) * plotHeight, 2);
              const x = marginLeft + i * (plotWidth / TOTAL_TERMS) + 2;
              const y = svgHeight - marginBottom - barH;
              const isLatest = i === visibleData.length - 1;

              return (
                <g key={i}>
                  <rect
                    x={x} y={y}
                    width={barWidth} height={barH}
                    rx={2}
                    fill={isLatest ? '#ef4444' : '#fca5a5'}
                    opacity={0.5 + 0.5 * (i / TOTAL_TERMS)}
                  />
                  <text x={x + barWidth / 2} y={svgHeight - marginBottom + 12} textAnchor="middle" fontSize={8} fill="currentColor" className="text-muted-foreground">
                    {i}
                  </text>
                </g>
              );
            })}

            {/* Y label */}
            <text x={8} y={svgHeight / 2} textAnchor="middle" fontSize={9} fill="currentColor" className="text-muted-foreground" transform={`rotate(-90, 8, ${svgHeight / 2})`}>
              log10(sum)
            </text>
          </svg>
        </div>

        {/* p-adic absolute values */}
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2 text-center">
            p-adic: |n!|<sub>{prime}</sub>
          </h4>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full bg-gray-50 dark:bg-gray-700/30 rounded-lg">
            {/* Y axis */}
            <line x1={marginLeft} y1={marginTop} x2={marginLeft} y2={svgHeight - marginBottom} stroke="currentColor" strokeWidth={1} className="text-gray-300 dark:text-gray-600" />
            {/* X axis */}
            <line x1={marginLeft} y1={svgHeight - marginBottom} x2={svgWidth - marginRight} y2={svgHeight - marginBottom} stroke="currentColor" strokeWidth={1} className="text-gray-300 dark:text-gray-600" />

            <text x={svgWidth / 2} y={14} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#059669">
              CONVERGING
            </text>

            {/* Bars - normalized so first bar (value 1) fills the chart */}
            {visibleData.map((d, i) => {
              const barH = Math.max(d.padicAbsValue * plotHeight, 2);
              const x = marginLeft + i * (plotWidth / TOTAL_TERMS) + 2;
              const y = svgHeight - marginBottom - barH;
              const isLatest = i === visibleData.length - 1;

              return (
                <g key={i}>
                  <rect
                    x={x} y={y}
                    width={barWidth} height={barH}
                    rx={2}
                    fill={isLatest ? '#f59e0b' : '#fcd34d'}
                    stroke={isLatest ? '#d97706' : '#fbbf24'}
                    strokeWidth={1}
                    opacity={0.5 + 0.5 * (i / TOTAL_TERMS)}
                  />
                  <text x={x + barWidth / 2} y={svgHeight - marginBottom + 12} textAnchor="middle" fontSize={8} fill="currentColor" className="text-muted-foreground">
                    {i}
                  </text>
                </g>
              );
            })}

            {/* Y label */}
            <text x={8} y={svgHeight / 2} textAnchor="middle" fontSize={9} fill="currentColor" className="text-muted-foreground" transform={`rotate(-90, 8, ${svgHeight / 2})`}>
              |n!| p-adic
            </text>
          </svg>
        </div>
      </div>

      {/* Detail table */}
      <div className="mt-4 overflow-x-auto max-h-48 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-card">
            <tr className="border-b border-border">
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">n</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">n!</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">v<sub>{prime}</sub>(n!)</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">|n!|<sub>{prime}</sub></th>
            </tr>
          </thead>
          <tbody>
            {visibleData.map((d, i) => (
              <tr key={i} className={`border-b border-gray-100 dark:border-gray-700 ${i === currentTerm ? 'bg-primary/10' : ''}`}>
                <td className="py-1 px-2 font-mono text-foreground/80">{d.n}</td>
                <td className="py-1 px-2 font-mono text-foreground/80">{d.nFactorial.toLocaleString()}</td>
                <td className="py-1 px-2 font-mono text-foreground/80">{d.vp}</td>
                <td className="py-1 px-2 font-mono text-foreground/80">
                  <MathText>{d.padicAbsValue === 1 ? '1' : `${prime}^(-${d.vp})`}</MathText>
                  {' = '}
                  {d.padicAbsValue >= 0.001 ? d.padicAbsValue.toFixed(4) : d.padicAbsValue.toExponential(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
