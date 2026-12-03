'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { HyperLogLog, hllIntuition } from '@/lib/algorithms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function HyperLogLogVisualizer() {
  const [precision, setPrecision] = useState(6);
  const [_hll] = useState(() => new HyperLogLog(6));
  const [addedItems, setAddedItems] = useState<string[]>([]);
  const [inputItem, setInputItem] = useState('');
  const [lastAdd, setLastAdd] = useState<{
    item: string;
    register: number;
    leadingZeros: number;
    newMax: boolean;
  } | null>(null);

  // Recreate HLL when precision changes
  const currentHLL = useMemo(() => {
    const h = new HyperLogLog(precision);
    for (const item of addedItems) {
      h.add(item);
    }
    return h;
  }, [precision, addedItems]);

  const stats = currentHLL.getStats();
  const registers = currentHLL.getRegisters();
  const estimate = currentHLL.estimate();

  const addItem = useCallback((item: string) => {
    if (!item.trim()) return;

    // Add to our tracking
    const newItems = [...addedItems, item];
    setAddedItems(newItems);

    // Get the add result from a fresh HLL
    const tempHLL = new HyperLogLog(precision);
    for (const i of addedItems) {
      tempHLL.add(i);
    }
    const result = tempHLL.add(item);

    setLastAdd({
      item,
      ...result,
    });
    setInputItem('');
  }, [addedItems, precision]);

  const addRandomItems = useCallback((count: number) => {
    const newItems: string[] = [];
    for (let i = 0; i < count; i++) {
      newItems.push(`item_${Date.now()}_${Math.random().toString(36).slice(2)}`);
    }
    setAddedItems(prev => [...prev, ...newItems]);
  }, []);

  const clearAll = useCallback(() => {
    setAddedItems([]);
    setLastAdd(null);
  }, []);

  const actualCardinality = new Set(addedItems).size;
  const error = estimate.estimate - actualCardinality;
  const errorPercent = actualCardinality > 0 ? (error / actualCardinality) * 100 : 0;

  // Demonstrate the intuition
  const intuitionDemo = useMemo(() => hllIntuition(10), []);

  // Color scale for register values
  const maxRegVal = Math.max(...registers, 1);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Intuition explanation */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">The Key Intuition</h4>
        <p className="text-sm text-gray-300">
          If you flip fair coins, the probability of seeing k heads before a tail is 1/2<sup>k</sup>.
          So if the maximum run of heads you&apos;ve ever seen is k, you&apos;ve probably flipped about 2<sup>k</sup> coins.
        </p>
        <p className="text-sm text-gray-400 mt-2">
          HyperLogLog applies this to hash leading zeros: if max leading zeros is k, cardinality ≈ 2<sup>k</sup>.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Precision (b):</label>
          <RangeInput
            min={4}
            max={10}
            value={precision}
            onChange={(e) => setPrecision(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm text-white font-mono">{precision}</span>
          <span className="text-xs text-gray-500">({1 << precision} registers)</span>
        </div>
      </div>

      {/* Input controls */}
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          value={inputItem}
          onChange={(e) => setInputItem(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addItem(inputItem)}
          placeholder="Add unique item..."
          className="flex-1 min-w-[150px] px-3 py-2 bg-gray-800 text-white rounded border border-gray-700"
        />
        <ActionButton primary tone="emerald" size="default" onClick={() => addItem(inputItem)}>
          Add
        </ActionButton>
        <ActionButton primary tone="blue" size="default" onClick={() => addRandomItems(10)}>
          +10 Random
        </ActionButton>
        <ActionButton primary tone="purple" size="default" onClick={() => addRandomItems(100)}>
          +100 Random
        </ActionButton>
        <ActionButton onClick={clearAll} size="default">
          Clear
        </ActionButton>
      </div>

      {/* Last add result */}
      {lastAdd && (
        <div className={`rounded p-3 ${
          lastAdd.newMax
            ? 'bg-emerald-900/30 border border-emerald-500'
            : 'bg-gray-800 border border-gray-700'
        }`}>
          <span className="font-mono">&quot;{lastAdd.item}&quot;</span>
          <span className="mx-2">→</span>
          <span className="text-blue-400">Register {lastAdd.register}</span>
          <span className="mx-2">|</span>
          <span className="text-purple-400">{lastAdd.leadingZeros} leading zeros</span>
          {lastAdd.newMax && (
            <span className="text-emerald-400 ml-2 font-bold">New max!</span>
          )}
        </div>
      )}

      {/* Register visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">
          Registers ({stats.numRegisters} buckets, {stats.bytesUsed} bytes)
        </h4>
        <div className="flex flex-wrap gap-1">
          {registers.map((val, i) => (
            <div
              key={i}
              className="w-6 h-8 rounded flex items-center justify-center text-xs"
              style={{
                backgroundColor: val > 0
                  ? `rgba(139, 92, 246, ${val / maxRegVal})`
                  : '#374151',
              }}
              title={`Register ${i}: max leading zeros = ${val}`}
            >
              {val}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>{stats.numZeroRegisters} empty registers</span>
          <span>Max value: {stats.maxRegisterValue}</span>
        </div>
      </div>

      {/* Estimate vs actual */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-800 rounded p-4 text-center">
          <div className="text-xs text-gray-400 mb-1">Estimated</div>
          <div className="text-3xl font-bold text-emerald-400">
            <MathText>{estimate.estimate.toLocaleString()}</MathText>
          </div>
          <div className="text-xs text-gray-500"><MathText>{estimate.method}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded p-4 text-center">
          <div className="text-xs text-gray-400 mb-1">Actual</div>
          <div className="text-3xl font-bold text-blue-400">
            <MathText>{actualCardinality.toLocaleString()}</MathText>
          </div>
          <div className="text-xs text-gray-500">unique items</div>
        </div>
        <div className="bg-gray-800 rounded p-4 text-center">
          <div className="text-xs text-gray-400 mb-1">Error</div>
          <div className={`text-3xl font-bold ${
            Math.abs(errorPercent) < 5 ? 'text-emerald-400' :
            Math.abs(errorPercent) < 20 ? 'text-amber-400' : 'text-red-400'
          }`}>
            {errorPercent >= 0 ? '+' : ''}<MathText>{errorPercent.toFixed(1)}</MathText>%
          </div>
          <div className="text-xs text-gray-500">σ = <MathText>{(stats.standardError * 100).toFixed(1)}</MathText>%</div>
        </div>
      </div>

      {/* Standard error explanation */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Accuracy</h4>
        <p className="text-sm text-gray-300">
          Standard error: <span className="text-emerald-400 font-mono">1.04 / √m = 1.04 / √{stats.numRegisters} ≈ <MathText>{(stats.standardError * 100).toFixed(1)}</MathText>%</span>
        </p>
        <p className="text-sm text-gray-400 mt-2">
          With {stats.numRegisters} registers ({stats.bytesUsed} bytes), estimates are typically within ±<MathText>{(stats.standardError * 200).toFixed(0)}</MathText>% of the true value.
        </p>
      </div>

      {/* Leading zeros demo */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Leading Zeros Demonstration
        </summary>
        <div className="mt-3 space-y-2">
          <p className="text-xs text-gray-400">
            Hash each item and count leading zeros:
          </p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs font-mono">
            {intuitionDemo.items.slice(0, 10).map((item, i) => (
              <div key={i} className="bg-gray-700 rounded p-1">
                <div className="text-gray-400 truncate">{item.slice(0, 12)}...</div>
                <div className="text-purple-400">zeros: {intuitionDemo.leadingZeros[i]}</div>
              </div>
            ))}
          </div>
          <div className="text-sm">
            <span className="text-gray-400">Max zeros: </span>
            <span className="text-purple-400 font-bold">{intuitionDemo.maxZeros}</span>
            <span className="text-gray-400"> → Estimate: </span>
            <span className="text-emerald-400 font-bold">2<sup>{intuitionDemo.maxZeros}</sup> = {intuitionDemo.estimate}</span>
            <span className="text-gray-400"> (actual: {intuitionDemo.actual})</span>
          </div>
        </div>
      </details>
    </div>
  );
}
