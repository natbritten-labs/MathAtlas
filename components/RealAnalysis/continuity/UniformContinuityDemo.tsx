'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import {
  FunctionDefinition,
  CONTINUOUS_FUNCTIONS,
  sampleFunction,
  findDelta,
  checkUniformContinuity,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

// Functions that demonstrate uniform vs non-uniform continuity
const UNIFORM_CONTINUITY_FUNCTIONS: (FunctionDefinition & { isUniformlyContinuous: boolean })[] = [
  {
    ...CONTINUOUS_FUNCTIONS.find((f) => f.id === 'identity')!,
    isUniformlyContinuous: true,
  },
  {
    ...CONTINUOUS_FUNCTIONS.find((f) => f.id === 'quadratic')!,
    isUniformlyContinuous: false, // Not uniform on unbounded domain
  },
  {
    ...CONTINUOUS_FUNCTIONS.find((f) => f.id === 'sine')!,
    isUniformlyContinuous: true,
  },
  {
    id: 'reciprocal_bounded',
    name: '1/x on [1,3]',
    formula: 'f(x) = 1/x',
    fn: (x: number) => (x > 0.5 ? 1 / x : NaN),
    description: 'Uniformly continuous on [1, 3] (closed bounded interval)',
    isUniformlyContinuous: true,
  },
  {
    id: 'reciprocal_unbounded',
    name: '1/x near 0',
    formula: 'f(x) = 1/x',
    fn: (x: number) => (x > 0.01 ? 1 / x : NaN),
    description: 'NOT uniformly continuous on (0, 1] - steepens as x → 0',
    isUniformlyContinuous: false,
  },
  {
    id: 'sqrt_bounded',
    name: '√x on [1,4]',
    formula: 'f(x) = √x',
    fn: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN),
    description: 'Uniformly continuous on any bounded interval away from 0',
    isUniformlyContinuous: true,
  },
];

/**
 * Demo comparing pointwise and uniform continuity
 */
