'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Plus, Minus, ArrowUp, ArrowDown } from 'lucide-react';
import {
  IntegrableFunctionDef,
  INTEGRABLE_FUNCTIONS,
  uniformPartition,
  upperSum,
  lowerSum,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Visualization of upper and lower Darboux sums
 */
export function UpperLowerSums() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<IntegrableFunctionDef>(
    INTEGRABLE_FUNCTIONS[2] // x²
  );
  const [intervalA, setIntervalA] = useState(0);
  const [intervalB, setIntervalB] = useState(2);
  const [numPartitions, setNumPartitions] = useState(5);
  const [showUpper, setShowUpper] = useState(true);
  const [showLower, setShowLower] = useState(true);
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

  // Calculate upper and lower sums
  const { upperResult, lowerResult, exactValue } = useMemo(() => {
    const part = uniformPartition(intervalA, intervalB, numPartitions);
    const upper = upperSum(selectedFunction.fn, part);
    const lower = lowerSum(selectedFunction.fn, part);
    const exact = selectedFunction.definiteIntegral
      ? selectedFunction.definiteIntegral(intervalA, intervalB)
      : null;
    return { partition: part, upperResult: upper, lowerResult: lower, exactValue: exact };
  }, [selectedFunction, intervalA, intervalB, numPartitions]);

  const gap = upperResult.sum - lowerResult.sum;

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

    // Draw lower sum rectangles
    if (showLower) {
      for (const rect of lowerResult.rectangles) {
        const { px: rectX, py: rectTop } = valueToPixel(rect.x, rect.height, bounds, width, height);
        const { py: rectBottom } = valueToPixel(0, 0, bounds, width, height);
        const { px: rectRight } = valueToPixel(rect.x + rect.width, 0, bounds, width, height);

        const rectHeight = rectBottom - rectTop;
        const rectWidth = rectRight - rectX;

        ctx.fillStyle = `${colors.withinEpsilon}50`;
        ctx.fillRect(rectX, Math.min(rectTop, rectBottom), rectWidth, Math.abs(rectHeight));

        ctx.strokeStyle = colors.withinEpsilon;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rectX, Math.min(rectTop, rectBottom), rectWidth, Math.abs(rectHeight));
      }
    }

    // Draw upper sum rectangles (just the difference part)
    if (showUpper) {
      for (let i = 0; i < upperResult.rectangles.length; i++) {
        const upperRect = upperResult.rectangles[i];
        const lowerRect = lowerResult.rectangles[i];

        const { px: rectX, py: upperTop } = valueToPixel(upperRect.x, upperRect.height, bounds, width, height);
        const { py: lowerTop } = valueToPixel(lowerRect.x, lowerRect.height, bounds, width, height);
        const { px: rectRight } = valueToPixel(upperRect.x + upperRect.width, 0, bounds, width, height);

        const rectWidth = rectRight - rectX;

        // Draw the "gap" between lower and upper
        if (upperRect.height > lowerRect.height) {
          ctx.fillStyle = `${colors.outsideEpsilon}40`;
          ctx.fillRect(rectX, upperTop, rectWidth, lowerTop - upperTop);
        }

        // Upper boundary
        ctx.strokeStyle = colors.outsideEpsilon;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rectX, upperTop);
        ctx.lineTo(rectRight, upperTop);
        ctx.stroke();
      }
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

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `f(x) = ${selectedFunction.name}`, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `n = ${numPartitions} subintervals`, pad.left + 10, pad.top + 38);

    if (showUpper) {
      ctx.fillStyle = colors.outsideEpsilon;
      fillMathText(ctx, `Upper sum U = ${upperResult.sum.toFixed(6)}`, pad.left + 10, pad.top + 56);
    }

    if (showLower) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `Lower sum L = ${lowerResult.sum.toFixed(6)}`, pad.left + 10, pad.top + 74);
    }

    ctx.fillStyle = colors.nMarker;
    fillMathText(ctx, `Gap (U - L) = ${gap.toFixed(6)}`, pad.left + 10, pad.top + 92);
  }, [selectedFunction, numPartitions, showUpper, showLower, functionPoints, upperResult, lowerResult, gap, isDarkMode, getBounds, valueToPixel]);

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
              <RangeInput
                min={-2}
                max={2}
                step={0.1}
                value={intervalA}
                onChange={(e) => setIntervalA(parseFloat(e.target.value))}
                className="w-full"
              />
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

        {/* Partition and display */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of Subintervals: {numPartitions}
            </label>
            <div className="flex items-center gap-2">
              <ActionButton onClick={() => setNumPartitions(Math.max(1, numPartitions - 1))}>
                <Minus className="w-4 h-4" />
              </ActionButton>
              <RangeInput
                min={1}
                max={30}
                step={1}
                value={numPartitions}
                onChange={(e) => setNumPartitions(parseInt(e.target.value))}
                className="flex-1"
              />
              <ActionButton onClick={() => setNumPartitions(Math.min(30, numPartitions + 1))}>
                <Plus className="w-4 h-4" />
              </ActionButton>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showUpper}
                onChange={(e) => setShowUpper(e.target.checked)}
                className="rounded text-orange-500 focus:ring-orange-500"
              />
              <ArrowUp className="w-4 h-4 text-orange-500" />
              <span className="text-sm text-foreground/80">Show upper sum</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showLower}
                onChange={(e) => setShowLower(e.target.checked)}
                className="rounded text-green-500 focus:ring-green-500"
              />
              <ArrowDown className="w-4 h-4 text-green-500" />
              <span className="text-sm text-foreground/80">Show lower sum</span>
            </label>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="bg-muted/50 rounded-lg p-4 grid grid-cols-4 gap-4 text-center">
        <div>
          <p className="text-sm text-muted-foreground">Upper Sum U</p>
          <p className="text-lg font-mono text-orange-600 dark:text-orange-400">
            <MathText>{upperResult.sum.toFixed(4)}</MathText>
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Lower Sum L</p>
          <p className="text-lg font-mono text-green-600 dark:text-green-400">
            <MathText>{lowerResult.sum.toFixed(4)}</MathText>
          </p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Gap (U - L)</p>
          <p className="text-lg font-mono text-red-600 dark:text-red-400">
            <MathText>{gap.toFixed(4)}</MathText>
          </p>
        </div>
        {exactValue !== null && (
          <div>
            <p className="text-sm text-muted-foreground">Exact ∫</p>
            <p className="text-lg font-mono text-cyan-600 dark:text-cyan-400">
              <MathText>{exactValue.toFixed(4)}</MathText>
            </p>
          </div>
        )}
      </div>

      {/* Explanation */}
      <div className="bg-rose-50 dark:bg-rose-950 rounded-lg p-4 border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-900 dark:text-rose-100 mb-2">
          Darboux Sums and Integrability
        </h4>
        <p className="text-sm text-rose-800 dark:text-rose-200 mb-2">
          <strong>Upper sum U(f, P):</strong> Use supremum of f on each subinterval
          <br />
          <strong>Lower sum L(f, P):</strong> Use infimum of f on each subinterval
        </p>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          A function is <strong>Riemann integrable</strong> iff sup L(f, P) = inf U(f, P)
          (the upper and lower integrals agree). As the partition gets finer, U and L squeeze
          together toward the integral value.
        </p>
      </div>
    </div>
  );
}
