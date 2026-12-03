'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import {
  NonDifferentiableFunctionDef,
  NON_DIFFERENTIABLE_FUNCTIONS,
  sampleFunction,
  differenceQuotient,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo showing the relationship between differentiability and continuity
 */
export function DifferentiabilityContinuity() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<NonDifferentiableFunctionDef>(
    NON_DIFFERENTIABLE_FUNCTIONS[0]
  );
  const [h, setH] = useState(0.5);
  const [showLeftSecant, setShowLeftSecant] = useState(true);
  const [showRightSecant, setShowRightSecant] = useState(true);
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

  const point = selectedFunction.nonDiffPoint;

  // Sample the function
  const functionPoints = useMemo(() => {
    return sampleFunction(selectedFunction.fn, -2, 2, 400);
  }, [selectedFunction]);

  // Calculate left and right difference quotients
  const leftDiffQuotient = differenceQuotient(selectedFunction.fn, point, -h);
  const rightDiffQuotient = differenceQuotient(selectedFunction.fn, point, h);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 20);
    const minY = yValues.length > 0 ? Math.min(...yValues, -0.5) : -2;
    const maxY = yValues.length > 0 ? Math.max(...yValues, 2) : 3;
    const padding = (maxY - minY) * 0.15 || 1;

    return {
      xMin: -2,
      xMax: 2,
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

    // Highlight the problematic point
    const fa = selectedFunction.fn(point);
    const { px: pointX, py: pointY } = valueToPixel(point, fa, bounds, width, height);

    // Vertical dashed line at the point
    ctx.strokeStyle = colors.nMarker;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(pointX, pad.top);
    ctx.lineTo(pointX, height - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw secant lines from left and right
    if (showLeftSecant && isFinite(leftDiffQuotient)) {
      const fLeft = selectedFunction.fn(point - h);
      const { px: leftX, py: leftY } = valueToPixel(point - h, fLeft, bounds, width, height);

      // Left secant line (extended)
      const slope = leftDiffQuotient;
      const intercept = fa - slope * point;
      const y1 = slope * bounds.xMin + intercept;
      const y2 = slope * bounds.xMax + intercept;
      const { px: sx1, py: sy1 } = valueToPixel(bounds.xMin, y1, bounds, width, height);
      const { px: sx2, py: sy2 } = valueToPixel(bounds.xMax, y2, bounds, width, height);

      ctx.strokeStyle = '#3b82f6'; // blue
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Left sample point
      if (leftY > pad.top && leftY < height - pad.bottom) {
        ctx.beginPath();
        ctx.arc(leftX, leftY, 5, 0, 2 * Math.PI);
        ctx.fillStyle = '#3b82f6';
        ctx.fill();
      }
    }

    if (showRightSecant && isFinite(rightDiffQuotient)) {
      const fRight = selectedFunction.fn(point + h);
      const { px: rightX, py: rightY } = valueToPixel(point + h, fRight, bounds, width, height);

      // Right secant line (extended)
      const slope = rightDiffQuotient;
      const intercept = fa - slope * point;
      const y1 = slope * bounds.xMin + intercept;
      const y2 = slope * bounds.xMax + intercept;
      const { px: sx1, py: sy1 } = valueToPixel(bounds.xMin, y1, bounds, width, height);
      const { px: sx2, py: sy2 } = valueToPixel(bounds.xMax, y2, bounds, width, height);

      ctx.strokeStyle = colors.outsideEpsilon; // orange
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Right sample point
      if (rightY > pad.top && rightY < height - pad.bottom) {
        ctx.beginPath();
        ctx.arc(rightX, rightY, 5, 0, 2 * Math.PI);
        ctx.fillStyle = colors.outsideEpsilon;
        ctx.fill();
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

    // Draw the problematic point
    if (pointY > pad.top && pointY < height - pad.bottom && isFinite(fa)) {
      ctx.beginPath();
      ctx.arc(pointX, pointY, 10, 0, 2 * Math.PI);
      ctx.fillStyle = `${colors.nMarker}40`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pointX, pointY, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `x = ${point}`, pad.left + 10, pad.top + 38);

    if (showLeftSecant) {
      ctx.fillStyle = '#3b82f6';
      fillMathText(ctx, `Left slope: ${leftDiffQuotient.toFixed(4)}`, pad.left + 10, pad.top + 56);
    }
    if (showRightSecant) {
      ctx.fillStyle = colors.outsideEpsilon;
      fillMathText(ctx, `Right slope: ${rightDiffQuotient.toFixed(4)}`, pad.left + 10, pad.top + 74);
    }
  }, [selectedFunction, h, showLeftSecant, showRightSecant, functionPoints, point, leftDiffQuotient, rightDiffQuotient, isDarkMode, getBounds, valueToPixel]);

  const getReasonIcon = (reason: string) => {
    switch (reason) {
      case 'corner':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'cusp':
        return <AlertTriangle className="w-5 h-5 text-orange-500" />;
      case 'vertical_tangent':
        return <AlertTriangle className="w-5 h-5 text-purple-500" />;
      case 'discontinuous':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return null;
    }
  };

  const getReasonDescription = (reason: string) => {
    switch (reason) {
      case 'corner':
        return 'Left and right derivatives exist but are different';
      case 'cusp':
        return 'Both one-sided derivatives are infinite (opposite signs)';
      case 'vertical_tangent':
        return 'Both one-sided derivatives are infinite (same sign)';
      case 'discontinuous':
        return 'Function is not continuous, so cannot be differentiable';
      default:
        return '';
    }
  };

  // Check if derivatives match
  const derivativesMatch = Math.abs(leftDiffQuotient - rightDiffQuotient) < 0.01;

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
              {NON_DIFFERENTIABLE_FUNCTIONS.map((fn) => (
                <button
                  key={fn.id}
                  onClick={() => setSelectedFunction(fn)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left flex items-center gap-2 ${
                    selectedFunction.id === fn.id
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-950 text-purple-900 dark:text-purple-100'
                      : 'border-border text-foreground/80 hover:border-purple-300'
                  }`}
                >
                  {getReasonIcon(fn.reason)}
                  <div>
                    <span className="font-mono"><MathText>{fn.name}</MathText></span>
                    <span className="text-xs text-gray-500 ml-2">({fn.reason.replace('_', ' ')})</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Controls and analysis */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              h = <MathText>{h.toFixed(3)}</MathText> (distance from point)
            </label>
            <RangeInput
              min={0.01}
              max={1}
              step={0.01}
              value={h}
              onChange={(e) => setH(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showLeftSecant}
                onChange={(e) => setShowLeftSecant(e.target.checked)}
                className="rounded text-blue-500 focus:ring-blue-500"
              />
              <span className="text-sm text-foreground/80">
                Show left secant (from x - h)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showRightSecant}
                onChange={(e) => setShowRightSecant(e.target.checked)}
                className="rounded text-orange-500 focus:ring-orange-500"
              />
              <span className="text-sm text-foreground/80">
                Show right secant (from x + h)
              </span>
            </label>
          </div>

          {/* Analysis */}
          <div className="bg-muted/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2">
              {getReasonIcon(selectedFunction.reason)}
              <span className="font-medium text-foreground capitalize">
                <MathText>{selectedFunction.reason.replace('_', ' ')}</MathText>
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              <MathText>{getReasonDescription(selectedFunction.reason)}</MathText>
            </p>

            {selectedFunction.leftDerivative !== undefined && (
              <p className="text-xs text-gray-500">
                Left derivative: {selectedFunction.leftDerivative}, Right: {selectedFunction.rightDerivative}
              </p>
            )}
          </div>

          {/* Convergence check */}
          <div
            className={`rounded-lg p-3 ${
              derivativesMatch
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {derivativesMatch ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <XCircle className="w-5 h-5 text-red-500" />
              )}
              <span
                className={`text-sm font-medium ${
                  derivativesMatch ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
                }`}
              >
                {derivativesMatch
                  ? 'One-sided limits match (try smaller h)'
                  : 'One-sided limits differ!'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-blue-500" style={{ borderStyle: 'dashed', borderWidth: '1px 0' }}></div>
          <span className="text-foreground/80">Left secant</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-orange-500" style={{ borderStyle: 'dashed', borderWidth: '1px 0' }}></div>
          <span className="text-foreground/80">Right secant</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-red-500"></div>
          <span className="text-foreground/80">Non-differentiable point</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-purple-50 dark:bg-purple-950 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
        <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
          Differentiability ⟹ Continuity (but not vice versa!)
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-200 mb-2">
          If a function is differentiable at a point, it must be continuous there.
          However, continuity does NOT guarantee differentiability.
        </p>
        <div className="text-sm text-purple-700 dark:text-purple-300 space-y-1">
          <p>• <strong>Corner:</strong> |x| is continuous but not differentiable at 0</p>
          <p>• <strong>Cusp:</strong> x<sup>2/3</sup> is continuous but has infinite one-sided derivatives</p>
          <p>• <strong>Vertical tangent:</strong> ∛x is continuous but f&apos;(0) = ∞</p>
          <p>• <strong>Discontinuity:</strong> If not continuous, cannot be differentiable</p>
        </div>
      </div>
    </div>
  );
}
