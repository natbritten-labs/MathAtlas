'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Complex, add, divide, power } from '@/lib/complex';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type GridMappingType = 'identity' | 'z^2' | 'exp' | '1/z' | 'joukowsky';

interface GridMapping {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  description: string;
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number };
}

const GRID_MAPPINGS: Record<GridMappingType, GridMapping> = {
  identity: {
    name: 'Identity (no transformation)',
    formula: 'w = z',
    fn: (z) => z,
    description: 'No transformation - grid stays rectangular',
    bounds: { xMin: -2, xMax: 2, yMin: -2, yMax: 2 },
  },
  'z^2': {
    name: 'Squaring',
    formula: 'w = z²',
    fn: (z) => power(z, 2),
    description: 'Doubles angles, squares distances. Right half-plane → full plane.',
    bounds: { xMin: -4, xMax: 4, yMin: -4, yMax: 4 },
  },
  exp: {
    name: 'Exponential',
    formula: 'w = e^z',
    fn: (z) => {
      const magnitude = Math.exp(z.re);
      return {
        re: magnitude * Math.cos(z.im),
        im: magnitude * Math.sin(z.im),
      };
    },
    description: 'Vertical lines → circles, horizontal lines → rays',
    bounds: { xMin: -15, xMax: 15, yMin: -15, yMax: 15 },
  },
  '1/z': {
    name: 'Inversion',
    formula: 'w = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    description: 'Inverts distances: far becomes near, near becomes far',
    bounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
  },
  joukowsky: {
    name: 'Joukowsky',
    formula: 'w = z + 1/z',
    fn: (z) => {
      const oneOverZ = divide({ re: 1, im: 0 }, z);
      return add(z, oneOverZ);
    },
    description: 'Airfoil transformation - maps circles to airfoil shapes',
    bounds: { xMin: -4, xMax: 4, yMin: -4, yMax: 4 },
  },
};

/**
 * Grid Transformer
 */
