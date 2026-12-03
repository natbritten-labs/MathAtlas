'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react';
import {
  SeriesDefinition,
  PartialSum,
  CONVERGENT_SERIES,
  DIVERGENT_SERIES,
  computePartialSums,
  drawAxes,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

// Speed mapping (constant, outside component)
const SPEED_MS = { slow: 400, medium: 200, fast: 80 } as const;

/**
 * Animate partial sums Sₙ = Σaₖ approaching the limit
 */
export function PartialSumsVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [selectedSeries, setSelectedSeries] = useState<SeriesDefinition>(CONVERGENT_SERIES[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState<'slow' | 'medium' | 'fast'>('medium');
  const [visibleSums, setVisibleSums] = useState<PartialSum[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const maxTerms = 60;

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

  // Reset when series changes
  useEffect(() => {
    setCurrentIndex(0);
    setVisibleSums([]);
    setIsPlaying(false);
  }, [selectedSeries]);

  // Precompute all partial sums for bounds calculation
  const allPartialSums = computePartialSums(selectedSeries, maxTerms);

  // Calculate bounds for the plot
  const getBounds = useCallback((): PlotBounds => {
    const values = allPartialSums.map((s) => s.value).filter((v) => isFinite(v));
    const sum = selectedSeries.sum;

    if (sum != null) {
      values.push(sum);
    }

    const minVal = Math.min(...values, 0);
    const maxVal = Math.max(...values, 1);
    const range = maxVal - minVal || 1;
    const yPadding = range * 0.15;

    return {
      xMin: 0,
      xMax: maxTerms + 5,
      yMin: minVal - yPadding,
      yMax: maxVal + yPadding,
    };
  }, [allPartialSums, selectedSeries.sum, maxTerms]);

  // Animation loop
  const animate = useCallback(
    (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;

      if (elapsed >= SPEED_MS[speed]) {
        lastTimeRef.current = timestamp;

        setCurrentIndex((prev) => {
          if (prev < maxTerms) {
            const newIndex = prev + 1;
            setVisibleSums(allPartialSums.slice(0, newIndex));
            return newIndex;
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
    [isPlaying, speed, allPartialSums, maxTerms]
  );

  // Setup and cleanup animation loop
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

  // Step forward one term
  const stepForward = useCallback(() => {
    if (currentIndex < maxTerms) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      setVisibleSums(allPartialSums.slice(0, newIndex));
    }
  }, [currentIndex, allPartialSums, maxTerms]);

  // Reset animation
  const reset = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(0);
    setVisibleSums([]);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  }, []);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds();
    const canvasDims = { width: canvas.width, height: canvas.height };
    const padding = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear canvas
    clearCanvas(ctx, canvasDims, colors.background);

    // Draw axes
    drawAxes(ctx, bounds, canvasDims, { showGrid: true }, colors);

    // Draw limit line if series converges
    if (selectedSeries.sum != null) {
      const sum = selectedSeries.sum;
      const { y: limitY } = valueToPixel(1, sum, bounds, canvasDims, padding);

      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(padding.left, limitY);
      ctx.lineTo(canvas.width - padding.right, limitY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Limit label
      ctx.fillStyle = colors.primary;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `S = ${sum.toFixed(4)}`, canvas.width - padding.right - 5, limitY - 8);
    }

    // Draw connection lines
    if (visibleSums.length > 1) {
      ctx.strokeStyle = `${colors.withinEpsilon}60`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();

      const first = valueToPixel(visibleSums[0].n, visibleSums[0].value, bounds, canvasDims, padding);
      ctx.moveTo(first.x, first.y);

      for (let i = 1; i < visibleSums.length; i++) {
        const pos = valueToPixel(visibleSums[i].n, visibleSums[i].value, bounds, canvasDims, padding);
        ctx.lineTo(pos.x, pos.y);
      }
      ctx.stroke();
    }

    // Draw partial sum points
    for (let i = 0; i < visibleSums.length; i++) {
      const sum = visibleSums[i];
      const { x, y } = valueToPixel(sum.n, sum.value, bounds, canvasDims, padding);

      // Skip if outside canvas
      if (y < padding.top || y > canvas.height - padding.bottom) continue;

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);

      // Color based on convergence
      if (selectedSeries.isConvergent && selectedSeries.sum != null) {
        const distToLimit = Math.abs(sum.value - selectedSeries.sum);
        ctx.fillStyle = distToLimit < 0.1 ? colors.withinEpsilon : colors.outsideEpsilon;
      } else {
        ctx.fillStyle = colors.outsideEpsilon;
      }
      ctx.fill();

      // Highlight current term
      if (i === visibleSums.length - 1) {
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw current info
    if (visibleSums.length > 0) {
      const currentSum = visibleSums[visibleSums.length - 1];
      ctx.fillStyle = colors.text;
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, `n = ${currentSum.n}, Sₙ = ${currentSum.value.toFixed(6)}`,
        padding.left + 10,
        padding.top + 20
      );

      if (selectedSeries.sum != null) {
        const error = Math.abs(currentSum.value - selectedSeries.sum);
        fillMathText(ctx, `|Sₙ - S| = ${error.toFixed(6)}`,
          padding.left + 10,
          padding.top + 40
        );
      }
    }
  }, [visibleSums, selectedSeries, isDarkMode, getBounds]);

  const allSeries = [...CONVERGENT_SERIES.slice(0, 4), ...DIVERGENT_SERIES.slice(0, 2)];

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
      <div className="flex flex-wrap items-center gap-4">
        {/* Playback controls */}
        <div className="flex items-center gap-2">
          <ActionButton
            primary
            tone="teal"
            size="default"
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={currentIndex >= maxTerms}
            className="gap-2"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </ActionButton>

          <ToggleButton
            pressed={isPlaying || currentIndex >= maxTerms}
            onPressedChange={() => stepForward()}
            size="default"
            disabled={isPlaying || currentIndex >= maxTerms}
            className="gap-2"
          >
            <SkipForward className="w-4 h-4" />
            <span>Step</span>
          </ToggleButton>

          <ActionButton onClick={reset} size="default" className="gap-2">
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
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

        {/* Progress */}
        <span className="text-sm text-muted-foreground">
          Term {currentIndex} / {maxTerms}
        </span>
      </div>

      {/* Series selector */}
      <div>
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select Series:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {allSeries.map((series) => (
            <ToggleButton
              pressed={selectedSeries.id === series.id}
              onPressedChange={() => setSelectedSeries(series)}
              tone="teal"
              size="default"
              key={series.id}
            >
              <span className="font-mono"><MathText>{series.name}</MathText></span>
              <span className={`text-xs ml-1 ${series.isConvergent ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {series.isConvergent ? '✓' : '✗'}
              </span>
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Series info */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          <MathText>{selectedSeries.name}</MathText>
        </h4>
        <p className="text-sm text-teal-800 dark:text-teal-200">
          {selectedSeries.description}
        </p>
        {selectedSeries.isConvergent && selectedSeries.sum != null && (
          <p className="text-sm text-teal-700 dark:text-teal-300 mt-2">
            <strong>Sum:</strong> S = <MathText>{selectedSeries.sum.toFixed(6)}</MathText>
            {selectedSeries.sum === Math.LN2 && ' = ln(2)'}
            {Math.abs(selectedSeries.sum - Math.PI * Math.PI / 6) < 0.0001 && ' = π²/6'}
          </p>
        )}
        {!selectedSeries.isConvergent && (
          <p className="text-sm text-red-600 dark:text-red-400 mt-2">
            <strong>Divergent:</strong> The partial sums grow without bound
          </p>
        )}
      </div>
    </div>
  );
}
