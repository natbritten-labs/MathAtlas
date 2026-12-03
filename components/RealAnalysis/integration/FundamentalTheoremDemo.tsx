'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { MoveRight } from 'lucide-react';
import {
  IntegrableFunctionDef,
  INTEGRABLE_FUNCTIONS,
  accumulationFunction,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive demonstration of the Fundamental Theorem of Calculus
 */
export function FundamentalTheoremDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState<IntegrableFunctionDef>(
    INTEGRABLE_FUNCTIONS[2] // x²
  );
  const [lowerBound, setLowerBound] = useState(0);
  const [currentX, setCurrentX] = useState(1.5);
  const [showAccumulation, setShowAccumulation] = useState(true);
  const [showDerivative, setShowDerivative] = useState(true);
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

  // Sample the original function f(x)
  const functionPoints = useMemo(() => {
    return sampleFunction(selectedFunction.fn, -0.5, 3, 300);
  }, [selectedFunction]);

  // Calculate the accumulation function F(x) = ∫[a,x] f(t) dt
  const accumulationPoints = useMemo(() => {
    const xValues: number[] = [];
    for (let i = 0; i <= 100; i++) {
      xValues.push(-0.5 + (i / 100) * 3.5);
    }
    return accumulationFunction(selectedFunction.fn, lowerBound, xValues, 100);
  }, [selectedFunction, lowerBound]);

  // Current values
  const fAtX = selectedFunction.fn(currentX);
  const FAtX = useMemo(() => {
    if (selectedFunction.antiderivative) {
      return selectedFunction.antiderivative(currentX) - selectedFunction.antiderivative(lowerBound);
    }
    // Numerical approximation
    const pts = accumulationFunction(selectedFunction.fn, lowerBound, [currentX], 200);
    return pts[0]?.F ?? 0;
  }, [selectedFunction, lowerBound, currentX]);

  // Calculate bounds for dual plot
  const getBounds = useCallback((): { top: PlotBounds; bottom: PlotBounds } => {
    const fValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 20);
    const fMinY = Math.min(0, ...fValues);
    const fMaxY = Math.max(0, ...fValues);

    const FValues = accumulationPoints.map((p) => p.F).filter((y) => isFinite(y) && Math.abs(y) < 50);
    const FMinY = FValues.length > 0 ? Math.min(0, ...FValues) : -1;
    const FMaxY = FValues.length > 0 ? Math.max(0, ...FValues) : 5;

    return {
      top: {
        xMin: -0.5,
        xMax: 3,
        yMin: fMinY - 0.5,
        yMax: fMaxY + 0.5,
      },
      bottom: {
        xMin: -0.5,
        xMax: 3,
        yMin: FMinY - 0.5,
        yMax: FMaxY + 0.5,
      },
    };
  }, [functionPoints, accumulationPoints]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (
      x: number,
      y: number,
      bounds: PlotBounds,
      offsetY: number,
      plotHeight: number,
      width: number
    ) => {
      const pad = { left: 50, right: 20 };
      const plotWidth = width - pad.left - pad.right;

      const px = pad.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotWidth;
      const py = offsetY + ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * plotHeight;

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
    const { top: topBounds, bottom: bottomBounds } = getBounds();
    const { width, height } = canvas;
    const pad = { left: 50, right: 20, top: 20, middle: 30, bottom: 30 };

    const topHeight = (height - pad.top - pad.middle - pad.bottom) / 2;
    const bottomHeight = topHeight;
    const bottomOffset = pad.top + topHeight + pad.middle;

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // === TOP PLOT: f(x) ===
    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;
    for (let x = 0; x <= 3; x++) {
      const { px } = valueToPixel(x, 0, topBounds, pad.top, topHeight, width);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + topHeight);
      ctx.stroke();
    }

    // X-axis
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    const { py: topXAxisY } = valueToPixel(0, 0, topBounds, pad.top, topHeight, width);
    ctx.beginPath();
    ctx.moveTo(pad.left, Math.max(pad.top, Math.min(pad.top + topHeight, topXAxisY)));
    ctx.lineTo(width - pad.right, Math.max(pad.top, Math.min(pad.top + topHeight, topXAxisY)));
    ctx.stroke();

    // Y-axis
    const { px: topYAxisX } = valueToPixel(0, 0, topBounds, pad.top, topHeight, width);
    ctx.beginPath();
    ctx.moveTo(Math.max(pad.left, topYAxisX), pad.top);
    ctx.lineTo(Math.max(pad.left, topYAxisX), pad.top + topHeight);
    ctx.stroke();

    // Shaded area under f from a to x
    if (showAccumulation) {
      ctx.fillStyle = `${colors.withinEpsilon}30`;
      ctx.beginPath();
      const { px: startPx, py: startPy } = valueToPixel(lowerBound, 0, topBounds, pad.top, topHeight, width);
      ctx.moveTo(startPx, startPy);

      for (const pt of functionPoints) {
        if (pt.x >= lowerBound && pt.x <= currentX) {
          const { px, py } = valueToPixel(pt.x, pt.y, topBounds, pad.top, topHeight, width);
          ctx.lineTo(px, py);
        }
      }

      const { px: endPx } = valueToPixel(currentX, 0, topBounds, pad.top, topHeight, width);
      const { py: endPyZero } = valueToPixel(currentX, 0, topBounds, pad.top, topHeight, width);
      ctx.lineTo(endPx, endPyZero);
      ctx.closePath();
      ctx.fill();
    }

    // Draw f(x)
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of functionPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, topBounds, pad.top, topHeight, width);
      if (py >= pad.top && py <= pad.top + topHeight) {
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

    // Draw current x marker
    const { px: xPx, py: xPy } = valueToPixel(currentX, fAtX, topBounds, pad.top, topHeight, width);
    if (xPy >= pad.top && xPy <= pad.top + topHeight) {
      ctx.beginPath();
      ctx.arc(xPx, xPy, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Draw a marker
    const { px: aPx } = valueToPixel(lowerBound, 0, topBounds, pad.top, topHeight, width);
    ctx.strokeStyle = colors.nMarker;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(aPx, pad.top);
    ctx.lineTo(aPx, pad.top + topHeight);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels for top
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `f(x) = ${selectedFunction.name}`, pad.left + 10, pad.top + 15);
    ctx.fillStyle = colors.nMarker;
    fillMathText(ctx, `f(${currentX.toFixed(2)}) = ${fAtX.toFixed(4)}`, pad.left + 10, pad.top + 32);

    // === BOTTOM PLOT: F(x) = ∫f ===
    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;
    for (let x = 0; x <= 3; x++) {
      const { px } = valueToPixel(x, 0, bottomBounds, bottomOffset, bottomHeight, width);
      ctx.beginPath();
      ctx.moveTo(px, bottomOffset);
      ctx.lineTo(px, bottomOffset + bottomHeight);
      ctx.stroke();
    }

    // X-axis
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    const { py: bottomXAxisY } = valueToPixel(0, 0, bottomBounds, bottomOffset, bottomHeight, width);
    ctx.beginPath();
    ctx.moveTo(pad.left, Math.max(bottomOffset, Math.min(bottomOffset + bottomHeight, bottomXAxisY)));
    ctx.lineTo(width - pad.right, Math.max(bottomOffset, Math.min(bottomOffset + bottomHeight, bottomXAxisY)));
    ctx.stroke();

    // Y-axis
    const { px: bottomYAxisX } = valueToPixel(0, 0, bottomBounds, bottomOffset, bottomHeight, width);
    ctx.beginPath();
    ctx.moveTo(Math.max(pad.left, bottomYAxisX), bottomOffset);
    ctx.lineTo(Math.max(pad.left, bottomYAxisX), bottomOffset + bottomHeight);
    ctx.stroke();

    // Draw F(x)
    if (showAccumulation) {
      ctx.strokeStyle = colors.withinEpsilon;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      started = false;
      for (const pt of accumulationPoints) {
        const { px, py } = valueToPixel(pt.x, pt.F, bottomBounds, bottomOffset, bottomHeight, width);
        if (py >= bottomOffset && py <= bottomOffset + bottomHeight) {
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
    }

    // Draw current point on F
    const { px: FxPx, py: FxPy } = valueToPixel(currentX, FAtX, bottomBounds, bottomOffset, bottomHeight, width);
    if (FxPy >= bottomOffset && FxPy <= bottomOffset + bottomHeight) {
      ctx.beginPath();
      ctx.arc(FxPx, FxPy, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.withinEpsilon;
      ctx.fill();
    }

    // Draw tangent line at current point (slope = f(x) = F'(x))
    if (showDerivative) {
      const slope = fAtX;
      const tangentLen = 0.5;
      const y1 = FAtX - slope * tangentLen;
      const y2 = FAtX + slope * tangentLen;

      const { px: t1Px, py: t1Py } = valueToPixel(currentX - tangentLen, y1, bottomBounds, bottomOffset, bottomHeight, width);
      const { px: t2Px, py: t2Py } = valueToPixel(currentX + tangentLen, y2, bottomBounds, bottomOffset, bottomHeight, width);

      ctx.strokeStyle = colors.outsideEpsilon;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(t1Px, t1Py);
      ctx.lineTo(t2Px, t2Py);
      ctx.stroke();
    }

    // Labels for bottom
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.withinEpsilon;
    fillMathText(ctx, `F(x) = ∫[${lowerBound},x] f(t) dt`, pad.left + 10, bottomOffset + 15);
    fillMathText(ctx, `F(${currentX.toFixed(2)}) = ${FAtX.toFixed(4)}`, pad.left + 10, bottomOffset + 32);

    if (showDerivative) {
      ctx.fillStyle = colors.outsideEpsilon;
      fillMathText(ctx, `F'(x) = f(x) = ${fAtX.toFixed(4)}`, pad.left + 10, bottomOffset + 49);
    }

    // Arrow connecting the two plots
    ctx.fillStyle = colors.text;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FTC: F\'(x) = f(x)', width / 2, pad.top + topHeight + pad.middle / 2 + 5);
  }, [selectedFunction, lowerBound, currentX, showAccumulation, showDerivative, functionPoints, accumulationPoints, fAtX, FAtX, isDarkMode, getBounds, valueToPixel]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={450}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Function selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function f(x):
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
              Lower bound a = <MathText>{lowerBound.toFixed(1)}</MathText>
            </label>
            <RangeInput
              min={-1}
              max={1}
              step={0.1}
              value={lowerBound}
              onChange={(e) => setLowerBound(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* x value and options */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Current x = <MathText>{currentX.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={0}
              max={2.5}
              step={0.05}
              value={currentX}
              onChange={(e) => setCurrentX(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showAccumulation}
                onChange={(e) => setShowAccumulation(e.target.checked)}
                className="rounded text-green-500 focus:ring-green-500"
              />
              <span className="text-sm text-foreground/80">
                Show accumulation function F(x)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showDerivative}
                onChange={(e) => setShowDerivative(e.target.checked)}
                className="rounded text-orange-500 focus:ring-orange-500"
              />
              <span className="text-sm text-foreground/80">
                Show tangent (slope = F&apos;(x) = f(x))
              </span>
            </label>
          </div>

          {/* Key result */}
          <div className="bg-muted/50 rounded-lg p-3 flex items-center gap-3">
            <MoveRight className="w-6 h-6 text-rose-500" />
            <div className="text-sm">
              <p className="text-muted-foreground">
                f(<MathText>{currentX.toFixed(2)}</MathText>) = <span className="font-mono text-cyan-600"><MathText>{fAtX.toFixed(4)}</MathText></span>
              </p>
              <p className="text-muted-foreground">
                F&apos;(<MathText>{currentX.toFixed(2)}</MathText>) = <span className="font-mono text-orange-600"><MathText>{fAtX.toFixed(4)}</MathText></span>
              </p>
              <p className="text-xs text-green-600 mt-1">They match! (FTC Part 1)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-rose-50 dark:bg-rose-950 rounded-lg p-4 border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-900 dark:text-rose-100 mb-2">
          Fundamental Theorem of Calculus
        </h4>
        <div className="text-sm text-rose-800 dark:text-rose-200 space-y-2">
          <p><strong>Part 1 (Differentiation):</strong> If F(x) = ∫[a,x] f(t) dt, then F&apos;(x) = f(x)</p>
          <p className="font-mono bg-card p-2 rounded">
            d/dx [∫[a,x] f(t) dt] = f(x)
          </p>
          <p><strong>Part 2 (Evaluation):</strong> If F is an antiderivative of f, then</p>
          <p className="font-mono bg-card p-2 rounded">
            ∫[a,b] f(x) dx = F(b) - F(a)
          </p>
          <p className="text-rose-600 dark:text-rose-400 mt-2">
            The FTC connects the two fundamental operations: differentiation and integration are inverses!
          </p>
        </div>
      </div>
    </div>
  );
}
