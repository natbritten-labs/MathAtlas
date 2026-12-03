'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BloomFilter,
  optimalHashCount,
  falsePositiveRate,
  optimalFalsePositiveRate,
  requiredBits,
  analyzeFPRCurve,
} from '@/lib/algorithms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function BloomFilterAnalyzer() {
  const [numBits, setNumBits] = useState(100);
  const [numHashes, setNumHashes] = useState(7);
  const [autoOptimal, setAutoOptimal] = useState(true);
  const [filter, setFilter] = useState(() => new BloomFilter(100, 7));
  const [testWord, setTestWord] = useState('');
  const [addedWords, setAddedWords] = useState<string[]>([]);
  const [lastQuery, setLastQuery] = useState<{
    word: string;
    result: boolean;
    isFalsePositive: boolean;
    positions: number[];
  } | null>(null);

  // When autoOptimal is on, calculate optimal k
  const effectiveNumHashes = autoOptimal
    ? optimalHashCount(numBits, addedWords.length || 1)
    : numHashes;

  // Recreate filter when parameters change
  const recreateFilter = useCallback((bits: number, hashes: number) => {
    const newFilter = new BloomFilter(bits, hashes);
    for (const word of addedWords) {
      newFilter.add(word);
    }
    setFilter(newFilter);
  }, [addedWords]);

  const handleBitsChange = (newBits: number) => {
    setNumBits(newBits);
    const k = autoOptimal ? optimalHashCount(newBits, addedWords.length || 1) : numHashes;
    recreateFilter(newBits, k);
  };

  const handleHashesChange = (newK: number) => {
    setNumHashes(newK);
    recreateFilter(numBits, newK);
  };

  const addWord = useCallback(() => {
    if (!testWord.trim()) return;

    const newFilter = new BloomFilter(numBits, effectiveNumHashes);
    for (const word of addedWords) {
      newFilter.add(word);
    }
    newFilter.add(testWord);

    setFilter(newFilter);
    setAddedWords([...addedWords, testWord]);
    setTestWord('');
    setLastQuery(null);
  }, [testWord, numBits, effectiveNumHashes, addedWords]);

  const queryWord = useCallback(() => {
    if (!testWord.trim()) return;

    const result = filter.contains(testWord);
    const actuallyContains = addedWords.includes(testWord);
    const isFalsePositive = result.result && !actuallyContains;

    setLastQuery({
      word: testWord,
      result: result.result,
      isFalsePositive,
      positions: result.positions,
    });
  }, [testWord, filter, addedWords]);

  const clearFilter = useCallback(() => {
    setFilter(new BloomFilter(numBits, effectiveNumHashes));
    setAddedWords([]);
    setLastQuery(null);
  }, [numBits, effectiveNumHashes]);

  const stats = filter.getStats();
  const theoreticalFPR = falsePositiveRate(numBits, addedWords.length, effectiveNumHashes);
  const optimalK = optimalHashCount(numBits, addedWords.length || 1);
  const optFPR = optimalFalsePositiveRate(numBits, addedWords.length);

  const fprCurve = useMemo(() =>
    analyzeFPRCurve(Math.max(addedWords.length, 10), 500),
    [addedWords.length]
  );

  const bits = filter.getBits();

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Filter size (m): {numBits} bits
          </label>
          <RangeInput
            min={20}
            max={200}
            value={numBits}
            onChange={(e) => handleBitsChange(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="block text-xs text-gray-400 mb-1">
              Hash functions (k): {effectiveNumHashes}
            </label>
            <RangeInput
              min={1}
              max={15}
              value={numHashes}
              onChange={(e) => handleHashesChange(Number(e.target.value))}
              disabled={autoOptimal}
              className="w-full"
            />
          </div>
          <label className="flex items-center gap-1 text-xs text-gray-400">
            <input
              type="checkbox"
              checked={autoOptimal}
              onChange={(e) => setAutoOptimal(e.target.checked)}
            />
            Auto
          </label>
        </div>
      </div>

      {/* Input controls */}
      <div className="flex gap-2">
        <input
          type="text"
          value={testWord}
          onChange={(e) => setTestWord(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addWord()}
          placeholder="Enter a word..."
          className="flex-1 px-3 py-2 bg-gray-800 text-white rounded border border-gray-700"
        />
        <ActionButton primary tone="emerald" size="default" onClick={addWord}>
          Add
        </ActionButton>
        <ActionButton primary tone="blue" size="default" onClick={queryWord}>
          Query
        </ActionButton>
        <ActionButton onClick={clearFilter} size="default">
          Clear
        </ActionButton>
      </div>

      {/* Query result */}
      {lastQuery && (
        <div className={`rounded p-3 ${
          lastQuery.isFalsePositive
            ? 'bg-amber-900/30 border border-amber-500'
            : lastQuery.result
            ? 'bg-emerald-900/30 border border-emerald-500'
            : 'bg-red-900/30 border border-red-500'
        }`}>
          <span className="font-mono">&quot;{lastQuery.word}&quot;</span>
          <span className="mx-2">→</span>
          {lastQuery.isFalsePositive ? (
            <span className="text-amber-400 font-bold">FALSE POSITIVE!</span>
          ) : lastQuery.result ? (
            <span className="text-emerald-400">Probably in set</span>
          ) : (
            <span className="text-red-400">Definitely not in set</span>
          )}
          <div className="text-xs text-gray-400 mt-1">
            Hash positions: [<MathText>{lastQuery.positions.join(', ')}</MathText>]
          </div>
        </div>
      )}

      {/* Bit array visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Bit Array ({numBits} bits)</h4>
        <div className="flex flex-wrap gap-0.5">
          {bits.map((bit, i) => (
            <div
              key={i}
              className={`w-2 h-4 rounded-sm ${bit ? 'bg-emerald-500' : 'bg-gray-700'}`}
              title={`Bit ${i}: ${bit ? '1' : '0'}`}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>{stats.bitsSet} bits set (<MathText>{(stats.fillRatio * 100).toFixed(1)}</MathText>%)</span>
          <span>{addedWords.length} items added</span>
        </div>
      </div>

      {/* Added words */}
      {addedWords.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-300">Added Words</h4>
          <div className="flex flex-wrap gap-1">
            {addedWords.map((word, i) => (
              <span key={i} className="px-2 py-0.5 bg-gray-800 text-gray-300 text-xs rounded">
                {word}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">False Positive Rate</div>
          <div className="text-xl font-bold text-amber-400">
            <MathText>{(theoreticalFPR * 100).toFixed(2)}</MathText>%
          </div>
          <div className="text-xs text-gray-500">current</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Optimal k</div>
          <div className="text-xl font-bold text-emerald-400">{optimalK}</div>
          <div className="text-xs text-gray-500">(m/n) × ln(2)</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Bits per Element</div>
          <div className="text-xl font-bold text-blue-400">
            <MathText>{addedWords.length > 0 ? (numBits / addedWords.length).toFixed(1) : '∞'}</MathText>
          </div>
          <div className="text-xs text-gray-500">m/n</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">With Optimal k</div>
          <div className="text-xl font-bold text-purple-400">
            <MathText>{(optFPR * 100).toFixed(2)}</MathText>%
          </div>
          <div className="text-xs text-gray-500">best FPR</div>
        </div>
      </div>

      {/* FPR vs bits chart */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">FPR vs Filter Size</h4>
        <div className="h-32 flex items-end px-4">
          {fprCurve.slice(0, 25).map((point, i) => {
            const height = Math.max(2, (1 - Math.pow(point.fpr, 0.3)) * 100);
            const isHighlighted = Math.abs(point.bits - numBits) < 20;

            return (
              <div
                key={i}
                className="flex-1 mx-px"
                title={`${point.bits} bits: ${(point.fpr * 100).toFixed(2)}% FPR`}
              >
                <div
                  className={`w-full rounded-t ${isHighlighted ? 'bg-emerald-500' : 'bg-blue-600'}`}
                  style={{ height: `${height}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500 px-4">
          <span>Fewer bits</span>
          <span>More bits → Lower FPR</span>
        </div>
      </div>

      {/* Formula explanation */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Key Formulas</h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-gray-400">False Positive Rate:</div>
            <div className="font-mono text-emerald-400">
              p ≈ (1 - e<sup>-kn/m</sup>)<sup>k</sup>
            </div>
          </div>
          <div>
            <div className="text-gray-400">Optimal Hash Count:</div>
            <div className="font-mono text-emerald-400">
              k<sub>opt</sub> = (m/n) × ln(2)
            </div>
          </div>
        </div>
        <div className="text-xs text-gray-500 mt-2">
          For 1% FPR: need ≈ 10 bits per element with k ≈ 7 hash functions
        </div>
      </div>

      {/* Required bits calculator */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          How many bits do I need?
        </summary>
        <div className="mt-3 space-y-2">
          <p className="text-sm text-gray-400">
            To store <span className="text-blue-400 font-mono">n</span> items
            with FPR of <span className="text-amber-400 font-mono">p</span>:
          </p>
          <div className="font-mono text-emerald-400 text-center">
            m = -n × ln(p) / ln(2)²
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-gray-700 rounded p-2 text-center">
              <div className="text-gray-400">n=1000, p=1%</div>
              <div className="text-white"><MathText>{requiredBits(1000, 0.01).toLocaleString()}</MathText> bits</div>
            </div>
            <div className="bg-gray-700 rounded p-2 text-center">
              <div className="text-gray-400">n=1M, p=1%</div>
              <div className="text-white"><MathText>{requiredBits(1000000, 0.01).toLocaleString()}</MathText> bits</div>
            </div>
            <div className="bg-gray-700 rounded p-2 text-center">
              <div className="text-gray-400">n=1M, p=0.1%</div>
              <div className="text-white"><MathText>{requiredBits(1000000, 0.001).toLocaleString()}</MathText> bits</div>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
