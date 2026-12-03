'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import {
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

interface PreservationExample {
  id: string;
  name: string;
  fn: (x: number, n: number) => number;
  limit: (x: number) => number;
  domain: [number, number];
  fnContinuous: boolean;
  limitContinuous: boolean;
  convergenceType: 'uniform' | 'pointwise-only';
  explanation: string;
}

const PRESERVATION_EXAMPLES: PreservationExample[] = [
  {
    id: 'xn',
    name: 'fₙ(x) = xⁿ on [0,1]',
    fn: (x, n) => Math.pow(x, n),
    limit: (x) => (x < 1 ? 0 : 1),
    domain: [0, 1],
    fnContinuous: true,
    limitContinuous: false,
    convergenceType: 'pointwise-only',
    explanation: 'Each fₙ is continuous, but the limit has a jump discontinuity at x=1. Pointwise convergence does NOT preserve continuity.',
  },
  {
    id: 'sin-over-n',
    name: 'fₙ(x) = sin(x)/n',
    fn: (x, n) => Math.sin(x) / n,
    limit: () => 0,
    domain: [0, 2 * Math.PI],
    fnContinuous: true,
    limitContinuous: true,
    convergenceType: 'uniform',
    explanation: 'Uniform convergence preserves continuity: each fₙ is continuous, and so is the limit f(x) = 0.',
  },
  {
    id: 'nx-exp',
    name: 'fₙ(x) = nxe^(-nx²)',
    fn: (x, n) => n * x * Math.exp(-n * x * x),
    limit: (x) => (x === 0 ? 0 : 0),
    domain: [0, 2],
    fnContinuous: true,
    limitContinuous: true,
    convergenceType: 'pointwise-only',
    explanation: 'Despite pointwise convergence to the continuous function f=0, the integrals don\'t match! ∫fₙ ≠ ∫f.',
  },
  {
    id: 'indicator',
    name: 'fₙ(x) = 1_{[0,1/n]}(x)',
    fn: (x, n) => (x >= 0 && x <= 1 / n ? 1 : 0),
    limit: (x) => (x === 0 ? 1 : 0),
    domain: [0, 1],
    fnContinuous: false,
    limitContinuous: false,
    convergenceType: 'pointwise-only',
    explanation: 'Indicator functions. Each fₙ is discontinuous, and so is the limit (not a counterexample, just illustrative).',
  },
];

/**
 * Demo showing when uniform convergence preserves properties
 */
