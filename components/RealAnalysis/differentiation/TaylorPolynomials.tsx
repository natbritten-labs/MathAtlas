'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Plus, Minus, Play, Pause, RotateCcw } from 'lucide-react';
import {
  TAYLOR_FUNCTIONS,
  sampleFunction,
  evaluateTaylor,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

/**
 * Interactive visualization of Taylor polynomial approximations
 */
export function TaylorPolynomials() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastFrameTime = useRef<number>(0);

  const [selectedFunction, setSelectedFunction] = useState(TAYLOR_FUNCTIONS[0]);
  const [degree, setDegree] = useState(3);
  const [center, setCenter] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showAllTerms, setShowAllTerms] = useState(false);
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

  // Sample the actual function
  const functionPoints = useMemo(() => {
    return sampleFunction(selectedFunction.fn, -4, 4, 400);
  }, [selectedFunction]);

  // Get Taylor coefficients
  const taylorCoeffs = useMemo(() => {
    return selectedFunction.taylorAt0(degree);
  }, [selectedFunction, degree]);

  // Sample the Taylor polynomial
  const taylorPoints = useMemo(() => {
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i < 400; i++) {
      const x = -4 + (i / 399) * 8;
      const y = evaluateTaylor(taylorCoeffs, center, x);
      if (isFinite(y) && Math.abs(y) < 50) {
        points.push({ x, y });
      }
    }
    return points;
  }, [taylorCoeffs, center]);

  // Sample intermediate Taylor polynomials (for showing all terms)
  const intermediateTaylorPoints = useMemo(() => {
    if (!showAllTerms) return [];

    const allPoints: { x: number; y: number }[][] = [];
    for (let d = 0; d < degree; d++) {
      const coeffs = selectedFunction.taylorAt0(d);
      const points: { x: number; y: number }[] = [];
      for (let i = 0; i < 200; i++) {
        const x = -4 + (i / 199) * 8;
        const y = evaluateTaylor(coeffs, center, x);
        if (isFinite(y) && Math.abs(y) < 50) {
          points.push({ x, y });
        }
      }
      allPoints.push(points);
    }
    return allPoints;
  }, [selectedFunction, degree, center, showAllTerms]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const yValues = functionPoints
      .filter((p) => p.x >= -3.5 && p.x <= 3.5)
      .map((p) => p.y)
      .filter((y) => isFinite(y) && Math.abs(y) < 20);
    const minY = yValues.length > 0 ? Math.min(...yValues, -1) : -3;
    const maxY = yValues.length > 0 ? Math.max(...yValues, 1) : 3;
    const padding = (maxY - minY) * 0.15 || 1;

    return {
      xMin: -4,
      xMax: 4,
      yMin: Math.max(minY - padding, -10),
      yMax: Math.min(maxY + padding, 10),
    };
  }, [functionPoints]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (x: number, y: number, bounds: PlotBounds, width: number, height: number) => {
      const pad = { left: 50, right: 20, top: 20, bottom: 40 };
      const plotWidth = width - pad.left - pad.right;
      const plotHeight = height - pad.top - pad.bottom;

      const px = pad.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotWidth;
      const py = pad.top + ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * plotHeight;

      return { px, py };
    },
    []
  );

  // Animation loop
  useEffect(() => {
    if (!isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const animate = (timestamp: number) => {
      if (timestamp - lastFrameTime.current >= 500) {
        lastFrameTime.current = timestamp;

        setDegree((prev) => {
          if (prev >= 15) {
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

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds();
    const { width, height } = canvas;
    const pad = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;
    for (let x = Math.ceil(bounds.xMin); x <= bounds.xMax; x++) {
      const { px } = valueToPixel(x, 0, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, height - pad.bottom);
      ctx.stroke();
    }
    for (let y = Math.ceil(bounds.yMin); y <= bounds.yMax; y++) {
      const { py } = valueToPixel(0, y, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom) {
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(width - pad.right, py);
        ctx.stroke();
      }
    }

    // Axes
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    const { py: xAxisY } = valueToPixel(0, 0, bounds, width, height);
    const clampedXAxisY = Math.max(pad.top, Math.min(height - pad.bottom, xAxisY));
    ctx.beginPath();
    ctx.moveTo(pad.left, clampedXAxisY);
    ctx.lineTo(width - pad.right, clampedXAxisY);
    ctx.stroke();

    const { px: yAxisX } = valueToPixel(0, 0, bounds, width, height);
    const clampedYAxisX = Math.max(pad.left, Math.min(width - pad.right, yAxisX));
    ctx.beginPath();
    ctx.moveTo(clampedYAxisX, pad.top);
    ctx.lineTo(clampedYAxisX, height - pad.bottom);
    ctx.stroke();

    // Draw intermediate Taylor polynomials (faded)
    if (showAllTerms) {
      for (let d = 0; d < intermediateTaylorPoints.length; d++) {
        const pts = intermediateTaylorPoints[d];
        const alpha = 0.2 + (d / degree) * 0.3;
        ctx.strokeStyle = `rgba(249, 115, 22, ${alpha})`; // orange with varying opacity
        ctx.lineWidth = 1;
        ctx.beginPath();
        let started = false;
        for (const pt of pts) {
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
      }
    }

    // Draw the actual function
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of functionPoints) {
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

    // Draw Taylor polynomial
    ctx.strokeStyle = colors.outsideEpsilon;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    started = false;
    for (const pt of taylorPoints) {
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
    ctx.setLineDash([]);

    // Draw center point
    const fc = selectedFunction.fn(center);
    const { px: centerX, py: centerY } = valueToPixel(center, fc, bounds, width, height);
    if (centerY > pad.top && centerY < height - pad.bottom) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
      ctx.fillStyle = colors.withinEpsilon;
      ctx.fill();
      ctx.strokeStyle = colors.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = colors.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `f(x) = ${selectedFunction.name}`, pad.left + 10, pad.top + 20);
    ctx.fillStyle = colors.outsideEpsilon;
    fillMathText(ctx, `Taylor degree: ${degree}`, pad.left + 10, pad.top + 38);
    ctx.fillStyle = colors.withinEpsilon;
    fillMathText(ctx, `Center: x = ${center}`, pad.left + 10, pad.top + 56);
  }, [selectedFunction, degree, center, showAllTerms, functionPoints, taylorPoints, intermediateTaylorPoints, isDarkMode, getBounds, valueToPixel]);

  const handleReset = () => {
    setIsAnimating(false);
    setDegree(1);
  };

  // Format coefficient display
  const formatCoefficient = (coef: number, index: number) => {
    if (Math.abs(coef) < 0.0001) return null;
    const sign = coef >= 0 ? '+' : '';
    const coefStr = Math.abs(coef) === 1 && index > 0 ? '' : Math.abs(coef).toFixed(3);
    const xPart = index === 0 ? '' : index === 1 ? 'x' : `x^${index}`;
    return `${sign}${coef < 0 ? '-' : ''}${coefStr}${xPart}`;
  };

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
        {/* Function selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Function:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TAYLOR_FUNCTIONS.map((fn) => (
                <ToggleButton
                  pressed={selectedFunction.id === fn.id}
                  onPressedChange={() => {
                    setSelectedFunction(fn);
                    setDegree(3);
                    setCenter(0);
                  }}
                  tone="purple"
                  size="default"
                  key={fn.id}
                  className="text-left"
                >
                  <MathText>{fn.name}</MathText>
                </ToggleButton>
              ))}
            </div>
          </div>

          {/* Taylor polynomial display */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Taylor polynomial:</p>
            <p className="text-sm font-mono text-foreground/80 break-all">
              T<sub>{degree}</sub>(x) ={' '}
              <MathText>{taylorCoeffs
                .map((c, i) => formatCoefficient(c, i))
                .filter((s) => s !== null)
                .join(' ')
                .replace(/^\+/, '') || '0'}</MathText>
            </p>
          </div>
        </div>

        {/* Degree and animation controls */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Degree: {degree}
            </label>
            <div className="flex items-center gap-2">
              <ActionButton onClick={() => setDegree(Math.max(0, degree - 1))}>
                <Minus className="w-4 h-4" />
              </ActionButton>
              <RangeInput
                min={0}
                max={15}
                step={1}
                value={degree}
                onChange={(e) => setDegree(parseInt(e.target.value))}
                className="flex-1"
              />
              <ActionButton onClick={() => setDegree(Math.min(15, degree + 1))}>
                <Plus className="w-4 h-4" />
              </ActionButton>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ActionButton
              primary
              tone="purple"
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
              disabled={degree >= 15}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isAnimating ? 'Pause' : 'Animate'}
            </ActionButton>
            <ActionButton onClick={handleReset} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAllTerms}
              onChange={(e) => setShowAllTerms(e.target.checked)}
              className="rounded text-purple-500 focus:ring-purple-500"
            />
            <span className="text-sm text-foreground/80">
              Show all lower-degree approximations
            </span>
          </label>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-cyan-500"></div>
          <span className="text-foreground/80">Original function f(x)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-orange-500" style={{ borderStyle: 'dashed', borderWidth: '1px 0' }}></div>
          <span className="text-foreground/80">Taylor polynomial T<sub>n</sub>(x)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500"></div>
          <span className="text-foreground/80">Expansion center</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-purple-50 dark:bg-purple-950 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
        <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
          Taylor Polynomials
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-200 mb-2">
          The Taylor polynomial of degree n centered at a is:
        </p>
        <p className="text-sm font-mono text-purple-700 dark:text-purple-300 bg-card p-2 rounded">
          T<sub>n</sub>(x) = f(a) + f&apos;(a)(x-a) + f&apos;&apos;(a)(x-a)²/2! + ... + f<sup>(n)</sup>(a)(x-a)<sup>n</sup>/n!
        </p>
        <p className="text-sm text-purple-700 dark:text-purple-300 mt-2">
          As n increases, the polynomial approximates f better near the center.
          For analytic functions, T<sub>n</sub> → f as n → ∞ (within the radius of convergence).
        </p>
      </div>
    </div>
  );
}
