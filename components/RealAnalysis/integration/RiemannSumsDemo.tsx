'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Plus, Minus } from 'lucide-react';
import {
  IntegrableFunctionDef,
  INTEGRABLE_FUNCTIONS,
  RiemannSumType,
  uniformPartition,
  riemannSum,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive visualization of Riemann sums with adjustable partitions
 */
export function RiemannSumsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<IntegrableFunctionDef>(
    INTEGRABLE_FUNCTIONS[2] // x²
  );
  const [intervalA, setIntervalA] = useState(0);
  const [intervalB, setIntervalB] = useState(2);
  const [numRectangles, setNumRectangles] = useState(5);
  const [sumType, setSumType] = useState<RiemannSumType>('left');
  const [showExactArea, setShowExactArea] = useState(true);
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
    return sampleFunction(selectedFunction.fn, intervalA - 0.5, intervalB + 0.5, 300);
  }, [selectedFunction, intervalA, intervalB]);

  // Calculate Riemann sum
  const { riemannResult, exactValue } = useMemo(() => {
    const part = uniformPartition(intervalA, intervalB, numRectangles);
    const result = riemannSum(selectedFunction.fn, part, sumType);
    const exact = selectedFunction.definiteIntegral
      ? selectedFunction.definiteIntegral(intervalA, intervalB)
      : null;
    return { partition: part, riemannResult: result, exactValue: exact };
  }, [selectedFunction, intervalA, intervalB, numRectangles, sumType]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 50);
    const minY = Math.min(0, ...yValues);
    const maxY = Math.max(0, ...yValues);
    const padding = (maxY - minY) * 0.1 || 1;

    return {
      xMin: intervalA - 0.5,
      xMax: intervalB + 0.5,
      yMin: minY - padding,
      yMax: maxY + padding,
    };
  }, [functionPoints, intervalA, intervalB]);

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
    for (let y = Math.ceil(bounds.yMin); y <= bounds.yMax; y++) {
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
    const clampedXAxisY = Math.max(pad.top, Math.min(height - pad.bottom, xAxisY));
    ctx.beginPath();
    ctx.moveTo(pad.left, clampedXAxisY);
    ctx.lineTo(width - pad.right, clampedXAxisY);
    ctx.stroke();

    const { px: yAxisX } = valueToPixel(0, 0, bounds, width, height);
    const clampedYAxisX = Math.max(pad.left, Math.min(width - pad.right, yAxisX));
    ctx.beginPath();
    ctx.moveTo(clampedYAxisX, pad.top);
    ctx.lineTo(clampedYAxisX, height - pad.bottom);
    ctx.stroke();

    // Draw exact area under curve (filled region)
    if (showExactArea) {
      ctx.fillStyle = `${colors.withinEpsilon}30`;
      ctx.beginPath();

      const { px: startX, py: startY } = valueToPixel(intervalA, 0, bounds, width, height);
      ctx.moveTo(startX, startY);

      for (const pt of functionPoints) {
        if (pt.x >= intervalA && pt.x <= intervalB) {
          const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
          ctx.lineTo(px, py);
        }
      }

      const { px: endX, py: endY } = valueToPixel(intervalB, 0, bounds, width, height);
      ctx.lineTo(endX, endY);
      ctx.closePath();
      ctx.fill();
    }

    // Draw rectangles
    for (const rect of riemannResult.rectangles) {
      const { px: rectX, py: rectTop } = valueToPixel(rect.x, rect.height, bounds, width, height);
      const { py: rectBottom } = valueToPixel(0, 0, bounds, width, height);
      const { px: rectRight } = valueToPixel(rect.x + rect.width, 0, bounds, width, height);

      const rectHeight = rectBottom - rectTop;
      const rectWidth = rectRight - rectX;

      // Fill
      ctx.fillStyle = rect.height >= 0 ? `${colors.primary}40` : `${colors.outsideEpsilon}40`;
      ctx.fillRect(rectX, Math.min(rectTop, rectBottom), rectWidth, Math.abs(rectHeight));

      // Stroke
      ctx.strokeStyle = rect.height >= 0 ? colors.primary : colors.outsideEpsilon;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rectX, Math.min(rectTop, rectBottom), rectWidth, Math.abs(rectHeight));
    }

    // Draw the function curve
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

    // Draw sample points
    for (const rect of riemannResult.rectangles) {
      let sampleX: number;
      switch (sumType) {
        case 'left':
          sampleX = rect.x;
          break;
        case 'right':
          sampleX = rect.x + rect.width;
          break;
        case 'midpoint':
        case 'random':
        default:
          sampleX = rect.x + rect.width / 2;
      }

      const { px, py } = valueToPixel(sampleX, rect.height, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom) {
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, 2 * Math.PI);
        ctx.fillStyle = colors.nMarker;
        ctx.fill();
      }
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `f(x) = ${selectedFunction.name}`, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `n = ${numRectangles} rectangles`, pad.left + 10, pad.top + 38);

    ctx.fillStyle = colors.primary;
    fillMathText(ctx, `Riemann sum: ${riemannResult.sum.toFixed(6)}`, pad.left + 10, pad.top + 56);

    if (exactValue !== null) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `Exact integral: ${exactValue.toFixed(6)}`, pad.left + 10, pad.top + 74);

      ctx.fillStyle = colors.outsideEpsilon;
      const error = Math.abs(riemannResult.sum - exactValue);
      fillMathText(ctx, `Error: ${error.toFixed(6)}`, pad.left + 10, pad.top + 92);
    }
  }, [selectedFunction, intervalA, intervalB, numRectangles, sumType, showExactArea, functionPoints, riemannResult, exactValue, isDarkMode, getBounds, valueToPixel]);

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
        {/* Function and interval */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {INTEGRABLE_FUNCTIONS.slice(0, 8).map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => setSelectedFunction(fn)}
                  tone="rose"
                  size="default"
                  key={fn.id}
                >
                  <MathText>{fn.name}</MathText>
                </ToggleButton>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Interval [a, b]: [<MathText>{intervalA.toFixed(1)}</MathText>, <MathText>{intervalB.toFixed(1)}</MathText>]
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-muted-foreground">a:</span>
                <RangeInput
                  min={-2}
                  max={2}
                  step={0.1}
                  value={intervalA}
                  onChange={(e) => setIntervalA(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <span className="text-xs text-muted-foreground">b:</span>
                <RangeInput
                  min={0}
                  max={4}
                  step={0.1}
                  value={intervalB}
                  onChange={(e) => setIntervalB(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sum type and rectangles */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Riemann Sum Type:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['left', 'right', 'midpoint', 'random'] as RiemannSumType[]).map((type) => (
                <ToggleButton
                  pressed={sumType === type}
                  onPressedChange={() => setSumType(type)}
                  tone="rose"
                  size="default"
                  key={type}
                >
                  <MathText>{type}</MathText>
                </ToggleButton>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of Rectangles: {numRectangles}
            </label>
            <div className="flex items-center gap-2">
              <ActionButton onClick={() => setNumRectangles(Math.max(1, numRectangles - 1))}>
                <Minus className="w-4 h-4" />
              </ActionButton>
              <RangeInput
                min={1}
                max={50}
                step={1}
                value={numRectangles}
                onChange={(e) => setNumRectangles(parseInt(e.target.value))}
                className="flex-1"
              />
              <ActionButton onClick={() => setNumRectangles(Math.min(50, numRectangles + 1))}>
                <Plus className="w-4 h-4" />
              </ActionButton>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showExactArea}
              onChange={(e) => setShowExactArea(e.target.checked)}
              className="rounded text-rose-500 focus:ring-rose-500"
            />
            <span className="text-sm text-foreground/80">
              Show exact area under curve
            </span>
          </label>
        </div>
      </div>

      {/* Results */}
      <div className="bg-muted/50 rounded-lg p-4 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-sm text-muted-foreground">Riemann Sum</p>
          <p className="text-xl font-mono text-rose-600 dark:text-rose-400">
            <MathText>{riemannResult.sum.toFixed(6)}</MathText>
          </p>
        </div>
        {exactValue !== null && (
          <>
            <div>
              <p className="text-sm text-muted-foreground">Exact Integral</p>
              <p className="text-xl font-mono text-green-600 dark:text-green-400">
                <MathText>{exactValue.toFixed(6)}</MathText>
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Error</p>
              <p className="text-xl font-mono text-orange-600 dark:text-orange-400">
                <MathText>{Math.abs(riemannResult.sum - exactValue).toFixed(6)}</MathText>
              </p>
            </div>
          </>
        )}
      </div>

      {/* Explanation */}
      <div className="bg-rose-50 dark:bg-rose-950 rounded-lg p-4 border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-900 dark:text-rose-100 mb-2">
          Riemann Sums
        </h4>
        <p className="text-sm text-rose-800 dark:text-rose-200 mb-2">
          The Riemann sum approximates the integral by summing rectangle areas:
        </p>
        <p className="text-sm font-mono text-rose-700 dark:text-rose-300 bg-card p-2 rounded">
          S<sub>n</sub> = Σ f(x<sub>i</sub>*) · Δx<sub>i</sub>
        </p>
        <p className="text-sm text-rose-700 dark:text-rose-300 mt-2">
          As n → ∞, the sum converges to the definite integral (for integrable functions).
        </p>
      </div>
    </div>
  );
}
