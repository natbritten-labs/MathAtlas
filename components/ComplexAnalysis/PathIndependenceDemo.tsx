'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Complex,
  power,
  exp,
  sin,
  conjugate,
  divide,
  integrateAlongPath,
  subtract,
  toString,
} from '@/lib/complex';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type FunctionType = 'z' | 'z-squared' | 'exp' | 'sin' | 'z-conjugate' | '1/z';

interface FunctionDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  isAnalytic: boolean;
}

const FUNCTIONS: Record<FunctionType, FunctionDef> = {
  z: {
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
    isAnalytic: true,
  },
  'z-squared': {
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
    isAnalytic: true,
  },
  exp: {
    name: 'Exponential',
    formula: 'f(z) = e^z',
    fn: (z) => exp(z),
    isAnalytic: true,
  },
  sin: {
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
    isAnalytic: true,
  },
  'z-conjugate': {
    name: 'Conjugate',
    formula: 'f(z) = z̄',
    fn: (z) => conjugate(z),
    isAnalytic: false,
  },
  '1/z': {
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    isAnalytic: false,
  },
};

/**
 * Create a straight line path from a to b
 */
function straightPath(a: Complex, b: Complex, numPoints: number = 50): Complex[] {
  const path: Complex[] = [];
  for (let i = 0; i <= numPoints; i++) {
    const t = i / numPoints;
    path.push({
      re: a.re + t * (b.re - a.re),
      im: a.im + t * (b.im - a.im),
    });
  }
  return path;
}

/**
 * Create a curved path from a to b (parabolic arc)
 */
function curvedPath(a: Complex, b: Complex, curvature: number, numPoints: number = 50): Complex[] {
  const path: Complex[] = [];

  // Perpendicular direction
  const dx = b.re - a.re;
  const dy = b.im - a.im;
  const perpRe = -dy;
  const perpIm = dx;
  const perpLength = Math.sqrt(perpRe ** 2 + perpIm ** 2);
  const perpUnitRe = perpLength > 0 ? perpRe / perpLength : 0;
  const perpUnitIm = perpLength > 0 ? perpIm / perpLength : 0;

  for (let i = 0; i <= numPoints; i++) {
    const t = i / numPoints;
    // Parabolic offset
    const offset = curvature * 4 * t * (1 - t);

    path.push({
      re: a.re + t * dx + perpUnitRe * offset,
      im: a.im + t * dy + perpUnitIm * offset,
    });
  }
  return path;
}

/**
 * Demonstration of path independence
 */
