'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  buildSkipList,
  traceSearch,
  expectedMaxLevel,
  expectedSearchTime,
  expectedTotalPointers,
  simulateLevelDistribution,
  analyzePValue,
} from '@/lib/algorithms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function SkipListExplorer() {
  const [values] = useState([1, 3, 4, 6, 7, 9, 12, 15, 17, 19, 21, 25]);
  const [p, setP] = useState(0.5);
  const [searchTarget, setSearchTarget] = useState(12);
  const [rebuildTrigger, setRebuildTrigger] = useState(0);

  const skipList = useMemo(() => {
    return buildSkipList(values, p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, p, rebuildTrigger]);

  const searchResult = useMemo(() =>
    traceSearch(skipList.head, skipList.maxLevel, searchTarget),
    [skipList, searchTarget]
  );

  const stats = useMemo(() => ({
    expectedMaxLevel: expectedMaxLevel(values.length, p),
    expectedSearchTime: expectedSearchTime(values.length, p),
    expectedPointers: expectedTotalPointers(values.length, p),
    actualMaxLevel: skipList.maxLevel,
    actualPointers: skipList.nodes.reduce((sum, n) => sum + n.level, 0),
  }), [values.length, p, skipList]);

  const levelDistribution = useMemo(() =>
    simulateLevelDistribution(100, p, 10),
    [p]
  );

  const pAnalysis = useMemo(() => analyzePValue(100), []);

  const rebuild = useCallback(() => {
    setRebuildTrigger(t => t + 1);
  }, []);

  // Visualization dimensions
  const nodeWidth = 45;
  const levelHeight = 30;
  const svgWidth = (values.length + 2) * nodeWidth;
  const svgHeight = (skipList.maxLevel + 1) * levelHeight + 40;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">p (promotion prob):</label>
          <RangeInput
            min={0.1}
            max={0.9}
            step={0.1}
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm font-mono text-white"><MathText>{p.toFixed(1)}</MathText></span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Search for:</label>
          <select
            value={searchTarget}
            onChange={(e) => setSearchTarget(Number(e.target.value))}
            className="bg-gray-700 text-white rounded px-2 py-1"
          >
            {values.map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
            <option value={10}>10 (not found)</option>
          </select>
        </div>

        <ActionButton primary tone="emerald" size="default" onClick={rebuild}>
          Rebuild (new random levels)
        </ActionButton>
      </div>

      {/* Skip list visualization */}
      <div className="overflow-x-auto">
        <svg width={svgWidth} height={svgHeight} className="bg-gray-950 rounded">
          {/* Level labels */}
          {Array.from({ length: skipList.maxLevel }, (_, i) => (
            <text
              key={i}
              x={15}
              y={svgHeight - (i + 1) * levelHeight + 4}
              fill="#6b7280"
              fontSize="10"
            >
              L{i}
            </text>
          ))}

          {/* Head node */}
          <g transform={`translate(${nodeWidth}, ${svgHeight - levelHeight})`}>
            {Array.from({ length: skipList.maxLevel }, (_, i) => (
              <rect
                key={i}
                x={0}
                y={-i * levelHeight}
                width={30}
                height={20}
                fill="#374151"
                stroke="#6b7280"
              />
            ))}
            <text x={15} y={4} textAnchor="middle" fill="#9ca3af" fontSize="10">
              HEAD
            </text>
          </g>

          {/* Nodes */}
          {skipList.nodes.map((node, idx) => {
            const x = (idx + 2) * nodeWidth;
            const isSearched = searchResult.path.some(p => p.node.value === node.value);
            const isTarget = node.value === searchTarget;

            return (
              <g key={idx} transform={`translate(${x}, ${svgHeight - levelHeight})`}>
                {/* Node boxes for each level */}
                {Array.from({ length: node.level }, (_, i) => (
                  <rect
                    key={i}
                    x={0}
                    y={-i * levelHeight}
                    width={30}
                    height={20}
                    fill={isTarget ? '#10b981' : isSearched ? '#3b82f6' : '#1f2937'}
                    stroke={isTarget ? '#34d399' : isSearched ? '#60a5fa' : '#4b5563'}
                    strokeWidth={isSearched ? 2 : 1}
                  />
                ))}
                <text x={15} y={4} textAnchor="middle" fill="white" fontSize="11" fontWeight="bold">
                  {node.value}
                </text>
              </g>
            );
          })}

          {/* Forward pointers */}
          {skipList.nodes.map((node, idx) => {
            const x = (idx + 2) * nodeWidth + 30;

            return Array.from({ length: node.level }, (_, level) => {
              const nextNode = node.forward[level];
              if (!nextNode) return null;

              const nextIdx = skipList.nodes.findIndex(n => n.value === nextNode.value);
              const nextX = (nextIdx + 2) * nodeWidth;
              const y = svgHeight - levelHeight - level * levelHeight + 10;

              const isSearchPath = searchResult.path.some(
                p => p.node.value === node.value && p.level === level
              );

              return (
                <line
                  key={`${idx}-${level}`}
                  x1={x}
                  y1={y}
                  x2={nextX}
                  y2={y}
                  stroke={isSearchPath ? '#60a5fa' : '#4b5563'}
                  strokeWidth={isSearchPath ? 2 : 1}
                  markerEnd={isSearchPath ? 'url(#arrowBlue)' : 'url(#arrowGray)'}
                />
              );
            });
          })}

          {/* Arrow markers */}
          <defs>
            <marker id="arrowBlue" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L0,6 L6,3 z" fill="#60a5fa" />
            </marker>
            <marker id="arrowGray" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L0,6 L6,3 z" fill="#4b5563" />
            </marker>
          </defs>
        </svg>
      </div>

      {/* Search result */}
      <div className="bg-gray-800 rounded p-3">
        <div className="flex items-center gap-4">
          <span className="text-gray-400">Searching for {searchTarget}:</span>
          <span className={searchResult.found ? 'text-emerald-400' : 'text-red-400'}>
            {searchResult.found ? 'Found!' : 'Not found'}
          </span>
          <span className="text-gray-500">
            ({searchResult.path.length} steps)
          </span>
        </div>
        <div className="text-xs text-gray-500 mt-1">
          Path: <MathText>{searchResult.path.map(p =>
            p.node.value === -Infinity ? 'HEAD' : p.node.value
          ).join(' → ')}</MathText>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Max Level</div>
          <div className="text-xl font-bold text-emerald-400">{stats.actualMaxLevel}</div>
          <div className="text-xs text-gray-500">expected: <MathText>{stats.expectedMaxLevel.toFixed(1)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">E[Search]</div>
          <div className="text-xl font-bold text-blue-400"><MathText>{stats.expectedSearchTime.toFixed(1)}</MathText></div>
          <div className="text-xs text-gray-500">comparisons</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Total Pointers</div>
          <div className="text-xl font-bold text-purple-400">{stats.actualPointers}</div>
          <div className="text-xs text-gray-500">expected: <MathText>{stats.expectedPointers.toFixed(1)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Space Overhead</div>
          <div className="text-xl font-bold text-amber-400"><MathText>{(1 / (1 - p)).toFixed(2)}</MathText>×</div>
          <div className="text-xs text-gray-500">n / (1-p)</div>
        </div>
      </div>

      {/* Level distribution */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Level Distribution (100 nodes, p = {p})</h4>
        <div className="flex items-end gap-1 h-20">
          {levelDistribution.slice(0, 8).map((count, level) => {
            const height = (count / 100) * 100;
            return (
              <div key={level} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-emerald-600 rounded-t"
                  style={{ height: `${height}%` }}
                />
                <div className="text-xs text-gray-500 mt-1">L{level}</div>
              </div>
            );
          })}
        </div>
        <div className="text-xs text-gray-500 text-center">
          Geometric distribution: P(level ≥ k) = p<sup>k-1</sup>
        </div>
      </div>

      {/* P-value analysis */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Why p = 0.5?
        </summary>
        <div className="mt-3">
          <div className="overflow-x-auto">
            <table className="text-xs w-full">
              <thead>
                <tr className="text-gray-400">
                  <th className="px-2">p</th>
                  <th className="px-2">E[Search]</th>
                  <th className="px-2">E[Space]</th>
                  <th className="px-2">Time × Space</th>
                </tr>
              </thead>
              <tbody>
                {pAnalysis.map(row => (
                  <tr key={row.p} className={row.p === 0.5 ? 'bg-emerald-900/30' : ''}>
                    <td className="px-2 text-center">{row.p}</td>
                    <td className="px-2 text-center text-blue-400"><MathText>{row.expectedSearch.toFixed(1)}</MathText></td>
                    <td className="px-2 text-center text-purple-400"><MathText>{row.expectedSpace.toFixed(1)}</MathText></td>
                    <td className="px-2 text-center text-amber-400"><MathText>{row.efficiency.toFixed(0)}</MathText></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            p = 0.5 balances search time and space. Lower p = less space, more search time.
          </p>
        </div>
      </details>
    </div>
  );
}
