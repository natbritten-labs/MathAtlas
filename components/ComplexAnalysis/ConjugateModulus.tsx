'use client';

import React, { useState } from 'react';
import { Complex, conjugate, modulus, multiply, toString } from '@/lib/complex';
import { ComplexPlane } from './ComplexPlane';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Interactive demo showing complex conjugate and modulus
 * Conjugate = reflection across real axis
 * Modulus = distance from origin
 * Identity: z · z̄ = |z|²
 */
export function ConjugateModulus() {
  const [z, setZ] = useState<Complex>({ re: 2, im: 1.5 });

  const zBar = conjugate(z);
  const mod = modulus(z);
  const product = multiply(z, zBar);

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Input Controls */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3">
          Choose a complex number z:
        </h4>
        <div className="space-y-2">
          <div>
            <label className="text-xs text-foreground/80">
              Real part: {z.re.toFixed(2)}
            </label>
            <RangeInput
              min={-3}
              max={3}
              step={0.1}
              value={z.re}
              onChange={(e) => setZ({ ...z, re: parseFloat(e.target.value) })}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-xs text-foreground/80">
              Imaginary part: {z.im.toFixed(2)}
            </label>
            <RangeInput
              min={-3}
              max={3}
              step={0.1}
              value={z.im}
              onChange={(e) => setZ({ ...z, im: parseFloat(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>
        <div className="mt-3 text-center">
          <span className="text-lg font-bold text-blue-900 dark:text-blue-100">
            z = {toString(z, 2)}
          </span>
        </div>
      </div>

      {/* Results Display */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {/* Conjugate */}
        <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-200 dark:border-purple-800">
          <h5 className="text-xs font-semibold text-purple-900 dark:text-purple-100 mb-2">
            Conjugate (z̄)
          </h5>
          <p className="text-lg font-bold text-purple-900 dark:text-purple-100">
            {toString(zBar, 2)}
          </p>
          <p className="text-xs text-foreground/80 mt-2">
            Reflects across real axis: (a + bi)̄ = a - bi
          </p>
        </div>

        {/* Modulus */}
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <h5 className="text-xs font-semibold text-green-900 dark:text-green-100 mb-2">
            Modulus (|z|)
          </h5>
          <p className="text-lg font-bold text-green-900 dark:text-green-100">
            {mod.toFixed(3)}
          </p>
          <p className="text-xs text-foreground/80 mt-2">
            Distance from origin: √(a² + b²)
          </p>
        </div>

        {/* Product */}
        <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
          <h5 className="text-xs font-semibold text-orange-900 dark:text-orange-100 mb-2">
            z · z̄
          </h5>
          <p className="text-lg font-bold text-orange-900 dark:text-orange-100">
            {product.re.toFixed(3)}
          </p>
          <p className="text-xs text-foreground/80 mt-2">
            = |z|² = {(mod * mod).toFixed(3)}
          </p>
        </div>
      </div>

      {/* Identity Verification */}
      <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-bold text-amber-900 dark:text-amber-100 mb-2">
          Beautiful Identity Verification
        </h4>
        <div className="text-center space-y-1 text-foreground">
          <p className="text-lg">
            z · z̄ = ({z.re.toFixed(2)} + {z.im.toFixed(2)}i) · ({zBar.re.toFixed(2)} +{' '}
            {zBar.im.toFixed(2)}i)
          </p>
          <p className="text-lg">= {product.re.toFixed(3)}</p>
          <p className="text-lg font-bold">
            |z|² = ({mod.toFixed(3)})² = {(mod * mod).toFixed(3)}
          </p>
          <p className="text-sm text-amber-800 dark:text-amber-200 mt-2">
            {Math.abs(product.re - mod * mod) < 0.001 ? '✓ Identity holds!' : ''}
          </p>
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-4">
        <ComplexPlane
          width={600}
          height={600}
          xMin={-4}
          xMax={4}
          yMin={-4}
          yMax={4}
          showGrid={true}
          showAxes={true}
          showUnitCircle={false}
          points={[
            { z, color: '#3b82f6', label: 'z', size: 8 },
            { z: zBar, color: '#a855f7', label: 'z̄', size: 8 },
          ]}
          vectors={[
            { from: { re: 0, im: 0 }, to: z, color: '#3b82f6', label: `|z| = ${mod.toFixed(2)}` },
            {
              from: { re: 0, im: 0 },
              to: zBar,
              color: '#a855f7',
              label: `|z̄| = ${mod.toFixed(2)}`,
            },
          ]}
          lines={[
            // Show reflection symmetry
            {
              from: z,
              to: zBar,
              color: '#e5e7eb',
              dashed: true,
            },
          ]}
          circles={[
            // Circle with radius |z|
            {
              center: { re: 0, im: 0 },
              radius: mod,
              color: '#10b981',
            },
          ]}
        />
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 space-y-2 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold">Complex Conjugate (z̄):</p>
        <p>
          The conjugate reflects z across the real axis. If z = a + bi, then z̄ = a - bi. Notice
          that both z and z̄ lie on the same circle (same distance from origin).
        </p>
        <p className="font-semibold mt-3">Modulus (|z|):</p>
        <p>
          The modulus is the distance from the origin to z. It&apos;s always non-negative and
          equals 0 only when z = 0. The green circle shows all points with the same modulus as z.
        </p>
        <p className="font-semibold mt-3">The Identity z · z̄ = |z|²:</p>
        <p>
          This beautiful identity shows that multiplying a number by its conjugate always gives a
          real number (the square of its modulus). This is incredibly useful for simplifying
          complex fractions!
        </p>
      </div>
    </div>
  );
}