export function UniformContinuityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedFunction, setSelectedFunction] = useState(UNIFORM_CONTINUITY_FUNCTIONS[0]);
  const [epsilon, setEpsilon] = useState(0.3);
  const [intervalA, setIntervalA] = useState(0);
  const [intervalB, setIntervalB] = useState(3);
  const [samplePoint, setSamplePoint] = useState(1);
  const [showDeltaAtPoint, setShowDeltaAtPoint] = useState(true);
  const [showWorstCase, setShowWorstCase] = useState(false);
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

  // Find delta at sample point
  const deltaAtPoint = useMemo(() => {
    return findDelta(selectedFunction.fn, samplePoint, epsilon, 2, 200);
  }, [selectedFunction, samplePoint, epsilon]);

  // Check uniform continuity
  const uniformResult = useMemo(() => {
    return checkUniformContinuity(selectedFunction.fn, intervalA, intervalB, epsilon, deltaAtPoint, 30);
  }, [selectedFunction, intervalA, intervalB, epsilon, deltaAtPoint]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints.map((p) => p.y).filter((y) => isFinite(y) && Math.abs(y) < 20);
    const minY = yValues.length > 0 ? Math.min(...yValues) : -2;
    const maxY = yValues.length > 0 ? Math.max(...yValues) : 2;
    const padding = (maxY - minY) * 0.2 || 1;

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

    // Draw interval boundaries
    const { px: leftX } = valueToPixel(intervalA, 0, bounds, width, height);
    const { px: rightX } = valueToPixel(intervalB, 0, bounds, width, height);
    ctx.fillStyle = `${colors.primary}15`;
    ctx.fillRect(leftX, pad.top, rightX - leftX, height - pad.top - pad.bottom);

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

    // Draw delta band at sample point
    if (showDeltaAtPoint && deltaAtPoint > 0) {
      const fa = selectedFunction.fn(samplePoint);
      if (isFinite(fa)) {
        // Epsilon band (horizontal)
        const { py: epsilonTop } = valueToPixel(0, fa + epsilon, bounds, width, height);
        const { py: epsilonBottom } = valueToPixel(0, fa - epsilon, bounds, width, height);
        const { px: pointX } = valueToPixel(samplePoint, fa, bounds, width, height);
        const { px: deltaLeftX } = valueToPixel(samplePoint - deltaAtPoint, 0, bounds, width, height);
        const { px: deltaRightX } = valueToPixel(samplePoint + deltaAtPoint, 0, bounds, width, height);

        // Epsilon band
        ctx.fillStyle = colors.epsilonBand;
        ctx.fillRect(
          deltaLeftX,
          Math.max(pad.top, epsilonTop),
          deltaRightX - deltaLeftX,
          Math.min(height - pad.bottom, epsilonBottom) - Math.max(pad.top, epsilonTop)
        );

        // Delta interval marker on x-axis
        ctx.fillStyle = `${colors.nMarker}40`;
        ctx.fillRect(deltaLeftX, clampedXAxisY - 3, deltaRightX - deltaLeftX, 6);

        // Draw sample point
        const { py: pointY } = valueToPixel(samplePoint, fa, bounds, width, height);
        ctx.beginPath();
        ctx.arc(pointX, pointY, 8, 0, 2 * Math.PI);
        ctx.fillStyle = colors.withinEpsilon;
        ctx.fill();
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw worst case point
    if (showWorstCase && uniformResult.worstPoint !== undefined) {
      const worstDelta = uniformResult.worstDelta ?? 0;
      const fWorst = selectedFunction.fn(uniformResult.worstPoint);
      if (isFinite(fWorst)) {
        const { px: worstX, py: worstY } = valueToPixel(uniformResult.worstPoint, fWorst, bounds, width, height);
        const { px: worstDeltaLeft } = valueToPixel(uniformResult.worstPoint - worstDelta, 0, bounds, width, height);
        const { px: worstDeltaRight } = valueToPixel(uniformResult.worstPoint + worstDelta, 0, bounds, width, height);

        // Draw worst delta interval
        ctx.fillStyle = `${colors.outsideEpsilon}30`;
        ctx.fillRect(worstDeltaLeft, pad.top, worstDeltaRight - worstDeltaLeft, height - pad.top - pad.bottom);

        // Draw worst point
        ctx.beginPath();
        ctx.arc(worstX, worstY, 8, 0, 2 * Math.PI);
        ctx.fillStyle = colors.outsideEpsilon;
        ctx.fill();
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw the function
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of functionPoints) {
      if (pt.x < intervalA - 0.2 || pt.x > intervalB + 0.2) continue;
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
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `ε = ${epsilon.toFixed(3)}`, pad.left + 10, pad.top + 38);
    if (showDeltaAtPoint) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `δ at x=${samplePoint.toFixed(1)}: ${deltaAtPoint.toFixed(4)}`, pad.left + 10, pad.top + 56);
    }
    if (showWorstCase && uniformResult.worstDelta !== undefined) {
      ctx.fillStyle = colors.outsideEpsilon;
      fillMathText(ctx, `Worst δ: ${uniformResult.worstDelta.toFixed(4)} at x=${uniformResult.worstPoint?.toFixed(2)}`, pad.left + 10, pad.top + 74);
    }
  }, [selectedFunction, epsilon, intervalA, intervalB, samplePoint, showDeltaAtPoint, showWorstCase, functionPoints, deltaAtPoint, uniformResult, isDarkMode, getBounds, valueToPixel]);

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
              {UNIFORM_CONTINUITY_FUNCTIONS.map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => setSelectedFunction(fn)}
                  tone="cyan"
                  size="default"
                  key={fn.id}
                  className="w-full text-left gap-2"
                >
                  {fn.isUniformlyContinuous ? (
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                  )}
                  <span className="font-mono"><MathText>{fn.name}</MathText></span>
                </ToggleButton>
              ))}
            </div>
          </div>
        </div>

        {/* Parameters */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Epsilon (ε): <MathText>{epsilon.toFixed(3)}</MathText>
            </label>
            <RangeInput
              min={0.05}
              max={1}
              step={0.05}
              value={epsilon}
              onChange={(e) => setEpsilon(parseFloat(e.target.value))}
              className="w-full"
            />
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

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Sample Point: x = <MathText>{samplePoint.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={intervalA}
              max={intervalB}
              step={0.05}
              value={Math.max(intervalA, Math.min(intervalB, samplePoint))}
              onChange={(e) => setSamplePoint(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showDeltaAtPoint}
                onChange={(e) => setShowDeltaAtPoint(e.target.checked)}
                className="rounded text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-foreground/80">Show δ at sample point</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showWorstCase}
                onChange={(e) => setShowWorstCase(e.target.checked)}
                className="rounded text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-foreground/80">Show worst-case point</span>
            </label>
          </div>
        </div>
      </div>

      {/* Status */}
      <div
        className={`rounded-lg p-4 border ${
          uniformResult.isUniform
            ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
            : 'bg-orange-50 dark:bg-orange-950 border-orange-200 dark:border-orange-800'
        }`}
      >
        <div className="flex items-start gap-3">
          {uniformResult.isUniform ? (
            <CheckCircle className="w-6 h-6 text-green-500 mt-0.5" />
          ) : (
            <AlertCircle className="w-6 h-6 text-orange-500 mt-0.5" />
          )}
          <div>
            <h4
              className={`font-semibold ${
                uniformResult.isUniform ? 'text-green-700 dark:text-green-300' : 'text-orange-700 dark:text-orange-300'
              }`}
            >
              {uniformResult.isUniform ? 'Uniform Continuity Satisfied' : 'NOT Uniformly Continuous'}
            </h4>
            <p className="text-sm text-foreground/80 mt-1">
              <MathText>{uniformResult.isUniform
                ? `The same δ = ${deltaAtPoint.toFixed(4)} works for all points in the interval.`
                : `Different points require different δ values. At x = ${uniformResult.worstPoint?.toFixed(2)}, we need δ ≤ ${uniformResult.worstDelta?.toFixed(4)}.`}</MathText>
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-cyan-50 dark:bg-cyan-950 rounded-lg p-4 border border-cyan-200 dark:border-cyan-800">
        <h4 className="font-semibold text-cyan-900 dark:text-cyan-100 mb-2">
          Pointwise vs Uniform Continuity
        </h4>
        <div className="text-sm text-cyan-800 dark:text-cyan-200 space-y-2">
          <p>
            <strong>Pointwise continuity:</strong> For each point x and ε {'>'} 0, ∃ δ {'>'} 0
            (δ may depend on both x and ε)
          </p>
          <p>
            <strong>Uniform continuity:</strong> For each ε {'>'} 0, ∃ δ {'>'} 0 that works for ALL
            points (δ depends only on ε, not on x)
          </p>
          <p className="text-cyan-600 dark:text-cyan-400 mt-2">
            Key theorem: A continuous function on a closed bounded interval [a, b] is always uniformly continuous.
          </p>
        </div>
      </div>
    </div>
  );
}
