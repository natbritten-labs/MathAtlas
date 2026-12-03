'use client';

import React, { useState } from 'react';
import { Complex, divide, power } from '@/lib/complex';
import { DomainColoringPlot } from './DomainColoringPlot';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

// Constant bounds to avoid re-render loops
const DEFAULT_BOUNDS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };

type DomainType = 'upper-half' | 'right-half' | 'strip' | 'wedge';

interface RiemannDomain {
  name: string;
  description: string;
  originalDomain: string;
  mapping: string;
  mapFn: (z: Complex) => Complex;
  inverseMapFn: (w: Complex) => Complex;
  explanation: string;
}

const DOMAINS: Record<DomainType, RiemannDomain> = {
  'upper-half': {
    name: 'Upper Half-Plane',
    description: 'The set H = {z : Im(z) > 0}',
    originalDomain: 'Im(z) > 0',
    mapping: 'w = (z-i)/(z+i)',
    mapFn: (z) => {
      // Möbius: (z-i)/(z+i) maps upper half-plane to unit disk
      const numerator = { re: z.re, im: z.im - 1 };
      const denominator = { re: z.re, im: z.im + 1 };
      return divide(numerator, denominator);
    },
    inverseMapFn: (w) => {
      // Inverse: z = i(1+w)/(1-w)
      const onePlusW = { re: 1 + w.re, im: w.im };
      const oneMinusW = { re: 1 - w.re, im: -w.im };
      const ratio = divide(onePlusW, oneMinusW);
      return { re: -ratio.im, im: ratio.re };
    },
    explanation:
      'This Möbius transformation maps the upper half-plane (Im z > 0) to the unit disk |w| < 1. The real axis maps to the unit circle, and the point at infinity maps to w = 1.',
  },
  'right-half': {
    name: 'Right Half-Plane',
    description: 'The set {z : Re(z) > 0}',
    originalDomain: 'Re(z) > 0',
    mapping: 'w = (z-1)/(z+1)',
    mapFn: (z) => {
      // Möbius: (z-1)/(z+1) maps right half-plane to unit disk
      const numerator = { re: z.re - 1, im: z.im };
      const denominator = { re: z.re + 1, im: z.im };
      return divide(numerator, denominator);
    },
    inverseMapFn: (w) => {
      // Inverse: z = (1+w)/(1-w)
      const onePlusW = { re: 1 + w.re, im: w.im };
      const oneMinusW = { re: 1 - w.re, im: -w.im };
      return divide(onePlusW, oneMinusW);
    },
    explanation:
      'Maps the right half-plane (Re z > 0) to the unit disk. The imaginary axis maps to the unit circle, and the point 1 maps to the origin.',
  },
  strip: {
    name: 'Horizontal Strip',
    description: 'The strip {z : 0 < Im(z) < π}',
    originalDomain: '0 < Im(z) < π',
    mapping: 'w = (e^z - i)/(e^z + i)',
    mapFn: (z) => {
      // Map strip to disk via composition: first e^z (strip → upper half-plane),
      // then the Cayley map ζ ↦ (ζ - i)/(ζ + i) (upper half-plane → disk)
      const ez = {
        re: Math.exp(z.re) * Math.cos(z.im),
        im: Math.exp(z.re) * Math.sin(z.im),
      };
      const numerator = { re: ez.re, im: ez.im - 1 };
      const denominator = { re: ez.re, im: ez.im + 1 };
      return divide(numerator, denominator);
    },
    inverseMapFn: (w) => {
      // Inverse: e^z = i(1+w)/(1-w), then take log (principal branch)
      const onePlusW = { re: 1 + w.re, im: w.im };
      const oneMinusW = { re: 1 - w.re, im: -w.im };
      const ratio = divide(onePlusW, oneMinusW);
      const ez = { re: -ratio.im, im: ratio.re };
      const r = Math.sqrt(ez.re * ez.re + ez.im * ez.im);
      const theta = Math.atan2(ez.im, ez.re);
      return { re: Math.log(r), im: theta };
    },
    explanation:
      'Maps the horizontal strip 0 < Im(z) < π to the unit disk. First e^z maps the strip to the upper half-plane, then a Möbius transformation maps to the disk.',
  },
  wedge: {
    name: 'Wedge (Angular Sector)',
    description: 'The wedge {z : 0 < arg(z) < π/2}',
    originalDomain: '0 < arg(z) < π/2',
    mapping: 'w = (z² - i)/(z² + i)',
    mapFn: (z) => {
      // Square to open wedge into the upper half-plane, then Cayley map to disk
      const z2 = power(z, 2);
      const numerator = { re: z2.re, im: z2.im - 1 };
      const denominator = { re: z2.re, im: z2.im + 1 };
      return divide(numerator, denominator);
    },
    inverseMapFn: (w) => {
      // Inverse: z² = i(1+w)/(1-w), then take square root (principal branch)
      const onePlusW = { re: 1 + w.re, im: w.im };
      const oneMinusW = { re: 1 - w.re, im: -w.im };
      const ratio = divide(onePlusW, oneMinusW);
      const zSquared = { re: -ratio.im, im: ratio.re };
      const r = Math.sqrt(Math.sqrt(zSquared.re * zSquared.re + zSquared.im * zSquared.im));
      const theta = Math.atan2(zSquared.im, zSquared.re) / 2;
      return { re: r * Math.cos(theta), im: r * Math.sin(theta) };
    },
    explanation:
      'Maps a 90° wedge (first quadrant) to the unit disk. First z² opens the wedge to a half-plane, then a Möbius transformation maps to the disk.',
  },
};

