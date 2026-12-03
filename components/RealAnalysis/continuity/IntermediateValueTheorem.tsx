'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Play, Pause, RotateCcw, Target } from 'lucide-react';
import {
  FunctionDefinition,
  IVT_FUNCTIONS,
  sampleFunction,
  bisectionRoot,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive demonstration of the Intermediate Value Theorem
 * with bisection method visualization
 */
export function IntermediateValueTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastFrameTime = useRef<number>(0);

  const [selectedFunction, setSelectedFunction] = useState<FunctionDefinition>(IVT_FUNCTIONS[0]);
  const [intervalA, setIntervalA] = useState(-1);
  const [intervalB, setIntervalB] = useState(2);
  const [targetValue, setTargetValue] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [speed, setSpeed] = useState(500);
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

  // Compute bisection history
  const bisectionResult = useMemo(() => {
    return bisectionRoot(selectedFunction.fn, intervalA, intervalB, targetValue, 0.0001, 20);
  }, [selectedFunction, intervalA, intervalB, targetValue]);

  // Get current interval based on step
  const currentInterval = useMemo(() => {
    if (currentStep === 0 || bisectionResult.history.length === 0) {
      return { a: intervalA, b: intervalB, mid: (intervalA + intervalB) / 2 };
    }
    const stepIdx = Math.min(currentStep - 1, bisectionResult.history.length - 1);
    return bisectionResult.history[stepIdx];
  }, [currentStep, bisectionResult, intervalA, intervalB]);

  // Sample the function
  const functionPoints = useMemo(() => {
    const xMin = Math.min(intervalA, intervalB) - 0.5;
    const xMax = Math.max(intervalA, intervalB) + 0.5;
    return sampleFunction(selectedFunction.fn, xMin, xMax, 300);
  }, [selectedFunction, intervalA, intervalB]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const xMin = Math.min(intervalA, intervalB) - 0.5;
    const xMax = Math.max(intervalA, intervalB) + 0.5;

    const yValues = functionPoints.map((p) => p.y).filter((y) => Math.abs(y) < 50);
    const minY = Math.min(...yValues, targetValue - 0.5);
    const maxY = Math.max(...yValues, targetValue + 0.5);
    const padding = (maxY - minY) * 0.1 || 1;

    return {
      xMin,
      xMax,
      yMin: minY - padding,
      yMax: maxY + padding,
    };
  }, [functionPoints, intervalA, intervalB, targetValue]);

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
      if (timestamp - lastFrameTime.current >= speed) {
        lastFrameTime.current = timestamp;

        setCurrentStep((prev) => {
          if (prev >= bisectionResult.history.length) {
            setIsAnimating(false);
            return prev;
          }
          return prev + 1;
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
  }, [isAnimating, speed, bisectionResult.history.length]);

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

    // Draw target value line
    const { py: targetY } = valueToPixel(0, targetValue, bounds, width, height);
    if (targetY > pad.top && targetY < height - pad.bottom) {
      ctx.strokeStyle = colors.withinEpsilon;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(pad.left, targetY);
      ctx.lineTo(width - pad.right, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = colors.withinEpsilon;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `y = ${targetValue}`, width - pad.right - 5, targetY - 5);
    }

    // Draw current interval band
    const { px: leftX } = valueToPixel(currentInterval.a, 0, bounds, width, height);
    const { px: rightX } = valueToPixel(currentInterval.b, 0, bounds, width, height);

    ctx.fillStyle = `${colors.primary}30`;
    ctx.fillRect(leftX, pad.top, rightX - leftX, height - pad.top - pad.bottom);

    // Interval boundary lines
    ctx.strokeStyle = colors.nMarker;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(leftX, pad.top);
    ctx.lineTo(leftX, height - pad.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rightX, pad.top);
    ctx.lineTo(rightX, height - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw midpoint line
    if (currentStep > 0) {
      const { px: midX } = valueToPixel(currentInterval.mid, 0, bounds, width, height);
      ctx.strokeStyle = colors.outsideEpsilon;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX, pad.top);
      ctx.lineTo(midX, height - pad.bottom);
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

    // Draw endpoint values
    const fa = selectedFunction.fn(intervalA);
    const fb = selectedFunction.fn(intervalB);

    const { px: pxA, py: pyA } = valueToPixel(intervalA, fa, bounds, width, height);
    const { px: pxB, py: pyB } = valueToPixel(intervalB, fb, bounds, width, height);

    // Point at a
    if (pyA > pad.top && pyA < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxA, pyA, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Point at b
    if (pyB > pad.top && pyB < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(pxB, pyB, 6, 0, 2 * Math.PI);
      ctx.fillStyle = colors.nMarker;
      ctx.fill();
    }

    // Draw found root point
    if (currentStep > 0) {
      const rootX = currentInterval.mid;
      const rootY = selectedFunction.fn(rootX);
      const { px: rootPx, py: rootPy } = valueToPixel(rootX, rootY, bounds, width, height);

      if (rootPy > pad.top && rootPy < height - pad.bottom) {
        ctx.beginPath();
        ctx.arc(rootPx, rootPy, 8, 0, 2 * Math.PI);
        ctx.fillStyle = colors.withinEpsilon;
        ctx.fill();
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `f(${intervalA.toFixed(1)}) = ${fa.toFixed(3)}`, pad.left + 10, pad.top + 20);
    fillMathText(ctx, `f(${intervalB.toFixed(1)}) = ${fb.toFixed(3)}`, pad.left + 10, pad.top + 38);

    if (currentStep > 0) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `Root ≈ ${currentInterval.mid.toFixed(6)}`, pad.left + 10, pad.top + 56);
      fillMathText(ctx, `Step ${currentStep}/${bisectionResult.iterations}`, pad.left + 10, pad.top + 74);
    }
  }, [selectedFunction, currentInterval, currentStep, functionPoints, isDarkMode, getBounds, valueToPixel, intervalA, intervalB, targetValue, bisectionResult.iterations]);

  const handleReset = () => {
    setIsAnimating(false);
    setCurrentStep(0);
  };

  const handleStep = () => {
    if (currentStep < bisectionResult.history.length) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  // Check if IVT applies
  const fa = selectedFunction.fn(intervalA);
  const fb = selectedFunction.fn(intervalB);
  const ivtApplies = (fa - targetValue) * (fb - targetValue) < 0;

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
            <div className="grid grid-cols-2 gap-2">
              {IVT_FUNCTIONS.map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => {
                    setSelectedFunction(fn);
                    handleReset();
                  }}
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
                <span className="text-xs text-gray-500">a:</span>
                <RangeInput
                  min={-3}
                  max={2}
                  step={0.1}
                  value={intervalA}
                  onChange={(e) => {
                    setIntervalA(parseFloat(e.target.value));
                    handleReset();
                  }}
                  className="w-full"
                />
              </div>
              <div>
                <span className="text-xs text-gray-500">b:</span>
                <RangeInput
                  min={-2}
                  max={3}
                  step={0.1}
                  value={intervalB}
                  onChange={(e) => {
                    setIntervalB(parseFloat(e.target.value));
                    handleReset();
                  }}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Target Value y = <MathText>{targetValue.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={-5}
              max={5}
              step={0.1}
              value={targetValue}
              onChange={(e) => {
                setTargetValue(parseFloat(e.target.value));
                handleReset();
              }}
              className="w-full"
            />
          </div>
        </div>

        {/* Animation controls */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ActionButton
              primary
              tone="cyan"
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
              disabled={!ivtApplies || currentStep >= bisectionResult.history.length}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isAnimating ? 'Pause' : 'Play'}
            </ActionButton>
            <ActionButton
              primary
              tone="cyan"
              size="default"
              onClick={handleStep}
              disabled={!ivtApplies || currentStep >= bisectionResult.history.length}
              className="gap-2"
            >
              <Target className="w-4 h-4" />
              Step
            </ActionButton>
            <ActionButton onClick={handleReset} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Speed: {speed}ms
            </label>
            <RangeInput
              min={100}
              max={1000}
              step={50}
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Status */}
          <div
            className={`p-3 rounded-lg ${
              ivtApplies
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
            }`}
          >
            <p
              className={`text-sm font-medium ${
                ivtApplies ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
              }`}
            >
              {ivtApplies
                ? '✓ IVT applies: f(a) and f(b) are on opposite sides of the target!'
                : '✗ IVT does not apply: f(a) and f(b) are on the same side of the target.'}
            </p>
            {ivtApplies && currentStep === bisectionResult.iterations && (
              <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                Found root: x ≈ <MathText>{bisectionResult.root.toFixed(6)}</MathText>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-cyan-50 dark:bg-cyan-950 rounded-lg p-4 border border-cyan-200 dark:border-cyan-800">
        <h4 className="font-semibold text-cyan-900 dark:text-cyan-100 mb-2">
          Intermediate Value Theorem (IVT)
        </h4>
        <p className="text-sm text-cyan-800 dark:text-cyan-200 mb-2">
          If f is continuous on [a, b] and y is any value between f(a) and f(b),
          then there exists some c ∈ (a, b) such that f(c) = y.
        </p>
        <p className="text-sm text-cyan-700 dark:text-cyan-300">
          The bisection method exploits this: repeatedly halve the interval,
          keeping the half where the sign change occurs.
        </p>
      </div>
    </div>
  );
}
