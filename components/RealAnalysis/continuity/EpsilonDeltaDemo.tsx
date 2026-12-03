'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Search } from 'lucide-react';
import {
  FunctionDefinition,
  CONTINUOUS_FUNCTIONS,
  sampleFunction,
  findDelta,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive visualization of the epsilon-delta definition of continuity
 */
export function EpsilonDeltaDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedFunction, setSelectedFunction] = useState<FunctionDefinition>(CONTINUOUS_FUNCTIONS[1]); // x²
  const [point, setPoint] = useState(1);
  const [epsilon, setEpsilon] = useState(0.5);
  const [delta, setDelta] = useState(0.3);
  const [autoFindDelta, setAutoFindDelta] = useState(true);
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

  // Auto-find delta when epsilon changes
  useEffect(() => {
    if (autoFindDelta) {
      const newDelta = findDelta(selectedFunction.fn, point, epsilon, 2, 200);
      setDelta(Math.max(0.01, newDelta * 0.9)); // Slightly smaller for visual clarity
    }
  }, [epsilon, point, selectedFunction, autoFindDelta]);

  // Calculate f(point)
  const fOfPoint = selectedFunction.fn(point);

  // Sample the function
  const functionPoints = useMemo(() => {
    return sampleFunction(selectedFunction.fn, -3, 3, 300);
  }, [selectedFunction]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => Math.abs(y) < 20);
    const minY = Math.min(...yValues, fOfPoint - epsilon - 0.5);
    const maxY = Math.max(...yValues, fOfPoint + epsilon + 0.5);

    return {
      xMin: -3,
      xMax: 3,
      yMin: Math.max(minY, -10),
      yMax: Math.min(maxY, 10),
    };
  }, [functionPoints, fOfPoint, epsilon]);

  // Coordinate transforms
  const valueToPixel = useCallback(
    (x: number, y: number, bounds: PlotBounds, width: number, height: number) => {
      const padding = { left: 50, right: 20, top: 20, bottom: 40 };
      const plotWidth = width - padding.left - padding.right;
      const plotHeight = height - padding.top - padding.bottom;

      const px = padding.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotWidth;
      const py = padding.top + ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * plotHeight;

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
    const padding = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear canvas
    clearCanvas(ctx, { width, height }, colors.background);

    // Draw grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;

    // Vertical grid lines
    for (let x = Math.ceil(bounds.xMin); x <= bounds.xMax; x++) {
      const { px } = valueToPixel(x, 0, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(px, padding.top);
      ctx.lineTo(px, height - padding.bottom);
      ctx.stroke();
    }

    // Horizontal grid lines
    const yStep = Math.ceil((bounds.yMax - bounds.yMin) / 10);
    for (let y = Math.ceil(bounds.yMin); y <= bounds.yMax; y += Math.max(1, yStep)) {
      const { py } = valueToPixel(0, y, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(padding.left, py);
      ctx.lineTo(width - padding.right, py);
      ctx.stroke();
    }

    // Draw axes
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;

    // X-axis
    const { py: xAxisY } = valueToPixel(0, 0, bounds, width, height);
    const clampedXAxisY = Math.max(padding.top, Math.min(height - padding.bottom, xAxisY));
    ctx.beginPath();
    ctx.moveTo(padding.left, clampedXAxisY);
    ctx.lineTo(width - padding.right, clampedXAxisY);
    ctx.stroke();

    // Y-axis
    const { px: yAxisX } = valueToPixel(0, 0, bounds, width, height);
    const clampedYAxisX = Math.max(padding.left, Math.min(width - padding.right, yAxisX));
    ctx.beginPath();
    ctx.moveTo(clampedYAxisX, padding.top);
    ctx.lineTo(clampedYAxisX, height - padding.bottom);
    ctx.stroke();

    // Draw epsilon band (horizontal)
    const { py: epsilonTop } = valueToPixel(0, fOfPoint + epsilon, bounds, width, height);
    const { py: epsilonBottom } = valueToPixel(0, fOfPoint - epsilon, bounds, width, height);

    ctx.fillStyle = colors.epsilonBand;
    ctx.fillRect(
      padding.left,
      Math.max(padding.top, epsilonTop),
      width - padding.left - padding.right,
      Math.min(height - padding.bottom, epsilonBottom) - Math.max(padding.top, epsilonTop)
    );

    // Epsilon boundary lines
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);

    if (epsilonTop >= padding.top) {
      ctx.beginPath();
      ctx.moveTo(padding.left, epsilonTop);
      ctx.lineTo(width - padding.right, epsilonTop);
      ctx.stroke();
    }

    if (epsilonBottom <= height - padding.bottom) {
      ctx.beginPath();
      ctx.moveTo(padding.left, epsilonBottom);
      ctx.lineTo(width - padding.right, epsilonBottom);
      ctx.stroke();
    }

    ctx.setLineDash([]);

    // Draw delta interval (vertical band)
    const { px: deltaLeft } = valueToPixel(point - delta, 0, bounds, width, height);
    const { px: deltaRight } = valueToPixel(point + delta, 0, bounds, width, height);

    ctx.fillStyle = `${colors.nMarker}20`;
    ctx.fillRect(
      Math.max(padding.left, deltaLeft),
      padding.top,
      Math.min(width - padding.right, deltaRight) - Math.max(padding.left, deltaLeft),
      height - padding.top - padding.bottom
    );

    // Delta boundary lines
    ctx.strokeStyle = colors.nMarker;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);

    if (deltaLeft >= padding.left) {
      ctx.beginPath();
      ctx.moveTo(deltaLeft, padding.top);
      ctx.lineTo(deltaLeft, height - padding.bottom);
      ctx.stroke();
    }

    if (deltaRight <= width - padding.right) {
      ctx.beginPath();
      ctx.moveTo(deltaRight, padding.top);
      ctx.lineTo(deltaRight, height - padding.bottom);
      ctx.stroke();
    }

    ctx.setLineDash([]);

    // Draw the function curve
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    let started = false;
    for (const pt of functionPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);

      if (py >= padding.top && py <= height - padding.bottom) {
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

    // Draw the point (a, f(a))
    const { px: pointX, py: pointY } = valueToPixel(point, fOfPoint, bounds, width, height);

    ctx.beginPath();
    ctx.arc(pointX, pointY, 8, 0, 2 * Math.PI);
    ctx.fillStyle = colors.withinEpsilon;
    ctx.fill();
    ctx.strokeStyle = colors.text;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw f(a) line (horizontal dashed)
    ctx.strokeStyle = colors.withinEpsilon;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(padding.left, pointY);
    ctx.lineTo(pointX, pointY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';

    fillMathText(ctx, `a = ${point.toFixed(2)}`, padding.left + 10, padding.top + 20);
    fillMathText(ctx, `f(a) = ${fOfPoint.toFixed(3)}`, padding.left + 10, padding.top + 38);
    fillMathText(ctx, `ε = ${epsilon.toFixed(3)}`, padding.left + 10, padding.top + 56);

    ctx.fillStyle = colors.nMarker;
    fillMathText(ctx, `δ = ${delta.toFixed(3)}`, padding.left + 10, padding.top + 74);

    // Axis labels
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.fillText('x', width - 15, clampedXAxisY + 4);
    ctx.fillText('y', clampedYAxisX, padding.top - 5);
  }, [selectedFunction, point, epsilon, delta, fOfPoint, functionPoints, isDarkMode, getBounds, valueToPixel]);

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
        {/* Left: Function and point */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CONTINUOUS_FUNCTIONS.slice(0, 8).map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => setSelectedFunction(fn)}
                  tone="cyan"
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
              Point a: <MathText>{point.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={-2}
              max={2}
              step={0.1}
              value={point}
              onChange={(e) => setPoint(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Right: Epsilon and delta controls */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Epsilon (ε): <MathText>{epsilon.toFixed(3)}</MathText>
            </label>
            <RangeInput
              min={0.05}
              max={2}
              step={0.05}
              value={epsilon}
              onChange={(e) => setEpsilon(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-foreground/80">
                Delta (δ): <MathText>{delta.toFixed(3)}</MathText>
              </label>
              <ActionButton
                primary
                tone="cyan"
                onClick={() => {
                  const newDelta = findDelta(selectedFunction.fn, point, epsilon, 2, 200);
                  setDelta(Math.max(0.01, newDelta * 0.9));
                }}
                className="gap-1"
              >
                <Search className="w-3 h-3" />
                Find δ
              </ActionButton>
            </div>
            <RangeInput
              min={0.01}
              max={2}
              step={0.01}
              value={delta}
              onChange={(e) => {
                setAutoFindDelta(false);
                setDelta(parseFloat(e.target.value));
              }}
              className="w-full"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoFindDelta}
              onChange={(e) => setAutoFindDelta(e.target.checked)}
              className="rounded text-cyan-500 focus:ring-cyan-500"
            />
            <span className="text-sm text-foreground/80">
              Auto-find δ when ε changes
            </span>
          </label>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-emerald-200 dark:bg-emerald-800 border border-emerald-400"></div>
          <span className="text-foreground/80">ε-band (target range for f(x))</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-200 dark:bg-red-900 border border-red-400"></div>
          <span className="text-foreground/80">δ-interval (input range)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-gray-800"></div>
          <span className="text-foreground/80">Point (a, f(a))</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-cyan-50 dark:bg-cyan-950 rounded-lg p-4 border border-cyan-200 dark:border-cyan-800">
        <h4 className="font-semibold text-cyan-900 dark:text-cyan-100 mb-2">
          The ε-δ Definition
        </h4>
        <p className="text-sm text-cyan-800 dark:text-cyan-200 mb-2">
          f is continuous at a if: for every <strong className="text-cyan-600">ε {'>'} 0</strong>,
          there exists <strong className="text-red-600">δ {'>'} 0</strong> such that
        </p>
        <p className="text-sm font-mono text-cyan-700 dark:text-cyan-300 bg-card p-2 rounded">
          |x - a| {'<'} δ ⟹ |f(x) - f(a)| {'<'} ε
        </p>
        <p className="text-sm text-cyan-700 dark:text-cyan-300 mt-2">
          If the curve stays within the green ε-band whenever x is in the red δ-interval,
          then δ works for this ε.
        </p>
      </div>
    </div>
  );
}
