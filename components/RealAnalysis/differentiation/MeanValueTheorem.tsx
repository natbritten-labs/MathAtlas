'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Target } from 'lucide-react';
import {
  DifferentiableFunctionDef,
  MVT_FUNCTIONS,
  sampleFunction,
  findMVTPoint,
  secantLine,
  tangentLine,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive visualization of the Mean Value Theorem
 */
export function MeanValueTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<DifferentiableFunctionDef>(
    MVT_FUNCTIONS[0]
  );
  const [intervalA, setIntervalA] = useState(-1);
  const [intervalB, setIntervalB] = useState(2);
  const [showSecant, setShowSecant] = useState(true);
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
    const xMin = Math.min(intervalA, intervalB) - 0.5;
    const xMax = Math.max(intervalA, intervalB) + 0.5;
    return sampleFunction(selectedFunction.fn, xMin, xMax, 300);
  }, [selectedFunction, intervalA, intervalB]);

  // Calculate secant line
  const secant = useMemo(() => {
    return secantLine(selectedFunction.fn, intervalA, intervalB);
  }, [selectedFunction, intervalA, intervalB]);

  // Find MVT point c
  const mvtPoint = useMemo(() => {
    const c = findMVTPoint(
      selectedFunction.derivative,
      intervalA,
      intervalB,
      secant.slope
    );
    return c;
  }, [selectedFunction, intervalA, intervalB, secant.slope]);

  // Calculate tangent at c
  const tangentAtC = useMemo(() => {
    if (mvtPoint === null) return null;
    return tangentLine(selectedFunction.fn, selectedFunction.derivative, mvtPoint);
  }, [selectedFunction, mvtPoint]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const xMin = Math.min(intervalA, intervalB) - 0.5;
    const xMax = Math.max(intervalA, intervalB) + 0.5;

    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 50);
    const minY = yValues.length > 0 ? Math.min(...yValues) : -5;
    const maxY = yValues.length > 0 ? Math.max(...yValues) : 5;
    const padding = (maxY - minY) * 0.15 || 1;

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
    const yStep = Math.max(1, Math.ceil((bounds.yMax - bounds.yMin) / 10));
    for (let y = Math.ceil(bounds.yMin); y <= bounds.yMax; y += yStep) {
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
    ctx.fillRect(
      Math.min(leftX, rightX),
      pad.top,
      Math.abs(rightX - leftX),
      height - pad.top - pad.bottom
    );

    // Draw secant line
    if (showSecant) {
      ctx.strokeStyle = colors.nMarker;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);

      const secantY1 = secant.slope * bounds.xMin + secant.intercept;
      const secantY2 = secant.slope * bounds.xMax + secant.intercept;
      const { px: sx1, py: sy1 } = valueToPixel(bounds.xMin, secantY1, bounds, width, height);
      const { px: sx2, py: sy2 } = valueToPixel(bounds.xMax, secantY2, bounds, width, height);

      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw tangent at c (parallel to secant)
    if (showTangent && tangentAtC && mvtPoint !== null) {
      ctx.strokeStyle = colors.withinEpsilon;
      ctx.lineWidth = 2;

      const tangentY1 = tangentAtC.slope * bounds.xMin + tangentAtC.intercept;
      const tangentY2 = tangentAtC.slope * bounds.xMax + tangentAtC.intercept;
      const { px: tx1, py: ty1 } = valueToPixel(bounds.xMin, tangentY1, bounds, width, height);
      const { px: tx2, py: ty2 } = valueToPixel(bounds.xMax, tangentY2, bounds, width, height);

      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.stroke();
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

    // Draw endpoint a
    const fa = selectedFunction.fn(intervalA);
    const { px: pxA, py: pyA } = valueToPixel(intervalA, fa, bounds, width, height);
    if (pyA > pad.top && pyA < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxA, pyA, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Draw endpoint b
    const fb = selectedFunction.fn(intervalB);
    const { px: pxB, py: pyB } = valueToPixel(intervalB, fb, bounds, width, height);
    if (pyB > pad.top && pyB < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxB, pyB, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Draw MVT point c
    if (mvtPoint !== null) {
      const fc = selectedFunction.fn(mvtPoint);
      const { px: pxC, py: pyC } = valueToPixel(mvtPoint, fc, bounds, width, height);
      if (pyC > pad.top && pyC < height - pad.bottom) {
        // Outer glow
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
        ctx.fillText('c', pxC, pyC - 18);
      }

      // Vertical dashed line from c to x-axis
      ctx.strokeStyle = colors.withinEpsilon;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pxC, pyC);
      ctx.lineTo(pxC, clampedXAxisY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);

    ctx.fillStyle = colors.nMarker;
    fillMathText(ctx, `Secant slope: ${secant.slope.toFixed(4)}`, pad.left + 10, pad.top + 38);

    if (mvtPoint !== null) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `c = ${mvtPoint.toFixed(4)}`, pad.left + 10, pad.top + 56);
      fillMathText(ctx, `f'(c) = ${selectedFunction.derivative(mvtPoint).toFixed(4)}`, pad.left + 10, pad.top + 74);
    }
  }, [selectedFunction, intervalA, intervalB, showSecant, showTangent, functionPoints, secant, tangentAtC, mvtPoint, isDarkMode, getBounds, valueToPixel]);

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
              {MVT_FUNCTIONS.map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => setSelectedFunction(fn)}
                  tone="purple"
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
        </div>

        {/* Display options */}
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showSecant}
                onChange={(e) => setShowSecant(e.target.checked)}
                className="rounded text-red-500 focus:ring-red-500"
              />
              <span className="text-sm text-foreground/80">
                Show secant line (connects a and b)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showTangent}
                onChange={(e) => setShowTangent(e.target.checked)}
                className="rounded text-green-500 focus:ring-green-500"
              />
              <span className="text-sm text-foreground/80">
                Show tangent at c (parallel to secant)
              </span>
            </label>
          </div>

          {/* MVT result */}
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-green-500" />
              <span className="font-medium text-foreground">MVT Point Found</span>
            </div>
            {mvtPoint !== null ? (
              <div className="text-sm text-muted-foreground space-y-1">
                <p>
                  c = <span className="font-mono text-green-600 dark:text-green-400"><MathText>{mvtPoint.toFixed(4)}</MathText></span>
                </p>
                <p>
                  f&apos;(c) = <span className="font-mono text-green-600 dark:text-green-400">
                    <MathText>{selectedFunction.derivative(mvtPoint).toFixed(4)}</MathText>
                  </span>
                </p>
                <p className="text-xs text-gray-500">
                  = (f(b) - f(a)) / (b - a) = <MathText>{secant.slope.toFixed(4)}</MathText>
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Adjust interval to find c</p>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-red-500"></div>
          <span className="text-foreground/80">Endpoints a, b</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500"></div>
          <span className="text-foreground/80">MVT point c</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-red-500" style={{ borderStyle: 'dashed', borderWidth: '1px 0' }}></div>
          <span className="text-foreground/80">Secant line</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-green-500"></div>
          <span className="text-foreground/80">Tangent at c</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-purple-50 dark:bg-purple-950 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
        <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
          Mean Value Theorem (MVT)
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-200 mb-2">
          If f is continuous on [a, b] and differentiable on (a, b), then there exists c ∈ (a, b) such that:
        </p>
        <p className="text-sm font-mono text-purple-700 dark:text-purple-300 bg-card p-2 rounded">
          f&apos;(c) = [f(b) - f(a)] / (b - a)
        </p>
        <p className="text-sm text-purple-700 dark:text-purple-300 mt-2">
          Geometrically: there&apos;s a point where the tangent line is parallel to the secant connecting the endpoints.
        </p>
      </div>
    </div>
  );
}
