'use client';

import React, { useState, useMemo } from 'react';
import { CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import {
  SeriesDefinition,
  CONVERGENT_SERIES,
  DIVERGENT_SERIES,
  ratioTest,
  rootTest,
  divergenceTest,
  alternatingSeriesTest,
  ConvergenceTestResult,
} from '@/lib/real-analysis';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const testInfo = {
  divergence: {
    name: 'Divergence Test',
    description: 'If lim aₙ ≠ 0, the series diverges. If lim aₙ = 0, the test is inconclusive.',
    formula: 'lim_{n→∞} aₙ ≠ 0 ⟹ Σaₙ diverges',
  },
  ratio: {
    name: 'Ratio Test',
    description: 'Compute L = lim |aₙ₊₁/aₙ|. If L < 1, converges absolutely. If L > 1, diverges. If L = 1, inconclusive.',
    formula: 'L = lim_{n→∞} |a_{n+1}/a_n|',
  },
  root: {
    name: 'Root Test',
    description: 'Compute L = lim |aₙ|^(1/n). If L < 1, converges absolutely. If L > 1, diverges. If L = 1, inconclusive.',
    formula: 'L = lim_{n→∞} |a_n|^{1/n}',
  },
  alternating: {
    name: 'Alternating Series Test',
    description: 'For alternating series Σ(-1)ⁿbₙ: if bₙ is decreasing and lim bₙ = 0, the series converges.',
    formula: 'b_n ↓ 0 ⟹ Σ(-1)^n b_n converges',
  },
};

function ResultIcon({ conclusion }: { conclusion: string }) {
  if (conclusion === 'converges') {
    return <CheckCircle className="w-5 h-5 text-green-500" />;
  } else if (conclusion === 'diverges') {
    return <XCircle className="w-5 h-5 text-red-500" />;
  } else {
    return <HelpCircle className="w-5 h-5 text-yellow-500" />;
  }
}

function ResultCard({ result, testKey }: { result: ConvergenceTestResult; testKey: string }) {
  const info = testInfo[testKey as keyof typeof testInfo];

  return (
    <div className={`rounded-lg p-4 border ${
      result.conclusion === 'converges'
        ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
        : result.conclusion === 'diverges'
        ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
        : 'bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800'
    }`}>
      <div className="flex items-center gap-2 mb-2">
        <ResultIcon conclusion={result.conclusion} />
        <h4 className="font-semibold text-foreground">
          <MathText>{info.name}</MathText>
        </h4>
      </div>
      <p className="text-sm text-muted-foreground mb-2 font-mono">
        <MathText>{info.formula}</MathText>
      </p>
      <p className="text-sm text-foreground/80">
        <MathText>{result.explanation}</MathText>
      </p>
      {result.ratio !== undefined && (
        <p className="text-sm text-muted-foreground mt-1">
          Computed L ≈ <MathText>{result.ratio.toFixed(4)}</MathText>
        </p>
      )}
    </div>
  );
}

/**
 * Compare ratio, root, and other convergence tests side-by-side
 */
export function ConvergenceTestLab() {
  const [selectedSeries, setSelectedSeries] = useState<SeriesDefinition>(CONVERGENT_SERIES[0]);

  // Run all tests on the selected series
  const testResults = useMemo(() => {
    return {
      divergence: divergenceTest(selectedSeries),
      ratio: ratioTest(selectedSeries),
      root: rootTest(selectedSeries),
      alternating: alternatingSeriesTest(selectedSeries),
    };
  }, [selectedSeries]);

  const allSeries = [
    ...CONVERGENT_SERIES.slice(0, 6),
    ...DIVERGENT_SERIES.slice(0, 4),
  ];

  return (
    <div className="space-y-6">
      {/* Series selector */}
      <div>
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Series to Test:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {allSeries.map((series) => (
            <ToggleButton
              pressed={selectedSeries.id === series.id}
              onPressedChange={() => setSelectedSeries(series)}
              tone="teal"
              size="default"
              key={series.id}
            >
              <span className="font-mono text-xs"><MathText>{series.name}</MathText></span>
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Series info */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground text-lg">
              <MathText>{selectedSeries.name}</MathText>
            </h3>
            <p className="text-sm text-muted-foreground">
              <MathText>{selectedSeries.description}</MathText>
            </p>
          </div>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            selectedSeries.isConvergent
              ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
              : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
          }`}>
            {selectedSeries.isConvergent ? 'Convergent' : 'Divergent'}
          </div>
        </div>
      </div>

      {/* Test results grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ResultCard result={testResults.divergence} testKey="divergence" />
        <ResultCard result={testResults.ratio} testKey="ratio" />
        <ResultCard result={testResults.root} testKey="root" />
        <ResultCard result={testResults.alternating} testKey="alternating" />
      </div>

      {/* Summary */}
      <div className="bg-teal-50 dark:bg-teal-950 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <h4 className="font-semibold text-teal-900 dark:text-teal-100 mb-2">
          Test Summary
        </h4>
        <ul className="text-sm text-teal-800 dark:text-teal-200 space-y-1">
          {Object.entries(testResults).map(([key, result]) => (
            <li key={key} className="flex items-center gap-2">
              <ResultIcon conclusion={result.conclusion} />
              <span>
                <strong><MathText>{result.testName}</MathText>:</strong>{' '}
                {result.conclusion === 'converges' && 'Proves convergence'}
                {result.conclusion === 'diverges' && 'Proves divergence'}
                {result.conclusion === 'inconclusive' && 'Inconclusive'}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Educational note */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <h4 className="font-semibold text-foreground mb-2">
          Choosing the Right Test
        </h4>
        <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
          <li><strong>Divergence Test:</strong> Always try first - quick way to detect divergence</li>
          <li><strong>Ratio Test:</strong> Best for series with factorials or exponentials</li>
          <li><strong>Root Test:</strong> Best when aₙ involves nth powers</li>
          <li><strong>Alternating Series Test:</strong> Only for strictly alternating series</li>
          <li><strong>Comparison Tests:</strong> Compare to known series (p-series, geometric)</li>
        </ul>
      </div>
    </div>
  );
}