export function LimitPreservationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedExample, setSelectedExample] = useState<PreservationExample>(PRESERVATION_EXAMPLES[0]);
  const [n, setN] = useState(5);
  const [showLimit, setShowLimit] = useState(true);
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
    const [a, b] = selectedExample.domain;
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= 300; i++) {
      const x = a + (i / 300) * (b - a);
      const y = selectedExample.fn(x, n);
      if (isFinite(y)) points.push({ x, y });
    }
    return points;
  }, [selectedExample, n]);

  const limitPoints = useMemo(() => {
    const [a, b] = selectedExample.domain;
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= 300; i++) {
      const x = a + (i / 300) * (b - a);
      const y = selectedExample.limit(x);
      if (isFinite(y)) points.push({ x, y });
    }
    return points;
  }, [selectedExample]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const [xMin, xMax] = selectedExample.domain;
    const allY = [...fnPoints.map((p) => p.y), ...limitPoints.map((p) => p.y)];
    const yMin = Math.min(0, ...allY) - 0.1;
    const yMax = Math.max(1, ...allY) + 0.2;

    return { xMin: xMin - 0.05, xMax: xMax + 0.05, yMin, yMax };
  }, [fnPoints, limitPoints, selectedExample]);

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
    for (let x = 0; x <= bounds.xMax; x += 0.5) {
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

    // Draw limit function
    if (showLimit && limitPoints.length > 0) {
      ctx.strokeStyle = selectedExample.limitContinuous ? '#22c55e' : '#dc2626';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      let started = false;
      let prevY = limitPoints[0]?.y;

      for (let i = 0; i < limitPoints.length; i++) {
        const pt = limitPoints[i];
        const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);

        // Detect discontinuity
        if (i > 0 && Math.abs(pt.y - prevY) > 0.5) {
          started = false;
        }

        if (py >= pad.top && py <= height - pad.bottom) {
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        prevY = pt.y;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw fₙ
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    let prevY = fnPoints[0]?.y;

    for (let i = 0; i < fnPoints.length; i++) {
      const pt = fnPoints[i];
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);

      // Detect discontinuity
      if (i > 0 && Math.abs(pt.y - prevY) > 0.5) {
        started = false;
      }

      if (py >= pad.top && py <= height - pad.bottom) {
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      prevY = pt.y;
    }
    ctx.stroke();

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `n = ${n}`, pad.left + 10, pad.top + 15);

    // Continuity indicators
    ctx.font = '11px sans-serif';
    ctx.fillStyle = selectedExample.fnContinuous ? '#22c55e' : '#dc2626';
    fillMathText(ctx, `fₙ: ${selectedExample.fnContinuous ? 'continuous' : 'discontinuous'}`, pad.left + 10, pad.top + 32);

    if (showLimit) {
      ctx.fillStyle = selectedExample.limitContinuous ? '#22c55e' : '#dc2626';
      fillMathText(ctx, `f: ${selectedExample.limitContinuous ? 'continuous' : 'discontinuous'}`, pad.left + 10, pad.top + 47);
    }
  }, [selectedExample, n, fnPoints, limitPoints, showLimit, isDarkMode, getBounds, valueToPixel]);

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
        {/* Example selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Example:
            </label>
            <div className="space-y-2">
              {PRESERVATION_EXAMPLES.map((ex) => (
                <ToggleButton
                  pressed={selectedExample.id === ex.id}
                  onPressedChange={() => {
                    setSelectedExample(ex);
                    setN(5);
                  }}
                  tone="teal"
                  size="default"
                  key={ex.id}
                  className="w-full text-left"
                >
                  <span className="font-mono text-xs"><MathText>{ex.name}</MathText></span>
                </ToggleButton>
              ))}
            </div>
          </div>
        </div>

        {/* Parameters and info */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              n = {n}
            </label>
            <RangeInput
              min={1}
              max={50}
              step={1}
              value={n}
              onChange={(e) => setN(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showLimit}
              onChange={(e) => setShowLimit(e.target.checked)}
              className="accent-teal-500"
            />
            Show limit function
          </label>

          {/* Status cards */}
          <div className="grid grid-cols-2 gap-2">
            <div
              className={`rounded-lg p-2 border ${
                selectedExample.fnContinuous
                  ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
                  : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
              }`}
            >
              {selectedExample.fnContinuous ? (
                <CheckCircle className="w-4 h-4 text-green-500 inline mr-1" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500 inline mr-1" />
              )}
              <span className="text-xs">fₙ continuous</span>
            </div>
            <div
              className={`rounded-lg p-2 border ${
                selectedExample.limitContinuous
                  ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
                  : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
              }`}
            >
              {selectedExample.limitContinuous ? (
                <CheckCircle className="w-4 h-4 text-green-500 inline mr-1" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500 inline mr-1" />
              )}
              <span className="text-xs">f continuous</span>
            </div>
          </div>

          {/* Explanation */}
          <div className="bg-muted/50 rounded-lg p-3 border border-border">
            <p className="text-sm text-foreground/80"><MathText>{selectedExample.explanation}</MathText></p>
          </div>
        </div>
      </div>

      {/* Theorem */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Uniform Convergence Preserves Continuity
        </h4>
        <div className="text-sm text-teal-800 dark:text-teal-200 space-y-2">
          <p>
            <strong>Theorem:</strong> If fₙ → f uniformly and each fₙ is continuous, then f is continuous.
          </p>
          <p>
            The converse is <em>false</em>: pointwise convergence of continuous functions can yield
            a discontinuous limit (as seen with fₙ(x) = xⁿ).
          </p>
          <p className="font-mono bg-card p-2 rounded text-xs">
            Proof idea: Given ε, find N so ‖fₙ - f‖∞ {'<'} ε/3, then use continuity of fₙ.
          </p>
        </div>
      </div>
    </div>
  );
}
