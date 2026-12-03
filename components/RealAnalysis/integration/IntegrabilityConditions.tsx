'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { CheckCircle, XCircle, Plus, Minus } from 'lucide-react';
import {
  NonIntegrableFunctionDef,
  INTEGRABILITY_EXAMPLES,
  uniformPartition,
  upperSum,
  lowerSum,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo showing when functions are/aren't Riemann integrable
 */
export function IntegrabilityConditions() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<NonIntegrableFunctionDef>(
    INTEGRABILITY_EXAMPLES[0]
  );
  const [numPartitions, setNumPartitions] = useState(10);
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

  // Sample the function
  const functionPoints = useMemo(() => {
    return sampleFunction(selectedFunction.fn, -0.5, 1.5, 400);
  }, [selectedFunction]);

  // Calculate upper and lower sums
  const { upperResult, lowerResult, gap } = useMemo(() => {
    const part = uniformPartition(0, 1, numPartitions);
    const upper = upperSum(selectedFunction.fn, part, 100);
    const lower = lowerSum(selectedFunction.fn, part, 100);
    return {
      upperResult: upper,
      lowerResult: lower,
      gap: upper.sum - lower.sum,
    };
  }, [selectedFunction, numPartitions]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 10);
    const minY = yValues.length > 0 ? Math.min(0, ...yValues) : -0.5;
    const maxY = yValues.length > 0 ? Math.max(...yValues) : 1.5;
    const padding = (maxY - minY) * 0.15 || 0.5;

    return {
      xMin: -0.5,
      xMax: 1.5,
      yMin: minY - padding,
      yMax: maxY + padding,
    };
  }, [functionPoints]);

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
    for (let x = 0; x <= 1; x += 0.25) {
      const { px } = valueToPixel(x, 0, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, height - pad.bottom);
      ctx.stroke();
    }
    for (let y = 0; y <= bounds.yMax; y += 0.5) {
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
    ctx.beginPath();
    ctx.moveTo(yAxisX, pad.top);
    ctx.lineTo(yAxisX, height - pad.bottom);
    ctx.stroke();

    // Draw interval [0, 1] highlighted
    const { px: leftX } = valueToPixel(0, 0, bounds, width, height);
    const { px: rightX } = valueToPixel(1, 0, bounds, width, height);
    ctx.fillStyle = `${colors.primary}10`;
    ctx.fillRect(leftX, pad.top, rightX - leftX, height - pad.top - pad.bottom);

    // Draw lower sum rectangles
    for (const rect of lowerResult.rectangles) {
      const { px: rectX, py: rectTop } = valueToPixel(rect.x, rect.height, bounds, width, height);
      const { py: rectBottom } = valueToPixel(0, 0, bounds, width, height);
      const { px: rectRight } = valueToPixel(rect.x + rect.width, 0, bounds, width, height);

      const rectH = rectBottom - rectTop;
      const rectWidth = rectRight - rectX;

      ctx.fillStyle = `${colors.withinEpsilon}40`;
      ctx.fillRect(rectX, Math.min(rectTop, rectBottom), rectWidth, Math.abs(rectH));

      ctx.strokeStyle = colors.withinEpsilon;
      ctx.lineWidth = 1;
      ctx.strokeRect(rectX, Math.min(rectTop, rectBottom), rectWidth, Math.abs(rectH));
    }

    // Draw upper sum boundary
    for (const rect of upperResult.rectangles) {
      const { px: rectX, py: upperTop } = valueToPixel(rect.x, rect.height, bounds, width, height);
      const { px: rectRight } = valueToPixel(rect.x + rect.width, 0, bounds, width, height);

      ctx.strokeStyle = colors.outsideEpsilon;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rectX, upperTop);
      ctx.lineTo(rectRight, upperTop);
      ctx.stroke();
    }

    // Draw the function
    // For Dirichlet, just draw a note
    if (selectedFunction.id === 'dirichlet') {
      ctx.fillStyle = colors.text;
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('D(x) = 1 if x rational, 0 if irrational', width / 2, height / 2 - 20);
      ctx.fillText('(Cannot be drawn - everywhere discontinuous)', width / 2, height / 2 + 10);
    } else {
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false;
      let prevY: number | null = null;

      for (const pt of functionPoints) {
        const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);

        // Detect jumps
        if (prevY !== null && Math.abs(py - prevY) > 50) {
          started = false;
        }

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
        prevY = py;
      }
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `n = ${numPartitions}`, pad.left + 10, pad.top + 38);

    ctx.fillStyle = colors.outsideEpsilon;
    fillMathText(ctx, `U = ${upperResult.sum.toFixed(4)}`, pad.left + 10, pad.top + 56);

    ctx.fillStyle = colors.withinEpsilon;
    fillMathText(ctx, `L = ${lowerResult.sum.toFixed(4)}`, pad.left + 10, pad.top + 74);

    ctx.fillStyle = colors.nMarker;
    fillMathText(ctx, `Gap = ${gap.toFixed(4)}`, pad.left + 10, pad.top + 92);
  }, [selectedFunction, numPartitions, functionPoints, upperResult, lowerResult, gap, isDarkMode, getBounds, valueToPixel]);

  const getStatusIcon = (fn: NonIntegrableFunctionDef) => {
    if (fn.isIntegrable) {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    } else {
      return <XCircle className="w-5 h-5 text-red-500" />;
    }
  };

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
              {INTEGRABILITY_EXAMPLES.map((fn) => (
                <button
                  key={fn.id}
                  onClick={() => setSelectedFunction(fn)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left flex items-center gap-2 ${
                    selectedFunction.id === fn.id
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950 text-rose-900 dark:text-rose-100'
                      : 'border-border text-foreground/80 hover:border-rose-300'
                  }`}
                >
                  {getStatusIcon(fn)}
                  <div className="flex-1">
                    <span className="font-mono"><MathText>{fn.name}</MathText></span>
                    <span className={`text-xs ml-2 ${fn.isIntegrable ? 'text-green-600' : 'text-red-600'}`}>
                      {fn.isIntegrable ? '✓ Integrable' : '✗ Not integrable'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Controls and info */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of Subintervals: {numPartitions}
            </label>
            <div className="flex items-center gap-2">
              <ActionButton onClick={() => setNumPartitions(Math.max(2, numPartitions - 2))}>
                <Minus className="w-4 h-4" />
              </ActionButton>
              <RangeInput
                min={2}
                max={50}
                step={2}
                value={numPartitions}
                onChange={(e) => setNumPartitions(parseInt(e.target.value))}
                className="flex-1"
              />
              <ActionButton onClick={() => setNumPartitions(Math.min(50, numPartitions + 2))}>
                <Plus className="w-4 h-4" />
              </ActionButton>
            </div>
          </div>

          {/* Function info */}
          <div
            className={`rounded-lg p-4 ${
              selectedFunction.isIntegrable
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
            }`}
          >
            <div className="flex items-start gap-3">
              {selectedFunction.isIntegrable ? (
                <CheckCircle className="w-6 h-6 text-green-500 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500 mt-0.5" />
              )}
              <div>
                <h4
                  className={`font-semibold ${
                    selectedFunction.isIntegrable
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-red-700 dark:text-red-300'
                  }`}
                >
                  {selectedFunction.isIntegrable ? 'Riemann Integrable' : 'NOT Riemann Integrable'}
                </h4>
                <p className="text-sm text-foreground/80 mt-1">
                  {selectedFunction.description}
                </p>
                {!selectedFunction.isIntegrable && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                    Gap U - L does not → 0 as n → ∞
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Gap indicator */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-sm text-muted-foreground">
              <strong>U - L = <MathText>{gap.toFixed(6)}</MathText></strong>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {selectedFunction.isIntegrable
                ? 'Gap shrinks as n increases → function is integrable'
                : 'Gap stays large regardless of n → not integrable'}
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-rose-50 dark:bg-rose-950 rounded-lg p-4 border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-900 dark:text-rose-100 mb-2">
          When is a Function Integrable?
        </h4>
        <div className="text-sm text-rose-800 dark:text-rose-200 space-y-2">
          <p>A bounded function f on [a, b] is Riemann integrable iff:</p>
          <p className="font-mono bg-card p-2 rounded">
            For every ε {'>'} 0, ∃ partition P such that U(f, P) - L(f, P) {'<'} ε
          </p>
          <div className="mt-2 space-y-1">
            <p>• <strong>Continuous functions:</strong> Always integrable</p>
            <p>• <strong>Finitely many discontinuities:</strong> Still integrable</p>
            <p>• <strong>Monotone functions:</strong> Always integrable</p>
            <p>• <strong>Dirichlet function:</strong> NOT integrable (discontinuous everywhere)</p>
            <p>• <strong>Thomae function:</strong> Integrable! (continuous on irrationals)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
