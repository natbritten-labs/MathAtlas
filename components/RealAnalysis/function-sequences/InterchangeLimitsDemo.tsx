'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { ArrowRightLeft, CheckCircle, XCircle } from 'lucide-react';
import {
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

interface InterchangeExample {
  id: string;
  name: string;
  fn: (x: number, n: number) => number;
  limit: (x: number) => number;
  domain: [number, number];
  // Integral of fₙ over domain
  integralFn: (n: number) => number;
  // Integral of limit
  integralLimit: number;
  // Does lim ∫fₙ = ∫ lim fₙ ?
  integralsMatch: boolean;
  convergenceType: 'uniform' | 'pointwise-only';
  explanation: string;
}

const INTERCHANGE_EXAMPLES: InterchangeExample[] = [
  {
    id: 'sin-over-n',
    name: 'fₙ(x) = sin(x)/n',
    fn: (x, n) => Math.sin(x) / n,
    limit: () => 0,
    domain: [0, Math.PI],
    integralFn: (n) => 2 / n, // ∫₀^π sin(x)/n dx = 2/n
    integralLimit: 0,
    integralsMatch: true,
    convergenceType: 'uniform',
    explanation: 'Uniform convergence ⟹ we can interchange limit and integral. lim ∫fₙ = ∫f = 0.',
  },
  {
    id: 'nx-exp',
    name: 'fₙ(x) = n²xe^(-nx)',
    fn: (x, n) => n * n * x * Math.exp(-n * x),
    limit: () => 0,
    domain: [0, 1],
    integralFn: (n) => 1 - (1 + n) * Math.exp(-n), // ∫₀¹ n²xe^(-nx) dx = 1 - (1+n)e^(-n) → 1
    integralLimit: 0,
    integralsMatch: false,
    convergenceType: 'pointwise-only',
    explanation: 'Pointwise to 0, but ∫fₙ → 1! Limit of integrals ≠ integral of limit: 1 ≠ 0.',
  },
  {
    id: 'x-over-n',
    name: 'fₙ(x) = x/n on [0,1]',
    fn: (x, n) => x / n,
    limit: () => 0,
    domain: [0, 1],
    integralFn: (n) => 1 / (2 * n), // ∫₀^1 x/n dx = 1/(2n)
    integralLimit: 0,
    integralsMatch: true,
    convergenceType: 'uniform',
    explanation: 'Uniform convergence on bounded domain. lim(1/2n) = 0 = ∫0 dx. ✓',
  },
  {
    id: 'bump',
    name: 'fₙ(x) = n·1_{[0,1/n]}(x)',
    fn: (x, n) => (x >= 0 && x <= 1 / n ? n : 0),
    limit: (x) => (x === 0 ? Infinity : 0), // Technically δ(0)
    domain: [0, 1],
    integralFn: () => 1, // ∫₀^1 n·1_{[0,1/n]} dx = n·(1/n) = 1
    integralLimit: 0, // ∫ 0 dx (limit is 0 a.e.)
    integralsMatch: false,
    convergenceType: 'pointwise-only',
    explanation: 'The "spike" at 0 grows without bound. ∫fₙ = 1 for all n, but ∫f = 0. Limit ≠ integral!',
  },
];

/**
 * Demo showing when we can interchange limits and integrals
 */
export function InterchangeLimitsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedExample, setSelectedExample] = useState<InterchangeExample>(INTERCHANGE_EXAMPLES[0]);
  const [n, setN] = useState(5);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Detect dark mode
  useEffect(() => {
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };
    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // Sample functions
  const fnPoints = useMemo(() => {
    const [a, b] = selectedExample.domain;
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= 300; i++) {
      const x = a + (i / 300) * (b - a);
      const y = selectedExample.fn(x, n);
      if (isFinite(y) && Math.abs(y) < 100) points.push({ x, y });
    }
    return points;
  }, [selectedExample, n]);

  const limitPoints = useMemo(() => {
    const [a, b] = selectedExample.domain;
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= 300; i++) {
      const x = a + (i / 300) * (b - a);
      const y = selectedExample.limit(x);
      if (isFinite(y) && Math.abs(y) < 100) points.push({ x, y });
    }
    return points;
  }, [selectedExample]);

  // Calculate integrals
  const integralOfFn = selectedExample.integralFn(n);
  const integralOfLimit = selectedExample.integralLimit;

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const [xMin, xMax] = selectedExample.domain;
    const allY = fnPoints.map((p) => p.y);
    const yMin = Math.min(0, ...allY) - 0.2;
    const yMax = Math.max(1, ...allY) + 0.2;

    return { xMin: xMin - 0.05, xMax: xMax + 0.05, yMin, yMax: Math.min(yMax, 10) };
  }, [fnPoints, selectedExample]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (x: number, y: number, bounds: PlotBounds, width: number, height: number) => {
      const pad = { left: 50, right: 20, top: 30, bottom: 40 };
      const plotWidth = width - pad.left - pad.right;
      const plotHeight = height - pad.top - pad.bottom;

      const px = pad.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotWidth;
      const py = pad.top + ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * plotHeight;

      return { px, py };
    },
    []
  );

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds();
    const { width, height } = canvas;
    const pad = { left: 50, right: 20, top: 30, bottom: 40 };

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;

    // Axes
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    const { py: xAxisY } = valueToPixel(0, 0, bounds, width, height);
    ctx.beginPath();
    ctx.moveTo(pad.left, xAxisY);
    ctx.lineTo(width - pad.right, xAxisY);
    ctx.stroke();

    const { px: yAxisX } = valueToPixel(0, 0, bounds, width, height);
    if (yAxisX >= pad.left) {
      ctx.beginPath();
      ctx.moveTo(yAxisX, pad.top);
      ctx.lineTo(yAxisX, height - pad.bottom);
      ctx.stroke();
    }

    // Shade area under fₙ
    ctx.fillStyle = isDarkMode ? 'rgba(20, 184, 166, 0.2)' : 'rgba(20, 184, 166, 0.15)';
    ctx.beginPath();
    const { px: startPx, py: startPy } = valueToPixel(selectedExample.domain[0], 0, bounds, width, height);
    ctx.moveTo(startPx, startPy);

    for (const pt of fnPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
      if (py >= pad.top && py <= height - pad.bottom) {
        ctx.lineTo(px, py);
      }
    }

    const { px: endPx, py: endPy } = valueToPixel(selectedExample.domain[1], 0, bounds, width, height);
    ctx.lineTo(endPx, endPy);
    ctx.closePath();
    ctx.fill();

    // Draw limit function
    if (limitPoints.length > 0) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      let started = false;
      for (const pt of limitPoints) {
        const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
        if (py >= pad.top && py <= height - pad.bottom) {
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw fₙ
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of fnPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
      if (py >= pad.top && py <= height - pad.bottom) {
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        started = false;
      }
    }
    ctx.stroke();

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `n = ${n}`, pad.left + 10, pad.top + 15);
    fillMathText(ctx, `∫fₙ = ${integralOfFn.toFixed(4)}`, pad.left + 10, pad.top + 30);
    fillMathText(ctx, `∫f = ${integralOfLimit.toFixed(4)}`, pad.left + 10, pad.top + 45);
  }, [selectedExample, n, fnPoints, limitPoints, integralOfFn, integralOfLimit, isDarkMode, getBounds, valueToPixel]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={300}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Example selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Example:
            </label>
            <div className="space-y-2">
              {INTERCHANGE_EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => {
                    setSelectedExample(ex);
                    setN(5);
                  }}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left ${
                    selectedExample.id === ex.id
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950 text-teal-900 dark:text-teal-100'
                      : 'border-border text-foreground/80 hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs"><MathText>{ex.name}</MathText></span>
                    {ex.integralsMatch ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Parameters and comparison */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              n = {n}
            </label>
            <RangeInput
              min={1}
              max={50}
              step={1}
              value={n}
              onChange={(e) => setN(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Integral comparison */}
          <div className="bg-muted/50 rounded-lg p-3 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <ArrowRightLeft className="w-4 h-4 text-teal-500" />
              <span className="text-sm font-medium text-foreground/80">
                Interchange Question
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">lim ∫fₙ dx</p>
                <p className="font-mono text-lg text-teal-600 dark:text-teal-400">
                  <MathText>{selectedExample.integralsMatch ? integralOfFn.toFixed(4) : integralOfFn.toFixed(4)}</MathText>
                </p>
              </div>
              <div>
                <p className="text-gray-500">∫(lim fₙ) dx</p>
                <p className="font-mono text-lg text-red-600 dark:text-red-400">
                  <MathText>{integralOfLimit.toFixed(4)}</MathText>
                </p>
              </div>
            </div>
          </div>

          {/* Result */}
          <div
            className={`rounded-lg p-3 border ${
              selectedExample.integralsMatch
                ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {selectedExample.integralsMatch ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <XCircle className="w-5 h-5 text-red-500" />
              )}
              <span
                className={`font-medium ${
                  selectedExample.integralsMatch
                    ? 'text-green-800 dark:text-green-200'
                    : 'text-red-800 dark:text-red-200'
                }`}
              >
                {selectedExample.integralsMatch ? 'Interchange OK!' : 'Interchange Fails!'}
              </span>
            </div>
            <p className="text-sm mt-1 text-muted-foreground">
              <MathText>{selectedExample.explanation}</MathText>
            </p>
          </div>
        </div>
      </div>

      {/* Theorem */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Interchanging Limits and Integrals
        </h4>
        <div className="text-sm text-teal-800 dark:text-teal-200 space-y-2">
          <p>
            <strong>Theorem:</strong> If fₙ → f uniformly on [a, b], then:
          </p>
          <p className="font-mono bg-card p-2 rounded text-center">
            lim<sub>n→∞</sub> ∫<sub>a</sub><sup>b</sup> fₙ(x) dx = ∫<sub>a</sub><sup>b</sup> f(x) dx
          </p>
          <p>
            <strong>Warning:</strong> Pointwise convergence is NOT enough! The counterexamples
            above show that ∫fₙ can stay constant even as fₙ → 0.
          </p>
        </div>
      </div>
    </div>
  );
}
