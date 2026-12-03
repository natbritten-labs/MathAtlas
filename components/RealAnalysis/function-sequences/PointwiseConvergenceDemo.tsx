'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Target, Play, Pause } from 'lucide-react';
import {
  FUNCTION_SEQUENCE_EXAMPLES,
  FunctionSequenceExample,
  sampleFunctionSequence,
  sampleLimitFunction,
  findPointwiseN,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo for pointwise convergence of function sequences
 */
export function PointwiseConvergenceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  const [selectedSeq, setSelectedSeq] = useState<FunctionSequenceExample>(
    FUNCTION_SEQUENCE_EXAMPLES[0]
  );
  const [n, setN] = useState(1);
  const [selectedX, setSelectedX] = useState(0.5);
  const [epsilon, setEpsilon] = useState(0.1);
  const [isAnimating, setIsAnimating] = useState(false);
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
    const intervalMs = 400;

    const animate = (timestamp: number) => {
      if (timestamp - lastTime >= intervalMs) {
        lastTime = timestamp;
        setN((prev) => {
          if (prev >= 50) {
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
  }, [isAnimating]);

  // Sample the current function
  const fnPoints = useMemo(() => {
    return sampleFunctionSequence(selectedSeq, n, 300);
  }, [selectedSeq, n]);

  // Sample the limit function
  const limitPoints = useMemo(() => {
    return sampleLimitFunction(selectedSeq, 300);
  }, [selectedSeq]);

  // Calculate N for pointwise convergence at selectedX
  const pointwiseN = useMemo(() => {
    return findPointwiseN(selectedSeq, selectedX, epsilon);
  }, [selectedSeq, selectedX, epsilon]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const [xMin, xMax] = selectedSeq.domain;
    const allY = [...fnPoints.map((p) => p.y), ...limitPoints.map((p) => p.y)];
    const yMin = Math.min(0, ...allY) - 0.1;
    const yMax = Math.max(1, ...allY) + 0.1;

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
    for (let y = Math.ceil(bounds.yMin * 4) / 4; y <= bounds.yMax; y += 0.25) {
      const { py } = valueToPixel(0, y, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(width - pad.right, py);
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
    if (yAxisX >= pad.left && yAxisX <= width - pad.right) {
      ctx.beginPath();
      ctx.moveTo(yAxisX, pad.top);
      ctx.lineTo(yAxisX, height - pad.bottom);
      ctx.stroke();
    }

    // Draw limit function
    if (showLimit && limitPoints.length > 0) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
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
      ctx.setLineDash([]);
    }

    // Draw fₙ
    ctx.strokeStyle = '#14b8a6'; // teal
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

    // Draw selected x point
    const { px: xPx } = valueToPixel(selectedX, 0, bounds, width, height);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xPx, pad.top);
    ctx.lineTo(xPx, height - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Value at selectedX
    const fnAtX = selectedSeq.fn(selectedX, n);
    const limitAtX = selectedSeq.limit ? selectedSeq.limit(selectedX) : null;
    const { py: fnPy } = valueToPixel(selectedX, fnAtX, bounds, width, height);

    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.arc(xPx, fnPy, 6, 0, Math.PI * 2);
    ctx.fill();

    if (limitAtX !== null) {
      const { py: limPy } = valueToPixel(selectedX, limitAtX, bounds, width, height);

      // Epsilon band around limit
      const { py: epsTop } = valueToPixel(selectedX, limitAtX + epsilon, bounds, width, height);
      const { py: epsBot } = valueToPixel(selectedX, limitAtX - epsilon, bounds, width, height);

      ctx.fillStyle = isDarkMode ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.15)';
      ctx.fillRect(xPx - 20, epsTop, 40, epsBot - epsTop);

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(xPx, limPy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `n = ${n}`, pad.left + 10, pad.top + 15);
    fillMathText(ctx, `fₙ(${selectedX.toFixed(2)}) = ${fnAtX.toFixed(4)}`, pad.left + 10, pad.top + 30);
    if (limitAtX !== null) {
      fillMathText(ctx, `f(${selectedX.toFixed(2)}) = ${limitAtX.toFixed(4)}`, pad.left + 10, pad.top + 45);
    }

    // Legend
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(width - pad.right - 80, pad.top + 5, 15, 3);
    ctx.fillStyle = colors.text;
    ctx.font = '10px sans-serif';
    ctx.fillText('fₙ', width - pad.right - 60, pad.top + 10);

    if (showLimit) {
      ctx.strokeStyle = '#dc2626';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(width - pad.right - 80, pad.top + 20);
      ctx.lineTo(width - pad.right - 65, pad.top + 20);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colors.text;
      ctx.fillText('limit', width - pad.right - 60, pad.top + 23);
    }
  }, [selectedSeq, n, fnPoints, limitPoints, selectedX, epsilon, showLimit, isDarkMode, getBounds, valueToPixel]);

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
            <select
              value={selectedSeq.id}
              onChange={(e) => {
                const seq = FUNCTION_SEQUENCE_EXAMPLES.find((s) => s.id === e.target.value);
                if (seq) {
                  setSelectedSeq(seq);
                  setN(1);
                  setSelectedX((seq.domain[0] + seq.domain[1]) / 2);
                }
              }}
              className="w-full px-3 py-2 border border-border rounded-lg bg-card text-foreground"
            >
              {FUNCTION_SEQUENCE_EXAMPLES.map((seq) => (
                <option key={seq.id} value={seq.id}>
                  {seq.name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-sm text-muted-foreground"><MathText>{selectedSeq.description}</MathText></p>

          <div className="flex gap-2">
            <ActionButton
              primary
              tone="teal"
              size="default"
              onClick={() => {
                if (n >= 50) setN(1);
                setIsAnimating(!isAnimating);
              }}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isAnimating ? 'Pause' : 'Animate'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setN(1);
                setIsAnimating(false);
              }}
              size="default"
            >
              Reset
            </ActionButton>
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
              max={50}
              step={1}
              value={n}
              onChange={(e) => setN(parseInt(e.target.value))}
              className="w-full"
              disabled={isAnimating}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              x = <MathText>{selectedX.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={selectedSeq.domain[0]}
              max={selectedSeq.domain[1]}
              step={0.01}
              value={selectedX}
              onChange={(e) => setSelectedX(parseFloat(e.target.value))}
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
              checked={showLimit}
              onChange={(e) => setShowLimit(e.target.checked)}
              className="accent-red-500"
            />
            Show limit function
          </label>

          {/* N for convergence */}
          <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-3 border border-teal-200 dark:border-teal-800">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-teal-500" />
              <span className="text-sm font-medium text-teal-800 dark:text-teal-200">
                Pointwise N at x = <MathText>{selectedX.toFixed(2)}</MathText>
              </span>
            </div>
            <p className="text-sm text-teal-700 dark:text-teal-300 mt-1">
              For ε = <MathText>{epsilon.toFixed(2)}</MathText>, need N ≥{' '}
              <strong>{pointwiseN ?? '> 1000'}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Pointwise Convergence
        </h4>
        <div className="text-sm text-teal-800 dark:text-teal-200 space-y-2">
          <p>
            A sequence of functions fₙ <strong>converges pointwise</strong> to f if for each x:
          </p>
          <p className="font-mono bg-card p-2 rounded">
            ∀ε {'>'} 0, ∃N such that n ≥ N ⟹ |fₙ(x) - f(x)| {'<'} ε
          </p>
          <p>
            Note: The N can depend on both ε <em>and</em> x. Different points may converge at
            different rates!
          </p>
        </div>
      </div>
    </div>
  );
}
