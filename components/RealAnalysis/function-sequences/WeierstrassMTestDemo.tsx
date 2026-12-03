'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { CheckCircle, TrendingUp } from 'lucide-react';
import {
  WEIERSTRASS_M_EXAMPLES,
  SeriesOfFunctionsExample,
  samplePartialSums,
  partialMSum,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo for the Weierstrass M-test
 */
export function WeierstrassMTestDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedSeries, setSelectedSeries] = useState<SeriesOfFunctionsExample>(
    WEIERSTRASS_M_EXAMPLES[0]
  );
  const [N, setN] = useState(10);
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

  // Sample partial sums at different N values
  const partialSumPoints = useMemo(() => {
    return samplePartialSums(selectedSeries, N, 200);
  }, [selectedSeries, N]);

  // Calculate M-series partial sum
  const mSeriesSum = useMemo(() => {
    return partialMSum(selectedSeries, N);
  }, [selectedSeries, N]);

  // Calculate individual M_n values
  const mValues = useMemo(() => {
    const vals: { n: number; M: number }[] = [];
    for (let n = 1; n <= Math.min(N, 15); n++) {
      vals.push({ n, M: selectedSeries.bound(n) });
    }
    return vals;
  }, [selectedSeries, N]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const [xMin, xMax] = selectedSeries.domain;
    const allY = partialSumPoints.map((p) => p.y);
    const yMin = Math.min(0, ...allY) - 0.1;
    const yMax = Math.max(1, ...allY) + 0.2;

    return { xMin: xMin - 0.1, xMax: xMax + 0.1, yMin, yMax };
  }, [partialSumPoints, selectedSeries]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (x: number, y: number, bounds: PlotBounds, width: number, height: number) => {
      const pad = { left: 50, right: 20, top: 30, bottom: 40 };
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
    const pad = { left: 50, right: 20, top: 30, bottom: 40 };

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;
    for (let x = 0; x <= bounds.xMax; x += Math.PI / 4) {
      const { px } = valueToPixel(x, 0, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, height - pad.bottom);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    const { py: xAxisY } = valueToPixel(0, 0, bounds, width, height);
    ctx.beginPath();
    ctx.moveTo(pad.left, xAxisY);
    ctx.lineTo(width - pad.right, xAxisY);
    ctx.stroke();

    const { px: yAxisX } = valueToPixel(0, 0, bounds, width, height);
    if (yAxisX >= pad.left) {
      ctx.beginPath();
      ctx.moveTo(yAxisX, pad.top);
      ctx.lineTo(yAxisX, height - pad.bottom);
      ctx.stroke();
    }

    // Draw partial sum
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of partialSumPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
      if (py >= pad.top && py <= height - pad.bottom) {
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
    }
    ctx.stroke();

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `S_${N}(x) = Σᵢ₌₁ⁿ aᵢ(x)`, pad.left + 10, pad.top + 15);
    fillMathText(ctx, `Σᵢ₌₁ⁿ Mᵢ = ${mSeriesSum.toFixed(6)}`, pad.left + 10, pad.top + 30);

    // X-axis labels
    ctx.textAlign = 'center';
    ctx.font = '10px sans-serif';
    for (let k = 0; k <= 2; k++) {
      const x = k * Math.PI;
      const { px } = valueToPixel(x, 0, bounds, width, height);
      fillMathText(ctx, k === 0 ? '0' : k === 1 ? 'π' : '2π', px, height - pad.bottom + 15);
    }
  }, [selectedSeries, N, partialSumPoints, mSeriesSum, isDarkMode, getBounds, valueToPixel]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={300}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Series selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Series:
            </label>
            <div className="space-y-2">
              {WEIERSTRASS_M_EXAMPLES.map((series) => (
                <ToggleButton
                  pressed={selectedSeries.id === series.id}
                  onPressedChange={() => {
                    setSelectedSeries(series);
                    setN(10);
                  }}
                  tone="teal"
                  size="default"
                  key={series.id}
                  className="w-full text-left"
                >
                  <span className="font-mono"><MathText>{series.name}</MathText></span>
                </ToggleButton>
              ))}
            </div>
          </div>

          <p className="text-sm text-muted-foreground"><MathText>{selectedSeries.description}</MathText></p>
        </div>

        {/* Parameters and M-values */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              N = {N} terms
            </label>
            <RangeInput
              min={1}
              max={50}
              step={1}
              value={N}
              onChange={(e) => setN(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* M-series display */}
          <div className="bg-muted/50 rounded-lg p-3 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-teal-500" />
              <span className="text-sm font-medium text-foreground/80">
                Bound Series Mₙ
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1 text-xs font-mono">
              {mValues.slice(0, 10).map((v) => (
                <div key={v.n} className="text-center text-muted-foreground">
                  <div className="text-gray-500">M{v.n}</div>
                  <div><MathText>{v.M.toFixed(3)}</MathText></div>
                </div>
              ))}
            </div>
            <div className="mt-2 text-sm text-foreground/80">
              Σ Mₙ = <strong><MathText>{mSeriesSum.toFixed(6)}</MathText></strong>
              {selectedSeries.boundSeriesConverges && (
                <span className="text-green-600 dark:text-green-400 ml-2">(converges)</span>
              )}
            </div>
          </div>

          {/* Convergence indicator */}
          <div className="bg-green-50 dark:bg-green-950 rounded-lg p-3 border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="font-medium text-green-800 dark:text-green-200">
                Uniformly Convergent
              </span>
            </div>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              Since Σ Mₙ converges, the M-test guarantees uniform convergence of Σ aₙ(x).
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Weierstrass M-Test
        </h4>
        <div className="text-sm text-teal-800 dark:text-teal-200 space-y-2">
          <p>
            <strong>Theorem:</strong> Let Σ aₙ(x) be a series of functions on a domain D. If there
            exist constants Mₙ such that:
          </p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>|aₙ(x)| ≤ Mₙ for all x ∈ D and all n</li>
            <li>Σ Mₙ converges</li>
          </ol>
          <p>Then Σ aₙ(x) converges uniformly (and absolutely) on D.</p>
          <p className="font-mono bg-card p-2 rounded text-xs mt-2">
            Key idea: The Mₙ bound the functions uniformly, letting us control convergence
            independently of x.
          </p>
        </div>
      </div>
    </div>
  );
}