export function PathIndependenceDemo() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('z-squared');
  const [startPoint] = useState<Complex>({ re: -1.5, im: -0.8 });
  const [endPoint] = useState<Complex>({ re: 1.5, im: 1 });
  const [curvature, setCurvature] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = 500;
  const height = 500;
  const bounds = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

  const currentFn = FUNCTIONS[selectedFunction];

  // Create two paths
  const path1 = straightPath(startPoint, endPoint, 50);
  const path2 = curvedPath(startPoint, endPoint, curvature, 50);

  // Integrate along both paths
  const integral1 = integrateAlongPath(currentFn.fn, path1, 500);
  const integral2 = integrateAlongPath(currentFn.fn, path2, 500);

  // Compute difference
  const difference = subtract(integral1, integral2);
  const differenceMagnitude = Math.sqrt(difference.re ** 2 + difference.im ** 2);
  const isPathIndependent = differenceMagnitude < 0.01;

  // Draw paths on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, width, height);

    // Helper to convert complex to pixel
    const toPixel = (z: Complex): [number, number] => {
      const px = ((z.re - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
      const py = ((bounds.yMax - z.im) / (bounds.yMax - bounds.yMin)) * height;
      return [px, py];
    };

    // Draw grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const [pxV] = toPixel({ re: i, im: 0 });
      const [, pyH] = toPixel({ re: 0, im: i });

      ctx.beginPath();
      ctx.moveTo(pxV, 0);
      ctx.lineTo(pxV, height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pyH);
      ctx.lineTo(width, pyH);
      ctx.stroke();
    }

    // Draw axes
    const [zeroX, zeroY] = toPixel({ re: 0, im: 0 });
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(0, zeroY);
    ctx.lineTo(width, zeroY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(zeroX, 0);
    ctx.lineTo(zeroX, height);
    ctx.stroke();

    // Draw path 1 (straight) in blue
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    path1.forEach((z, i) => {
      const [px, py] = toPixel(z);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    });
    ctx.stroke();

    // Draw path 2 (curved) in purple
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    path2.forEach((z, i) => {
      const [px, py] = toPixel(z);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw endpoints
    const [startPx, startPy] = toPixel(startPoint);
    const [endPx, endPy] = toPixel(endPoint);

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(startPx, startPy, 8, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(endPx, endPy, 8, 0, 2 * Math.PI);
    ctx.fill();

    // Labels
    ctx.fillStyle = '#000';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Start', startPx + 12, startPy + 5);
    ctx.fillText('End', endPx + 12, endPy + 5);
    // bounds is a constant object defined in the component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path1, path2, startPoint, endPoint]);

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(FUNCTIONS) as FunctionType[]).map((key) => {
            const func = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedFunction === key
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950'
                    : 'border-border bg-card hover:border-indigo-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{func.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{func.formula}</MathText>
                </div>
                <div className="text-xs mt-1">
                  {func.isAnalytic ? (
                    <span className="text-green-600 dark:text-green-400">✓ Analytic</span>
                  ) : (
                    <span className="text-module">✗ Not analytic</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Curvature Control */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Path 2 Curvature: <MathText>{curvature.toFixed(1)}</MathText>
        </label>
        <RangeInput
          min={0}
          max={2}
          step={0.1}
          value={curvature}
          onChange={(e) => setCurvature(parseFloat(e.target.value))}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Adjust how much the curved path (purple dashed) deviates from the straight path (blue
          solid)
        </p>
      </div>

      {/* Canvas */}
      <div className="mb-6 flex justify-center">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="border-2 border-border rounded-lg"
        />
      </div>

      {/* Path Info */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border-2 border-blue-500">
          <div className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
            Path 1 (Straight Line)
          </div>
          <div className="text-sm text-foreground/80 mb-3">
            Direct path from start to end
          </div>
          <div className="font-mono text-sm text-foreground/80 mb-1">
            ∫<sub>Path 1</sub> <MathText>{currentFn.formula.replace('f(z) = ', '')}</MathText> dz =
          </div>
          <div className="font-mono text-lg font-bold text-blue-900 dark:text-blue-100">
            <MathText>{toString(integral1, 4)}</MathText>
          </div>
        </div>

        <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border-2 border-purple-500">
          <div className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
            Path 2 (Curved Path)
          </div>
          <div className="text-sm text-foreground/80 mb-3">
            Curved path with curvature <MathText>{curvature.toFixed(1)}</MathText>
          </div>
          <div className="font-mono text-sm text-foreground/80 mb-1">
            ∫<sub>Path 2</sub> <MathText>{currentFn.formula.replace('f(z) = ', '')}</MathText> dz =
          </div>
          <div className="font-mono text-lg font-bold text-purple-900 dark:text-purple-100">
            <MathText>{toString(integral2, 4)}</MathText>
          </div>
        </div>
      </div>

      {/* Comparison */}
      <div
        className={`mb-6 p-6 rounded-lg border-2 ${
          isPathIndependent
            ? 'bg-green-50 dark:bg-green-950 border-green-500'
            : 'bg-primary/10 border-orange-500'
        }`}
      >
        <div className="text-center">
          <div className="text-2xl font-bold mb-2">
            {isPathIndependent ? (
              <span className="text-green-700 dark:text-green-300">✓ PATH INDEPENDENT</span>
            ) : (
              <span className="text-module">✗ PATH DEPENDENT</span>
            )}
          </div>
          <div className="text-sm text-foreground/80 mb-3">
            Difference between paths:
          </div>
          <div className="font-mono text-lg font-bold text-foreground mb-1">
            <MathText>{toString(difference, 4)}</MathText>
          </div>
          <div className="text-sm text-muted-foreground">
            Magnitude: <MathText>{differenceMagnitude.toFixed(6)}</MathText>
          </div>
          <div className="mt-4 text-sm text-foreground/80">
            {isPathIndependent && currentFn.isAnalytic && (
              <div className="text-green-700 dark:text-green-300">
                ✓ As expected! <MathText>{currentFn.name}</MathText> is analytic, so integrals are path independent.
              </div>
            )}
            {!isPathIndependent && !currentFn.isAnalytic && (
              <div className="text-module">
                ✓ As expected! <MathText>{currentFn.name}</MathText> is not analytic everywhere, so paths give different
                results.
              </div>
            )}
            {!isPathIndependent && currentFn.isAnalytic && (
              <div className="text-yellow-700 dark:text-yellow-300">
                ⚠ Small numerical error - analytically these should be equal
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Path Independence Explained:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            For <strong>analytic functions</strong> (z, z², e<sup>z</sup>, sin(z)), the integral between two
            points is the same regardless of the path taken
          </li>
          <li>
            This is similar to conservative vector fields in real calculus (∇f has path-independent
            line integrals)
          </li>
          <li>
            For <strong>non-analytic functions</strong> (z̄) or functions with{' '}
            <strong>singularities between paths</strong> (1/z), different paths give different
            integrals
          </li>
          <li>
            Path independence is equivalent to saying ∮ f(z) dz = 0 for all closed curves (Cauchy&apos;s
            theorem)
          </li>
          <li>
            Try increasing curvature to make paths more different - analytic functions still give
            same result!
          </li>
        </ul>
      </div>
    </div>
  );
}
