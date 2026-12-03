'use client';

import React, { useState } from 'react';
import { Complex, exp, sin, cos, tan, power, divide, log, sqrt } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { ActionButton } from '@/components/shared/DemoControls';

interface FunctionCard {
  name: string;
  formula: string;
  fn: (z: Complex) => Complex;
  description: string;
}

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -3, xMax: 3, yMin: -3, yMax: 3 };

const FUNCTIONS: FunctionCard[] = [
  {
    name: 'Identity',
    formula: 'f(z) = z',
    fn: (z) => z,
    description: 'The simplest function - colors show the natural phase wheel',
  },
  {
    name: 'Exponential',
    formula: 'f(z) = eᶻ',
    fn: (z) => exp(z),
    description: 'Horizontal stripes in the phase, vertical in magnitude',
  },
  {
    name: 'Sine',
    formula: 'f(z) = sin(z)',
    fn: (z) => sin(z),
    description: 'Periodic zeros and symmetric structure',
  },
  {
    name: 'Cosine',
    formula: 'f(z) = cos(z)',
    fn: (z) => cos(z),
    description: 'Similar to sine but shifted by π/2',
  },
  {
    name: 'Tangent',
    formula: 'f(z) = tan(z)',
    fn: (z) => tan(z),
    description: 'Poles at z = (2n+1)π/2',
  },
  {
    name: 'Reciprocal',
    formula: 'f(z) = 1/z',
    fn: (z) => divide({ re: 1, im: 0 }, z),
    description: 'Pole at origin, inverts the plane',
  },
  {
    name: 'Square',
    formula: 'f(z) = z²',
    fn: (z) => power(z, 2),
    description: 'Wraps the plane twice around origin',
  },
  {
    name: 'Cube',
    formula: 'f(z) = z³',
    fn: (z) => power(z, 3),
    description: 'Wraps the plane three times around origin',
  },
  {
    name: 'Logarithm',
    formula: 'f(z) = log(z)',
    fn: (z) => log(z),
    description: 'Inverse of exp, branch cut along negative real axis',
  },
  {
    name: 'Square Root',
    formula: 'f(z) = √z',
    fn: (z) => sqrt(z),
    description: 'Two-valued function, branch cut along negative real axis',
  },
];

/**
 * Gallery of elementary complex functions
 */
