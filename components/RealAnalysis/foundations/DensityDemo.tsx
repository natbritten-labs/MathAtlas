'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Circle, Square, RefreshCw } from 'lucide-react';
import {
  findRationalBetween,
  findIrrationalBetween,
  clearCanvas,
  getColorScheme,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo visualizing density of rationals and irrationals
 */
export function DensityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [leftBound, setLeftBound] = useState(1.4);
  const [rightBound, setRightBound] = useState(1.5);
  const [showRational, setShowRational] = useState(true);
  const [showIrrational, setShowIrrational] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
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

  // Ensure left < right
  const [a, b] = useMemo(() => {
    return leftBound < rightBound ? [leftBound, rightBound] : [rightBound, leftBound];
  }, [leftBound, rightBound]);

  // Find rational and irrational between a and b
  const rational = useMemo(() => findRationalBetween(a, b), [a, b]);
  const irrational = useMemo(() => findIrrationalBetween(a, b), [a, b]);

  // Calculate view bounds based on zoom
  const { viewMin, viewMax } = useMemo(() => {
    const center = (a + b) / 2;
    const halfWidth = ((b - a) / 2) * zoomLevel * 3;
    return {
      viewMin: center - halfWidth,
      viewMax: center + halfWidth,
    };
  }, [a, b, zoomLevel]);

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

    // Draw number line
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, height / 2);
    ctx.lineTo(width - padding, height / 2);
    ctx.stroke();

    // Draw interval [a, b]
    const aPixel = valueToPixel(a, width, padding);
    const bPixel = valueToPixel(b, width, padding);

    // Shaded interval
    ctx.fillStyle = isDarkMode ? 'rgba(251, 191, 36, 0.25)' : 'rgba(251, 191, 36, 0.35)';
    ctx.fillRect(aPixel, height / 2 - 40, bPixel - aPixel, 80);

    // Interval boundaries
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(aPixel, height / 2 - 50);
    ctx.lineTo(aPixel, height / 2 + 50);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bPixel, height / 2 - 50);
    ctx.lineTo(bPixel, height / 2 + 50);
    ctx.stroke();

    // Labels for a and b
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `a = ${a.toFixed(4)}`, aPixel, height / 2 + 70);
    fillMathText(ctx, `b = ${b.toFixed(4)}`, bPixel, height / 2 + 70);

    // Draw rational between a and b
    if (showRational) {
      const rPixel = valueToPixel(rational.value, width, padding);

      // Marker
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(rPixel, height / 2 - 20, 8, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = '#3b82f6';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      fillMathText(ctx, `${rational.p}/${rational.q}`, rPixel, height / 2 - 35);
      ctx.font = '10px sans-serif';
      fillMathText(ctx, `= ${rational.value.toFixed(6)}`, rPixel, height / 2 - 50);
    }

    // Draw irrational between a and b
    if (showIrrational) {
      const iPixel = valueToPixel(irrational.value, width, padding);

      // Marker (square for irrational)
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(iPixel - 6, height / 2 + 14, 12, 12);

      // Label
      ctx.fillStyle = '#22c55e';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      fillMathText(ctx, irrational.expression, iPixel, height / 2 + 45);
      ctx.font = '10px sans-serif';
      fillMathText(ctx, `≈ ${irrational.value.toFixed(6)}`, iPixel, height / 2 + 60);
    }

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';

    if (showRational) {
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(padding + 10, height - 40, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors.text;
      ctx.fillText('Rational', padding + 25, height - 37);
    }

    if (showIrrational) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(padding + 100, height - 46, 10, 10);
      ctx.fillStyle = colors.text;
      ctx.fillText('Irrational', padding + 120, height - 37);
    }

    // Interval width display
    ctx.fillStyle = colors.text;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    fillMathText(ctx, `Interval width: ${(b - a).toExponential(4)}`, width - padding, height - 20);
  }, [a, b, rational, irrational, showRational, showIrrational, isDarkMode, valueToPixel]);

  // Random interval generator
  const generateRandomInterval = () => {
    const center = Math.random() * 10;
    const width = Math.random() * 0.5 + 0.01;
    setLeftBound(parseFloat((center - width / 2).toFixed(6)));
    setRightBound(parseFloat((center + width / 2).toFixed(6)));
  };

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={250}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Interval controls */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Left bound (a): <MathText>{leftBound.toFixed(4)}</MathText>
            </label>
            <RangeInput
              min={0}
              max={10}
              step={0.001}
              value={leftBound}
              onChange={(e) => setLeftBound(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Right bound (b): <MathText>{rightBound.toFixed(4)}</MathText>
            </label>
            <RangeInput
              min={0}
              max={10}
              step={0.001}
              value={rightBound}
              onChange={(e) => setRightBound(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Zoom: <MathText>{zoomLevel.toFixed(1)}</MathText>x
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.1}
              value={zoomLevel}
              onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <ActionButton onClick={generateRandomInterval} size="default" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Random Interval
          </ActionButton>
        </div>

        {/* Results and toggles */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showRational}
                onChange={(e) => setShowRational(e.target.checked)}
                className="accent-blue-500"
              />
              <Circle className="w-4 h-4 text-blue-500" />
              Show rational between a and b
            </label>

            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showIrrational}
                onChange={(e) => setShowIrrational(e.target.checked)}
                className="accent-green-500"
              />
              <Square className="w-4 h-4 text-green-500" />
              Show irrational between a and b
            </label>
          </div>

          {/* Found values */}
          {showRational && (
            <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Rational found:
              </p>
              <p className="font-mono text-lg text-blue-600 dark:text-blue-400">
                {rational.p}/{rational.q} = <MathText>{rational.value.toFixed(8)}</MathText>
              </p>
            </div>
          )}

          {showIrrational && (
            <div className="bg-green-50 dark:bg-green-950 rounded-lg p-3 border border-green-200 dark:border-green-800">
              <p className="text-sm font-medium text-green-800 dark:text-green-200">
                Irrational found:
              </p>
              <p className="font-mono text-lg text-green-600 dark:text-green-400">
                <MathText>{irrational.expression}</MathText> ≈ <MathText>{irrational.value.toFixed(8)}</MathText>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
        <h4 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
          Density of Q and R∖Q
        </h4>
        <div className="text-sm text-amber-800 dark:text-amber-200 space-y-2">
          <p>
            <strong>Density of Rationals:</strong> Between any two distinct real numbers a {'<'} b,
            there exists a rational number r with a {'<'} r {'<'} b.
          </p>
          <p>
            <strong>Density of Irrationals:</strong> Between any two distinct real numbers a {'<'} b,
            there exists an irrational number s with a {'<'} s {'<'} b.
          </p>
          <p className="mt-2">
            No matter how small the interval, it always contains both rationals and irrationals!
            Try making the interval very small—you&apos;ll always find both types of numbers inside.
          </p>
        </div>
      </div>
    </div>
  );
}
