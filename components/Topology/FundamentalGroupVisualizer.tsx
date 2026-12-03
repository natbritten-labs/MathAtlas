'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface LoopExample {
  id: string;
  name: string;
  description: string;
  isContractible: boolean;
  reason: string;
  loopPath: string; // SVG path for visualization
  color: string;
}

const LOOP_EXAMPLES: LoopExample[] = [
  {
    id: 'simple',
    name: 'Simple Loop',
    description: 'A loop that goes around the knot once',
    isContractible: false,
    reason: 'Cannot be shrunk to a point - the knot is in the way!',
    loopPath: 'M 250 150 A 100 100 0 1 1 250 150',
    color: '#3B82F6',
  },
  {
    id: 'trivial',
    name: 'Trivial Loop',
    description: 'A loop that doesn\'t go around the knot',
    isContractible: true,
    reason: 'Can be continuously shrunk to a point',
    loopPath: 'M 120 80 L 180 80 L 180 140 L 120 140 Z',
    color: '#10B981',
  },
  {
    id: 'double',
    name: 'Double Loop',
    description: 'A loop that goes around twice',
    isContractible: false,
    reason: 'Wraps around the knot twice - fundamentally different from single loop',
    loopPath: 'M 250 150 Q 350 50 250 150 Q 150 250 250 150',
    color: '#EF4444',
  },
  {
    id: 'linked',
    name: 'Linked Loop',
    description: 'A loop that links with the knot',
    isContractible: false,
    reason: 'Topologically linked - cannot be separated without cutting',
    loopPath: 'M 200 250 A 80 80 0 1 1 200 250',
    color: '#F59E0B',
  },
];

/**
 * Demo 1: Fundamental Group Visualizer
 * Visualize loops in the knot complement and their equivalence classes
 */
export function FundamentalGroupVisualizer() {
  const [selectedLoop, setSelectedLoop] = useState<LoopExample>(LOOP_EXAMPLES[0]);
  const [showKnot, setShowKnot] = useState(true);

  return (
    <>
      {/* Loop Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Loop Type
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {LOOP_EXAMPLES.map((loop) => (
            <button
              key={loop.id}
              onClick={() => setSelectedLoop(loop)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedLoop.id === loop.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="font-semibold text-foreground text-sm mb-1">
                {loop.name}
              </div>
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: loop.color }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Visualization */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-primary/30">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-purple-900 dark:text-purple-200">
            Loop Visualization
          </h4>
          <ActionButton onClick={() => setShowKnot(!showKnot)} size="default">
            {showKnot ? 'Hide Knot' : 'Show Knot'}
          </ActionButton>
        </div>

        <svg
          viewBox="0 0 500 400"
          className="w-full bg-card rounded-lg border border-primary/30"
        >
          {/* Grid background */}
          <defs>
            <pattern
              id="grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="0.5"
              />
            </pattern>
          </defs>
          <rect width="500" height="400" fill="url(#grid)" />

          {/* The Knot (Trefoil) */}
          {showKnot && (
            <g>
              <path
                d="M 250 200 Q 300 150 320 180 Q 340 210 320 240 Q 300 270 250 250 Q 200 230 180 240 Q 160 250 160 220 Q 160 190 180 180 Q 200 170 250 200"
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* Crossing gaps for depth */}
              <path
                d="M 248 225 L 252 235"
                stroke="white"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M 215 205 L 225 210"
                stroke="white"
                strokeWidth="12"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* The Selected Loop */}
          <path
            d={selectedLoop.loopPath}
            fill="none"
            stroke={selectedLoop.color}
            strokeWidth="4"
            strokeDasharray="8 4"
            strokeLinecap="round"
          />

          {/* Base point marker */}
          <circle cx="250" cy="150" r="6" fill="#EC4899" />
          <text
            x="260"
            y="155"
            className="text-xs fill-gray-700 dark:fill-gray-300"
          >
            Base Point
          </text>
        </svg>
      </div>

      {/* Loop Information */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-3">
          {selectedLoop.name}
        </h4>
        <div className="space-y-2 text-sm text-blue-800 dark:text-blue-300">
          <p>
            <strong>Description:</strong> {selectedLoop.description}
          </p>
          <p>
            <strong>Contractible:</strong>{' '}
            {selectedLoop.isContractible ? (
              <span className="text-green-700 dark:text-green-400">✓ Yes</span>
            ) : (
              <span className="text-red-700 dark:text-red-400">✗ No</span>
            )}
          </p>
          <p>
            <strong>Reason:</strong> {selectedLoop.reason}
          </p>
        </div>
      </div>

      {/* Fundamental Group Elements */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Loop Type
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Contractible?
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Group Element
              </th>
            </tr>
          </thead>
          <tbody>
            {LOOP_EXAMPLES.map((loop, index) => (
              <tr
                key={loop.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: loop.color }}
                    />
                    {loop.name}
                  </div>
                </td>
                <td className="px-4 py-3 text-center">
                  {loop.isContractible ? (
                    <span className="text-green-600 dark:text-green-400">✓</span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400">✗</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-sm text-foreground/80">
                  {loop.isContractible
                    ? 'e (identity)'
                    : loop.id === 'simple'
                      ? 'a'
                      : loop.id === 'double'
                        ? 'a²'
                        : 'b'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Group Operation Example */}
      <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-cyan-50 dark:from-green-950 dark:to-cyan-950 rounded-lg border border-green-200 dark:border-green-800">
        <h4 className="font-semibold text-green-900 dark:text-green-200 mb-3">
          Group Operation: Concatenation
        </h4>
        <p className="text-sm text-green-800 dark:text-green-300 mb-3">
          The group operation is <strong>concatenation of loops</strong>. To multiply two loops,
          traverse the first loop, then the second, both starting and ending at the base point.
        </p>
        <div className="p-3 bg-card rounded-lg">
          <div className="flex items-center justify-center gap-4 text-sm">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-1">
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">a</span>
              </div>
              <div className="text-xs text-muted-foreground">Simple Loop</div>
            </div>
            <div className="text-2xl text-gray-400">*</div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-1">
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">a</span>
              </div>
              <div className="text-xs text-muted-foreground">Simple Loop</div>
            </div>
            <div className="text-2xl text-gray-400">=</div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-1">
                <span className="font-mono font-bold text-red-600 dark:text-red-400">a²</span>
              </div>
              <div className="text-xs text-muted-foreground">Double Loop</div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
