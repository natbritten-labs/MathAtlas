'use client';

import React, { useState } from 'react';
import { compositionSeries, isPrime } from '@/lib/simple-groups/groups';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function CompositionSeriesDemo({ className = '' }: { className?: string }) {
  const [n, setN] = useState(60);

  const series = compositionSeries(n);
  const prime = isPrime(n);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-300 mb-1">
            Factor Z/{n}Z into simple pieces:
          </label>
          <RangeInput
            min={2}
            max={120}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="text-right">
          <div className="text-2xl font-mono font-bold text-amber-400">{n}</div>
          <div className={`text-xs ${prime ? 'text-amber-400' : 'text-gray-500'}`}>
            {prime ? 'Prime → simple!' : 'Composite'}
          </div>
        </div>
      </div>

      {/* Visual composition series */}
      <div className="bg-gray-800/50 rounded-lg p-4">
        <h4 className="text-xs font-medium text-gray-500 mb-3">Composition Series of Z/{n}Z</h4>

        {prime ? (
          <div className="text-center py-4">
            <div className="inline-block px-6 py-3 bg-amber-900/30 border border-amber-700 rounded-lg">
              <span className="font-mono text-amber-300 text-lg">Z/{n}Z</span>
              <span className="text-xs text-amber-400 block mt-1">Already simple — no further factoring needed</span>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Chain: G = G_0 ▷ G_1 ▷ ... ▷ {e} */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1.5 bg-gray-700 rounded text-sm font-mono text-gray-300">
                Z/{n}Z
              </span>
              {series.map((step, i) => (
                <React.Fragment key={i}>
                  <div className="flex flex-col items-center">
                    <span className="text-gray-600">▷</span>
                    <span className="text-[9px] text-amber-400 font-mono">/{step.factor}</span>
                  </div>
                  <span className="px-3 py-1.5 bg-gray-700 rounded text-sm font-mono text-gray-300">
                    {step.group}
                  </span>
                </React.Fragment>
              ))}
            </div>

            {/* Composition factors */}
            <div className="mt-4">
              <h4 className="text-xs font-medium text-gray-500 mb-2">Composition factors (the simple pieces):</h4>
              <div className="flex items-center gap-2 flex-wrap">
                {series.map((step, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-gray-600 text-xs">×</span>}
                    <span className="px-3 py-1.5 bg-amber-900/30 border border-amber-800 rounded text-sm font-mono text-amber-300">
                      {step.factor}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Jordan-Hölder note */}
            <p className="text-xs text-gray-500 mt-3">
              The <strong className="text-gray-400">Jordan-Hölder theorem</strong> guarantees
              these factors are unique (up to order) — like prime factorization, but for groups.
            </p>
          </div>
        )}
      </div>

      {/* Quick presets */}
      <div className="flex flex-wrap gap-2">
        {[
          { n: 2, label: '2 (prime)' },
          { n: 12, label: '12 = 2²·3' },
          { n: 30, label: '30 = 2·3·5' },
          { n: 60, label: '60 = |A₅|' },
          { n: 120, label: '120 = |S₅|' },
          { n: 101, label: '101 (prime)' },
        ].map(({ n: val, label }) => (
          <ActionButton onClick={() => setN(val)} key={val}>
            {label}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
