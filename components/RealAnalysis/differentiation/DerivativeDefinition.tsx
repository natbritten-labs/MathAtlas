'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import {
  DifferentiableFunctionDef,
  DIFFERENTIABLE_FUNCTIONS,
  sampleFunction,
  differenceQuotient,
  secantLine,
  tangentLine,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive visualization of the derivative as a limit of secant lines
 */
export function DerivativeDefinition() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastFrameTime = useRef<number>(0);

  const [selectedFunction, setSelectedFunction] = useState<DifferentiableFunctionDef>(
    DIFFERENTIABLE_FUNCTIONS[0]
  );
  const [point, setPoint] = useState(1);
  const [h, setH] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showTangent, setShowTangent] = useState(true);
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
    return sampleFunction(selectedFunction.fn, -3, 3, 300);
  }, [selectedFunction]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 20);
    const minY = yValues.length > 0 ? Math.min(...yValues) : -5;
    const maxY = yValues.length > 0 ? Math.max(...yValues) : 5;
    const padding = (maxY - minY) * 0.15 || 1;

    return {
      xMin: -3,
      xMax: 3,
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

  // Compute current values
  const fa = selectedFunction.fn(point);
  const derivativeAtPoint = selectedFunction.derivative(point);
  const secant = secantLine(selectedFunction.fn, point, point + h);
  const tangent = tangentLine(selectedFunction.fn, selectedFunction.derivative, point);
  const diffQuotient = differenceQuotient(selectedFunction.fn, point, h);

  // Animation loop
  useEffect(() => {
    if (!isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const animate = (timestamp: number) => {
      if (timestamp - lastFrameTime.current >= 50) {
        lastFrameTime.current = timestamp;

        setH((prevH) => {
          if (Math.abs(prevH) < 0.02) {
            setIsAnimating(false);
            return 0.01;
          }
          return prevH * 0.95;
        });
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating]);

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

    // Draw tangent line (the limit) if enabled
    if (showTangent) {
      ctx.strokeStyle = colors.withinEpsilon;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);

      const tangentY1 = tangent.slope * bounds.xMin + tangent.intercept;
      const tangentY2 = tangent.slope * bounds.xMax + tangent.intercept;
      const { px: tx1, py: ty1 } = valueToPixel(bounds.xMin, tangentY1, bounds, width, height);
      const { px: tx2, py: ty2 } = valueToPixel(bounds.xMax, tangentY2, bounds, width, height);

      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw secant line
    ctx.strokeStyle = colors.outsideEpsilon;
    ctx.lineWidth = 2;

    const secantY1 = secant.slope * bounds.xMin + secant.intercept;
    const secantY2 = secant.slope * bounds.xMax + secant.intercept;
    const { px: sx1, py: sy1 } = valueToPixel(bounds.xMin, secantY1, bounds, width, height);
    const { px: sx2, py: sy2 } = valueToPixel(bounds.xMax, secantY2, bounds, width, height);

    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();

    // Draw point (a, f(a))
    const { px: pointX, py: pointY } = valueToPixel(point, fa, bounds, width, height);
    if (pointY > pad.top && pointY < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pointX, pointY, 8, 0, 2 * Math.PI);
      ctx.fillStyle = colors.primary;
      ctx.fill();
      ctx.strokeStyle = colors.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw point (a+h, f(a+h))
    const fah = selectedFunction.fn(point + h);
    const { px: pointX2, py: pointY2 } = valueToPixel(point + h, fah, bounds, width, height);
    if (pointY2 > pad.top && pointY2 < height - pad.bottom && Math.abs(h) > 0.01) {
      ctx.beginPath();
      ctx.arc(pointX2, pointY2, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.outsideEpsilon;
      ctx.fill();
    }

    // Draw h bracket on x-axis
    if (Math.abs(h) > 0.05) {
      ctx.strokeStyle = colors.nMarker;
      ctx.lineWidth = 2;
      const bracketY = clampedXAxisY + 15;
      const { px: hStart } = valueToPixel(point, 0, bounds, width, height);
      const { px: hEnd } = valueToPixel(point + h, 0, bounds, width, height);

      ctx.beginPath();
      ctx.moveTo(hStart, bracketY - 5);
      ctx.lineTo(hStart, bracketY);
      ctx.lineTo(hEnd, bracketY);
      ctx.lineTo(hEnd, bracketY - 5);
      ctx.stroke();

      ctx.fillStyle = colors.nMarker;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('h', (hStart + hEnd) / 2, bracketY + 15);
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `a = ${point.toFixed(2)}`, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `f(a) = ${fa.toFixed(3)}`, pad.left + 10, pad.top + 38);
    fillMathText(ctx, `h = ${h.toFixed(4)}`, pad.left + 10, pad.top + 56);

    ctx.fillStyle = colors.outsideEpsilon;
    fillMathText(ctx, `Secant slope: ${diffQuotient.toFixed(4)}`, pad.left + 10, pad.top + 74);

    ctx.fillStyle = colors.withinEpsilon;
    fillMathText(ctx, `f'(a) = ${derivativeAtPoint.toFixed(4)}`, pad.left + 10, pad.top + 92);
  }, [selectedFunction, point, h, showTangent, functionPoints, isDarkMode, getBounds, valueToPixel, fa, derivativeAtPoint, secant, tangent, diffQuotient]);

  const handleReset = () => {
    setIsAnimating(false);
    setH(1);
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
        {/* Function and point */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DIFFERENTIABLE_FUNCTIONS.slice(0, 6).map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => {
                    setSelectedFunction(fn);
                    handleReset();
                  }}
                  tone="purple"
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

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showTangent}
              onChange={(e) => setShowTangent(e.target.checked)}
              className="rounded text-purple-500 focus:ring-purple-500"
            />
            <span className="text-sm text-foreground/80">
              Show tangent line (the limit)
            </span>
          </label>
        </div>

        {/* h controls */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              h = <MathText>{h.toFixed(4)}</MathText>
            </label>
            <RangeInput
              min={0.01}
              max={2}
              step={0.01}
              value={h}
              onChange={(e) => setH(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-2">
            <ActionButton
              primary
              tone="purple"
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isAnimating ? 'Pause' : 'Animate h → 0'}
            </ActionButton>
            <ActionButton onClick={handleReset} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>

          {/* Convergence indicator */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-sm text-muted-foreground">
              <strong>Error:</strong>{' '}
              <span className={Math.abs(diffQuotient - derivativeAtPoint) < 0.01 ? 'text-green-600' : 'text-orange-500'}>
                |secant slope - f&apos;(a)| = <MathText>{Math.abs(diffQuotient - derivativeAtPoint).toFixed(6)}</MathText>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-orange-500"></div>
          <span className="text-foreground/80">Secant line (current h)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-green-500" style={{ borderStyle: 'dashed', borderWidth: '1px 0' }}></div>
          <span className="text-foreground/80">Tangent line (limit as h → 0)</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-purple-50 dark:bg-purple-950 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
        <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
          The Derivative as a Limit
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-200 mb-2">
          The derivative f&apos;(a) is defined as:
        </p>
        <p className="text-sm font-mono text-purple-700 dark:text-purple-300 bg-card p-2 rounded">
          f&apos;(a) = lim<sub>h→0</sub> [f(a + h) - f(a)] / h
        </p>
        <p className="text-sm text-purple-700 dark:text-purple-300 mt-2">
          Watch as h shrinks: the secant line (connecting two points on the curve)
          approaches the tangent line (touching at exactly one point).
        </p>
      </div>
    </div>
  );
}
