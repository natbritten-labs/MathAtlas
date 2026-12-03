'use client';

import React, { useState } from 'react';
import {
  emptyTree,
  pushLeft,
  pushRight,
  popLeft,
  popRight,
  peekLeft,
  peekRight,
  toArray,
  treeSize,
  fingerTreeOperations,
  FingerTree,
} from '@/lib/algorithms';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function FingerTreeBuilder() {
  const [tree, setTree] = useState<FingerTree<number>>(() => {
    let t = emptyTree<number>();
    for (let i = 1; i <= 5; i++) {
      t = pushRight(t, i);
    }
    return t;
  });

  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<string[]>(['Built initial tree [1,2,3,4,5]']);

  const values = toArray(tree);
  const size = treeSize(tree);
  const left = peekLeft(tree);
  const right = peekRight(tree);
  const operations = fingerTreeOperations();

  const addToHistory = (msg: string) => {
    setHistory(prev => [...prev.slice(-9), msg]);
  };

  const handlePushLeft = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      setTree(pushLeft(tree, num));
      addToHistory(`pushLeft(${num})`);
      setInputValue('');
    }
  };

  const handlePushRight = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      setTree(pushRight(tree, num));
      addToHistory(`pushRight(${num})`);
      setInputValue('');
    }
  };

  const handlePopLeft = () => {
    const result = popLeft(tree);
    if (result) {
      setTree(result.rest);
      addToHistory(`popLeft() → ${result.value}`);
    }
  };

  const handlePopRight = () => {
    const result = popRight(tree);
    if (result) {
      setTree(result.rest);
      addToHistory(`popRight() → ${result.value}`);
    }
  };

  const handleReset = () => {
    let t = emptyTree<number>();
    for (let i = 1; i <= 5; i++) {
      t = pushRight(t, i);
    }
    setTree(t);
    setHistory(['Reset to [1,2,3,4,5]']);
  };

  // Visualize tree structure
  const renderStructure = () => {
    if (tree.type === 'Empty') {
      return <div className="text-gray-500 text-center">Empty</div>;
    }
    if (tree.type === 'Single') {
      return (
        <div className="flex justify-center">
          <div className="bg-teal-600 px-4 py-2 rounded text-white font-mono">
            {tree.value}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        <div className="flex justify-center gap-4 items-center">
          {/* Prefix */}
          <div className="flex gap-1">
            <div className="text-xs text-gray-400 mr-1">prefix:</div>
            {tree.prefix.map((v, i) => (
              <div key={i} className="bg-emerald-600 px-3 py-1 rounded text-white font-mono text-sm">
                {v}
              </div>
            ))}
          </div>

          {/* Middle indicator */}
          <div className="text-gray-400">|</div>
          <div className="bg-gray-700 px-3 py-1 rounded text-gray-300 text-sm">
            middle (<MathText>{tree.middle.type}</MathText>)
          </div>
          <div className="text-gray-400">|</div>

          {/* Suffix */}
          <div className="flex gap-1">
            <div className="text-xs text-gray-400 mr-1">suffix:</div>
            {tree.suffix.map((v, i) => (
              <div key={i} className="bg-blue-600 px-3 py-1 rounded text-white font-mono text-sm">
                {v}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-2 items-center">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handlePushRight()}
          className="bg-gray-700 text-white px-3 py-2 rounded w-20 font-mono"
          placeholder="Value"
        />
        <ActionButton primary tone="emerald" size="default" onClick={handlePushLeft}>
          ← Push Left
        </ActionButton>
        <ActionButton primary tone="blue" size="default" onClick={handlePushRight}>
          Push Right →
        </ActionButton>
        <div className="w-2" />
        <ActionButton
          primary
          tone="amber"
          size="default"
          onClick={handlePopLeft}
          disabled={tree.type === 'Empty'}
        >
          Pop Left ←
        </ActionButton>
        <ActionButton
          primary
          tone="rose"
          size="default"
          onClick={handlePopRight}
          disabled={tree.type === 'Empty'}
        >
          → Pop Right
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
      </div>

      {/* Tree structure */}
      <div className="bg-gray-800 rounded p-4">
        <div className="text-sm text-gray-400 mb-3">Tree Structure (<MathText>{tree.type}</MathText>):</div>
        {renderStructure()}
      </div>

      {/* Current values */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Size</div>
          <div className="text-2xl font-bold text-teal-400">{size}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Left (Front)</div>
          <div className="text-2xl font-bold text-emerald-400">{left ?? '-'}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Right (Back)</div>
          <div className="text-2xl font-bold text-blue-400">{right ?? '-'}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Type</div>
          <div className="text-lg font-bold text-purple-400"><MathText>{tree.type}</MathText></div>
        </div>
      </div>

      {/* Sequence */}
      <div className="bg-gray-800 rounded p-4">
        <div className="text-sm text-gray-400 mb-2">Sequence (left to right):</div>
        <div className="flex flex-wrap gap-2">
          {values.map((v, i) => (
            <div
              key={i}
              className={`px-3 py-1 rounded font-mono ${
                i === 0 ? 'bg-emerald-600' :
                i === values.length - 1 ? 'bg-blue-600' :
                'bg-gray-700'
              } text-white`}
            >
              {v}
            </div>
          ))}
          {values.length === 0 && <span className="text-gray-500">Empty</span>}
        </div>
      </div>

      {/* Operation history */}
      <div className="bg-gray-800 rounded p-3">
        <div className="text-sm text-gray-400 mb-2">Recent Operations:</div>
        <div className="max-h-32 overflow-y-auto font-mono text-xs space-y-1">
          {history.map((op, i) => (
            <div key={i} className="text-gray-300"><MathText>{op}</MathText></div>
          ))}
        </div>
      </div>

      {/* Complexity table */}
      <div className="bg-teal-900/30 rounded p-4 border border-teal-500">
        <h4 className="font-bold text-teal-400 mb-3">Finger Tree Complexities</h4>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="text-gray-400">Operation</div>
          <div className="text-gray-400">Time</div>
          <div className="text-gray-400">Description</div>
          {operations.map((op, i) => (
            <React.Fragment key={i}>
              <div className="font-mono text-white"><MathText>{op.operation}</MathText></div>
              <div className={op.time === 'O(1)' ? 'text-emerald-400' : 'text-amber-400'}><MathText>{op.time}</MathText></div>
              <div className="text-gray-300"><MathText>{op.description}</MathText></div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Key insight */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Why O(1) Amortized?</h4>
        <p className="text-sm text-gray-300">
          Finger trees maintain <strong>fingers</strong> (direct pointers) to both ends.
          The prefix and suffix hold 1-4 elements each. When full, we push a group
          to the recursive middle structure. The amortized cost spreads out the
          rare expensive operations across many cheap ones.
        </p>
      </div>
    </div>
  );
}
