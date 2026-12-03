'use client';

import React, { useState } from 'react';
import { Complex, add, power, toString } from '@/lib/complex';
import { ComplexPlane } from './ComplexPlane';
import { DomainColoringPlot } from './DomainColoringPlot';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

interface Polynomial {
  name: string;
  description: string;
  roots: Complex[];
  fn: (z: Complex) => Complex;
}

const POLYNOMIALS: Polynomial[] = [
  {
    name: 'z² - 1',
    description: 'Two real roots: ±1',
    roots: [
      { re: 1, im: 0 },
      { re: -1, im: 0 },
    ],
    fn: (z) => add(power(z, 2), { re: -1, im: 0 }),
  },
  {
    name: 'z² + 1',
    description: 'Two imaginary roots: ±i',
    roots: [
      { re: 0, im: 1 },
      { re: 0, im: -1 },
    ],
    fn: (z) => add(power(z, 2), { re: 1, im: 0 }),
  },
  {
    name: 'z³ - 1',
    description: 'Three cube roots of unity',
    roots: [
      { re: 1, im: 0 },
      { re: -0.5, im: Math.sqrt(3) / 2 },
      { re: -0.5, im: -Math.sqrt(3) / 2 },
    ],
    fn: (z) => add(power(z, 3), { re: -1, im: 0 }),
  },
  {
    name: 'z⁴ - 1',
    description: 'Four fourth roots of unity',
    roots: [
      { re: 1, im: 0 },
      { re: 0, im: 1 },
      { re: -1, im: 0 },
      { re: 0, im: -1 },
    ],
    fn: (z) => add(power(z, 4), { re: -1, im: 0 }),
  },
  {
    name: 'z⁵ - 1',
    description: 'Five fifth roots of unity',
    roots: Array.from({ length: 5 }, (_, k) => ({
      re: Math.cos((2 * Math.PI * k) / 5),
      im: Math.sin((2 * Math.PI * k) / 5),
    })),
    fn: (z) => add(power(z, 5), { re: -1, im: 0 }),
  },
  {
    name: '(z-1)(z+1)(z-i)(z+i)',
    description: 'Four roots at ±1, ±i',
    roots: [
      { re: 1, im: 0 },
      { re: -1, im: 0 },
      { re: 0, im: 1 },
      { re: 0, im: -1 },
    ],
    fn: (z) => {
      // (z² - 1)(z² + 1) = z⁴ - 1
      return add(power(z, 4), { re: -1, im: 0 });
    },
  },
];

/**
 * Polynomial root finder with visualization
 */
export function PolynomialRootFinder() {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const polynomial = POLYNOMIALS[selectedIndex];

  // Create points for root visualization
  const rootPoints = polynomial.roots.map((root, i) => ({
    z: root,
    color: '#f97316',
    label: `Root ${i + 1}`,
    size: 8,
  }));

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Polynomial Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a polynomial:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {POLYNOMIALS.map((poly, index) => (
            <button
              key={index}
              onClick={() => setSelectedIndex(index)}
              className={`p-3 rounded-lg border-2 transition-all ${
                selectedIndex === index
                  ? 'border-orange-500 bg-primary/10'
                  : 'border-border bg-card hover:border-orange-300'
              }`}
            >
              <div className="font-mono text-sm font-bold text-foreground">
                {poly.name}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {poly.roots.length} root{poly.roots.length === 1 ? '' : 's'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Polynomial Info */}
      <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-200 dark:border-yellow-800">
        <div className="text-lg font-bold text-yellow-900 dark:text-yellow-100 mb-1">
          p(z) = {polynomial.name}
        </div>
        <div className="text-sm text-foreground/80">{polynomial.description}</div>
        <div className="text-xs text-muted-foreground mt-2">
          Degree: {polynomial.roots.length} • Roots: {polynomial.roots.length}
        </div>
      </div>

      {/* Visualizations */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Domain Coloring */}
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Domain Coloring of p(z)
          </h4>
          <DomainColoringPlot
            fn={polynomial.fn}
            width={300}
            height={300}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
          <p className="text-xs text-muted-foreground mt-2">
            Black points show zeros where p(z) = 0
          </p>
        </div>

        {/* Root Plot */}
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Roots in the Complex Plane
          </h4>
          <ComplexPlane
            width={300}
            height={300}
            xMin={-2}
            xMax={2}
            yMin={-2}
            yMax={2}
            showGrid={true}
            showAxes={true}
            showUnitCircle={true}
            points={rootPoints}
          />
          <p className="text-xs text-muted-foreground mt-2">
            Orange points show the {polynomial.roots.length} root
            {polynomial.roots.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Root List */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          All Roots (Cartesian Form):
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-sm text-foreground/80">
          {polynomial.roots.map((root, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-module font-bold">
                Root {i + 1}:
              </span>
              <span>{toString(root, 3)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Fundamental Theorem */}
      <div className="text-sm text-foreground/80 space-y-2 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
        <p className="font-semibold">Fundamental Theorem of Algebra:</p>
        <p>
          Every non-constant polynomial of degree <em>n</em> has exactly <em>n</em> roots in the
          complex numbers (counting multiplicity). This is why complex numbers are called{' '}
          <strong>algebraically closed</strong>!
        </p>
        <p className="italic">
          Example: The polynomial {polynomial.name} has degree {polynomial.roots.length}, so it
          must have exactly {polynomial.roots.length} root{polynomial.roots.length === 1 ? '' : 's'}
          .
        </p>
        <p className="mt-3 font-semibold">Domain Coloring Insight:</p>
        <p>
          Notice how colors cycle around each zero in the domain coloring plot. The number of
          times colors wrap around indicates the <strong>multiplicity</strong> of the root.
          Simple roots have colors wrapping once.
        </p>
      </div>
    </div>
  );
}
