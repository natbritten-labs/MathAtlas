'use client';

import React, { useState } from 'react';
import { Complex, modulus, arg, fromPolar, toString } from '@/lib/complex';
import { ComplexPlane } from './ComplexPlane';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Interactive demo showing conversion between Cartesian and Polar forms
 * Demonstrates Euler's formula: e^(iθ) = cos(θ) + i·sin(θ)
 */
export function PolarConverter() {
  const [z, setZ] = useState<Complex>({ re: 2, im: 1.5 });

  const r = modulus(z);
  const theta = arg(z);
  const thetaDeg = (theta * 180) / Math.PI;

  // Update from polar form
  const updateFromPolar = (newR: number, newTheta: number) => {
    const newZ = fromPolar(newR, newTheta);
    setZ(newZ);
  };

  // Create angle arc visualization
  const arcPoints: Complex[] = [];
  const numArcPoints = 20;
  for (let i = 0; i <= numArcPoints; i++) {
    const t = (i / numArcPoints) * theta;
    arcPoints.push(fromPolar(r * 0.3, t));
  }

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Cartesian Form */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3">
          Cartesian Form: a + bi
        </h4>
        <div className="space-y-2">
          <div>
            <label className="text-xs text-foreground/80">
              Real part (a): {z.re.toFixed(2)}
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
              Imaginary part (b): {z.im.toFixed(2)}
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

      {/* Polar Form */}
      <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-200 dark:border-purple-800">
        <h4 className="text-sm font-bold text-purple-900 dark:text-purple-100 mb-3">
          Polar Form: r∠θ
        </h4>
        <div className="space-y-2">
          <div>
            <label className="text-xs text-foreground/80">
              Modulus (r): {r.toFixed(2)}
            </label>
            <RangeInput
              min={0}
              max={4}
              step={0.1}
              value={r}
              onChange={(e) => updateFromPolar(parseFloat(e.target.value), theta)}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-xs text-foreground/80">
              Argument (θ): {thetaDeg.toFixed(1)}° ({theta.toFixed(2)} rad)
            </label>
            <RangeInput
              min={-Math.PI}
              max={Math.PI}
              step={0.05}
              value={theta}
              onChange={(e) => updateFromPolar(r, parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <div className="mt-3 text-center">
          <span className="text-lg font-bold text-purple-900 dark:text-purple-100">
            z = {r.toFixed(2)}∠{thetaDeg.toFixed(1)}°
          </span>
        </div>
      </div>

      {/* Euler's Formula */}
      <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-bold text-amber-900 dark:text-amber-100 mb-2">
          Euler&apos;s Formula
        </h4>
        <div className="text-center text-foreground">
          <p className="text-lg font-mono">
            z = r · e<sup>iθ</sup> = r · (cos θ + i sin θ)
          </p>
          <p className="text-sm mt-2">
            = {r.toFixed(2)} · (cos({thetaDeg.toFixed(1)}°) + i sin({thetaDeg.toFixed(1)}°))
          </p>
          <p className="text-sm">
            = {r.toFixed(2)} · ({Math.cos(theta).toFixed(2)} + i·{Math.sin(theta).toFixed(2)})
          </p>
          <p className="text-sm">= {toString(z, 2)}</p>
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
          showUnitCircle={true}
          points={[{ z, color: '#f97316', label: 'z', size: 8 }]}
          vectors={[
            { from: { re: 0, im: 0 }, to: z, color: '#f97316', label: `r = ${r.toFixed(2)}` },
          ]}
          lines={[
            // Horizontal line to show real part
            {
              from: { re: 0, im: 0 },
              to: { re: z.re, im: 0 },
              color: '#3b82f6',
              dashed: true,
            },
            // Vertical line to show imaginary part
            {
              from: { re: z.re, im: 0 },
              to: z,
              color: '#10b981',
              dashed: true,
            },
          ]}
          circles={[
            // Circle with radius r
            {
              center: { re: 0, im: 0 },
              radius: r,
              color: '#9ca3af',
            },
          ]}
        />
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 space-y-2 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold">Two Ways to Describe the Same Number:</p>
        <p>
          <strong>Cartesian:</strong> z = a + bi (horizontal + vertical components)
        </p>
        <p>
          <strong>Polar:</strong> z = r∠θ (distance from origin + angle from positive real axis)
        </p>
        <p className="font-semibold mt-3">Euler&apos;s Beautiful Formula:</p>
        <p>
          e<sup>iθ</sup> = cos(θ) + i·sin(θ) connects exponentials, trigonometry, and complex
          numbers in one elegant equation. This makes multiplication and powers much easier in
          polar form!
        </p>
        <p className="italic">
          Conversion: a = r·cos(θ), b = r·sin(θ), r = √(a² + b²), θ = arctan(b/a)
        </p>
      </div>
    </div>
  );
}
