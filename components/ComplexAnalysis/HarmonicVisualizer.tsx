'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Complex, exp, sin, power } from '@/lib/complex';
import { MathText } from '@/components/shared/MathText';

type FunctionType = 'z' | 'z-squared' | 'exp' | 'sin';

interface FunctionDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  uDescription: string;
  vDescription: string;
}

const FUNCTIONS: Record<FunctionType, FunctionDef> = {
  z: {
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
    uDescription: 'u(x,y) = x (linear)',
    vDescription: 'v(x,y) = y (linear)',
  },
  'z-squared': {
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
    uDescription: 'u(x,y) = x² - y² (hyperbolic paraboloid)',
    vDescription: 'v(x,y) = 2xy (hyperbolic paraboloid)',
  },
  exp: {
    name: 'Exponential',
    formula: 'f(z) = e^z',
    fn: (z) => exp(z),
    uDescription: 'u(x,y) = e^x cos(y)',
    vDescription: 'v(x,y) = e^x sin(y)',
  },
  sin: {
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
    uDescription: 'u(x,y) = sin(x) cosh(y)',
    vDescription: 'v(x,y) = cos(x) sinh(y)',
  },
};

/**
 * Render heatmap to canvas
 */
function renderHeatmap(
  canvas: HTMLCanvasElement,
  valueFn: (x: number, y: number) => number,
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { width, height } = canvas;
  const { xMin, xMax, yMin, yMax } = bounds;
  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;

  // First pass: find min and max values for normalization
  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = xMin + (px / width) * (xMax - xMin);
      const y = yMax - (py / height) * (yMax - yMin);
      const val = valueFn(x, y);

      if (isFinite(val)) {
        minVal = Math.min(minVal, val);
        maxVal = Math.max(maxVal, val);
      }
    }
  }

  // Second pass: render with normalization
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = xMin + (px / width) * (xMax - xMin);
      const y = yMax - (py / height) * (yMax - yMin);
      const val = valueFn(x, y);

      let rgb: [number, number, number];
      if (!isFinite(val)) {
        rgb = [0, 0, 0]; // Black for undefined
      } else {
        // Normalize to [0, 1]
        const normalized = (val - minVal) / (maxVal - minVal);

        // Blue (cold) to Red (hot) color scheme
        if (normalized < 0.5) {
          // Blue to Cyan to Green
          const t = normalized * 2;
          rgb = [
            0,
            Math.round(255 * t),
            Math.round(255 * (1 - t)),
          ];
        } else {
          // Green to Yellow to Red
          const t = (normalized - 0.5) * 2;
          rgb = [
            Math.round(255 * t),
            Math.round(255 * (1 - t)),
            0,
          ];
        }
      }

      const idx = (py * width + px) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Draw grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1;

  // Vertical lines
  for (let i = 0; i <= 4; i++) {
    const px = (i / 4) * width;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, height);
    ctx.stroke();
  }

  // Horizontal lines
  for (let i = 0; i <= 4; i++) {
    const py = (i / 4) * height;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(width, py);
    ctx.stroke();
  }
}

/**
 * Compute Laplacian numerically
 */
function computeLaplacian(
  fn: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number = 0.01
): number {
  // ∇²f = ∂²f/∂x² + ∂²f/∂y²
  const f_xx = (fn(x + h, y) - 2 * fn(x, y) + fn(x - h, y)) / (h * h);
  const f_yy = (fn(x, y + h) - 2 * fn(x, y) + fn(x, y - h)) / (h * h);
  return f_xx + f_yy;
}

/**
 * Harmonic functions visualizer
 */
