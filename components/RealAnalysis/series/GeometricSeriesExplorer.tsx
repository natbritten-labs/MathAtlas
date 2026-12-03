'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  createGeometricSeries,
  computePartialSums,
  drawAxes,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive geometric series Σrⁿ with adjustable ratio
 */
export function GeometricSeriesExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(0.5);
  const [numTerms, setNumTerms] = useState(30);
  const [showTerms, setShowTerms] = useState(true);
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

  // Create geometric series based on ratio
  const series = useMemo(() => createGeometricSeries(ratio), [ratio]);

  // Compute partial sums
  const partialSums = useMemo(
    () => computePartialSums(series, numTerms),
    [series, numTerms]
  );

  // Individual terms for visualization
  const terms = useMemo(() => {
    const t = [];
    for (let n = 1; n <= numTerms; n++) {
      t.push({ n, value: series.termGenerator(n) });
    }
    return t;
  }, [series, numTerms]);

  // Calculate bounds for the plot
  const getBounds = useMemo((): PlotBounds => {
    const sumValues = partialSums.map((s) => s.value).filter((v) => isFinite(v) && Math.abs(v) < 1000);
    const termValues = showTerms ? terms.map((t) => t.value).filter((v) => isFinite(v) && Math.abs(v) < 1000) : [];

    const allValues = [...sumValues, ...termValues];
    if (series.sum != null && Math.abs(series.sum) < 1000) {
      allValues.push(series.sum);
    }
    allValues.push(0);

    const minVal = Math.min(...allValues);
    const maxVal = Math.max(...allValues);
    const range = maxVal - minVal || 1;
    const yPadding = range * 0.15;

    return {
      xMin: 0,
      xMax: numTerms + 5,
      yMin: Math.max(minVal - yPadding, -50),
      yMax: Math.min(maxVal + yPadding, 50),
    };
  }, [partialSums, terms, series.sum, numTerms, showTerms]);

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

    // Draw theoretical sum line if convergent
    if (series.isConvergent && series.sum != null) {
      const sum = series.sum;
      const { y: sumY } = valueToPixel(1, sum, bounds, canvasDims, padding);

      if (sumY >= padding.top && sumY <= canvas.height - padding.bottom) {
        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.moveTo(padding.left, sumY);
        ctx.lineTo(canvas.width - padding.right, sumY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sum label
        ctx.fillStyle = colors.primary;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        fillMathText(ctx, `S = ${sum.toFixed(4)}`, canvas.width - padding.right - 5, sumY - 8);
      }
    }

    // Draw individual terms if enabled
    if (showTerms) {
      // Term connection line
      ctx.strokeStyle = `${colors.outsideEpsilon}40`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      let started = false;
      for (const term of terms) {
        const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);
        if (y >= padding.top && y <= canvas.height - padding.bottom) {
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      ctx.stroke();

      // Term points
      for (const term of terms) {
        const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);
        if (y < padding.top || y > canvas.height - padding.bottom) continue;

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fillStyle = `${colors.outsideEpsilon}80`;
        ctx.fill();
      }
    }

    // Draw partial sums connection line
    ctx.strokeStyle = `${colors.withinEpsilon}80`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (const sum of partialSums) {
      const { x, y } = valueToPixel(sum.n, sum.value, bounds, canvasDims, padding);
      if (y >= padding.top && y <= canvas.height - padding.bottom) {
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }
    ctx.stroke();

    // Draw partial sum points
    for (const sum of partialSums) {
      const { x, y } = valueToPixel(sum.n, sum.value, bounds, canvasDims, padding);
      if (y < padding.top || y > canvas.height - padding.bottom) continue;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fillStyle = colors.withinEpsilon;
      ctx.fill();
    }

    // Draw info
    ctx.fillStyle = colors.text;
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `r = ${ratio.toFixed(2)}`, padding.left + 10, padding.top + 20);

    if (series.isConvergent && series.sum != null) {
      ctx.fillStyle = colors.withinEpsilon;
      fillMathText(ctx, `Sum → ${series.sum.toFixed(4)}`, padding.left + 10, padding.top + 40);
    } else {
      ctx.fillStyle = colors.outsideEpsilon;
      ctx.fillText('Diverges!', padding.left + 10, padding.top + 40);
    }
  }, [ratio, numTerms, showTerms, isDarkMode, series, partialSums, terms, getBounds]);

  // Quick presets
  const presets = [
    { r: 0.5, label: 'r = 1/2' },
    { r: 0.9, label: 'r = 0.9' },
    { r: -0.5, label: 'r = -1/2' },
    { r: -0.8, label: 'r = -0.8' },
    { r: 1.0, label: 'r = 1' },
    { r: 1.5, label: 'r = 3/2' },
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
        {/* Left: Ratio control */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-foreground/80">
                Ratio (r): <MathText>{ratio.toFixed(2)}</MathText>
              </label>
              <span className={`text-sm font-medium ${Math.abs(ratio) < 1 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                |r| = <MathText>{Math.abs(ratio).toFixed(2)}</MathText> {Math.abs(ratio) < 1 ? '< 1 ✓' : '≥ 1 ✗'}
              </span>
            </div>
            <RangeInput
              min={-1.5}
              max={1.5}
              step={0.05}
              value={ratio}
              onChange={(e) => setRatio(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>-1.5</span>
              <span>0</span>
              <span>1.5</span>
            </div>
          </div>

          {/* Presets */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Quick presets:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {presets.map((preset) => (
                <ToggleButton
                  pressed={Math.abs(ratio - preset.r) < 0.01}
                  onPressedChange={() => setRatio(preset.r)}
                  tone="teal"
                  size="default"
                  key={preset.r}
                >
                  <MathText>{preset.label}</MathText>
                </ToggleButton>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Display options */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of terms: {numTerms}
            </label>
            <RangeInput
              min={10}
              max={60}
              step={5}
              value={numTerms}
              onChange={(e) => setNumTerms(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showTerms}
              onChange={(e) => setShowTerms(e.target.checked)}
              className="rounded text-teal-500 focus:ring-teal-500"
            />
            <span className="text-sm text-foreground/80">
              Show individual terms (aₙ = rⁿ)
            </span>
          </label>
        </div>
      </div>

      {/* Formula and explanation */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Geometric Series Formula
        </h4>
        <p className="text-sm font-mono text-teal-800 dark:text-teal-200 bg-card p-2 rounded mb-3">
          Σ rⁿ = r + r² + r³ + ... = r / (1 - r) when |r| {'<'} 1
        </p>
        <p className="text-sm text-teal-700 dark:text-teal-300">
          {Math.abs(ratio) < 1 ? (
            <>
              With r = <MathText>{ratio.toFixed(2)}</MathText>, the sum converges to{' '}
              <strong><MathText>{(ratio / (1 - ratio)).toFixed(4)}</MathText></strong>
            </>
          ) : Math.abs(ratio) === 1 ? (
            <>
              With |r| = 1, the series diverges (terms don&apos;t decrease)
            </>
          ) : (
            <>
              With |r| = <MathText>{Math.abs(ratio).toFixed(2)}</MathText> {'>'} 1, the series diverges (terms grow unboundedly)
            </>
          )}
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500"></div>
          <span className="text-foreground/80">Partial sums Sₙ</span>
        </div>
        {showTerms && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-400 opacity-50"></div>
            <span className="text-foreground/80">Individual terms aₙ</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-teal-500"></div>
          <span className="text-foreground/80">Limit (if convergent)</span>
        </div>
      </div>
    </div>
  );
}
