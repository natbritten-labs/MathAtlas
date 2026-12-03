'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Complex,
  power,
  exp,
  sin,
  divide,
  integrateAlongPath,
  createCircularContour,
  createRectangularContour,
  toString,
} from '@/lib/complex';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type FunctionType = 'z' | 'z-squared' | 'z-cubed' | '1/z' | 'exp' | 'sin';
type PresetType = 'custom' | 'circle' | 'rectangle';

interface FunctionDef {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
}

const FUNCTIONS: Record<FunctionType, FunctionDef> = {
  z: {
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
  },
  'z-squared': {
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
  },
  'z-cubed': {
    name: 'Cube',
    formula: 'f(z) = z³',
    fn: (z) => power(z, 3),
  },
  '1/z': {
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
  },
  exp: {
    name: 'Exponential',
    formula: 'f(z) = e^z',
    fn: (z) => exp(z),
  },
  sin: {
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
  },
};

/**
 * Interactive contour integrator with path editor
 */
export function ContourIntegrator() {
  const [selectedFunction, setSelectedFunction] = useState<FunctionType>('z');
  const [preset, setPreset] = useState<PresetType>('circle');
  const [customPath, setCustomPath] = useState<Complex[]>([]);
  const [integralResult, setIntegralResult] = useState<Complex | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = 500;
  const height = 500;
  const bounds = { xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5 };

  const currentFn = FUNCTIONS[selectedFunction];

  // Memoize path computation to avoid recreating on every render
  const path = useMemo(() => {
    if (preset === 'circle') {
      return createCircularContour({ re: 0, im: 0 }, 1.5, 100);
    } else if (preset === 'rectangle') {
      return createRectangularContour(-1.5, 1.5, -1, 1, 25);
    } else {
      return customPath;
    }
  }, [preset, customPath]);

  // Compute integral whenever path or function changes
  useEffect(() => {
    if (path.length >= 2) {
      const result = integrateAlongPath(currentFn.fn, path, 1000);
      setIntegralResult(result);
    } else {
      setIntegralResult(null);
    }
  }, [path, currentFn.fn, selectedFunction]);

  // Draw the contour on canvas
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

    // Draw grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      // Vertical lines
      const px = ((i - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();

      // Horizontal lines
      const py = ((bounds.yMax - i) / (bounds.yMax - bounds.yMin)) * height;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }

    // Draw axes
    const zeroX = ((0 - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
    const zeroY = ((bounds.yMax - 0) / (bounds.yMax - bounds.yMin)) * height;

    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(0, zeroY);
    ctx.lineTo(width, zeroY);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(zeroX, 0);
    ctx.lineTo(zeroX, height);
    ctx.stroke();

    // Draw path
    if (path.length >= 2) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.beginPath();

      for (let i = 0; i < path.length; i++) {
        const z = path[i];
        const px = ((z.re - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
        const py = ((bounds.yMax - z.im) / (bounds.yMax - bounds.yMin)) * height;

        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }

      ctx.stroke();

      // Draw start point
      const start = path[0];
      const startPx = ((start.re - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
      const startPy = ((bounds.yMax - start.im) / (bounds.yMax - bounds.yMin)) * height;

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(startPx, startPy, 6, 0, 2 * Math.PI);
      ctx.fill();

      // Draw end point (if different from start)
      const end = path[path.length - 1];
      const endPx = ((end.re - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
      const endPy = ((bounds.yMax - end.im) / (bounds.yMax - bounds.yMin)) * height;

      if (Math.abs(startPx - endPx) > 5 || Math.abs(startPy - endPy) > 5) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(endPx, endPy, 6, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Draw custom path points
    if (preset === 'custom' && customPath.length > 0) {
      ctx.fillStyle = '#3b82f6';
      customPath.forEach((z) => {
        const px = ((z.re - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
        const py = ((bounds.yMax - z.im) / (bounds.yMax - bounds.yMin)) * height;

        ctx.beginPath();
        ctx.arc(px, py, 4, 0, 2 * Math.PI);
        ctx.fill();
      });
    }
    // bounds is a constant object defined in the component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, preset, customPath]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (preset !== 'custom') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Convert to complex coordinates
    const re = bounds.xMin + (px / width) * (bounds.xMax - bounds.xMin);
    const im = bounds.yMax - (py / height) * (bounds.yMax - bounds.yMin);

    setCustomPath([...customPath, { re, im }]);
  };

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Function Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a function to integrate:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(FUNCTIONS) as FunctionType[]).map((key) => {
            const func = FUNCTIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFunction(key)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  selectedFunction === key
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
                    : 'border-border bg-card hover:border-emerald-300'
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

      {/* Preset Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose contour type:
        </label>
        <div className="flex gap-3">
          <ToggleButton
            pressed={preset === 'circle'}
            onPressedChange={() => setPreset('circle')}
            tone="emerald"
            size="default"
          >
            Circle (r=1.5)
          </ToggleButton>
          <ToggleButton
            pressed={preset === 'rectangle'}
            onPressedChange={() => setPreset('rectangle')}
            tone="emerald"
            size="default"
          >
            Rectangle
          </ToggleButton>
          <ToggleButton
            pressed={preset === 'custom'}
            onPressedChange={() => {
              setPreset('custom');
              setCustomPath([]);
            }}
            tone="emerald"
            size="default"
          >
            Custom (click to draw)
          </ToggleButton>
          {preset === 'custom' && customPath.length > 0 && (
            <ActionButton onClick={() => setCustomPath([])} size="default">
              Clear Path
            </ActionButton>
          )}
        </div>
        {preset === 'custom' && (
          <p className="text-xs text-muted-foreground mt-2">
            Click on the canvas to add points to your custom path. Add at least 2 points.
          </p>
        )}
      </div>

      {/* Canvas */}
      <div className="mb-6 flex justify-center">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className={`border-2 border-border rounded-lg ${
            preset === 'custom' ? 'cursor-crosshair' : ''
          }`}
          onClick={handleCanvasClick}
        />
      </div>

      {/* Integral Result */}
      {integralResult !== null && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Integral Result:
          </h4>
          <div className="p-6 bg-emerald-50 dark:bg-emerald-950 rounded-lg border-2 border-emerald-500">
            <div className="text-center">
              <div className="font-mono text-sm text-foreground/80 mb-2">
                ∫<sub>γ</sub> <MathText>{currentFn.formula.replace('f(z) = ', '')}</MathText> dz =
              </div>
              <div className="font-mono text-2xl font-bold text-emerald-900 dark:text-emerald-100">
                <MathText>{toString(integralResult, 4)}</MathText>
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                Magnitude: <MathText>{Math.sqrt(integralResult.re ** 2 + integralResult.im ** 2).toFixed(4)}</MathText>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Observations:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            For <strong>closed contours</strong> (start = end), try integrating{' '}
            <strong>f(z) = z</strong> - notice it gives 0!
          </li>
          <li>
            Now try <strong>f(z) = 1/z</strong> around a circle containing the origin - you get 2πi
            (non-zero!)
          </li>
          <li>
            The rectangle and circle give the same result whenever they enclose the same
            singularities - closed-contour integrals depend only on the enclosed poles, not on
            the shape of the path
          </li>
          <li>
            Custom paths let you explore more complex contours - try drawing a figure-eight or
            spiral!
          </li>
        </ul>
      </div>
    </div>
  );
}
