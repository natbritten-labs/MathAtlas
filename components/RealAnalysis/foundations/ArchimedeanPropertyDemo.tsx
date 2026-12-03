'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Hash, ArrowRight } from 'lucide-react';
import {
  findArchimedeanN,
  rationalApproximation,
  clearCanvas,
  getColorScheme,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo visualizing the Archimedean Property
 */
export function ArchimedeanPropertyDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [xValue, setXValue] = useState(3.7);
  const [showMultiples, setShowMultiples] = useState(true);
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

  // Calculate the Archimedean N
  const archimedeanN = findArchimedeanN(xValue);

  // Calculate rational approximation
  const approx = rationalApproximation(xValue, 100);

  // Coordinate transform
  const valueToPixel = useCallback(
    (value: number, width: number, padding: number, maxVal: number) => {
      const plotWidth = width - 2 * padding;
      return padding + (value / maxVal) * plotWidth;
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
    const { width, height } = canvas;
    const padding = 50;
    const maxVal = Math.max(xValue + 3, archimedeanN + 2);

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // Draw number line
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, height / 2);
    ctx.lineTo(width - padding, height / 2);
    ctx.stroke();

    // Draw arrow at end
    ctx.beginPath();
    ctx.moveTo(width - padding - 10, height / 2 - 5);
    ctx.lineTo(width - padding, height / 2);
    ctx.lineTo(width - padding - 10, height / 2 + 5);
    ctx.stroke();

    // Draw origin
    const originX = valueToPixel(0, width, padding, maxVal);
    ctx.beginPath();
    ctx.moveTo(originX, height / 2 - 10);
    ctx.lineTo(originX, height / 2 + 10);
    ctx.stroke();

    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('0', originX, height / 2 + 25);

    // Draw natural numbers
    if (showMultiples) {
      for (let n = 1; n <= Math.ceil(maxVal); n++) {
        const x = valueToPixel(n, width, padding, maxVal);

        // Tick
        ctx.strokeStyle = n === archimedeanN ? '#22c55e' : colors.gridLines;
        ctx.lineWidth = n === archimedeanN ? 3 : 1;
        ctx.beginPath();
        ctx.moveTo(x, height / 2 - 8);
        ctx.lineTo(x, height / 2 + 8);
        ctx.stroke();

        // Label
        ctx.fillStyle = n === archimedeanN ? '#22c55e' : colors.text;
        ctx.font = n === archimedeanN ? 'bold 14px sans-serif' : '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(n.toString(), x, height / 2 + 25);
      }
    }

    // Highlight region [0, x]
    const xPixel = valueToPixel(xValue, width, padding, maxVal);
    ctx.fillStyle = isDarkMode ? 'rgba(251, 191, 36, 0.2)' : 'rgba(251, 191, 36, 0.3)';
    ctx.fillRect(originX, height / 2 - 30, xPixel - originX, 60);

    // Draw x value marker
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xPixel, height / 2 - 40);
    ctx.lineTo(xPixel, height / 2 + 40);
    ctx.stroke();

    // X label
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `x = ${xValue.toFixed(2)}`, xPixel, height / 2 - 50);

    // Draw N marker and arrow
    const nPixel = valueToPixel(archimedeanN, width, padding, maxVal);

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(nPixel, height / 2 - 40);
    ctx.lineTo(nPixel, height / 2 + 40);
    ctx.stroke();

    // N label
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `N = ${archimedeanN}`, nPixel, height / 2 + 55);

    // Arrow from x to N
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xPixel + 5, height / 2 - 60);
    ctx.lineTo(nPixel - 5, height / 2 - 60);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(nPixel - 10, height / 2 - 65);
    ctx.lineTo(nPixel - 5, height / 2 - 60);
    ctx.lineTo(nPixel - 10, height / 2 - 55);
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.font = '12px sans-serif';
    ctx.fillText('N > x', (xPixel + nPixel) / 2, height / 2 - 70);

    // Info text
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `For x = ${xValue.toFixed(4)}, the smallest natural number N with N > x is ${archimedeanN}`,
      padding,
      height - 40
    );
  }, [xValue, archimedeanN, showMultiples, isDarkMode, valueToPixel]);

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
        {/* X value slider */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Choose x: <MathText>{xValue.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={0.1}
              max={20}
              step={0.1}
              value={xValue}
              onChange={(e) => setXValue(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showMultiples}
                onChange={(e) => setShowMultiples(e.target.checked)}
                className="accent-amber-500"
              />
              Show natural numbers
            </label>
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-2">
            {[Math.PI, Math.E, Math.sqrt(2), 7.5, 0.5].map((val) => (
              <ActionButton onClick={() => setXValue(val)} key={val}>
                {val === Math.PI ? 'π' : val === Math.E ? 'e' : val === Math.sqrt(2) ? '√2' : val}
              </ActionButton>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="space-y-4">
          <div className="bg-green-50 dark:bg-green-950 rounded-lg p-4 border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2 mb-2">
              <Hash className="w-5 h-5 text-green-500" />
              <span className="font-semibold text-green-800 dark:text-green-200">Result</span>
            </div>
            <p className="text-sm text-green-700 dark:text-green-300">
              For <strong>x = <MathText>{xValue.toFixed(4)}</MathText></strong>, the smallest natural number N {'>'} x is:
            </p>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
              N = {archimedeanN}
            </p>
          </div>

          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <ArrowRight className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-foreground/80">
                Rational Approximation
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Best approximation with denominator ≤ 100:
            </p>
            <p className="font-mono text-lg text-foreground">
              {approx.p}/{approx.q} = <MathText>{(approx.p / approx.q).toFixed(6)}</MathText>
            </p>
            <p className="text-xs text-gray-500">Error: <MathText>{approx.error.toExponential(3)}</MathText></p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
        <h4 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
          The Archimedean Property
        </h4>
        <div className="text-sm text-amber-800 dark:text-amber-200 space-y-2">
          <p>
            <strong>Statement:</strong> For every real number x, there exists a natural number N
            such that N {'>'} x.
          </p>
          <p>
            Equivalently: the natural numbers are unbounded above. There is no real number larger
            than all natural numbers.
          </p>
          <p className="mt-2">
            <strong>Consequence:</strong> For any ε {'>'} 0, there exists N such that 1/N {'<'} ε.
            This is why sequences like 1/n converge to 0.
          </p>
        </div>
      </div>
    </div>
  );
}
