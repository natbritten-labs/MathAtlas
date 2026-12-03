'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface SetObj {
  label: string;
  elements: string[];
  x: number;
  y: number;
}

/**
 * Demo 1: Set Category Explorer
 * Sets as dot-bubbles, functions as element-to-element mappings
 */
export function SetCategoryExplorer() {
  const [funcType, setFuncType] = useState<'injection' | 'surjection' | 'bijection'>('injection');

  const configs: Record<string, { sets: SetObj[]; mappings: [number, number][] }> = {
    injection: {
      sets: [
        { label: 'A', elements: ['a', 'b'], x: 60, y: 100 },
        { label: 'B', elements: ['1', '2', '3'], x: 300, y: 100 },
      ],
      mappings: [[0, 0], [1, 2]], // a→1, b→3
    },
    surjection: {
      sets: [
        { label: 'A', elements: ['a', 'b', 'c'], x: 60, y: 100 },
        { label: 'B', elements: ['1', '2'], x: 300, y: 100 },
      ],
      mappings: [[0, 0], [1, 1], [2, 0]], // a→1, b→2, c→1
    },
    bijection: {
      sets: [
        { label: 'A', elements: ['a', 'b', 'c'], x: 60, y: 100 },
        { label: 'B', elements: ['1', '2', '3'], x: 300, y: 100 },
      ],
      mappings: [[0, 0], [1, 1], [2, 2]],
    },
  };

  const config = configs[funcType];
  const setA = config.sets[0];
  const setB = config.sets[1];

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {(['injection', 'surjection', 'bijection'] as const).map(t => (
          <ToggleButton
            pressed={funcType === t}
            onPressedChange={() => setFuncType(t)}
            size="default"
            key={t}
          >
            {t}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 220" className="w-full h-auto">
          {/* Set A bubble */}
          <ellipse cx={setA.x + 30} cy={110} rx={55} ry={80}
            className="fill-indigo-100 dark:fill-indigo-900 stroke-indigo-400" strokeWidth="2" strokeDasharray="4,2" />
          <text x={setA.x + 30} y={25} textAnchor="middle"
            className="fill-indigo-700 dark:fill-indigo-300 text-sm font-bold">{setA.label}</text>

          {/* Set B bubble */}
          <ellipse cx={setB.x - 30} cy={110} rx={55} ry={80}
            className="fill-violet-100 dark:fill-violet-900 stroke-violet-400" strokeWidth="2" strokeDasharray="4,2" />
          <text x={setB.x - 30} y={25} textAnchor="middle"
            className="fill-violet-700 dark:fill-violet-300 text-sm font-bold">{setB.label}</text>

          {/* Elements */}
          {setA.elements.map((el, i) => {
            const y = 60 + i * 50;
            return (
              <g key={`a-${i}`}>
                <circle cx={setA.x + 30} cy={y} r={14} className="fill-indigo-500" />
                <text x={setA.x + 30} y={y + 5} textAnchor="middle" className="fill-white text-xs font-bold">{el}</text>
              </g>
            );
          })}
          {setB.elements.map((el, i) => {
            const y = 60 + i * 50;
            return (
              <g key={`b-${i}`}>
                <circle cx={setB.x - 30} cy={y} r={14} className="fill-violet-500" />
                <text x={setB.x - 30} y={y + 5} textAnchor="middle" className="fill-white text-xs font-bold">{el}</text>
              </g>
            );
          })}

          {/* Mapping arrows */}
          {config.mappings.map(([fromIdx, toIdx], i) => {
            const y1 = 60 + fromIdx * 50;
            const y2 = 60 + toIdx * 50;
            return (
              <line key={i}
                x1={setA.x + 44} y1={y1}
                x2={setB.x - 44} y2={y2}
                className="stroke-amber-500" strokeWidth="2"
                markerEnd="url(#setArrow)" />
            );
          })}

          <defs>
            <marker id="setArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className={`p-2 rounded-lg text-center text-xs border ${
          funcType === 'injection' ? 'bg-green-50 dark:bg-green-900/30 border-green-300 dark:border-green-700' : 'bg-muted/50 border-border'}`}>
          <div className="font-bold text-foreground/80">Injective?</div>
          <div className={funcType === 'injection' || funcType === 'bijection' ? 'text-green-600 font-bold' : 'text-red-500'}>
            {funcType === 'injection' || funcType === 'bijection' ? 'Yes' : 'No'}
          </div>
        </div>
        <div className={`p-2 rounded-lg text-center text-xs border ${
          funcType === 'surjection' ? 'bg-green-50 dark:bg-green-900/30 border-green-300 dark:border-green-700' : 'bg-muted/50 border-border'}`}>
          <div className="font-bold text-foreground/80">Surjective?</div>
          <div className={funcType === 'surjection' || funcType === 'bijection' ? 'text-green-600 font-bold' : 'text-red-500'}>
            {funcType === 'surjection' || funcType === 'bijection' ? 'Yes' : 'No'}
          </div>
        </div>
        <div className={`p-2 rounded-lg text-center text-xs border ${
          funcType === 'bijection' ? 'bg-green-50 dark:bg-green-900/30 border-green-300 dark:border-green-700' : 'bg-muted/50 border-border'}`}>
          <div className="font-bold text-foreground/80">Bijective?</div>
          <div className={funcType === 'bijection' ? 'text-green-600 font-bold' : 'text-red-500'}>
            {funcType === 'bijection' ? 'Yes (isomorphism!)' : 'No'}
          </div>
        </div>
      </div>

    </div>
  );
}