export function GridTransformer() {
  const [selectedMapping, setSelectedMapping] = useState<GridMappingType>('identity');
  const [gridDensity, setGridDensity] = useState(8);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const mapping = GRID_MAPPINGS[selectedMapping];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#ffffff';
    if (document.documentElement.classList.contains('dark')) {
      ctx.fillStyle = '#1f2937';
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw transformed grid
    drawTransformedGrid(ctx, mapping, gridDensity);
  }, [selectedMapping, gridDensity, mapping]);

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Mapping Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a transformation:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(GRID_MAPPINGS) as GridMappingType[]).map((key) => {
            const m = GRID_MAPPINGS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedMapping(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedMapping === key
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950'
                    : 'border-border bg-card hover:border-indigo-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{m.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{m.formula}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Info */}
      <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-950 rounded-lg border border-indigo-200 dark:border-indigo-800">
        <div className="text-lg font-bold text-indigo-900 dark:text-indigo-100 mb-2">
          <MathText>{mapping.name}</MathText>: <MathText>{mapping.formula}</MathText>
        </div>
        <div className="text-sm text-foreground/80"><MathText>{mapping.description}</MathText></div>
      </div>

      {/* Grid Density Slider */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Grid Density: {gridDensity} lines
        </label>
        <RangeInput
          min={4}
          max={16}
          step={2}
          value={gridDensity}
          onChange={(e) => setGridDensity(parseInt(e.target.value))}
          className="w-full"
        />
      </div>

      {/* Canvas Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Transformed Grid (w-plane):
        </h4>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            width={500}
            height={500}
            className="border border-border rounded-lg bg-card"
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Notice how perpendicular grid lines remain perpendicular (angles preserved!)
        </p>
      </div>

      {/* Angle Preservation Explanation */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Angle Preservation in Action:</p>
        <div className="space-y-2">
          <p>
            In the original z-plane, the grid has perpendicular horizontal and vertical lines
            (intersecting at 90°).
          </p>
          <p>
            After applying the conformal mapping, the grid may stretch, compress, or curve, but at
            every intersection point, the transformed curves still meet at <strong>90°</strong>!
          </p>
          <p className="mt-3">
            <strong>Why?</strong> Because conformal mappings preserve angles. This is the defining
            property that makes them so useful in physics and engineering.
          </p>
          <div className="mt-3 p-3 bg-indigo-50 dark:bg-indigo-950 rounded border border-indigo-300 dark:border-indigo-700">
            <div className="text-xs">
              <strong>Technical note:</strong> Conformality requires f&apos;(z) ≠ 0. At critical
              points (where f&apos;(z) = 0), the angle-preserving property breaks down. For
              example, w = z² has a critical point at z = 0.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Helper function to draw transformed grid
 */
function drawTransformedGrid(
  ctx: CanvasRenderingContext2D,
  mapping: GridMapping,
  gridDensity: number
) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const { bounds } = mapping;

  // Determine input bounds for z-plane (smaller region for cleaner visualization)
  const inputBounds = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

  // Helper to map w-plane coordinates to canvas pixels
  const wToPixel = (w: Complex): [number, number] => {
    const px = ((w.re - bounds.xMin) / (bounds.xMax - bounds.xMin)) * width;
    const py = height - ((w.im - bounds.yMin) / (bounds.yMax - bounds.yMin)) * height;
    return [px, py];
  };

  ctx.strokeStyle = document.documentElement.classList.contains('dark')
    ? '#6366f1'
    : '#4f46e5';
  ctx.lineWidth = 1.5;

  // Draw vertical lines (constant Re(z))
  for (let i = 0; i <= gridDensity; i++) {
    const re = inputBounds.xMin + (i / gridDensity) * (inputBounds.xMax - inputBounds.xMin);

    ctx.beginPath();
    let firstPoint = true;

    for (let j = 0; j <= 100; j++) {
      const im = inputBounds.yMin + (j / 100) * (inputBounds.yMax - inputBounds.yMin);
      const z = { re, im };
      const w = mapping.fn(z);

      // Skip if w is too large or invalid
      if (
        !isFinite(w.re) ||
        !isFinite(w.im) ||
        Math.abs(w.re) > 1000 ||
        Math.abs(w.im) > 1000
      ) {
        continue;
      }

      const [px, py] = wToPixel(w);

      if (firstPoint) {
        ctx.moveTo(px, py);
        firstPoint = false;
      } else {
        ctx.lineTo(px, py);
      }
    }

    ctx.stroke();
  }

  // Draw horizontal lines (constant Im(z))
  ctx.strokeStyle = document.documentElement.classList.contains('dark')
    ? '#ec4899'
    : '#db2777';

  for (let i = 0; i <= gridDensity; i++) {
    const im = inputBounds.yMin + (i / gridDensity) * (inputBounds.yMax - inputBounds.yMin);

    ctx.beginPath();
    let firstPoint = true;

    for (let j = 0; j <= 100; j++) {
      const re = inputBounds.xMin + (j / 100) * (inputBounds.xMax - inputBounds.xMin);
      const z = { re, im };
      const w = mapping.fn(z);

      // Skip if w is too large or invalid
      if (
        !isFinite(w.re) ||
        !isFinite(w.im) ||
        Math.abs(w.re) > 1000 ||
        Math.abs(w.im) > 1000
      ) {
        continue;
      }

      const [px, py] = wToPixel(w);

      if (firstPoint) {
        ctx.moveTo(px, py);
        firstPoint = false;
      } else {
        ctx.lineTo(px, py);
      }
    }

    ctx.stroke();
  }

  // Draw axes
  ctx.strokeStyle = document.documentElement.classList.contains('dark')
    ? '#6b7280'
    : '#9ca3af';
  ctx.lineWidth = 2;

  // Re axis
  ctx.beginPath();
  const [x1, y1] = wToPixel({ re: bounds.xMin, im: 0 });
  const [x2, y2] = wToPixel({ re: bounds.xMax, im: 0 });
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Im axis
  ctx.beginPath();
  const [x3, y3] = wToPixel({ re: 0, im: bounds.yMin });
  const [x4, y4] = wToPixel({ re: 0, im: bounds.yMax });
  ctx.moveTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.stroke();
}
