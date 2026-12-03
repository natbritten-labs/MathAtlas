'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import {
  IMPROPER_INTEGRAL_FUNCTIONS,
  improperIntegralToInfinity,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo for improper integrals (infinite limits)
 */
export function ImproperIntegrals() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState(IMPROPER_INTEGRAL_FUNCTIONS[0]);
  const [upperBound, setUpperBound] = useState(5);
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

  const lowerBound = selectedFunction.improperAt === 'zero' ? 0.01 : 1;

  // Sample the function
  const functionPoints = useMemo(() => {
    const start = selectedFunction.improperAt === 'zero' ? 0.01 : 0.5;
    return sampleFunction(selectedFunction.fn, start, upperBound + 1, 400);
  }, [selectedFunction, upperBound]);

  // Calculate improper integral
  const integralResult = useMemo(() => {
    if (selectedFunction.improperAt === 'zero') {
      // For ∫[0,1] 1/√x, evaluate ∫[ε,1] as ε → 0
      return improperIntegralToInfinity(selectedFunction.fn, 0.001, 1, 10);
    }
    return improperIntegralToInfinity(selectedFunction.fn, lowerBound, upperBound, 10);
  }, [selectedFunction, lowerBound, upperBound]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints
      .filter((p) => p.x <= upperBound)
      .map((p) => p.y)
      .filter((y) => isFinite(y) && Math.abs(y) < 20);
    const minY = 0;
    const maxY = yValues.length > 0 ? Math.min(Math.max(...yValues) * 1.2, 10) : 3;

    return {
      xMin: selectedFunction.improperAt === 'zero' ? -0.2 : 0,
      xMax: upperBound + 0.5,
      yMin: minY - 0.2,
      yMax: maxY,
    };
  }, [functionPoints, upperBound, selectedFunction]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (x: number, y: number, bounds: PlotBounds, width: number, height: number) => {
      const pad = { left: 50, right: 20, top: 20, bottom: 40 };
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
    const pad = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;
    for (let x = Math.ceil(bounds.xMin); x <= bounds.xMax; x++) {
      const { px } = valueToPixel(x, 0, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, height - pad.bottom);
      ctx.stroke();
    }
    for (let y = 0; y <= bounds.yMax; y++) {
      const { py } = valueToPixel(0, y, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom) {
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(width - pad.right, py);
        ctx.stroke();
      }
    }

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

    // Shaded area under curve
    ctx.fillStyle = selectedFunction.convergesToInfinity
      ? `${colors.withinEpsilon}30`
      : `${colors.outsideEpsilon}30`;
    ctx.beginPath();

    const startX = selectedFunction.improperAt === 'zero' ? 0.01 : lowerBound;
    const { px: startPx, py: startPy } = valueToPixel(startX, 0, bounds, width, height);
    ctx.moveTo(startPx, startPy);

    for (const pt of functionPoints) {
      if (pt.x >= startX && pt.x <= upperBound) {
        const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
        if (py >= pad.top && py <= height - pad.bottom) {
          ctx.lineTo(px, py);
        }
      }
    }

    const { px: endPx, py: endPy } = valueToPixel(upperBound, 0, bounds, width, height);
    ctx.lineTo(endPx, endPy);
    ctx.closePath();
    ctx.fill();

    // Draw the function
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of functionPoints) {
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

    // Draw upper bound marker
    const { px: ubPx } = valueToPixel(upperBound, 0, bounds, width, height);
    ctx.strokeStyle = colors.nMarker;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(ubPx, pad.top);
    ctx.lineTo(ubPx, height - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrow indicating continuation to infinity
    ctx.fillStyle = colors.nMarker;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('→ ∞', width - pad.right - 20, pad.top + 20);

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `f(x) = ${selectedFunction.name}`, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `Upper bound: ${upperBound}`, pad.left + 10, pad.top + 38);

    const lastPartialSum = integralResult.partialSums[integralResult.partialSums.length - 1];
    ctx.fillStyle = selectedFunction.convergesToInfinity ? colors.withinEpsilon : colors.outsideEpsilon;
    fillMathText(ctx, `∫[${selectedFunction.improperAt === 'zero' ? '0+' : lowerBound},${upperBound}] ≈ ${lastPartialSum?.sum.toFixed(4) ?? 'N/A'}`,
      pad.left + 10,
      pad.top + 56
    );
  }, [selectedFunction, upperBound, lowerBound, functionPoints, integralResult, isDarkMode, getBounds, valueToPixel]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Function selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function:
            </label>
            <div className="space-y-2">
              {IMPROPER_INTEGRAL_FUNCTIONS.map((fn) => (
                <button
                  key={fn.id}
                  onClick={() => {
                    setSelectedFunction(fn);
                    setUpperBound(5);
                  }}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left flex items-center gap-2 ${
                    selectedFunction.id === fn.id
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950 text-rose-900 dark:text-rose-100'
                      : 'border-border text-foreground/80 hover:border-rose-300'
                  }`}
                >
                  {fn.convergesToInfinity ? (
                    <TrendingDown className="w-4 h-4 text-green-500" />
                  ) : (
                    <TrendingUp className="w-4 h-4 text-red-500" />
                  )}
                  <div>
                    <span className="font-mono"><MathText>{fn.name}</MathText></span>
                    <span
                      className={`text-xs ml-2 ${
                        fn.convergesToInfinity ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {fn.convergesToInfinity ? 'Converges' : 'Diverges'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Upper bound and results */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Upper Bound (approaching ∞): {upperBound}
            </label>
            <RangeInput
              min={2}
              max={20}
              step={1}
              value={upperBound}
              onChange={(e) => setUpperBound(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Partial sums */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-sm font-medium text-foreground/80 mb-2">
              Partial Integrals:
            </p>
            <div className="space-y-1 text-xs font-mono">
              {integralResult.partialSums.slice(-5).map((ps, i) => (
                <div key={i} className="flex justify-between text-muted-foreground">
                  <span>∫[{lowerBound},<MathText>{ps.bound.toFixed(1)}</MathText>]</span>
                  <span><MathText>{ps.sum.toFixed(6)}</MathText></span>
                </div>
              ))}
            </div>
          </div>

          {/* Convergence status */}
          <div
            className={`rounded-lg p-3 ${
              selectedFunction.convergesToInfinity
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
            }`}
          >
            <div className="flex items-start gap-2">
              {selectedFunction.convergesToInfinity ? (
                <TrendingDown className="w-5 h-5 text-green-500 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
              )}
              <div>
                <p
                  className={`text-sm font-medium ${
                    selectedFunction.convergesToInfinity
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-red-700 dark:text-red-300'
                  }`}
                >
                  {selectedFunction.convergesToInfinity ? 'Integral Converges' : 'Integral Diverges'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {selectedFunction.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-rose-50 dark:bg-rose-950 rounded-lg p-4 border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-900 dark:text-rose-100 mb-2">
          Improper Integrals
        </h4>
        <div className="text-sm text-rose-800 dark:text-rose-200 space-y-2">
          <p>
            An improper integral has either an infinite limit or an unbounded integrand:
          </p>
          <p className="font-mono bg-card p-2 rounded">
            ∫[a,∞) f(x) dx = lim<sub>N→∞</sub> ∫[a,N] f(x) dx
          </p>
          <div className="mt-2 space-y-1">
            <p>
              • <strong>∫[1,∞) 1/x² dx = 1</strong> (converges - area is finite)
            </p>
            <p>
              • <strong>∫[1,∞) 1/x dx = ∞</strong> (diverges - area is infinite)
            </p>
            <p>
              • <strong>p-test:</strong> ∫[1,∞) 1/x<sup>p</sup> dx converges iff p {'>'} 1
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
