'use client';

import React, { useState, useMemo } from 'react';
import {
  createVEB,
  vebInsert,
  vebContains,
  vebSuccessor,
  vebPredecessor,
  vebToArray,
  vebComplexityDemo,
  compareComplexities,
  VEBTree,
  VEBOperation,
} from '@/lib/algorithms';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function VanEmdeBoasVisualizer() {
  const [universeSize, setUniverseSize] = useState(16);
  const [tree, setTree] = useState<VEBTree>(() => {
    let t = createVEB(16);
    for (const v of [2, 3, 5, 7, 11, 13]) {
      t = vebInsert(t, v);
    }
    return t;
  });

  const [inputValue, setInputValue] = useState('');
  const [operations, setOperations] = useState<VEBOperation[]>([]);
  const [lastResult, setLastResult] = useState<{ op: string; result: string } | null>(null);

  const values = useMemo(() => vebToArray(tree), [tree]);
  const complexity = useMemo(() => vebComplexityDemo(universeSize), [universeSize]);
  const comparison = useMemo(() => compareComplexities(universeSize), [universeSize]);

  const handleInsert = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num) && num >= 0 && num < tree.universeSize) {
      const ops: VEBOperation[] = [];
      const newTree = vebInsert(tree, num, ops);
      setTree(newTree);
      setOperations(ops);
      setLastResult({ op: 'insert', result: `Inserted ${num}` });
      setInputValue('');
    }
  };

  const handleSearch = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      const ops: VEBOperation[] = [];
      const found = vebContains(tree, num, ops);
      setOperations(ops);
      setLastResult({ op: 'search', result: found ? `Found ${num}` : `${num} not found` });
    }
  };

  const handleSuccessor = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      const ops: VEBOperation[] = [];
      const succ = vebSuccessor(tree, num, ops);
      setOperations(ops);
      setLastResult({ op: 'successor', result: succ !== null ? `Successor of ${num} is ${succ}` : `No successor for ${num}` });
    }
  };

  const handlePredecessor = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      const ops: VEBOperation[] = [];
      const pred = vebPredecessor(tree, num, ops);
      setOperations(ops);
      setLastResult({ op: 'predecessor', result: pred !== null ? `Predecessor of ${num} is ${pred}` : `No predecessor for ${num}` });
    }
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Universe size */}
      <div className="flex flex-wrap gap-4 items-center">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Universe Size (U):</label>
          <select
            value={universeSize}
            onChange={(e) => {
              const newSize = Number(e.target.value);
              setUniverseSize(newSize);
              let t = createVEB(newSize);
              for (const v of [2, 3, 5, 7, 11, 13].filter(p => p < newSize)) {
                t = vebInsert(t, v);
              }
              setTree(t);
            }}
            className="bg-gray-700 text-white px-3 py-2 rounded"
          >
            {[8, 16, 32, 64, 256].map(u => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleInsert()}
            className="bg-gray-700 text-white px-3 py-2 rounded w-20 font-mono"
            placeholder="0-15"
          />
          <ActionButton primary tone="teal" size="default" onClick={handleInsert}>
            Insert
          </ActionButton>
          <ActionButton primary tone="blue" size="default" onClick={handleSearch}>
            Search
          </ActionButton>
          <ActionButton primary tone="purple" size="default" onClick={handleSuccessor}>
            Successor
          </ActionButton>
          <ActionButton primary tone="amber" size="default" onClick={handlePredecessor}>
            Predecessor
          </ActionButton>
        </div>
      </div>

      {/* Current elements */}
      <div className="bg-gray-800 rounded p-4">
        <div className="text-sm text-gray-400 mb-2">
          Elements in vEB tree (universe [0, {tree.universeSize - 1}]):
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: tree.universeSize }, (_, i) => {
            const inTree = values.includes(i);
            return (
              <div
                key={i}
                className={`w-8 h-8 flex items-center justify-center rounded text-sm font-mono ${
                  inTree ? 'bg-teal-600 text-white' : 'bg-gray-700 text-gray-500'
                }`}
              >
                {i}
              </div>
            );
          })}
        </div>
        <div className="text-xs text-gray-400 mt-2">
          Values: {'{'}<MathText>{ values.join(', ') }</MathText>{'}'}
        </div>
      </div>

      {/* Result */}
      {lastResult && (
        <div className={`rounded p-3 ${
          lastResult.op === 'search'
            ? lastResult.result.includes('not') ? 'bg-red-900/30 border border-red-500' : 'bg-emerald-900/30 border border-emerald-500'
            : 'bg-teal-900/30 border border-teal-500'
        }`}>
          <span className="text-white"><MathText>{lastResult.result}</MathText></span>
          <span className="text-gray-400 ml-2">({operations.length} recursive calls)</span>
        </div>
      )}

      {/* Operation trace */}
      {operations.length > 0 && (
        <div className="bg-gray-800 rounded p-3">
          <div className="text-sm text-gray-400 mb-2">Recursion Trace:</div>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {operations.map((op, i) => (
              <div key={i} className="text-xs font-mono">
                <span className="text-gray-500"><MathText>{'  '.repeat(op.recursionDepth)}</MathText></span>
                <span className="text-teal-400"><MathText>{op.type}</MathText></span>
                <span className="text-gray-400">({op.value}) in U={op.universeSize}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Why O(log log U) */}
      <div className="bg-teal-900/30 rounded p-4 border border-teal-500">
        <h4 className="font-bold text-teal-400 mb-3">Why O(log log U)?</h4>
        <p className="text-sm text-gray-300 mb-3">
          vEB trees recursively split the universe into √U clusters of size √U.
          Each recursion halves the exponent, giving depth log log U.
        </p>
        <div className="bg-gray-800 rounded p-3">
          <div className="text-sm mb-2">
            For U = {complexity.u}:
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {complexity.levels.map((level, i) => (
              <React.Fragment key={i}>
                <div className="bg-gray-700 px-2 py-1 rounded text-xs font-mono">
                  U={level}
                </div>
                {i < complexity.levels.length - 1 && (
                  <span className="text-gray-500">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
          <div className="text-xs text-gray-400 mt-2">
            log U = {complexity.logU}, log log U = {complexity.logLogU}
          </div>
        </div>
      </div>

      {/* Comparison table */}
      <div className="bg-gray-800 rounded p-4 overflow-x-auto">
        <h4 className="font-bold text-white mb-3">Data Structure Comparison (U = {universeSize})</h4>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400">
              <th className="text-left px-2">Structure</th>
              <th className="text-left px-2">Insert</th>
              <th className="text-left px-2">Search</th>
              <th className="text-left px-2">Successor</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map((row, i) => (
              <tr key={i} className={row.structure === 'van Emde Boas' ? 'bg-teal-900/30' : ''}>
                <td className="px-2 py-1 font-medium text-white"><MathText>{row.structure}</MathText></td>
                <td className="px-2 py-1 font-mono text-xs"><MathText>{row.insert}</MathText></td>
                <td className="px-2 py-1 font-mono text-xs"><MathText>{row.search}</MathText></td>
                <td className="px-2 py-1 font-mono text-xs"><MathText>{row.successor}</MathText></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Key insight */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">When to Use vEB Trees</h4>
        <p className="text-sm text-gray-300">
          vEB trees excel when you need <strong>fast successor/predecessor</strong> queries
          on integers from a bounded universe. They&apos;re used in network routers (IP lookup),
          scheduling algorithms, and computational geometry. The trade-off is O(U) space.
        </p>
      </div>
    </div>
  );
}
