'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Layers, Play, Pause, RotateCcw } from 'lucide-react';
import {
  generateNestedIntervals,
  bisectionToSqrt2,
  clearCanvas,
  getColorScheme,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

type IntervalType = 'centered' | 'sqrt2';

/**
 * Demo visualizing the Nested Interval Property
 */
export function NestedIntervalsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  const [intervalType, setIntervalType] = useState<IntervalType>('sqrt2');
  const [numIntervals, setNumIntervals] = useState(8);
  const [currentStep, setCurrentStep] = useState(8);
  const [isAnimating, setIsAnimating] = useState(false);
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

  // Generate nested intervals
  const intervalData = useMemo(() => {
    if (intervalType === 'sqrt2') {
      return bisectionToSqrt2(numIntervals);
    } else {
      return generateNestedIntervals(Math.PI, numIntervals, 4);
    }
  }, [intervalType, numIntervals]);

  // Animation
  useEffect(() => {
    if (!isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    let lastTime = 0;
    const intervalMs = 600;

    const animate = (timestamp: number) => {
      if (timestamp - lastTime >= intervalMs) {
        lastTime = timestamp;
        setCurrentStep((prev) => {
          if (prev >= numIntervals) {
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
  }, [isAnimating, numIntervals]);

  // Calculate view bounds
  const { viewMin, viewMax } = useMemo(() => {
    if (intervalData.intervals.length === 0) return { viewMin: 0, viewMax: 2 };
    const first = intervalData.intervals[0];
    const padding = (first.right - first.left) * 0.2;
    return {
      viewMin: first.left - padding,
      viewMax: first.right + padding,
    };
  }, [intervalData]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (value: number, width: number, padding: number) => {
      const plotWidth = width - 2 * padding;
      return padding + ((value - viewMin) / (viewMax - viewMin)) * plotWidth;
    },
    [viewMin, viewMax]
  );

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const { width, height } = canvas;
    const padding = 50;

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    const intervalsToShow = intervalData.intervals.slice(0, currentStep);
    const rowHeight = Math.min(40, (height - 2 * padding - 60) / numIntervals);

    // Draw number line at bottom
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, height - 40);
    ctx.lineTo(width - padding, height - 40);
    ctx.stroke();

    // Draw tick marks and labels
    ctx.fillStyle = colors.text;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';

    const tickStep = (viewMax - viewMin) / 5;
    for (let v = viewMin; v <= viewMax; v += tickStep) {
      const x = valueToPixel(v, width, padding);
      ctx.beginPath();
      ctx.moveTo(x, height - 45);
      ctx.lineTo(x, height - 35);
      ctx.stroke();
      ctx.fillText(v.toFixed(3), x, height - 20);
    }

    // Draw limit marker
    const limitX = valueToPixel(intervalData.limit, width, padding);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(limitX, padding);
    ctx.lineTo(limitX, height - 45);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, intervalType === 'sqrt2' ? '√2 ≈ 1.4142...' : 'π ≈ 3.1416...',
      limitX,
      padding - 5
    );

    // Draw nested intervals
    for (let i = 0; i < intervalsToShow.length; i++) {
      const interval = intervalsToShow[i];
      const leftX = valueToPixel(interval.left, width, padding);
      const rightX = valueToPixel(interval.right, width, padding);
      const y = padding + 20 + i * rowHeight;

      // Calculate alpha based on depth (deeper = more opaque)
      const alpha = 0.2 + (i / numIntervals) * 0.5;

      // Interval bar
      ctx.fillStyle = isDarkMode
        ? `rgba(251, 191, 36, ${alpha})`
        : `rgba(251, 191, 36, ${alpha * 1.5})`;
      ctx.fillRect(leftX, y, rightX - leftX, rowHeight - 5);

      // Interval border
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(leftX, y, rightX - leftX, rowHeight - 5);

      // Interval label
      ctx.fillStyle = colors.text;
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      fillMathText(ctx, `I${i + 1}: [${interval.left.toFixed(4)}, ${interval.right.toFixed(4)}]`, 5, y + 12);

      // Width label
      const intervalWidth = interval.right - interval.left;
      if (rightX - leftX > 30) {
        ctx.fillStyle = isDarkMode ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.7)';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        fillMathText(ctx, `w=${intervalWidth.toFixed(4)}`, (leftX + rightX) / 2, y + rowHeight - 10);
      }
    }

    // Draw info about intersection
    if (currentStep > 0) {
      const lastInterval = intervalsToShow[intervalsToShow.length - 1];
      ctx.fillStyle = colors.text;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, `Current interval: [${lastInterval.left.toFixed(6)}, ${lastInterval.right.toFixed(6)}]`,
        padding,
        height - 55
      );
      fillMathText(ctx, `Width: ${(lastInterval.right - lastInterval.left).toExponential(4)}`,
        padding + 300,
        height - 55
      );
    }
  }, [intervalData, currentStep, numIntervals, intervalType, isDarkMode, valueToPixel, viewMin, viewMax]);

  const resetAnimation = () => {
    setCurrentStep(1);
    setIsAnimating(false);
  };

  const toggleAnimation = () => {
    if (currentStep >= numIntervals) {
      setCurrentStep(1);
    }
    setIsAnimating(!isAnimating);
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
        {/* Interval type and animation */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Interval Type:
            </label>
            <div className="flex gap-2">
              <ToggleButton
                pressed={intervalType === 'sqrt2'}
                onPressedChange={() => {
                  setIntervalType('sqrt2');
                  resetAnimation();
                }}
                tone="amber"
                size="default"
                className="flex-1"
              >
                Bisection to √2
              </ToggleButton>
              <ToggleButton
                pressed={intervalType === 'centered'}
                onPressedChange={() => {
                  setIntervalType('centered');
                  resetAnimation();
                }}
                tone="amber"
                size="default"
                className="flex-1"
              >
                Centered on π
              </ToggleButton>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of Intervals: {numIntervals}
            </label>
            <RangeInput
              min={3}
              max={15}
              step={1}
              value={numIntervals}
              onChange={(e) => {
                setNumIntervals(parseInt(e.target.value));
                setCurrentStep(parseInt(e.target.value));
              }}
              className="w-full"
            />
          </div>

          <div className="flex gap-2">
            <ActionButton
              primary
              tone="amber"
              size="default"
              onClick={toggleAnimation}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isAnimating ? 'Pause' : 'Animate'}
            </ActionButton>
            <ActionButton onClick={resetAnimation} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>
        </div>

        {/* Step control and info */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Show Steps: {currentStep}
            </label>
            <RangeInput
              min={1}
              max={numIntervals}
              step={1}
              value={currentStep}
              onChange={(e) => setCurrentStep(parseInt(e.target.value))}
              className="w-full"
              disabled={isAnimating}
            />
          </div>

          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-medium text-foreground/80">
                Intersection
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              The intersection of all nested closed intervals is exactly one point:
            </p>
            <p className="font-mono text-lg text-amber-600 dark:text-amber-400 mt-1">
              ⋂ Iₙ = {'{'}
              {intervalType === 'sqrt2' ? '√2' : 'π'}
              {'}'}
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
        <h4 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
          The Nested Interval Property
        </h4>
        <div className="text-sm text-amber-800 dark:text-amber-200 space-y-2">
          <p>
            <strong>Theorem:</strong> If I₁ ⊇ I₂ ⊇ I₃ ⊇ ... is a nested sequence of non-empty closed
            bounded intervals with lengths → 0, then the intersection contains exactly one point.
          </p>
          <p>
            This property is equivalent to completeness and is used to prove many fundamental
            results in analysis, including the existence of limits and the Bolzano-Weierstrass theorem.
          </p>
          <p className="mt-2 font-mono bg-card p-2 rounded text-xs">
            {intervalType === 'sqrt2'
              ? 'Bisection: If m² < 2, take [m, b]; else take [a, m]. Limit = √2'
              : 'Intervals [π - 2/2ⁿ, π + 2/2ⁿ] centered at π with shrinking widths'}
          </p>
        </div>
      </div>
    </div>
  );
}