/**
 * Riemann Mapping Demo
 */
export function RiemannMappingDemo() {
  const [selectedDomain, setSelectedDomain] = useState<DomainType>('upper-half');
  const [showOriginal, setShowOriginal] = useState(false);

  const domain = DOMAINS[selectedDomain];

  // For visualization: show either the original domain or the unit disk
  const displayFn = showOriginal
    ? (z: Complex) => z // Identity - show original
    : domain.mapFn; // Show mapped to disk

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Domain Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a simply connected domain:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-2 gap-3">
          {(Object.keys(DOMAINS) as DomainType[]).map((key) => {
            const d = DOMAINS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedDomain(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedDomain === key
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-950'
                    : 'border-border bg-card hover:border-purple-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground"><MathText>{d.name}</MathText></div>
                <div className="font-mono text-xs text-muted-foreground mt-1">
                  <MathText>{d.originalDomain}</MathText>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Domain Info */}
      <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border border-purple-200 dark:border-purple-800">
        <div className="text-lg font-bold text-purple-900 dark:text-purple-100 mb-2">
          <MathText>{domain.name}</MathText>
        </div>
        <div className="text-sm text-foreground/80 mb-2">
          <strong>Original Domain:</strong> <MathText>{domain.description}</MathText>
        </div>
        <div className="text-sm text-foreground/80 mb-2">
          <strong>Mapping:</strong> <span className="font-mono"><MathText>{domain.mapping}</MathText></span>
        </div>
        <div className="text-sm text-foreground/80"><MathText>{domain.explanation}</MathText></div>
      </div>

      {/* View Toggle */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <label className="text-sm font-medium text-foreground/80">
            Viewing Mode:
          </label>
          <ToggleButton
            pressed={showOriginal}
            onPressedChange={() => setShowOriginal(!showOriginal)}
            tone="blue"
            size="default"
          >
            {showOriginal ? 'Original Domain' : 'Mapped to Unit Disk'}
          </ToggleButton>
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          {showOriginal ? 'Original Domain (z-plane)' : 'Mapped to Unit Disk (w-plane)'}
        </h4>
        <div className="flex justify-center">
          <DomainColoringPlot
            fn={displayFn}
            width={400}
            height={400}
            bounds={DEFAULT_BOUNDS}
            showAxes={true}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          {showOriginal
            ? 'The original simply connected domain'
            : 'Conformally mapped to the unit disk |w| < 1'}
        </p>
      </div>

      {/* Riemann Mapping Theorem Statement */}
      <div className="mb-6 p-6 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-purple-500">
        <h4 className="text-sm font-semibold text-purple-900 dark:text-purple-100 mb-3">
          Riemann Mapping Theorem:
        </h4>
        <div className="text-foreground mb-4">
          Every simply connected domain D ⊂ ℂ (except ℂ itself) can be conformally mapped onto the
          unit disk <span className="font-mono">D = {'{'}w : |w| &lt; 1{'}'}</span>.
        </div>
        <div className="text-sm text-foreground/80 space-y-2">
          <p>
            <strong>Simply connected</strong> means the domain has no holes - you can shrink any
            closed loop to a point.
          </p>
          <p>
            <strong>Conformal</strong> means angles are preserved by the mapping.
          </p>
          <p>
            <strong>Onto</strong> means every point in the unit disk is the image of some point in
            D.
          </p>
        </div>
      </div>

      {/* Key Insights */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-300 dark:border-blue-700">
          <div className="font-bold text-blue-900 dark:text-blue-100 mb-2 text-sm">
            Existence Result
          </div>
          <div className="text-xs text-foreground/80">
            The theorem guarantees a conformal map exists, but doesn&apos;t tell us what it is!
            Finding explicit formulas is often very difficult.
          </div>
        </div>
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-300 dark:border-green-700">
          <div className="font-bold text-green-900 dark:text-green-100 mb-2 text-sm">
            Uniqueness
          </div>
          <div className="text-xs text-foreground/80">
            If you fix a point z₀ ∈ D and its image w₀ ∈ disk, plus an angle condition, the
            mapping is unique!
          </div>
        </div>
      </div>

      {/* Applications */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Why This Matters:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            <strong>Solve PDEs:</strong> Transform Laplace&apos;s equation from complicated domain
            to simple disk, solve there, then transform back
          </li>
          <li>
            <strong>Universal property:</strong> All simply connected domains are &quot;the
            same&quot; from a conformal viewpoint
          </li>
          <li>
            <strong>Numerical methods:</strong> Modern algorithms (Schwarz-Christoffel, CRDT) can
            approximate these mappings
          </li>
          <li>
            <strong>Proof technique:</strong> The proof uses normal families and the maximum
            modulus principle - deep complex analysis!
          </li>
        </ul>
      </div>
    </div>
  );
}
