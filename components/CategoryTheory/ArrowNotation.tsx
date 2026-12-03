'use client';

import React, { useState } from 'react';

/**
 * Demo 3: Arrow Notation Tutorial
 * Interactive notation: drag arrow endpoints, see formal notation update in real-time
 */
export function ArrowNotation() {
  const [sourceLabel, setSourceLabel] = useState('A');
  const [targetLabel, setTargetLabel] = useState('B');
  const [morphismLabel, setMorphismLabel] = useState('f');

  const objects = ['A', 'B', 'C', 'X', 'Y', 'Z'];
  const morphismNames = ['f', 'g', 'h', 'φ', 'ψ', 'α'];

  return (
    <div>
      {/* Interactive Controls */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Source Object
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {objects.map(o => (
              <button
                key={o}
                onClick={() => setSourceLabel(o)}
                className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${
                  sourceLabel === o
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Morphism Name
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {morphismNames.map(m => (
              <button
                key={m}
                onClick={() => setMorphismLabel(m)}
                className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${
                  morphismLabel === m
                    ? 'bg-violet-600 text-white'
                    : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Target Object
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {objects.map(o => (
              <button
                key={o}
                onClick={() => setTargetLabel(o)}
                className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${
                  targetLabel === o
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Diagram */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 150" className="w-full h-auto">
          <defs>
            <marker id="notArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="8" markerHeight="6" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
            </marker>
          </defs>

          {/* Source */}
          <circle cx={80} cy={75} r={28} className="fill-indigo-500 stroke-indigo-700" strokeWidth="2" />
          <text x={80} y={80} textAnchor="middle" className="fill-white text-lg font-bold">
            {sourceLabel}
          </text>

          {/* Arrow */}
          <line x1={115} y1={75} x2={275} y2={75} className="stroke-violet-500"
            strokeWidth="2.5" markerEnd="url(#notArrow)" />
          <text x={195} y={60} textAnchor="middle"
            className="fill-violet-700 dark:fill-violet-300 text-base font-semibold italic">
            {morphismLabel}
          </text>

          {/* Target */}
          <circle cx={310} cy={75} r={28} className="fill-indigo-500 stroke-indigo-700" strokeWidth="2" />
          <text x={310} y={80} textAnchor="middle" className="fill-white text-lg font-bold">
            {targetLabel}
          </text>
        </svg>
      </div>

      {/* Formal Notation Display */}
      <div className="text-center p-4 bg-muted/50 rounded-lg border border-border mb-4">
        <div className="text-2xl font-mono text-foreground">
          <span className="text-violet-600 dark:text-violet-400 italic">{morphismLabel}</span>
          {' : '}
          <span className="text-module font-bold">{sourceLabel}</span>
          {' → '}
          <span className="text-module font-bold">{targetLabel}</span>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          &quot;{morphismLabel} is a morphism from {sourceLabel} to {targetLabel}&quot;
        </p>
      </div>

    </div>
  );
}
