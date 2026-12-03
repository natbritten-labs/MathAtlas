'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Layers, AlertTriangle, CheckCircle } from 'lucide-react';
import {
  FUNCTION_SEQUENCE_EXAMPLES,
  FunctionSequenceExample,
  sampleFunctionSequence,
  sampleLimitFunction,
  supNormDifference,
  findUniformN,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo comparing pointwise vs uniform convergence
 */
export function UniformConvergenceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedSeq, setSelectedSeq] = useState<FunctionSequenceExample>(
    FUNCTION_SEQUENCE_EXAMPLES[0]
  );
  const [n, setN] = useState(5);
  const [epsilon, setEpsilon] = useState(0.1);
  const [showEpsilonBand, setShowEpsilonBand] = useState(true);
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

  // Sample functions
  const fnPoints = useMemo(() => {
    return sampleFunctionSequence(selectedSeq, n, 300);
  }, [selectedSeq, n]);

  const limitPoints = useMemo(() => {
    return sampleLimitFunction(selectedSeq, 300);
  }, [selectedSeq]);

  // Calculate sup norm difference
  const supDiff = useMemo(() => {
    return supNormDifference(selectedSeq, n);
  }, [selectedSeq, n]);

  // Calculate uniform N
  const uniformN = useMemo(() => {
    return findUniformN(selectedSeq, epsilon);
  }, [selectedSeq, epsilon]);

  // Is fₙ within epsilon band uniformly?
  const isWithinBand = supDiff < epsilon;

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const [xMin, xMax] = selectedSeq.domain;
    const allY = [...fnPoints.map((p) => p.y), ...limitPoints.map((p) => p.y)];
    const yMin = Math.min(0, ...allY) - 0.1;
    const yMax = Math.max(1, ...allY) + 0.2;

    return { xMin: xMin - 0.05, xMax: xMax + 0.05, yMin, yMax };
  }, [fnPoints, limitPoints, selectedSeq]);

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
    for (let x = Math.ceil(bounds.xMin * 4) / 4; x <= bounds.xMax; x += 0.25) {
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

    // Draw epsilon band around limit
    if (showEpsilonBand && limitPoints.length > 0) {
      ctx.fillStyle = isDarkMode ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.1)';
      ctx.beginPath();

      // Upper bound of epsilon band
      for (let i = 0; i < limitPoints.length; i++) {
        const pt = limitPoints[i];
        const { px, py } = valueToPixel(pt.x, pt.y + epsilon, bounds, width, height);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      // Lower bound (reverse)
      for (let i = limitPoints.length - 1; i >= 0; i--) {
        const pt = limitPoints[i];
        const { px, py } = valueToPixel(pt.x, pt.y - epsilon, bounds, width, height);
        ctx.lineTo(px, py);
      }

      ctx.closePath();
      ctx.fill();

      // Draw epsilon band boundaries
      ctx.strokeStyle = '#dc262680';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      ctx.beginPath();
      for (let i = 0; i < limitPoints.length; i++) {
        const pt = limitPoints[i];
        const { px, py } = valueToPixel(pt.x, pt.y + epsilon, bounds, width, height);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < limitPoints.length; i++) {
        const pt = limitPoints[i];
        const { px, py } = valueToPixel(pt.x, pt.y - epsilon, bounds, width, height);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw limit function
    if (limitPoints.length > 0) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const pt of limitPoints) {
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
    }

    // Draw fₙ
    ctx.strokeStyle = isWithinBand ? '#22c55e' : '#14b8a6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of fnPoints) {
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
    fillMathText(ctx, `n = ${n}`, pad.left + 10, pad.top + 15);
    fillMathText(ctx, `‖fₙ - f‖∞ = ${supDiff.toFixed(4)}`, pad.left + 10, pad.top + 30);

    // Convergence status indicator
    ctx.fillStyle = isWithinBand ? '#22c55e' : '#f59e0b';
    ctx.font = 'bold 11px sans-serif';
    fillMathText(ctx, isWithinBand ? '✓ Within ε-band' : '✗ Outside ε-band',
      pad.left + 10,
      pad.top + 48
    );
  }, [selectedSeq, n, fnPoints, limitPoints, epsilon, showEpsilonBand, supDiff, isWithinBand, isDarkMode, getBounds, valueToPixel]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={350}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sequence selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function Sequence:
            </label>
            <div className="space-y-2">
              {FUNCTION_SEQUENCE_EXAMPLES.slice(0, 4).map((seq) => (
                <button
                  key={seq.id}
                  onClick={() => {
                    setSelectedSeq(seq);
                    setN(5);
                  }}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left ${
                    selectedSeq.id === seq.id
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950 text-teal-900 dark:text-teal-100'
                      : 'border-border text-foreground/80 hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono"><MathText>{seq.name}</MathText></span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        seq.convergenceType === 'uniform'
                          ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                          : 'bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {seq.convergenceType === 'uniform' ? 'Uniform' : 'Pointwise only'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Parameters */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              n = {n}
            </label>
            <RangeInput
              min={1}
              max={100}
              step={1}
              value={n}
              onChange={(e) => setN(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              ε = <MathText>{epsilon.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={0.01}
              max={0.5}
              step={0.01}
              value={epsilon}
              onChange={(e) => setEpsilon(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showEpsilonBand}
              onChange={(e) => setShowEpsilonBand(e.target.checked)}
              className="accent-red-500"
            />
            Show ε-band around limit
          </label>

          {/* Uniform convergence status */}
          <div
            className={`rounded-lg p-3 border ${
              selectedSeq.convergenceType === 'uniform'
                ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
                : 'bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {selectedSeq.convergenceType === 'uniform' ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              )}
              <span
                className={`font-medium ${
                  selectedSeq.convergenceType === 'uniform'
                    ? 'text-green-800 dark:text-green-200'
                    : 'text-amber-800 dark:text-amber-200'
                }`}
              >
                {selectedSeq.convergenceType === 'uniform'
                  ? 'Converges Uniformly'
                  : 'Pointwise Only'}
              </span>
            </div>
            <p className="text-sm mt-1 text-muted-foreground">
              {selectedSeq.convergenceType === 'uniform' ? (
                <>For ε = <MathText>{epsilon.toFixed(2)}</MathText>, uniform N = {uniformN ?? '> 1000'}</>
              ) : (
                <>sup|fₙ(x) - f(x)| does not → 0; no uniform N exists</>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          <Layers className="w-4 h-4 inline mr-2" />
          Uniform Convergence
        </h4>
        <div className="text-sm text-teal-800 dark:text-teal-200 space-y-2">
          <p>
            fₙ → f <strong>uniformly</strong> if the same N works for all x simultaneously:
          </p>
          <p className="font-mono bg-card p-2 rounded">
            ∀ε {'>'} 0, ∃N such that n ≥ N ⟹ sup|fₙ(x) - f(x)| {'<'} ε
          </p>
          <p>
            Equivalently: <strong>‖fₙ - f‖∞ → 0</strong> as n → ∞.
          </p>
          <p className="mt-2">
            <strong>Key insight:</strong> Uniform convergence means the entire graph of fₙ
            eventually fits inside an ε-tube around the limit function.
          </p>
        </div>
      </div>
    </div>
  );
}
