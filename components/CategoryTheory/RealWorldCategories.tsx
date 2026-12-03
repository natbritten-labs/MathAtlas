'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Example {
  name: string;
  objects: { id: string; label: string; x: number; y: number }[];
  arrows: { from: string; to: string; label: string }[];
  explanation: string;
}

const EXAMPLES: Example[] = [
  {
    name: 'Cities & Flights',
    objects: [
      { id: 'NYC', label: 'NYC', x: 60, y: 60 },
      { id: 'LON', label: 'London', x: 260, y: 50 },
      { id: 'TOK', label: 'Tokyo', x: 320, y: 200 },
      { id: 'PAR', label: 'Paris', x: 160, y: 180 },
    ],
    arrows: [
      { from: 'NYC', to: 'LON', label: 'BA117' },
      { from: 'LON', to: 'TOK', label: 'JL44' },
      { from: 'NYC', to: 'PAR', label: 'AF11' },
      { from: 'PAR', to: 'TOK', label: 'AF276' },
    ],
    explanation:
      'Cities are objects, direct flights are morphisms. Connecting flights are composition: flying NYC→London→Tokyo is the composite of two morphisms.',
  },
  {
    name: 'People & Friendships',
    objects: [
      { id: 'A', label: 'Alice', x: 80, y: 50 },
      { id: 'B', label: 'Bob', x: 280, y: 50 },
      { id: 'C', label: 'Carol', x: 180, y: 200 },
    ],
    arrows: [
      { from: 'A', to: 'B', label: 'knows' },
      { from: 'B', to: 'C', label: 'knows' },
      { from: 'A', to: 'C', label: 'knows' },
    ],
    explanation:
      '"Knows" relationships form a category-like structure. Unlike functions, these relationships can be symmetric — if Alice knows Bob, Bob knows Alice.',
  },
  {
    name: 'Numbers & ≤',
    objects: [
      { id: '1', label: '1', x: 60, y: 130 },
      { id: '2', label: '2', x: 160, y: 50 },
      { id: '3', label: '3', x: 260, y: 130 },
      { id: '4', label: '4', x: 340, y: 50 },
    ],
    arrows: [
      { from: '1', to: '2', label: '≤' },
      { from: '2', to: '3', label: '≤' },
      { from: '1', to: '3', label: '≤' },
      { from: '3', to: '4', label: '≤' },
      { from: '2', to: '4', label: '≤' },
      { from: '1', to: '4', label: '≤' },
    ],
    explanation:
      'Natural numbers ordered by ≤ form a category (a poset). There is at most one arrow between any two objects, and transitivity gives composition for free.',
  },
];

/**
 * Demo 2: Real-World Categories
 * Tabbed panels showing cities/flights, people/friendships, numbers/inequalities
 */
export function RealWorldCategories() {
  const [tab, setTab] = useState(0);
  const example = EXAMPLES[tab];

  const getObj = (id: string) => example.objects.find(o => o.id === id);

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {EXAMPLES.map((ex, i) => (
          <ToggleButton
            pressed={tab === i}
            onPressedChange={() => setTab(i)}
            size="default"
            key={i}
          >
            {ex.name}
          </ToggleButton>
        ))}
      </div>

      {/* Diagram */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 260" className="w-full h-auto">
          <defs>
            <marker id="rwArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
          </defs>

          {/* Arrows */}
          {example.arrows.map((a, i) => {
            const from = getObj(a.from);
            const to = getObj(a.to);
            if (!from || !to) return null;
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy);
            if (len === 0) return null;
            const nx = dx / len;
            const ny = dy / len;
            const x1 = from.x + nx * 28;
            const y1 = from.y + ny * 16;
            const x2 = to.x - nx * 28;
            const y2 = to.y - ny * 16;
            const midX = (x1 + x2) / 2 - ny * 12;
            const midY = (y1 + y2) / 2 + nx * 12;
            return (
              <g key={i}>
                <path
                  d={`M${x1},${y1} Q${midX},${midY} ${x2},${y2}`}
                  fill="none"
                  className="stroke-indigo-400"
                  strokeWidth="1.5"
                  markerEnd="url(#rwArrow)"
                />
                <text x={midX} y={midY - 5} textAnchor="middle"
                  className="fill-indigo-600 dark:fill-indigo-300 text-[9px] italic">
                  {a.label}
                </text>
              </g>
            );
          })}

          {/* Objects */}
          {example.objects.map(o => (
            <g key={o.id}>
              <rect x={o.x - 30} y={o.y - 14} width={60} height={28} rx={6}
                className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
              <text x={o.x} y={o.y + 4} textAnchor="middle"
                className="fill-white text-[11px] font-semibold">
                {o.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="p-4 bg-violet-50 dark:bg-violet-900/20 rounded-lg">
        <p className="text-sm text-violet-800 dark:text-violet-300">
          {example.explanation}
        </p>
      </div>
    </div>
  );
}
