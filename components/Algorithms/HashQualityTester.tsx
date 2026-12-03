'use client';

import React, { useState, useMemo } from 'react';
import {
  hashFunctions,
  testUniformity,
  testCollisions,
  testAvalanche,
  birthdayThreshold,
  birthdayParadoxData,
} from '@/lib/algorithms';
import type { HashFunctionName } from '@/lib/algorithms/probabilistic/hash-quality';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function HashQualityTester() {
  const [selectedHash, setSelectedHash] = useState<HashFunctionName>('djb2');
  const [numSamples, setNumSamples] = useState(1000);
  const [numBuckets, setNumBuckets] = useState(100);
  const [birthdaySpace, setBirthdaySpace] = useState(365);

  const uniformityResult = useMemo(() =>
    testUniformity(hashFunctions[selectedHash], numSamples, numBuckets),
    [selectedHash, numSamples, numBuckets]
  );

  const collisionResult = useMemo(() =>
    testCollisions(hashFunctions[selectedHash], numSamples, numBuckets),
    [selectedHash, numSamples, numBuckets]
  );

  const avalancheResult = useMemo(() =>
    testAvalanche(hashFunctions[selectedHash], 500),
    [selectedHash]
  );

  const birthdayData = useMemo(() =>
    birthdayParadoxData(birthdaySpace),
    [birthdaySpace]
  );

  const threshold50 = birthdayThreshold(birthdaySpace, 0.5);

  // Normalize bucket counts for visualization
  const maxBucket = Math.max(...uniformityResult.buckets);
  const minBucket = Math.min(...uniformityResult.buckets);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Hash function selection */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(hashFunctions) as HashFunctionName[]).map((name) => (
          <ToggleButton
            pressed={selectedHash === name}
            onPressedChange={() => setSelectedHash(name)}
            tone="emerald"
            size="default"
            key={name}
          >
            <MathText>{name}</MathText>
          </ToggleButton>
        ))}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Sample Size: {numSamples}
          </label>
          <RangeInput
            min={100}
            max={5000}
            step={100}
            value={numSamples}
            onChange={(e) => setNumSamples(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Buckets: {numBuckets}
          </label>
          <RangeInput
            min={10}
            max={200}
            step={10}
            value={numBuckets}
            onChange={(e) => setNumBuckets(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Test results summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className={`rounded p-3 text-center ${
          uniformityResult.isUniform ? 'bg-emerald-900/30' : 'bg-amber-900/30'
        }`}>
          <div className="text-xs text-gray-400">Uniformity</div>
          <div className={`text-xl font-bold ${
            uniformityResult.isUniform ? 'text-emerald-400' : 'text-amber-400'
          }`}>
            {uniformityResult.isUniform ? 'PASS' : 'FAIL'}
          </div>
          <div className="text-xs text-gray-500">
            χ² = <MathText>{uniformityResult.chiSquared.toFixed(1)}</MathText>
          </div>
        </div>

        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Collisions</div>
          <div className="text-xl font-bold text-blue-400">
            {collisionResult.collisions}
          </div>
          <div className="text-xs text-gray-500">
            <MathText>{(collisionResult.collisionRate * 100).toFixed(1)}</MathText>%
          </div>
        </div>

        <div className={`rounded p-3 text-center ${
          avalancheResult.avalancheRatio > 0.8 && avalancheResult.avalancheRatio < 1.2
            ? 'bg-emerald-900/30' : 'bg-amber-900/30'
        }`}>
          <div className="text-xs text-gray-400">Avalanche</div>
          <div className={`text-xl font-bold ${
            avalancheResult.avalancheRatio > 0.8 && avalancheResult.avalancheRatio < 1.2
              ? 'text-emerald-400' : 'text-amber-400'
          }`}>
            <MathText>{avalancheResult.avgBitFlips.toFixed(1)}</MathText>
          </div>
          <div className="text-xs text-gray-500">
            ideal: {avalancheResult.idealBitFlips}
          </div>
        </div>
      </div>

      {/* Bucket distribution */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">
          Bucket Distribution ({numBuckets} buckets)
        </h4>
        <div className="h-20 flex items-end gap-px">
          {uniformityResult.buckets.slice(0, 50).map((count, i) => {
            const height = ((count - minBucket) / (maxBucket - minBucket || 1)) * 100;
            const deviation = Math.abs(count - uniformityResult.expected) / uniformityResult.expected;
            const color = deviation < 0.2 ? 'bg-emerald-600' : deviation < 0.5 ? 'bg-amber-600' : 'bg-red-600';

            return (
              <div
                key={i}
                className={`flex-1 rounded-t ${color}`}
                style={{ height: `${Math.max(5, height)}%` }}
                title={`Bucket ${i}: ${count} (expected: ${uniformityResult.expected.toFixed(1)})`}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>Expected: <MathText>{uniformityResult.expected.toFixed(1)}</MathText> per bucket</span>
          <span>Range: {minBucket} - {maxBucket}</span>
        </div>
      </div>

      {/* Avalanche effect explanation */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Avalanche Effect</h4>
        <p className="text-sm text-gray-300">
          A good hash changes ~50% of output bits when any input bit changes.
        </p>
        <div className="mt-2 flex items-center gap-4">
          <div className="flex-1 bg-gray-700 rounded-full h-3">
            <div
              className={`h-full rounded-full ${
                avalancheResult.avalancheRatio > 0.8 ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, avalancheResult.avalancheRatio * 100)}%` }}
            />
          </div>
          <span className="text-sm text-gray-400">
            <MathText>{(avalancheResult.avalancheRatio * 100).toFixed(0)}</MathText>% of ideal
          </span>
        </div>
      </div>

      {/* Birthday Paradox section */}
      <div className="border-t border-gray-700 pt-4 space-y-3">
        <h4 className="text-sm font-medium text-white">Birthday Paradox</h4>

        <div className="flex items-center gap-4">
          <label className="text-sm text-gray-400">Hash space size:</label>
          <RangeInput
            min={10}
            max={1000}
            value={birthdaySpace}
            onChange={(e) => setBirthdaySpace(Number(e.target.value))}
            className="w-32"
          />
          <span className="text-sm font-mono text-white">{birthdaySpace}</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-800 rounded p-3 text-center">
            <div className="text-xs text-gray-400">50% Collision After</div>
            <div className="text-2xl font-bold text-amber-400">
              {Math.ceil(threshold50)} items
            </div>
            <div className="text-xs text-gray-500">
              ≈ 1.18 × √{birthdaySpace}
            </div>
          </div>
          <div className="bg-gray-800 rounded p-3 text-center">
            <div className="text-xs text-gray-400">Formula</div>
            <div className="text-lg font-mono text-emerald-400">
              n ≈ √(2m ln(2))
            </div>
            <div className="text-xs text-gray-500">
              ≈ 1.177√m
            </div>
          </div>
        </div>

        {/* Birthday probability curve */}
        <div className="h-24 flex items-end px-2">
          {birthdayData.slice(0, 50).map((point, i) => {
            const is50 = Math.abs(point.n - threshold50) < threshold50 * 0.1;

            return (
              <div
                key={i}
                className={`flex-1 mx-px rounded-t ${is50 ? 'bg-amber-500' : 'bg-blue-600'}`}
                style={{ height: `${point.probability * 100}%` }}
                title={`n=${point.n}: ${(point.probability * 100).toFixed(1)}% collision prob`}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500 px-2">
          <span>n=1</span>
          <span>50% at n ≈ {Math.ceil(threshold50)}</span>
          <span>→ 100%</span>
        </div>
      </div>

      {/* Comparison table */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Compare All Hash Functions
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="text-xs w-full">
            <thead>
              <tr className="text-gray-400">
                <th className="text-left px-2">Function</th>
                <th className="text-center px-2">Uniformity</th>
                <th className="text-center px-2">Collisions</th>
                <th className="text-center px-2">Avalanche</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(hashFunctions) as HashFunctionName[]).map((name) => {
                const uniform = testUniformity(hashFunctions[name], 1000, 100);
                const coll = testCollisions(hashFunctions[name], 1000, 100);
                const aval = testAvalanche(hashFunctions[name], 300);

                return (
                  <tr key={name} className={name === selectedHash ? 'bg-emerald-900/20' : ''}>
                    <td className="text-left px-2 text-white"><MathText>{name}</MathText></td>
                    <td className={`text-center px-2 ${uniform.isUniform ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {uniform.isUniform ? 'OK' : 'FAIL'}
                    </td>
                    <td className="text-center px-2 text-blue-400">
                      {coll.collisions}
                    </td>
                    <td className={`text-center px-2 ${
                      aval.avalancheRatio > 0.8 ? 'text-emerald-400' : 'text-amber-400'
                    }`}>
                      <MathText>{aval.avgBitFlips.toFixed(1)}</MathText>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
