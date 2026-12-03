'use client';

import React, { useState } from 'react';
import { Complex, add, multiply, toString } from '@/lib/complex';
import { ComplexPlane } from './ComplexPlane';
import { RangeInput } from '@/components/shared/DemoControls';

type Operation = 'add' | 'multiply';

/**
 * Interactive demo showing complex arithmetic visually
 * Addition = vector addition
 * Multiplication = rotation + scaling
 */
export function ComplexArithmetic() {
  const [z1, setZ1] = useState<Complex>({ re: 2, im: 1 });
  const [z2, setZ2] = useState<Complex>({ re: 1, im: 2 });
  const [operation, setOperation] = useState<Operation>('add');

  const result = operation === 'add' ? add(z1, z2) : multiply(z1, z2);

  // For addition: show z1, z2, and z1+z2 as vectors
  const additionPoints = [
    { z: z1, color: '#3b82f6', label: 'z₁', size: 6 },
    { z: z2, color: '#10b981', label: 'z₂', size: 6 },
    { z: result, color: '#f97316', label: 'z₁ + z₂', size: 8 },
  ];

  const additionVectors = [
    { from: { re: 0, im: 0 }, to: z1, color: '#3b82f6' },
    { from: { re: 0, im: 0 }, to: z2, color: '#10b981' },
    { from: z1, to: result, color: '#10b981', dashed: true }, // Show z2 translated
    { from: { re: 0, im: 0 }, to: result, color: '#f97316' }, // Result vector
  ];

  // For multiplication: show z1, z2, and z1*z2
  const multiplicationPoints = [
    { z: z1, color: '#3b82f6', label: 'z₁', size: 6 },
    { z: z2, color: '#10b981', label: 'z₂', size: 6 },
    { z: result, color: '#f97316', label: 'z₁ × z₂', size: 8 },
  ];

  const multiplicationVectors = [
    { from: { re: 0, im: 0 }, to: z1, color: '#3b82f6' },
    { from: { re: 0, im: 0 }, to: z2, color: '#10b981' },
    { from: { re: 0, im: 0 }, to: result, color: '#f97316' },
  ];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Operation Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-3">
          Choose Operation:
        </label>
        <div className="flex gap-3">
          <button
            onClick={() => setOperation('add')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              operation === 'add'
                ? 'bg-primary text-primary-foreground shadow-lg'
                : 'bg-muted text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Addition (+)
          </button>
          <button
            onClick={() => setOperation('multiply')}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              operation === 'multiply'
                ? 'bg-primary text-primary-foreground shadow-lg'
                : 'bg-muted text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            Multiplication (×)
          </button>
        </div>
      </div>

      {/* Input Controls */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* z1 inputs */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-blue-600 dark:text-blue-400">
            z₁ = {toString(z1, 2)}
          </label>
          <div className="space-y-2">
            <div>
              <label className="text-xs text-muted-foreground">Real part (a):</label>
              <RangeInput
                min={-3}
                max={3}
                step={0.1}
                value={z1.re}
                onChange={(e) => setZ1({ ...z1, re: parseFloat(e.target.value) })}
                className="w-full"
              />
              <span className="text-sm text-foreground/80">{z1.re.toFixed(1)}</span>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">
                Imaginary part (b):
              </label>
              <RangeInput
                min={-3}
                max={3}
                step={0.1}
                value={z1.im}
                onChange={(e) => setZ1({ ...z1, im: parseFloat(e.target.value) })}
                className="w-full"
              />
              <span className="text-sm text-foreground/80">{z1.im.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* z2 inputs */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-green-600 dark:text-green-400">
            z₂ = {toString(z2, 2)}
          </label>
          <div className="space-y-2">
            <div>
              <label className="text-xs text-muted-foreground">Real part (a):</label>
              <RangeInput
                min={-3}
                max={3}
                step={0.1}
                value={z2.re}
                onChange={(e) => setZ2({ ...z2, re: parseFloat(e.target.value) })}
                className="w-full"
              />
              <span className="text-sm text-foreground/80">{z2.re.toFixed(1)}</span>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">
                Imaginary part (b):
              </label>
              <RangeInput
                min={-3}
                max={3}
                step={0.1}
                value={z2.im}
                onChange={(e) => setZ2({ ...z2, im: parseFloat(e.target.value) })}
                className="w-full"
              />
              <span className="text-sm text-foreground/80">{z2.im.toFixed(1)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Result Display */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <div className="text-center">
          <span className="text-lg font-bold text-foreground">
            {operation === 'add' ? 'z₁ + z₂ =' : 'z₁ × z₂ ='}{' '}
            <span className="text-module">{toString(result, 2)}</span>
          </span>
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-4">
        <ComplexPlane
          width={600}
          height={600}
          xMin={operation === 'multiply' ? -10 : -5}
          xMax={operation === 'multiply' ? 10 : 5}
          yMin={operation === 'multiply' ? -10 : -5}
          yMax={operation === 'multiply' ? 10 : 5}
          showGrid={true}
          showAxes={true}
          showUnitCircle={false}
          points={operation === 'add' ? additionPoints : multiplicationPoints}
          vectors={operation === 'add' ? additionVectors : multiplicationVectors}
        />
      </div>

      {/* Explanation */}
      <div className="text-sm text-foreground/80 space-y-2 bg-muted/50 rounded-lg p-4">
        {operation === 'add' ? (
          <>
            <p className="font-semibold">Addition as Vector Addition:</p>
            <p>
              Complex addition works like vector addition. To find z₁ + z₂, place the tail of z₂
              at the head of z₁. The result is the vector from the origin to this final point.
            </p>
            <p className="italic">
              Formula: (a + bi) + (c + di) = (a + c) + (b + d)i
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">Multiplication as Rotation + Scaling:</p>
            <p>
              Multiplying complex numbers rotates and scales. The magnitude multiplies (|z₁| ×
              |z₂|) and the angles add (arg(z₁) + arg(z₂)). This is why multiplication is easier
              in polar form!
            </p>
            <p className="italic">
              Formula: (a + bi) × (c + di) = (ac - bd) + (ad + bc)i
            </p>
          </>
        )}
      </div>
    </div>
  );
}
