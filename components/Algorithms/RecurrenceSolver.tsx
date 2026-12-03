'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * RecurrenceSolver
 *
 * Solve linear recurrences using the characteristic equation method.
 * For T(n) = c1*T(n-1) + c2*T(n-2) + ..., find roots of x^k = c1*x^(k-1) + c2*x^(k-2) + ...
 */

interface RecurrenceConfig {
  name: string;
  coefficients: number[];
  initialValues: number[];
  description: string;
}

const PRESETS: RecurrenceConfig[] = [
  {
    name: 'Fibonacci',
    coefficients: [1, 1],
    initialValues: [0, 1],
    description: 'F(n) = F(n-1) + F(n-2)',
  },
  {
    name: 'Lucas',
    coefficients: [1, 1],
    initialValues: [2, 1],
    description: 'L(n) = L(n-1) + L(n-2)',
  },
  {
    name: 'Tribonacci',
    coefficients: [1, 1, 1],
    initialValues: [0, 0, 1],
    description: 'T(n) = T(n-1) + T(n-2) + T(n-3)',
  },
  {
    name: 'Power of 2',
    coefficients: [2],
    initialValues: [1],
    description: 'P(n) = 2*P(n-1)',
  },
  {
    name: 'Jacobsthal',
    coefficients: [1, 2],
    initialValues: [0, 1],
    description: 'J(n) = J(n-1) + 2*J(n-2)',
  },
];

function solveQuadratic(b: number, c: number): { r1: number; r2: number; isComplex: boolean; discriminant: number } {
  // x^2 - bx - c = 0
  const discriminant = b * b + 4 * c;

  if (discriminant >= 0) {
    const sqrtD = Math.sqrt(discriminant);
    return {
      r1: (b + sqrtD) / 2,
      r2: (b - sqrtD) / 2,
      isComplex: false,
      discriminant,
    };
  } else {
    // Complex roots: b/2 ± i*sqrt(-discriminant)/2
    return {
      r1: b / 2,
      r2: Math.sqrt(-discriminant) / 2, // imaginary part
      isComplex: true,
      discriminant,
    };
  }
}

