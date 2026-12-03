'use client';

import React, { useState } from 'react';
import { Complex, fromPolar, power, toString } from '@/lib/complex';
import { ComplexPlane } from './ComplexPlane';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Interactive demo showing nth roots of unity
 * Solutions to z^n = 1 form a regular polygon on the unit circle
 * Connects to group theory (cyclic groups)
 */
export function RootsOfUnity() {
  const [n, setN] = useState(6);

  // Calculate the n roots of unity
  const roots: Complex[] = [];
  for (let k = 0; k < n; k++) {
    const theta = (2 * Math.PI * k) / n;
    roots.push(fromPolar(1, theta));
  }

  // Create points for visualization
  const points = roots.map((root, k) => ({
    z: root,
    color: k === 0 ? '#f97316' : '#3b82f6',
    label: k === 0 ? 'ω⁰ = 1' : k === 1 ? 'ω' : `ω${toSuperscript(k)}`,
    size: k === 0 ? 8 : 6,
  }));

  // Create vectors from origin to each root
  const vectors = roots.map((root, k) => ({
    from: { re: 0, im: 0 } as Complex,
    to: root,
    color: k === 0 ? '#f97316' : k === 1 ? '#10b981' : '#3b82f6',
  }));

  // Create lines connecting consecutive roots to show polygon
  const lines = roots.map((root, k) => ({
    from: root,
    to: roots[(k + 1) % n],
    color: '#e5e7eb',
  }));

  // Primitive root (ω = e^(2πi/n))
  const omega = roots[1] || { re: 1, im: 0 };

  // Verify that ω^n = 1
  const omegaToN = power(omega, n);

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Controls */}
      <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-200 dark:border-purple-800">
        <h4 className="text-sm font-bold text-purple-900 dark:text-purple-100 mb-3">
          Find the nth roots of unity:
        </h4>
        <div>
          <label className="text-xs text-foreground/80">
            n = {n} (number of roots)
          </label>
          <RangeInput
            min={2}
            max={12}
            step={1}
            value={n}
            onChange={(e) => setN(parseInt(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="mt-3 text-center">
          <span className="text-lg font-bold text-purple-900 dark:text-purple-100">
            Solving: z<sup>{n}</sup> = 1
          </span>
        </div>
      </div>

      {/* Key Information */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Primitive Root */}
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <h5 className="text-xs font-semibold text-green-900 dark:text-green-100 mb-2">
            Primitive Root (ω)
          </h5>
          <p className="text-sm font-mono text-green-900 dark:text-green-100">
            ω = e<sup>2πi/{n}</sup>
          </p>
          <p className="text-sm font-mono text-green-900 dark:text-green-100 mt-1">
            = {toString(omega, 3)}
          </p>
          <p className="text-xs text-foreground/80 mt-2">
            All roots are powers of ω: 1, ω, ω², ..., ω<sup>{n - 1}</sup>
          </p>
        </div>

        {/* Angle Between Roots */}
        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
          <h5 className="text-xs font-semibold text-blue-900 dark:text-blue-100 mb-2">
            Geometric Pattern
          </h5>
          <p className="text-sm font-mono text-blue-900 dark:text-blue-100">
            Angle: 360°/{n} = {(360 / n).toFixed(1)}°
          </p>
          <p className="text-sm font-mono text-blue-900 dark:text-blue-100 mt-1">
            = 2π/{n} ≈ {((2 * Math.PI) / n).toFixed(3)} rad
          </p>
          <p className="text-xs text-foreground/80 mt-2">
            Forms a regular {n}-gon on the unit circle
          </p>
        </div>
      </div>

      {/* Verification */}
      <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-bold text-amber-900 dark:text-amber-100 mb-2">
          ✓ Verification: ω<sup>{n}</sup> = 1
        </h4>
        <div className="text-center text-foreground">
          <p className="text-sm">
            ({toString(omega, 3)})<sup>{n}</sup> ={' '}
            {Math.abs(omegaToN.re - 1) < 0.001 && Math.abs(omegaToN.im) < 0.001
              ? '1.000'
              : toString(omegaToN, 3)}
          </p>
          <p className="text-xs text-amber-800 dark:text-amber-200 mt-1">
            {Math.abs(omegaToN.re - 1) < 0.001 && Math.abs(omegaToN.im) < 0.001
              ? '✓ Confirmed!'
              : '(Small rounding errors may occur)'}
          </p>
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-4">
        <ComplexPlane
          width={600}
          height={600}
          xMin={-1.5}
          xMax={1.5}
          yMin={-1.5}
          yMax={1.5}
          showGrid={true}
          showAxes={true}
          showUnitCircle={true}
          points={points}
          vectors={vectors}
          lines={lines}
        />
      </div>

      {/* List of Roots */}
      <div className="mb-4 p-4 bg-muted/50 rounded-lg">
        <h5 className="text-sm font-semibold text-foreground mb-3">
          All {n} roots of unity:
        </h5>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm font-mono">
          {roots.map((root, k) => (
            <div key={k} className="text-foreground/80">
              ω<sup>{k}</sup> = {toString(root, 2)}
            </div>
          ))}
        </div>
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 space-y-2 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold">Beautiful Symmetry:</p>
        <p>
          The nth roots of unity are evenly spaced around the unit circle, forming a perfect
          regular polygon. They&apos;re given by: z<sub>k</sub> = e<sup>2πik/n</sup> for k =
          0, 1, 2, ..., n-1.
        </p>
        <p className="font-semibold mt-3">Connection to Group Theory:</p>
        <p>
          These roots form a <strong>cyclic group</strong> under multiplication! The generator ω
          has order n (ω<sup>n</sup> = 1), and every root is a power of ω. If you studied group
          theory with the Rubik&apos;s Cube module, you&apos;ve seen cyclic groups before!
        </p>
        <p className="italic mt-2">
          Formula: z<sub>k</sub> = cos(2πk/n) + i·sin(2πk/n)
        </p>
      </div>
    </div>
  );
}

// Helper to convert number to superscript
function toSuperscript(n: number): string {
  const superscripts: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };

  return n
    .toString()
    .split('')
    .map((digit) => superscripts[digit] || digit)
    .join('');
}
