'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import {
  FunctionDefinition,
  CONTINUOUS_FUNCTIONS,
  sampleFunction,
  findExtrema,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

// Functions good for EVT demonstration
const EVT_FUNCTIONS: FunctionDefinition[] = [
  CONTINUOUS_FUNCTIONS.find((f) => f.id === 'quadratic')!,
  CONTINUOUS_FUNCTIONS.find((f) => f.id === 'sine')!,
  CONTINUOUS_FUNCTIONS.find((f) => f.id === 'cubic')!,
  CONTINUOUS_FUNCTIONS.find((f) => f.id === 'cosine')!,
  {
    id: 'quartic',
    name: 'x⁴ - 2x² + 1',
    formula: 'f(x) = x^4 - 2x^2 + 1',
    fn: (x: number) => x * x * x * x - 2 * x * x + 1,
    description: 'Quartic with multiple extrema',
  },
  {
    id: 'sincos',
    name: 'sin(x)cos(2x)',
    formula: 'f(x) = \\sin(x)\\cos(2x)',
    fn: (x: number) => Math.sin(x) * Math.cos(2 * x),
    description: 'Oscillating function with multiple local extrema',
  },
];

/**
 * Interactive demonstration of the Extreme Value Theorem
 */
export function ExtremeValueTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<FunctionDefinition>(EVT_FUNCTIONS[0]);
  const [intervalA, setIntervalA] = useState(-2);
  const [intervalB, setIntervalB] = useState(2);
  const [showMinimum, setShowMinimum] = useState(true);
  const [showMaximum, setShowMaximum] = useState(true);
  const [showHorizontalLines, setShowHorizontalLines] = useState(true);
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
    return sampleFunction(selectedFunction.fn, intervalA - 0.5, intervalB + 0.5, 400);
  }, [selectedFunction, intervalA, intervalB]);

  // Find extrema
  const extrema = useMemo(() => {
    return findExtrema(selectedFunction.fn, intervalA, intervalB, 500);
  }, [selectedFunction, intervalA, intervalB]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 50);
    const minY = yValues.length > 0 ? Math.min(...yValues) : -2;
    const maxY = yValues.length > 0 ? Math.max(...yValues) : 2;
    const padding = (maxY - minY) * 0.15 || 1;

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
    const yStep = Math.max(0.5, Math.ceil((bounds.yMax - bounds.yMin) / 10));
    for (let y = Math.ceil(bounds.yMin / yStep) * yStep; y <= bounds.yMax; y += yStep) {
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

    // Draw interval [a, b] highlighted
    const { px: leftX } = valueToPixel(intervalA, 0, bounds, width, height);
    const { px: rightX } = valueToPixel(intervalB, 0, bounds, width, height);

    ctx.fillStyle = `${colors.primary}15`;
    ctx.fillRect(leftX, pad.top, rightX - leftX, height - pad.top - pad.bottom);

    // Interval boundary lines
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(leftX, pad.top);
    ctx.lineTo(leftX, height - pad.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rightX, pad.top);
    ctx.lineTo(rightX, height - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw horizontal lines at extrema
    if (showHorizontalLines) {
      ctx.setLineDash([8, 4]);
      ctx.lineWidth = 1.5;

      // Maximum line
      if (showMaximum) {
        const { py: maxY } = valueToPixel(0, extrema.max.y, bounds, width, height);
        ctx.strokeStyle = colors.outsideEpsilon;
        ctx.beginPath();
        ctx.moveTo(pad.left, maxY);
        ctx.lineTo(width - pad.right, maxY);
        ctx.stroke();
      }

      // Minimum line
      if (showMinimum) {
        const { py: minY } = valueToPixel(0, extrema.min.y, bounds, width, height);
        ctx.strokeStyle = colors.withinEpsilon;
        ctx.beginPath();
        ctx.moveTo(pad.left, minY);
        ctx.lineTo(width - pad.right, minY);
        ctx.stroke();
      }

      ctx.setLineDash([]);
    }

    // Draw the function
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;

    for (const pt of functionPoints) {
      if (pt.x < bounds.xMin || pt.x > bounds.xMax) continue;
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

    // Draw interval endpoints on the function
    const fa = selectedFunction.fn(intervalA);
    const fb = selectedFunction.fn(intervalB);

    const { px: pxA, py: pyA } = valueToPixel(intervalA, fa, bounds, width, height);
    const { px: pxB, py: pyB } = valueToPixel(intervalB, fb, bounds, width, height);

    ctx.fillStyle = colors.primary;
    if (pyA > pad.top && pyA < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxA, pyA, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (pyB > pad.top && pyB < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxB, pyB, 5, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Draw maximum point
    if (showMaximum) {
      const { px: maxPx, py: maxPy } = valueToPixel(extrema.max.x, extrema.max.y, bounds, width, height);
      if (maxPy > pad.top && maxPy < height - pad.bottom) {
        // Outer glow
        ctx.beginPath();
        ctx.arc(maxPx, maxPy, 12, 0, 2 * Math.PI);
        ctx.fillStyle = `${colors.outsideEpsilon}40`;
        ctx.fill();

        // Inner circle
        ctx.beginPath();
        ctx.arc(maxPx, maxPy, 8, 0, 2 * Math.PI);
        ctx.fillStyle = colors.outsideEpsilon;
        ctx.fill();
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.fillStyle = colors.outsideEpsilon;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MAX', maxPx, maxPy - 18);
      }
    }

    // Draw minimum point
    if (showMinimum) {
      const { px: minPx, py: minPy } = valueToPixel(extrema.min.x, extrema.min.y, bounds, width, height);
      if (minPy > pad.top && minPy < height - pad.bottom) {
        // Outer glow
        ctx.beginPath();
        ctx.arc(minPx, minPy, 12, 0, 2 * Math.PI);
        ctx.fillStyle = `${colors.withinEpsilon}40`;
        ctx.fill();

        // Inner circle
        ctx.beginPath();
        ctx.arc(minPx, minPy, 8, 0, 2 * Math.PI);
        ctx.fillStyle = colors.withinEpsilon;
        ctx.fill();
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.fillStyle = colors.withinEpsilon;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MIN', minPx, minPy + 25);
      }
    }

    // Info labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `Interval: [${intervalA.toFixed(1)}, ${intervalB.toFixed(1)}]`, pad.left + 10, pad.top + 38);
  }, [selectedFunction, intervalA, intervalB, showMinimum, showMaximum, showHorizontalLines, functionPoints, extrema, isDarkMode, getBounds, valueToPixel]);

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
            <div className="grid grid-cols-2 gap-2">
              {EVT_FUNCTIONS.map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => setSelectedFunction(fn)}
                  tone="cyan"
                  size="default"
                  key={fn.id}
                  className="text-left"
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
                  min={-4}
                  max={1}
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
                  max={5}
                  step={0.1}
                  value={intervalB}
                  onChange={(e) => setIntervalB(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Display options and results */}
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showMaximum}
                onChange={(e) => setShowMaximum(e.target.checked)}
                className="rounded text-orange-500 focus:ring-orange-500"
              />
              <ArrowUpCircle className="w-4 h-4 text-orange-500" />
              <span className="text-sm text-foreground/80">Show Maximum</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showMinimum}
                onChange={(e) => setShowMinimum(e.target.checked)}
                className="rounded text-green-500 focus:ring-green-500"
              />
              <ArrowDownCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-foreground/80">Show Minimum</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showHorizontalLines}
                onChange={(e) => setShowHorizontalLines(e.target.checked)}
                className="rounded text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-foreground/80">Show horizontal lines</span>
            </label>
          </div>

          {/* Extrema values */}
          <div className="bg-muted/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2">
              <ArrowUpCircle className="w-5 h-5 text-orange-500" />
              <div className="text-sm">
                <span className="text-muted-foreground">Maximum: </span>
                <span className="font-mono text-orange-600 dark:text-orange-400">
                  f(<MathText>{extrema.max.x.toFixed(3)}</MathText>) = <MathText>{extrema.max.y.toFixed(4)}</MathText>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ArrowDownCircle className="w-5 h-5 text-green-500" />
              <div className="text-sm">
                <span className="text-muted-foreground">Minimum: </span>
                <span className="font-mono text-green-600 dark:text-green-400">
                  f(<MathText>{extrema.min.x.toFixed(3)}</MathText>) = <MathText>{extrema.min.y.toFixed(4)}</MathText>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-cyan-50 dark:bg-cyan-950 rounded-lg p-4 border border-cyan-200 dark:border-cyan-800">
        <h4 className="font-semibold text-cyan-900 dark:text-cyan-100 mb-2">
          Extreme Value Theorem (EVT)
        </h4>
        <p className="text-sm text-cyan-800 dark:text-cyan-200 mb-2">
          If f is continuous on a closed bounded interval [a, b], then f <strong>attains</strong> both
          a maximum and minimum value on that interval.
        </p>
        <p className="text-sm text-cyan-700 dark:text-cyan-300">
          That is, there exist points c, d ∈ [a, b] such that:
        </p>
        <p className="text-sm font-mono text-cyan-700 dark:text-cyan-300 bg-card p-2 rounded mt-2">
          f(c) ≤ f(x) ≤ f(d) for all x ∈ [a, b]
        </p>
        <p className="text-sm text-cyan-600 dark:text-cyan-400 mt-2">
          Key insight: The function must be continuous on a <em>closed</em> and <em>bounded</em> interval.
          Open intervals or discontinuous functions may fail to attain extrema.
        </p>
      </div>
    </div>
  );
}