export function RecurrenceSolver() {
  const [coefficients, setCoefficients] = useState([1, 1]);
  const [initialValues, setInitialValues] = useState([0, 1]);
  const [numTerms, setNumTerms] = useState(15);
  const [activePreset, setActivePreset] = useState<string>('Fibonacci');

  // Compute sequence terms
  const sequence = useMemo(() => {
    const terms: number[] = [...initialValues];
    for (let i = coefficients.length; i < numTerms; i++) {
      let term = 0;
      for (let j = 0; j < coefficients.length; j++) {
        term += coefficients[j] * terms[i - 1 - j];
      }
      terms.push(term);
    }
    return terms;
  }, [coefficients, initialValues, numTerms]);

  // Solve characteristic equation (for order 2)
  const characteristicRoots = useMemo(() => {
    if (coefficients.length === 1) {
      return { order: 1, roots: [coefficients[0]], isComplex: false };
    } else if (coefficients.length === 2) {
      const result = solveQuadratic(coefficients[0], coefficients[1]);
      return {
        order: 2,
        roots: result.isComplex ? [result.r1, result.r2] : [result.r1, result.r2],
        isComplex: result.isComplex,
        discriminant: result.discriminant,
      };
    }
    return { order: coefficients.length, roots: [], isComplex: false };
  }, [coefficients]);

  // Growth rate approximation
  const growthRate = useMemo(() => {
    if (sequence.length < 3) return null;
    const ratios: number[] = [];
    for (let i = 5; i < sequence.length; i++) {
      if (sequence[i - 1] !== 0) {
        ratios.push(Math.abs(sequence[i] / sequence[i - 1]));
      }
    }
    if (ratios.length === 0) return null;
    return ratios.reduce((a, b) => a + b) / ratios.length;
  }, [sequence]);

  const applyPreset = (preset: RecurrenceConfig) => {
    setCoefficients(preset.coefficients);
    setInitialValues(preset.initialValues);
    setActivePreset(preset.name);
  };

  const updateCoefficient = (index: number, value: number) => {
    const updated = [...coefficients];
    updated[index] = value;
    setCoefficients(updated);
    setActivePreset('');
  };

  const updateInitialValue = (index: number, value: number) => {
    const updated = [...initialValues];
    updated[index] = value;
    setInitialValues(updated);
    setActivePreset('');
  };

  const setOrder = (order: number) => {
    if (order > coefficients.length) {
      setCoefficients([...coefficients, ...Array(order - coefficients.length).fill(1)]);
      setInitialValues([...initialValues, ...Array(order - initialValues.length).fill(0)]);
    } else {
      setCoefficients(coefficients.slice(0, order));
      setInitialValues(initialValues.slice(0, order));
    }
    setActivePreset('');
  };

  // Golden ratio for Fibonacci
  const phi = (1 + Math.sqrt(5)) / 2;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Introduction */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">Characteristic Equation Method</h4>
        <p className="text-sm text-gray-300">
          For <span className="text-emerald-400">linear homogeneous recurrences</span>, the closed-form
          solution comes from solving a polynomial equation. The roots determine the growth rate.
        </p>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => applyPreset(preset)}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              activePreset === preset.name
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {preset.name}
          </button>
        ))}
      </div>

      {/* Configuration */}
      <div className="space-y-3">
        {/* Order selection */}
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">Order:</span>
          {[1, 2, 3].map((order) => (
            <ToggleButton
              pressed={coefficients.length === order}
              onPressedChange={() => setOrder(order)}
              tone="emerald"
              size="default"
              key={order}
            >
              {order}
            </ToggleButton>
          ))}
        </div>

        {/* Coefficients */}
        <div className="bg-gray-800 rounded p-3 space-y-2">
          <div className="text-xs text-gray-400">Recurrence: T(n) = </div>
          <div className="flex flex-wrap items-center gap-2 font-mono">
            {coefficients.map((c, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <span className="text-gray-500">+</span>}
                <input
                  type="number"
                  value={c}
                  onChange={(e) => updateCoefficient(i, Number(e.target.value))}
                  className="w-12 px-1 py-0.5 text-center bg-gray-700 text-white rounded border border-gray-600"
                />
                <span className="text-blue-400">T(n-{i + 1})</span>
              </span>
            ))}
          </div>
        </div>

        {/* Initial values */}
        <div className="bg-gray-800 rounded p-3">
          <div className="text-xs text-gray-400 mb-2">Initial values:</div>
          <div className="flex flex-wrap gap-3">
            {initialValues.map((v, i) => (
              <div key={i} className="flex items-center gap-1">
                <span className="text-purple-400 font-mono text-sm">T({i}) =</span>
                <input
                  type="number"
                  value={v}
                  onChange={(e) => updateInitialValue(i, Number(e.target.value))}
                  className="w-14 px-1 py-0.5 text-center bg-gray-700 text-white rounded border border-gray-600"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Characteristic equation (for order 2) */}
      {coefficients.length === 2 && (
        <div className="bg-gray-800 rounded p-4 space-y-3">
          <h4 className="text-sm font-medium text-white">Characteristic Equation</h4>

          <div className="text-center font-mono">
            <span className="text-gray-400">x² = </span>
            <span className="text-blue-400">{coefficients[0]}</span>
            <span className="text-gray-400">x + </span>
            <span className="text-blue-400">{coefficients[1]}</span>
          </div>

          <div className="text-center font-mono text-sm text-gray-400">
            x² - {coefficients[0]}x - {coefficients[1]} = 0
          </div>

          {characteristicRoots.order === 2 && !characteristicRoots.isComplex && (
            <div className="flex justify-center gap-8">
              <div className="text-center">
                <div className="text-xs text-gray-400">Root r₁</div>
                <div className="text-xl font-bold text-emerald-400">
                  {characteristicRoots.roots[0].toFixed(4)}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-400">Root r₂</div>
                <div className="text-xl font-bold text-emerald-400">
                  {characteristicRoots.roots[1].toFixed(4)}
                </div>
              </div>
            </div>
          )}

          {activePreset === 'Fibonacci' && (
            <div className="text-center text-sm">
              <span className="text-gray-400">Golden ratio: </span>
              <span className="text-amber-400 font-mono">φ = (1 + √5)/2 ≈ {phi.toFixed(4)}</span>
            </div>
          )}

          <div className="text-center text-sm text-gray-400">
            <span>Closed form: </span>
            <span className="font-mono">T(n) = c₁·r₁ⁿ + c₂·r₂ⁿ</span>
          </div>
        </div>
      )}

      {/* Sequence visualization */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <h4 className="text-sm font-medium text-gray-300">Sequence Terms</h4>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-400">Terms:</label>
            <RangeInput
              min={5}
              max={25}
              value={numTerms}
              onChange={(e) => setNumTerms(Number(e.target.value))}
              className="w-20"
            />
            <span className="text-xs text-gray-400">{numTerms}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {sequence.map((term, i) => (
            <div
              key={i}
              className="bg-gray-800 rounded px-2 py-1 text-center min-w-[50px]"
            >
              <div className="text-xs text-gray-500">n={i}</div>
              <div className="font-mono text-sm text-white">
                {Math.abs(term) > 999999 ? term.toExponential(1) : term}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Growth analysis */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Growth Analysis</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-xs text-gray-400">Approximate Ratio</div>
            <div className="text-xl font-bold text-emerald-400">
              {growthRate ? growthRate.toFixed(4) : 'N/A'}
            </div>
            <div className="text-xs text-gray-500">T(n)/T(n-1) as n→∞</div>
          </div>
          <div className="text-center">
            <div className="text-xs text-gray-400">Growth Rate</div>
            <div className="text-xl font-bold text-blue-400">
              {growthRate ? `Θ(${growthRate.toFixed(2)}ⁿ)` : 'N/A'}
            </div>
            <div className="text-xs text-gray-500">Exponential in n</div>
          </div>
        </div>
      </div>

      {/* Ratio convergence visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Ratio Convergence</h4>
        <div className="h-24 flex items-end gap-1">
          {sequence.slice(1).map((term, i) => {
            const ratio = sequence[i] !== 0 ? Math.abs(term / sequence[i]) : 0;
            const maxRatio = growthRate ? growthRate * 1.5 : 2;
            const height = Math.min(100, (ratio / maxRatio) * 100);

            return (
              <div
                key={i}
                className="flex-1 bg-emerald-600 rounded-t transition-all hover:bg-emerald-500"
                style={{ height: `${height}%` }}
                title={`T(${i + 1})/T(${i}) = ${ratio.toFixed(3)}`}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>n=1</span>
          {growthRate && (
            <span className="text-emerald-400">→ {growthRate.toFixed(4)}</span>
          )}
          <span>n={numTerms - 1}</span>
        </div>
      </div>
    </div>
  );
}