export function HarmonicVisualizer() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('z-squared');
  const uCanvasRef = useRef<HTMLCanvasElement>(null);
  const vCanvasRef = useRef<HTMLCanvasElement>(null);

  const currentFn = FUNCTIONS[selectedFunction];
  const bounds = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

  // Define u and v as functions of x and y
  const u = (x: number, y: number) => currentFn.fn({ re: x, im: y }).re;
  const v = (x: number, y: number) => currentFn.fn({ re: x, im: y }).im;

  // Render heatmaps
  useEffect(() => {
    if (uCanvasRef.current) {
      renderHeatmap(uCanvasRef.current, u, bounds);
    }
    if (vCanvasRef.current) {
      renderHeatmap(vCanvasRef.current, v, bounds);
    }
    // u, v, and bounds are derived from selectedFunction
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFunction]);

  // Compute Laplacian at sample points
  const testPoint = { x: 1, y: 0.5 };
  const laplacianU = computeLaplacian(u, testPoint.x, testPoint.y);
  const laplacianV = computeLaplacian(v, testPoint.x, testPoint.y);
  const harmonicTolerance = 0.1;

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose an analytic function:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {(Object.keys(FUNCTIONS) as FunctionType[]).map((key) => {
            const func = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  selectedFunction === key
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950'
                    : 'border-border bg-card hover:border-cyan-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{func.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{func.formula}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Function Info */}
      <div className="mb-6 p-4 bg-cyan-50 dark:bg-cyan-950 rounded-lg border border-cyan-200 dark:border-cyan-800">
        <div className="text-lg font-bold text-cyan-900 dark:text-cyan-100 mb-2">
          <MathText>{currentFn.name}</MathText>: <MathText>{currentFn.formula}</MathText>
        </div>
        <div className="grid md:grid-cols-2 gap-2 text-sm text-foreground/80">
          <div>
            <strong>Real part:</strong> <MathText>{currentFn.uDescription}</MathText>
          </div>
          <div>
            <strong>Imaginary part:</strong> <MathText>{currentFn.vDescription}</MathText>
          </div>
        </div>
      </div>

      {/* Heatmaps */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* u(x,y) Heatmap */}
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Real Part: u(x,y)
          </h4>
          <canvas
            ref={uCanvasRef}
            width={300}
            height={300}
            className="border-2 border-border rounded-lg w-full"
          />
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Blue = low values, Red = high values
          </p>
        </div>

        {/* v(x,y) Heatmap */}
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Imaginary Part: v(x,y)
          </h4>
          <canvas
            ref={vCanvasRef}
            width={300}
            height={300}
            className="border-2 border-border rounded-lg w-full"
          />
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Blue = low values, Red = high values
          </p>
        </div>
      </div>

      {/* Laplacian Test */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Harmonic Property Test at ({testPoint.x}, {testPoint.y}):
        </h4>
        <div className="grid md:grid-cols-2 gap-3">
          <div
            className={`p-4 rounded-lg border-2 ${
              Math.abs(laplacianU) < harmonicTolerance
                ? 'bg-green-50 dark:bg-green-950 border-green-500'
                : 'bg-yellow-50 dark:bg-yellow-950 border-yellow-500'
            }`}
          >
            <div className="font-mono text-sm mb-2">∇²u = <MathText>{laplacianU.toFixed(4)}</MathText></div>
            <div className="text-xs text-foreground/80">
              {Math.abs(laplacianU) < harmonicTolerance ? (
                <>
                  <span className="text-green-600 dark:text-green-400 font-bold">✓</span> u is
                  harmonic (∇²u ≈ 0)
                </>
              ) : (
                <>
                  <span className="text-yellow-600 dark:text-yellow-400 font-bold">⚠</span>{' '}
                  Numerical error in Laplacian
                </>
              )}
            </div>
          </div>

          <div
            className={`p-4 rounded-lg border-2 ${
              Math.abs(laplacianV) < harmonicTolerance
                ? 'bg-green-50 dark:bg-green-950 border-green-500'
                : 'bg-yellow-50 dark:bg-yellow-950 border-yellow-500'
            }`}
          >
            <div className="font-mono text-sm mb-2">∇²v = <MathText>{laplacianV.toFixed(4)}</MathText></div>
            <div className="text-xs text-foreground/80">
              {Math.abs(laplacianV) < harmonicTolerance ? (
                <>
                  <span className="text-green-600 dark:text-green-400 font-bold">✓</span> v is
                  harmonic (∇²v ≈ 0)
                </>
              ) : (
                <>
                  <span className="text-yellow-600 dark:text-yellow-400 font-bold">⚠</span>{' '}
                  Numerical error in Laplacian
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Reading the Heatmaps:</p>
        <ul className="list-disc list-inside space-y-1 ml-2 mb-3">
          <li>
            <strong>Color</strong> represents the value of the function: blue (negative/low) → red
            (positive/high)
          </li>
          <li>
            <strong>Contour lines</strong> (if visible) show where the function has constant values
          </li>
          <li>For analytic functions, u and v level curves are orthogonal (perpendicular)</li>
        </ul>

        <p className="font-semibold mb-2">Harmonic Functions:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            A function h is <strong>harmonic</strong> if ∇²h = ∂²h/∂x² + ∂²h/∂y² = 0
          </li>
          <li>For analytic f = u + iv, both u and v are harmonic</li>
          <li>Harmonic functions have no local maxima or minima (only on boundaries)</li>
          <li>
            Real-world applications: steady-state heat distribution, electric potential,
            gravitational potential
          </li>
        </ul>
      </div>
    </div>
  );
}
