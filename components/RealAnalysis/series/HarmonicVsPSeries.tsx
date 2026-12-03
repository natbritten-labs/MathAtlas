'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  createPSeries,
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
 * Visualize divergence of Σ1/n vs convergence of Σ1/n^p for p > 1
 */
export function HarmonicVsPSeries() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pValue, setPValue] = useState(2);
  const [numTerms, setNumTerms] = useState(50);
  const [showHarmonic, setShowHarmonic] = useState(true);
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

  // Create series
  const harmonicSeries = useMemo(() => createPSeries(1), []);
  const pSeries = useMemo(() => createPSeries(pValue), [pValue]);

  // Compute partial sums
  const harmonicSums = useMemo(
    () => computePartialSums(harmonicSeries, numTerms),
    [harmonicSeries, numTerms]
  );
  const pSeriesSums = useMemo(
    () => computePartialSums(pSeries, numTerms),
    [pSeries, numTerms]
  );

  // Calculate bounds
  const getBounds = useMemo((): PlotBounds => {
    const allValues = [
      ...pSeriesSums.map((s) => s.value),
      ...(showHarmonic ? harmonicSums.map((s) => s.value) : []),
    ].filter((v) => isFinite(v));

    const minVal = Math.min(...allValues, 0);
    const maxVal = Math.max(...allValues, 1);
    const range = maxVal - minVal || 1;

    return {
      xMin: 0,
      xMax: numTerms + 5,
      yMin: minVal - range * 0.1,
      yMax: maxVal + range * 0.15,
    };
  }, [harmonicSums, pSeriesSums, showHarmonic, numTerms]);

  // Estimate p-series sum for p > 1 (using computed partial sums)
  const estimatedPSum = pSeriesSums.length > 0 ? pSeriesSums[pSeriesSums.length - 1].value : 0;

  // Known values for certain p
  const knownSums: Record<number, string> = {
    2: `π²/6 ≈ ${(Math.PI * Math.PI / 6).toFixed(4)}`,
    4: `π⁴/90 ≈ ${(Math.pow(Math.PI, 4) / 90).toFixed(4)}`,
    6: `π⁶/945 ≈ ${(Math.pow(Math.PI, 6) / 945).toFixed(4)}`,
  };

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

    // Draw harmonic series if enabled (in red/orange to show divergence)
    if (showHarmonic) {
      // Connection line
      ctx.strokeStyle = `${colors.outsideEpsilon}80`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const firstH = valueToPixel(harmonicSums[0].n, harmonicSums[0].value, bounds, canvasDims, padding);
      ctx.moveTo(firstH.x, firstH.y);
      for (let i = 1; i < harmonicSums.length; i++) {
        const pos = valueToPixel(harmonicSums[i].n, harmonicSums[i].value, bounds, canvasDims, padding);
        ctx.lineTo(pos.x, pos.y);
      }
      ctx.stroke();

      // Points
      for (const sum of harmonicSums) {
        const { x, y } = valueToPixel(sum.n, sum.value, bounds, canvasDims, padding);
        if (y < padding.top || y > canvas.height - padding.bottom) continue;

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fillStyle = colors.outsideEpsilon;
        ctx.fill();
      }
    }

    // Draw p-series (in green to show convergence when p > 1)
    const pColor = pValue > 1 ? colors.withinEpsilon : colors.outsideEpsilon;

    // Connection line
    ctx.strokeStyle = `${pColor}80`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const firstP = valueToPixel(pSeriesSums[0].n, pSeriesSums[0].value, bounds, canvasDims, padding);
    ctx.moveTo(firstP.x, firstP.y);
    for (let i = 1; i < pSeriesSums.length; i++) {
      const pos = valueToPixel(pSeriesSums[i].n, pSeriesSums[i].value, bounds, canvasDims, padding);
      ctx.lineTo(pos.x, pos.y);
    }
    ctx.stroke();

    // Points
    for (const sum of pSeriesSums) {
      const { x, y } = valueToPixel(sum.n, sum.value, bounds, canvasDims, padding);
      if (y < padding.top || y > canvas.height - padding.bottom) continue;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fillStyle = pColor;
      ctx.fill();
    }

    // Draw limit line for p-series if p > 1
    if (pValue > 1) {
      const { y: limitY } = valueToPixel(1, estimatedPSum, bounds, canvasDims, padding);

      if (limitY >= padding.top && limitY <= canvas.height - padding.bottom) {
        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(padding.left, limitY);
        ctx.lineTo(canvas.width - padding.right, limitY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';

    if (showHarmonic) {
      ctx.fillStyle = colors.outsideEpsilon;
      ctx.fillText('Σ1/n (diverges)', padding.left + 10, padding.top + 20);
    }

    ctx.fillStyle = pColor;
    fillMathText(ctx, `Σ1/n^${pValue} (${pValue > 1 ? 'converges' : pValue === 1 ? 'diverges' : 'diverges'})`,
      padding.left + 10,
      padding.top + (showHarmonic ? 40 : 20)
    );
  }, [harmonicSums, pSeriesSums, pValue, showHarmonic, isDarkMode, getBounds, estimatedPSum]);

  // Presets for p
  const presets = [
    { p: 0.5, label: 'p = 1/2' },
    { p: 1, label: 'p = 1' },
    { p: 1.5, label: 'p = 3/2' },
    { p: 2, label: 'p = 2' },
    { p: 3, label: 'p = 3' },
    { p: 4, label: 'p = 4' },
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
        {/* Left: p value control */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-foreground/80">
                Exponent (p): <MathText>{pValue.toFixed(1)}</MathText>
              </label>
              <span className={`text-sm font-medium ${pValue > 1 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {pValue > 1 ? 'Converges (p > 1)' : pValue === 1 ? 'Diverges (p = 1)' : 'Diverges (p < 1)'}
              </span>
            </div>
            <RangeInput
              min={0.5}
              max={4}
              step={0.1}
              value={pValue}
              onChange={(e) => setPValue(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Presets */}
          <div className="grid grid-cols-3 gap-2">
            {presets.map((preset) => (
              <ToggleButton
                pressed={Math.abs(pValue - preset.p) < 0.01}
                onPressedChange={() => setPValue(preset.p)}
                tone="teal"
                size="default"
                key={preset.p}
              >
                <MathText>{preset.label}</MathText>
              </ToggleButton>
            ))}
          </div>
        </div>

        {/* Right: Display options */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of terms: {numTerms}
            </label>
            <RangeInput
              min={20}
              max={100}
              step={10}
              value={numTerms}
              onChange={(e) => setNumTerms(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showHarmonic}
              onChange={(e) => setShowHarmonic(e.target.checked)}
              className="rounded text-teal-500 focus:ring-teal-500"
            />
            <span className="text-sm text-foreground/80">
              Compare with harmonic series (Σ1/n)
            </span>
          </label>
        </div>
      </div>

      {/* Series info */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          p-Series: Σ 1/n<sup>p</sup>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-teal-800 dark:text-teal-200 font-mono mb-2">
              Converges if and only if p {'>'} 1
            </p>
            <ul className="text-teal-700 dark:text-teal-300 space-y-1 list-disc list-inside">
              <li>p = 1: Harmonic series (diverges!)</li>
              <li>p = 2: Basel problem (= π²/6)</li>
              <li>p = 3: Apéry&apos;s constant</li>
            </ul>
          </div>
          <div>
            <p className="text-teal-800 dark:text-teal-200 mb-2">
              <strong>Current (p = <MathText>{pValue.toFixed(1)}</MathText>):</strong>
            </p>
            {pValue > 1 ? (
              <p className="text-green-700 dark:text-green-300">
                Sum ≈ <MathText>{estimatedPSum.toFixed(4)}</MathText>
                {knownSums[pValue] && (
                  <span className="block text-xs mt-1">Exact: <MathText>{knownSums[pValue]}</MathText></span>
                )}
              </p>
            ) : (
              <p className="text-red-700 dark:text-red-300">
                Diverges! Sum of first {pSeriesSums.length} terms already ={' '}
                <MathText>{pSeriesSums[pSeriesSums.length - 1]?.value.toFixed(4)}</MathText>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className={`w-4 h-4 rounded-full ${pValue > 1 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
          <span className="text-foreground/80">Σ1/n^<MathText>{pValue.toFixed(1)}</MathText></span>
        </div>
        {showHarmonic && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500"></div>
            <span className="text-foreground/80">Σ1/n (harmonic)</span>
          </div>
        )}
      </div>
    </div>
  );
}
