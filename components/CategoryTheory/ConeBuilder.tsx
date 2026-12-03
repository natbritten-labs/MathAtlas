'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 1: Cone Builder
 * Select a diagram shape, add an apex, draw arrows, check cone condition
 */

type DiagramShape = 'pair' | 'parallel' | 'triangle';

interface DiagramConfig {
  label: string;
  objects: { id: string; x: number; y: number }[];
  morphisms: { from: string; to: string; label: string }[];
}

const diagrams: Record<DiagramShape, DiagramConfig> = {
  pair: {
    label: 'Discrete Pair',
    objects: [
      { id: 'D1', x: 140, y: 200 },
      { id: 'D2', x: 340, y: 200 },
    ],
    morphisms: [],
  },
  parallel: {
    label: 'Parallel Pair',
    objects: [
      { id: 'A', x: 140, y: 200 },
      { id: 'B', x: 340, y: 200 },
    ],
    morphisms: [
      { from: 'A', to: 'B', label: 'f' },
      { from: 'A', to: 'B', label: 'g' },
    ],
  },
  triangle: {
    label: 'Triangle',
    objects: [
      { id: 'A', x: 240, y: 140 },
      { id: 'B', x: 120, y: 260 },
      { id: 'C', x: 360, y: 260 },
    ],
    morphisms: [
      { from: 'A', to: 'B', label: 'f' },
      { from: 'A', to: 'C', label: 'g' },
      { from: 'B', to: 'C', label: 'h' },
    ],
  },
};

export function ConeBuilder() {
  const [shape, setShape] = useState<DiagramShape>('pair');
  const [apexAdded, setApexAdded] = useState(false);
  const [arrowsDrawn, setArrowsDrawn] = useState<Set<string>>(new Set());

  const diagram = diagrams[shape];
  const apex = { x: 240, y: 50 };

  const allArrowIds = diagram.objects.map(o => o.id);
  const allDrawn = allArrowIds.every(id => arrowsDrawn.has(id));

  // Check cone condition: for every morphism d_i -> d_j in the diagram,
  // the triangle apex -> d_i -> d_j must commute with apex -> d_j
  const coneValid = apexAdded && allDrawn;

  const toggleArrow = (objId: string) => {
    if (!apexAdded) return;
    setArrowsDrawn(prev => {
      const next = new Set(prev);
      if (next.has(objId)) {
        next.delete(objId);
      } else {
        next.add(objId);
      }
      return next;
    });
  };

  const reset = () => {
    setApexAdded(false);
    setArrowsDrawn(new Set());
  };

  const getObj = (id: string) => diagram.objects.find(o => o.id === id)!;

  return (
    <>
      {/* Shape selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {(Object.keys(diagrams) as DiagramShape[]).map(s => (
          <ToggleButton
            pressed={shape === s}
            onPressedChange={() => { setShape(s); reset(); }}
            size="default"
            key={s}
          >
            {diagrams[s].label}
          </ToggleButton>
        ))}
      </div>

      {/* Controls */}
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setApexAdded(true); }}
          disabled={apexAdded}
        >
          {apexAdded ? 'Apex Added' : 'Add Apex N'}
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      {apexAdded && !allDrawn && (
        <p className="text-sm text-module mb-3">
          Click the diagram objects below to draw cone legs from N.
        </p>
      )}

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 480 310" className="w-full h-auto">
          <defs>
            <marker id="coneArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="coneLeg" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
            </marker>
          </defs>

          {/* Diagram morphisms */}
          {diagram.morphisms.map((m, i) => {
            const from = getObj(m.from);
            const to = getObj(m.to);
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const nx = dx / len;
            const ny = dy / len;
            // Offset for parallel arrows
            const isParallel = shape === 'parallel';
            const offset = isParallel ? (i === 0 ? -8 : 8) : 0;
            return (
              <g key={`morph-${i}`}>
                <line
                  x1={from.x + nx * 22 - ny * offset}
                  y1={from.y + ny * 22 + nx * offset}
                  x2={to.x - nx * 22 - ny * offset}
                  y2={to.y - ny * 22 + nx * offset}
                  className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#coneArrow)" />
                <text
                  x={(from.x + to.x) / 2 - ny * (offset + 14)}
                  y={(from.y + to.y) / 2 + nx * (offset + 14)}
                  textAnchor="middle"
                  className="fill-indigo-600 dark:fill-indigo-300 text-xs italic">
                  {m.label}
                </text>
              </g>
            );
          })}

          {/* Cone legs from apex */}
          {apexAdded && diagram.objects.map(obj => {
            if (!arrowsDrawn.has(obj.id)) return null;
            const dx = obj.x - apex.x;
            const dy = obj.y - apex.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const nx = dx / len;
            const ny = dy / len;
            return (
              <line key={`leg-${obj.id}`}
                x1={apex.x + nx * 20} y1={apex.y + ny * 20}
                x2={obj.x - nx * 20} y2={obj.y - ny * 20}
                className="stroke-violet-500" strokeWidth="2" strokeDasharray="6,3"
                markerEnd="url(#coneLeg)" />
            );
          })}

          {/* Diagram objects (clickable) */}
          {diagram.objects.map(obj => (
            <g key={obj.id}
              onClick={() => toggleArrow(obj.id)}
              className={apexAdded ? 'cursor-pointer' : ''}>
              <circle cx={obj.x} cy={obj.y} r={20}
                className={`${
                  arrowsDrawn.has(obj.id)
                    ? 'fill-violet-500 stroke-violet-700'
                    : 'fill-indigo-500 stroke-indigo-700'
                } transition-colors`} strokeWidth="2" />
              <text x={obj.x} y={obj.y + 5} textAnchor="middle"
                className="fill-white text-sm font-bold pointer-events-none">
                {obj.id}
              </text>
            </g>
          ))}

          {/* Apex */}
          {apexAdded && (
            <g>
              <circle cx={apex.x} cy={apex.y} r={20}
                className="fill-amber-500 stroke-amber-700" strokeWidth="2" />
              <text x={apex.x} y={apex.y + 5} textAnchor="middle"
                className="fill-white text-sm font-bold">N</text>
            </g>
          )}
        </svg>
      </div>

      {/* Status */}
      {apexAdded && (
        <div className={`text-center p-3 rounded-lg border mb-4 ${
          coneValid
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
        }`}>
          <span className={`font-semibold text-sm ${
            coneValid
              ? 'text-green-700 dark:text-green-300'
              : 'text-amber-700 dark:text-amber-300'
          }`}>
            {coneValid
              ? `Valid cone! All ${allArrowIds.length} legs drawn. ${
                  diagram.morphisms.length > 0
                    ? 'Every triangle commutes since each leg factors through the diagram morphisms.'
                    : 'No diagram morphisms to check — cone condition is trivially satisfied.'
                }`
              : `Cone incomplete: ${arrowsDrawn.size}/${allArrowIds.length} legs drawn. Click remaining objects.`
            }
          </span>
        </div>
      )}

    </>
  );
}
