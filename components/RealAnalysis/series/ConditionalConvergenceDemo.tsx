'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Play, Pause, RotateCcw, RefreshCw } from 'lucide-react';
import {
  generateRearrangement,
  getAlternatingHarmonicTerm,
  computePartialSums,
  CONVERGENT_SERIES,
  drawAxes,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

// Speed mapping
const SPEED_MS = { slow: 300, medium: 150, fast: 50 } as const;

/**
 * Demonstrate Riemann's rearrangement theorem:
 * A conditionally convergent series can be rearranged to sum to any value
 */
export function ConditionalConvergenceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [targetSum, setTargetSum] = useState(1.5);
  const [numTerms] = useState(50);
  const [showOriginal, setShowOriginal] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState<'slow' | 'medium' | 'fast'>('medium');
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

  // Get the alternating harmonic series
  const altHarmonicSeries = CONVERGENT_SERIES.find((s) => s.id === 'alternating_harmonic')!;

  // Compute original partial sums
  const originalSums = useMemo(
    () => computePartialSums(altHarmonicSeries, numTerms),
    [altHarmonicSeries, numTerms]
  );

  // Generate rearrangement for target sum
  const rearrangement = useMemo(
    () => generateRearrangement(targetSum, numTerms),
    [targetSum, numTerms]
  );

  // Reset animation when parameters change
  useEffect(() => {
    setCurrentIndex(0);
    setIsPlaying(false);
  }, [targetSum, numTerms]);

  // Calculate bounds
  const getBounds = useMemo((): PlotBounds => {
    const origValues = originalSums.map((s) => s.value);
    const rearrangedValues = rearrangement.partialSums.slice(0, currentIndex || numTerms);

    const allValues = [
      ...origValues,
      ...rearrangedValues,
      Math.LN2, // Original limit
      targetSum, // Target limit
    ].filter((v) => isFinite(v));

    const minVal = Math.min(...allValues);
    const maxVal = Math.max(...allValues);
    const range = maxVal - minVal || 1;

    return {
      xMin: 0,
      xMax: numTerms + 5,
      yMin: minVal - range * 0.15,
      yMax: maxVal + range * 0.15,
    };
  }, [originalSums, rearrangement, currentIndex, numTerms, targetSum]);

  // Animation loop
  const animate = useCallback(
    (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;

      if (elapsed >= SPEED_MS[speed]) {
        lastTimeRef.current = timestamp;

        setCurrentIndex((prev) => {
          if (prev < numTerms) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }

      if (isPlaying) {
        animationRef.current = requestAnimationFrame(animate);
      }
    },
    [isPlaying, speed, numTerms]
  );

  // Setup animation
  useEffect(() => {
    if (isPlaying) {
      lastTimeRef.current = 0;
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, animate]);

  // Reset
  const reset = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(0);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  }, []);

  // Show all
  const showAll = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(numTerms);
  }, [numTerms]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds;
    const canvasDims = { width: canvas.width, height: canvas.height };
    const padding = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear canvas
    clearCanvas(ctx, canvasDims, colors.background);

    // Draw axes
    drawAxes(ctx, bounds, canvasDims, { showGrid: true }, colors);

    // Draw original limit line (ln(2))
    if (showOriginal) {
      const { y: origLimitY } = valueToPixel(1, Math.LN2, bounds, canvasDims, padding);
      ctx.strokeStyle = `${colors.outsideEpsilon}80`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(padding.left, origLimitY);
      ctx.lineTo(canvas.width - padding.right, origLimitY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = colors.outsideEpsilon;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `ln(2) ≈ ${Math.LN2.toFixed(3)}`, canvas.width - padding.right - 5, origLimitY + 14);
    }

    // Draw target limit line
    const { y: targetY } = valueToPixel(1, targetSum, bounds, canvasDims, padding);
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 5]);
    ctx.beginPath();
    ctx.moveTo(padding.left, targetY);
    ctx.lineTo(canvas.width - padding.right, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = colors.primary;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'right';
    fillMathText(ctx, `Target: ${targetSum.toFixed(3)}`, canvas.width - padding.right - 5, targetY - 6);

    // Draw original series if enabled
    if (showOriginal) {
      // Connection line
      ctx.strokeStyle = `${colors.outsideEpsilon}50`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const firstO = valueToPixel(originalSums[0].n, originalSums[0].value, bounds, canvasDims, padding);
      ctx.moveTo(firstO.x, firstO.y);
      for (let i = 1; i < originalSums.length; i++) {
        const pos = valueToPixel(originalSums[i].n, originalSums[i].value, bounds, canvasDims, padding);
        ctx.lineTo(pos.x, pos.y);
      }
      ctx.stroke();

      // Points
      for (const sum of originalSums) {
        const { x, y } = valueToPixel(sum.n, sum.value, bounds, canvasDims, padding);
        if (y < padding.top || y > canvas.height - padding.bottom) continue;

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fillStyle = `${colors.outsideEpsilon}70`;
        ctx.fill();
      }
    }

    // Draw rearranged series
    const visibleRearranged = rearrangement.partialSums.slice(0, currentIndex);

    if (visibleRearranged.length > 0) {
      // Connection line
      ctx.strokeStyle = `${colors.withinEpsilon}80`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const firstR = valueToPixel(1, visibleRearranged[0], bounds, canvasDims, padding);
      ctx.moveTo(firstR.x, firstR.y);
      for (let i = 1; i < visibleRearranged.length; i++) {
        const pos = valueToPixel(i + 1, visibleRearranged[i], bounds, canvasDims, padding);
        ctx.lineTo(pos.x, pos.y);
      }
      ctx.stroke();

      // Points
      for (let i = 0; i < visibleRearranged.length; i++) {
        const { x, y } = valueToPixel(i + 1, visibleRearranged[i], bounds, canvasDims, padding);
        if (y < padding.top || y > canvas.height - padding.bottom) continue;

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = colors.withinEpsilon;
        ctx.fill();

        // Highlight last point
        if (i === visibleRearranged.length - 1) {
          ctx.strokeStyle = colors.text;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // Info text
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';

    if (currentIndex > 0 && visibleRearranged.length > 0) {
      const currentSum = visibleRearranged[visibleRearranged.length - 1];
      fillMathText(ctx, `Rearranged: S₍${currentIndex}₎ = ${currentSum.toFixed(4)}`, padding.left + 10, padding.top + 20);

      // Show current term info
      if (currentIndex > 0 && currentIndex <= rearrangement.indices.length) {
        const origIdx = rearrangement.indices[currentIndex - 1];
        const termValue = getAlternatingHarmonicTerm(origIdx);
        fillMathText(ctx, `Added term #${origIdx}: ${termValue > 0 ? '+' : ''}${termValue.toFixed(4)}`,
          padding.left + 10,
          padding.top + 40
        );
      }
    }
  }, [originalSums, rearrangement, currentIndex, showOriginal, targetSum, isDarkMode, getBounds]);

  // Target presets
  const presets = [
    { target: 0, label: '0' },
    { target: Math.LN2, label: 'ln(2)' },
    { target: 1, label: '1' },
    { target: 1.5, label: '1.5' },
    { target: 2, label: '2' },
    { target: -0.5, label: '-0.5' },
  ];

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
        {/* Left: Target sum control */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Target Sum: <MathText>{targetSum.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={-1}
              max={3}
              step={0.1}
              value={targetSum}
              onChange={(e) => setTargetSum(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Presets */}
          <div className="grid grid-cols-3 gap-2">
            {presets.map((preset) => (
              <ToggleButton
                pressed={Math.abs(targetSum - preset.target) < 0.01}
                onPressedChange={() => setTargetSum(preset.target)}
                tone="teal"
                size="default"
                key={preset.target}
              >
                <MathText>{preset.label}</MathText>
              </ToggleButton>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showOriginal}
              onChange={(e) => setShowOriginal(e.target.checked)}
              className="rounded text-teal-500 focus:ring-teal-500"
            />
            <span className="text-sm text-foreground/80">
              Show original series (→ ln(2))
            </span>
          </label>
        </div>

        {/* Right: Animation controls */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ActionButton
              primary
              tone="teal"
              size="default"
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={currentIndex >= numTerms}
              className="gap-2"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </ActionButton>

            <ActionButton onClick={showAll} size="default">
              <RefreshCw className="w-4 h-4" />
            </ActionButton>

            <ActionButton onClick={reset} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>

          {/* Speed selector */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Speed:</span>
            {(['slow', 'medium', 'fast'] as const).map((s) => (
              <ToggleButton
                pressed={speed === s}
                onPressedChange={() => setSpeed(s)}
                tone="teal"
                size="default"
                key={s}
              >
                <MathText>{s.charAt(0).toUpperCase() + s.slice(1)}</MathText>
              </ToggleButton>
            ))}
          </div>

          <span className="text-sm text-muted-foreground">
            Term {currentIndex} / {numTerms}
          </span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Riemann Rearrangement Theorem
        </h4>
        <p className="text-sm text-teal-800 dark:text-teal-200 mb-2">
          A <strong>conditionally convergent</strong> series can be rearranged to converge to <em>any</em> real number!
        </p>
        <p className="text-sm text-teal-700 dark:text-teal-300">
          The alternating harmonic series Σ(-1)<sup>n+1</sup>/n converges to ln(2) ≈ 0.693. But by rearranging its terms
          (adding positive terms until we exceed the target, then negative terms until we go below), we can make
          it converge to any value we want—in this case, <MathText>{targetSum.toFixed(2)}</MathText>.
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500"></div>
          <span className="text-foreground/80">Rearranged series → <MathText>{targetSum.toFixed(2)}</MathText></span>
        </div>
        {showOriginal && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-400 opacity-70"></div>
            <span className="text-foreground/80">Original series → ln(2)</span>
          </div>
        )}
      </div>
    </div>
  );
}