export function ElementaryFunctionsGallery() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const selectedFunction = selectedIndex !== null ? FUNCTIONS[selectedIndex] : null;

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {!selectedFunction ? (
        <>
          {/* Gallery Grid */}
          <div className="mb-4">
            <p className="text-sm text-foreground/80 mb-4">
              Click any function to see it in detail:
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {FUNCTIONS.map((func, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedIndex(index)}
                  className="group relative p-3 bg-muted/50 rounded-lg border-2 border-border hover:border-orange-500 dark:hover:border-orange-400 transition-all"
                >
                  <div className="aspect-square mb-2">
                    <DomainColoringPlot
                      fn={func.fn}
                      width={120}
                      height={120}
                      bounds={{ xMin: -2, xMax: 2, yMin: -2, yMax: 2 }}
                      showAxes={false}
                    />
                  </div>
                  <div className="text-xs font-bold text-foreground text-center">
                    {func.name}
                  </div>
                  <div className="text-xs text-muted-foreground text-center font-mono">
                    {func.formula}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
            <p className="font-semibold mb-2">Elementary Functions:</p>
            <p>
              These are the fundamental building blocks of complex analysis. Each has unique
              properties revealed by domain coloring. Notice patterns like:
            </p>
            <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
              <li>Zeros appear as black points where colors converge</li>
              <li>Poles appear as white points where colors radiate</li>
              <li>Colors cycling around a point indicate the winding number</li>
            </ul>
          </div>
        </>
      ) : (
        <>
          {/* Detailed View */}
          <ActionButton onClick={() => setSelectedIndex(null)} size="default" className="mb-4">
            ← Back to Gallery
          </ActionButton>

          <div className="mb-4 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
            <div className="text-2xl font-bold text-amber-900 dark:text-amber-100 mb-1">
              {selectedFunction.name}
            </div>
            <div className="text-lg font-mono text-amber-800 dark:text-amber-200 mb-2">
              {selectedFunction.formula}
            </div>
            <div className="text-sm text-foreground/80">
              {selectedFunction.description}
            </div>
          </div>

          <div className="flex justify-center mb-4">
            <DomainColoringPlot
              fn={selectedFunction.fn}
              width={500}
              height={500}
              bounds={DEFAULT_BOUNDS}
              showAxes={true}
            />
          </div>

          <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
            <p className="font-semibold mb-2">Key Features:</p>
            {getFunctionInsights(selectedFunction.name)}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Get detailed insights for each function
 */
function getFunctionInsights(name: string): React.JSX.Element {
  const insights: Record<string, React.JSX.Element> = {
    Identity: (
      <ul className="list-disc list-inside space-y-1">
        <li>Perfect color wheel centered at origin</li>
        <li>Hue increases counterclockwise (arg(z))</li>
        <li>Brightness increases with distance from origin (|z|)</li>
      </ul>
    ),
    Exponential: (
      <ul className="list-disc list-inside space-y-1">
        <li>No zeros, no poles (entire function)</li>
        <li>Periodic in imaginary direction with period 2πi</li>
        <li>Maps vertical lines to circles, horizontal lines to rays</li>
      </ul>
    ),
    Sine: (
      <ul className="list-disc list-inside space-y-1">
        <li>Zeros at z = nπ for integer n</li>
        <li>Periodic with period 2π</li>
        <li>Odd symmetry: sin(-z) = -sin(z)</li>
      </ul>
    ),
    Cosine: (
      <ul className="list-disc list-inside space-y-1">
        <li>Zeros at z = (2n+1)π/2 for integer n</li>
        <li>Periodic with period 2π</li>
        <li>cos(z) = sin(z + π/2)</li>
      </ul>
    ),
    Tangent: (
      <ul className="list-disc list-inside space-y-1">
        <li>Poles at z = (2n+1)π/2 (where cos(z) = 0)</li>
        <li>Zeros at z = nπ (where sin(z) = 0)</li>
        <li>Periodic with period π</li>
      </ul>
    ),
    Reciprocal: (
      <ul className="list-disc list-inside space-y-1">
        <li>Simple pole at z = 0</li>
        <li>Maps circles to circles (conformal at z ≠ 0)</li>
        <li>Inverts the complex plane: inside ↔ outside</li>
      </ul>
    ),
    Square: (
      <ul className="list-disc list-inside space-y-1">
        <li>Zero of order 2 at origin (colors wrap twice)</li>
        <li>Doubles arguments: arg(z²) = 2·arg(z)</li>
        <li>Squares magnitudes: |z²| = |z|²</li>
      </ul>
    ),
    Cube: (
      <ul className="list-disc list-inside space-y-1">
        <li>Zero of order 3 at origin (colors wrap three times)</li>
        <li>Triples arguments: arg(z³) = 3·arg(z)</li>
        <li>Cubes magnitudes: |z³| = |z|³</li>
      </ul>
    ),
    Logarithm: (
      <ul className="list-disc list-inside space-y-1">
        <li>Branch cut along negative real axis (discontinuity)</li>
        <li>Inverse of exponential function</li>
        <li>Maps circles centered at origin to vertical lines</li>
      </ul>
    ),
    'Square Root': (
      <ul className="list-disc list-inside space-y-1">
        <li>Branch cut along negative real axis</li>
        <li>Two-valued: both √z and -√z are roots</li>
        <li>Halves arguments: arg(√z) = arg(z)/2</li>
      </ul>
    ),
  };

  return insights[name] || <p>Explore this function&apos;s beautiful structure!</p>;
}
