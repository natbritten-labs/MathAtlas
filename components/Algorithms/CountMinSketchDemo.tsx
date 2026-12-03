'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { CountMinSketch, requiredDimensions, findHeavyHitters } from '@/lib/algorithms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const SAMPLE_DATA = [
  'apple', 'apple', 'apple', 'apple', 'apple', // 5
  'banana', 'banana', 'banana', // 3
  'cherry', 'cherry', // 2
  'date', // 1
  'elderberry', // 1
  'fig', 'fig', 'fig', 'fig', 'fig', 'fig', 'fig', // 7
  'grape', 'grape', // 2
];

export function CountMinSketchDemo() {
  const [width, setWidth] = useState(10);
  const [depth, setDepth] = useState(3);
  const [_sketch] = useState(() => new CountMinSketch(10, 3));
  const [addedItems, setAddedItems] = useState<string[]>([]);
  const [inputItem, setInputItem] = useState('');
  const [queryItem, setQueryItem] = useState('');
  const [queryResult, setQueryResult] = useState<{
    item: string;
    estimated: number;
    actual: number;
    error: number;
  } | null>(null);

  // Recreate sketch when dimensions change
  const currentSketch = useMemo(() => {
    const s = new CountMinSketch(width, depth);
    for (const item of addedItems) {
      s.add(item);
    }
    return s;
  }, [width, depth, addedItems]);

  const stats = currentSketch.getStats();
  const counters = currentSketch.getCounters();

  const addItem = useCallback((item: string) => {
    if (!item.trim()) return;
    setAddedItems(prev => [...prev, item]);
    setInputItem('');
  }, []);

  const loadSampleData = useCallback(() => {
    setAddedItems(SAMPLE_DATA);
  }, []);

  const queryForItem = useCallback(() => {
    if (!queryItem.trim()) return;

    const result = currentSketch.estimate(queryItem);
    const actual = addedItems.filter(i => i === queryItem).length;

    setQueryResult({
      item: queryItem,
      estimated: result.count,
      actual,
      error: result.count - actual,
    });
  }, [queryItem, currentSketch, addedItems]);

  const clearAll = useCallback(() => {
    setAddedItems([]);
    setQueryResult(null);
  }, []);

  // Count actual frequencies
  const actualCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of addedItems) {
      counts.set(item, (counts.get(item) || 0) + 1);
    }
    return counts;
  }, [addedItems]);

  // Find heavy hitters
  const uniqueItems = useMemo(() => [...new Set(addedItems)], [addedItems]);
  const heavyHitters = useMemo(() =>
    findHeavyHitters(currentSketch, uniqueItems, 0.1),
    [currentSketch, uniqueItems]
  );

  // Calculate required dimensions for target accuracy
  const targetDims = useMemo(() => requiredDimensions(0.1, 0.01), []);

  // Color scale for counter visualization
  const maxCount = Math.max(...counters.flat(), 1);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Width (w): {width} counters
          </label>
          <RangeInput
            min={5}
            max={20}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Depth (d): {depth} hash functions
          </label>
          <RangeInput
            min={2}
            max={6}
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Input controls */}
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          value={inputItem}
          onChange={(e) => setInputItem(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addItem(inputItem)}
          placeholder="Add item..."
          className="flex-1 min-w-[150px] px-3 py-2 bg-gray-800 text-white rounded border border-gray-700"
        />
        <ActionButton primary tone="emerald" size="default" onClick={() => addItem(inputItem)}>
          Add
        </ActionButton>
        <ActionButton primary tone="blue" size="default" onClick={loadSampleData}>
          Load Sample
        </ActionButton>
        <ActionButton onClick={clearAll} size="default">
          Clear
        </ActionButton>
      </div>

      {/* Query controls */}
      <div className="flex gap-2">
        <input
          type="text"
          value={queryItem}
          onChange={(e) => setQueryItem(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && queryForItem()}
          placeholder="Query item count..."
          className="flex-1 px-3 py-2 bg-gray-800 text-white rounded border border-gray-700"
        />
        <ActionButton primary tone="purple" size="default" onClick={queryForItem}>
          Estimate Count
        </ActionButton>
      </div>

      {/* Query result */}
      {queryResult && (
        <div className={`rounded p-3 ${
          queryResult.error === 0
            ? 'bg-emerald-900/30 border border-emerald-500'
            : 'bg-amber-900/30 border border-amber-500'
        }`}>
          <span className="font-mono">&quot;{queryResult.item}&quot;</span>
          <span className="mx-2">→</span>
          <span className="text-blue-400 font-bold">Estimated: {queryResult.estimated}</span>
          <span className="mx-2">|</span>
          <span className="text-emerald-400">Actual: {queryResult.actual}</span>
          {queryResult.error > 0 && (
            <span className="text-amber-400 ml-2">(+{queryResult.error} overcount)</span>
          )}
        </div>
      )}

      {/* Counter matrix visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Counter Matrix ({depth} × {width})</h4>
        <div className="overflow-x-auto">
          <div className="inline-block">
            {counters.map((row, rowIdx) => (
              <div key={rowIdx} className="flex gap-1 mb-1">
                <span className="text-xs text-gray-500 w-8">h{rowIdx}</span>
                {row.map((count, colIdx) => (
                  <div
                    key={colIdx}
                    className="w-8 h-8 rounded flex items-center justify-center text-xs"
                    style={{
                      backgroundColor: count > 0
                        ? `rgba(16, 185, 129, ${Math.min(count / maxCount, 1)})`
                        : '#374151',
                    }}
                    title={`h${rowIdx}[${colIdx}] = ${count}`}
                  >
                    {count}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Total Count</div>
          <div className="text-xl font-bold text-emerald-400">{stats.totalCount}</div>
          <div className="text-xs text-gray-500">items added</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Error Bound ε</div>
          <div className="text-xl font-bold text-amber-400"><MathText>{stats.epsilon.toFixed(3)}</MathText></div>
          <div className="text-xs text-gray-500">e / {width}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Failure Prob δ</div>
          <div className="text-xl font-bold text-purple-400"><MathText>{stats.delta.toFixed(4)}</MathText></div>
          <div className="text-xs text-gray-500">1 / e<sup>{depth}</sup></div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Space</div>
          <div className="text-xl font-bold text-blue-400">{stats.spaceBytes}B</div>
          <div className="text-xs text-gray-500">{width} × {depth} × 4</div>
        </div>
      </div>

      {/* Heavy hitters */}
      {heavyHitters.length > 0 && (
        <div className="bg-gray-800 rounded p-3">
          <h4 className="text-sm font-medium text-white mb-2">Heavy Hitters (&gt;10% of stream)</h4>
          <div className="flex flex-wrap gap-2">
            {heavyHitters.map(({ item, count }) => (
              <div key={item} className="flex items-center gap-2 bg-gray-700 rounded px-2 py-1">
                <span className="text-white">{item}</span>
                <span className="text-emerald-400 text-sm">{count}</span>
                <span className="text-gray-500 text-xs">
                  (actual: {actualCounts.get(item) || 0})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accuracy vs dimensions */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Error Guarantees</h4>
        <div className="text-sm text-gray-300">
          <p>
            With probability ≥ <span className="text-purple-400"><MathText>{((1 - stats.delta) * 100).toFixed(2)}</MathText>%</span>,
            each estimate is at most <span className="text-amber-400"><MathText>{stats.maxError.toFixed(1)}</MathText></span> off
            (ε × N = <MathText>{stats.epsilon.toFixed(3)}</MathText> × {stats.totalCount}).
          </p>
        </div>
        <div className="text-xs text-gray-500 mt-2">
          For ε=0.1, δ=0.01: need w={targetDims.width}, d={targetDims.depth}
        </div>
      </div>
    </div>
  );
}
