'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Target, Info } from 'lucide-react';
import {
  FunctionDefinition,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

// Functions suitable for Rolle's theorem (f(a) = f(b))
interface RolleFunctionDef extends FunctionDefinition {
  derivative: (x: number) => number;
  defaultInterval: [number, number]; // Where f(a) = f(b)
}

const ROLLE_FUNCTIONS: RolleFunctionDef[] = [
  {
    id: 'parabola',
    name: 'x² - x',
    formula: 'f(x) = x^2 - x',
    fn: (x: number) => x * x - x,
    derivative: (x: number) => 2 * x - 1,
    defaultInterval: [0, 1], // f(0) = f(1) = 0
    description: 'Parabola with roots at 0 and 1',
  },
  {
    id: 'sine_period',
    name: 'sin(πx)',
    formula: 'f(x) = \\sin(\\pi x)',
    fn: (x: number) => Math.sin(Math.PI * x),
    derivative: (x: number) => Math.PI * Math.cos(Math.PI * x),
    defaultInterval: [0, 1], // f(0) = f(1) = 0
    description: 'Half period of sine',
  },
  {
    id: 'cubic_sym',
    name: 'x³ - x',
    formula: 'f(x) = x^3 - x',
    fn: (x: number) => x * x * x - x,
    derivative: (x: number) => 3 * x * x - 1,
    defaultInterval: [-1, 1], // f(-1) = f(1) = 0
    description: 'Symmetric cubic',
  },
  {
    id: 'cosine_sym',
    name: 'cos(x)',
    formula: 'f(x) = \\cos(x)',
    fn: (x: number) => Math.cos(x),
    derivative: (x: number) => -Math.sin(x),
    defaultInterval: [-Math.PI / 2, Math.PI / 2], // f(-π/2) = f(π/2) = 0
    description: 'Cosine on symmetric interval',
  },
  {
    id: 'quartic',
    name: 'x⁴ - 2x²',
    formula: 'f(x) = x^4 - 2x^2',
    fn: (x: number) => x * x * x * x - 2 * x * x,
    derivative: (x: number) => 4 * x * x * x - 4 * x,
    defaultInterval: [-Math.sqrt(2), Math.sqrt(2)], // Multiple roots of derivative
    description: 'Quartic with multiple critical points',
  },
];

/**
 * Interactive visualization of Rolle's Theorem (special case of MVT)
 */
export function RollesTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<RolleFunctionDef>(ROLLE_FUNCTIONS[0]);
  const [intervalA, setIntervalA] = useState(selectedFunction.defaultInterval[0]);
  const [intervalB, setIntervalB] = useState(selectedFunction.defaultInterval[1]);
  const [showCriticalPoints, setShowCriticalPoints] = useState(true);
  const [showHorizontalTangent, setShowHorizontalTangent] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Update interval when function changes
  useEffect(() => {
    setIntervalA(selectedFunction.defaultInterval[0]);
    setIntervalB(selectedFunction.defaultInterval[1]);
  }, [selectedFunction]);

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
    const xMin = Math.min(intervalA, intervalB) - 0.5;
    const xMax = Math.max(intervalA, intervalB) + 0.5;
    return sampleFunction(selectedFunction.fn, xMin, xMax, 300);
  }, [selectedFunction, intervalA, intervalB]);

  // Find all critical points where f'(c) = 0
  const criticalPoints = useMemo(() => {
    const points: number[] = [];
    const samples = 500;
    const a = Math.min(intervalA, intervalB);
    const b = Math.max(intervalA, intervalB);

    for (let i = 1; i < samples; i++) {
      const x0 = a + ((i - 1) / samples) * (b - a);
      const x1 = a + (i / samples) * (b - a);
      const d0 = selectedFunction.derivative(x0);
      const d1 = selectedFunction.derivative(x1);

      // Sign change in derivative
      if (d0 * d1 < 0) {
        // Bisect to find root
        let lo = x0;
        let hi = x1;
        for (let j = 0; j < 20; j++) {
          const mid = (lo + hi) / 2;
          const dMid = selectedFunction.derivative(mid);
          if (Math.abs(dMid) < 0.0001) {
            points.push(mid);
            break;
          }
          if (d0 * dMid < 0) {
            hi = mid;
          } else {
            lo = mid;
          }
        }
        if (points.length === 0 || Math.abs(points[points.length - 1] - (lo + hi) / 2) > 0.01) {
          points.push((lo + hi) / 2);
        }
      }
    }

    return points.filter((c, i, arr) =>
      i === 0 || Math.abs(c - arr[i - 1]) > 0.01
    );
  }, [selectedFunction, intervalA, intervalB]);

  // Check if Rolle's applies (f(a) = f(b))
  const fa = selectedFunction.fn(intervalA);
  const fb = selectedFunction.fn(intervalB);
  const rolleApplies = Math.abs(fa - fb) < 0.01;

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const xMin = Math.min(intervalA, intervalB) - 0.5;
    const xMax = Math.max(intervalA, intervalB) + 0.5;

    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 50);
    const minY = yValues.length > 0 ? Math.min(...yValues) : -2;
    const maxY = yValues.length > 0 ? Math.max(...yValues) : 2;
    const padding = (maxY - minY) * 0.2 || 1;

    return {
      xMin,
      xMax,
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

    // Draw interval band
    const { px: leftX } = valueToPixel(intervalA, 0, bounds, width, height);
    const { px: rightX } = valueToPixel(intervalB, 0, bounds, width, height);
    ctx.fillStyle = `${colors.primary}15`;
    ctx.fillRect(
      Math.min(leftX, rightX),
      pad.top,
      Math.abs(rightX - leftX),
      height - pad.top - pad.bottom
    );

    // Draw horizontal line at y = f(a) = f(b)
    if (rolleApplies) {
      const { py: faY } = valueToPixel(0, fa, bounds, width, height);
      if (faY > pad.top && faY < height - pad.bottom) {
        ctx.strokeStyle = colors.nMarker;
        ctx.lineWidth = 1;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(pad.left, faY);
        ctx.lineTo(width - pad.right, faY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = colors.nMarker;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        fillMathText(ctx, `y = ${fa.toFixed(2)}`, width - pad.right - 5, faY - 5);
      }
    }

    // Draw horizontal tangent lines at critical points
    if (showHorizontalTangent && rolleApplies) {
      for (const c of criticalPoints) {
        const fc = selectedFunction.fn(c);
        const { py: fcY } = valueToPixel(0, fc, bounds, width, height);
        const { px: cX } = valueToPixel(c, fc, bounds, width, height);

        if (fcY > pad.top && fcY < height - pad.bottom) {
          // Horizontal tangent line
          ctx.strokeStyle = colors.withinEpsilon;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cX - 60, fcY);
          ctx.lineTo(cX + 60, fcY);
          ctx.stroke();
        }
      }
    }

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

    // Draw endpoints
    const { px: pxA, py: pyA } = valueToPixel(intervalA, fa, bounds, width, height);
    const { px: pxB, py: pyB } = valueToPixel(intervalB, fb, bounds, width, height);

    if (pyA > pad.top && pyA < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxA, pyA, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }
    if (pyB > pad.top && pyB < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxB, pyB, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Draw critical points
    if (showCriticalPoints && rolleApplies) {
      for (let i = 0; i < criticalPoints.length; i++) {
        const c = criticalPoints[i];
        const fc = selectedFunction.fn(c);
        const { px: pxC, py: pyC } = valueToPixel(c, fc, bounds, width, height);

        if (pyC > pad.top && pyC < height - pad.bottom) {
          // Glow
          ctx.beginPath();
          ctx.arc(pxC, pyC, 12, 0, 2 * Math.PI);
          ctx.fillStyle = `${colors.withinEpsilon}40`;
          ctx.fill();

          // Point
          ctx.beginPath();
          ctx.arc(pxC, pyC, 8, 0, 2 * Math.PI);
          ctx.fillStyle = colors.withinEpsilon;
          ctx.fill();
          ctx.strokeStyle = colors.text;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Label
          ctx.fillStyle = colors.withinEpsilon;
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          fillMathText(ctx, `c${criticalPoints.length > 1 ? i + 1 : ''}`, pxC, pyC - 18);
        }
      }
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `f(a) = ${fa.toFixed(4)}`, pad.left + 10, pad.top + 38);
    fillMathText(ctx, `f(b) = ${fb.toFixed(4)}`, pad.left + 10, pad.top + 56);

    if (rolleApplies && criticalPoints.length > 0) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `f'(c) = 0 at ${criticalPoints.length} point(s)`, pad.left + 10, pad.top + 74);
    }
  }, [selectedFunction, intervalA, intervalB, showCriticalPoints, showHorizontalTangent, functionPoints, criticalPoints, rolleApplies, fa, fb, isDarkMode, getBounds, valueToPixel]);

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
              {ROLLE_FUNCTIONS.map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => setSelectedFunction(fn)}
                  tone="purple"
                  size="default"
                  key={fn.id}
                  className="w-full text-left"
                >
                  <span className="font-mono"><MathText>{fn.name}</MathText></span>
                  <span className="text-xs text-gray-500 ml-2">({fn.description})</span>
                </ToggleButton>
              ))}
            </div>
          </div>
        </div>

        {/* Controls and status */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Interval [a, b]: [<MathText>{intervalA.toFixed(2)}</MathText>, <MathText>{intervalB.toFixed(2)}</MathText>]
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-muted-foreground">a:</span>
                <RangeInput
                  min={-3}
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
                  max={4}
                  step={0.1}
                  value={intervalB}
                  onChange={(e) => setIntervalB(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showCriticalPoints}
                onChange={(e) => setShowCriticalPoints(e.target.checked)}
                className="rounded text-green-500 focus:ring-green-500"
              />
              <span className="text-sm text-foreground/80">Show critical points (f&apos;(c) = 0)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showHorizontalTangent}
                onChange={(e) => setShowHorizontalTangent(e.target.checked)}
                className="rounded text-green-500 focus:ring-green-500"
              />
              <span className="text-sm text-foreground/80">Show horizontal tangent lines</span>
            </label>
          </div>

          {/* Status */}
          <div
            className={`rounded-lg p-3 ${
              rolleApplies
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                : 'bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800'
            }`}
          >
            <div className="flex items-start gap-2">
              {rolleApplies ? (
                <Target className="w-5 h-5 text-green-500 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-orange-500 mt-0.5" />
              )}
              <div>
                <p
                  className={`text-sm font-medium ${
                    rolleApplies ? 'text-green-700 dark:text-green-300' : 'text-orange-700 dark:text-orange-300'
                  }`}
                >
                  {rolleApplies ? "Rolle's Theorem applies!" : 'f(a) ≠ f(b) - Adjust interval'}
                </p>
                {rolleApplies && criticalPoints.length > 0 && (
                  <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                    Found {criticalPoints.length} point(s) with f&apos;(c) = 0
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-purple-50 dark:bg-purple-950 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
        <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
          Rolle&apos;s Theorem
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-200 mb-2">
          If f is continuous on [a, b], differentiable on (a, b), and <strong>f(a) = f(b)</strong>,
          then there exists c ∈ (a, b) such that:
        </p>
        <p className="text-sm font-mono text-purple-700 dark:text-purple-300 bg-card p-2 rounded">
          f&apos;(c) = 0
        </p>
        <p className="text-sm text-purple-700 dark:text-purple-300 mt-2">
          This is a special case of MVT: when the secant slope is 0 (horizontal), the tangent must
          also be horizontal somewhere in between.
        </p>
      </div>
    </div>
  );
}
