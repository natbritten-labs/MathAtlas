'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 2: Covariant vs Contravariant
 * Same source category, two images: one preserves arrow direction, one reverses
 */
export function CovariantVsContravariant() {
  const [mode, setMode] = useState<'covariant' | 'contravariant'>('covariant');

  const sourceNodes = [
    { id: 'A', x: 40, y: 60 },
    { id: 'B', x: 40, y: 150 },
  ];

  return (
    <>
      <div className="flex gap-2 mb-4">
        {(['covariant', 'contravariant'] as const).map(m => (
          <ToggleButton
            pressed={mode === m}
            onPressedChange={() => setMode(m)}
            size="default"
            key={m}
          >
            {m}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 210" className="w-full h-auto">
          <defs>
            <marker id="covArr" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="covArrV" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className={mode === 'covariant' ? 'fill-green-500' : 'fill-red-500'} />
            </marker>
          </defs>

          {/* Source */}
          <text x={40} y={25} textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">C</text>
          <line x1={40} y1={78} x2={40} y2={132}
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#covArr)" />
          <text x={25} y={108} className="fill-indigo-600 text-[10px] italic">f</text>
          {sourceNodes.map(n => (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r={16} className="fill-indigo-500" />
              <text x={n.x} y={n.y + 5} textAnchor="middle" className="fill-white text-xs font-bold">{n.id}</text>
            </g>
          ))}

          {/* Arrow between categories */}
          <line x1={90} y1={105} x2={240} y2={105}
            className="stroke-amber-500" strokeWidth="2" strokeDasharray="6,3" />
          <text x={165} y={95} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-xs font-bold">F</text>

          {/* Target */}
          <text x={320} y={25} textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-xs font-bold">D</text>

          {mode === 'covariant' ? (
            // Same direction
            <>
              <line x1={320} y1={78} x2={320} y2={132}
                className="stroke-green-500" strokeWidth="2.5" markerEnd="url(#covArrV)" />
              <text x={340} y={108} className="fill-green-600 dark:fill-green-400 text-[10px] italic">F(f)</text>
            </>
          ) : (
            // Reversed direction
            <>
              <line x1={320} y1={132} x2={320} y2={78}
                className="stroke-red-500" strokeWidth="2.5" markerEnd="url(#covArrV)" />
              <text x={340} y={108} className="fill-red-600 dark:fill-red-400 text-[10px] italic">F(f)</text>
            </>
          )}

          {/* Target objects */}
          <g>
            <circle cx={320} cy={60} r={16} className="fill-violet-500" />
            <text x={320} y={65} textAnchor="middle" className="fill-white text-[9px] font-bold">F(A)</text>
          </g>
          <g>
            <circle cx={320} cy={150} r={16} className="fill-violet-500" />
            <text x={320} y={155} textAnchor="middle" className="fill-white text-[9px] font-bold">F(B)</text>
          </g>
        </svg>
      </div>

      <div className={`text-center p-3 rounded-lg border mb-4 ${
        mode === 'covariant'
          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      }`}>
        <span className={`font-mono text-sm font-semibold ${
          mode === 'covariant' ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
        }`}>
          {mode === 'covariant'
            ? 'f : A → B  ⟹  F(f) : F(A) → F(B)  (same direction!)'
            : 'f : A → B  ⟹  F(f) : F(B) → F(A)  (reversed!)'}
        </span>
      </div>

    </>
  );
}
