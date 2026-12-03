'use client';

import React, { useState, useMemo } from 'react';
import {
  SumMonoid,
  ProductMonoid,
  MaxMonoid,
  MinMonoid,
  GcdMonoid,
  StringMonoid,
  fold,
  foldSteps,
  verifyMonoidLaws,
} from '@/lib/algorithms/algebraic/monoid';
import type { Monoid } from '@/lib/algorithms/types';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface MonoidOption {
  name: string;
  monoid: Monoid<unknown>;
  defaultValues: unknown[];
  formatValue: (v: unknown) => string;
  formatIdentity: () => string;
}

const MONOID_OPTIONS: MonoidOption[] = [
  {
    name: 'Sum (+, 0)',
    monoid: SumMonoid as Monoid<unknown>,
    defaultValues: [3, 1, 4, 1, 5, 9],
    formatValue: (v) => String(v),
    formatIdentity: () => '0',
  },
  {
    name: 'Product (×, 1)',
    monoid: ProductMonoid as Monoid<unknown>,
    defaultValues: [2, 3, 4],
    formatValue: (v) => String(v),
    formatIdentity: () => '1',
  },
  {
    name: 'Maximum (max, -∞)',
    monoid: MaxMonoid as Monoid<unknown>,
    defaultValues: [3, 7, 2, 9, 1, 5],
    formatValue: (v) => String(v),
    formatIdentity: () => '-∞',
  },
  {
    name: 'Minimum (min, +∞)',
    monoid: MinMonoid as Monoid<unknown>,
    defaultValues: [3, 7, 2, 9, 1, 5],
    formatValue: (v) => String(v),
    formatIdentity: () => '+∞',
  },
  {
    name: 'GCD (gcd, 0)',
    monoid: GcdMonoid as Monoid<unknown>,
    defaultValues: [48, 18, 30],
    formatValue: (v) => String(v),
    formatIdentity: () => '0',
  },
  {
    name: 'String (concat, "")',
    monoid: StringMonoid as Monoid<unknown>,
    defaultValues: ['Hello', ' ', 'World', '!'],
    formatValue: (v) => `"${v}"`,
    formatIdentity: () => '""',
  },
];

export function MonoidExplorer() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [customValues, setCustomValues] = useState('');
  const [showSteps, setShowSteps] = useState(true);
  const [showLawVerification, setShowLawVerification] = useState(false);

  const option = MONOID_OPTIONS[selectedIndex];
  const monoid = option.monoid;

  // Parse values based on monoid type
  const values = useMemo(() => {
    if (customValues.trim()) {
      if (option.name.includes('String')) {
        return customValues.split(',').map((s) => s.trim());
      }
      return customValues
        .split(',')
        .map((s) => parseFloat(s.trim()))
        .filter((n) => !isNaN(n));
    }
    return option.defaultValues;
  }, [customValues, option]);

  // Compute fold result
  const result = useMemo(() => {
    return fold(monoid as Monoid<unknown>, values as unknown[]);
  }, [monoid, values]);

  // Compute steps for visualization
  const steps = useMemo(() => {
    return foldSteps(monoid as Monoid<unknown>, values as unknown[]);
  }, [monoid, values]);

  // Verify monoid laws
  const lawsResult = useMemo(() => {
    if (!showLawVerification) return null;
    const testVals = values.slice(0, 3);
    return verifyMonoidLaws(
      monoid as Monoid<unknown>,
      testVals as unknown[],
      (a, b) => JSON.stringify(a) === JSON.stringify(b)
    );
  }, [monoid, values, showLawVerification]);

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Monoid Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select Monoid
        </label>
        <div className="flex flex-wrap gap-2">
          {MONOID_OPTIONS.map((opt, idx) => (
            <ToggleButton
              pressed={idx === selectedIndex}
              onPressedChange={() => {
                setSelectedIndex(idx);
                setCustomValues('');
              }}
              size="default"
              key={opt.name}
            >
              <MathText>{opt.name}</MathText>
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Monoid Definition */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground/80 mb-2">
          Monoid Definition
        </h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Identity:</span>{' '}
            <code className="text-module">
              {option.formatIdentity()}
            </code>
          </div>
          <div>
            <span className="text-muted-foreground">Operation:</span>{' '}
            <code className="text-module">{option.name.split('(')[1]?.replace(')', '') || 'combine'}</code>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Associative: (a ⊕ b) ⊕ c = a ⊕ (b ⊕ c) | Identity: e ⊕ a = a ⊕ e = a
        </p>
      </div>

      {/* Input Values */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Values (comma-separated)
        </label>
        <input
          type="text"
          value={customValues}
          onChange={(e) => setCustomValues(e.target.value)}
          placeholder={option.defaultValues.map((v) => option.formatValue(v)).join(', ')}
          className="w-full px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Current: [{values.map((v) => option.formatValue(v)).join(', ')}]
        </p>
      </div>

      {/* Controls */}
      <div className="flex gap-4 mb-6">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showSteps}
            onChange={(e) => setShowSteps(e.target.checked)}
            className="rounded border-border text-indigo-600 focus:ring-indigo-500"
          />
          Show fold steps
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showLawVerification}
            onChange={(e) => setShowLawVerification(e.target.checked)}
            className="rounded border-border text-indigo-600 focus:ring-indigo-500"
          />
          Verify monoid laws
        </label>
      </div>

      {/* Fold Steps Visualization */}
      {showSteps && steps.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-foreground/80 mb-3">
            Fold Steps (Left to Right)
          </h4>
          <div className="space-y-2">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-sm font-mono bg-muted/50 rounded px-3 py-2"
              >
                <span className="text-gray-400 w-8">#{idx + 1}</span>
                <span className="text-muted-foreground">
                  {option.formatValue(step.accumulated)}
                </span>
                <span className="text-module">⊕</span>
                <span className="text-muted-foreground">
                  {option.formatValue(step.current)}
                </span>
                <span className="text-gray-400">=</span>
                <span className="text-module font-semibold">
                  {option.formatValue(step.result)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Result */}
      <div className="p-4 bg-primary/10 rounded-lg">
        <h4 className="text-sm font-semibold text-module mb-2">
          fold(<MathText>{option.name.split(' ')[0]}</MathText>, [{values.length} elements])
        </h4>
        <div className="text-2xl font-mono text-indigo-800 dark:text-indigo-200">
          {option.formatValue(result)}
        </div>
      </div>

      {/* Law Verification */}
      {showLawVerification && lawsResult && (
        <div
          className={`mt-4 p-4 rounded-lg ${
            lawsResult.valid
              ? 'bg-green-50 dark:bg-green-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <h4
            className={`text-sm font-semibold mb-2 ${
              lawsResult.valid
                ? 'text-green-700 dark:text-green-300'
                : 'text-red-700 dark:text-red-300'
            }`}
          >
            {lawsResult.valid ? '✓ All monoid laws satisfied!' : '✗ Monoid law violations found'}
          </h4>
          {lawsResult.violations.length > 0 && (
            <ul className="text-sm text-red-600 dark:text-red-400 list-disc list-inside">
              {lawsResult.violations.slice(0, 3).map((v, i) => (
                <li key={i}>{v}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Key Insight */}
      <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
          Key Insight
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          All these operations share the same structure: they have an identity element and are
          associative. This is why segment trees, parallel reduction, and prefix sums work with
          <em> any</em> monoid &mdash; not just addition!
        </p>
      </div>
    </div>
  );
}
